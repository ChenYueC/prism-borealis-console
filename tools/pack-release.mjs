#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractOuterEntries, verifiedOuterEntries } from '../standalone/auto-updater.mjs';
import { verifyDlcZipEntries } from '../standalone/dlc-loader.mjs';
import { createZipBuffer, extractDlcEntriesFromZip, parseZipBuffer } from '../standalone/zip-utils.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACK_ITEMS = Object.freeze([
  'plugin.json',
  'package.json',
  'sidecars',
  'standalone',
  'tools',
  'themes',
  'assets/native-theme',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'prism-dlc',
]);
const SKIP_NAMES = new Set(['.git', 'node_modules', 'tests', 'dist', '.DS_Store', 'Thumbs.db']);

function parseArgs(argv) {
  const args = { version: '', outDir: path.join(ROOT_DIR, 'dist'), json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--version') args.version = String(argv[++i] || '').replace(/^v/i, '').trim();
    else if (a === '--out-dir') args.outDir = path.resolve(argv[++i] || '');
    else if (a === '--outer-hashes') args.outerHashes = true;
    else if (a === '--json') args.json = true;
    else throw new Error(`Unknown flag: ${a}`);
  }
  return args;
}

function collectFiles(absPath, relPrefix, out, preserveAll = false) {
  const st = fs.lstatSync(absPath);
  if (st.isSymbolicLink()) return;
  if (st.isDirectory()) {
    const ents = fs.readdirSync(absPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of ents) {
      if (!preserveAll && (SKIP_NAMES.has(ent.name) || ent.name.endsWith('.tmp') || ent.name.endsWith('.log'))) continue;
      collectFiles(path.join(absPath, ent.name), `${relPrefix}/${ent.name}`, out, preserveAll);
    }
    return;
  }
  if (st.isFile()) {
    // Raw binary read: NEVER normalize CRLF/LF so signed prism-dlc SHA-256 hashes stay bit-exact
    const data = fs.readFileSync(absPath);
    out.push({
      path: relPrefix.replace(/\\/g, '/'),
      data,
      mode: relPrefix.endsWith('.sh') ? 0o755 : 0o644,
    });
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const manifestPath = path.join(ROOT_DIR, 'prism-dlc', 'dlc.manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, ''));
  const version = args.version || String(manifest.version || '0.0.0').trim();
  if (!version) throw new Error('Missing release version');

  const files = [];
  for (const item of PACK_ITEMS) {
    const fp = path.join(ROOT_DIR, item);
    if (!fs.existsSync(fp)) continue;
    collectFiles(fp, item, files, item === 'prism-dlc');
  }
  files.sort((a, b) => a.path.localeCompare(b.path));

  if (args.outerHashes) {
    const entries = extractOuterEntries(files, 'nested-prism-dlc');
    const hashes = entries.map(f => [f.path, crypto.createHash('sha256').update(f.data).digest('hex')]);
    console.log(JSON.stringify(Object.fromEntries(hashes), null, 2));
    return;
  }
  const zipBuf = createZipBuffer(files, { level: 6 });

  // Double verification: (1) safe ZIP parse + nested prism-dlc extraction, (2) official Ed25519 V2 integrity check
  const parsed = parseZipBuffer(zipBuf, { maxFiles: 256, maxArchiveBytes: 32 * 1024 * 1024 });
  if (!parsed.ok) throw new Error(`Self-check parseZipBuffer failed: ${parsed.error}`);
  const extracted = extractDlcEntriesFromZip(parsed.entries);
  if (!extracted.ok || extracted.mode !== 'nested-prism-dlc') {
    throw new Error(`Self-check extractDlcEntriesFromZip failed: mode=${extracted.mode} err=${extracted.error || 'none'}`);
  }
  const verified = verifyDlcZipEntries(parsed.entries);
  if (!verified || verified.ok !== true) {
    throw new Error(`Self-check verifyDlcZipEntries failed: ${verified?.error || verified?.reason || 'unknown'}`);
  }

  verifiedOuterEntries(parsed.entries, extracted.mode, verified.manifest);
  fs.mkdirSync(args.outDir, { recursive: true });
  const zipName = `borealis-v${version}.zip`;
  const zipPath = path.join(args.outDir, zipName);
  const shaPath = `${zipPath}.sha256`;
  const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex');

  fs.writeFileSync(zipPath, zipBuf);
  fs.writeFileSync(shaPath, `${sha256}  ${zipName}\n`, 'utf8');

  const summary = {
    ok: true,
    zipName,
    zipPath,
    shaPath,
    version,
    dlcVersion: verified.version,
    bytes: zipBuf.byteLength,
    fileCount: files.length,
    dlcFileCount: extracted.entries.length,
    dlcMode: extracted.mode,
    sha256,
  };
  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`[pack-release] OK ${zipName} (${summary.bytes} B, ${summary.fileCount} files, dlc=${summary.dlcFileCount} files, mode=${summary.dlcMode})`);
    console.log(`  sha256=${sha256}`);
  }
}

try {
  main();
} catch (err) {
  console.error(`[pack-release] ERROR: ${err?.message || err}`);
  process.exit(1);
}

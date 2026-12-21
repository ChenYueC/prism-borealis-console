#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function writeUtf8Lf(filePath, content) {
  const normalized = String(content).replace(/\r\n/g, '\n');
  fs.writeFileSync(filePath, normalized, 'utf8');
}

function updateJsonVersion(relPath, nextVer) {
  const fp = path.join(ROOT_DIR, relPath);
  const raw = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '');
  const obj = JSON.parse(raw);
  const prev = obj.version;
  obj.version = nextVer;
  writeUtf8Lf(fp, `${JSON.stringify(obj, null, 2)}\n`);
  return { file: relPath, from: prev, to: nextVer };
}

function updateReadmeVersion(relPath, nextVer) {
  const fp = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fp)) return null;
  const raw = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const re = /(`theme-borealis`\s+`v)\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(`)/g;
  let hits = 0;
  const next = raw.replace(re, (_m, p1, p2) => {
    hits += 1;
    return `${p1}${nextVer}${p2}`;
  });
  if (hits === 0) return { file: relPath, updated: false, hits: 0 };
  writeUtf8Lf(fp, next);
  return { file: relPath, updated: true, hits };
}

function main() {
  const rawArg = String(process.argv[2] || '').trim();
  const nextVer = rawArg.replace(/^v/i, '');
  if (!nextVer || !SEMVER_RE.test(nextVer)) {
    console.error('Usage: node tools/bump-version.mjs <semver>');
    process.exit(1);
  }
  const results = [
    updateJsonVersion('package.json', nextVer),
    updateJsonVersion('plugin.json', nextVer),
    updateReadmeVersion('README.md', nextVer),
    updateReadmeVersion('README.zh-CN.md', nextVer),
  ].filter(Boolean);

  console.log(JSON.stringify({ ok: true, version: nextVer, updated: results }, null, 2));
  console.log(`[bump-version] Reminder: re-sign prism-dlc/dlc.manifest.json for v${nextVer} via the external Ed25519 V2 signing pipeline before tagging.`);
}

main();

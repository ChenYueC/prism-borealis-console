import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createAssetRpcHandler } from '../standalone/asset-rpc.mjs';
import {
  buildDlcIntegritySignPayload,
  buildStandalonePayload,
  canonicalJson,
  splitBorealisCss,
  verifyDlcDirectory,
  verifyDlcZipEntries,
} from '../standalone/dlc-loader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REAL_DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const EXPECTED_DLC_VERSION = JSON.parse(fs.readFileSync(path.join(REAL_DLC_DIR, 'dlc.manifest.json'), 'utf8')).version;

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

function signTestManifest(filesObj, version = '1.0.0') {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubRaw = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const fileHashes = {};
  for (const [rel, buf] of Object.entries(filesObj)) {
    fileHashes[rel] = crypto.createHash('sha256').update(buf).digest('hex');
  }
  const manifest = {
    id: 'theme-borealis',
    kind: 'theme',
    parentModule: 'appearance',
    themeId: 'borealis',
    name: 'Borealis',
    version,
    integrity: {
      algorithm: 'sha256',
      files: fileHashes,
      sigAlg: 'ed25519',
      sigVersion: 2,
      signature: '',
    },
  };
  const payload = buildDlcIntegritySignPayload(manifest);
  manifest.integrity.signature = crypto.sign(null, Buffer.from(payload, 'utf8'), privateKey).toString('base64');
  return { manifest, pubRaw };
}

test('real prism-dlc passes Ed25519 V2 verification with 71/71 SHA-256 intact', () => {
  const res = verifyDlcDirectory(REAL_DLC_DIR);
  assert.equal(res.ok, true, `expected ok=true, got reason=${res.reason}`);
  assert.equal(res.version, EXPECTED_DLC_VERSION);
  assert.equal(res.filesMap.size, 71);
  assert.equal(res.manifest.integrity.sigVersion, 2);
});

test('splitBorealisCss extracts all 5 lazy slices and keeps core intact', () => {
  const res = verifyDlcDirectory(REAL_DLC_DIR);
  assert.equal(res.ok, true);
  const css = splitBorealisCss(res.manifest, res.filesMap);
  assert.ok(css.length > 200_000, 'merged css should be substantial');
  for (const tag of ['HOME', 'WS', 'SET', 'AUX', 'POP']) {
    const start = `/*@BR_${tag}_S*/`;
    const end = `/*@BR_${tag}_E*/`;
    const i0 = css.indexOf(start);
    const i1 = css.indexOf(end);
    assert.ok(i0 >= 0 && i1 > i0, `missing slice markers for ${tag}`);
    assert.ok(css.slice(i0 + start.length, i1).trim().length > 0, `slice ${tag} should be non-empty`);
  }
});

test('buildStandalonePayload orders shim -> engines -> scripts and has stable codeHash', () => {
  const shimMarker = '/*__SHIM_ORDER_MARKER__*/window.__agTestShim=1;';
  const p1 = buildStandalonePayload(REAL_DLC_DIR, shimMarker, { borealisHomePreset: 'deep_night', themeOverride: 'dark' }, { updateAvailable: false });
  const p2 = buildStandalonePayload(REAL_DLC_DIR, shimMarker, { borealisHomePreset: 'porcelain', themeOverride: 'light' }, { updateAvailable: true });
  assert.equal(p1.ok, true);
  assert.equal(p2.ok, true);
  assert.equal(p1.codeHash, p2.codeHash, 'codeHash must depend on signed code + shim, not runtime config');
  const iShim = p1.jsBundle.indexOf('__SHIM_ORDER_MARKER__');
  const iEng = p1.jsBundle.indexOf('__agPrismBorealisOrbEngine');
  const iClient = p1.jsBundle.search(/__agPrismThemePack\s*=\s*api/);
  assert.ok(iShim >= 0 && iEng > iShim && iClient > iEng, 'expected strict shim -> engines -> scripts ordering');
});

test('verifyDlcDirectory rejects extra undeclared files, tampered byte, and >128 files cap', () => {
  const tmp = makeTempDir('br-dlc-sec-');
  try {
    // 1. Undeclared extra file
    const dExtra = path.join(tmp, 'extra');
    copyDir(REAL_DLC_DIR, dExtra);
    fs.writeFileSync(path.join(dExtra, 'evil.js'), 'console.log(1);', 'utf8');
    const rExtra = verifyDlcDirectory(dExtra);
    assert.equal(rExtra.ok, false);
    assert.equal(rExtra.reason, 'file_count_mismatch');

    // 2. Single tampered byte
    const dTamper = path.join(tmp, 'tamper');
    copyDir(REAL_DLC_DIR, dTamper);
    const targetFile = path.join(dTamper, 'borealis-styles-tokens.css');
    const orig = fs.readFileSync(targetFile);
    const flipped = Buffer.from(orig);
    flipped[0] = flipped[0] ^ 0x01;
    fs.writeFileSync(targetFile, flipped);
    const rTamper = verifyDlcDirectory(dTamper);
    assert.equal(rTamper.ok, false);
    assert.match(rTamper.reason, /sha256_mismatch/);

    // 3. Over 128 files budget
    const filesObj = {};
    for (let i = 0; i < 129; i += 1) {
      filesObj[`f${i}.css`] = Buffer.from(`/*${i}*/`);
    }
    const { manifest, pubRaw } = signTestManifest(filesObj, '9.9.9');
    const entries = [
      { path: 'dlc.manifest.json', data: Buffer.from(canonicalJson(manifest), 'utf8') },
      ...Object.entries(filesObj).map(([rel, data]) => ({ path: rel, data })),
    ];
    const rOver = verifyDlcZipEntries(entries, { pubkeys: [pubRaw] });
    assert.equal(rOver.ok, false);
    assert.match(rOver.reason, /budget|limit|count|too_many/i);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('asset-rpc loads valid font/cover assets and blocks traversal/disallowed paths', async () => {
  const handle = createAssetRpcHandler(REAL_DLC_DIR);
  const replies = [];
  const send = async (id, err, data) => replies.push({ id, err, data });

  const okFont = await handle({ reqId: 1, themeId: 'borealis', relPath: 'google-sans-flex-latin-full-normal.woff2' }, send);
  assert.equal(okFont.ok, true);
  assert.equal(okFont.mime, 'font/woff2');
  assert.ok(replies[0].err === null && replies[0].data.base64.length > 100_000);

  const okCover = await handle(JSON.stringify({ reqId: 2, themeId: 'borealis', assetPath: 'covers/borealis-dark.webp' }), send);
  assert.equal(okCover.ok, true);
  assert.equal(okCover.mime, 'image/webp');
  assert.equal(okCover.sizeBytes, 47440);

  const badTrav = await handle({ reqId: 3, themeId: 'borealis', relPath: '../plugin.json' }, send);
  assert.equal(badTrav.ok, false);
  assert.equal(badTrav.error, 'forbidden_asset_path');

  const badWin = await handle({ reqId: 4, themeId: 'borealis', relPath: 'assets\\sticker_banana.png' }, send);
  assert.equal(badWin.ok, false);
  assert.equal(badWin.error, 'forbidden_asset_path');

  const badExt = await handle({ reqId: 5, themeId: 'borealis', relPath: 'borealis-client.js' }, send);
  assert.equal(badExt.ok, false);
  assert.equal(badExt.error, 'forbidden_asset_path');

  const badTheme = await handle({ reqId: 6, themeId: 'classic', relPath: 'covers/borealis-dark.webp' }, send);
  assert.equal(badTheme.ok, false);
  assert.equal(badTheme.error, 'unsupported_theme_id');
});

test('asset replies reserve bytes until settled and transport failure is never retried', async () => {
  const rpc = createAssetRpcHandler(REAL_DLC_DIR);
  const req = { reqId: 1, relPath: 'covers/borealis-dark.webp' };
  let calls = 0;
  const result = await rpc(req, async () => {
    calls++;
    assert.ok(rpc.getCacheStats().inFlightBytes > 0);
    throw new Error('offline');
  });
  assert.equal(result.error, 'asset_delivery_failed');
  assert.equal(calls, 1);
  assert.equal(rpc.getCacheStats().inFlightBytes, 0);
  for (const relPath of ['assets/CON.png', '/assets/x.png', 'assets/file:stream.png']) {
    assert.equal((await rpc({ ...req, relPath })).error, 'forbidden_asset_path');
  }
});

test('runtime asset replies require declared bytes even after the initial signature check', async t => {
  const dir = makeTempDir('br-verified-assets-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, 'assets', 'shaders'), { recursive: true });
  const relPath = 'assets/shaders/props-ltc.glsl';
  const file = path.join(dir, relPath);
  fs.writeFileSync(file, 'original');
  const hashes = { [relPath]: crypto.createHash('sha256').update('original').digest('hex') };
  const rpc = createAssetRpcHandler(dir, { hashes });
  const msg = { reqId: 5, relPath };
  assert.equal((await rpc(msg)).ok, true);
  // Bare nested subpath without assets/ prefix (e.g. Prism bridge assetPath) normalizes to assets/...
  assert.equal((await rpc({ reqId: 6, assetPath: 'shaders/props-ltc.glsl' })).ok, true);
  assert.equal((await rpc({ reqId: 7, assetPath: '../assets/shaders/props-ltc.glsl' })).error, 'forbidden_asset_path');
  assert.equal((await rpc({ reqId: 8, assetPath: '/assets/shaders/props-ltc.glsl' })).error, 'forbidden_asset_path');
  fs.writeFileSync(file, 'changed bytes');
  assert.equal((await rpc(msg)).error, 'asset_integrity_failed');
  assert.equal((await rpc({ ...msg, relPath: 'assets/other.glsl' })).error, 'forbidden_asset_path');
  assert.equal(rpc.getCacheStats().inFlightBytes, 0);
});

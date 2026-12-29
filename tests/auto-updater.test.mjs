import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { compareSemver, createAutoUpdater } from '../standalone/auto-updater.mjs';
import { readStandaloneConfig, writeStandaloneConfig } from '../standalone/config-store.mjs';
import { buildDlcIntegritySignPayload } from '../standalone/dlc-loader.mjs';
import { createZipBuffer, parseZipBuffer } from '../standalone/zip-utils.mjs';

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeSignedReleaseZip(keyPair, version, { tamperByte = false, extraShellVersion = '', legacy = false, corruptShell = false } = {}) {
  const dlcFiles = {
    'borealis-styles-tokens.css': Buffer.from(`/* version ${version} */\n:root{--v:"${version}";}\n`),
    'borealis-client.js': Buffer.from(`window.__testVer="${version}";\n`),
  };
  const hashes = {};
  for (const [rel, buf] of Object.entries(dlcFiles)) {
    hashes[rel] = crypto.createHash('sha256').update(buf).digest('hex');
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
      files: hashes,
      sigAlg: 'ed25519',
      sigVersion: 2,
      signature: '',
    },
  };
  const clientData = Buffer.from(dlcFiles['borealis-client.js']);
  if (tamperByte) clientData[0] = clientData[0] ^ 0x01;

  const zipFiles = [
    { path: 'plugin.json', data: Buffer.from(JSON.stringify({ name: 'prism-borealis-console', version: extraShellVersion || version })) },
    { path: 'standalone/marker.txt', data: Buffer.from(`shell-${version}`) },
    { path: 'themes/borealis-dark.json', data: Buffer.from(JSON.stringify({ id: 'borealis-dark', label: 'Borealis', mode: 'dark', ver: version })) },
    { path: 'assets/native-theme/borealis-home-dark.svg', data: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"><!-- ${version} --></svg>`) },
    { path: 'assets/renders/should-skip.png', data: Buffer.from('skip') },
  ];
  if (!legacy) {
    manifest.integrity.outerFiles = Object.fromEntries(zipFiles
      .filter(f => !f.path.startsWith('assets/renders/'))
      .map(f => [f.path, crypto.createHash('sha256').update(f.data).digest('hex')]));
  }
  const payload = buildDlcIntegritySignPayload(manifest);
  manifest.integrity.signature = crypto.sign(null, Buffer.from(payload), keyPair.privateKey).toString('base64');
  if (corruptShell) zipFiles[1].data = Buffer.from('unexpected');
  zipFiles.push(
    { path: 'prism-dlc/dlc.manifest.json', data: Buffer.from(JSON.stringify(manifest, null, 2)) },
    { path: 'prism-dlc/borealis-styles-tokens.css', data: dlcFiles['borealis-styles-tokens.css'] },
    { path: 'prism-dlc/borealis-client.js', data: clientData },
  );
  return { zipBuf: createZipBuffer(zipFiles), manifest };
}

async function startMockServer(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function seedInstall(tmpDir, initialManifest) {
  const pluginDir = path.join(tmpDir, 'plugin');
  const dlcDir = path.join(pluginDir, 'prism-dlc');
  const dataDir = path.join(tmpDir, 'data');
  fs.mkdirSync(dlcDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(pluginDir, 'plugin.json'), JSON.stringify({ name: 'prism-borealis-console', version: '0.1.0' }));
  fs.mkdirSync(path.join(pluginDir, 'standalone'), { recursive: true });
  fs.writeFileSync(path.join(pluginDir, 'standalone', 'marker.txt'), 'shell-0.1.0');
  fs.writeFileSync(path.join(dlcDir, 'dlc.manifest.json'), JSON.stringify(initialManifest, null, 2));
  fs.writeFileSync(path.join(dlcDir, 'borealis-client.js'), 'window.__testVer="0.1.0";\n');
  const configPath = path.join(dataDir, 'config.json');
  const statePath = path.join(dataDir, 'update-state.json');
  return { pluginDir, dlcDir, dataDir, configPath, statePath };
}

test('compareSemver orders stable and prerelease versions properly', () => {
  assert.equal(compareSemver('0.2.0', '0.1.9'), 1);
  assert.equal(compareSemver('0.1.0', '0.1.0-beta.1'), 1);
  assert.equal(compareSemver('0.1.0-beta.2', '0.1.0-beta.1'), 1);
  assert.equal(compareSemver('v1.0.0', '1.0.0'), 0);
  assert.equal(compareSemver('0.1.0-beta.1', '0.2.0-alpha.1'), -1);
});

test('auto-updater auto-applies verified nested release and preserves user config.json', async () => {
  const tmp = makeTempDir('br-upd-auto-');
  const kp = crypto.generateKeyPairSync('ed25519');
  const pubRaw = kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const v1 = makeSignedReleaseZip(kp, '0.1.0');
  const v2 = makeSignedReleaseZip(kp, '0.2.0');
  const env = seedInstall(tmp, v1.manifest);
  const srv = await startMockServer((req, res) => {
    if (req.url === '/releases/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.2.0',
        assets: [{ name: 'borealis-v0.2.0.zip', size: v2.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/borealis-v0.2.0.zip` }],
      }));
      return;
    }
    if (req.url === '/dl/borealis-v0.2.0.zip') {
      res.writeHead(200, { 'Content-Type': 'application/zip' });
      res.end(v2.zipBuf);
      return;
    }
    res.writeHead(404); res.end();
  });

  try {
    writeStandaloneConfig({
      borealisHomePreset: 'lilac_mint',
      themeOverride: 'light',
      autoUpdate: true,
      updateApiBase: srv.baseUrl,
    }, env.configPath);

    let appliedVer = '';
    const updater = createAutoUpdater({
      pluginDir: env.pluginDir,
      dlcDir: env.dlcDir,
      configPath: env.configPath,
      statePath: env.statePath,
      stagingDir: path.join(tmp, 'staging'),
      pubkeys: [pubRaw],
      onApplied: ({ version }) => { appliedVer = version; },
    });
    const res = await updater.checkNow({ manual: false });
    assert.equal(res.ok, true);
    assert.equal(res.applied, true);
    assert.equal(appliedVer, '0.2.0');
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.2.0');
    assert.equal(fs.readFileSync(path.join(env.pluginDir, 'standalone', 'marker.txt'), 'utf8'), 'shell-0.2.0');
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.pluginDir, 'themes', 'borealis-dark.json'), 'utf8')).ver, '0.2.0');
    assert.equal(fs.readFileSync(path.join(env.pluginDir, 'assets', 'native-theme', 'borealis-home-dark.svg'), 'utf8').includes('0.2.0'), true);
    assert.equal(fs.existsSync(path.join(env.pluginDir, 'assets', 'renders', 'should-skip.png')), false);
    const savedCfg = readStandaloneConfig(env.configPath);
    assert.equal(savedCfg.borealisHomePreset, 'lilac_mint');
    assert.equal(savedCfg.themeOverride, 'light');
    assert.equal(savedCfg.autoUpdate, true);
    updater.stop();
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auto-updater rejects tampered ZIP without overwriting installed files', async () => {
  const tmp = makeTempDir('br-upd-bad-');
  const kp = crypto.generateKeyPairSync('ed25519');
  const pubRaw = kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const v1 = makeSignedReleaseZip(kp, '0.1.0');
  const bad = makeSignedReleaseZip(kp, '0.3.0', { tamperByte: true });
  const env = seedInstall(tmp, v1.manifest);
  const srv = await startMockServer((req, res) => {
    if (req.url === '/releases/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.3.0',
        assets: [{ name: 'borealis-v0.3.0.zip', size: bad.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/bad.zip` }],
      }));
      return;
    }
    if (req.url === '/dl/bad.zip') {
      res.writeHead(200, { 'Content-Type': 'application/zip' });
      res.end(bad.zipBuf);
      return;
    }
    res.writeHead(404); res.end();
  });

  try {
    writeStandaloneConfig({ autoUpdate: true, updateApiBase: srv.baseUrl }, env.configPath);
    let applied = false;
    const updater = createAutoUpdater({
      pluginDir: env.pluginDir,
      dlcDir: env.dlcDir,
      configPath: env.configPath,
      statePath: env.statePath,
      stagingDir: path.join(tmp, 'staging'),
      pubkeys: [pubRaw],
      onApplied: () => { applied = true; },
    });
    const res = await updater.checkNow({ manual: true });
    assert.equal(res.ok, false);
    assert.match(res.error, /sha256_mismatch|signature/i);
    assert.equal(applied, false);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.1.0');
    assert.equal(fs.readFileSync(path.join(env.dlcDir, 'borealis-client.js'), 'utf8'), 'window.__testVer="0.1.0";\n');
    updater.stop();
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auto-updater defers apply when autoUpdate=false and notifies Prism when yielded', async () => {
  const tmp = makeTempDir('br-upd-defer-');
  const kp = crypto.generateKeyPairSync('ed25519');
  const pubRaw = kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const v1 = makeSignedReleaseZip(kp, '0.1.0');
  const v2 = makeSignedReleaseZip(kp, '0.4.0');
  const env = seedInstall(tmp, v1.manifest);
  const srv = await startMockServer((req, res) => {
    if (req.url === '/releases/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.4.0',
        assets: [{ name: 'borealis-v0.4.0.zip', size: v2.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/v2.zip` }],
      }));
      return;
    }
    if (req.url === '/dl/v2.zip') {
      res.writeHead(200, { 'Content-Type': 'application/zip' });
      res.end(v2.zipBuf);
      return;
    }
    res.writeHead(404); res.end();
  });

  try {
    // Part A: autoUpdate=false holds pending update
    writeStandaloneConfig({ autoUpdate: false, updateApiBase: srv.baseUrl }, env.configPath);
    let standaloneApplied = 0;
    let prismRefreshed = 0;
    let prismOn = false;
    const updater = createAutoUpdater({
      pluginDir: env.pluginDir,
      dlcDir: env.dlcDir,
      configPath: env.configPath,
      statePath: env.statePath,
      stagingDir: path.join(tmp, 'staging'),
      pubkeys: [pubRaw],
      isPrismActive: () => prismOn,
      notifyPrismRefresh: () => { prismRefreshed += 1; },
      onApplied: () => { standaloneApplied += 1; },
    });
    const rCheck = await updater.checkNow({ manual: false });
    assert.equal(rCheck.ok, true);
    assert.equal(rCheck.updateAvailable, true);
    assert.equal(rCheck.pendingApply, true);
    assert.equal(updater.getStatus().pendingApply, true);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.1.0');

    // Part B: applyPending while Prism active calls notifyPrismRefresh instead of onApplied
    prismOn = true;
    const rApply = await updater.applyPending();
    assert.equal(rApply.ok, true);
    assert.equal(rApply.version, '0.4.0');
    assert.equal(prismRefreshed, 1);
    assert.equal(standaloneApplied, 0);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.4.0');
    updater.stop();
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auto-updater falls back to /releases?per_page=10 when /releases/latest returns 404', async () => {
  const tmp = makeTempDir('br-upd-pre-');
  const kp = crypto.generateKeyPairSync('ed25519');
  const pubRaw = kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const v1 = makeSignedReleaseZip(kp, '0.1.0-beta.1');
  const vBeta2 = makeSignedReleaseZip(kp, '0.2.0-beta.2');
  const env = seedInstall(tmp, v1.manifest);
  const seenUrls = [];
  const srv = await startMockServer((req, res) => {
    seenUrls.push(req.url);
    if (req.url === '/releases/latest') {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Not Found' }));
      return;
    }
    if (req.url === '/releases?per_page=10') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify([
        {
          tag_name: 'v9.9.9',
          draft: true,
          assets: [{ name: 'borealis-v9.9.9.zip', size: vBeta2.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/beta2.zip` }],
        },
        {
          tag_name: 'v0.3.0-alpha.1',
          draft: false,
          prerelease: true,
          assets: [{ name: 'unrelated.txt', size: 1, browser_download_url: `${srv.baseUrl}/dl/unrelated.txt` }],
        },
        {
          tag_name: 'v0.2.0-beta.1',
          draft: false,
          prerelease: true,
          assets: [{ name: 'borealis-v0.2.0-beta.1.zip', size: v1.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/beta1.zip` }],
        },
        {
          tag_name: 'v0.2.0-beta.2',
          draft: false,
          prerelease: true,
          assets: [{ name: 'borealis-v0.2.0-beta.2.zip', size: vBeta2.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/beta2.zip` }],
        },
      ]));
      return;
    }
    if (req.url === '/dl/beta2.zip') {
      res.writeHead(200, { 'Content-Type': 'application/zip' });
      res.end(vBeta2.zipBuf);
      return;
    }
    res.writeHead(404); res.end();
  });

  try {
    writeStandaloneConfig({ autoUpdate: true, updateApiBase: srv.baseUrl }, env.configPath);
    const updater = createAutoUpdater({
      pluginDir: env.pluginDir,
      dlcDir: env.dlcDir,
      configPath: env.configPath,
      statePath: env.statePath,
      stagingDir: path.join(tmp, 'staging'),
      pubkeys: [pubRaw],
    });
    const res = await updater.checkNow({ manual: false });
    assert.equal(res.ok, true);
    assert.equal(res.applied, true);
    assert.equal(res.version, '0.2.0-beta.2');
    assert.equal(seenUrls.includes('/releases/latest'), true);
    assert.equal(seenUrls.includes('/releases?per_page=10'), true);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.2.0-beta.2');
    updater.stop();
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('auto-updater rolls back dlcDir when outer swap fails', async () => {
  const tmp = makeTempDir('br-upd-rb-');
  const kp = crypto.generateKeyPairSync('ed25519');
  const pubRaw = kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');
  const v1 = makeSignedReleaseZip(kp, '0.1.0');
  const v2 = makeSignedReleaseZip(kp, '0.5.0');
  const env = seedInstall(tmp, v1.manifest);
  // Replace plugin.json with a non-empty directory to trigger a deterministic outer-swap error cross-platform
  const plugPath = path.join(env.pluginDir, 'plugin.json');
  fs.rmSync(plugPath, { force: true });
  fs.mkdirSync(plugPath, { recursive: true });
  fs.writeFileSync(path.join(plugPath, 'lock.txt'), 'locked');

  const srv = await startMockServer((req, res) => {
    if (req.url === '/releases/latest') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        tag_name: 'v0.5.0',
        assets: [{ name: 'borealis-v0.5.0.zip', size: v2.zipBuf.length, browser_download_url: `${srv.baseUrl}/dl/v5.zip` }],
      }));
      return;
    }
    if (req.url === '/dl/v5.zip') {
      res.writeHead(200, { 'Content-Type': 'application/zip' });
      res.end(v2.zipBuf);
      return;
    }
    res.writeHead(404); res.end();
  });

  try {
    writeStandaloneConfig({ autoUpdate: true, updateApiBase: srv.baseUrl }, env.configPath);
    const updater = createAutoUpdater({
      pluginDir: env.pluginDir,
      dlcDir: env.dlcDir,
      configPath: env.configPath,
      statePath: env.statePath,
      stagingDir: path.join(tmp, 'staging'),
      pubkeys: [pubRaw],
    });
    const res = await updater.checkNow({ manual: true });
    assert.equal(res.ok, false);
    assert.match(res.error, /outer_target_is_directory|EISDIR|EPERM/i);
    assert.equal(JSON.parse(fs.readFileSync(path.join(env.dlcDir, 'dlc.manifest.json'), 'utf8')).version, '0.1.0');
    assert.equal(fs.readFileSync(path.join(env.dlcDir, 'borealis-client.js'), 'utf8'), 'window.__testVer="0.1.0";\n');
    assert.equal(updater.getStatus().currentVersion, '0.1.0');
    assert.equal(fs.readdirSync(env.pluginDir).some((n) => n.includes('.bak-') || n.includes('.stage-')), false);
    updater.stop();
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('local ZIP header and file/directory ambiguity fail before use', () => {
  const z = createZipBuffer([{ path: 'one', data: Buffer.from('1') }]);
  z[30] ^= 1;
  assert.equal(parseZipBuffer(z).error, 'zip_local_header_mismatch');
  const conflict = createZipBuffer(['one/two', 'ONE'].map(path => ({ path, data: Buffer.from('2') })));
  assert.equal(parseZipBuffer(conflict).error, 'zip_path_conflict');
});

test('updates bind the signed version and shell bytes, old releases update DLC only', async (t) => {
  const tmp = makeTempDir('br-upgrade-');
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const kp = crypto.generateKeyPairSync('ed25519');
  const env = seedInstall(tmp, makeSignedReleaseZip(kp, '0.1.0').manifest);
  const pubkeys = [kp.publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64')];
  let release = makeSignedReleaseZip(kp, '0.1.0');
  const url = 'https://github.com/example/test.zip';
  const updater = createAutoUpdater({ ...env, pubkeys, fetchImpl: async target => target === url
    ? new Response(release.zipBuf)
    : Response.json({ tag_name: 'v0.2.0', assets: [{ name: 'borealis-v0.2.0.zip', browser_download_url: url }] }) });
  assert.equal((await updater.checkNow()).error, 'signed_version_mismatch');
  release = makeSignedReleaseZip(kp, '0.2.0', { corruptShell: true });
  assert.equal((await updater.checkNow()).error, 'outer_sha256_mismatch');
  release = makeSignedReleaseZip(kp, '0.2.0', { legacy: true });
  const result = await updater.checkNow();
  assert.equal(result.applied, true);
  assert.equal(result.shellUpdated, false);
  assert.equal(fs.readFileSync(path.join(env.pluginDir, 'standalone', 'marker.txt'), 'utf8'), 'shell-0.1.0');
  assert.equal((await updater.applyPending()).error, 'stale_signed_version');
  updater.stop();
});

test('yield aborts a pending request without writing update state or starting another download', async t => {
  const tmp = makeTempDir('br-abort-');
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const env = seedInstall(tmp, { version: '0.1.0' });
  let observed;
  const updater = createAutoUpdater({ ...env, fetchImpl: (_url, { signal }) => {
    observed = signal;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  } });
  const checking = updater.checkNow();
  updater.stop();
  assert.equal(observed.aborted, true);
  assert.equal((await checking).error, 'updater_stopped');
  assert.equal(fs.existsSync(env.statePath), false);
});

test('update errors never propagate raw exception data to state or the renderer', async t => {
  const root = makeTempDir('br-private-error-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const env = seedInstall(root, { version: '0.1.0' });
  const events = [];
  const updater = createAutoUpdater({ ...env,
    onStateChange: event => events.push(event),
    fetchImpl: async () => { throw new Error('private-marker/files?session=private-marker'); },
  });
  const res = await updater.checkNow({ manual: true });
  assert.equal(res.error, 'update_failed');
  assert.doesNotMatch(JSON.stringify([events, updater.getStatus(), fs.readFileSync(env.statePath, 'utf8')]), /private-marker/);
  updater.stop();
});

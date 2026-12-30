import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { canonicalJson } from '../standalone/dlc-loader.mjs';
import { createStandaloneDaemon } from '../standalone/main.mjs';
import { detectPrismStatus } from '../standalone/prism-detector.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAIN_MJS = path.join(ROOT_DIR, 'standalone', 'main.mjs');

function makeTempRoot(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeJson(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function createSignedTempDlc(dlcDir, version = '0.2.3-test.1') {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubSpki = publicKey.export({ format: 'der', type: 'spki' });
  const pubB64 = Buffer.from(pubSpki.subarray(-32)).toString('base64');

  const files = {
    'borealis-tokens.css': ':root{--b-bg:#141820}\n',
    'borealis-client.js': 'window.__agPrismThemePack={init(c){this._c=c},syncConfig(c){this._c=c},getStatus(){return{status:"ready"}},destroy(){}};\n',
  };
  const integrityFiles = {};
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dlcDir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const buf = Buffer.from(content, 'utf8');
    fs.writeFileSync(abs, buf);
    integrityFiles[rel] = crypto.createHash('sha256').update(buf).digest('hex');
  }
  const unsigned = {
    id: 'theme-borealis',
    kind: 'theme',
    themeId: 'borealis',
    version,
    entry: { styles: { core: ['borealis-tokens.css'], home: [], workspace: [] }, engines: [], scripts: ['borealis-client.js'] },
    integrity: { sigVersion: 2, algorithm: 'sha256', sigAlg: 'ed25519', files: integrityFiles },
  };
  const payload = `obsidian-prism-dlc-v2\n${canonicalJson(unsigned)}`;
  unsigned.integrity.signature = crypto.sign(null, Buffer.from(payload, 'utf8'), privateKey).toString('base64');
  writeJson(path.join(dlcDir, 'dlc.manifest.json'), unsigned);
  return pubB64;
}

function makeMockWsFactory(log) {
  return class MockWebSocket {
    constructor(url) {
      this.url = url;
      this.listeners = new Map();
      this.closed = false;
      this.state = { hasRealPrism: false, hasPack: false, hasStandalone: false, codeHash: '' };
      log.connects += 1;
      queueMicrotask(() => this._emit('open', {}));
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    _emit(type, evt) { for (const fn of this.listeners.get(type) || []) fn(evt); }
    send(raw) {
      const msg = JSON.parse(raw);
      let result = {};
      if (msg.method === 'Runtime.evaluate') {
        const expr = String(msg.params?.expression || '');
        if (expr.includes('api.init(cfg)')) {
          this.state.hasPack = true;
          this.state.hasStandalone = true;
          log.injects += 1;
          result = { result: { value: { ok: true, codeHash: 'h1' } } };
        } else if (expr.includes('hasRealPrism') && expr.includes('hasStandalone')) {
          result = { result: { value: { ...this.state } } };
        } else if (expr.includes('delete window.__agBrStandaloneInjected')) {
          this.state.hasPack = false;
          this.state.hasStandalone = false;
          log.destroys += 1;
          result = { result: { value: { ok: true } } };
        } else {
          result = { result: { value: true } };
        }
      }
      queueMicrotask(() => {
        if (!this.closed) this._emit('message', { data: JSON.stringify({ id: msg.id, result }) });
      });
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      log.closes += 1;
      queueMicrotask(() => this._emit('close', {}));
    }
  };
}

test('prism-detector: distinguishes leftover dirs, plugins.json disable, wrong manifest, and startup race', () => {
  const root = makeTempRoot('br-prism-yield-det-');
  try {
    const geminiDir = path.join(root, '.gemini');
    const prismDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const hostCfg = path.join(geminiDir, 'config', 'config.json');
    const pluginsCfg = path.join(geminiDir, 'config', 'plugins.json');

    // Leftover empty directory / stale logs without plugin.json -> not installed
    fs.mkdirSync(path.join(prismDir, 'backups'), { recursive: true });
    fs.writeFileSync(path.join(prismDir, 'daemon.log'), 'stale', 'utf8');
    const sEmpty = detectPrismStatus({ homeDir: root, geminiDir });
    assert.equal(sEmpty.installed, false);
    assert.equal(sEmpty.shouldYield, false);

    // Corrupt or unrelated plugin.json -> not installed
    fs.writeFileSync(path.join(prismDir, 'plugin.json'), '{bad-json', 'utf8');
    assert.equal(detectPrismStatus({ homeDir: root, geminiDir }).installed, false);
    writeJson(path.join(prismDir, 'plugin.json'), { name: 'other-plugin', version: '1.0.0' });
    assert.equal(detectPrismStatus({ homeDir: root, geminiDir }).installed, false);

    // Valid plugin.json + explicit enabled:true in config.json, BEFORE .daemon.pid exists -> shouldYield=true
    writeJson(path.join(prismDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.3' });
    writeJson(hostCfg, { plugins: { 'obsidian-prism': { enabled: true } } });
    const sRace = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: () => false });
    assert.equal(sRace.installed, true);
    assert.equal(sRace.enabled, true);
    assert.equal(sRace.explicitEnabled, true);
    assert.equal(sRace.daemonAlive, false);
    assert.equal(sRace.active, false);
    assert.equal(sRace.shouldYield, true, 'explicitly enabled Prism must yield during startup before .daemon.pid exists');

    // Explicit disable in plugins.json overrides config.json -> enabled=false, shouldYield=false
    writeJson(pluginsCfg, { 'obsidian-prism': { enabled: false } });
    const sDisabled = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: () => true });
    assert.equal(sDisabled.enabled, false);
    assert.equal(sDisabled.shouldYield, false);
    assert.equal(sDisabled.reason, 'disabled-in-host-config');

    // Remove plugins.json override, re-verify live daemon -> shouldYield=true, active=true
    fs.unlinkSync(pluginsCfg);
    writeJson(path.join(prismDir, '.daemon.pid'), { pid: 12345, token: 'ok' });
    const sLive = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: (pid) => pid === 12345 });
    assert.equal(sLive.active, true);
    assert.equal(sLive.shouldYield, true);
    assert.equal(sLive.reason, 'daemon-alive');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('standalone daemon: 1ms pre-check yields with 0 CDP/DOM/updater, logs once, and auto-reignites on uninstall/disable', async () => {
  const root = makeTempRoot('br-daemon-precheck-');
  const log = { connects: 0, injects: 0, destroys: 0, closes: 0, fetches: 0, messages: [] };
  let prismAlive = false;
  try {
    const geminiDir = path.join(root, '.gemini');
    const pluginDir = path.join(geminiDir, 'config', 'plugins', 'prism-borealis-console');
    const dlcDir = path.join(pluginDir, 'prism-dlc');
    const prismDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const hostCfg = path.join(geminiDir, 'config', 'config.json');
    const pluginsCfg = path.join(geminiDir, 'config', 'plugins.json');
    const portFile = path.join(root, 'DevToolsActivePort');

    const pubB64 = createSignedTempDlc(dlcDir);
    fs.writeFileSync(portFile, '9444\n/devtools/browser/test\n', 'utf8');
    writeJson(path.join(prismDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.3' });
    writeJson(hostCfg, { plugins: { 'obsidian-prism': { enabled: true } } });
    writeJson(path.join(geminiDir, 'antigravity', 'sidecar_data', 'prism-borealis-console', 'config.json'), {
      autoUpdate: false,
    });

    const daemon = createStandaloneDaemon({
      homeDir: root,
      geminiDir,
      pluginDir,
      dlcDir,
      prismPluginDir: prismDir,
      hostConfigPath: hostCfg,
      pluginsConfigPath: pluginsCfg,
      portFiles: [portFile],
      pubkeys: [pubB64],
      pollIntervalMs: 80,
      yieldPollIntervalMs: 120,
      logger: (m) => log.messages.push(m),
      isPidAlive: () => prismAlive,
      fetchImpl: async (url) => {
        log.fetches += 1;
        if (String(url).includes('/json/list')) {
          return {
            ok: true,
            json: async () => [{ id: 'w1', type: 'page', url: 'vscode-file://vscode-app/workbench.html', title: 'Antigravity', webSocketDebuggerUrl: 'ws://127.0.0.1:9444/devtools/page/w1' }],
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      },
      WebSocketImpl: makeMockWsFactory(log),
    });

    // Cold boot while Prism is installed & enabled (even before .daemon.pid exists)
    const res = await daemon.start({ claimPid: true });
    assert.equal(res.ok, true);
    assert.equal(res.mode, 'YIELD_TO_PRISM');
    assert.equal(log.fetches, 0, 'must not hit CDP /json/list while yielded');
    assert.equal(log.connects, 0, 'must open 0 CDP sockets while yielded');
    assert.equal(log.injects, 0, 'must inject 0 DOM while yielded');
    assert.equal(daemon.getStats().updaterActive, false, 'updater must stay stopped while yielded');
    assert.equal(daemon.getStats().hasCachedPayload, false, 'payload must not load while yielded');
    assert.equal(daemon.getStats().hasAssetHandler, false, 'assetHandler must stay lazy while yielded');

    // Multiple ticks while yielded must remain silent (single deduplicated log line) and 0 CDP
    await daemon.tick();
    await daemon.tick();
    assert.equal(log.messages.length, 1, 'repeated yield ticks must not spam logs');
    assert.equal(log.fetches, 0);
    assert.equal(log.connects, 0);

    // Disable Prism via plugins.json -> automatically wakes up into ALONE
    writeJson(pluginsCfg, { 'obsidian-prism': { enabled: false } });
    await daemon.tick();
    assert.equal(daemon.getMode(), 'ALONE');
    assert.equal(log.connects, 1);
    assert.equal(log.injects, 1);
    assert.equal(daemon.getStats().updaterActive, true);

    // Re-enable Prism -> detaches cleanly, stops updater, clears caches, back to 0-CDP standby
    fs.unlinkSync(pluginsCfg);
    await daemon.tick();
    assert.equal(daemon.getMode(), 'YIELD_TO_PRISM');
    assert.equal(daemon.getSessionCount(), 0);
    assert.equal(log.destroys, 1);
    assert.equal(log.closes, 1);
    assert.equal(daemon.getStats().updaterActive, false);
    assert.equal(daemon.getStats().hasCachedPayload, false);

    // Uninstall Prism (remove plugin.json, leave backups dir) -> auto-reignites again
    fs.unlinkSync(path.join(prismDir, 'plugin.json'));
    fs.mkdirSync(path.join(prismDir, 'backups'), { recursive: true });
    await daemon.tick();
    assert.equal(daemon.getMode(), 'ALONE');
    assert.equal(log.injects, 2);

    await daemon.stop();
    assert.equal(fs.existsSync(daemon.paths.pidLockPath), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('standalone main.mjs: stays quietly alive (no exit 0 restart loop) when Prism is active', async () => {
  const root = makeTempRoot('br-daemon-proc-');
  try {
    const geminiDir = path.join(root, '.gemini');
    const prismDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const hostCfg = path.join(geminiDir, 'config', 'config.json');
    writeJson(path.join(prismDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.3' });
    writeJson(hostCfg, { plugins: { 'obsidian-prism': { enabled: true } } });

    const child = spawn(process.execPath, [MAIN_MJS], {
      env: { ...process.env, HOME: root, USERPROFILE: root },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += String(d); });
    child.stderr.on('data', (d) => { stderr += String(d); });

    await new Promise((resolve) => setTimeout(resolve, 650));
    assert.equal(child.exitCode, null, `daemon must stay resident in standby instead of exiting (stdout=${stdout}, stderr=${stderr})`);
    assert.equal(stderr, '');
    const yieldLines = stdout.split(/\r?\n/).filter((l) => l.includes('Yielding to Obsidian Prism'));
    assert.equal(yieldLines.length, 1, `expected single deduplicated standby log line, got: ${stdout}`);

    const exitPromise = new Promise((resolve) => child.once('exit', (code, sig) => resolve({ code, sig })));
    child.kill('SIGTERM');
    await exitPromise;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('modified standalone files stay within 40,960 B, LF, no BOM, and contain zero internal codes', () => {
  for (const rel of ['standalone/constants.mjs', 'standalone/prism-detector.mjs', 'standalone/main.mjs', 'tests/standalone-prism-yield.test.mjs']) {
    const fp = path.join(ROOT_DIR, rel);
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= 40960, `${rel} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'UTF-8 BOM forbidden');
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, 'CRLF forbidden');
    assert.equal(/\bTH-\d{3}\b/.test(txt), false, `internal code forbidden in ${rel}`);
  }
});

test('daemon retires the last page, rejects foreign sockets and drops a late handshake after stop', async t => {
  const root = makeTempRoot('br-targets-');
  const dlcDir = path.join(root, 'prism-dlc');
  const pub = createSignedTempDlc(dlcDir);
  let pages = ['first', 'second', 'remote'];
  const log = { connects: 0, injects: 0, destroys: 0, closes: 0 };
  let open;
  class DelayedSocket extends makeMockWsFactory(log) {
    _emit(type, evt) {
      if (type === 'open' && this.url.endsWith('/later')) open = () => super._emit(type, evt);
      else super._emit(type, evt);
    }
  }
  const daemon = createStandaloneDaemon({
    homeDir: root, pluginDir: root, dlcDir, pubkeys: [pub], port: 9444,
    WebSocketImpl: DelayedSocket, logger: null, pollIntervalMs: 10000,
    fetchImpl: async () => ({ ok: true, json: async () => pages.map(id => ({
      id, type: 'page', url: 'app://-/workbench.html',
      webSocketDebuggerUrl: 'ws://' + (id === 'remote' ? 'example.invalid' : '127.0.0.1') + ':9444/devtools/page/' + id,
    })) }),
  });
  t.after(async () => { await daemon.stop(); fs.rmSync(root, { recursive: true, force: true }); });
  await daemon.start();
  assert.equal(daemon.getSessionCount(), 2);
  pages = [];
  await daemon.tick();
  assert.equal(log.closes, 2);
  pages = ['later'];
  const pending = daemon.tick();
  await new Promise(resolve => setImmediate(resolve));
  await daemon.stop();
  open();
  await pending;
  assert.equal(log.closes, 3);
  assert.equal(log.injects, 2);
  assert.equal(daemon.getSessionCount(), 0);
});

test('explicit ownership wakes on atomic plugins/config overrides without crashing on Windows', async t => {
  const homeDir = makeTempRoot('br-watch-');
  const configDir = path.join(homeDir, '.gemini', 'config');
  const plugin = path.join(configDir, 'plugins', 'obsidian-prism');
  writeJson(path.join(plugin, 'plugin.json'), { name: 'obsidian-prism' });
  writeJson(path.join(configDir, 'config.json'), { plugins: { 'obsidian-prism': { enabled: true } } });
  const isWin = process.platform === 'win32';
  const daemon = createStandaloneDaemon({
    homeDir, logger: null, portFiles: [path.join(homeDir, 'absent')], yieldPollIntervalMs: isWin ? 50 : 60000,
  });
  t.after(async () => { await daemon.stop(); fs.rmSync(homeDir, { recursive: true, force: true }); });
  await daemon.start();
  if (isWin) {
    assert.equal(daemon.getStats().watching, false);
    assert.equal(daemon.getStats().polling, true);
  } else {
    assert.equal(daemon.getStats().watching, true);
    assert.equal(daemon.getStats().polling, false);
  }
  // Atomic config.json.tmp -> config.json rename inside watched config dir must never crash
  writeJson(path.join(configDir, 'config.json.tmp'), { plugins: { 'obsidian-prism': { enabled: true } }, note: 'atomic' });
  fs.renameSync(path.join(configDir, 'config.json.tmp'), path.join(configDir, 'config.json'));
  assert.equal(daemon.getMode(), 'YIELD_TO_PRISM');
  // Atomic plugins.json override wakes daemon into ALONE
  writeJson(path.join(configDir, 'next'), { 'obsidian-prism': { enabled: false } });
  fs.renameSync(path.join(configDir, 'next'), path.join(configDir, 'plugins.json'));
  for (let i = 0; i < 100 && daemon.getMode() !== 'ALONE'; i++) {
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.equal(daemon.getMode(), 'ALONE');
  assert.equal(daemon.getStats().watching, false);
  assert.equal(daemon.getStats().updaterActive, true);
  await daemon.stop();
  assert.equal(daemon.getStats().polling, false);
});

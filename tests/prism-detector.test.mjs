import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { isEligibleTarget } from '../standalone/cdp-client.mjs';
import { canonicalJson } from '../standalone/dlc-loader.mjs';
import { createStandaloneDaemon } from '../standalone/main.mjs';
import { detectPrismStatus, notifyPrismConfigRefresh } from '../standalone/prism-detector.mjs';

function makeTempRoot(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeJson(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function createSignedTempDlc(dlcDir, version = '0.2.0-test.1') {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubSpki = publicKey.export({ format: 'der', type: 'spki' });
  const pubB64 = Buffer.from(pubSpki.subarray(-32)).toString('base64');

  const files = {
    'borealis-tokens.css': ':root{--b-bg:#141820}\n',
    'borealis-home.css': '/*!@BR_HOME_S*/.home{color:#fff}/*!@BR_HOME_E*/\n',
    'borealis-ws.css': '/*!@BR_WS_S*/.ws{color:#eee}/*!@BR_WS_E*/\n',
    'borealis-client.js': 'window.__agPrismThemePack={init(c){this._c=c},syncConfig(c){this._c=c},getStatus(){return{status:"ready"}},destroy(){}};\n',
    'assets/sample.webp': Buffer.from('RIFF\x00\x00\x00\x00WEBPVP8 '),
  };

  fs.mkdirSync(path.join(dlcDir, 'assets'), { recursive: true });
  const integrityFiles = {};
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dlcDir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    fs.writeFileSync(abs, buf);
    integrityFiles[rel] = crypto.createHash('sha256').update(buf).digest('hex');
  }

  const unsigned = {
    id: 'theme-borealis',
    kind: 'theme',
    themeId: 'borealis',
    version,
    entry: {
      styles: {
        core: ['borealis-tokens.css'],
        home: ['borealis-home.css'],
        workspace: ['borealis-ws.css'],
      },
      engines: [],
      scripts: ['borealis-client.js'],
    },
    integrity: {
      sigVersion: 2,
      algorithm: 'sha256',
      sigAlg: 'ed25519',
      files: integrityFiles,
    },
  };
  const payload = `obsidian-prism-dlc-v2\n${canonicalJson(unsigned)}`;
  const signature = crypto.sign(null, Buffer.from(payload, 'utf8'), privateKey).toString('base64');
  unsigned.integrity.signature = signature;
  writeJson(path.join(dlcDir, 'dlc.manifest.json'), unsigned);
  return pubB64;
}

function makeMockWsFactory(log) {
  return class MockWebSocket {
    constructor(url) {
      this.url = url;
      this.listeners = new Map();
      this.closed = false;
      this.state = {
        hasRealPrism: false,
        hasPack: false,
        hasStandalone: false,
        codeHash: '',
      };
      log.sockets.push(this);
      queueMicrotask(() => this._emit('open', {}));
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    _emit(type, evt) {
      for (const fn of this.listeners.get(type) || []) fn(evt);
    }
    send(raw) {
      const msg = JSON.parse(raw);
      log.sent.push(msg);
      let result = {};
      if (msg.method === 'Runtime.addBinding') {
        log.bindings.push(msg.params?.name);
      } else if (msg.method === 'Runtime.evaluate') {
        const expr = String(msg.params?.expression || '');
        if (expr.includes('api.init(cfg)')) {
          const m = expr.match(/__borealisCodeHash\s*=\s*"([^"]+)"/);
          this.state.hasPack = true;
          this.state.hasStandalone = true;
          this.state.codeHash = m ? m[1] : 'hash';
          log.injectCalls += 1;
          result = { result: { value: { ok: true, codeHash: this.state.codeHash } } };
        } else if (expr.includes("mode: 'sync'")) {
          log.syncCalls += 1;
          result = { result: { value: { ok: true, mode: 'sync' } } };
        } else if (expr.includes('hasRealPrism') && expr.includes('hasStandalone')) {
          result = { result: { value: { ...this.state } } };
        } else if (expr.includes('delete window.__agBrStandaloneInjected')) {
          this.state.hasPack = false;
          this.state.hasStandalone = false;
          log.destroyCalls += 1;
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
      log.closeCalls += 1;
      queueMicrotask(() => this._emit('close', {}));
    }
  };
}

test('detectPrismStatus covers all 4 states cleanly in isolated sandbox', () => {
  const root = makeTempRoot('br-prism-detect-');
  try {
    const geminiDir = path.join(root, '.gemini');
    const prismPluginDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const hostConfigPath = path.join(geminiDir, 'config', 'config.json');

    // 1. Not installed
    const s1 = detectPrismStatus({ homeDir: root, geminiDir });
    assert.equal(s1.installed, false);
    assert.equal(s1.enabled, false);
    assert.equal(s1.daemonAlive, false);
    assert.equal(s1.active, false);
    assert.equal(s1.reason, 'not-installed');

    // 2. Installed but disabled in host config
    writeJson(path.join(prismPluginDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.1' });
    writeJson(hostConfigPath, { plugins: { 'obsidian-prism': { enabled: false } } });
    const s2 = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: () => true });
    assert.equal(s2.installed, true);
    assert.equal(s2.enabled, false);
    assert.equal(s2.active, false);
    assert.equal(s2.reason, 'disabled-in-host-config');

    // 3. Enabled but stale/zombie .daemon.pid
    writeJson(hostConfigPath, { plugins: { 'obsidian-prism': { enabled: true } } });
    writeJson(path.join(prismPluginDir, '.daemon.pid'), { pid: 999991, token: 'zombie' });
    const s3 = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: () => false });
    assert.equal(s3.installed, true);
    assert.equal(s3.enabled, true);
    assert.equal(s3.daemonAlive, false);
    assert.equal(s3.active, false);
    assert.equal(s3.pid, 0);
    assert.equal(s3.reason, 'pid-not-alive');

    // 4. Enabled and live PID alive
    writeJson(path.join(prismPluginDir, '.daemon.pid'), { pid: 42424, token: 'live-tok' });
    const s4 = detectPrismStatus({ homeDir: root, geminiDir, isPidAlive: (pid) => pid === 42424 });
    assert.equal(s4.installed, true);
    assert.equal(s4.enabled, true);
    assert.equal(s4.daemonAlive, true);
    assert.equal(s4.active, true);
    assert.equal(s4.pid, 42424);
    assert.equal(s4.reason, 'daemon-alive');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('notifyPrismConfigRefresh clears themePack cache and preserves existing Prism config', () => {
  const root = makeTempRoot('br-prism-refresh-');
  try {
    const geminiDir = path.join(root, '.gemini');
    const prismDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const cacheFile = path.join(prismDir, '.bundle-cache', 'ch-themePack.json');
    const prismCfg = path.join(prismDir, 'config.json');
    writeJson(cacheFile, { hash: 'abc' });
    writeJson(prismCfg, { themeId: 'borealis', themeOverride: 'dark', motionLevel: 'ultra', customFlag: 7 });

    const res = notifyPrismConfigRefresh({ homeDir: root, geminiDir });
    assert.equal(res.ok, true);
    assert.equal(res.cacheCleared, true);
    assert.equal(res.configTouched, true);
    assert.equal(fs.existsSync(cacheFile), false);

    const after = JSON.parse(fs.readFileSync(prismCfg, 'utf8'));
    assert.equal(after.themeId, 'borealis');
    assert.equal(after.themeOverride, 'dark');
    assert.equal(after.motionLevel, 'ultra');
    assert.equal(after.customFlag, 7);
    assert.equal(typeof after._borealisSyncAt, 'number');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('isEligibleTarget allows main workbench targets and blocks overlays/devtools/launchpad', () => {
  const ws = 'ws://127.0.0.1:9222/devtools/page/1';
  assert.equal(isEligibleTarget({ type: 'page', url: 'vscode-file://vscode-app/workbench.html', title: 'Antigravity', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'app://-/workbench.html', title: 'Workspace', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/c/123', title: 'Antigravity', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/c/456', title: 'Sub-window', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/workbench.html', title: 'Workspace', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/', title: '', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'https://127.0.0.1:3454/', title: '', webSocketDebuggerUrl: ws }), true);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/unrelated', title: 'Other App', webSocketDebuggerUrl: ws }), false);

  assert.equal(isEligibleTarget({ type: 'page', url: 'devtools://devtools/bundled/inspector.html', title: 'DevTools', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'page', url: 'plugin://obsidian-prism/panel.html', title: 'Plugin', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'page', url: 'agy-mcp-app://widget/1', title: 'MCP', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/launchpad.html', title: 'Antigravity', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'page', url: 'http://127.0.0.1:3454/viewer/1', title: 'Antigravity', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'iframe', url: 'vscode-file://vscode-app/workbench.html', title: 'Antigravity', webSocketDebuggerUrl: ws }), false);
  assert.equal(isEligibleTarget({ type: 'page', url: 'https://example.com/', title: 'Antigravity', webSocketDebuggerUrl: ws }), false);
});

test('createStandaloneDaemon switches cleanly ALONE -> YIELD_TO_PRISM -> ALONE', async () => {
  const root = makeTempRoot('br-daemon-fsm-');
  const log = { sockets: [], sent: [], bindings: [], injectCalls: 0, syncCalls: 0, destroyCalls: 0, closeCalls: 0 };
  let prismAlive = false;
  try {
    const geminiDir = path.join(root, '.gemini');
    const pluginDir = path.join(geminiDir, 'config', 'plugins', 'prism-borealis-console');
    const dlcDir = path.join(pluginDir, 'prism-dlc');
    const prismPluginDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const hostConfigPath = path.join(geminiDir, 'config', 'config.json');
    const portFile = path.join(root, 'DevToolsActivePort');

    const pubB64 = createSignedTempDlc(dlcDir);
    fs.writeFileSync(portFile, '9333\n/devtools/browser/test\n', 'utf8');
    // Pre-write standalone config with invalid updateApiBase disabled / manual check mode
    writeJson(path.join(geminiDir, 'antigravity', 'sidecar_data', 'prism-borealis-console', 'config.json'), {
      autoUpdate: false,
      themeOverride: 'dark',
      borealisHomePreset: 'deep_night',
    });

    const fetchImpl = async (url) => {
      if (String(url).includes('/json/list')) {
        return {
          ok: true,
          json: async () => [
            { id: 'devtools', type: 'page', url: 'devtools://devtools/inspector.html', title: 'DevTools', webSocketDebuggerUrl: 'ws://127.0.0.1:9333/devtools/page/dt' },
            { id: 'main-win', type: 'page', url: 'vscode-file://vscode-app/workbench.html', title: 'Antigravity', webSocketDebuggerUrl: 'ws://127.0.0.1:9333/devtools/page/main' },
          ],
        };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };

    const daemon = createStandaloneDaemon({
      homeDir: root,
      geminiDir,
      pluginDir,
      dlcDir,
      prismPluginDir,
      hostConfigPath,
      portFiles: [portFile],
      pubkeys: [pubB64],
      pollIntervalMs: 5000,
      heartbeatMs: 0,
      isPidAlive: () => prismAlive,
      fetchImpl,
      WebSocketImpl: makeMockWsFactory(log),
    });

    // 1. Start without Prism -> ALONE, injects payload + 3 bindings
    const started = await daemon.start({ claimPid: true });
    assert.equal(started.ok, true);
    assert.equal(daemon.getMode(), 'ALONE');
    assert.equal(daemon.getSessionCount(), 1);
    assert.equal(log.injectCalls, 1);
    assert.deepEqual(log.bindings.sort(), ['__agBrStandaloneAction', '__agPrismSetting', '__agPrismThemeAssetCall']);

    // 2. Install & activate Prism -> tick() transitions ALONE -> YIELD_TO_PRISM & tears down CDP
    writeJson(path.join(prismPluginDir, 'plugin.json'), { name: 'obsidian-prism', version: '1.1.1' });
    writeJson(hostConfigPath, { plugins: { 'obsidian-prism': { enabled: true } } });
    writeJson(path.join(prismPluginDir, '.daemon.pid'), { pid: 51515, token: 'prism-live' });
    prismAlive = true;

    await daemon.tick();
    assert.equal(daemon.getMode(), 'YIELD_TO_PRISM');
    assert.equal(daemon.getSessionCount(), 0);
    assert.equal(log.destroyCalls, 1);
    assert.equal(log.closeCalls, 1);

    // 3. Disable or uninstall Prism -> tick() transitions YIELD_TO_PRISM -> ALONE & re-ignites injection
    writeJson(hostConfigPath, { plugins: { 'obsidian-prism': { enabled: false } } });
    prismAlive = false;

    await daemon.tick();
    assert.equal(daemon.getMode(), 'ALONE');
    assert.equal(daemon.getSessionCount(), 1);
    assert.equal(log.injectCalls, 2);

    await daemon.stop();
    assert.equal(daemon.getSessionCount(), 0);
    assert.equal(fs.existsSync(daemon.paths.pidLockPath), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('target selection rejects unrelated local pages even when their titles resemble the host', () => {
  const target = { type: 'page', title: 'Antigravity', webSocketDebuggerUrl: 'ws://127.0.0.1:9001/devtools/page/x' };
  for (const url of ['file:///temp/report.html', 'file://example.invalid/workbench.html',
    'app://-/preferences.html', 'vscode-file://other/workbench.html']) {
    assert.equal(isEligibleTarget({ ...target, url }), false);
  }
  assert.equal(isEligibleTarget({ ...target, title: '', url: 'https://127.0.0.1:9001/notes' }), false);
});

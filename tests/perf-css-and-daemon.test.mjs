import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createAssetRpcHandler } from '../standalone/asset-rpc.mjs';
import { CdpSession } from '../standalone/cdp-client.mjs';
import {
  DEFAULT_CONFIG,
  patchStandaloneConfig,
  readStandaloneConfig,
  writeStandaloneConfig,
} from '../standalone/config-store.mjs';
import { canonicalJson, splitBorealisCss } from '../standalone/dlc-loader.mjs';
import { createStandaloneDaemon } from '../standalone/main.mjs';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const SELF_PATH = fileURLToPath(import.meta.url);

const OWNED_CSS = [
  'prism-dlc/borealis-styles-islands.css',
  'prism-dlc/borealis-styles-islands-continued.css',
  'prism-dlc/borealis-styles-prism-addons.css',
  'prism-dlc/borealis-styles-prism-addons-continued.css',
  'prism-dlc/borealis-styles-motion.css',
  'prism-dlc/borealis-styles-motion-continued.css',
  'prism-dlc/borealis-styles-composer.css',
  'prism-dlc/borealis-styles-composer-continued.css',
  'prism-dlc/borealis-styles-sidebar.css',
  'prism-dlc/borealis-styles-sidebar-continued.css',
  'prism-dlc/borealis-styles-living.css',
];

const OWNED_DAEMON = [
  'standalone/main.mjs',
  'standalone/asset-rpc.mjs',
  'standalone/cdp-client.mjs',
  'standalone/config-store.mjs',
];

const readRel = (rel) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
const readDlcCss = (rel) => readDlcGroup(rel.replace(/^prism-dlc\//, ''), DLC_DIR);

function splitTop(str, sep) {
  const out = [];
  let cur = '';
  let p = 0;
  let b = 0;
  let q = '';
  for (let i = 0; i < str.length; i += 1) {
    const c = str[i];
    if (q) {
      cur += c;
      if (c === q && str[i - 1] !== '\\') q = '';
      continue;
    }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '(') p += 1;
    else if (c === ')') p = Math.max(0, p - 1);
    else if (c === '[') b += 1;
    else if (c === ']') b = Math.max(0, b - 1);
    if (c === sep && p === 0 && b === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function getRightmostCompound(sel) {
  let p = 0;
  let b = 0;
  let q = '';
  let last = -1;
  for (let i = 0; i < sel.length; i += 1) {
    const c = sel[i];
    if (q) { if (c === q && sel[i - 1] !== '\\') q = ''; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '(') p += 1;
    else if (c === ')') p = Math.max(0, p - 1);
    else if (c === '[') b += 1;
    else if (c === ']') b = Math.max(0, b - 1);
    if (p === 0 && b === 0 && (c === ' ' || c === '>' || c === '+' || c === '~')) last = i;
  }
  return sel.slice(last + 1).trim();
}

function stripParens(sel) {
  let out = '';
  let d = 0;
  for (let i = 0; i < sel.length; i += 1) {
    if (sel[i] === '(') d += 1;
    else if (sel[i] === ')') d = Math.max(0, d - 1);
    else if (d === 0) out += sel[i];
  }
  return out;
}

function auditCssUniversalRules(src) {
  const pureRmIs = [];
  const multiParentAmp = [];
  const walk = (txt, parentSels = []) => {
    let i = 0;
    while (i < txt.length) {
      while (i < txt.length && /\s/.test(txt[i])) i += 1;
      if (i >= txt.length) break;
      if (txt.startsWith('/*', i)) {
        const e = txt.indexOf('*/', i + 2);
        i = e < 0 ? txt.length : e + 2;
        continue;
      }
      const start = i;
      let p = 0;
      let b = 0;
      let q = '';
      while (i < txt.length) {
        const c = txt[i];
        if (q) { if (c === q && txt[i - 1] !== '\\') q = ''; i += 1; continue; }
        if (c === '"' || c === "'") { q = c; i += 1; continue; }
        if (txt.startsWith('/*', i)) {
          const e = txt.indexOf('*/', i + 2);
          i = e < 0 ? txt.length : e + 2;
          continue;
        }
        if (c === '(') p += 1;
        else if (c === ')') p = Math.max(0, p - 1);
        else if (c === '[') b += 1;
        else if (c === ']') b = Math.max(0, b - 1);
        if (p === 0 && b === 0 && (c === '{' || c === ';')) break;
        i += 1;
      }
      if (i >= txt.length) break;
      if (txt[i] === ';') { i += 1; continue; }
      const header = txt.slice(start, i).trim();
      const blockStart = i + 1;
      let depth = 1;
      i += 1;
      q = '';
      while (i < txt.length && depth > 0) {
        const c = txt[i];
        if (q) { if (c === q && txt[i - 1] !== '\\') q = ''; i += 1; continue; }
        if (c === '"' || c === "'") { q = c; i += 1; continue; }
        if (c === '{') depth += 1;
        else if (c === '}') depth -= 1;
        i += 1;
      }
      const body = txt.slice(blockStart, i - 1);
      if (header.startsWith('@keyframes')) continue;
      if (header.startsWith('@media') || header.startsWith('@container')) {
        walk(body, parentSels);
        continue;
      }
      const sels = splitTop(header, ',');
      for (const s of sels) {
        const rm = getRightmostCompound(s);
        const st = stripParens(rm);
        if (/:is\(/.test(rm) && !/#[A-Za-z0-9_-]|\.[A-Za-z0-9_-]|^[A-Za-z]|\[|^&/.test(st)) {
          pureRmIs.push(s);
        }
        if (parentSels.length > 1 && rm.startsWith('&') && !/#[A-Za-z0-9_-]|\.[A-Za-z0-9_-]|\[/.test(st)) {
          multiParentAmp.push(`${parentSels.join(',')} -> ${s}`);
        }
      }
      walk(body, sels);
    }
  };
  walk(src);
  return { pureRmIs, multiParentAmp };
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeJson(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

function createSignedTempDlc(dlcDir, version = '0.2.4-perf.1') {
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
    entry: {
      styles: { core: ['borealis-tokens.css'], home: [], workspace: [] },
      engines: [],
      scripts: ['borealis-client.js'],
    },
    integrity: { sigVersion: 2, algorithm: 'sha256', sigAlg: 'ed25519', files: integrityFiles },
  };
  const payload = `obsidian-prism-dlc-v2\n${canonicalJson(unsigned)}`;
  unsigned.integrity.signature = crypto.sign(null, Buffer.from(payload, 'utf8'), privateKey).toString('base64');
  writeJson(path.join(dlcDir, 'dlc.manifest.json'), unsigned);
  return pubB64;
}

test('CSS Part A1: islands.css gates .hv4-wavy-svg infinite animation to open Quotas island only', () => {
  const css = readDlcCss('prism-dlc/borealis-styles-islands.css');
  const baseLine = css.split('\n').find((l) => l.startsWith('.hv4-wavy-svg{')) || '';
  assert.ok(baseLine.length > 0, 'base .hv4-wavy-svg rule must exist');
  assert.equal(/animation\s*:/.test(baseLine), false, 'closed .hv4-wavy-svg must not declare infinite animation');
  assert.ok(
    css.includes('.hv4-island-stack[data-open="true"] .hv4-wavy-svg{animation:hv4-wavy-slide 3.4s linear infinite}'),
    '.hv4-wavy-svg animation must be scoped to .hv4-island-stack[data-open="true"]',
  );
  // Motion-off and win-blur pause guards stay intact
  assert.ok(css.includes('& .hv4-wavy-svg,& .hv4-live-dot{animation:none!important}'));
  assert.ok(css.includes('& .hv4-wavy-svg,& .hv4-live-dot{animation-play-state:paused!important}'));
});

test('CSS Part A2: motion.css unwraps nested :is(.sc-a,.sc-p...) and swarm-glyph wrappers out of universal_rules_', () => {
  const css = readDlcCss('prism-dlc/borealis-styles-motion.css');
  assert.ok(css.includes('.ag-br-sculpt-svg{transition:transform .28s var(--S,var(--b-sp));.sc-a,.sc-p{'));
  assert.ok(css.includes('.ag-br-swarm-glyph-wrap,.ag-br-swarm-glyph-slot{transition:color .65s var(--an);'));
  assert.equal(css.includes(':is(.ag-br-swarm-glyph-wrap,.ag-br-swarm-glyph-slot)'), false);
  assert.equal(css.includes('&,:is(.sc-a,.sc-p,.sc-m,.sc-d)'), false, 'all 3 pause/reduced-motion blocks must unwrap :is(.sc-a,.sc-p,.sc-m,.sc-d)');
  const unwrappedCount = (css.match(/&,\.sc-a,\.sc-p,\.sc-m,\.sc-d\{/g) || []).length;
  assert.equal(unwrappedCount, 3, 'expected all 3 sculpt pause/reduced-motion rules unwrapped');
  const audit = auditCssUniversalRules(css);
  // Single remaining L260 :is(.sc-a,.sc-p) is intentionally kept for read-only v023-craft-finale.test.mjs:645 parity
  assert.ok(audit.pureRmIs.length <= 1, `expected <= 1 pure rightmost :is() in motion.css, got ${audit.pureRmIs.length}`);
  assert.equal(audit.multiParentAmp.length, 0, 'motion.css must have 0 implicit multi-parent & universal rules');
});

test('CSS Part A3: composer.css uses [data-bh-cp] and eliminates universal_rules_ on takeover rules', () => {
  const busJs = readRel('prism-dlc/borealis-bus-router.js');
  assert.match(
    busJs,
    /\['bh-cp',\s*'\[data-testid="agent-input-box"\],\[data-testid="subagent-tab-composer"\],#antigravity\\\\\.agentSidePanelInputBox'\]/,
    'borealis-bus-router.js must stamp [data-bh-cp] on all 3 composer roots',
  );
  const css = readDlcCss('prism-dlc/borealis-styles-composer.css');
  assert.ok(css.includes('&[data-ag-borealis-polarity]:not([data-ag-borealis-home-active="1"]) [data-bh-cp]{'));
  assert.ok(css.includes('&:not([data-ag-borealis-home-active="1"]) [data-bh-cp]{[contenteditable="true"],[data-lexical-editor="true"],textarea{'));
  assert.equal(
    css.includes(':is([data-testid="agent-input-box"],[data-testid="subagent-tab-composer"],#antigravity\\.agentSidePanelInputBox)'),
    false,
    'redundant composer :is(...) selector must be replaced by [data-bh-cp]',
  );
  // Takeover rules remain in core (since .agy-takeover-frame is not in POP_LIVE_SEL) with 0 pure rightmost :is()
  assert.ok(css.includes('[data-testid="interaction-takeover-card"],.agy-takeover-frame{.agy-takeover-card,[data-testid="ask-question-card"]{'));
  assert.ok(css.includes('[data-testid="interaction-takeover-card"],.agy-takeover-frame,.agy-takeover-card{footer,[data-testid$="-actions"],[data-ag-br-takeover-footer="1"]{position:sticky!important;'));
  const audit = auditCssUniversalRules(css);
  assert.equal(audit.pureRmIs.length, 0, `composer.css must have 0 pure rightmost :is() rules, got: ${audit.pureRmIs.join(' | ')}`);
  assert.equal(audit.multiParentAmp.length, 0, 'composer.css must have 0 implicit multi-parent & universal rules');
});

test('CSS Part A4: sidebar.css eliminates all implicit multi-parent & and pure rightmost :is() universal_rules_', () => {
  const css = readDlcCss('prism-dlc/borealis-styles-sidebar.css');
  const audit = auditCssUniversalRules(css);
  assert.equal(audit.multiParentAmp.length, 0, `sidebar.css must have 0 implicit multi-parent & rules, got: ${audit.multiParentAmp.join(' | ')}`);
  assert.equal(audit.pureRmIs.length, 0, `sidebar.css must have 0 pure rightmost :is() rules, got: ${audit.pureRmIs.join(' | ')}`);
  assert.ok(css.includes('[data-bh-row]:hover,.ag-prism-part-conv-row:hover,.ag-prism-sb-row:hover{'));
  assert.ok(css.includes('[data-bh-row]:active,.ag-prism-part-conv-row:active,.ag-prism-sb-row:active{'));
  assert.ok(css.includes('[data-bh-row][data-selected="true"],[data-bh-row].is-active,[data-bh-row][data-active="1"],.ag-prism-part-conv-row[data-selected="true"],.ag-prism-part-conv-row.is-active,'));
});

test('CSS Part A5: prism-addons.css narrows .no-transitions (0 *), drops multi-parent &, and isolates AUX app-region rule in /*!@BR_AUX_S*/', () => {
  const addonsCss = readDlcCss('prism-dlc/borealis-styles-prism-addons.css');
  const livingCss = readDlcCss('prism-dlc/borealis-styles-living.css');

  // 0 universal * selectors in prism-addons.css
  const univStars = addonsCss.match(/(?:^|[{},;\s])\*(?=[\s{,:.\[#])/g) || [];
  assert.equal(univStars.length, 0, `prism-addons.css must have 0 universal * rules, got ${univStars.length}`);
  assert.ok(addonsCss.includes('&.no-transitions,.no-transitions{transition:none!important;animation:none!important;div,span,button,a,svg,path,section,aside,header,footer,main,nav,p,li,input,textarea,canvas,h1,h2,h3,ul,ol,img,label,g,circle,rect{transition:none!important;animation:none!important}}'));
  assert.equal(addonsCss.includes('.no-transitions>div'), false, '.no-transitions must freeze nested descendants at any depth, not only direct >div');
  assert.ok(addonsCss.includes('.ag-pp-drop-line::before,.ag-conv-drop-line::before{'));

  const addonsAudit = auditCssUniversalRules(addonsCss);
  assert.equal(addonsAudit.pureRmIs.length, 0, `prism-addons.css must have 0 pure rightmost :is(), got: ${addonsAudit.pureRmIs.join(' | ')}`);
  assert.equal(addonsAudit.multiParentAmp.length, 0, `prism-addons.css must have 0 implicit multi-parent &, got: ${addonsAudit.multiParentAmp.join(' | ')}`);

  // AUX-only app-region:no-drag rule moved out of living.css (WS) into prism-addons.css /*!@BR_AUX_S*/../*!@BR_AUX_E*/
  for (const tok of ['.agy-aux-tab', 'side-panel-tab-strip-scroller', 'side-panel-custom-extra-header', 'side-panel-custom-trailing-tabs']) {
    assert.equal(livingCss.includes(tok), false, `living.css must not keep AUX-only ${tok}`);
  }
  assert.ok(
    livingCss.includes('[data-main-content-header] div[style*="app-region: drag" i],[data-main-content-header] div[style*="app-region:drag" i],[data-main-content-header] header[style*="app-region: drag" i]'),
    'living.css must qualify app-region:drag attribute scan with div/header tags',
  );
  assert.equal(/\[data-main-content-header\]\s+\[style\*="app-region/i.test(livingCss), false, 'living.css must avoid bare untagged [style*="app-region"]');

  const livingAudit = auditCssUniversalRules(livingCss);
  // Single remaining pure :is() in living.css is holiday-hat-button (L63, asserted by composer-zindex-and-model-variants & v023-home-orb-lite)
  assert.ok(livingAudit.pureRmIs.length <= 1, `living.css pure rightmost :is() must be <= 1, got ${livingAudit.pureRmIs.length}`);
  assert.equal(livingAudit.multiParentAmp.length, 0);

  // Verify splitBorealisCss places .agy-aux-tab strictly inside /*@BR_AUX_S*/../*@BR_AUX_E*/ (0 leak into core or WS)
  const manifest = JSON.parse(readRel('prism-dlc/dlc.manifest.json'));
  const filesMap = new Map();
  const styles = manifest.entry.styles;
  for (const rel of [...styles.core, ...styles.home, ...styles.workspace]) {
    filesMap.set(rel, fs.readFileSync(path.join(DLC_DIR, rel)));
  }
  const merged = splitBorealisCss(manifest, filesMap);
  const auxS = merged.indexOf('/*@BR_AUX_S*/');
  const auxE = merged.indexOf('/*@BR_AUX_E*/');
  assert.ok(auxS >= 0 && auxE > auxS, 'merged CSS must include AUX slice markers');
  const auxSlice = merged.slice(auxS, auxE);
  const nonAux = merged.slice(0, auxS) + merged.slice(auxE);
  const auxRule = '.agy-aux-tab,[data-testid="side-panel-tab-strip-scroller"],[data-testid="side-panel-custom-extra-header"],[data-testid="side-panel-custom-trailing-tabs"]{-webkit-app-region:no-drag!important;app-region:no-drag!important}';
  assert.ok(auxSlice.includes(auxRule), 'AUX slice must contain moved app-region:no-drag rule');
  assert.equal(nonAux.includes(auxRule), false, 'moved AUX app-region:no-drag rule must NOT leak outside AUX slice');
  for (const tok of ['side-panel-tab-strip-scroller', 'side-panel-custom-extra-header', 'side-panel-custom-trailing-tabs']) {
    assert.equal(nonAux.includes(tok), false, `${tok} must NOT leak outside AUX slice`);
  }
});

test('Daemon Part B1: main.mjs skips redundant ensureBindings on steady-state ticks (80% RPC reduction) and self-heals on Ctrl+R reload', async () => {
  const tmp = makeTempDir('br-perf-main-');
  const calls = [];
  let activeWs = null;
  class TrackingWebSocket {
    constructor(url) {
      this.url = url;
      this.listeners = new Map();
      this.closed = false;
      this.state = { hasRealPrism: false, hasPack: false, hasStandalone: false, codeHash: '' };
      activeWs = this;
      queueMicrotask(() => this._emit('open', {}));
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    _emit(type, evt) { for (const fn of this.listeners.get(type) || []) fn(evt); }
    send(raw) {
      const msg = JSON.parse(raw);
      calls.push({ method: msg.method, name: msg.params?.name || '' });
      let result = {};
      if (msg.method === 'Runtime.evaluate') {
        const expr = String(msg.params?.expression || '');
        const hashMatch = expr.match(/__borealisCodeHash\s*=\s*"([0-9a-f]{64})"/);
        if (expr.includes('api.init(cfg)')) {
          this.state.hasPack = true;
          this.state.hasStandalone = true;
          if (hashMatch) this.state.codeHash = hashMatch[1];
          result = { result: { value: { ok: true, codeHash: this.state.codeHash } } };
        } else if (expr.includes('hasRealPrism') && expr.includes('hasStandalone')) {
          result = { result: { value: { ...this.state } } };
        } else {
          result = { result: { value: { ok: true } } };
        }
      }
      queueMicrotask(() => {
        if (!this.closed) this._emit('message', { data: JSON.stringify({ id: msg.id, result }) });
      });
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      queueMicrotask(() => this._emit('close', {}));
    }
  }

  try {
    const geminiDir = path.join(tmp, '.gemini');
    const pluginDir = path.join(geminiDir, 'config', 'plugins', 'prism-borealis-console');
    const dlcDir = path.join(pluginDir, 'prism-dlc');
    const prismDir = path.join(geminiDir, 'config', 'plugins', 'obsidian-prism');
    const portFile = path.join(tmp, 'DevToolsActivePort');
    const pubB64 = createSignedTempDlc(dlcDir);
    fs.writeFileSync(portFile, '9445\n/devtools/browser/test\n', 'utf8');
    writeJson(path.join(geminiDir, 'antigravity', 'sidecar_data', 'prism-borealis-console', 'config.json'), {
      autoUpdate: false,
    });

    const daemon = createStandaloneDaemon({
      homeDir: tmp,
      geminiDir,
      pluginDir,
      dlcDir,
      prismPluginDir: prismDir,
      portFiles: [portFile],
      pubkeys: [pubB64],
      pollIntervalMs: 10_000,
      heartbeatMs: 0,
      logger: null,
      fetchImpl: async (url) => {
        if (String(url).includes('/json/list')) {
          return {
            ok: true,
            json: async () => [{
              id: 'win-1',
              type: 'page',
              url: 'vscode-file://vscode-app/workbench.html',
              title: 'Antigravity',
              webSocketDebuggerUrl: 'ws://127.0.0.1:9445/devtools/page/win-1',
            }],
          };
        }
        return { ok: false, status: 404, json: async () => ({}) };
      },
      WebSocketImpl: TrackingWebSocket,
    });

    // Tick 1 (cold attach): probes, enables Runtime + 3 bindings, and injects pack
    const started = await daemon.start({ claimPid: false });
    assert.equal(started.ok, true);
    assert.equal(calls.filter((c) => c.method === 'Runtime.enable').length, 1);
    assert.equal(calls.filter((c) => c.method === 'Runtime.addBinding').length, 3);

    // Steady-state idle ticks (5 ticks): 0 Runtime.enable, 0 Runtime.addBinding, strictly 1 Runtime.evaluate probe/tick
    calls.length = 0;
    for (let i = 0; i < 5; i += 1) {
      await daemon.tick();
    }
    assert.equal(calls.filter((c) => c.method === 'Runtime.enable').length, 0, 'steady-state ticks must skip Runtime.enable');
    assert.equal(calls.filter((c) => c.method === 'Runtime.addBinding').length, 0, 'steady-state ticks must skip Runtime.addBinding');
    assert.equal(calls.length, 5, '5 steady-state ticks must send exactly 5 total CDP RPCs (1 probe/tick, 80% reduction)');

    // Simulated Ctrl+R reload: probe.hasPack drops to false -> self-heals bindings + re-injects
    calls.length = 0;
    activeWs.state.hasPack = false;
    activeWs.state.hasStandalone = false;
    activeWs.state.codeHash = '';
    await daemon.tick();
    assert.equal(calls.filter((c) => c.method === 'Runtime.enable').length, 1, 'Ctrl+R reload must re-run Runtime.enable');
    assert.equal(calls.filter((c) => c.method === 'Runtime.addBinding').length, 3, 'Ctrl+R reload must re-register all 3 bindings');
    assert.equal(activeWs.state.hasPack, true, 'Ctrl+R reload must re-inject pack');

    // Back to steady-state -> 1 RPC/tick again
    calls.length = 0;
    await daemon.tick();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'Runtime.evaluate');

    // Runtime.executionContextsCleared event also resets __brBound
    calls.length = 0;
    activeWs._emit('message', { data: JSON.stringify({ method: 'Runtime.executionContextsCleared', params: {} }) });
    await daemon.tick();
    assert.equal(calls.filter((c) => c.method === 'Runtime.enable').length, 1, 'executionContextsCleared must re-bind');
    assert.equal(calls.filter((c) => c.method === 'Runtime.addBinding').length, 3);

    await daemon.stop();
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Daemon Part B2: CdpSession skips 15s keepalive ping within 12s of activity and still detects dead sockets when idle', async () => {
  let fakeNow = 100_000;
  let pings = 0;
  let failPings = false;
  class FakeWs {
    constructor() { this.listeners = new Map(); this.closed = false; }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    emit(type, evt) { for (const fn of this.listeners.get(type) || []) fn(evt); }
    send(raw) {
      const msg = JSON.parse(raw);
      const isPing = msg.method === 'Runtime.evaluate' && msg.params?.expression === '1';
      if (isPing) pings += 1;
      queueMicrotask(() => {
        if (this.closed) return;
        if (isPing && failPings) {
          this.emit('message', { data: JSON.stringify({ id: msg.id, error: { message: 'session_dead' } }) });
        } else {
          this.emit('message', { data: JSON.stringify({ id: msg.id, result: { result: { value: 1 } } }) });
        }
      });
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      queueMicrotask(() => this.emit('close', {}));
    }
  }

  const ws = new FakeWs();
  const session = new CdpSession(ws, {
    heartbeatMs: 25,
    heartbeatIdleSkipMs: 12_000,
    now: () => fakeNow,
  });
  try {
    // Active send() within 12s suppresses heartbeat pings
    await session.send('Runtime.evaluate', { expression: '2 + 2', returnByValue: true });
    assert.equal(session.lastActivityAt, fakeNow);
    fakeNow += 5_000;
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(pings, 0, 'keepalive ping must be skipped while lastActivityAt is < 12s old');

    // Incoming CDP event refreshes lastActivityAt and continues suppressing keepalive pings
    fakeNow += 6_000; // 11s since send
    ws.emit('message', { data: JSON.stringify({ method: 'Runtime.bindingCalled', params: { name: '__agPrismSetting' } }) });
    assert.equal(session.lastActivityAt, fakeNow);
    fakeNow += 11_000; // 11s since event (< 12s)
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(pings, 0, 'incoming CDP event must refresh lastActivityAt and suppress ping');

    // Truly idle (>= 12s without activity) triggers keepalive ping
    fakeNow += 2_000; // 13s since event
    await new Promise((r) => setTimeout(r, 45));
    assert.ok(pings >= 1, `expected keepalive ping after >= 12s idle (got ${pings})`);

    // Dead socket failing 2 consecutive idle pings closes cleanly
    failPings = true;
    const beforeClose = pings;
    fakeNow += 15_000;
    await new Promise((r) => setTimeout(r, 110));
    assert.ok(pings >= beforeClose + 2, 'expected 2 failed pings to trigger dead-socket close');
    assert.equal(session.closed, true, '2 consecutive failed keepalive pings must close CdpSession');
  } finally {
    session.close();
  }
});

test('Daemon Part B3: readStandaloneConfig stat-caches unchanged config, updates on write/patch, handles deletes, and clones safely', () => {
  const tmp = makeTempDir('br-perf-cfg-');
  const origReadFileSync = fs.readFileSync;
  let cfgReads = 0;
  const cfgPath = path.join(tmp, 'config.json');
  const resolvedCfg = path.resolve(cfgPath);

  fs.readFileSync = function wrappedReadFileSync(p, ...rest) {
    if (typeof p === 'string' && path.resolve(p) === resolvedCfg) cfgReads += 1;
    return origReadFileSync.call(this, p, ...rest);
  };

  try {
    // Missing file -> returns DEFAULT_CONFIG with 0 readFileSync calls
    const missing = readStandaloneConfig(cfgPath);
    assert.equal(missing.borealisHomePreset, DEFAULT_CONFIG.borealisHomePreset);
    assert.equal(cfgReads, 0, 'missing config must perform 0 readFileSync calls');

    // Cold read from externally written file -> 1 readFileSync, then 0 on repeated unchanged reads
    writeJson(cfgPath, { borealisHomePreset: 'porcelain', themeOverride: 'light', motionLevel: 'ultra' });
    const c1 = readStandaloneConfig(cfgPath);
    assert.equal(c1.borealisHomePreset, 'porcelain');
    assert.equal(c1.themeOverride, 'light');
    assert.equal(cfgReads, 1);

    // Mutate returned object to prove cache isolation
    c1.borealisHomePreset = 'mutated';
    c1.themePrefs.borealis.orbSkin = 'amber_gold';

    for (let i = 0; i < 6; i += 1) {
      const ci = readStandaloneConfig(cfgPath);
      assert.equal(ci.borealisHomePreset, 'porcelain');
      assert.equal(ci.themePrefs.borealis.orbSkin, undefined, 'caller mutation must not poison cached config');
    }
    assert.equal(cfgReads, 1, 'repeated unchanged reads must hit stat cache with 0 disk reads');

    // External modification with updated mtime/size invalidates cache and re-reads once
    writeJson(cfgPath, { borealisHomePreset: 'lilac_mint', themeOverride: 'light', motionLevel: 'subtle' });
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(cfgPath, future, future);
    const c2 = readStandaloneConfig(cfgPath);
    assert.equal(c2.borealisHomePreset, 'lilac_mint');
    assert.equal(c2.motionLevel, 'subtle');
    assert.equal(cfgReads, 2, 'external mtime/size change must re-read once');

    // patchStandaloneConfig updates cache immediately -> subsequent read does 0 disk reads
    const patched = patchStandaloneConfig({
      themeOverride: 'dark',
      themePrefs: { borealis: { orbSkin: 'aurora' } },
    }, cfgPath);
    assert.equal(patched.themeOverride, 'dark');
    assert.equal(patched.themePrefs.borealis.orbSkin, 'aurora');
    const readsAfterPatch = cfgReads;
    const c3 = readStandaloneConfig(cfgPath);
    assert.equal(c3.themeOverride, 'dark');
    assert.equal(c3.themePrefs.borealis.orbSkin, 'aurora');
    assert.equal(cfgReads, readsAfterPatch, 'read immediately after patchStandaloneConfig must hit primed cache');

    // writeStandaloneConfig also updates cache immediately
    writeStandaloneConfig({ borealisHomePreset: 'deep_night', themeOverride: 'dark' }, cfgPath);
    const readsAfterWrite = cfgReads;
    const c4 = readStandaloneConfig(cfgPath);
    assert.equal(c4.borealisHomePreset, 'deep_night');
    assert.equal(cfgReads, readsAfterWrite, 'read immediately after writeStandaloneConfig must hit primed cache');

    // Deleting config.json evicts stale cache and falls back cleanly to DEFAULT_CONFIG
    fs.unlinkSync(cfgPath);
    const c5 = readStandaloneConfig(cfgPath);
    assert.equal(c5.borealisHomePreset, DEFAULT_CONFIG.borealisHomePreset);
    assert.equal(cfgReads, readsAfterWrite, 'deleted config must evict cache with 0 readFileSync calls');
  } finally {
    fs.readFileSync = origReadFileSync;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Daemon Part B4: asset-rpc.mjs LRU-caches Base64 assets by (absPath, mtimeMs, size) and enforces entry/byte bounds', async () => {
  const tmp = makeTempDir('br-perf-asset-');
  const assetsDir = path.join(tmp, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  const fA = path.join(assetsDir, 'a.glsl');
  const fB = path.join(assetsDir, 'b.glsl');
  const fC = path.join(assetsDir, 'c.glsl');
  fs.writeFileSync(fA, 'void main(){gl_FragColor=vec4(1.0);}', 'utf8');
  fs.writeFileSync(fB, 'void main(){gl_FragColor=vec4(0.5);}', 'utf8');
  fs.writeFileSync(fC, 'void main(){gl_FragColor=vec4(0.0);}', 'utf8');

  const origOpenSync = fs.openSync;
  let openCalls = 0;
  fs.openSync = function wrappedOpenSync(p, ...rest) {
    if (typeof p === 'string' && p.startsWith(tmp)) openCalls += 1;
    return origOpenSync.call(this, p, ...rest);
  };

  try {
    const handle = createAssetRpcHandler(tmp, { maxCacheEntries: 2, maxCacheBytes: 1024 });
    const replies = [];
    const send = async (id, err, data) => replies.push({ id, err, data });

    // Cold fetch a.glsl -> opens fd once, cached=false
    const r1 = await handle({ reqId: 1, themeId: 'borealis', relPath: 'assets/a.glsl' }, send);
    assert.equal(r1.ok, true);
    assert.equal(r1.cached, false);
    assert.equal(openCalls, 1);

    // Repeat 3 fetches of unchanged a.glsl -> 0 disk opens, cached=true, identical Base64
    for (let i = 0; i < 3; i += 1) {
      const ri = await handle({ reqId: 10 + i, themeId: 'borealis', relPath: 'assets/a.glsl' }, send);
      assert.equal(ri.ok, true);
      assert.equal(ri.cached, true);
    }
    assert.equal(openCalls, 1, 'unchanged repeated asset fetches must perform 0 fs.openSync reads');
    assert.equal(replies[1].data.base64, replies[0].data.base64);

    // LRU order: fetch b.glsl (cache=[a,b]), touch a.glsl (cache=[b,a]), fetch c.glsl -> evicts b.glsl (cache=[a,c])
    const rB1 = await handle({ reqId: 2, themeId: 'borealis', relPath: 'assets/b.glsl' }, send);
    assert.equal(rB1.cached, false);
    assert.equal(openCalls, 2);

    const rATouch = await handle({ reqId: 3, themeId: 'borealis', relPath: 'assets/a.glsl' }, send);
    assert.equal(rATouch.cached, true);
    assert.equal(openCalls, 2);

    const rC1 = await handle({ reqId: 4, themeId: 'borealis', relPath: 'assets/c.glsl' }, send);
    assert.equal(rC1.cached, false);
    assert.equal(openCalls, 3);
    assert.equal(handle.getCacheStats().entries, 2, 'LRU cache must cap entries at maxCacheEntries');

    // a.glsl must still be hot (cached=true), whereas evicted b.glsl must miss (cached=false)
    const rAHot = await handle({ reqId: 5, themeId: 'borealis', relPath: 'assets/a.glsl' }, send);
    assert.equal(rAHot.cached, true);
    assert.equal(openCalls, 3);

    const rBMiss = await handle({ reqId: 6, themeId: 'borealis', relPath: 'assets/b.glsl' }, send);
    assert.equal(rBMiss.cached, false);
    assert.equal(openCalls, 4);

    // File modification (new size + mtime) invalidates cached entry for a.glsl immediately
    const updatedSrc = 'void main(){gl_FragColor=vec4(0.25,0.5,0.75,1.0);}';
    fs.writeFileSync(fA, updatedSrc, 'utf8');
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(fA, future, future);
    const rAUpdated = await handle({ reqId: 7, themeId: 'borealis', relPath: 'assets/a.glsl' }, send);
    assert.equal(rAUpdated.ok, true);
    assert.equal(rAUpdated.cached, false, 'modified asset must miss cache and re-encode');
    assert.equal(replies.at(-1).data.base64, Buffer.from(updatedSrc, 'utf8').toString('base64'));
    assert.equal(openCalls, 5);

    // Byte-cap bound check
    const tight = createAssetRpcHandler(tmp, { maxCacheEntries: 32, maxCacheBytes: 64 });
    await tight({ reqId: 8, themeId: 'borealis', relPath: 'assets/b.glsl' }, send);
    await tight({ reqId: 9, themeId: 'borealis', relPath: 'assets/c.glsl' }, send);
    assert.ok(tight.getCacheStats().bytes <= 64, 'cache must respect maxCacheBytes bound');

    // Traversal security remains intact
    const bad = await handle({ reqId: 99, themeId: 'borealis', relPath: '../secret.glsl' }, send);
    assert.equal(bad.ok, false);
    assert.equal(bad.error, 'forbidden_asset_path');
  } finally {
    fs.openSync = origOpenSync;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Hygiene gate: all owned CSS, daemon, and test files stay <= 40,960 B, LF, no BOM, ASCII CSS, 0 :has(, balanced delimiters, valid syntax', () => {
  const allFiles = [...OWNED_CSS, ...OWNED_DAEMON, path.relative(ROOT_DIR, SELF_PATH).replace(/\\/g, '/')];
  for (const rel of allFiles) {
    const abs = path.join(ROOT_DIR, rel);
    const buf = fs.readFileSync(abs);
    const txt = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${rel} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel} has UTF-8 BOM`);
    assert.equal(/\r\n/.test(txt), false, `${rel} has CRLF line endings`);
    if (rel.endsWith('.css')) {
      assert.equal(/[^\x00-\x7f]/.test(txt), false, `${rel} must be 100% pure ASCII`);
      assert.equal(/:has\s*\(/i.test(txt), false, `${rel} must contain 0 :has(`);
      const stack = [];
      const pairs = { '}': '{', ')': '(', ']': '[' };
      for (let i = 0; i < txt.length; i += 1) {
        const ch = txt[i];
        if (ch === '{' || ch === '(' || ch === '[') stack.push(ch);
        else if (pairs[ch]) assert.equal(stack.pop(), pairs[ch], `unbalanced ${ch} in ${rel} at offset ${i}`);
      }
      assert.equal(stack.length, 0, `unclosed delimiter in ${rel}`);
      for (const tag of ['HOME', 'WS', 'SET', 'AUX', 'POP']) {
        const s = (txt.match(new RegExp(`/\\*!@BR_${tag}_S\\*/`, 'g')) || []).length;
        const e = (txt.match(new RegExp(`/\\*!@BR_${tag}_E\\*/`, 'g')) || []).length;
        assert.equal(s, e, `unbalanced /*!@BR_${tag}_S*/..E markers in ${rel} (${s}/${e})`);
      }
    } else {
      execFileSync(process.execPath, ['--check', abs], { stdio: 'pipe' });
    }
  }
});

test('config patch refuses invalid data and conflicting transactions without clobbering bytes', t => {
  const root = makeTempDir('br-config-conflict-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'prefs.json');
  fs.writeFileSync(file, '{');
  assert.throws(() => patchStandaloneConfig({ soundEnabled: false }, file), /invalid_standalone_config/);
  assert.equal(fs.readFileSync(file, 'utf8'), '{');
  fs.writeFileSync(file + '.write-lock', 'busy');
  assert.throws(() => patchStandaloneConfig({}, file), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(file + '.write-lock', 'utf8'), 'busy');
});

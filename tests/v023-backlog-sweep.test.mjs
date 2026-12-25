import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  patchStandaloneConfig,
  readStandaloneConfig,
  sanitizeBorealisPrefs,
} from '../standalone/config-store.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (rel) => fs.readFileSync(path.join(DLC_DIR, rel), 'utf8');
const readRoot = (rel) => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');

class MiniStyle {
  constructor() {
    this._m = new Map();
    this.minHeight = '';
  }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) { this._el.className = [...s].join(' '); }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
  toggle(x, f) { const s = this._set(); const on = f !== undefined ? Boolean(f) : !s.has(x); on ? s.add(x) : s.delete(x); this._save(s); return on; }
}

function simpleMatches(el, selectorList) {
  if (!el || el.nodeType !== 1 || !selectorList) return false;
  const parts = [];
  let cur = '';
  let depth = 0;
  for (const ch of String(selectorList)) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  for (const sel of parts) {
    if (!sel) continue;
    let ok = true;
    let rest = sel;
    const attrs = [...rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)];
    for (const m of attrs) {
      const val = el.getAttribute(m[1]);
      if (!m[2]) { if (val === null) { ok = false; break; } }
      else if (m[2] === '=') { if (val !== m[3]) { ok = false; break; } }
      else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) { ok = false; break; } }
      else if (m[2] === '*=') { if (!val || !val.includes(m[3])) { ok = false; break; } }
      else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) { ok = false; break; } }
      rest = rest.replace(m[0], '');
    }
    if (!ok) continue;
    for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
      if (!el.classList.contains(m[1])) { ok = false; break; }
    }
    if (!ok) continue;
    rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
    const idm = rest.match(/#([A-Za-z0-9_-]+)/);
    if (idm) {
      if (el.id !== idm[1]) continue;
      rest = rest.replace(idm[0], '');
    }
    const tag = rest.trim().toUpperCase();
    if (tag && tag !== '*' && el.tagName !== tag) continue;
    return true;
  }
  return false;
}

class MiniEl {
  constructor(tag, attrs = {}, cls = '') {
    this.nodeType = 1;
    this.tagName = String(tag || 'div').toUpperCase();
    this.id = attrs.id || '';
    this.className = cls || attrs.class || '';
    this.classList = new MiniClassList(this);
    this.attributes = new Map();
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') continue;
      this.attributes.set(k, String(v));
    }
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new MiniStyle();
    this.textContent = '';
    this.hidden = false;
    this.offsetHeight = 0;
    this.scrollHeight = 0;
    this._listeners = new Map();
  }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur._isDocRoot) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  getAttribute(k) {
    if (k === 'id' && this.id) return this.id;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  hasAttribute(k) { return this.attributes.has(k) || (k === 'id' && Boolean(this.id)); }
  setAttribute(k, v) {
    const s = String(v);
    if (k === 'id') this.id = s;
    this.attributes.set(k, s);
  }
  removeAttribute(k) {
    if (k === 'id') this.id = '';
    this.attributes.delete(k);
  }
  appendChild(ch) {
    if (!ch) return ch;
    ch.remove?.();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.push(ch);
    return ch;
  }
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) {
      this.children.splice(i, 1);
      ch.parentNode = null;
      ch.parentElement = null;
    }
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const idx = this.children.indexOf(ref);
    if (idx < 0) return this.appendChild(ch);
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(idx, 0, ch);
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i >= 0) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
    this.parentElement = null;
  }
  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  matches(sel) { return simpleMatches(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (simpleMatches(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (simpleMatches(ch, sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const a = this._listeners.get(type);
    if (!a) return;
    const i = a.indexOf(fn);
    if (i >= 0) a.splice(i, 1);
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 16, height: 16, right: 16, bottom: 16 }; }
  getAnimations() { return []; }
}

function makeMiniDoc() {
  const html = new MiniEl('html');
  html._isDocRoot = true;
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);
  const doc = {
    documentElement: html,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    createElement: (t) => new MiniEl(t),
    createElementNS: (_ns, t) => new MiniEl(t),
    getElementById: (id) => html.querySelector(`#${id}`),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
  return doc;
}

test('code block selection: workspace.css restores code selection while keeping line numbers unselectable', () => {
  const wsCss = readDlc('borealis-styles-workspace.css');
  assert.equal(wsCss.includes(',[data-line-number]'), false, 'workspace.css must not match [data-line-number] with user-select:none');
  assert.ok(
    wsCss.includes('.line-number,.code-line-number{user-select:none}'),
    'workspace.css must keep .line-number,.code-line-number{user-select:none}'
  );
});

test('Home 46px selector narrowing and islands contrast tokens stay guarded', () => {
  const homeCss = readDlc('borealis-styles-home.css');
  assert.ok(
    homeCss.includes('div:is([style^="height: 46px"],[style*="; height: 46px"],[style*=";height: 46px"])'),
    'home.css must narrow 46px titlebar match away from substring hits'
  );
  assert.equal(
    homeCss.includes('& div[style*="height: 46px"]'),
    false,
    'home.css must not keep unnarrowed div[style*="height: 46px"] selector'
  );
  assert.ok(homeCss.includes('--i-si:#136c66'), 'lilac_mint light sage ink must keep darkened #136c66');
  assert.ok(homeCss.includes('--i-si:#146d58'), 'deep_night light sage ink must keep darkened #146d58');
  assert.equal(homeCss.includes('var(--k8)'), false, 'home.css must not reference undefined --k8');

  const islCss = readDlc('borealis-styles-islands.css');
  assert.ok(
    islCss.includes('&:hover:not([data-expanded="true"])'),
    'ruler button hover must exclude expanded state'
  );
  assert.ok(islCss.includes('[data-testid="remote-automation-chat-setup"]{background:var(--b-ac)!important;border:0;border-radius:99px;color:var(--b-pf)!important'), 'primary setup pill must use var(--b-pf)!important');
  assert.ok(islCss.includes('[data-testid$="-shortcut-badge"]{background:var(--b-ac)!important;color:var(--b-pf)!important}'), 'ask-question shortcut badge must use var(--b-pf)!important');
});

test('remote project icons: icon-kit dual-state cloud/remote/ssh clouds toggle cleanly and PR #519/#529 rules hold', () => {
  const ikJs = readDlc('borealis-icon-kit.js');
  for (const key of ['cloud-proj', 'remote-proj', 'ssh-proj']) {
    assert.ok(ikJs.includes(`'${key}'`) && ikJs.includes(`"${key}"`), `icon-kit must define ${key}`);
  }

  const sbCss = readDlc('borealis-styles-sidebar.css');
  assert.ok(
    sbCss.includes('.ag-prism-part-grid>.ag-prism-part-grid-inner{margin-left:0!important;padding-left:0!important;border-left:0!important}'),
    'sidebar.css must flatten PR #519 nested vertical bar and indent'
  );
  assert.ok(sbCss.includes('[data-micro-dual$="-proj"]'), 'sidebar.css must drive dual-state *-proj icons');

  const hnCss = readDlc('borealis-styles-host-native.css');
  const l170 = hnCss.split('\n')[169] || '';
  const l178 = hnCss.split('\n')[177] || '';
  assert.ok(l170.includes('[role="radio"]'), 'host-native.css:170 must exclude [role="radio"]');
  assert.ok(l170.includes('[aria-checked]') && l170.includes('[data-checked]'), 'host-native.css:170 must exclude checked states');
  assert.ok(l178.includes('[role="radio"]:is([aria-checked="true"],[data-state="checked"],[data-checked])'), 'host-native.css:178 must highlight checked radio cards');
  assert.ok(l178.includes('color:var(--b-sai)!important'), 'host-native.css:178 must preserve --b-sai ink contrast');

  // VM simulation: toggle collapsed <-> expanded on cloud project header
  const doc = makeMiniDoc();
  const row = new MiniEl('div', {}, 'ag-prism-part-project');
  const btn = new MiniEl('button', {
    'data-testid': 'project-header',
    'data-project-icon': 'cloud',
    'aria-expanded': 'false',
  });
  const iconSlot = new MiniEl('span', { 'data-testid': 'project-header-icon' });
  iconSlot.appendChild(new MiniEl('svg'));
  btn.appendChild(iconSlot);
  row.appendChild(btn);
  doc.body.appendChild(row);

  const win = { document: doc, getComputedStyle: () => ({ display: 'flex' }) };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(ikJs, win, { filename: 'borealis-icon-kit.js' });
  const ctrl = win.__agPrismBorealisModules.createIconKitController(doc);
  ctrl.sync('dark');

  assert.equal(iconSlot.getAttribute('data-ag-br-proj-open'), '0');
  assert.ok(iconSlot.querySelector('[data-micro-dual="cloud-proj"]'), 'cloud project must mount cloud-proj dual glyph');

  btn.setAttribute('aria-expanded', 'true');
  ctrl.sync('dark', row);
  assert.equal(iconSlot.getAttribute('data-ag-br-proj-open'), '1');

  btn.setAttribute('aria-expanded', 'false');
  row.setAttribute('data-expanded', '1');
  ctrl.sync('dark', row);
  assert.equal(iconSlot.getAttribute('data-ag-br-proj-open'), '1');

  row.removeAttribute('data-expanded');
  ctrl.sync('dark', row);
  assert.equal(iconSlot.getAttribute('data-ag-br-proj-open'), '0');
  ctrl.destroy();
});

test('A2: structured status source, stepMorph 4 groups/24fps blur/0fps unregister, zero legacy keyword lists', () => {
  const upJs = readDlc('borealis-user-profile.js');
  const sgJs = readDlc('borealis-swarm-glyphs.js');
  const kitBundle = readDlc('engines/borealis-kit-status.bundle.js');
  const isJs = readDlc('borealis-icons-status.js');
  const cfJs = readDlc('borealis-conversation-fx.js');

  assert.equal(/\bW_APPR\b|\bW_QUES\b/.test(isJs), false, 'icons-status.js must drop W_APPR/W_QUES keyword lists');
  assert.ok(isJs.includes('resolveCascadeStatus'), 'icons-status.js must consume resolveCascadeStatus');
  assert.ok(cfJs.includes('mods.stepMorph'), 'conversation-fx.js must wire stepMorph');
  assert.equal(/todoEng/.test(cfJs), false, 'conversation-fx.js must drop redundant todoEng canvas');

  const doc = makeMiniDoc();
  let now = 0;
  let rafSeq = 1;
  const rafs = new Map();
  const win = {
    document: doc,
    performance: { now: () => now },
    requestAnimationFrame: (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame: (id) => { rafs.delete(id); },
    matchMedia: () => ({ matches: false }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: undefined,
  };
  win.window = win;
  win.globalThis = win;
  const ctx = vm.createContext(win);
  vm.runInContext(upJs, ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(kitBundle, ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(sgJs, ctx, { filename: 'borealis-swarm-glyphs.js' });

  const mods = win.__agPrismBorealisModules;
  assert.equal(typeof mods.resolveCascadeStatus, 'function');
  assert.equal(typeof mods.readStepFiber, 'function');
  assert.ok(mods.stepMorph, 'swarm-glyphs must expose mods.stepMorph');

  const sm = mods.stepMorph;
  assert.deepEqual(Object.keys(sm.ACTION_MORPH_GROUPS), ['explore', 'edit', 'exec', 'agent']);
  for (const g of ['explore', 'edit', 'exec', 'agent']) {
    const f0 = sm.sampleGroupFrame(g, 0, 16, false);
    const f1 = sm.sampleGroupFrame(g, 420, 16, false);
    assert.ok(f0.pathD.length > 8 && f1.pathD.length > 8, `${g} morph path must be populated`);
    assert.notEqual(f0.pathD, f1.pathD, `${g} morph path must animate over time`);
  }

  const host = new MiniEl('span');
  doc.body.appendChild(host);
  const morph = sm.createMorphSvg(doc, 'explore', 16);
  host.appendChild(morph.svg);
  assert.equal(sm.register('row-1', host, morph.path, 'explore', doc, 16), true);
  assert.equal(sm.getDebugState(doc).targetFps, 60);
  assert.equal(sm.getDebugState(doc).frameMinMs, Number((1000 / 60).toFixed(2)));

  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 24);
  assert.equal(sm.getDebugState(doc).frameMinMs, Number((1000 / 24).toFixed(2)));

  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  sm.unregister('row-1');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  sm.destroy();
});

test('A3: living.css uses steady ceramic disc + dual matte halo petal plate, z-index:20, zero transform, and pause guards', () => {
  const lvCss = readDlc('borealis-styles-living.css');
  const moCss = readDlc('borealis-styles-motion.css');
  assert.equal(lvCss.includes('ag-br-lv-sb-fluid'), false, 'living.css must drop legacy ag-br-lv-sb-fluid');
  assert.equal(lvCss.includes('--lv-sb-fluid'), false, 'living.css must drop legacy --lv-sb-fluid');
  assert.ok(lvCss.includes('.agy-scroll-bottom{z-index:20!important;isolation:isolate}'), 'scroll-bottom must keep z-index:20!important');
  assert.ok(lvCss.includes('.agy-scroll-bottom[data-ag-br-sb-morph="1"]:not(.top-4)'), 'living.css must style morph scroll-bottom host');
  assert.ok(lvCss.includes('.ag-br-sb-disc'), 'living.css must style steady .ag-br-sb-disc');
  assert.ok(lvCss.includes('.ag-br-sb-morph-plate'), 'living.css must style .ag-br-sb-morph-plate');
  assert.ok(lvCss.includes('.ag-br-sb-halo-b'), 'living.css must style back halo .ag-br-sb-halo-b');
  assert.ok(lvCss.includes('.ag-br-sb-halo-a'), 'living.css must style front halo .ag-br-sb-halo-a');
  assert.ok(lvCss.includes('--lv-sb-hb:color-mix(in srgb,var(--b-ac) 15%,var(--b-sf))'), 'dark back halo must use softened 15% matte tint');
  assert.ok(lvCss.includes('--lv-sb-ha:color-mix(in srgb,var(--b-ac) 27%,var(--b-sf))'), 'dark front halo must use softened 27% matte tint');
  assert.ok(lvCss.includes('--lv-sb-hb:color-mix(in srgb,var(--b-ac) 11%,var(--b-sf))'), 'light back halo must use softened 11% matte tint');
  assert.ok(lvCss.includes('--lv-sb-ha:color-mix(in srgb,var(--b-ac) 21%,var(--b-sf))'), 'light front halo must use softened 21% matte tint');
  assert.ok(lvCss.includes('inset:-8.5px!important'), 'halo plate must use softened inset:-8.5px');
  for (const [name, css] of [['living.css', lvCss], ['motion.css', moCss]]) {
    for (const line of css.split('\n')) {
      if (line.includes('.agy-scroll-bottom')) assert.equal(/\btransform\s*:/i.test(line), false, `${name} must not declare transform on .agy-scroll-bottom`);
    }
  }
  for (const guard of [
    'prefers-reduced-motion:reduce',
    'data-ag-cs-win-blur="1"',
    'data-ag-borealis-motion="subtle"',
    'data-ag-borealis-motion="off"',
    'data-ag-cs-perf-mode="performance"',
    'data-ag-cs-perf-mode="eco"',
  ]) {
    assert.ok(lvCss.includes(guard), `living.css must include pause guard ${guard}`);
  }
});

test('A4: workspace.css compacts 4 viewport types and masthead healFloor skips owned header and detached spacer', () => {
  const wsCss = readDlc('borealis-styles-workspace.css');
  const l145 = wsCss.split('\n')[144] || '';
  for (const vpSel of [
    '[data-bh-vp]',
    '[data-testid="conversation-view"]',
    '[data-testid="subagent-tab-conversation"]',
    '[data-testid="side-question-tab-conversation"]',
    ':not([data-testid="detached-window-spacer"])',
  ]) {
    assert.ok(l145.includes(vpSel), `workspace.css:145 must include ${vpSel}`);
  }
  assert.equal(l145.includes(':not(:last-child)'), false, 'workspace.css:145 must drop :not(:last-child)');

  const mhJs = readDlc('borealis-session-masthead.js');
  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' });
  const inn = new MiniEl('div');
  const ownedMh = new MiniEl('div', { 'data-ag-br-owned': '1' }, 'v4-session-masthead');
  ownedMh.style.minHeight = '160px';
  const spacer = new MiniEl('div', { 'data-testid': 'detached-window-spacer' });
  spacer.style.minHeight = '320px';
  const floor = new MiniEl('div');
  floor.style.minHeight = '420px';
  const child = new MiniEl('div');
  child.offsetHeight = 120;
  floor.appendChild(child);
  inn.appendChild(ownedMh);
  inn.appendChild(spacer);
  inn.appendChild(floor);
  vp.appendChild(inn);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  const win = {
    document: doc,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    setTimeout: () => 1,
    clearTimeout() {},
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(mhJs, win, { filename: 'borealis-session-masthead.js' });
  const ctrl = win.__agPrismBorealisModules.createSessionMastheadController(doc);
  ctrl.syncTurns();

  assert.equal(ownedMh.style.minHeight, '160px', 'healFloor must skip owned .v4-session-masthead');
  assert.equal(spacer.style.minHeight, '320px', 'healFloor must exempt detached-window-spacer');
  assert.equal(floor.style.minHeight, '', 'healFloor must clear inflated floor minHeight');
  ctrl.destroy();
});

test('themePrefs persistence / #24: themePrefs.borealis 7-key whitelist, deep merge, soundEnabled sync, cold-start skin guard, and loader forwarding', () => {
  const sanitized = sanitizeBorealisPrefs({
    orbSkin: 'mint_sky',
    homeClockShape: 'Clover4Leaf',
    homeClockMode: 'analog',
    mastheadClockMode: 'stacked',
    readingScale: '110',
    soundEnabled: false,
    lastMotion: 'full',
    evil: 'nope',
  });
  assert.deepEqual(sanitized, {
    orbSkin: 'mint_sky',
    homeClockShape: 'Clover4Leaf',
    homeClockMode: 'analog',
    mastheadClockMode: 'stacked',
    readingScale: 110,
    soundEnabled: false,
    lastMotion: 'ultra',
  });
  assert.deepEqual(sanitizeBorealisPrefs({ readingScale: true, orbSkin: 'bogus', lastMotion: 'bad' }), {});

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'borealis-v023-'));
  const cfgPath = path.join(tmpDir, 'config.json');
  try {
    patchStandaloneConfig({ themePrefs: { borealis: { orbSkin: 'aurora', mastheadClockMode: 'stacked' } } }, cfgPath);
    patchStandaloneConfig({ themePrefs: { borealis: { readingScale: 120, soundEnabled: false } } }, cfgPath);
    let cfg = readStandaloneConfig(cfgPath);
    assert.equal(cfg.soundEnabled, false, 'themePrefs.borealis.soundEnabled must sync to top-level soundEnabled');
    assert.deepEqual(cfg.themePrefs.borealis, {
      orbSkin: 'aurora',
      mastheadClockMode: 'stacked',
      readingScale: 120,
      soundEnabled: false,
    });

    patchStandaloneConfig({ soundEnabled: true }, cfgPath);
    cfg = readStandaloneConfig(cfgPath);
    assert.equal(cfg.soundEnabled, true);
    assert.equal(cfg.themePrefs.borealis.soundEnabled, true, 'top-level soundEnabled must sync into themePrefs.borealis');
    assert.equal(cfg.themePrefs.borealis.orbSkin, 'aurora', 'deep merge must preserve existing borealis keys');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const loaderSrc = readRoot('standalone/dlc-loader.mjs');
  const mainSrc = readRoot('standalone/main.mjs');
  assert.ok(loaderSrc.includes('themePrefs:'), 'dlc-loader.mjs must forward themePrefs');
  assert.ok(mainSrc.includes('themePrefs: cfg.themePrefs'), 'main.mjs must forward themePrefs');

  // VM cold-start skin guard on borealis-home-stage.js
  const hsJs = readDlc('borealis-home-stage.js');
  const doc = makeMiniDoc();
  Object.defineProperty(doc.documentElement.attributes, Symbol.iterator, {
    value() {
      return [...Map.prototype.entries.call(this)].map(([name, value]) => ({ name, value }))[Symbol.iterator]();
    },
  });
  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  doc.documentElement.setAttribute('data-ag-borealis-preset', 'deep_night');
  let savedSkin = 'amber_gold';
  const writes = [];
  const win = {
    document: doc,
    innerWidth: 1280,
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
    __agPrismBorealisModules: {
      homeHelpers: {
        PRESET_IDS: ['terracotta', 'lilac_mint', 'porcelain', 'deep_night'],
        PRESET_SPECS: {
          terracotta: { defaultSkin: 'classic', polarity: 'light' },
          deep_night: { defaultSkin: 'aurora', polarity: 'dark' },
        },
        normalizePresetId: (id) => id,
        resolveStudio: (id) => ({ defaultSkin: id === 'deep_night' ? 'aurora' : 'classic', studioId: id, polarity: id === 'deep_night' ? 'dark' : 'light' }),
        u: {
          T: (s) => `[data-testid="${s}"]`,
          qs: () => null,
          sa: (el, k, v) => el?.setAttribute?.(k, v),
          ga: (el, k) => el?.getAttribute?.(k) ?? null,
          ra: (el, k) => el?.removeAttribute?.(k),
          rect: () => null,
          addAll() {},
          hasHole: () => false,
          isMOff: () => false,
          mkNode: (d, t) => d.createElement(t),
          rAF: () => 1,
          cAF() {},
        },
      },
      homeTheater: {
        readSavedSkin: () => savedSkin,
        writeSavedSkin: (s) => { savedSkin = s; writes.push(s); },
      },
    },
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(hsJs, win, { filename: 'borealis-home-stage.js' });
  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, {
    themePrefs: { borealis: { orbSkin: 'mint_sky' } },
  });
  stage.syncStudio('dark', 'deep_night', { isInit: true });
  assert.equal(stage.getDebugState().orb, null);
  assert.deepEqual(writes, [], 'cold-start syncStudio must not overwrite saved skin');
  assert.equal(savedSkin, 'amber_gold');
  const setRes = stage.setOrbSkin('mint_sky', { persist: false });
  assert.equal(setRes, 'mint_sky');
  stage.syncStudio('light', 'terracotta', { preserveSkin: true });
  assert.deepEqual(writes, [], 'preserveSkin syncStudio must not overwrite saved skin');
  stage.destroy();
});

test('PR #23 hardening: bus-router caps pop exit retries at 3 (660ms) and ignores Infinity animations', () => {
  const busJs = readDlc('borealis-bus-router.js');
  const runCase = (animList) => {
    const timers = new Map();
    let tid = 1;
    let now = 1000;
    const baseStyleEl = { id: 'ag-prism-theme-pack-css', disabled: false, textContent: '' };
    const byId = new Map([[baseStyleEl.id, baseStyleEl]]);
    const endingMenu = {
      nodeType: 1,
      isConnected: true,
      getAttribute: (k) => (k === 'role' ? 'menu' : (k === 'data-ending-style' ? '' : null)),
      hasAttribute: (k) => k === 'data-ending-style',
      getAnimations: () => animList,
    };
    const doc = {
      documentElement: { nodeType: 1, getAttribute: () => null, setAttribute() {}, removeAttribute() {} },
      head: { appendChild(el) { byId.set(el.id, el); return el; } },
      body: { nodeType: 1 },
      createElement(tag) { return { tagName: String(tag).toUpperCase(), id: '', disabled: false, textContent: '', setAttribute() {}, remove() { byId.delete(this.id); } }; },
      getElementById: (id) => byId.get(id) || null,
      querySelector: () => null,
      querySelectorAll: (sel) => (sel.includes('[role="menu"][data-ending-style]') ? [endingMenu] : []),
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
    };
    const win = {
      Date: { now: () => now },
      performance: { now: () => now },
      setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, at: now + ms }); return id; },
      clearTimeout(id) { timers.delete(id); },
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
    };
    win.window = win;
    win.globalThis = win;
    vm.runInNewContext(busJs, win, { filename: 'borealis-bus-router.js' });
    const router = win.__agPrismBorealisModules.createBusRouter(doc);
    router.applySheets(doc, baseStyleEl, '/*core*/\n/*@BR_POP_S*/.x{color:red}/*@BR_POP_E*/');
    const pop = byId.get('ag-prism-borealis-pop-style');
    const fireNext = () => {
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) return false;
      timers.delete(next[0]);
      now = next[1].at;
      next[1].fn();
      return true;
    };
    return { router, pop, timers, fireNext, now: () => now };
  };

  // Infinite animation must be ignored immediately
  const inf = runCase([{ playState: 'running', effect: { getComputedTiming: () => ({ iterations: Infinity }) } }]);
  inf.router.syncSheets({
    documentElement: { nodeType: 1, getAttribute: () => null, setAttribute() {}, removeAttribute() {} },
    getElementById: (id) => (id === 'ag-prism-borealis-pop-style' ? inf.pop : null),
    querySelector: () => null,
    querySelectorAll: (sel) => (sel.includes('[role="menu"][data-ending-style]') ? [{
      nodeType: 1,
      isConnected: true,
      getAttribute: (k) => (k === 'role' ? 'menu' : (k === 'data-ending-style' ? '' : null)),
      hasAttribute: (k) => k === 'data-ending-style',
      getAnimations: () => [{ playState: 'running', effect: { getComputedTiming: () => ({ iterations: Infinity }) } }],
    }] : []),
  }, false);
  assert.equal(inf.pop.disabled, true, 'infinite animations must not keep pop-style alive');
  inf.router.destroy();

  // Finite but stuck running exit animation stops deferring after 3 retries (660ms)
  const stuck = runCase([{ playState: 'running', effect: { getComputedTiming: () => ({ iterations: 1 }) } }]);
  const stuckDoc = {
    documentElement: { nodeType: 1, getAttribute: () => null, setAttribute() {}, removeAttribute() {} },
    getElementById: (id) => (id === 'ag-prism-borealis-pop-style' ? stuck.pop : null),
    querySelector: () => null,
    querySelectorAll: (sel) => (sel.includes('[role="menu"][data-ending-style]') ? [{
      nodeType: 1,
      isConnected: true,
      getAttribute: (k) => (k === 'role' ? 'menu' : (k === 'data-ending-style' ? '' : null)),
      hasAttribute: (k) => k === 'data-ending-style',
      getAnimations: () => [{ playState: 'running', effect: { getComputedTiming: () => ({ iterations: 1 }) } }],
    }] : []),
  };
  stuck.router.syncSheets(stuckDoc, false);
  assert.equal(stuck.pop.disabled, false);
  assert.equal(stuck.fireNext(), true);
  assert.equal(stuck.pop.disabled, false, 'retry 1 (220ms) stays enabled');
  assert.equal(stuck.fireNext(), true);
  assert.equal(stuck.pop.disabled, false, 'retry 2 (440ms) stays enabled');
  assert.equal(stuck.fireNext(), true);
  assert.equal(stuck.pop.disabled, true, 'retry 3 (660ms) force-reclaims pop-style');
  assert.equal(stuck.now(), 1660, 'cap must hit exactly at +660ms');
  assert.equal(stuck.timers.size, 0, 'no further retry timer scheduled after cap');
  // Re-syncing while stuck must stay disabled
  stuck.router.syncSheets(stuckDoc, false);
  assert.equal(stuck.pop.disabled, true, 'pop-style stays disabled until exit element clears or warms again');
  stuck.router.destroy();
});

test('hotfix regression: borealis-client runs scoped qPS, setHomePreset, and stepMorph.destroy() without ReferenceError', () => {
  const clientJs = readDlc('borealis-client.js');
  const busJs = readDlc('borealis-bus-router.js');
  const doc = makeMiniDoc();
  Object.defineProperty(doc.documentElement.attributes, Symbol.iterator, {
    value() {
      return [...Map.prototype.entries.call(this)].map(([name, value]) => ({ name, value }))[Symbol.iterator]();
    },
  });
  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const msg = new MiniEl('div', { 'data-testid': 'planner-response-text' });
  cv.appendChild(msg);
  doc.body.appendChild(cv);

  let now = 1000;
  let tid = 1;
  const timers = new Map();
  let obsCb = null;
  let stepMorphDestroyed = 0;
  let routerDestroyed = 0;
  const studioCalls = [];
  const win = {
    document: doc,
    Date: { now: () => now },
    performance: { now: () => now },
    innerWidth: 1280,
    innerHeight: 800,
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    MutationObserver: class {
      constructor(cb) { obsCb = cb; }
      observe() {}
      disconnect() {}
    },
    __agPrismBorealisModules: {
      stepMorph: { destroy() { stepMorphDestroyed += 1; } },
      createBusRouter: () => ({
        applySheets() {},
        tagHotHost() {},
        syncRouteSheets() {},
        syncSheets() {},
        syncOnAdded() {},
        syncOnRemoved() {},
        noteStreamActivity() {},
        isStreamBurst: () => false,
        destroy() { routerDestroyed += 1; },
      }),
      homeStage: {
        createHomeStageController: () => ({
          syncStudio(p, pr) { studioCalls.push([p, pr]); },
          syncVisibility() {},
          setSuspended() {},
          setReducedMotion() {},
          getDebugState: () => ({}),
          destroy() {},
        }),
      },
      sessionMasthead: {
        createSessionMastheadController: () => ({
          sync() {},
          syncTurns() {},
          setSuspended() {},
          getDebugState: () => ({}),
          destroy() {},
        }),
      },
    },
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(clientJs, win, { filename: 'borealis-client.js' });
  const api = win.__agPrismBorealis;
  const initRes = api.init({
    borealisHomePreset: 'deep_night',
    themeOverride: 'dark',
    motionLevel: 'standard',
    cssText: '/*test*/',
  });
  assert.equal(initRes.ok, true);
  assert.equal(typeof obsCb, 'function', 'client must bind MutationObserver');

  // 1) Scoped childList mutation inside conversation-view triggers qPS with pFull=false ([...pSc])
  const added = new MiniEl('span');
  cv.appendChild(added);
  obsCb([{ type: 'childList', target: cv, addedNodes: [added], removedNodes: [] }]);
  for (const [id, entry] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
    timers.delete(id);
    now = entry.at;
    entry.fn();
  }

  // 2) setHomePreset triggers aPr -> cPV -> sPD ({...c0, ...})
  assert.equal(api.setHomePreset('porcelain', { syncPolarity: true }), true);
  assert.equal(doc.documentElement.getAttribute('data-ag-borealis-preset'), 'porcelain');
  assert.equal(doc.documentElement.getAttribute('data-ag-borealis-polarity'), 'light');
  assert.deepEqual(studioCalls.at(-1), ['light', 'porcelain']);
  assert.equal(api.setHomePreset('terracotta', { syncPolarity: false }), true);
  assert.equal(doc.documentElement.getAttribute('data-ag-borealis-preset'), 'terracotta');

  // 3) destroy() triggers mods.stepMorph.destroy() and router.destroy()
  api.destroy();
  assert.equal(stepMorphDestroyed, 1, 'client destroy() must invoke mods.stepMorph.destroy()');
  assert.equal(routerDestroyed, 1, 'client destroy() must invoke busRouter.destroy()');

  // 4) bus-router destroy() source reset check
  const destroySlice = busJs.slice(busJs.indexOf('destroy() {'));
  assert.ok(destroySlice.includes('exitRetry.pop = 0;'), 'bus-router destroy() must reset exitRetry.pop = 0');
});

test('themePrefs persistence dual-track: official __agPrismThemePackSetPref RPC + currentThemePrefs merge vs standalone patch-batch fallback', () => {
  const clientJs = readDlc('borealis-client.js');
  const qsJs = readDlc('borealis-quick-settings.js');
  const dockJs = readDlc('borealis-dock-themes-slot.js');

  const runTrack = (withOfficialRpc) => {
    const doc = makeMiniDoc();
    Object.defineProperty(doc.documentElement.attributes, Symbol.iterator, {
      value() {
        return [...Map.prototype.entries.call(this)].map(([name, value]) => ({ name, value }))[Symbol.iterator]();
      },
    });
    const lsMap = new Map();
    const rpcCalls = [];
    const settingCalls = [];
    const slotEl = new MiniEl('div');
    doc.body.appendChild(slotEl);

    const win = {
      document: doc,
      innerWidth: 1280,
      innerHeight: 800,
      localStorage: {
        getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
        setItem: (k, v) => lsMap.set(String(k), String(v)),
        removeItem: (k) => lsMap.delete(String(k)),
      },
      setTimeout: () => 1,
      clearTimeout() {},
      setInterval: () => 1,
      clearInterval() {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      MutationObserver: class { observe() {} disconnect() {} },
      __agPrismSetting: (raw) => settingCalls.push(JSON.parse(raw)),
      ...(withOfficialRpc ? { __agPrismThemePackSetPref: (tid, patch) => rpcCalls.push([tid, patch]) } : {}),
    };
    win.window = win;
    win.globalThis = win;
    const ctx = vm.createContext(win);

    vm.runInContext(clientJs, ctx, { filename: 'borealis-client.js' });
    vm.runInContext(qsJs, ctx, { filename: 'borealis-quick-settings.js' });
    vm.runInContext(dockJs, ctx, { filename: 'borealis-dock-themes-slot.js' });

    const api = win.__agPrismBorealis;
    const initRes = api.init({
      borealisHomePreset: 'deep_night',
      themeOverride: 'dark',
      motionLevel: 'off',
      cssText: '/*th005*/',
      themePrefs: {
        borealis: {
          orbSkin: 'aurora',
          mastheadClockMode: 'stacked',
          readingScale: 110,
          soundEnabled: true,
        },
      },
      ...(withOfficialRpc ? {
        currentThemePrefs: {
          orbSkin: 'mint_sky',
          lastMotion: 'ultra',
          soundEnabled: false,
        },
      } : {}),
    });
    assert.equal(initRes.ok, true);
    const hydratedAudioAttr = doc.documentElement.getAttribute('data-ag-br-audio');
    const hydratedLastMotion = lsMap.get('ag-br-last-motion');

    const mods = win.__agPrismBorealisModules;
    const qsCtrl = mods.createQuickSettingsController(doc, {});
    qsCtrl.setReadingScale(120, true);

    const dockApi = win.__agPrismThemeDockSlots.borealis;
    const mountedDock = dockApi.mount(slotEl, { document: doc });
    const audBtn = slotEl.querySelectorAll('button').find((b) => (b._listeners.get('click') || []).length > 0 && /audio/i.test(String(b.getAttribute('data-testid') || '')));
    assert.ok(audBtn, 'dock slot must mount real audio button');
    for (const fn of audBtn._listeners.get('click') || []) fn({ preventDefault() {}, stopPropagation() {} });

    const res = {
      ls: Object.fromEntries(lsMap),
      hydratedAudioAttr,
      hydratedLastMotion,
      audioAttr: doc.documentElement.getAttribute('data-ag-br-audio'),
      rpcCalls,
      settingCalls,
    };
    mountedDock?.destroy?.();
    qsCtrl.destroy();
    api.destroy();
    return res;
  };

  // Official Prism RPC track: currentThemePrefs overrides conflicts while merging sibling keys
  const prism = runTrack(true);
  assert.equal(prism.ls['borealis:v4:skin'], 'mint_sky', 'currentThemePrefs must take precedence on orbSkin');
  assert.equal(prism.ls['ag_br_masthead_clock_mode_v1'], 'stacked', 'sibling key from themePrefs.borealis must stay merged');
  assert.equal(prism.hydratedLastMotion, 'ultra', 'currentThemePrefs.lastMotion must hydrate');
  assert.equal(prism.hydratedAudioAttr, 'off', 'currentThemePrefs.soundEnabled=false must win over themePrefs.borealis.soundEnabled=true');
  assert.equal(prism.audioAttr, 'on', 'dock audio click must toggle hydrated off -> on');
  assert.ok(prism.rpcCalls.some(([tid, p]) => tid === 'borealis' && p.readingScale === 120), 'QS readingScale must route to __agPrismThemePackSetPref');
  assert.ok(prism.rpcCalls.some(([tid, p]) => tid === 'borealis' && p.soundEnabled === true), 'dock audio click must route toggled soundEnabled=true to __agPrismThemePackSetPref');
  assert.equal(prism.settingCalls.length, 0, 'official RPC track must not fall back to bare patch-batch writes');

  // Standalone fallback track: patch-batch keeps top-level soundEnabled synced with themePrefs.borealis
  const standalone = runTrack(false);
  assert.equal(standalone.ls['borealis:v4:skin'], 'aurora');
  assert.equal(standalone.hydratedAudioAttr, 'on');
  assert.equal(standalone.audioAttr, 'off', 'dock audio click must toggle hydrated on -> off');
  assert.equal(standalone.rpcCalls.length, 0);
  assert.ok(
    standalone.settingCalls.some((c) => c.action === 'patch-batch' && c.entries?.themePrefs?.borealis?.readingScale === 120),
    'standalone QS readingScale must fall back to patch-batch'
  );
  assert.ok(
    standalone.settingCalls.some((c) => c.action === 'patch-batch' && c.entries?.soundEnabled === false && c.entries?.themePrefs?.borealis?.soundEnabled === false),
    'standalone dock audio fallback must sync top-level soundEnabled=false and themePrefs.borealis.soundEnabled=false'
  );
});

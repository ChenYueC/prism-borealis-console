import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (name) => readDlcGroup(name, DLC_DIR);

function splitTop(str, sep) {
  const out = []; let depth = 0, quote = '', cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) { cur += ch; if (ch === quote && str[i - 1] !== '\\') quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '[' || ch === '(') { depth += 1; cur += ch; continue; }
    if (ch === ']' || ch === ')') { depth = Math.max(0, depth - 1); cur += ch; continue; }
    if (depth === 0 && ch === sep) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  let rest = sel.trim(), m; const nots = [];
  rest = rest.replace(/:not\(([^()]+)\)/g, (_, inner) => { nots.push(inner); return ''; });
  for (const np of nots) if (matchSel(el, np)) return false;
  if (rest.includes(':focus-within') || rest.includes(':focus-visible')) return false;
  const attrRe = /\[([^\]=^$*]+)(?:([*^$])?=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?(?:\s+i)?\]/g;
  while ((m = attrRe.exec(rest)) !== null) {
    const key = m[1].trim(), op = m[2] || '', val = m[3] ?? m[4] ?? m[5], ci = /\s+i\]$/.test(m[0]);
    if (val === undefined) { if (!el.hasAttribute(key)) return false; continue; }
    const got = el.getAttribute(key); if (got === null) return false;
    const a = ci ? got.toLowerCase() : got, b = ci ? val.toLowerCase() : val;
    if ((op === '' && a !== b) || (op === '^' && !a.startsWith(b)) || (op === '$' && !a.endsWith(b)) || (op === '*' && !a.includes(b))) return false;
  }
  rest = rest.replace(attrRe, '');
  const idM = /#([A-Za-z0-9_\\-]+)/.exec(rest);
  if (idM) { if (el.id !== idM[1].replace(/\\/g, '')) return false; rest = rest.replace(idM[0], ''); }
  const clsRe = /\.([A-Za-z0-9_-]+)/g;
  while ((m = clsRe.exec(rest)) !== null) if (!el.classList.contains(m[1])) return false;
  rest = rest.replace(clsRe, '').trim();
  return !rest || rest === '*' || el.tagName.toLowerCase() === rest.toLowerCase();
}
function matchChain(el, chain) {
  const toks = splitTop(chain.replace(/\s*>\s*/g, ' > ').trim(), ' ').filter(Boolean);
  if (!toks.length || !matchSimple(el, toks[toks.length - 1])) return false;
  for (let idx = toks.length - 2, cur = el; idx >= 0;) {
    if (toks[idx] === '>') { cur = cur.parentElement; if (!cur || !matchSimple(cur, toks[idx - 1])) return false; idx -= 2; continue; }
    let found = null; for (let p = cur.parentElement; p; p = p.parentElement) if (matchSimple(p, toks[idx])) { found = p; break; }
    if (!found) return false; cur = found; idx -= 1;
  }
  return true;
}
const matchSel = (el, sel) => Boolean(el && el.nodeType === 1 && sel && splitTop(sel, ',').some((p) => matchChain(el, p)));
const orbCtx = { isReducedMotion: () => false, isSuspended: () => false, getPreset: () => 'terracotta', getPolarity: () => 'dark', triggerSendRipple() {} };

class MiniStyle {
  constructor() { this._props = new Map(); this.display = this.width = this.height = this.left = this.top = this.bottom = this.transform = ''; }
  setProperty(k, v) { this._props.set(String(k), String(v)); this[k] = String(v); }
  getPropertyValue(k) { return this._props.get(String(k)) || ''; }
  removeProperty(k) { this._props.delete(String(k)); delete this[k]; }
}

class MiniEl {
  constructor(tag, attrs = {}, doc = null) {
    Object.assign(this, {
      nodeType: 1, tagName: String(tag).toUpperCase(), ownerDocument: doc, _attrs: new Map(), _listeners: new Map(),
      children: [], parentElement: null, parentNode: null, hidden: false, disabled: false, tabIndex: 0,
      style: new MiniStyle(), _text: '', _rect: { left: 0, top: 0, width: 120, height: 40 },
      _ctx2d: null, _ctxGl: null, width: 0, height: 0, clientWidth: 220, offsetTop: 0, offsetHeight: 32,
      _onGetAttr: null, _onQsa: null, _onCheckVis: null,
    });
    this.classList = {
      add: (...cs) => { const s = new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean)); for (const c of cs) if (c) s.add(c); this.setAttribute('class', [...s].join(' ')); },
      remove: (...cs) => { const s = new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean)); for (const c of cs) s.delete(c); this.setAttribute('class', [...s].join(' ')); },
      contains: (c) => (this.getAttribute('class') || '').split(/\s+/).includes(c),
    };
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
  }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', String(v)); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', String(v)); }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get childNodes() { return this.children; }
  get childElementCount() { return this.children.length; }
  get nextSibling() { const a = this.parentElement?.children; const i = a ? a.indexOf(this) : -1; return i >= 0 ? (a[i + 1] || null) : null; }
  get isConnected() { for (let c = this; c; c = c.parentElement) if (c === this.ownerDocument?.documentElement || c === this.ownerDocument?.body) return true; return false; }
  get textContent() { return this.children.length === 0 ? this._text : this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v ?? ''); }
  setAttribute(k, v) { this._attrs.set(String(k), String(v)); }
  getAttribute(k) { const key = String(k); this._onGetAttr?.(key); return this._attrs.has(key) ? this._attrs.get(key) : null; }
  hasAttribute(k) { return this._attrs.has(String(k)); }
  removeAttribute(k) { this._attrs.delete(String(k)); }
  appendChild(child) {
    if (!child) return child;
    if (child.parentElement) child.remove();
    child.parentElement = child.parentNode = this; child.ownerDocument = this.ownerDocument;
    this.children.push(child); return child;
  }
  insertBefore(child, ref) {
    if (!ref) return this.appendChild(child);
    if (child.parentElement) child.remove();
    child.parentElement = child.parentNode = this; child.ownerDocument = this.ownerDocument;
    const idx = this.children.indexOf(ref);
    if (idx >= 0) this.children.splice(idx, 0, child); else this.children.push(child);
    return child;
  }
  remove() {
    if (!this.parentElement) return;
    const arr = this.parentElement.children, idx = arr.indexOf(this);
    if (idx >= 0) arr.splice(idx, 1);
    this.parentElement = this.parentNode = null;
  }
  cloneNode(deep) {
    const cp = new MiniEl(this.tagName, Object.fromEntries(this._attrs.entries()), this.ownerDocument);
    cp._text = this._text; cp._rect = { ...this._rect };
    if (deep) for (const c of this.children) cp.appendChild(c.cloneNode(true));
    return cp;
  }
  contains(other) { for (let c = other; c; c = c.parentElement) if (c === this) return true; return false; }
  matches(sel) { return matchSel(this, sel); }
  closest(sel) { for (let c = this; c; c = c.parentElement) if (matchSel(c, sel)) return c; return null; }
  querySelectorAll(sel) {
    this._onQsa?.(sel);
    const out = [], walk = (n) => { for (const c of n.children) { if (matchSel(c, sel)) out.push(c); walk(c); } };
    walk(this); return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(ev, fn) { if (!this._listeners.has(ev)) this._listeners.set(ev, new Set()); this._listeners.get(ev).add(fn); }
  removeEventListener(ev, fn) { this._listeners.get(ev)?.delete(fn); }
  dispatchEvent(ev) { const set = this._listeners.get(ev.type); if (set) for (const fn of [...set]) fn(ev); return true; }
  getBoundingClientRect() { return { ...this._rect }; }
  checkVisibility(opts) { return this._onCheckVis ? this._onCheckVis(opts) : (!this.hidden && this.style.display !== 'none'); }
  getContext(type) { return type === '2d' ? this._ctx2d : (type === 'webgl2' ? this._ctxGl : null); }
  click() {}
  focus() {}
}

function makeMiniDoc({ onCreateCanvas } = {}) {
  const doc = {
    hidden: false, visibilityState: 'visible', activeElement: null, _listeners: new Map(), _onDocQuery: null,
    createElement(tag) { const el = new MiniEl(tag, {}, doc); if (String(tag).toLowerCase() === 'canvas' && onCreateCanvas) onCreateCanvas(el); return el; },
    createElementNS(_ns, tag) { return new MiniEl(tag, {}, doc); },
    querySelector(sel) { doc._onDocQuery?.('qs', sel); return doc.documentElement.querySelector(sel); },
    querySelectorAll(sel) { doc._onDocQuery?.('qsa', sel); return doc.documentElement.querySelectorAll(sel); },
    addEventListener(ev, fn) { if (!doc._listeners.has(ev)) doc._listeners.set(ev, new Set()); doc._listeners.get(ev).add(fn); },
    removeEventListener(ev, fn) { doc._listeners.get(ev)?.delete(fn); },
    dispatchEvent(ev) { const set = doc._listeners.get(ev.type); if (set) for (const fn of [...set]) fn(ev); return true; },
  };
  doc.documentElement = new MiniEl('html', {}, doc);
  doc.head = new MiniEl('head', {}, doc);
  doc.body = new MiniEl('body', {}, doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  return doc;
}

const makeMock2d = () => ({
  fillStyle: '', strokeStyle: '', globalAlpha: 1, lineWidth: 1, lineCap: 'butt',
  setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
  arc() {}, ellipse() {}, fill() {}, fillRect() {}, stroke() {}, drawImage() {},
});

function makeMockGl() {
  let nextLoc = 1;
  return {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4, DEPTH_TEST: 5, BLEND: 6, COLOR_BUFFER_BIT: 7, TRIANGLES: 8,
    createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true, deleteShader() {},
    createProgram: () => ({}), attachShader() {}, linkProgram() {}, getProgramParameter: () => true, deleteProgram() {},
    useProgram() {}, disable() {}, createVertexArray: () => ({}), bindVertexArray() {},
    getUniformLocation: () => nextLoc++, viewport() {}, uniform1f() {}, uniform2f() {}, uniform3fv() {},
    clearColor() {}, clear() {}, drawArrays() {}, getError: () => 0, getExtension: () => ({ loseContext() {} }),
  };
}

function makeEnv(doc, extra = {}) {
  let now = extra.now ?? 2000, nextRaf = 1, nextTmr = 1;
  const rafs = new Map(), tmrs = new Map(), winListeners = new Map(), moList = [];
  class MockMO {
    constructor(cb) { this._cb = cb; this.targets = []; this.disconnected = false; moList.push(this); }
    observe(target, opts) { this.targets.push({ target, opts }); }
    disconnect() { this.disconnected = true; this.targets.length = 0; }
    emit(muts = []) { if (!this.disconnected) this._cb(muts); }
  }
  const win = {
    document: doc, devicePixelRatio: 2, innerWidth: 1280, innerHeight: 800,
    performance: { now: () => now },
    Date: class FakeDate extends Date { static now() { return now; } },
    requestAnimationFrame(fn) { const id = nextRaf++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms) { const id = nextTmr++; tmrs.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { tmrs.delete(id); },
    addEventListener(ev, fn) { if (!winListeners.has(ev)) winListeners.set(ev, new Set()); winListeners.get(ev).add(fn); },
    removeEventListener(ev, fn) { winListeners.get(ev)?.delete(fn); },
    dispatchEvent(ev) { const set = winListeners.get(ev.type); if (set) for (const fn of [...set]) fn(ev); return true; },
    matchMedia: () => ({ matches: false }), MutationObserver: MockMO, ...extra,
  };
  win.window = win; win.globalThis = win;
  const stepRaf = (stepMs, count = 1) => {
    for (let i = 0; i < count; i += 1) {
      now += stepMs; const batch = [...rafs.entries()]; rafs.clear();
      for (const [, fn] of batch) fn(now);
    }
  };
  const advanceTimers = (ms = 0) => {
    now += ms;
    for (const [id, t] of [...tmrs.entries()].filter(([, x]) => x.at <= now).sort((a, b) => a[1].at - b[1].at)) {
      if (!tmrs.has(id)) continue;
      tmrs.delete(id); t.fn();
    }
  };
  const emitMoOn = (target, muts = []) => { for (const mo of moList) if (!mo.disconnected && mo.targets.some((t) => t.target === target)) mo.emit(muts); };
  return { win, rafs, tmrs, winListeners, moList, stepRaf, advanceTimers, emitMoOn, getNow: () => now };
}

test('P2-B action-orb: 300Hz tick performs 0 <html> getAttribute reads with MO, honors MO updates, and falls back safely without MO', () => {
  const gl = makeMockGl();
  const doc = makeMiniDoc({ onCreateCanvas(cv) { cv._ctxGl = gl; cv._ctx2d = makeMock2d(); } });
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'ultra');
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');

  const box = new MiniEl('div', { 'data-testid': 'agent-input-box' }, doc);
  const actions = new MiniEl('div', {}, doc);
  const cancelBtn = new MiniEl('button', { 'data-testid': 'input-cancel-button' }, doc);
  actions.appendChild(cancelBtn);
  box.appendChild(new MiniEl('textarea', {}, doc));
  box.appendChild(actions);
  doc.body.appendChild(box);

  const env = makeEnv(doc);
  vm.runInNewContext(readDlc('borealis-action-orb.js'), env.win, { filename: 'borealis-action-orb.js' });
  const ctrl = env.win.__agPrismBorealisModules.createActionOrbController(orbCtx);
  ctrl.syncDom();
  assert.equal(ctrl.getStateSummary().states[0], 'running');

  let htmlReads = 0;
  doc.documentElement._onGetAttr = () => { htmlReads += 1; };
  env.stepRaf(3.333, 120);
  assert.equal(htmlReads, 0, `300Hz tick with MO must do 0 <html> reads (got ${htmlReads})`);

  doc.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  env.emitMoOn(doc.documentElement);
  assert.equal(ctrl.getStateSummary().rafActive, false);

  doc.documentElement.setAttribute('data-ag-borealis-motion', 'ultra');
  doc.documentElement.setAttribute('data-ag-cs-perf-mode', 'eco');
  env.emitMoOn(doc.documentElement);
  assert.equal(ctrl.getStateSummary().rafActive, true);
  assert.equal(ctrl.getStateSummary().policy.eco, true);

  cancelBtn.remove();
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '0');
  env.emitMoOn(doc.documentElement);
  assert.equal(ctrl.getStateSummary().states[0], 'settling');
  ctrl.destroy();

  const doc2 = makeMiniDoc({ onCreateCanvas(cv) { cv._ctxGl = makeMockGl(); cv._ctx2d = makeMock2d(); } });
  const box2 = new MiniEl('div', { 'data-testid': 'agent-input-box' }, doc2), act2 = new MiniEl('div', {}, doc2);
  act2.appendChild(new MiniEl('button', { 'data-testid': 'input-cancel-button' }, doc2));
  box2.appendChild(new MiniEl('textarea', {}, doc2)); box2.appendChild(act2); doc2.body.appendChild(box2);

  const env2 = makeEnv(doc2, { MutationObserver: undefined });
  vm.runInNewContext(readDlc('borealis-action-orb.js'), env2.win, { filename: 'borealis-action-orb.js' });
  const ctrl2 = env2.win.__agPrismBorealisModules.createActionOrbController(orbCtx);
  ctrl2.syncDom();
  env2.stepRaf(3.333, 1);

  let noMoReads = 0;
  doc2.documentElement._onGetAttr = () => { noMoReads += 1; };
  env2.stepRaf(3.333, 6);
  assert.equal(noMoReads, 0, `skipped 300Hz ticks without MO must do 0 <html> reads (got ${noMoReads})`);

  doc2.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  env2.stepRaf(12, 1);
  assert.equal(ctrl2.getStateSummary().rafActive, false);
  ctrl2.destroy();
});

test('P2-B action-orb: keeps detSt out of hot rAF, skips checkVisibility while streaming, and detects stop/cancel reliably', () => {
  const doc = makeMiniDoc({ onCreateCanvas(cv) { cv._ctxGl = makeMockGl(); cv._ctx2d = makeMock2d(); } });
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const liveThink = new MiniEl('div', { 'data-ag-br-thinking-live': '1' }, doc);
  const spinner = new MiniEl('span', { 'data-testid': 'status-loading-spinner' }, doc);
  const box = new MiniEl('div', { 'data-testid': 'agent-input-box' }, doc), act = new MiniEl('div', {}, doc);
  const sendBtn = new MiniEl('button', { 'data-testid': 'send-button' }, doc);
  act.appendChild(sendBtn);
  box.appendChild(new MiniEl('textarea', {}, doc)); box.appendChild(act);
  cv.appendChild(liveThink); cv.appendChild(spinner); cv.appendChild(box); doc.body.appendChild(cv);

  let checkVisCalls = 0;
  liveThink._onCheckVis = spinner._onCheckVis = () => { checkVisCalls += 1; return true; };

  let busStreaming = true;
  const env = makeEnv(doc, { __agPrismDomBus: { isStreaming: () => busStreaming } });
  vm.runInNewContext(readDlc('borealis-action-orb.js'), env.win, { filename: 'borealis-action-orb.js' });
  const ctrl = env.win.__agPrismBorealisModules.createActionOrbController(orbCtx);
  ctrl.syncDom();
  assert.equal(ctrl.getStateSummary().states[0], 'running');

  checkVisCalls = 0;
  env.stepRaf(3.333, 360);
  assert.equal(checkVisCalls, 0);
  env.advanceTimers(10);
  assert.equal(checkVisCalls, 0);
  assert.equal(ctrl.getStateSummary().states[0], 'running');

  // No-cancel pane (s.hc===false): removing this pane's stream indicators settles promptly even while busStreaming stays true
  liveThink.remove(); spinner.remove();
  env.stepRaf(20, 60); env.advanceTimers(10);
  assert.equal(ctrl.getStateSummary().states[0], 'settling', 'no-cancel pane must settle when its indicators disappear despite busStreaming===true');
  env.advanceTimers(500);
  assert.equal(ctrl.getStateSummary().states[0], 'idle');

  // Re-enter running with an owned cancel button replacing sendBtn (HIDE_ATTR="1"): steady streaming triggers 0 checkVisibility calls
  sendBtn.remove();
  const cancelBtn = new MiniEl('button', { 'data-testid': 'input-cancel-button' }, doc);
  cancelBtn._onCheckVis = () => { checkVisCalls += 1; return true; };
  act.appendChild(cancelBtn);
  ctrl.syncDom();
  assert.equal(cancelBtn.getAttribute('data-ag-br-native-send-hidden'), '1');
  assert.equal(ctrl.getStateSummary().states[0], 'running');
  checkVisCalls = 0;
  env.stepRaf(20, 60); env.advanceTimers(10);
  assert.equal(checkVisCalls, 0, 'owned cancel button with HIDE_ATTR="1" must trigger 0 checkVisibility calls');
  assert.equal(ctrl.getStateSummary().states[0], 'running');

  // Unowned CSS-hidden cancel button (no HIDE_ATTR, checkVisibility()===false) must NOT keep orb falsely stuck in running
  cancelBtn.removeAttribute('data-ag-br-native-send-hidden');
  cancelBtn._onCheckVis = () => false;
  env.stepRaf(20, 60); env.advanceTimers(10);
  assert.equal(ctrl.getStateSummary().states[0], 'settling', 'CSS-hidden unowned cancel button must settle instead of false-positive running');
  ctrl.destroy();
});

test('P2-B swarm-glyphs: 300Hz pre-gate performs 0 <html> getAttribute reads & 0 Array.from allocations, and direct Map deletion is safe', () => {
  const doc = makeMiniDoc();
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  const env = makeEnv(doc);
  const ctx = vm.createContext(env.win);
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  const sm = env.win.__agPrismBorealisModules.stepMorph;

  const p1 = new MiniEl('svg', {}, doc), path1 = new MiniEl('path', {}, doc);
  p1.appendChild(path1); doc.body.appendChild(p1);
  const rail = new MiniEl('div', { class: 'v4-wavy-rail' }, doc);
  const wSvg = new MiniEl('svg', {}, doc), wAct = new MiniEl('path', {}, doc), wTrk = new MiniEl('path', {}, doc);
  wSvg.appendChild(wTrk); wSvg.appendChild(wAct); rail.appendChild(wSvg); doc.body.appendChild(rail);
  const sbBtn = new MiniEl('button', { class: 'agy-scroll-bottom' }, doc);
  doc.body.appendChild(sbBtn);

  sm.register('p1', p1, path1, 'explore', doc, 24);
  sm.registerWavy('w1', rail, wSvg, wAct, wTrk, doc);
  sm.syncScrollBottom(sbBtn, doc);

  // Spy on <html> getAttribute and Array.from inside the sandbox
  let htmlReads = 0;
  doc.documentElement._onGetAttr = () => { htmlReads += 1; };
  let arrayFromCalls = 0;
  const vmArr = vm.runInContext('Array', ctx);
  const origFrom = vmArr.from;
  vmArr.from = function (...args) { arrayFromCalls += 1; return origFrom.apply(this, args); };

  // 90 ticks at 300Hz (300ms): 0 getAttribute reads on <html> and 0 Array.from allocations
  for (let i = 1; i <= 90; i += 1) sm.stepFrame(2000 + i * 3.333);
  assert.equal(htmlReads, 0, `300Hz stepFrame with attrObs must perform 0 <html> getAttribute reads (got ${htmlReads})`);
  assert.equal(arrayFromCalls, 0, `stepFrame must perform 0 Array.from allocations (got ${arrayFromCalls})`);
  vmArr.from = origFrom;

  // attrObs updates blur & static flags immediately
  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  env.emitMoOn(doc.documentElement);
  assert.equal(sm.getDebugState(doc).targetFps, 24);
  assert.equal(rail.getAttribute('data-active'), 'false');

  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  env.emitMoOn(doc.documentElement);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  // Restore active motion and verify mid-iteration Map deletion safety across entries, wavies, and sbs
  doc.documentElement.removeAttribute('data-ag-borealis-motion');
  env.emitMoOn(doc.documentElement);

  const p2 = new MiniEl('svg', {}, doc), path2 = new MiniEl('path', {}, doc);
  p2.appendChild(path2); doc.body.appendChild(p2);
  const rail2 = new MiniEl('div', { class: 'v4-wavy-rail' }, doc);
  const wSvg2 = new MiniEl('svg', {}, doc), wAct2 = new MiniEl('path', {}, doc), wTrk2 = new MiniEl('path', {}, doc);
  wSvg2.appendChild(wTrk2); wSvg2.appendChild(wAct2); rail2.appendChild(wSvg2); doc.body.appendChild(rail2);
  const sbBtn2 = new MiniEl('button', { class: 'agy-scroll-bottom' }, doc);
  doc.body.appendChild(sbBtn2);

  sm.register('p2', p2, path2, 'edit', doc, 24);
  sm.registerWavy('w2', rail2, wSvg2, wAct2, wTrk2, doc);
  sm.syncScrollBottom(sbBtn2, doc);

  // Disconnect first item in each Map so stepFrame deletes them mid-iteration while keeping second items alive
  p1.remove();
  let wavyExited = 0;
  sm.exitWavy('w1', () => { wavyExited += 1; });
  sbBtn.remove();

  // Step through wavy exit (480ms) while p1 & sbBtn unregister on first step
  const prevAct2 = wAct2.getAttribute('d');
  for (let i = 1; i <= 10; i += 1) sm.stepFrame(4000 + i * 60);
  assert.equal(wavyExited, 1, 'exiting wavy w1 must finish cleanly mid-iteration');
  assert.equal(sm.getDebugState(doc).wavyCount, 1, 'live wavy w2 must remain registered');
  assert.equal(sm.getDebugState(doc).scrollBottomCount, 1, 'live scroll-bottom sbBtn2 must remain registered');
  assert.notEqual(wAct2.getAttribute('d'), prevAct2, 'live wavy w2 must keep animating after w1 deleted mid-iteration');
  assert.ok(path2.getAttribute('transform'), 'live petal p2 must still update after p1 unregistered mid-iteration');
  sm.destroy();

  // Fallback without MutationObserver: skipped 300Hz pre-gate ticks still do 0 <html> reads
  const doc2 = makeMiniDoc();
  const env2 = makeEnv(doc2, { MutationObserver: undefined });
  vm.runInNewContext(readDlc('borealis-swarm-glyphs.js'), env2.win, { filename: 'borealis-swarm-glyphs.js' });
  const sm2 = env2.win.__agPrismBorealisModules.stepMorph;
  const p3 = new MiniEl('svg', {}, doc2), path3 = new MiniEl('path', {}, doc2);
  p3.appendChild(path3); doc2.body.appendChild(p3);
  sm2.register('p3', p3, path3, 'exec', doc2, 24);
  sm2.stepFrame(2000); // first drawn frame
  let noMoReads = 0;
  doc2.documentElement._onGetAttr = () => { noMoReads += 1; };
  sm2.stepFrame(2003.333);
  sm2.stepFrame(2006.666);
  sm2.stepFrame(2010);
  assert.equal(noMoReads, 0, `pre-gate 300Hz ticks without MO must do 0 <html> reads (got ${noMoReads})`);
  doc2.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  assert.equal(sm2.stepFrame(2030), false, 'drawn frame without MO must still detect motion="off"');
  sm2.destroy();
});

test('P2-C workspace-fx: scanExitCards observes once, snapCard caches unchanged bounds & updates moved cards on resize/scroll, and portal/body observers scope TK_CARD_SEL', () => {
  const doc = makeMiniDoc();
  let ioCb = null;
  const observeCalls = [];
  const unobserved = [];
  class MockIO {
    constructor(cb) { ioCb = cb; }
    observe(el) { observeCalls.push(el); }
    unobserve(el) { unobserved.push(el); }
    disconnect() {}
  }
  let csCalls = 0;
  const env = makeEnv(doc, {
    IntersectionObserver: MockIO,
    getComputedStyle() { csCalls += 1; return { backgroundColor: 'rgb(20, 20, 24)', color: '#fff', borderRadius: '12px', boxShadow: 'none', padding: '8px', fontFamily: 'sans-serif' }; },
  });
  vm.runInNewContext(readDlc('borealis-workspace-fx.js'), env.win, { filename: 'borealis-workspace-fx.js' });
  const ctrl = env.win.__agPrismBorealisModules.createWorkspaceFxController();

  // 1) scanExitCards observes EXIT_SEL card ONCE across 10 repeated sync() bursts
  const qCard = new MiniEl('div', { 'data-testid': 'queued-messages-card' }, doc);
  qCard._rect = { left: 20, top: 40, width: 240, height: 80 };
  doc.body.appendChild(qCard);

  for (let i = 0; i < 10; i += 1) ctrl.sync();
  assert.equal(observeCalls.length, 1, `scanExitCards must observe card ONCE across 10 syncs (got ${observeCalls.length})`);

  // Deliver IO bounds, then identical bounds within 1200ms -> cached, 0 extra getComputedStyle calls
  ioCb([{ target: qCard, boundingClientRect: { left: 20, top: 40, width: 240, height: 80 } }]);
  assert.equal(csCalls, 1);
  env.advanceTimers(100);
  ioCb([{ target: qCard, boundingClientRect: { left: 20, top: 40, width: 240, height: 80 } }]);
  assert.equal(csCalls, 1);

  // Move card via resize -> re-observes ONCE and captures updated top=260px on exit ghost
  qCard._rect = { left: 20, top: 260, width: 240, height: 80 };
  env.win.dispatchEvent({ type: 'resize' });
  assert.equal(observeCalls.length, 2, 'window resize must re-observe tracked card once');
  ioCb([{ target: qCard, boundingClientRect: { left: 20, top: 260, width: 240, height: 80 } }]);

  // Also move card via scroll -> next sync re-observes ONCE and captures updated top=340px
  qCard._rect = { left: 20, top: 340, width: 240, height: 80 };
  doc.dispatchEvent({ type: 'scroll', target: doc.body });
  ctrl.sync();
  assert.equal(observeCalls.length, 3, 'scroll + sync must re-observe tracked card once');
  ioCb([{ target: qCard, boundingClientRect: { left: 20, top: 340, width: 240, height: 80 } }]);

  // Remove card -> exit ghost spawns at the latest moved position (340px)
  qCard.remove();
  ctrl.sync();
  const ghost = doc.querySelector('.ag-br-ghost-exit');
  assert.ok(ghost, 'exit ghost must spawn when tracked card is removed');
  assert.equal(ghost.style.top, '340px', 'exit ghost must reflect latest resized/scrolled card position');

  // 2) portalObs & bodyObs skip full-document TK_CARD_SEL queries on unrelated tooltip mount/unmount
  const portal = new MiniEl('div', { 'data-radix-portal': '' }, doc);
  doc.body.appendChild(portal);
  env.emitMoOn(doc.body, [{ addedNodes: [portal], removedNodes: [] }]);

  let docTkQueries = 0;
  doc._onDocQuery = (_kind, sel) => {
    if (String(sel).includes('interaction-takeover-card') || String(sel).includes('agy-takeover-frame')) docTkQueries += 1;
  };
  const tip = new MiniEl('div', { role: 'tooltip' }, doc);
  portal.appendChild(tip);
  env.emitMoOn(portal, [{ addedNodes: [tip], removedNodes: [] }]);
  tip.remove();
  env.emitMoOn(portal, [{ addedNodes: [], removedNodes: [tip] }]);
  const bodyTip = new MiniEl('div', { role: 'tooltip' }, doc);
  doc.body.appendChild(bodyTip);
  env.emitMoOn(doc.body, [{ addedNodes: [bodyTip], removedNodes: [] }]);
  bodyTip.remove();
  env.emitMoOn(doc.body, [{ addedNodes: [], removedNodes: [bodyTip] }]);
  assert.equal(docTkQueries, 0, `unrelated tooltip mount/unmount must perform 0 full-doc TK_CARD_SEL scans (got ${docTkQueries})`);

  // Real takeover card mount/unmount through bodyObs DOES sync takeover host properly
  const ovHost = new MiniEl('div', { 'data-ag-cs-comp-overflow': '1' }, doc);
  const tkCard = new MiniEl('div', { 'data-testid': 'interaction-takeover-card' }, doc);
  ovHost.appendChild(tkCard);
  doc.body.appendChild(ovHost);
  env.emitMoOn(doc.body, [{ addedNodes: [ovHost], removedNodes: [] }]);
  assert.equal(ovHost.getAttribute('data-ag-br-takeover-host'), '1', 'mounted takeover card must trigger syncTakeoverHosts');
  ovHost.remove();
  env.emitMoOn(doc.body, [{ addedNodes: [], removedNodes: [ovHost] }]);
  assert.equal(ovHost.getAttribute('data-ag-br-takeover-host'), null, 'unmounted takeover card must clear takeover host');

  ctrl.destroy();
});

test('P2-C icon-kit: narrows wide Z_CV scans to latest 2 turns during streaming while scanning full scope on initial mount and non-streaming', () => {
  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': 'c1' }, doc);
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  const mkMatDocBtn = () => {
    const btn = new MiniEl('button', {}, doc);
    const svg = new MiniEl('svg', { viewBox: '0 -960 960 960' }, doc);
    svg.appendChild(new MiniEl('path', { d: 'M330-250H630v-60H330v60Z' }, doc));
    btn.appendChild(svg);
    return btn;
  };
  const mkCopyBtn = () => {
    const pre = new MiniEl('pre', {}, doc);
    const btn = new MiniEl('button', { 'aria-label': 'Copy' }, doc);
    btn.appendChild(new MiniEl('svg', { class: 'lucide-copy' }, doc));
    pre.appendChild(btn);
    return { pre, btn };
  };

  const turns = [];
  const initBtns = [];
  for (let i = 0; i < 6; i += 1) {
    const tn = new MiniEl('div', { 'data-testid': 'turn-container' }, doc);
    const { pre, btn } = mkCopyBtn();
    const docBtn = mkMatDocBtn();
    tn.appendChild(pre);
    tn.appendChild(docBtn);
    vp.appendChild(tn);
    turns.push(tn);
    initBtns.push({ btn, docBtn });
  }

  const env = makeEnv(doc);
  vm.runInNewContext(readDlc('borealis-icon-kit.js'), env.win, { filename: 'borealis-icon-kit.js' });
  const ik = env.win.__agPrismBorealisModules.createIconKitController(doc);

  // 1) Initial mount EVEN while streaming is already active must scan ALL 6 turns (never miss historical icons!)
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  ik.sync('dark', cv);
  for (let i = 0; i < 6; i += 1) {
    assert.equal(initBtns[i].btn.getAttribute('data-ag-br-icon-swapped'), '1', `initial mount must swap turn ${i} copy btn`);
    assert.equal(initBtns[i].docBtn.getAttribute('data-ag-br-icon-lead'), '1', `initial mount must swap turn ${i} Material doc btn`);
  }

  // 2) Subsequent streaming burst on wide conversation-view narrows pre/Material scans to latest 2 turns (turns 4 & 5)
  const qsaByTurn = turns.map(() => []);
  turns.forEach((tn, idx) => { tn._onQsa = (sel) => qsaByTurn[idx].push(sel); });
  const lateCopy = mkCopyBtn();
  const lateDoc = mkMatDocBtn();
  turns[5].appendChild(lateCopy.pre);
  turns[5].appendChild(lateDoc);
  const oldCopy = mkCopyBtn();
  turns[0].appendChild(oldCopy.pre);

  ik.sync('dark', cv);
  for (let i = 0; i < 4; i += 1) {
    const heavyHits = qsaByTurn[i].filter((s) => s.includes('pre button') || s.includes('0 -960 960 960'));
    assert.equal(heavyHits.length, 0, `historical turn ${i} must NOT be scanned during streaming burst`);
  }
  assert.equal(lateCopy.btn.getAttribute('data-ag-br-icon-swapped'), '1', 'latest turn copy btn must be swapped during streaming');
  assert.equal(lateDoc.getAttribute('data-ag-br-icon-lead'), '1', 'latest turn Material doc btn must be swapped during streaming');
  assert.equal(oldCopy.btn.getAttribute('data-ag-br-icon-swapped'), null, 'historical turn 0 skipped during active streaming narrowing');

  // 3) Once streaming stops, full scope scan catches turn 0 icon cleanly
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '0');
  ik.sync('dark', cv);
  assert.equal(oldCopy.btn.getAttribute('data-ag-br-icon-swapped'), '1', 'non-streaming scan must restore full conversation-view coverage');

  // 4) Switching conversation (data-cascade-id changes) while streaming re-hydrates full scope on first scan
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  cv.setAttribute('data-cascade-id', 'c2');
  const newThreadOldCopy = mkCopyBtn();
  turns[0].appendChild(newThreadOldCopy.pre);
  ik.sync('dark', cv);
  assert.equal(newThreadOldCopy.btn.getAttribute('data-ag-br-icon-swapped'), '1', 'new cascade-id must hydrate full scope even if streaming');

  // 5) Plain-children autoscroll-viewport (>4 children without turn-container) also narrows to latest 2 when streaming
  const cv2 = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const vp2 = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  const plainKids = [];
  for (let i = 0; i < 6; i += 1) { const k = new MiniEl('div', {}, doc); k.appendChild(mkCopyBtn().pre); vp2.appendChild(k); plainKids.push(k); }
  cv2.appendChild(vp2); doc.body.appendChild(cv2);
  ik.sync('dark', vp2); // initial full hydration
  const latePlain = mkCopyBtn(), oldPlain = mkCopyBtn();
  plainKids[5].appendChild(latePlain.pre); plainKids[0].appendChild(oldPlain.pre);
  ik.sync('dark', vp2); // streaming narrowed burst on autoscroll-viewport
  assert.equal(latePlain.btn.getAttribute('data-ag-br-icon-swapped'), '1');
  assert.equal(oldPlain.btn.getAttribute('data-ag-br-icon-swapped'), null);

  ik.destroy();
});

test('P3-A model-picker: attaches global pointermove/pointerup/pointercancel ONLY during trigger long-press and detaches in all exit paths', () => {
  const doc = makeMiniDoc();
  const trig = new MiniEl('button', { 'data-testid': 'model-selector-trigger' }, doc);
  trig.textContent = 'Gemini 4 Neon (High)';
  doc.body.appendChild(trig);

  const opts = [
    { label: 'Gemini 4 Neon (Low)', modelId: 'n-low' },
    { label: 'Gemini 4 Neon (High)', modelId: 'n-high' },
  ];
  trig.__reactFiber$1 = {
    memoizedProps: {
      value: { effortIndex: new Map(), modelOptions: opts },
      modelOptions: opts,
      selectedModel: opts[1],
      setIsOpen() {},
      setSelectedModel() {},
    },
    return: null,
  };

  let periodicOpens = 0;
  const env = makeEnv(doc, {
    __agPrismPeriodicPicker: {
      getStatus: () => ({ mode: 'hold' }),
      open() { periodicOpens += 1; },
      close() {},
    },
  });
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), env.win, { filename: 'borealis-model-fiber.js' });
  vm.runInNewContext(readDlc('borealis-model-picker.js'), env.win, { filename: 'borealis-model-picker.js' });
  const mp = env.win.__agPrismBorealisModules.createModelPickerController();

  const countWin = (ev) => env.winListeners.get(ev)?.size || 0;
  const fireWin = (type, extra = {}) => env.win.dispatchEvent({
    type, target: trig, button: 0, clientX: 100, clientY: 100, pointerId: 1,
    preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...extra,
  });

  // 0) At rest: 0 permanent global pointermove / pointerup / pointercancel listeners!
  assert.equal(countWin('pointermove'), 0, 'pointermove must NOT be permanently attached on window');
  assert.equal(countWin('pointerup'), 0, 'pointerup must NOT be permanently attached on window');
  assert.equal(countWin('pointercancel'), 0, 'pointercancel must NOT be permanently attached on window');

  // 1) Exit path A: pointerdown attaches all 3; early pointerup (<420ms) detaches all 3 and opens picker
  fireWin('pointerdown');
  assert.equal(countWin('pointermove'), 1);
  assert.equal(countWin('pointerup'), 1);
  assert.equal(countWin('pointercancel'), 1);
  env.advanceTimers(120);
  fireWin('pointerup');
  assert.equal(countWin('pointermove'), 0, 'pointerup must detach pointermove');
  assert.equal(countWin('pointerup'), 0, 'pointerup must detach pointerup');
  assert.equal(countWin('pointercancel'), 0, 'pointerup must detach pointercancel');
  assert.equal(mp.isOpen(), true, 'short tap must still open Borealis model picker');
  assert.equal(periodicOpens, 0);
  mp.close();

  // 2) Exit path B: drag >= 8px cancels hold and detaches all 3 immediately
  fireWin('pointerdown', { clientX: 100, clientY: 100 });
  assert.equal(countWin('pointermove'), 1);
  fireWin('pointermove', { clientX: 112, clientY: 100 });
  assert.equal(countWin('pointermove'), 0, 'drag cancel must detach pointermove');
  assert.equal(countWin('pointerup'), 0, 'drag cancel must detach pointerup');
  assert.equal(countWin('pointercancel'), 0, 'drag cancel must detach pointercancel');
  env.advanceTimers(500);
  assert.equal(periodicOpens, 0, 'cancelled drag must not trigger periodic picker');

  // 3) Exit path C: pointercancel detaches all 3 immediately
  fireWin('pointerdown');
  assert.equal(countWin('pointercancel'), 1);
  fireWin('pointercancel');
  assert.equal(countWin('pointermove'), 0);
  assert.equal(countWin('pointerup'), 0);
  assert.equal(countWin('pointercancel'), 0);
  env.advanceTimers(500);
  assert.equal(periodicOpens, 0);

  // 4) Exit path D: 420ms long-press triggers periodic picker AND detaches all 3 immediately
  fireWin('pointerdown');
  assert.equal(countWin('pointermove'), 1);
  env.advanceTimers(430);
  assert.equal(periodicOpens, 1, '420ms long-press must open periodic picker');
  assert.equal(countWin('pointermove'), 0, 'long-press fire must detach pointermove');
  assert.equal(countWin('pointerup'), 0, 'long-press fire must detach pointerup');
  assert.equal(countWin('pointercancel'), 0, 'long-press fire must detach pointercancel');

  // 5) Exit path E: destroy() mid-hold detaches all 3 and cancels timer
  fireWin('pointerdown');
  assert.equal(countWin('pointermove'), 1);
  mp.destroy();
  assert.equal(countWin('pointermove'), 0, 'destroy must detach pointermove');
  assert.equal(countWin('pointerup'), 0, 'destroy must detach pointerup');
  assert.equal(countWin('pointercancel'), 0, 'destroy must detach pointercancel');
  env.advanceTimers(500);
  assert.equal(periodicOpens, 1, 'destroy mid-hold must prevent periodic picker timer from firing');
});

test('hygiene & budget gate: all 5 owned workspace widget files and test file obey <= 40,960 B, LF, no BOM, 0 unsafe sinks', () => {
  const owned = [
    path.join(DLC_DIR, 'borealis-action-orb.js'),
    path.join(DLC_DIR, 'borealis-swarm-glyphs.js'),
    path.join(DLC_DIR, 'borealis-workspace-fx.js'),
    path.join(DLC_DIR, 'borealis-icon-kit.js'),
    path.join(DLC_DIR, 'borealis-model-picker.js'),
    path.join(ROOT_DIR, 'tests', 'perf-ws-widgets.test.mjs'),
  ];
  for (const fp of owned) {
    const buf = fs.readFileSync(fp);
    const name = path.basename(fp);
    assert.ok(buf.length <= 40960, `${name} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${name} must not have BOM`);
    const raw = buf.toString('utf8');
    assert.equal(raw.includes('\r\n'), false, `${name} must use LF line endings`);
    if (fp.startsWith(DLC_DIR)) {
      assert.equal(/\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval)\b|\bnew\s+Function\b|\bimport\s*\(/.test(raw), false, `${name} contains forbidden sink/dynamic eval`);
      new vm.Script(raw, { filename: name });
    }
  }
});

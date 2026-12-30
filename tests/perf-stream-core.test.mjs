import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DLC_DIR = path.join(path.resolve(__dirname, '..'), 'prism-dlc');
const readDlc = (n) => readDlcGroup(n, DLC_DIR);

function splitTop(str, sep) {
  const out = [];
  let d = 0, q = '', cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (q) { cur += ch; if (ch === q && str[i - 1] !== '\\') q = ''; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '[' || ch === '(') { d += 1; cur += ch; continue; }
    if (ch === ']' || ch === ')') { d = Math.max(0, d - 1); cur += ch; continue; }
    if (d === 0 && ch === sep) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  let r = sel.trim();
  const nots = [];
  r = r.replace(/:not\(([^()]+)\)/g, (_, inner) => { nots.push(inner); return ''; });
  for (const np of nots) if (matchSel(el, np)) return false;
  if (r.includes(':focus-within') || r.includes(':focus-visible')) return false;
  if (r.includes(':first-child')) {
    if ((el.parentElement?.children || [])[0] !== el) return false;
    r = r.replace(':first-child', '');
  }
  const attrRe = /\[([^\]=^$*]+)(?:([*^$])?=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?(?:\s+i)?\]/g;
  let m;
  while ((m = attrRe.exec(r)) !== null) {
    const k = m[1].trim(), op = m[2] || '', v = m[3] ?? m[4] ?? m[5], ci = /\s+i\]$/.test(m[0]);
    if (v === undefined) { if (!el.hasAttribute(k)) return false; continue; }
    const got = el.getAttribute(k);
    if (got === null) return false;
    const a = ci ? got.toLowerCase() : got, b = ci ? v.toLowerCase() : v;
    if ((op === '' && a !== b) || (op === '^' && !a.startsWith(b)) || (op === '$' && !a.endsWith(b)) || (op === '*' && !a.includes(b))) return false;
  }
  r = r.replace(attrRe, '');
  const idM = /#([A-Za-z0-9_\\-]+)/.exec(r);
  if (idM) { if (el.id !== idM[1].replace(/\\/g, '')) return false; r = r.replace(idM[0], ''); }
  const clsRe = /\.([A-Za-z0-9_\\/-]+)/g;
  while ((m = clsRe.exec(r)) !== null) if (!el.classList.contains(m[1].replace(/\\/g, ''))) return false;
  r = r.replace(clsRe, '').trim();
  return !r || r === '*' || el.tagName.toLowerCase() === r.toLowerCase();
}

function matchChain(el, chain) {
  const tok = chain.replace(/\s*>\s*/g, ' > ').trim().split(/\s+/).filter(Boolean);
  if (!tok.length || !matchSimple(el, tok[tok.length - 1])) return false;
  let idx = tok.length - 2, cur = el;
  while (idx >= 0) {
    if (tok[idx] === '>') {
      cur = cur.parentElement;
      if (!cur || !matchSimple(cur, tok[idx - 1])) return false;
      idx -= 2;
      continue;
    }
    let found = null, p = cur.parentElement;
    while (p) { if (matchSimple(p, tok[idx])) { found = p; break; } p = p.parentElement; }
    if (!found) return false;
    cur = found;
    idx -= 1;
  }
  return true;
}

function matchSel(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  for (const p of splitTop(sel, ',')) if (matchChain(el, p)) return true;
  return false;
}

class MiniStyle {
  constructor(owner) { this._o = owner; this._p = new Map(); this._minHeight = ''; }
  get minHeight() { return this._minHeight; }
  set minHeight(v) { this._o?._onStyleWrite?.('minHeight', String(v)); this._minHeight = String(v); }
  get display() { return this.getPropertyValue('display'); }
  set display(v) { v === '' || v == null ? this.removeProperty('display') : this.setProperty('display', v); }
  get visibility() { return this.getPropertyValue('visibility'); }
  set visibility(v) { v === '' || v == null ? this.removeProperty('visibility') : this.setProperty('visibility', v); }
  setProperty(k, v, p = '') { this._p.set(String(k), { value: String(v), priority: p || '' }); }
  getPropertyValue(k) { return this._p.get(String(k))?.value || ''; }
  getPropertyPriority(k) { return this._p.get(String(k))?.priority || ''; }
  removeProperty(k) { this._p.delete(String(k)); }
}

class MiniEl {
  constructor(tag, attrs = {}, doc = null) {
    this.nodeType = 1;
    this.tagName = String(tag || 'div').toUpperCase();
    this.ownerDocument = doc;
    this._a = new Map();
    this._ls = new Map();
    this.children = [];
    this.parentElement = this.parentNode = null;
    this.hidden = this.disabled = false;
    this.style = new MiniStyle(this);
    this._text = '';
    this._animations = [];
    this._rect = { left: 0, top: 0, right: 200, bottom: 34, width: 200, height: 34 };
    this._ctx2d = null;
    this.width = this.height = this.scrollTop = this.scrollHeight = this.clientHeight = this.clientWidth = this.offsetHeight = this.offsetWidth = 0;
    this.classList = {
      add: (...cs) => { const s = new Set(this.className.split(/\s+/).filter(Boolean)); cs.forEach((c) => c && s.add(c)); this.setAttribute('class', [...s].join(' ')); },
      remove: (...cs) => { const s = new Set(this.className.split(/\s+/).filter(Boolean)); cs.forEach((c) => s.delete(c)); this.setAttribute('class', [...s].join(' ')); },
      contains: (c) => this.className.split(/\s+/).includes(c),
    };
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
  }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', String(v)); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', String(v)); }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastChild() { return this.children[this.children.length - 1] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get childNodes() { return this.children; }
  get childElementCount() { return this.children.length; }
  get isConnected() {
    for (let c = this; c; c = c.parentNode) if (c === this.ownerDocument?.documentElement || c === this.ownerDocument?.body) return true;
    return false;
  }
  get textContent() { return this.children.length ? this._text + this.children.map((c) => c.textContent).join('') : this._text; }
  set textContent(v) { this.children = []; this._text = String(v ?? ''); this._onMutate?.({ type: 'characterData', target: this }); }
  setAttribute(k, v) { const key = String(k), val = String(v); this._a.set(key, val); this._onSetAttr?.(key, val); this._onMutate?.({ type: 'attributes', target: this, attributeName: key }); }
  getAttribute(k) { return this._a.has(String(k)) ? this._a.get(String(k)) : null; }
  hasAttribute(k) { return this._a.has(String(k)); }
  removeAttribute(k) { this._a.delete(String(k)); this._onMutate?.({ type: 'attributes', target: this, attributeName: String(k) }); }
  appendChild(ch) {
    if (!ch) return ch;
    if (ch.parentNode) ch.remove();
    ch.parentNode = ch.parentElement = this;
    ch.ownerDocument = this.ownerDocument;
    this.children.push(ch);
    this._onMutate?.({ type: 'childList', target: this, addedNodes: [ch], removedNodes: [] });
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    if (ch.parentNode) ch.remove();
    ch.parentNode = ch.parentElement = this;
    ch.ownerDocument = this.ownerDocument;
    const i = this.children.indexOf(ref);
    if (i >= 0) this.children.splice(i, 0, ch); else this.children.push(ch);
    this._onMutate?.({ type: 'childList', target: this, addedNodes: [ch], removedNodes: [] });
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const p = this.parentNode, i = p.children.indexOf(this);
    if (i >= 0) p.children.splice(i, 1);
    this.parentNode = this.parentElement = null;
    p._onMutate?.({ type: 'childList', target: p, addedNodes: [], removedNodes: [this] });
  }
  contains(o) { for (let c = o; c; c = c.parentNode) if (c === this) return true; return false; }
  matches(s) { return matchSel(this, s); }
  closest(s) { this._onClosest?.(s); for (let c = this; c; c = c.parentElement) if (matchSel(c, s)) return c; return null; }
  querySelectorAll(s) {
    this._onQsa?.(s);
    const out = [];
    const walk = (n) => { for (const c of n.children) { if (matchSel(c, s)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
  querySelector(s) { this._onQs?.(s); return this.querySelectorAll(s)[0] || null; }
  getElementById(id) { return this.querySelector(`#${id}`); }
  getBoundingClientRect() { return { ...this._rect }; }
  getAnimations(o) {
    this._onGetAnimations?.(o);
    if (!o?.subtree) return [...this._animations];
    const out = [...this._animations];
    const walk = (n) => { for (const c of n.children) { out.push(...c._animations); walk(c); } };
    walk(this);
    return out;
  }
  getContext(t) { return t === '2d' ? this._ctx2d : null; }
  addEventListener(ev, fn) { if (!this._ls.has(ev)) this._ls.set(ev, new Set()); this._ls.get(ev).add(fn); }
  removeEventListener(ev, fn) { this._ls.get(ev)?.delete(fn); }
  dispatchEvent(ev) { for (const fn of [...(this._ls.get(ev.type) || [])]) fn(ev); return true; }
  checkVisibility() { return !this.hidden && this.style.display !== 'none' && this.style.visibility !== 'hidden'; }
}

const mkEl = (doc, tag, attrs = {}, kids = [], txt = '') => {
  const e = new MiniEl(tag, attrs, doc);
  if (txt) e._text = txt;
  for (const k of kids) e.appendChild(k);
  return e;
};

function makeDoc({ onCreateCanvas } = {}) {
  const ls = new Map();
  const doc = {
    hidden: false, visibilityState: 'visible', activeElement: null, _onQs: null, _onQsa: null,
    createElement(tag) {
      const e = new MiniEl(tag, {}, doc);
      if (String(tag).toLowerCase() === 'canvas' && onCreateCanvas) onCreateCanvas(e);
      return e;
    },
    createElementNS(_ns, tag) { return new MiniEl(tag, {}, doc); },
    getElementById(id) { return doc.documentElement.querySelector(`#${id}`); },
    querySelector(s) { doc._onQs?.(s); return doc.documentElement.querySelector(s); },
    querySelectorAll(s) { doc._onQsa?.(s); return doc.documentElement.querySelectorAll(s); },
    addEventListener(ev, fn) { if (!ls.has(ev)) ls.set(ev, new Set()); ls.get(ev).add(fn); },
    removeEventListener(ev, fn) { ls.get(ev)?.delete(fn); },
    dispatchEvent(ev) { for (const fn of [...(ls.get(ev.type) || [])]) fn(ev); return true; },
  };
  doc.documentElement = new MiniEl('html', {}, doc);
  doc.head = new MiniEl('head', {}, doc);
  doc.body = new MiniEl('body', {}, doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  return doc;
}

function makeClock(doc, extra = {}) {
  let now = extra.now ?? 2000, nextRaf = 1, nextTmr = 1;
  const rafs = new Map(), tmrs = new Map(), wl = new Map();
  const win = {
    document: doc, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
    location: { pathname: '/' }, performance: { now: () => now },
    Date: class FakeDate extends Date { static now() { return now; } },
    requestAnimationFrame(fn) { const id = nextRaf++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms) { const id = nextTmr++; tmrs.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { tmrs.delete(id); },
    addEventListener(ev, fn) { if (!wl.has(ev)) wl.set(ev, new Set()); wl.get(ev).add(fn); },
    removeEventListener(ev, fn) { wl.get(ev)?.delete(fn); },
    dispatchEvent(ev) { for (const fn of [...(wl.get(ev.type) || [])]) fn(ev); return true; },
    CustomEvent: class CustomEvent { constructor(t, i = {}) { this.type = t; this.detail = i.detail; } },
    matchMedia: () => ({ matches: false }),
    ...extra,
  };
  win.window = win.globalThis = win;
  const advance = (ms) => {
    const end = now + ms;
    for (let g = 0; g < 100; g += 1) {
      const due = [...tmrs.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      const [id, t] = due[0];
      tmrs.delete(id);
      now = t.at;
      t.fn();
    }
    now = end;
  };
  const stepRaf = (ms = 16.67) => {
    now += ms;
    const batch = [...rafs.entries()];
    rafs.clear();
    for (const [, fn] of batch) fn(now);
  };
  return { win, rafs, tmrs, advance, stepRaf };
}

class FakeStatusEngine {
  constructor() { this.entries = new Map(); }
  registerThread(id, slotEl, st = 'idle') { slotEl.setAttribute('data-state', st); this.entries.set(id, { slotEl, state: st }); }
  getThreadState(id) { return this.entries.get(id)?.state || 'idle'; }
  setThreadState(id, st) { const e = this.entries.get(id); if (e) { e.state = st; e.slotEl.setAttribute('data-state', st); } }
  beginSettle(id) { this.setThreadState(id, 'settling'); }
  unregisterThread(id) { this.entries.delete(id); }
  refreshReducedMotion() {}
  setTheme() {}
  isRafActive() { return false; }
  destroy() { this.entries.clear(); }
}

function makeConvFixture(doc, turnCount) {
  const turns = Array.from({ length: turnCount }, () => mkEl(doc, 'div', { class: 'flex items-start' }));
  const list = mkEl(doc, 'div', { class: 'gap-y-3' }, turns);
  const floor = mkEl(doc, 'div', {}, [list]);
  const inn = mkEl(doc, 'div', {}, [floor]);
  const vp = mkEl(doc, 'div', { 'data-testid': 'autoscroll-viewport' }, [inn]);
  const cv = mkEl(doc, 'div', { 'data-testid': 'conversation-view' }, [vp]);
  doc.body.appendChild(cv);
  return { cv, vp, floor, list, turns };
}

function makeSidebarFixture(doc, count, prefix, mkSummary, indexes = {}) {
  const rows = [], summaries = {};
  for (let i = 0; i < count; i += 1) {
    const cid = `${prefix}-${i}`;
    summaries[cid] = mkSummary(i, cid);
    rows.push(mkEl(doc, 'div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': cid }));
  }
  const list = mkEl(doc, 'div', { 'data-testid': 'conversation-list-sidebar' }, rows);
  const sbPane = mkEl(doc, 'div', {}, [list]);
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'sidebar-split' }, [sbPane]));
  let state = { trajectorySummaries: { summaries, indexes } };
  const subs = new Set();
  const store = {
    getState: () => state,
    subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn); },
    setState(nx) { state = nx; for (const fn of [...subs]) fn(); },
    dispatch() {},
  };
  list.__reactFiber$1 = { memoizedProps: { store }, return: null };
  return { list, rows, summaries, store, sbPane };
}

test('P1-D session-masthead: clean streaming skips getAnimations() & vpPos reads; mutating path reads before writes and strips animations', () => {
  const doc = makeDoc();
  const { vp, floor, list, turns } = makeConvFixture(doc, 8);
  const ops = [];
  let animQueries = 0;
  turns.forEach((t, i) => {
    t._onGetAnimations = () => { animQueries += 1; ops.push(`R:anim:t${i}`); };
    t._onStyleWrite = (k) => ops.push(`W:style:${k}:t${i}`);
    t._onSetAttr = (k) => ops.push(`W:attr:${k}:t${i}`);
  });
  turns[7].appendChild(mkEl(doc, 'div', { 'data-testid': 'planner-response-text' }));
  floor._onGetAnimations = () => { animQueries += 1; ops.push('R:anim:floor'); };
  floor._onStyleWrite = (k) => ops.push(`W:style:${k}:floor`);
  vp._onGetAnimations = () => { animQueries += 1; ops.push('R:anim:vp'); };

  let stVal = 1796, shVal = 2400, chVal = 600;
  Object.defineProperties(vp, {
    scrollTop: { get() { ops.push('R:vpScrollTop'); return stVal; }, set(v) { ops.push('W:vpScrollTop'); stVal = v; }, configurable: true },
    scrollHeight: { get() { ops.push('R:vpScrollHeight'); return shVal; }, set(v) { shVal = v; }, configurable: true },
    clientHeight: { get() { ops.push('R:vpClientHeight'); return chVal; }, set(v) { chVal = v; }, configurable: true },
  });

  const env = makeClock(doc, { now: 2000 });
  vm.runInNewContext(readDlc('borealis-session-masthead.js'), env.win, { filename: 'borealis-session-masthead.js' });
  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(doc);

  ctrl.sync('dark', false);
  assert.ok(animQueries > 0, 'initial pass must inspect animations on newly seen turns/floor');

  ops.length = 0;
  animQueries = 0;
  for (let i = 0; i < 5; i += 1) ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true });
  assert.equal(animQueries, 0, `clean streaming must call getAnimations() 0 times (got ${animQueries})`);
  assert.equal(ops.filter((o) => o.startsWith('R:vp')).length, 0, 'clean streaming must not read vpPos');

  ops.length = 0;
  floor.style._minHeight = '75cqh';
  turns[7].style._minHeight = '320px';
  let cancelled = 0;
  floor._animations = [{
    effect: { target: floor, getKeyframes: () => [{ minHeight: '75cqh' }, { minHeight: '0px' }] },
    cancel() { ops.push('W:animCancel'); cancelled += 1; shVal = 1920; stVal = 1318; },
  }];
  ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true });
  assert.equal(floor.style.minHeight, '');
  assert.equal(turns[7].style.minHeight, '');
  assert.equal(cancelled, 1, 'WAAPI minHeight animation must be cancelled');
  assert.equal(stVal, 1320, 'at-bottom scrollTop must be restored after flattening 75cqh');

  const firstWrite = ops.findIndex((o) => o.startsWith('W:'));
  const firstVpRead = ops.findIndex((o) => o.startsWith('R:vp'));
  assert.ok(firstVpRead >= 0 && firstVpRead < firstWrite, `vpPos reads must precede DOM writes (${JSON.stringify(ops)})`);

  let newCancelled = 0;
  const tNew = mkEl(doc, 'div', { class: 'flex items-start' });
  tNew._animations = [{ effect: { target: tNew, getKeyframes: () => [{ minHeight: '400px' }] }, cancel() { newCancelled += 1; } }];
  list.appendChild(tNew);
  ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true });
  assert.equal(newCancelled, 1, 'newly added turn WAAPI minHeight animation must be cancelled');
  ctrl.destroy();
});

test('P1-D session-masthead: collectGls scopes streaming checks to recent/mutated turns and sync() skips out-of-band paint()', () => {
  const paints = { sub: 0, mem: 0, t1: 0 };
  const doc = makeDoc({ onCreateCanvas(c) { c._ctx2d = { setTransform() {}, clearRect() {} }; } });
  const { cv, vp, turns } = makeConvFixture(doc, 10);
  const env = makeClock(doc, { now: 1000 });
  env.win.__agPrismBorealisModules = {
    swarmGlyphs: {
      PALETTE: { dark: {}, light: {} },
      classifyMemberKind: () => 'subagent',
      resolveSubagentRole: () => 'explore',
      isSubagentLaunchRow: (n) => n.getAttribute('data-testid') === 'subagent-node',
      createStaticSubagentSvg: (d) => d.createElement('svg'),
      drawSubagentGlyph: () => { paints.sub += 1; },
      drawSwarmMember: () => { paints.mem += 1; },
      drawT1Matrix: () => { paints.t1 += 1; },
    },
  };
  vm.runInNewContext(readDlc('borealis-session-masthead.js'), env.win, { filename: 'borealis-session-masthead.js' });
  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(doc);

  ctrl.sync('dark', false);
  assert.equal(paints.sub + paints.mem + paints.t1, 0, 'idle !hasAct() must perform 0 paints');

  let oldQ = 0, cvFreshQ = 0, vpFreshQ = 0;
  for (let i = 0; i < 6; i += 1) turns[i]._onQsa = turns[i]._onQs = () => { oldQ += 1; };
  cv._onQs = (s) => { if (s.includes('subagent-node')) cvFreshQ += 1; };
  cv._onQsa = (s) => { if (s.includes('aria-busy')) cvFreshQ += 1; };
  vp._onQs = (s) => { if (s.includes('subagent-node')) vpFreshQ += 1; };
  vp._onQsa = (s) => { if (s.includes('aria-busy')) vpFreshQ += 1; };

  for (let i = 0; i < 4; i += 1) ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true });
  // Production streaming forwards scopes:[vp] from borealis-client addSc(t); recSc must exclude vp & fall through to last 4 turns
  for (let i = 0; i < 3; i += 1) ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true, scopes: [vp] });
  assert.equal(oldQ, 0, 'glOnly streaming (including scopes:[vp]) must not rescan historical turns 0..5');
  assert.equal(cvFreshQ, 0, 'glOnly streaming must scope FRESH_SUB/aria-busy to recent turns, not full conversation-view');
  assert.equal(vpFreshQ, 0, 'glOnly streaming with scopes:[vp] must not scan full autoscroll-viewport');
  assert.equal(paints.sub + paints.mem + paints.t1, 0, 'idle streaming syncs must perform 0 paints');

  turns[9].appendChild(mkEl(doc, 'div', { 'data-testid': 'subagent-node', 'aria-busy': 'true' }));
  ctrl.sync('dark', false, { glyphsOnly: true, turnLayout: true, scopes: [vp] });
  assert.equal(oldQ, 0, 'discovering subagent in turns[9] with scopes:[vp] must keep historical turns 0..5 at 0 scans');
  assert.equal(ctrl.getDebugState().glyphCount, 1);
  assert.equal(ctrl.getDebugState().rafActive, true);
  assert.equal(paints.sub, 1, 'starting rAF paints initial frame once');

  for (let i = 0; i < 5; i += 1) ctrl.sync('dark', false, { glyphsOnly: true });
  assert.equal(paints.sub, 1, 'sync() must skip out-of-band paint() while rafId !== 0');

  env.stepRaf(20);
  assert.equal(paints.sub, 2, 'VSync rAF tick must continue painting smoothly');
  ctrl.destroy();
});

test('P1-E user-profile: rfV deduplicates 120-row sSt() pass to 1 probe, detects sub-120ms takeover cards, and caches exVS() Fiber', () => {
  const doc = makeDoc();
  makeSidebarFixture(doc, 120, 'row', (i) => ({ status: i === 0 ? 2 : 1, waitingSteps: [] }));
  const view = mkEl(doc, 'div', { 'data-testid': 'conversation-view', 'data-cascade-id': 'row-0' }, [
    mkEl(doc, 'div', { 'data-step-index': '0' }),
  ]);
  doc.body.appendChild(view);

  let bfsVisits = 0;
  let steps = [{ type: 'USER_INPUT' }, { status: 'CORTEX_STEP_STATUS_RUNNING' }];
  const rootFiber = { memoizedProps: {}, return: null, child: null };
  let prev = rootFiber;
  for (let i = 0; i < 35; i += 1) {
    const mid = { return: prev, child: null };
    Object.defineProperty(mid, 'memoizedProps', { get() { bfsVisits += 1; return {}; }, configurable: true });
    prev.child = mid;
    prev = mid;
  }
  const leafFiber = { return: prev, get memoizedProps() { return { steps }; }, child: null };
  prev.child = leafFiber;
  view.__reactFiber$1 = rootFiber;

  const env = makeClock(doc, { now: 5000, __agPrismBorealisKitEngine: { SidebarStatusEngine: FakeStatusEngine } });
  const ctx = vm.createContext(env.win);
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('borealis-icons-status.js'), ctx, { filename: 'borealis-icons-status.js' });
  const mods = env.win.__agPrismBorealisModules;
  const ctrl = mods.createIconsStatusController(doc, {});

  let viewQs = 0, cardQs = 0;
  doc._onQs = (s) => { if (s.includes('conversation-view')) viewQs += 1; };
  view._onQs = (s) => { if (s.includes('interaction-takeover-card')) cardQs += 1; };
  ctrl.sync('dark', false);
  assert.equal(viewQs, 1, `120-row sSt() must query conversation-view ONCE (got ${viewQs})`);
  assert.equal(cardQs, 1, `120-row sSt() must probe takeover card ONCE (got ${cardQs})`);
  assert.ok(bfsVisits >= 35, 'initial exVS(v) must traverse downward Fiber BFS');

  // Sub-120ms instant takeover card detection & clearing across separate calls
  env.advance(15);
  const tk = mkEl(doc, 'div', { 'data-testid': 'interaction-takeover-card' });
  view.appendChild(tk);
  const rSub = mods.resolveCascadeStatus('row-0', doc);
  assert.equal(rSub.waiting, true, 'sub-120ms takeover card must be detected immediately');
  assert.equal(rSub.waitingKind, 'takeover');

  env.advance(10);
  tk.remove();
  assert.equal(mods.resolveCascadeStatus('row-0', doc).waiting, false, 'sub-120ms removal must clear immediately');

  // Past 120ms window: cached Fiber reads live steps with 0 BFS visits
  env.advance(150);
  bfsVisits = 0;
  steps = [{ type: 'USER_INPUT' }, { status: 'CORTEX_STEP_STATUS_WAITING', requestedInteraction: { interaction: { case: 'askQuestion' } } }];
  const rCached = mods.resolveCascadeStatus('row-0', doc);
  assert.equal(rCached.waitingKind, 'question');
  assert.equal(bfsVisits, 0, `cached exVS(v) must skip 35-node downward BFS (got ${bfsVisits})`);

  // Detach cached Fiber -> invalidates cache and rediscovers replacement branch
  env.advance(150);
  leafFiber.return = null;
  prev.child = {
    return: prev,
    memoizedProps: { steps: [{ type: 'USER_INPUT' }, { status: 'CORTEX_STEP_STATUS_WAITING', requestedInteraction: { interaction: { case: 'openBrowserUrl' } } }] },
    child: null,
  };
  assert.equal(mods.resolveCascadeStatus('row-0', doc).waitingKind, 'takeover');
  assert.ok(bfsVisits >= 35, 'detached cached Fiber must re-run BFS to locate replacement');
  ctrl.destroy();
});

test('P1-E icons-status: store ticks execute 0 row querySelectorAll on clean rows, preserve bubK bubbling, invalidate dirty rows, and fast-bail pointerover', () => {
  const doc = makeDoc();
  const { list, rows, summaries, store } = makeSidebarFixture(
    doc, 60, 'c', (i) => ({ status: i === 1 ? 2 : 1, waitingSteps: [] }), { byParent: { 'c-0': ['sub-child'] } },
  );
  summaries['sub-child'] = { status: 1, waitingSteps: [] };
  const prose = mkEl(doc, 'p');
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'conversation-view' }, [prose]));

  const mos = [];
  class FakeMO {
    constructor(cb) { this.cb = cb; mos.push(this); }
    observe(t, o) { this.target = t; this.opts = o; }
    disconnect() { this.disconnected = true; }
    fire(ms) { if (!this.disconnected) this.cb(ms, this); }
  }

  const env = makeClock(doc, { now: 3000, MutationObserver: FakeMO, __agPrismBorealisKitEngine: { SidebarStatusEngine: FakeStatusEngine } });
  const ctx = vm.createContext(env.win);
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('borealis-icons-status.js'), ctx, { filename: 'borealis-icons-status.js' });
  const ctrl = env.win.__agPrismBorealisModules.createIconsStatusController(doc, {});
  const badgeOf = (r) => r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state') || 'idle';

  ctrl.sync('dark', false);
  assert.equal(badgeOf(rows[0]), 'idle');
  assert.equal(badgeOf(rows[1]), 'thinking');
  const listObs = mos.find((o) => o.target === list);
  assert.ok(listObs, 'lObs must observe conversation-list-sidebar');

  const rowQsa = new Array(rows.length).fill(0);
  rows.forEach((r, i) => { r._onQsa = () => { rowQsa[i] += 1; }; });

  // Store-only 48ms tick: child subagent enters approval -> bubK bubbles to c-0; 59 clean rows run 0 QSA
  store.setState({
    trajectorySummaries: {
      summaries: { ...summaries, 'sub-child': { status: 2, waitingSteps: [{ requestedInteraction: { interaction: { case: 'runCommand' } } }] } },
      indexes: { byParent: { 'c-0': ['sub-child'] } },
    },
  });
  env.advance(60);
  assert.equal(rowQsa.slice(1).reduce((a, b) => a + b, 0), 0, 'store-only tick must execute 0 QSA on 59 clean rows');
  assert.equal(badgeOf(rows[0]), 'approval', 'bubK parent-subagent bubbling must remain 100% intact');
  assert.equal(badgeOf(rows[1]), 'thinking');

  // lObs DOM mutation on row-5 invalidates ONLY row-5
  rowQsa.fill(0);
  const dot5 = mkEl(doc, 'span', { 'data-testid': 'attention-dot' });
  rows[5].appendChild(dot5);
  listObs.fire([{ type: 'childList', target: rows[5], addedNodes: [dot5], removedNodes: [] }]);
  env.advance(80);
  assert.equal(badgeOf(rows[5]), 'approval', 'dirty row-5 must re-probe');
  assert.equal(rowQsa.filter((_, i) => i !== 5).reduce((a, b) => a + b, 0), 0, 'other 59 clean rows must stay at 0 QSA');

  // pointerover outside sidebar fast-bails with 0 closest() walks when !col and no external slot/overview
  let proseClosest = 0;
  prose._onClosest = () => { proseClosest += 1; };
  for (let i = 0; i < 40; i += 1) doc.dispatchEvent({ type: 'pointerover', target: prose });
  assert.equal(proseClosest, 0, 'pointerover outside sidebar must fast-bail with 0 closest() walks');

  // Hovering sidebar badge & overview badge still open tooltip
  doc.dispatchEvent({ type: 'pointerover', target: rows[0].querySelector('[data-testid="borealis-status-badge"]') });
  const tip = doc.querySelector('.ag-br-status-tooltip');
  assert.equal(tip?.getAttribute('data-visible'), '1');

  const ovRow = mkEl(doc, 'div', { 'data-testid': 'running-row' }, [mkEl(doc, 'span', { 'data-testid': 'status-loading-spinner' })]);
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'overview-panel' }, [ovRow]));
  ctrl.sync('dark', false);
  doc.dispatchEvent({ type: 'pointerover', target: ovRow.querySelector('[data-testid="borealis-status-badge"]') });
  assert.equal(tip?.getAttribute('data-visible'), '1', 'overview tooltip must still open on hover');
  ctrl.destroy();
});

test('P1-H prism-compat: takeRecords() blocks re-entrancy loop, reads precede writes, and 1000ms st.o cache is streaming-only', async () => {
  const doc = makeDoc();
  const modelBtn = mkEl(doc, 'button', { 'data-testid': 'model-selector-trigger' }, [], 'Gemini 4');
  const sendBtn = mkEl(doc, 'button', { 'data-testid': 'send-button' });
  const ctxPct = mkEl(doc, 'span', { id: 'context-percent' }, [], '42%');
  const cacheLbl = mkEl(doc, 'span', { 'data-i18n': 'cache' }, [], '缓存');
  const cacheRate = mkEl(doc, 'span', { id: 'cache-rate' }, [], '82%');
  const cacheTot = mkEl(doc, 'span', { id: 'cache-total' }, [], '12500');
  const tpsEl = mkEl(doc, 'span', { id: 'tps' }, [], '48.2');
  const ttftEl = mkEl(doc, 'span', { id: 'ttft-val' }, [], '1.2s');
  const bar = mkEl(doc, 'div', { class: 'bar' }, [
    mkEl(doc, 'div', { class: 'chip', 'data-card': 'context' }, [ctxPct]),
    mkEl(doc, 'div', { class: 'chip', 'data-card': 'cache' }, [cacheLbl, cacheRate, cacheTot]),
    mkEl(doc, 'div', { class: 'chip', 'data-card': 'speed' }, [tpsEl]),
    mkEl(doc, 'div', { class: 'chip', 'data-card': 'ttft' }, [ttftEl]),
  ]);
  const sr = mkEl(doc, 'div', {}, [bar]);
  const pulse = mkEl(doc, 'div', { id: 'ag-prism-pulse-bar', 'data-show-tok': '1', 'data-collection': 'processing' });
  pulse.shadowRoot = sr;
  const footer = mkEl(doc, 'div', { class: 'agy-composer-footer' }, [modelBtn, pulse, sendBtn]);
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'agent-input-box' }, [footer]));

  const ops = [];
  let mOW = 0, gcs = 0;
  Object.defineProperty(footer, 'clientWidth', { get() { ops.push('R:cw'); return 520; }, configurable: true });
  Object.defineProperty(modelBtn, 'offsetWidth', { get() { mOW += 1; ops.push('R:ow'); return 110; }, configurable: true });
  Object.defineProperty(sendBtn, 'offsetWidth', { get() { mOW += 1; ops.push('R:ow'); return 44; }, configurable: true });

  const activeMos = [];
  class MicrotaskMO {
    constructor(cb) { this.cb = cb; this.q = []; this.sched = false; this.trCalls = 0; activeMos.push(this); }
    observe(t) {
      const hook = (n) => {
        if (!n._moH) {
          n._moH = true;
          const p0 = n._onMutate;
          n._onMutate = (rec) => { p0?.(rec); ops.push(`W:${rec.type}`); this.push(rec); };
        }
        for (const c of n.children) hook(c);
      };
      hook(t);
    }
    push(rec) {
      if (this.disconnected) return;
      this.q.push(rec);
      if (!this.sched) {
        this.sched = true;
        Promise.resolve().then(() => {
          this.sched = false;
          if (!this.disconnected && this.q.length) this.cb(this.q.splice(0), this);
        });
      }
    }
    takeRecords() { this.trCalls += 1; return this.q.splice(0); }
    disconnect() { this.disconnected = true; this.q.length = 0; }
  }

  const env = makeClock(doc, {
    now: 1000, MutationObserver: MicrotaskMO,
    getComputedStyle: () => { gcs += 1; ops.push('R:gcs'); return { position: 'static', flexGrow: '0' }; },
  });
  vm.runInNewContext(readDlc('borealis-prism-compat.js'), env.win, { filename: 'borealis-prism-compat.js' });
  const ctrl = env.win.__agPrismBorealisModules.createPrismCompatController(doc);

  ops.length = 0;
  ctrl.sync('dark', false);
  const mo = activeMos[0];
  assert.ok(mo, 'pulse MutationObserver must be installed (s.o not clobbered)');

  // Re-run sync with observer attached so all DOM writes are traced alongside layout reads
  ops.length = 0;
  cacheTot.textContent = '24000';
  ttftEl.textContent = '0.9s';
  mo.takeRecords();
  ops.length = 0;
  const tmBefore = env.tmrs.size;
  ctrl.sync('dark', false);
  await Promise.resolve();
  assert.ok(mo.trCalls >= 2, 'sync() must call s.o.takeRecords() in finally before clearing s.b');
  assert.equal(env.tmrs.size, tmBefore, 'self-mutations during sync() must NOT schedule redundant 80ms timer');

  // Verify read-before-write order on a cache-miss sync (model text changed)
  modelBtn.textContent = 'Gemini 4 Pro';
  cacheTot.textContent = '28000';
  mo.takeRecords();
  ops.length = 0;
  ctrl.sync('dark', false);
  const firstW = ops.findIndex((x) => x.startsWith('W:'));
  const lastR = Math.max(ops.lastIndexOf('R:cw'), ops.lastIndexOf('R:ow'), ops.lastIndexOf('R:gcs'));
  assert.ok(lastR >= 0 && (firstW < 0 || lastR < firstW), `layout reads must precede all DOM writes (${JSON.stringify(ops)})`);

  // External mutation -> schedP timer -> drains self-mutations via takeRecords() -> 0 re-entrancy loop
  mo.push({ type: 'characterData', target: tpsEl });
  await Promise.resolve();
  assert.equal(env.tmrs.size, 1, 'external mutation schedules 1 debounced schedP timer');
  cacheTot.textContent = '32000';
  mo.takeRecords();
  const tr0 = mo.trCalls;
  env.advance(80);
  await Promise.resolve();
  assert.equal(mo.trCalls, tr0 + 1, 'schedP must call s.o.takeRecords() before clearing s.b');
  assert.equal(env.tmrs.size, 0, 'self-mutations inside schedP must NOT re-arm another 80ms timer');

  // 1000ms st.oV sibling-width cache during active streaming (proc === true)
  mOW = gcs = 0;
  env.advance(200);
  ctrl.sync('dark', false);
  assert.equal(mOW, 0, 'streaming sync within 1000ms must reuse cached sibling width (0 offsetWidth)');
  assert.equal(gcs, 0, 'streaming sync within 1000ms must reuse cached sibling width (0 getComputedStyle)');

  // Invalidate on model trigger text, childElementCount, and >1000ms TTL
  modelBtn.textContent = 'Claude Opus 4';
  env.advance(100);
  ctrl.sync('dark', false);
  assert.ok(mOW > 0, 'model trigger text change must invalidate cache');

  mOW = 0;
  const extraBtn = mkEl(doc, 'button');
  extraBtn.offsetWidth = 30;
  footer.appendChild(extraBtn);
  env.advance(100);
  ctrl.sync('dark', false);
  assert.ok(mOW > 0, 'ft.childElementCount change must invalidate cache');

  mOW = 0;
  env.advance(1050);
  ctrl.sync('dark', false);
  assert.ok(mOW > 0, 'cache must expire after 1000ms');

  // Non-streaming (proc === false) NEVER reuses streaming-only cache
  pulse.setAttribute('data-collection', 'idle');
  mOW = 0;
  env.advance(50);
  ctrl.sync('dark', false);
  assert.ok(mOW > 0);
  mOW = 0;
  env.advance(50);
  ctrl.sync('dark', false);
  assert.ok(mOW > 0, 'non-streaming syncs must never reuse streaming-only cache');
  ctrl.destroy();
});

test('P3-A borealis-client: streaming Z_CV short-circuits HM_HOST_SEL & aStg.sync while ALWAYS running cEl.sync', () => {
  const doc = makeDoc();
  doc.documentElement.setAttribute('data-ag-br-view', 'workspace');
  const sbPane = mkEl(doc, 'div');
  const cv = mkEl(doc, 'div', { 'data-testid': 'conversation-view' });
  const cancelBtn = mkEl(doc, 'button', { 'data-testid': 'input-cancel-button' });
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'sidebar-split' }, [sbPane]));
  doc.body.appendChild(mkEl(doc, 'div', { 'data-testid': 'title-menu-bar' }));
  doc.body.appendChild(cv);
  doc.body.appendChild(cancelBtn);

  const obs = [];
  class FakeMO {
    constructor(cb) { this.cb = cb; obs.push(this); }
    observe(t, o) { this.target = t; this.opts = o; }
    disconnect() { this.disconnected = true; }
  }
  let aStgSync = 0, cElSync = 0, hmScans = 0;
  doc._onQsa = (s) => { if (s.includes('title-menu-bar') && s.includes('ag-br-status-tooltip')) hmScans += 1; };

  const env = makeClock(doc, { now: 4000, MutationObserver: FakeMO });
  const ctx = vm.createContext(env.win);
  vm.runInContext(readDlc('borealis-bus-router.js'), ctx, { filename: 'borealis-bus-router.js' });
  env.win.__agPrismBorealisModules.ambientStage = {
    create: () => ({ sync() { aStgSync += 1; }, setRunning() {}, getState: () => ({ mounted: true }), destroy() {} }),
  };
  env.win.__agPrismBorealisModules.celebrateFx = {
    create: () => ({ sync() { cElSync += 1; }, getState: () => ({}), destroy() {} }),
  };
  vm.runInContext(readDlc('borealis-client.js'), ctx, { filename: 'borealis-client.js' });

  const api = env.win.__agPrismBorealis;
  api.init({ themeOverride: 'dark', borealisHomePreset: 'deep_night', motionLevel: 'ultra', cssText: '/*base*/' });
  assert.equal(aStgSync, 1);
  assert.equal(cElSync, 1);
  assert.ok(hmScans >= 1);

  const bodyObs = obs.find((o) => o.target === doc.body);
  assert.ok(bodyObs);

  aStgSync = cElSync = hmScans = 0;
  for (let i = 0; i < 5; i += 1) {
    const p = mkEl(doc, 'p');
    cv.appendChild(p);
    bodyObs.cb([{ type: 'childList', target: cv, addedNodes: [p], removedNodes: [] }]);
    env.advance(200);
  }
  assert.equal(hmScans, 0, 'streaming Z_CV ticks must skip redundant HM_HOST_SEL scans');
  assert.equal(aStgSync, 0, 'streaming Z_CV ticks must short-circuit redundant aStg.sync');
  assert.equal(cElSync, 5, 'CRITICAL: cEl.sync MUST remain active on EVERY streaming Z_CV tick');

  // Target FPS change on <html> wakes aStg.sync (client's single MO observes both html & body)
  doc.documentElement.setAttribute('data-ag-br-fps', '120');
  bodyObs.cb([{ type: 'attributes', target: doc.documentElement, attributeName: 'data-ag-br-fps' }]);
  assert.equal(aStgSync, 1, 'targetFps change must wake aStg.sync');

  // Running state flip wakes aStg.sync
  cancelBtn.remove();
  const dn = mkEl(doc, 'div');
  cv.appendChild(dn);
  bodyObs.cb([{ type: 'childList', target: cv, addedNodes: [dn], removedNodes: [] }]);
  env.advance(200);
  assert.equal(aStgSync, 2, 'running state transition must wake aStg.sync');

  // Replacing conversation-view (!cv.isConnected) wakes aStg.sync
  cv.remove();
  const cv2 = mkEl(doc, 'div', { 'data-testid': 'conversation-view' });
  doc.body.appendChild(cv2);
  const m2 = mkEl(doc, 'p');
  cv2.appendChild(m2);
  bodyObs.cb([{ type: 'childList', target: cv2, addedNodes: [m2], removedNodes: [] }]);
  env.advance(200);
  assert.equal(aStgSync, 3, 'replaced conversation-view must wake aStg.sync');

  // Navigating to Home wakes both HM_HOST_SEL scan and aStg.sync
  doc.documentElement.removeAttribute('data-ag-br-view');
  const home = mkEl(doc, 'div', { class: 'agy-home' });
  doc.body.appendChild(home);
  hmScans = 0;
  bodyObs.cb([{ type: 'childList', target: doc.body, addedNodes: [home], removedNodes: [] }]);
  env.advance(200);
  assert.ok(hmScans >= 1, 'transitioning to Home must re-scan HM_HOST_SEL');
  assert.equal(sbPane.getAttribute('data-ag-br-home'), '1');
  assert.ok(aStgSync >= 4);
  api.destroy();
});

test('hygiene & size gates: all 5 owned runtime files + perf-stream-core.test.mjs <= 40,960 B, LF, no BOM, 0 HTML sinks, 0 dynamic code exec', () => {
  const htmlSinkRe = new RegExp(`\\b(?:${['inner', 'outer', 'insertAdjacent'].map((p) => p + 'HTML').join('|')})\\b`);
  const dynExecRe = new RegExp(`\\b(?:${'ev' + 'al'}|${'Func' + 'tion'}|${'im' + 'port'})\\s*\\(`);
  const targets = [
    path.join(DLC_DIR, 'borealis-session-masthead.js'),
    path.join(DLC_DIR, 'borealis-user-profile.js'),
    path.join(DLC_DIR, 'borealis-icons-status.js'),
    path.join(DLC_DIR, 'borealis-prism-compat.js'),
    path.join(DLC_DIR, 'borealis-client.js'),
    __filename,
  ];
  for (const fp of targets) {
    const name = path.basename(fp);
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= 40960, `${name} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${name} has UTF-8 BOM`);
    const txt = buf.toString('utf8');
    assert.equal(txt.includes('\r\n'), false, `${name} has CRLF`);
    if (name.endsWith('.js')) {
      assert.equal(htmlSinkRe.test(txt), false, `${name} has HTML sink`);
      assert.equal(dynExecRe.test(txt), false, `${name} has dynamic code exec`);
      new vm.Script(txt, { filename: name });
    }
  }
});

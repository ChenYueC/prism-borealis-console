import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');

const readDlc = (name) => readDlcGroup(name, DLC_DIR);

function makeStyle() {
  const props = new Map();
  return {
    minHeight: '',
    display: '',
    width: '',
    height: '',
    containIntrinsicBlockSize: '',
    setProperty(k, v) { props.set(String(k), String(v)); },
    removeProperty(k) {
      props.delete(String(k));
      if (k === 'contain-intrinsic-block-size') this.containIntrinsicBlockSize = '';
    },
    getPropertyValue(k) { return props.get(String(k)) || ''; },
  };
}

function makeClassList(el) {
  const set = () => new Set(String(el.className || '').split(/\s+/).filter(Boolean));
  const write = (s) => { el.className = Array.from(s).join(' '); };
  return {
    add(...cs) { const s = set(); for (const c of cs) if (c) s.add(c); write(s); },
    remove(...cs) { const s = set(); for (const c of cs) s.delete(c); write(s); },
    contains(c) { return set().has(c); },
  };
}

function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1) return false;
  let rest = String(sel || '').trim();
  if (!rest) return false;
  const tagM = rest.match(/^[a-z][a-z0-9-]*/i);
  if (tagM) {
    if (String(el.tagName || '').toLowerCase() !== tagM[0].toLowerCase()) return false;
    rest = rest.slice(tagM[0].length);
  }
  const notRe = /:not\(([^)]+)\)/g;
  let nm;
  while ((nm = notRe.exec(rest)) !== null) {
    if (matchSelector(el, nm[1])) return false;
  }
  rest = rest.replace(/:not\([^)]+\)/g, '');
  const attrRe = /\[([^\]=^$*]+)(?:([*^$]?=)["']?([^"'\]]*)["']?)?\]/g;
  let am;
  while ((am = attrRe.exec(rest)) !== null) {
    const k = am[1].trim();
    const op = am[2];
    let val = am[3];
    const flagI = / i$/.test(am[0]);
    const actual = el.getAttribute(k);
    if (!op) { if (actual === null) return false; continue; }
    if (actual === null) return false;
    const a = flagI ? String(actual).toLowerCase() : String(actual);
    const b = flagI ? String(val).toLowerCase() : String(val);
    if (op === '=' && a !== b) return false;
    if (op === '*=' && !a.includes(b)) return false;
    if (op === '^=' && !a.startsWith(b)) return false;
    if (op === '$=' && !a.endsWith(b)) return false;
  }
  rest = rest.replace(/\[[^\]]+\]/g, '');
  if (rest.includes(':focus-within')) return false;
  const clsRe = /\.([A-Za-z0-9_-]+)/g;
  let cm;
  while ((cm = clsRe.exec(rest)) !== null) {
    if (!el.classList.contains(cm[1])) return false;
  }
  return true;
}

function matchChain(el, chain) {
  const parts = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < chain.length; i += 1) {
    const c = chain[i];
    if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && (c === '>' || c === ' ')) {
      if (buf.trim()) parts.push(buf.trim());
      if (c === '>') parts.push('>');
      buf = '';
    } else buf += c;
  }
  if (buf.trim()) parts.push(buf.trim());
  if (!parts.length) return false;
  let cur = el;
  let idx = parts.length - 1;
  if (!matchSimple(cur, parts[idx])) return false;
  idx -= 1;
  while (idx >= 0) {
    if (parts[idx] === '>') {
      idx -= 1;
      cur = cur.parentElement;
      if (!cur || !matchSimple(cur, parts[idx])) return false;
      idx -= 1;
    } else {
      let p = cur.parentElement;
      let ok = false;
      while (p) {
        if (matchSimple(p, parts[idx])) { cur = p; ok = true; break; }
        p = p.parentElement;
      }
      if (!ok) return false;
      idx -= 1;
    }
  }
  return true;
}

function matchSelector(el, selector) {
  const parts = [];
  let buf = '';
  let depth = 0;
  const s = String(selector || '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && c === ',') { parts.push(buf); buf = ''; }
    else buf += c;
  }
  if (buf) parts.push(buf);
  return parts.some((p) => matchChain(el, p.trim()));
}

class MiniEl {
  constructor(tag, attrs = {}, cls = '') {
    this.nodeType = 1;
    this.tagName = String(tag || 'div').toUpperCase();
    this.className = cls;
    this.attrs = new Map(Object.entries(attrs).map(([k, v]) => [k, String(v)]));
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.style = makeStyle();
    this.classList = makeClassList(this);
    this.offsetHeight = 0;
    this.scrollTop = 0;
    this.clientHeight = 0;
    this._scrollHeight = 0;
    this._animations = [];
    this._rect = { height: 0, width: 100, left: 0, top: 0 };
    this._listeners = new Map();
    this._onChildMut = null;
  }
  get scrollHeight() { return this._scrollHeight; }
  set scrollHeight(v) { this._scrollHeight = v; }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur._isRoot) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get childNodes() { return this.children; }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  removeAttribute(k) { this.attrs.delete(k); }
  appendChild(ch) {
    if (!ch) return ch;
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.push(ch);
    this._onChildMut?.(ch);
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
    this._onChildMut?.(ch);
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const p = this.parentNode;
    const idx = p.children.indexOf(this);
    if (idx >= 0) p.children.splice(idx, 1);
    this.parentNode = null;
    this.parentElement = null;
  }
  contains(n) {
    let cur = n;
    while (cur) { if (cur === this) return true; cur = cur.parentNode; }
    return false;
  }
  matches(sel) { return matchSelector(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (matchSelector(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (matchSelector(ch, sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getBoundingClientRect() { return this._rect; }
  getAnimations() { return this._animations.slice(); }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const arr = this._listeners.get(type);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx >= 0) arr.splice(idx, 1);
  }
  dispatch(type, ev = {}) {
    for (const fn of (this._listeners.get(type) || []).slice()) fn(ev);
  }
}

function makeMiniEnv(opts = {}) {
  const html = new MiniEl('html');
  html._isRoot = true;
  const body = new MiniEl('body');
  html.appendChild(body);
  const docListeners = new Map();
  let now = opts.now ?? 1000;
  let nextTid = 1;
  const timers = new Map();
  const ioInstances = [];
  const moInstances = [];

  const doc = {
    documentElement: html,
    body,
    hidden: false,
    activeElement: null,
    createElement: (tag) => new MiniEl(tag),
    createElementNS: (_ns, tag) => new MiniEl(tag),
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    addEventListener(t, fn) {
      if (!docListeners.has(t)) docListeners.set(t, []);
      docListeners.get(t).push(fn);
    },
    removeEventListener(t, fn) {
      const arr = docListeners.get(t);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatch(t, ev) {
      for (const fn of (docListeners.get(t) || []).slice()) fn(ev);
    },
  };

  class FakeIO {
    constructor(cb, cfg) {
      this.cb = cb;
      this.cfg = cfg;
      this.observed = new Set();
      ioInstances.push(this);
    }
    observe(el) { this.observed.add(el); }
    unobserve(el) { this.observed.delete(el); }
    disconnect() { this.observed.clear(); }
    fire(entries) { this.cb(entries); }
  }

  class FakeMO {
    constructor(cb) { this.cb = cb; moInstances.push(this); }
    observe() {}
    disconnect() {}
    fire(muts) { this.cb(muts); }
  }

  const win = {
    document: doc,
    devicePixelRatio: 1,
    performance: { now: () => now },
    IntersectionObserver: FakeIO,
    MutationObserver: FakeMO,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + (Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    getComputedStyle: () => ({}),
    Date: class FakeDate extends Date {
      static now() { return now; }
    },
  };
  win.window = win;
  win.globalThis = win;

  const advance = (ms) => {
    now += ms;
    const due = Array.from(timers.entries()).filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at);
    for (const [id, t] of due) {
      if (!timers.has(id)) continue;
      timers.delete(id);
      t.fn();
    }
  };

  return { win, doc, html, body, ioInstances, moInstances, advance, getNow: () => now, setNow: (v) => { now = v; } };
}

function makeConvFixture(doc, turnCount = 14, opts = {}) {
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' });
  const inn = new MiniEl('div');
  const floor = new MiniEl('div');
  const list = new MiniEl('div', {}, 'gap-y-3');
  const turns = [];
  for (let i = 0; i < turnCount; i += 1) {
    const t = new MiniEl('div', {}, 'flex items-start');
    t._rect = { height: 220 + i * 10, width: 600, left: 0, top: 0 };
    t.offsetHeight = 220 + i * 10;
    list.appendChild(t);
    turns.push(t);
  }
  if (turns.length) {
    const msg = new MiniEl('div', { 'data-testid': 'planner-response-text' });
    turns[turns.length - 1].appendChild(msg);
  }
  floor.appendChild(list);
  inn.appendChild(floor);
  vp.appendChild(inn);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  vp.clientHeight = opts.clientHeight ?? 600;
  let baseH = opts.scrollHeight ?? 2000;
  vp._scrollHeight = baseH;
  vp.scrollTop = opts.scrollTop ?? 0;
  inn._onChildMut = (ch) => {
    if (ch.classList?.contains('v4-session-masthead')) {
      ch.offsetHeight = opts.mhHeight ?? 96;
      vp._scrollHeight += ch.offsetHeight;
    }
  };
  return { cv, vp, inn, floor, list, turns };
}

test('masthead insertion compensates scrollTop for at-bottom, mid-scroll, top, and empty viewports', () => {
  const mhJs = readDlc('borealis-session-masthead.js');

  // 1. At-bottom (within 48px tolerance): pins to exact new bottom
  {
    const env = makeMiniEnv();
    const { vp } = makeConvFixture(env.doc, 6, { scrollHeight: 2000, clientHeight: 600, scrollTop: 1370, mhHeight: 96 });
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.sync('dark', true, { headerOnly: true });
    assert.equal(vp.scrollHeight, 2096);
    assert.equal(vp.scrollTop, 1496, 'at-bottom viewport must lock to exact new bottom after masthead insert');
    ctrl.destroy();
  }

  // 2. Mid-scroll: shifts scrollTop by inserted masthead height
  {
    const env = makeMiniEnv();
    const { vp } = makeConvFixture(env.doc, 6, { scrollHeight: 2000, clientHeight: 600, scrollTop: 420, mhHeight: 104 });
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.sync('dark', true, { headerOnly: true });
    assert.equal(vp.scrollTop, 524, 'mid-scroll viewport must increase scrollTop by masthead height');
    ctrl.destroy();
  }

  // 3. Top (scrollTop === 0): stays at 0 so masthead is visible
  {
    const env = makeMiniEnv();
    const { vp } = makeConvFixture(env.doc, 6, { scrollHeight: 2000, clientHeight: 600, scrollTop: 0, mhHeight: 96 });
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.sync('dark', true, { headerOnly: true });
    assert.equal(vp.scrollTop, 0, 'scrollTop at 0 must stay untouched');
    ctrl.destroy();
  }

  // 4. Empty viewport (maxTop === 0): stays at 0
  {
    const env = makeMiniEnv();
    const { vp } = makeConvFixture(env.doc, 0, { scrollHeight: 400, clientHeight: 600, scrollTop: 0, mhHeight: 96 });
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.sync('dark', true, { headerOnly: true });
    assert.equal(vp.scrollTop, 0, 'empty viewport must stay at 0');
    ctrl.destroy();
  }
});

test('turn content-visibility caches real height, defers during settle window, and skips unmeasured turns', () => {
  const mhJs = readDlc('borealis-session-masthead.js');
  const env = makeMiniEnv({ now: 1000 });
  const { vp, turns } = makeConvFixture(env.doc, 14, { scrollHeight: 3600, clientHeight: 600, scrollTop: 3000 });
  const exemptCard = new MiniEl('div', { 'data-testid': 'interaction-takeover-card' });
  turns[1].appendChild(exemptCard);
  turns[2]._rect = { height: 0, width: 600, left: 0, top: 0 };
  turns[2].offsetHeight = 0;

  vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
  ctrl.sync('dark', true);

  assert.equal(env.ioInstances.length, 1);
  const io = env.ioInstances[0];
  assert.equal(ctrl.getDebugState().cvReady, false, 'cv must defer during initial settle window');

  // Fire IO during settle window: caches real height but must NOT add ag-br-turn-cv yet
  io.fire([
    { target: turns[0], isIntersecting: false, boundingClientRect: { height: 312 } },
    { target: turns[1], isIntersecting: false, boundingClientRect: { height: 280 } },
    { target: turns[2], isIntersecting: false, boundingClientRect: { height: 0 } },
    { target: turns[12], isIntersecting: false, boundingClientRect: { height: 240 } },
  ]);
  assert.equal(turns[0].style.getPropertyValue('--ag-br-turn-h'), '312px');
  assert.equal(turns[0].style.containIntrinsicBlockSize, 'auto 312px');
  assert.equal(turns[0].classList.contains('ag-br-turn-cv'), false, 'must not apply cv before settle window expires');

  // Advance past settle window (470ms)
  env.advance(500);
  assert.equal(ctrl.getDebugState().cvReady, true);

  // Re-fire IO after settle window; also simulate subtle bottom shift from cv layout
  vp._scrollHeight = 3604;
  io.fire([
    { target: turns[0], isIntersecting: false, boundingClientRect: { height: 312 } },
    { target: turns[1], isIntersecting: false, boundingClientRect: { height: 280 } },
    { target: turns[2], isIntersecting: false, boundingClientRect: { height: 0 } },
    { target: turns[12], isIntersecting: false, boundingClientRect: { height: 240 } },
  ]);
  assert.equal(turns[0].classList.contains('ag-br-turn-cv'), true, 'settled turn with real height gets cv');
  assert.equal(turns[1].classList.contains('ag-br-turn-cv'), false, 'turn holding takeover card stays exempt');
  assert.equal(turns[2].classList.contains('ag-br-turn-cv'), false, 'unmeasured turn must not get cv');
  assert.equal(turns[12].classList.contains('ag-br-turn-cv'), false, 'tail keep-4 turn stays exempt');
  assert.equal(vp.scrollTop, 3004, 'at-bottom viewport stays pinned when cv alters height');

  // WeakMap restores cached height across cvClearAll -> re-track cycle
  const savedTurns = turns.slice();
  for (let i = 10; i < savedTurns.length; i += 1) savedTurns[i].remove();
  ctrl.sync('dark', true);
  assert.equal(turns[0].classList.contains('ag-br-turn-cv'), false);
  assert.equal(turns[0].style.getPropertyValue('--ag-br-turn-h'), '');
  for (let i = 10; i < savedTurns.length; i += 1) turns[0].parentElement.appendChild(savedTurns[i]);
  ctrl.sync('dark', true);
  assert.equal(turns[0].style.getPropertyValue('--ag-br-turn-h'), '312px', 'WeakMap must restore cached real height after re-track');
  assert.equal(turns[0].style.containIntrinsicBlockSize, 'auto 312px');

  ctrl.destroy();
  assert.equal(turns[0].classList.contains('ag-br-turn-cv'), false);
  assert.equal(turns[0].style.getPropertyValue('--ag-br-turn-h'), '');
  assert.equal(turns[0].style.containIntrinsicBlockSize, '');
});

test('syncTurnLayout flattens 75cqh floor while preserving bottom-anchor and respecting manual scroll up', () => {
  const mhJs = readDlc('borealis-session-masthead.js');

  // 1. At-bottom: clears minHeight, cancels minHeight animation, and pins to new bottom
  {
    const env = makeMiniEnv({ now: 2000 });
    const { vp, floor } = makeConvFixture(env.doc, 4, { scrollHeight: 2400, clientHeight: 600, scrollTop: 1796 });
    floor.style.minHeight = '75cqh';
    let cancelled = 0;
    floor._animations = [{
      effect: { getKeyframes: () => [{ minHeight: '75cqh' }, { minHeight: '0px' }] },
      cancel() { cancelled += 1; vp._scrollHeight = 1920; vp.scrollTop = 1318; },
    }];
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.syncTurns();
    assert.equal(floor.style.minHeight, '');
    assert.equal(cancelled, 1);
    assert.equal(vp.scrollTop, 1320, 'flattening 75cqh must restore exact 0px bottom-anchor when previously at bottom');
    ctrl.destroy();
  }

  // 2. Scrolled far up: never yanks scrollTop down
  {
    const env = makeMiniEnv({ now: 2000 });
    const { vp, floor } = makeConvFixture(env.doc, 4, { scrollHeight: 2400, clientHeight: 600, scrollTop: 500 });
    floor.style.minHeight = '75cqh';
    floor._animations = [{
      effect: { getKeyframes: () => [{ minHeight: '75cqh' }, { minHeight: '0px' }] },
      cancel() { vp._scrollHeight = 1920; },
    }];
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    ctrl.syncTurns();
    assert.equal(floor.style.minHeight, '');
    assert.equal(vp.scrollTop, 500, 'user reading mid-conversation must never be pulled to bottom');
    ctrl.destroy();
  }

  // 3. Active upward wheel gesture inside 160ms: does not yank scroll back to bottom
  {
    const env = makeMiniEnv({ now: 2000 });
    const { vp, floor } = makeConvFixture(env.doc, 4, { scrollHeight: 2400, clientHeight: 600, scrollTop: 1780 });
    floor.style.minHeight = '75cqh';
    floor._animations = [{
      effect: { getKeyframes: () => [{ minHeight: '75cqh' }, { minHeight: '0px' }] },
      cancel() { vp._scrollHeight = 1920; vp.scrollTop = 1300; },
    }];
    vm.runInNewContext(mhJs, env.win, { filename: 'borealis-session-masthead.js' });
    const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
    env.doc.dispatch('wheel', { deltaY: -80 });
    ctrl.syncTurns();
    assert.equal(vp.scrollTop, 1300, 'active upward wheel scroll must not be overridden');
    ctrl.destroy();
  }
});

test('workspace-fx tags takeover overflow hosts, guards approval collapse, and cleans up on destroy', () => {
  const fxJs = readDlc('borealis-workspace-fx.js');
  const env = makeMiniEnv({ now: 500 });
  const compHost = new MiniEl('div', { 'data-ag-cs-comp-overflow': '1' });
  const tkCard = new MiniEl('div', { 'data-testid': 'interaction-takeover-card' });
  const tkBody = new MiniEl('div');
  const tkActions = new MiniEl('div');
  const tkAccept = new MiniEl('button', { 'aria-label': 'Accept command' });
  const tkReject = new MiniEl('button', { 'aria-label': 'Reject command' });
  tkActions.appendChild(tkAccept);
  tkActions.appendChild(tkReject);
  tkCard.appendChild(tkBody);
  tkCard.appendChild(tkActions);
  compHost.appendChild(tkCard);
  env.body.appendChild(compHost);

  // Also simulate a stale collapsed class on a live takeover card
  tkCard.classList.add('ag-br-approval-collapsed');

  vm.runInNewContext(fxJs, env.win, { filename: 'borealis-workspace-fx.js' });
  const ctrl = env.win.__agPrismBorealisModules.createWorkspaceFxController();
  ctrl.sync();

  assert.equal(compHost.getAttribute('data-ag-br-takeover-host'), '1', 'overflow host must be exempted while takeover card is mounted');
  assert.equal(tkActions.getAttribute('data-ag-br-takeover-footer'), '1', 'div action footer must be marked sticky');
  assert.equal(tkCard.classList.contains('ag-br-approval-collapsed'), false, 'sync must restore a live takeover card carrying enabled buttons');

  // Clicking Accept on interaction-takeover-card must NOT collapse it after 220ms
  env.doc.dispatch('click', { target: tkAccept });
  env.advance(300);
  assert.equal(tkCard.classList.contains('ag-br-approval-collapsed'), false, 'interaction-takeover-card must never be auto-collapsed');

  // Single-shot card: collapses ONLY when no sibling live approval button remains
  const permCard = new MiniEl('div', { 'data-testid': 'inline-permission-card' });
  const pAccept = new MiniEl('button', { 'aria-label': 'Allow once' });
  const pReject = new MiniEl('button', { 'aria-label': 'Deny' });
  permCard.appendChild(pAccept);
  permCard.appendChild(pReject);
  env.body.appendChild(permCard);
  env.doc.dispatch('click', { target: pAccept });
  env.advance(300);
  assert.equal(permCard.classList.contains('ag-br-approval-collapsed'), false, 'must not collapse while sibling Deny button is still enabled');
  pReject.disabled = true;
  env.doc.dispatch('click', { target: pAccept });
  env.advance(300);
  assert.equal(permCard.classList.contains('ag-br-approval-collapsed'), true, 'single-shot card collapses cleanly when no other live approval button remains');

  // Unmounting takeover card clears host/footer attrs cleanly
  tkCard.remove();
  ctrl.sync();
  assert.equal(compHost.getAttribute('data-ag-br-takeover-host'), null);
  assert.equal(tkActions.getAttribute('data-ag-br-takeover-footer'), null);

  // Re-mount and verify destroy() cleans up
  compHost.appendChild(tkCard);
  ctrl.sync();
  assert.equal(compHost.getAttribute('data-ag-br-takeover-host'), '1');
  ctrl.destroy();
  assert.equal(compHost.getAttribute('data-ag-br-takeover-host'), null);
  assert.equal(tkActions.getAttribute('data-ag-br-takeover-footer'), null);
});

test('CSS and JS hard gates hold and takeover exemption beats 58vh clip without :has()', () => {
  const wsCss = readDlc('borealis-styles-workspace.css');
  const compCss = readDlc('borealis-styles-composer.css');

  for (const name of [
    'borealis-masthead-fields.js',
    'borealis-session-masthead.js',
    'borealis-workspace-transitions.js',
    'borealis-workspace-fx.js',
    'borealis-styles-workspace.css',
    'borealis-styles-workspace-continued.css',
    'borealis-styles-composer.css',
    'borealis-styles-composer-continued.css',
  ]) {
    const fp = path.join(DLC_DIR, name);
    if (!fs.existsSync(fp)) continue;
    const buf = fs.readFileSync(fp);
    const content = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${name} must be <= 40960 B, got ${buf.length}`);
    assert.equal(/\bTH-\d+\b/i.test(content), false, `${name} must contain zero internal codenames`);
    if (name.endsWith('.js')) {
      new vm.Script(content, { filename: name });
      assert.equal(/\.innerHTML\b/.test(content), false, `${name} must not use innerHTML`);
    } else {
      assert.equal([...buf].some((b) => b > 127), false, `${name} must be pure ASCII`);
      assert.equal(/:has\s*\(/i.test(content), false, `${name} must contain zero :has(`);
      const univ = (content.match(/(^|[{},;\s])\*(?=[\s{,:.\[#])/g) || []).length;
      assert.ok(univ <= 4, `${name} universal rules must be <= 4, got ${univ}`);
    }
  }

  assert.ok(wsCss.includes('.ag-br-turn-cv{content-visibility:auto;contain-intrinsic-block-size:auto var(--ag-br-turn-h,none)}'));
  assert.equal(wsCss.includes('var(--ag-br-turn-h,180px)'), false, 'hardcoded 180px cv fallback must be removed');
  assert.ok(wsCss.split('\n')[144].includes('[data-bh-vp]'), 'workspace.css line 145 contract must stay aligned');

  // C5 specificity beats prism-addons.css:56 (2,2,1) with (3,3,1)
  assert.ok(compCss.includes('html[data-ag-theme-id="borealis"]:not(#_):not(#_):not(#_)'));
  assert.ok(compCss.includes('[data-ag-cs-comp-overflow="1"][data-ag-br-takeover-host="1"],&[data-ag-cs-takeover-open="1"] [data-ag-cs-comp-overflow="1"]{max-height:none!important;overflow-y:visible!important;overscroll-behavior-y:auto}'));
  assert.ok(compCss.includes('position:sticky!important;bottom:0!important;z-index:2!important;flex:none!important;background:var(--3,var(--b-sf))!important'));
  assert.ok(compCss.includes('@media (max-width:1080px),(max-height:760px)'));
  assert.ok(compCss.includes('flex-wrap:wrap!important'));
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (rel) => readDlcGroup(rel, DLC_DIR);

class MiniStyle {
  constructor() {
    this._m = new Map();
    this.display = '';
    this.pointerEvents = '';
    this.marginRight = '';
    this.verticalAlign = '';
  }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) { const v = [...s].join(' '); this._el.className = v; this._el.attributes.set('class', v); }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
}

function splitTop(str, sep) {
  const out = []; let cur = ''; let depth = 0;
  for (const ch of String(str || '')) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    if (ch === sep && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchAtom(el, raw) {
  if (!el || el.nodeType !== 1 || !raw) return false;
  let rest = raw.trim();
  const nots = [...rest.matchAll(/:not\(([^)]+)\)/g)];
  for (const m of nots) {
    if (matchList(el, m[1])) return false;
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)) {
    const val = el.getAttribute(m[1]);
    if (!m[2]) { if (val === null) return false; }
    else if (m[2] === '=') { if (val !== m[3]) return false; }
    else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) return false; }
    else if (m[2] === '*=') { if (!val || !val.includes(m[3])) return false; }
    else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) return false; }
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
  const idm = rest.match(/#([A-Za-z0-9_-]+)/);
  if (idm) { if (el.id !== idm[1]) return false; rest = rest.replace(idm[0], ''); }
  const tag = rest.trim().toUpperCase();
  if (tag && tag !== '*' && el.tagName !== tag) return false;
  return true;
}

function matchComplex(el, sel) {
  const segs = splitTop(sel, ' ');
  if (!segs.length || !matchAtom(el, segs[segs.length - 1])) return false;
  let cur = el.parentElement;
  for (let i = segs.length - 2; i >= 0; i -= 1) {
    let found = false;
    while (cur && cur.nodeType === 1) {
      if (matchAtom(cur, segs[i])) { found = true; cur = cur.parentElement; break; }
      cur = cur.parentElement;
    }
    if (!found) return false;
  }
  return true;
}

function matchList(el, selectorList) {
  for (const part of splitTop(selectorList, ',')) {
    if (matchComplex(el, part)) return true;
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
    if (this.className) this.attributes.set('class', this.className);
    for (const [k, v] of Object.entries(attrs)) if (k !== 'class') this.attributes.set(k, String(v));
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new MiniStyle();
    this.textContent = '';
    this.hidden = false;
    this.clientWidth = 0;
  }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
  get nextElementSibling() { return this.nextSibling; }
  get previousElementSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i > 0 ? (this.parentNode.children[i - 1] || null) : null;
  }
  get isConnected() {
    let cur = this;
    while (cur) { if (cur._isDocRoot) return true; cur = cur.parentNode; }
    return false;
  }
  getAttribute(k) {
    if (k === 'id' && this.id) return this.id;
    if (k === 'class') return this.className || null;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  hasAttribute(k) {
    if (k === 'id') return Boolean(this.id);
    if (k === 'class') return Boolean(this.className);
    return this.attributes.has(k);
  }
  setAttribute(k, v) {
    const s = String(v);
    if (k === 'id') this.id = s;
    if (k === 'class') this.className = s;
    this.attributes.set(k, s);
  }
  removeAttribute(k) {
    if (k === 'id') this.id = '';
    if (k === 'class') this.className = '';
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
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const i = this.children.indexOf(ref);
    if (i < 0) return this.appendChild(ch);
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(i, 0, ch);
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
    while (cur) { if (cur === this) return true; cur = cur.parentNode; }
    return false;
  }
  matches(sel) { return matchList(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) { if (matchList(cur, sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) { if (matchList(ch, sel)) out.push(ch); walk(ch); }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth || 16, height: 16, right: this.clientWidth || 16, bottom: 16 }; }
}

function makeDoc() {
  const html = new MiniEl('html');
  html._isDocRoot = true;
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);
  return {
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
  };
}

function makeRuntime(doc, clock) {
  let tid = 1;
  const timers = new Map();
  let rafSeq = 1;
  const rafs = new Map();
  const win = {
    document: doc,
    performance: { now: () => clock.now },
    getComputedStyle: (el) => ({ display: el?.style?.display || 'flex' }),
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, at: clock.now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: undefined,
  };
  win.window = win;
  win.globalThis = win;
  const flushTimers = (upToMs) => {
    while (true) {
      const due = [...timers.entries()].filter(([, e]) => e.at <= upToMs).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      clock.now = due[1].at;
      due[1].fn();
    }
  };
  return { win, ctx: vm.createContext(win), timers, flushTimers };
}

function maxWaveAmp(d) {
  const ys = [...String(d || '').matchAll(/,(-?\d+(?:\.\d+)?)/g)].map((m) => Math.abs(Number(m[1]) - 3.5));
  return ys.length ? Math.max(...ys) : 0;
}

test('finale: zen decaying wavy enter 460ms, exit 480ms flatten+fade to 0fps, mid-exit re-ignite, win-blur instant reset', () => {
  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sgSrc = readDlc('borealis-swarm-glyphs.js');
  assert.ok(sgSrc.includes('u*(w/54)*(1-0.16*u)-tSec*0.36'), 'zenWavyPath must lock B-tier pace (lambda=54px, 0.36Hz)');

  const sm = win.__agPrismBorealisModules.stepMorph;
  const rail = new MiniEl('div', {}, 'v4-wavy-rail');
  rail.clientWidth = 260;
  const svg = new MiniEl('svg');
  const act = new MiniEl('path');
  const trk = new MiniEl('path');
  svg.appendChild(trk);
  svg.appendChild(act);
  rail.appendChild(svg);
  doc.body.appendChild(rail);

  assert.equal(sm.registerWavy('zw', rail, svg, act, trk, doc), true);
  assert.equal(rail.getAttribute('data-active'), 'true');
  const ampAt0 = maxWaveAmp(act.getAttribute('d'));
  assert.ok(ampAt0 < 0.05, `initial frame must start nearly flat line, got ${ampAt0}`);

  // Rise through 460ms enter window
  for (const dt of [80, 80, 80, 80, 80, 80]) { clock.now += dt; sm.stepFrame(clock.now); }
  const fullD = act.getAttribute('d');
  const ys = [...fullD.matchAll(/,(-?\d+(?:\.\d+)?)/g)].map((m) => Math.abs(Number(m[1]) - 3.5));
  const nearPeak = Math.max(...ys.slice(0, Math.floor(ys.length / 2)));
  const farPeak = Math.max(...ys.slice(Math.floor(ys.length * 0.7)));
  assert.ok(nearPeak > 0.8 && nearPeak > farPeak * 1.4, `zen wave must decay left->right: near=${nearPeak} far=${farPeak}`);

  // Trigger exitWavy -> sets exiting phase, flattens over 320ms, finishes at 480ms
  let exited = 0;
  assert.equal(sm.exitWavy('zw', () => { exited += 1; }), true);
  assert.equal(rail.getAttribute('data-wavy-phase'), 'exiting');
  assert.equal(rail.getAttribute('data-active'), 'false');

  // Mid-exit re-ignite cancels exit smoothly
  clock.now += 80; sm.stepFrame(clock.now);
  assert.equal(sm.registerWavy('zw', rail, svg, act, trk, doc), true);
  assert.equal(rail.getAttribute('data-wavy-phase'), null);
  assert.equal(rail.getAttribute('data-active'), 'true');
  assert.equal(exited, 0);

  // Full exit -> settles flat and drops to 0fps
  assert.equal(sm.exitWavy('zw', () => { exited += 1; }), true);
  for (let i = 0; i < 8; i += 1) { clock.now += 75; sm.stepFrame(clock.now); }
  assert.equal(exited, 1, 'exitWavy must invoke onDone after 480ms');
  assert.equal(sm.getDebugState(doc).wavyCount, 0);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  // Re-register then win-blur flushes instantly to 0fps
  sm.registerWavy('zw', rail, svg, act, trk, doc);
  sm.exitWavy('zw');
  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  sm.stepFrame(clock.now + 50);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  sm.destroy();
});

test('finale: dual-track worked-for-collapsible stays alive with finished inner trigger, hands off wavy rail, and triggers 0.65s anneal across 4 channels', () => {
  const wsCss = readDlc('borealis-styles-workspace.css');
  const moCss = readDlc('borealis-styles-motion.css');
  assert.ok(wsCss.includes('transition:color .65s'), 'workspace.css must cool think-prefix-wrap over .65s');
  assert.ok(wsCss.includes('ag-br-anneal-settle'), 'workspace.css must define ag-br-anneal-settle');
  assert.ok(wsCss.includes('[data-wavy-phase="exiting"]'), 'workspace.css must style exiting wavy rail');
  assert.ok(moCss.includes('.65s'), 'motion.css must apply .65s sculpt cooldown');
  assert.ok(moCss.includes('ag-br-swarm-glyph-wrap'), 'motion.css must cover Swarm anneal wrapper');

  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx, flushTimers } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  vm.runInContext(readDlc('borealis-conversation-fx.js'), ctx, { filename: 'borealis-conversation-fx.js' });

  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const histDone = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  histDone.textContent = 'Thought for 4s';
  cv.appendChild(histDone);

  const worked = new MiniEl('button', { 'data-testid': 'worked-for-collapsible' });
  worked.textContent = 'Working 12s';
  const body = new MiniEl('div');
  const innerThink = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  innerThink.textContent = 'Thought for 2s';
  const toolRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  toolRow.__reactProps$t = { step: { status: 2, case: 'generic', metadata: { toolCall: { name: 'post_message' } } } };
  body.appendChild(innerThink);
  body.appendChild(toolRow);
  cv.appendChild(worked);
  cv.appendChild(body);

  const todoItem = new MiniEl('div', { 'data-testid': 'step-plan-item', 'data-status': 'in_progress' });
  cv.appendChild(todoItem);

  const stopBtn = new MiniEl('button', { 'data-testid': 'stop-button' });
  cv.appendChild(stopBtn);
  doc.body.appendChild(cv);

  const fx = win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);

  // Historical done trigger must NOT trigger anneal on first mount
  const histWrap = histDone.querySelector('.ag-br-think-prefix-wrap');
  assert.equal(histWrap.getAttribute('data-phase'), 'done');
  assert.equal(histWrap.getAttribute('data-ag-br-anneal'), null, 'historical done mount must not anneal');

  // Outer worked-for-collapsible stays LIVE even though inner thinking trigger already finished
  const workedWrap = worked.querySelector('.ag-br-think-prefix-wrap');
  assert.equal(workedWrap.getAttribute('data-phase'), 'thinking', 'outer worked-for must stay alive while tool runs');
  assert.ok(worked.querySelector('.v4-wavy-rail'), 'outer worked-for displays wavy rail when inner thinking is idle');

  // Activate inner thinking -> outer stays alive (same wrap node!), wavy hands off to inner (no double wavy)
  const innerSpin = new MiniEl('span', { 'data-testid': 'status-loading-spinner' });
  innerThink.appendChild(innerSpin);
  fx.sync('dark', false);
  assert.equal(worked.querySelector('.ag-br-think-prefix-wrap'), workedWrap, 'outer wrap reused');
  assert.equal(workedWrap.getAttribute('data-phase'), 'thinking');
  assert.ok(innerThink.querySelector('.v4-wavy-rail'), 'active inner trigger mounts wavy rail');

  // Finish tool + inner thinking + remove stopBtn + add final prose -> all 3 channels anneal in place
  innerSpin.remove();
  toolRow.__reactProps$t.step.status = 3;
  todoItem.setAttribute('data-status', 'done');
  stopBtn.remove();
  const prose = new MiniEl('div', { 'data-testid': 'planner-response-text' });
  cv.appendChild(prose);
  fx.sync('dark', false);

  assert.equal(worked.querySelector('.ag-br-think-prefix-wrap'), workedWrap, 'thinking->done must reuse same wrap node');
  assert.equal(workedWrap.getAttribute('data-phase'), 'done');
  assert.equal(workedWrap.getAttribute('data-ag-br-anneal'), '1', 'outer wrap must pulse anneal');
  assert.equal(toolRow.querySelector('.ag-br-tool-icon').getAttribute('data-ag-br-anneal'), '1', 'tool sculpt must pulse anneal');
  assert.equal(todoItem.querySelector('.ag-br-todo-glyph').getAttribute('data-ag-br-anneal'), '1', 'todo glyph must pulse anneal');

  flushTimers(clock.now + 750);
  assert.equal(workedWrap.getAttribute('data-ag-br-anneal'), null, 'anneal clears after 700ms');
  assert.equal(toolRow.querySelector('.ag-br-tool-icon').getAttribute('data-ag-br-anneal'), null);
  assert.equal(todoItem.querySelector('.ag-br-todo-glyph').getAttribute('data-ag-br-anneal'), null);

  // Verify session-masthead.js Swarm anneal contract
  const smJs = readDlc('borealis-session-masthead.js');
  assert.ok(smJs.includes('ag-br-swarm-glyph-wrap') && smJs.includes('data-ag-br-anneal'), 'session-masthead must wire Swarm anneal wrapper');
  fx.destroy();
});

test('finale: icon-kit replaces 3 missed Material doc/skill icons while strictly skipping blacklisted nodes and restoring on destroy', () => {
  const doc = makeDoc();
  const mkDocSvg = () => {
    const s = new MiniEl('svg', { viewBox: '0 -960 960 960' });
    s.appendChild(new MiniEl('path', { d: 'M330-250H630v-60H330v60Zm0-160H630' }));
    return s;
  };
  const mkChev = () => {
    const s = new MiniEl('svg', { viewBox: '0 -960 960 960' });
    s.appendChild(new MiniEl('path', { d: 'M517.85-480L354.92-642.92' }));
    return s;
  };

  const ov = new MiniEl('div', { 'data-testid': 'overview-panel' });
  const artRow = new MiniEl('div', { 'data-testid': 'artifact-row' });
  const artDoc = mkDocSvg(); const artChev = mkChev();
  artRow.appendChild(artDoc); artRow.appendChild(artChev);
  const skRow = new MiniEl('div', { 'data-testid': 'accumulated-item-skill_used' });
  const skDoc = mkDocSvg();
  skRow.appendChild(skDoc);
  ov.appendChild(artRow); ov.appendChild(skRow);
  doc.body.appendChild(ov);

  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const inlineBtn = new MiniEl('button');
  const inlineDoc = mkDocSvg();
  inlineBtn.appendChild(inlineDoc);
  inlineBtn.textContent = 'motion_gif_preview.md';

  const blockedCap = new MiniEl('button', { 'data-ag-br-tool-capsule': '1' });
  const blockedDoc1 = mkDocSvg();
  blockedCap.appendChild(blockedDoc1);
  const blockedThink = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  const blockedDoc2 = mkDocSvg();
  blockedThink.appendChild(blockedDoc2);

  cv.appendChild(inlineBtn);
  cv.appendChild(blockedCap);
  cv.appendChild(blockedThink);
  doc.body.appendChild(cv);

  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-icon-kit.js'), ctx, { filename: 'borealis-icon-kit.js' });
  const ik = win.__agPrismBorealisModules.createIconKitController(doc);
  ik.sync('dark');

  const isHid = (el) => el.style.getPropertyValue('display') === 'none' || el.style.display === 'none' || el.getAttribute('data-ag-br-orig-icon-hidden') === '1';
  assert.equal(artRow.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(artDoc), true, 'artifact leading doc svg must be hidden');
  assert.equal(isHid(artChev), false, 'artifact right chevron must stay visible');
  assert.ok(artRow.querySelector('[data-micro-dual="file-text"]'), 'artifact-row must mount file-text glyph');
  assert.equal(skRow.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(skDoc), true, 'skill_used leading doc svg must be hidden');
  assert.ok(skRow.querySelector('[data-micro-dual="sparkle"]'), 'skill_used row must mount sparkle glyph');
  assert.equal(inlineBtn.getAttribute('data-ag-br-icon-lead'), '1');
  assert.equal(isHid(inlineDoc), true, 'inline doc svg must be hidden');
  assert.ok(inlineBtn.querySelector('[data-micro-dual="file-text"]'), 'inline doc button must mount file-text glyph');

  assert.equal(blockedCap.getAttribute('data-ag-br-icon-lead'), null, 'tool capsule must be skipped');
  assert.equal(blockedCap.querySelector('[data-micro-dual]'), null);
  assert.equal(blockedThink.getAttribute('data-ag-br-icon-lead'), null, 'thinking trigger must be skipped');
  assert.equal(blockedThink.querySelector('[data-micro-dual]'), null);

  ik.destroy();
  assert.equal(artRow.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(skRow.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(inlineBtn.getAttribute('data-ag-br-icon-lead'), null);
  assert.equal(doc.querySelectorAll('[data-micro-dual]').length, 0);
});

test('finale: consecutive identical actions use Swiss minimalist whitespace with anneal->fade, barriers, tailOnly chain, and full cleanup', () => {
  const lvCss = readDlc('borealis-styles-living.css');
  assert.equal(/[^\x00-\x7f]/.test(lvCss), false, 'living.css must stay pure ASCII');
  assert.equal(/:has\s*\(/i.test(lvCss), false, 'living.css must contain zero :has(');
  for (const tok of [
    '[data-ag-br-same-run-tight="1"]{margin-top:-2.5px!important}',
    '[data-ag-br-same-run="cont"] .ag-br-tool-icon[data-step-phase="done"]:not([data-ag-br-anneal="1"]) .ag-br-sculpt-svg{opacity:0;transform:scale(.86)',
    '[data-ag-br-run-fade="1"]',
    'transition-duration:320ms,320ms',
    'transition:opacity 180ms',
    'transition-duration:0ms!important',
  ]) {
    assert.ok(lvCss.includes(tok), `living.css must define ${tok}`);
  }

  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx, flushTimers } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  vm.runInContext(readDlc('borealis-conversation-fx.js'), ctx, { filename: 'borealis-conversation-fx.js' });

  const mkStep = (idx, status, toolName, sc = 'generic') => {
    const wrap = new MiniEl('div', { 'data-step-index': String(idx) });
    const row = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    row.__reactProps$t = { step: { status, case: sc, metadata: { toolCall: { name: toolName } } } };
    wrap.appendChild(row);
    return { wrap, row };
  };

  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  // Run 1: 3 consecutive reads (done, done, active)
  const r1 = mkStep(1, 3, 'read_file', 'viewFile');
  const r2 = mkStep(2, 3, 'read_file', 'viewFile');
  const r3 = mkStep(3, 2, 'read_file', 'viewFile');
  cv.appendChild(r1.wrap);
  cv.appendChild(r2.wrap);
  cv.appendChild(r3.wrap);

  // Exception rows: waiting + error must not hide nor swallow following normal read
  const w1 = mkStep(4, 9, 'read_file', 'viewFile');
  const e1 = mkStep(5, 7, 'read_file', 'viewFile');
  const rAfterErr = mkStep(6, 3, 'read_file', 'viewFile');
  cv.appendChild(w1.wrap);
  cv.appendChild(e1.wrap);
  cv.appendChild(rAfterErr.wrap);

  // Barriers: thinking trigger, prose, tool-group header, subagent row, cross-turn boundary
  const sepBeforeBar = new MiniEl('div', { 'data-testid': 'planner-response-text' });
  sepBeforeBar.textContent = 'Section';
  const thinkBar = new MiniEl('button', { 'data-testid': 'thinking-collapsible-trigger' });
  thinkBar.textContent = 'Thought';
  const bRead1 = mkStep(7, 3, 'read_file', 'viewFile');
  const proseBar = new MiniEl('div', { 'data-testid': 'planner-response-text' });
  proseBar.textContent = 'Summary';
  const bRead2 = mkStep(8, 3, 'read_file', 'viewFile');
  const grpHdr = new MiniEl('div', { 'data-testid': 'tool-group-collapsible' });
  grpHdr.__reactProps$t = { steps: [{ status: 3, case: 'viewFile' }] };
  const bRead3 = mkStep(9, 3, 'read_file', 'viewFile');
  const subBar = new MiniEl('div', { 'data-testid': 'subagent-node' });
  subBar.textContent = 'helper';
  const bRead4 = mkStep(10, 3, 'read_file', 'viewFile');
  const turnA = new MiniEl('div', { 'data-testid': 'turn-container' });
  const tReadA = mkStep(11, 3, 'read_file', 'viewFile');
  turnA.appendChild(tReadA.wrap);
  const turnB = new MiniEl('div', { 'data-testid': 'turn-container' });
  const tReadB = mkStep(12, 3, 'read_file', 'viewFile');
  turnB.appendChild(tReadB.wrap);

  for (const el of [sepBeforeBar, bRead1.wrap, thinkBar, bRead2.wrap, proseBar, bRead3.wrap, grpHdr, bRead4.wrap, subBar, turnA, turnB]) {
    cv.appendChild(el);
  }
  doc.body.appendChild(cv);

  const fx = win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);

  // 1) Basic head / cont / cont-live and waiting/error isolation
  assert.equal(r1.row.getAttribute('data-ag-br-same-run'), 'head');
  assert.equal(r1.wrap.getAttribute('data-ag-br-same-run-tight'), null);
  assert.equal(r2.row.getAttribute('data-ag-br-same-run'), 'cont');
  assert.equal(r2.wrap.getAttribute('data-ag-br-same-run-tight'), '1');
  assert.equal(r3.row.getAttribute('data-ag-br-same-run'), 'cont-live');
  assert.equal(r3.wrap.getAttribute('data-ag-br-same-run-tight'), '1');
  assert.equal(w1.row.getAttribute('data-ag-br-same-run'), 'cont-live', 'waiting row after matching read stays visible as cont-live');
  assert.notEqual(w1.row.getAttribute('data-ag-br-same-run'), 'cont', 'waiting row must never hide');
  assert.equal(e1.row.getAttribute('data-ag-br-same-run'), null, 'error row must not merge into waiting');
  assert.equal(rAfterErr.row.getAttribute('data-ag-br-same-run'), null, 'row after error must not be swallowed');

  // 4) Barriers must prevent false merging
  for (const x of [bRead1, bRead2, bRead3, bRead4, tReadA, tReadB]) {
    assert.equal(x.row.getAttribute('data-ag-br-same-run'), null, 'barrier must isolate adjacent identical rows');
  }
  assert.equal(grpHdr.getAttribute('data-ag-br-same-run'), null, 'group header must not merge');

  // 2) active -> done keeps icon visible during 700ms anneal, then pulses 320ms run-fade
  r3.row.__reactProps$t.step.status = 3;
  fx.sync('dark', false);
  const r3Icon = r3.row.querySelector('.ag-br-tool-icon');
  assert.equal(r3.row.getAttribute('data-ag-br-same-run'), 'cont');
  assert.equal(r3Icon.getAttribute('data-ag-br-anneal'), '1', 'anneal must run before fade');
  assert.equal(r3Icon.getAttribute('data-ag-br-run-fade'), null);
  flushTimers(clock.now + 700);
  assert.equal(r3Icon.getAttribute('data-ag-br-anneal'), null, 'anneal clears at 700ms');
  assert.equal(r3Icon.getAttribute('data-ag-br-run-fade'), '1', 'run-fade starts right after anneal ends');
  flushTimers(clock.now + 400);
  assert.equal(r3Icon.getAttribute('data-ag-br-run-fade'), null, 'run-fade clears after 360ms');

  // 3) Expanded output on previous row breaks chain automatically; collapsing restores it
  const outBlock = new MiniEl('pre');
  outBlock.textContent = 'file preview output';
  r1.wrap.appendChild(outBlock);
  fx.sync('dark', false);
  assert.equal(r1.row.getAttribute('data-ag-br-same-run'), null, 'expanded preview breaks head');
  assert.equal(r2.row.getAttribute('data-ag-br-same-run'), 'head', 'r2 promotes to head of remaining pair');
  assert.equal(r2.wrap.getAttribute('data-ag-br-same-run-tight'), null);
  assert.equal(r3.row.getAttribute('data-ag-br-same-run'), 'cont');
  outBlock.hidden = true;
  fx.sync('dark', false);
  assert.equal(r1.row.getAttribute('data-ag-br-same-run'), 'head', 'collapsed preview restores chain');
  assert.equal(r2.row.getAttribute('data-ag-br-same-run'), 'cont');
  assert.equal(r2.wrap.getAttribute('data-ag-br-same-run-tight'), '1');

  // 5) tailOnly incremental sync keeps doneTl row in chain (no broken run!)
  const p1 = mkStep(13, 3, 'post_message');
  const p2 = mkStep(14, 3, 'post_message');
  turnB.appendChild(p1.wrap);
  fx.sync('dark', false, cv);
  turnB.appendChild(p2.wrap);
  fx.sync('dark', false, cv);
  assert.equal(p1.row.getAttribute('data-ag-br-same-run'), 'head', 'cached doneTl row must stay head under tailOnly');
  assert.equal(p2.row.getAttribute('data-ag-br-same-run'), 'cont', 'new identical row must detect cached doneTl head under tailOnly');
  assert.equal(p2.wrap.getAttribute('data-ag-br-same-run-tight'), '1');

  // 6) destroy() removes all run attributes with zero leftovers
  fx.destroy();
  for (const attr of ['data-ag-br-same-run', 'data-ag-br-same-run-tight', 'data-ag-br-run-fade']) {
    assert.equal(doc.querySelectorAll(`[${attr}]`).length, 0, `destroy() must clean ${attr}`);
  }
});

test('finale: 15px action icon parity with --df-ink and quiet-step dimming for board_post/board_read/timer', () => {
  const cfJs = readDlc('borealis-conversation-fx.js');
  const wsCss = readDlc('borealis-styles-workspace.css');
  const moCss = readDlc('borealis-styles-motion.css');
  const lvCss = readDlc('borealis-styles-living.css');

  assert.ok(cfJs.includes("viewBox:'0 0 64 64',width:15,height:15"), 'sculptSvg must default to 15x15');
  assert.ok(wsCss.includes('.ag-br-tool-icon,.v4-tool-icon{flex:none;pointer-events:none;width:15px;height:15px;line-height:0;overflow:visible;color:var(--h);opacity:1}'), 'tool icon slot must be 15x15 with base opacity:1');
  assert.ok(wsCss.includes('.v4-tool-icon-svg{flex:none;pointer-events:none;width:15px;height:15px;display:block;overflow:visible}'), 'tool icon svg must be 15x15');

  assert.ok(moCss.includes('--sc-d:color-mix(in srgb,var(--b-i2) 76%,var(--b-sf))'), 'Dark --sc-d must match --df-ink');
  assert.ok(moCss.includes('--sc-d:color-mix(in srgb,var(--b-i2) 72%,var(--b-sf))'), 'Light --sc-d must match --df-ink');
  assert.ok(moCss.includes('.ag-br-tool-icon{--sc-a:var(--df-ink,var(--sc-d));'), 'done-state sculpt must consume --df-ink');
  assert.ok(moCss.includes('&[data-step-phase="active"]{--sc-a:var(--b-ac);'), 'active phase stays vivid --b-ac');
  assert.ok(moCss.includes('--sc-wa:#e3a74f;--sc-er:#ec8a94'), 'waiting/error semantic tones stay vivid');
  assert.ok(moCss.includes('.ag-br-diff-seal .ag-br-sculpt-svg{--sc-a:currentColor;width:16px;height:16px}'), 'approval seal stays 16x16 currentColor');
  assert.ok(moCss.includes('transition:fill .18s var(--an),opacity .34s ease,transform .32s'), 'default hover brighten transition is 180ms (.18s)');
  assert.ok(moCss.includes('&[data-ag-br-anneal="1"]{.ag-br-sculpt-svg{animation:ag-br-anneal-settle .28s var(--an) both}:is(.sc-a,.sc-p){transition-duration:.65s,.34s,.32s}}'), 'anneal keeps .65s cooldown');

  assert.ok(lvCss.includes('--lv-sc-quiet:.58;'), 'Dark quiet step opacity must be .58');
  assert.ok(lvCss.includes('--lv-sc-quiet:.62;'), 'Light quiet step opacity must be .62');
  assert.ok(lvCss.includes('.ag-br-tool-icon[data-step-phase="done"]:not([data-ag-br-anneal="1"],[data-ag-br-run-fade="1"]):is([data-step-action="board_post"],[data-step-action="board_read"],[data-step-action="timer"]){opacity:var(--lv-sc-quiet,.58)}'), 'only static done board_post/board_read/timer dim');
  assert.ok(lvCss.includes('[data-ag-br-tool-capsule="1"]:is(:hover,:focus-visible,[aria-expanded="true"]) .ag-br-tool-icon[data-step-phase="done"]{--sc-a:var(--b-i1);opacity:1}'), 'hover/focus/expanded lifts icon back to --b-i1 opacity:1');
  assert.ok(lvCss.includes('[data-ag-br-same-run="cont"]:is(:hover,:focus-visible,[aria-expanded="true"]) .ag-br-tool-icon[data-step-phase="done"]:not([data-ag-br-anneal="1"]) .ag-br-sculpt-svg{opacity:1;transform:scale(1)'), 'cont hover/focus/expanded restores hidden icon');
});

test('finale: thinking petal M3E analytical spring (0ms freeze, +9.5% overshoot, dual-track 140deg/beat, 60fps fg / 24fps blur) and smooth dual halo', () => {
  const clock = { now: 0 };
  const doc = makeDoc();
  const { win, ctx } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sm = win.__agPrismBorealisModules.stepMorph;
  assert.equal(sm.PETAL_BEAT_MS, 680);
  assert.equal(sm.m3eSpring(0), 0);
  assert.equal(sm.m3eSpring(0.68), 1);
  const peakS = sm.m3eSpring(0.278);
  assert.ok(peakS > 1.08 && peakS < 1.12, `m3eSpring peak must overshoot ~9.5%, got ${peakS}`);

  const fLaunch = sm.sampleGroupFrame('explore', 70, 24, false);
  const fPeak = sm.sampleGroupFrame('explore', 278, 24, false);
  const fEnd0 = sm.sampleGroupFrame('explore', 679.99, 24, false);
  const fBeg1 = sm.sampleGroupFrame('explore', 680, 24, false);
  assert.ok(fLaunch.scale < 1 && fLaunch.scale >= 0.96, `launch gather scale out of range: ${fLaunch.scale}`);
  assert.ok(fPeak.scale > 1.03 && fPeak.scale <= 1.06, `crest bloom scale out of range: ${fPeak.scale}`);
  assert.ok(Math.abs(fBeg1.rotationDeg - fEnd0.rotationDeg) < 0.2, `beat boundary rotation discontinuity: ${fEnd0.rotationDeg} -> ${fBeg1.rotationDeg}`);

  let prevRot = -1;
  for (let ms = 0; ms <= 660; ms += 20) {
    const f = sm.sampleGroupFrame('explore', ms, 24, false);
    assert.equal(f.resting, false, `0ms dead-stop freeze required at ${ms}ms`);
    assert.ok(f.rotationDeg > prevRot, `dual-track rotation must remain strictly forward at ${ms}ms`);
    prevRot = f.rotationDeg;
  }

  const host = new MiniEl('span');
  const morph = sm.createMorphSvg(doc, 'explore', 16);
  host.appendChild(morph.svg);
  doc.body.appendChild(host);
  assert.equal(sm.register('sp-1', host, morph.path, 'explore', doc, 24), true);
  assert.equal(sm.getDebugState(doc).targetFps, 60);
  assert.equal(sm.getDebugState(doc).frameMinMs, 16.67);

  sm.stepFrame(100);
  sm.stepFrame(378);
  const tr = String(morph.path.getAttribute('transform') || '');
  assert.match(tr, /^translate\(12 12\) rotate\(\d+\.\d{2}\) scale\(\d+\.\d{4}\) translate\(-12 -12\)$/, `center-locked transform required, got ${tr}`);

  // Streaming scroll-bottom dual halo uses smootherstep + alternating counter-breath scale
  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  const sbBtn = new MiniEl('button', {}, 'agy-scroll-bottom');
  doc.body.appendChild(sbBtn);
  assert.equal(sm.syncScrollBottom(sbBtn, doc), true);
  sm.stepFrame(500);
  sm.stepFrame(620);
  const haloBTr = String(sbBtn.querySelector('.ag-br-sb-halo-b')?.getAttribute('transform') || '');
  const haloATr = String(sbBtn.querySelector('.ag-br-sb-halo-a')?.getAttribute('transform') || '');
  assert.match(haloBTr, /^translate\(-?\d+\.\d{2} -?\d+\.\d{2}\) rotate\(\d+\.\d{2}\) scale\(\d+\.\d{4}\) translate\(-32 -32\)$/);
  assert.match(haloATr, /^translate\(-?\d+\.\d{2} -?\d+\.\d{2}\) rotate\(\d+\.\d{2}\) scale\(\d+\.\d{4}\) translate\(-32 -32\)$/);

  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 24);
  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  sm.destroy();
});

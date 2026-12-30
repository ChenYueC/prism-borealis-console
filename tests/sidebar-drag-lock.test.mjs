import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const BUS_PATH = path.join(DLC_DIR, 'borealis-bus-router.js');
const SB_CSS_PATH = path.join(DLC_DIR, 'borealis-styles-sidebar.css');
const IS_PATH = path.join(DLC_DIR, 'borealis-icons-status.js');

const readBus = () => readDlcGroup('borealis-bus-router.js', DLC_DIR);
const readSbCss = () => readDlcGroup('borealis-styles-sidebar.css', DLC_DIR);
const readIs = () => readDlcGroup('borealis-icons-status.js', DLC_DIR);

class StyleBag {
  constructor() { this._m = new Map(); }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class ClassBag {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) { this._el.className = [...s].join(' '); }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
}

function splitSelectors(list) {
  const out = [];
  let cur = '';
  let d = 0;
  for (const ch of String(list || '')) {
    if (ch === '[' || ch === '(') d += 1;
    else if (ch === ']' || ch === ')') d -= 1;
    if (ch === ',' && d === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchCompound(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  let rest = sel.trim();
  const attrs = [...rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)];
  for (const m of attrs) {
    const v = el.getAttribute(m[1]);
    if (!m[2]) { if (v === null) return false; }
    else if (m[2] === '=') { if (v !== m[3]) return false; }
    else if (m[2] === '^=') { if (!v || !v.startsWith(m[3])) return false; }
    else if (m[2] === '*=') { if (!v || !v.includes(m[3])) return false; }
    else if (m[2] === '$=') { if (!v || !v.endsWith(m[3])) return false; }
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
  const idm = rest.match(/#([A-Za-z0-9_-]+)/);
  if (idm) {
    if (el.id !== idm[1]) return false;
    rest = rest.replace(idm[0], '');
  }
  const tag = rest.trim().toUpperCase();
  if (tag && tag !== '*' && el.tagName !== tag) return false;
  return true;
}

function matchSelList(el, selList) {
  if (!el || el.nodeType !== 1 || !selList) return false;
  for (const full of splitSelectors(selList)) {
    const parts = full.split(/\s*>\s*/);
    if (parts.length === 2) {
      if (matchCompound(el, parts[1]) && matchCompound(el.parentElement, parts[0])) return true;
    } else if (!/\s/.test(full)) {
      if (matchCompound(el, full)) return true;
    } else {
      const sp = full.trim().split(/\s+/);
      if (matchCompound(el, sp[sp.length - 1])) {
        let p = el.parentElement;
        let idx = sp.length - 2;
        while (p && idx >= 0) {
          if (matchCompound(p, sp[idx])) idx -= 1;
          p = p.parentElement;
        }
        if (idx < 0) return true;
      }
    }
  }
  return false;
}

class FakeEl {
  constructor(tag = 'div', attrs = {}, cls = '') {
    this.nodeType = 1;
    this.tagName = String(tag).toUpperCase();
    this.id = attrs.id || '';
    this.className = cls || attrs.class || '';
    this.classList = new ClassBag(this);
    this.attributes = new Map();
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') continue;
      this.attributes.set(k, String(v));
    }
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new StyleBag();
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this._listeners = new Map();
    this._rect = { left: 0, top: 0, width: 220, height: 34, right: 220, bottom: 34 };
  }
  get firstElementChild() { return this.children[0] || null; }
  get firstChild() { return this.children[0] || null; }
  get childElementCount() { return this.children.length; }
  get isConnected() {
    let c = this;
    while (c) {
      if (c._root) return true;
      c = c.parentNode;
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
    ch.remove();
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
    let c = other;
    while (c) { if (c === this) return true; c = c.parentNode; }
    return false;
  }
  matches(sel) { return matchSelList(this, sel); }
  closest(sel) {
    let c = this;
    while (c && c.nodeType === 1) {
      if (matchSelList(c, sel)) return c;
      c = c.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (matchSelList(ch, sel)) out.push(ch);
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
    const arr = this._listeners.get(type);
    if (!arr) return;
    const i = arr.indexOf(fn);
    if (i >= 0) arr.splice(i, 1);
  }
  dispatchEvent(ev) {
    for (const fn of this._listeners.get(ev.type) || []) fn(ev);
  }
  getBoundingClientRect() { return { ...this._rect }; }
}

function makeDoc() {
  const html = new FakeEl('html');
  html._root = true;
  const head = new FakeEl('head');
  const body = new FakeEl('body');
  html.appendChild(head);
  html.appendChild(body);
  const listeners = new Map();
  return {
    documentElement: html,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    createElement: (t) => new FakeEl(t),
    createElementNS: (_ns, t) => new FakeEl(t),
    getElementById: (id) => html.querySelector(`#${id}`),
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    addEventListener(t, fn) {
      if (!listeners.has(t)) listeners.set(t, []);
      listeners.get(t).push(fn);
    },
    removeEventListener(t, fn) {
      const arr = listeners.get(t);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of listeners.get(ev.type) || []) fn(ev);
    },
  };
}

test('bus-router: mutual owned recognition prevents observer ping-pong and host stamping', () => {
  const doc = makeDoc();
  const sb = new FakeEl('div', { 'data-bh-sb': '1' });
  const list = new FakeEl('div', { 'data-testid': 'conversation-list-sidebar' });
  const hostOwnedRow = new FakeEl('div', { 'data-ag-owned': '1', 'data-testid': 'conversation-row-sidebar' });
  const themeOwnedRow = new FakeEl('div', { 'data-ag-prism-theme-pack-owned': '1', 'data-testid': 'conversation-row-sidebar' });
  const themeOwnedChild = new FakeEl('span');
  themeOwnedRow.appendChild(themeOwnedChild);
  const plainRow = new FakeEl('div', { 'data-testid': 'conversation-row-sidebar' });
  const mpPortal = new FakeEl('div', { 'data-ag-prism-theme-pack-owned': '1', 'data-open': '1' }, 'ag-br-mp-portal');
  const qsPop = new FakeEl('div', { id: 'ag-br-qs-popover', 'data-ag-prism-theme-pack-owned': '1' });
  list.appendChild(hostOwnedRow);
  list.appendChild(themeOwnedRow);
  list.appendChild(plainRow);
  sb.appendChild(list);
  doc.body.appendChild(sb);
  doc.body.appendChild(mpPortal);
  doc.body.appendChild(qsPop);

  const baseStyle = doc.createElement('style');
  baseStyle.id = 'ag-prism-theme-pack-css';
  doc.head.appendChild(baseStyle);

  const timers = new Map();
  let tid = 1;
  const win = {
    Date: { now: () => 1000 },
    performance: { now: () => 1000 },
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(readBus(), win, { filename: 'borealis-bus-router.js' });
  const router = win.__agPrismBorealisModules.createBusRouter(doc);
  router.applySheets(doc, baseStyle, '/*core*//*@BR_POP_S*/.p{color:red}/*@BR_POP_E*/');
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  popSheet.disabled = true;

  assert.equal(router.isOwnedNode(hostOwnedRow), true);
  assert.equal(router.isOwnedNode(themeOwnedChild), true);
  assert.equal(router.isOwnedNode(plainRow), false);

  // Owned nodes must never be stamped by tagHotHost
  router.tagHotHost(doc);
  assert.equal(hostOwnedRow.getAttribute('data-bh-row'), null);
  assert.equal(themeOwnedRow.getAttribute('data-bh-row'), null);
  assert.equal(plainRow.getAttribute('data-bh-row'), '1');

  // Ordinary owned nodes must not trigger syncOnAdded / syncOnRemoved
  const timersBefore = timers.size;
  popSheet.disabled = false;
  router.syncOnRemoved(hostOwnedRow);
  router.syncOnRemoved(themeOwnedRow);
  assert.equal(timers.size, timersBefore, 'owned rows must not schedule reclaim');

  // Explicit qs-popover id remains reclaim-eligible
  router.syncOnRemoved(qsPop);
  assert.ok(timers.size > timersBefore, 'qs-popover removal may still schedule reclaim');

  // Allowlisted theme portal still enables pop sheet on mount
  popSheet.disabled = true;
  router.syncOnAdded(mpPortal);
  assert.equal(popSheet.disabled, false, 'allowlisted mp-portal still wakes pop-style');

  // Host-owned overlay must never wake pop sheet
  popSheet.disabled = true;
  const hostModal = new FakeEl('div', { 'data-ag-owned': '1', role: 'dialog' });
  doc.body.appendChild(hostModal);
  router.syncOnAdded(hostModal);
  assert.equal(popSheet.disabled, true, 'host-owned dialog must not wake pop-style');

  router.destroy();
});

test('bus-router: responds to html drag-sorting/resizing attributes and coordinates setDragResizing cleanly', () => {
  const doc = makeDoc();
  const sb = new FakeEl('div', { 'data-bh-sb': '1' });
  doc.body.appendChild(sb);

  const observers = [];
  const events = [];
  const rafs = [];
  const win = {
    Date: { now: () => 2000 },
    performance: { now: () => 2000 },
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: (fn) => { rafs.push(fn); return rafs.length; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: (ev) => events.push(ev.type),
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    MutationObserver: class {
      constructor(cb) { this.cb = cb; this.disconnected = false; observers.push(this); }
      observe(target, opts) { this.target = target; this.opts = opts; }
      disconnect() { this.disconnected = true; }
    },
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(readBus(), win, { filename: 'borealis-bus-router.js' });
  const router = win.__agPrismBorealisModules.createBusRouter(doc);
  assert.equal(observers.length, 1, 'bus-router must watch html drag/resize attrs');
  assert.ok(observers[0].opts.attributeFilter.includes('data-ag-cs-drag-sorting'));
  assert.ok(observers[0].opts.attributeFilter.includes('data-ag-cs-resizing'));

  // Host sets data-ag-cs-drag-sorting="1"
  doc.documentElement.setAttribute('data-ag-cs-drag-sorting', '1');
  observers[0].cb([{ type: 'attributes', attributeName: 'data-ag-cs-drag-sorting' }]);
  assert.equal(router.isDragResizing(), true);
  assert.equal(router.isGuarded(), true);
  assert.equal(sb.getAttribute('data-ag-br-sb-rz'), '1');
  assert.deepEqual(events, ['ag-br:drag-start']);

  // Internal setDragResizing(true/false) must NOT clear host-owned drag-sorting lock
  router.setDragResizing(true);
  router.setDragResizing(false);
  assert.equal(doc.documentElement.getAttribute('data-ag-cs-drag-sorting'), '1');
  assert.equal(router.isDragResizing(), true);
  assert.equal(sb.getAttribute('data-ag-br-sb-rz'), '1');

  // Host clears drag-sorting -> sidebar unlocks & drag-end fires on rAF
  doc.documentElement.removeAttribute('data-ag-cs-drag-sorting');
  observers[0].cb([{ type: 'attributes', attributeName: 'data-ag-cs-drag-sorting' }]);
  assert.equal(router.isDragResizing(), false);
  assert.equal(sb.getAttribute('data-ag-br-sb-rz'), null);
  assert.equal(rafs.length, 1);
  rafs.shift()();
  assert.deepEqual(events, ['ag-br:drag-start', 'ag-br:drag-end']);

  // Internal sash drag sets and cleans up its own resizing attribute
  router.setDragResizing(true);
  assert.equal(doc.documentElement.getAttribute('data-ag-cs-resizing'), '1');
  assert.equal(sb.getAttribute('data-ag-br-sb-rz'), '1');
  router.setDragResizing(false);
  assert.equal(doc.documentElement.getAttribute('data-ag-cs-resizing'), null);
  assert.equal(sb.getAttribute('data-ag-br-sb-rz'), null);

  router.destroy();
  assert.equal(observers[0].disconnected, true, 'destroy() must disconnect drag observer');
});

test('sidebar.css: drag-sorting and resizing freeze rules win source order and stay within budget', () => {
  const css = readSbCss();
  const hoverIdx = css.indexOf('padding-right:58px!important');
  const freezeIdx = css.indexOf('&:is([data-ag-cs-drag-sorting="1"],[data-ag-cs-resizing="1"])');
  assert.ok(hoverIdx >= 0, 'expected existing hover padding-right rule');
  assert.ok(freezeIdx > hoverIdx, 'drag-sorting/resizing freeze rule must follow hover padding-right rule to win equal specificity');
  const freezeLine = css.slice(freezeIdx, css.indexOf('\n', freezeIdx) === -1 ? css.length : css.indexOf('\n', freezeIdx));
  assert.ok(freezeLine.includes('transition:none!important'), 'freeze rule must disable transitions');
  assert.ok(freezeLine.includes('.ag-br-side-pill-indicator{opacity:0!important;transition:none!important}'), 'freeze rule must silence mercury pill');
  assert.ok(freezeLine.includes('.ag-pp-cw:is(:hover,:focus-within) .ag-prism-part-conv-row{padding-right:10px!important}'), 'freeze rule must lock hover padding-right during drag');
  assert.ok(css.includes('[data-bh-sb][data-ag-br-sb-rz="1"]{transition:none!important}'), 'sb-rz transition lock must remain');
});

test('icons-status: mutual owned ignore, drag-sorting pause/resume, and aligned part-hide style id', () => {
  const isSrc = readIs();
  assert.ok(isSrc.includes("'ag-prism-part-hide-css'"), 'icons-status must read ag-prism-part-hide-css');
  assert.equal(isSrc.includes('ag-prism-partitions-hide-css'), false, 'old style id must be replaced');

  const doc = makeDoc();
  const list = new FakeEl('div', { 'data-testid': 'conversation-list-sidebar' });
  const hiddenSec = new FakeEl('div', { 'data-sidebar-section-id': 'sec-hidden' });
  const hiddenHdr = new FakeEl('button', { 'data-testid': 'project-header' });
  hiddenHdr.textContent = 'HiddenProj';
  hiddenSec.appendChild(hiddenHdr);
  const visSec = new FakeEl('div', { 'data-sidebar-section-id': 'sec-vis' });
  const visHdr = new FakeEl('button', { 'data-testid': 'project-header' });
  visHdr.textContent = 'VisibleProj';
  visSec.appendChild(visHdr);
  const slot = new FakeEl('span', { 'data-state': 'thinking' }, 'ag-br-status-slot');
  const row = new FakeEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-selected': 'true' });
  row.appendChild(slot);
  visSec.appendChild(row);
  list.appendChild(hiddenSec);
  list.appendChild(visSec);
  doc.body.appendChild(list);

  const hideStyle = new FakeEl('style', { id: 'ag-prism-part-hide-css' });
  hideStyle.textContent = '[data-sidebar-section-id="sec-hidden"]{display:none!important}';
  doc.head.appendChild(hideStyle);

  const observers = [];
  const rafs = [];
  let now = 1000;
  let tid = 1;
  const timers = new Map();
  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: (fn) => { rafs.push(fn); return rafs.length; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    MutationObserver: class {
      constructor(cb) { this.cb = cb; observers.push(this); }
      observe(target, opts) { this.target = target; this.opts = opts; }
      disconnect() {}
    },
    ResizeObserver: class {
      constructor(cb) { this.cb = cb; }
      observe() {}
      disconnect() {}
    },
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(isSrc, win, { filename: 'borealis-icons-status.js' });
  const ctrl = win.__agPrismBorealisModules.createIconsStatusController(doc);
  ctrl.sync('dark', false);
  while (rafs.length) rafs.shift()();

  // Collapsed rail monograms must respect ag-prism-part-hide-css (skip HiddenProj, keep VisibleProj)
  doc.documentElement.setAttribute('data-ag-cs-sidebar-collapsed', '1');
  ctrl.sync('dark', false);
  const railLabels = doc.querySelectorAll('.ag-br-rail-mono-btn').map((b) => b.getAttribute('aria-label'));
  assert.equal(railLabels.includes('HiddenProj'), false, 'hidden partition from ag-prism-part-hide-css must be omitted');
  assert.ok(railLabels.includes('VisibleProj'), 'visible partition must stay in rail monograms');
  doc.documentElement.removeAttribute('data-ag-cs-sidebar-collapsed');
  ctrl.sync('dark', false);
  while (rafs.length) rafs.shift()();

  const listObs = observers.find((o) => o.target === list);
  const htmlObs = observers.find((o) => o.target === doc.documentElement);
  assert.ok(listObs, 'icons-status must observe conversation list');
  assert.ok(htmlObs, 'icons-status must observe documentElement attrs');
  assert.ok(htmlObs.opts.attributeFilter.includes('data-ag-cs-drag-sorting'), 'html observer must track drag-sorting');

  // Host-owned childList mutation must be ignored (no rescan timer scheduled)
  timers.clear();
  const hostNode = new FakeEl('div', { 'data-ag-owned': '1' });
  list.appendChild(hostNode);
  listObs.cb([{ type: 'childList', target: list, addedNodes: [hostNode], removedNodes: [] }]);
  assert.equal(timers.size, 0, 'host-owned node mutations must be ignored by icons-status');

  // While drag-sorting is active, pointerover must not mount status tooltip
  doc.documentElement.setAttribute('data-ag-cs-drag-sorting', '1');
  doc.dispatchEvent({ type: 'pointerover', target: slot });
  assert.equal(doc.querySelector('.ag-br-status-tooltip'), null, 'pointerover must stay silent during drag-sorting');

  // html observer must not trigger sync while drag-sorting is active, then resume when cleared
  timers.clear();
  htmlObs.cb([{ type: 'attributes', attributeName: 'data-ag-cs-drag-sorting' }]);
  assert.equal(timers.size, 0, 'no rescan scheduled while drag-sorting is active');

  doc.documentElement.removeAttribute('data-ag-cs-drag-sorting');
  htmlObs.cb([{ type: 'attributes', attributeName: 'data-ag-cs-drag-sorting' }]);
  assert.ok(timers.size >= 1, 'clearing drag-sorting must resume sidebar sync');

  // Even without data-ag-cs-drag-sorting, pressed pointer drags (buttons > 0) and native HTML5 drags must suppress status tooltips
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 1 });
  assert.equal(doc.querySelector('.ag-br-status-tooltip'), null, 'pointerover with buttons > 0 must not mount status tooltip');

  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  const tip = doc.querySelector('.ag-br-status-tooltip');
  assert.ok(tip && tip.getAttribute('data-visible') === '1', 'normal hover (buttons === 0) must show status tooltip');

  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 1 });
  assert.equal(tip.getAttribute('data-visible'), '0', 'pressed drag pointerover must hide visible status tooltip');

  // Reset hover state, show tooltip again, then verify dragstart hides & suppresses until dragend/drop
  doc.dispatchEvent({ type: 'pointerout', target: slot, relatedTarget: null });
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '1');

  doc.dispatchEvent({ type: 'dragstart', target: slot });
  assert.equal(tip.getAttribute('data-visible'), '0', 'dragstart must hide visible status tooltip');
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '0', 'pointerover during HTML5 drag must stay suppressed');

  doc.dispatchEvent({ type: 'dragend', target: slot });
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '1', 'hover after dragend must show status tooltip again');

  // Verify drop and pointerdown safety reset clear nDr if dragend was missed
  doc.dispatchEvent({ type: 'dragstart', target: slot });
  assert.equal(tip.getAttribute('data-visible'), '0');
  doc.dispatchEvent({ type: 'drop', target: slot });
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '1', 'hover after drop must show status tooltip again');

  doc.dispatchEvent({ type: 'dragstart', target: slot });
  doc.dispatchEvent({ type: 'pointerdown', target: slot });
  doc.dispatchEvent({ type: 'pointerover', target: slot, buttons: 0 });
  assert.equal(tip.getAttribute('data-visible'), '1', 'pointerdown must reset stale native drag flag');

  ctrl.destroy();
});

test('modified files satisfy size budget, encoding, pure ASCII CSS, zero :has(, and zero internal codes', () => {
  for (const fp of [BUS_PATH, SB_CSS_PATH, IS_PATH, fileURLToPath(import.meta.url)]) {
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= 40960, `${path.basename(fp)} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'UTF-8 BOM forbidden');
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, 'CRLF forbidden');
    assert.equal(/\bTH-\d{3}\b/.test(txt), false, `internal code forbidden in ${path.basename(fp)}`);
    if (fp.endsWith('.css')) {
      assert.equal(/[^\x00-\x7f]/.test(txt), false, 'CSS must be pure ASCII');
      assert.equal(/:has\s*\(/.test(txt), false, 'CSS must contain 0 :has(');
      let c = 0; let p = 0; let b = 0;
      for (const ch of txt) {
        if (ch === '{') c += 1; else if (ch === '}') c -= 1;
        else if (ch === '(') p += 1; else if (ch === ')') p -= 1;
        else if (ch === '[') b += 1; else if (ch === ']') b -= 1;
        assert.ok(c >= 0 && p >= 0 && b >= 0, 'unbalanced delimiter in CSS');
      }
      assert.equal(c, 0);
      assert.equal(p, 0);
      assert.equal(b, 0);
      const univ = txt.match(/(?:^|[,{}\s])\*(?=[,:\s{])/g) || [];
      assert.ok(univ.length <= 4, `universal selector count exceeded (${univ.length})`);
    } else if (fp.endsWith('.js')) {
      assert.equal(/\.(?:innerHTML|outerHTML)\b|\binsertAdjacentHTML\b/.test(txt), false, 'HTML sink forbidden');
    }
  }
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (name) => readDlcGroup(name, DLC_DIR);
const readDlcBuf = (name) => fs.readFileSync(path.join(DLC_DIR, name));

function mkEl(tag = 'div', attrs = {}, ownerDocument = null) {
  const map = new Map(Object.entries(attrs).map(([k, v]) => [k, String(v)]));
  const children = [];
  const listeners = new Map();
  let cls = String(attrs.class || '');
  if (cls) map.delete('class');
  let text = '';
  const el = {
    nodeType: 1,
    tagName: String(tag).toUpperCase(),
    isConnected: true,
    ownerDocument,
    parentNode: null,
    parentElement: null,
    hidden: false,
    disabled: false,
    tabIndex: 0,
    offsetWidth: 120,
    offsetHeight: 32,
    offsetTop: 0,
    style: {
      display: '',
      visibility: '',
      width: '',
      height: '',
      setProperty(k, v) { this[k] = String(v); },
      removeProperty(k) { delete this[k]; },
    },
    get id() { return map.get('id') || ''; },
    set id(v) { if (v) map.set('id', String(v)); else map.delete('id'); },
    get className() { return cls; },
    set className(v) { cls = String(v || ''); },
    get classList() {
      const toks = () => cls.split(/\s+/).filter(Boolean);
      return {
        contains: (t) => toks().includes(t),
        add: (...ts) => { const s = new Set(toks()); for (const t of ts) if (t) s.add(t); cls = [...s].join(' '); },
        remove: (...ts) => { const s = new Set(toks()); for (const t of ts) s.delete(t); cls = [...s].join(' '); },
      };
    },
    get textContent() { return children.length ? children.map((c) => c.textContent).join('') : text; },
    set textContent(v) { children.length = 0; text = String(v ?? ''); },
    get children() { return children; },
    get childElementCount() { return children.length; },
    get firstChild() { return children[0] || null; },
    get firstElementChild() { return children[0] || null; },
    getAttribute(k) {
      if (k === 'id') return map.get('id') || null;
      if (k === 'class') return cls || null;
      return map.has(k) ? map.get(k) : null;
    },
    hasAttribute(k) {
      if (k === 'id') return map.has('id');
      if (k === 'class') return Boolean(cls);
      return map.has(k);
    },
    setAttribute(k, v) {
      if (k === 'class') { cls = String(v); return; }
      map.set(k, String(v));
      if (k === 'hidden') el.hidden = true;
    },
    removeAttribute(k) {
      if (k === 'class') { cls = ''; return; }
      map.delete(k);
      if (k === 'hidden') el.hidden = false;
    },
    appendChild(c) {
      if (!c) return c;
      if (c.parentNode && c.parentNode !== el) c.remove();
      c.parentNode = el;
      c.parentElement = el;
      children.push(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!ref) return el.appendChild(c);
      const i = children.indexOf(ref);
      if (i < 0) return el.appendChild(c);
      if (c.parentNode) c.remove();
      c.parentNode = el;
      c.parentElement = el;
      children.splice(i, 0, c);
      return c;
    },
    remove() {
      if (!el.parentNode) return;
      const i = el.parentNode.children.indexOf(el);
      if (i >= 0) el.parentNode.children.splice(i, 1);
      el.parentNode = null;
      el.parentElement = null;
    },
    contains(n) {
      for (let c = n; c; c = c.parentNode) if (c === el) return true;
      return false;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const l = listeners.get(type);
      if (!l) return;
      const i = l.indexOf(fn);
      if (i >= 0) l.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
      return true;
    },
    matches(sel) { return matchesSelList(el, sel); },
    closest(sel) {
      for (let c = el; c; c = c.parentElement) if (matchesSelList(c, sel)) return c;
      return null;
    },
    querySelector(sel) { return qAll(el, sel)[0] || null; },
    querySelectorAll(sel) { return qAll(el, sel); },
    checkVisibility() { return !el.hidden && el.style.display !== 'none' && el.style.visibility !== 'hidden'; },
    getBoundingClientRect() { return { left: 20, top: 20, right: 260, bottom: 220, width: 240, height: 200 }; },
  };
  return el;
}

function splitTopLevel(str, sep) {
  const out = [];
  let depth = 0;
  let quote = '';
  let buf = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      buf += ch;
      if (ch === quote && str[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (ch === sep && depth === 0) {
      if (buf.trim()) out.push(buf.trim());
      buf = '';
    } else buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function matchesCompound(el, token) {
  let s = token.trim();
  if (!s) return false;
  const tagM = s.match(/^[a-zA-Z0-9-]+/);
  if (tagM) {
    if (el.tagName !== tagM[0].toUpperCase()) return false;
    s = s.slice(tagM[0].length);
  }
  while (s.length) {
    if (s[0] === '.') {
      const m = s.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m || !el.classList.contains(m[1])) return false;
      s = s.slice(m[0].length);
    } else if (s[0] === '#') {
      const m = s.match(/^#([a-zA-Z0-9_-]+)/);
      if (!m || el.id !== m[1]) return false;
      s = s.slice(m[0].length);
    } else if (s[0] === '[') {
      const end = s.indexOf(']');
      if (end < 0) return false;
      const body = s.slice(1, end).trim();
      const eq = body.indexOf('=');
      if (eq < 0) {
        if (!el.hasAttribute(body)) return false;
      } else {
        const star = body[eq - 1] === '*';
        const k = body.slice(0, star ? eq - 1 : eq).trim();
        const v = body.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        const av = el.getAttribute(k) || '';
        if (star ? !av.includes(v) : el.getAttribute(k) !== v) return false;
      }
      s = s.slice(end + 1);
    } else if (s.startsWith(':not(')) {
      let d = 0;
      let end = -1;
      for (let i = 4; i < s.length; i += 1) {
        if (s[i] === '(') d += 1;
        else if (s[i] === ')') { d -= 1; if (d === 0) { end = i; break; } }
      }
      if (end < 0) return false;
      const inner = s.slice(5, end);
      if (matchesSelList(el, inner)) return false;
      s = s.slice(end + 1);
    } else if (s.startsWith(':first-child')) {
      const ps = el.parentNode?.children || [];
      if (ps[0] !== el) return false;
      s = s.slice(':first-child'.length);
    } else {
      return false;
    }
  }
  return true;
}

function matchesSelList(el, sel) {
  return splitTopLevel(String(sel || ''), ',').some((one) => {
    const parts = one.split(/\s+/).filter(Boolean);
    if (!parts.length) return false;
    if (!matchesCompound(el, parts[parts.length - 1])) return false;
    let cur = el.parentElement;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      if (parts[i] === '>') {
        i -= 1;
        if (i < 0 || !cur || !matchesCompound(cur, parts[i])) return false;
        cur = cur.parentElement;
        continue;
      }
      while (cur && !matchesCompound(cur, parts[i])) cur = cur.parentElement;
      if (!cur) return false;
      cur = cur.parentElement;
    }
    return true;
  });
}

function qAll(root, sel) {
  const out = [];
  const walk = (n) => {
    for (const c of n.children || []) {
      if (matchesSelList(c, sel)) out.push(c);
      walk(c);
    }
  };
  walk(root);
  return out;
}

function mkDoc() {
  const html = mkEl('html', { 'data-ag-theme-id': 'borealis', 'data-ag-borealis-polarity': 'dark' });
  const head = mkEl('head');
  const body = mkEl('body');
  html.appendChild(head);
  html.appendChild(body);
  const doc = {
    documentElement: html,
    head,
    body,
    hidden: false,
    activeElement: body,
    createElement: (t) => mkEl(t, {}, doc),
    createElementNS: (_ns, t) => mkEl(t, {}, doc),
    getElementById: (id) => qAll(html, `#${id}`)[0] || null,
    querySelector: (sel) => qAll(html, sel)[0] || null,
    querySelectorAll: (sel) => qAll(html, sel),
    addEventListener(type, fn) { html.addEventListener(type, fn); },
    removeEventListener(type, fn) { html.removeEventListener(type, fn); },
    dispatchEvent(ev) { return html.dispatchEvent(ev); },
  };
  html.ownerDocument = doc;
  head.ownerDocument = doc;
  body.ownerDocument = doc;
  return doc;
}

test('pop-style wakes, stays alive >500ms without flicker, and reclaims on unmount for all 6 Prism overlays', () => {
  const overlays = [
    ['.ag-cf-lightbox', 'ag-cf-lightbox', 'data-ag-prism-theme-pack-owned'],
    ['.ag-prism-share-backdrop', 'ag-prism-share-backdrop', 'data-ag-owned'],
    ['.ag-prism-modal-backdrop', 'ag-prism-modal-backdrop', 'data-ag-owned'],
    ['.ag-prism-part-dialog-backdrop', 'ag-prism-part-dialog-backdrop', 'data-ag-owned'],
    ['.ag-prism-sidebar-popover', 'ag-prism-sidebar-popover', 'data-ag-owned'],
    ['.ag-cs-ctx-menu', 'ag-cs-ctx-menu', 'data-ag-owned'],
  ];

  const doc = mkDoc();
  const baseStyle = mkEl('style', { id: 'ag-prism-theme-pack-css' }, doc);
  doc.head.appendChild(baseStyle);

  let now = 1000;
  let nextTid = 1;
  const timers = new Map();
  const rafs = [];
  const win = {
    document: doc,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + Math.max(0, ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { rafs.push(fn); return rafs.length; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  };
  win.window = win;
  win.globalThis = win;

  const advance = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 100; guard += 1) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      const [id, entry] = due[0];
      timers.delete(id);
      now = entry.at;
      entry.fn();
    }
    now = target;
  };

  vm.runInNewContext(readDlc('borealis-bus-router.js'), win, { filename: 'borealis-bus-router.js' });
  const mods = win.__agPrismBorealisModules;
  for (const sel of [
    '.ag-cf-lightbox',
    '.ag-prism-share-backdrop',
    '.ag-prism-modal-backdrop',
    '.ag-prism-part-dialog-backdrop',
    '.ag-prism-sidebar-popover',
    '.ag-cs-ctx-menu',
    '.ag-cs-ctx-submenu',
  ]) {
    assert.ok(mods.POP_LIVE_SEL.includes(sel), `POP_LIVE_SEL must include ${sel}`);
  }

  const router = mods.createBusRouter(doc);
  router.applySheets(doc, baseStyle, '/*core*//*@BR_POP_S*/.p{color:red}/*@BR_POP_E*/');
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  assert.ok(popSheet);

  let flips = 0;
  let lastDisabled = true;
  popSheet.disabled = true;
  const origDesc = Object.getOwnPropertyDescriptor(popSheet, 'disabled');
  Object.defineProperty(popSheet, 'disabled', {
    configurable: true,
    get: () => lastDisabled,
    set: (v) => {
      const b = Boolean(v);
      if (b !== lastDisabled) { lastDisabled = b; flips += 1; }
    },
  });
  assert.ok(origDesc);

  for (const [label, cls, ownAttr] of overlays) {
    flips = 0;
    popSheet.disabled = true;
    const node = mkEl('div', { class: cls, [ownAttr]: '1' }, doc);
    doc.body.appendChild(node);
    // Simulate contextmenu warm + DOM insertion
    if (cls === 'ag-cs-ctx-menu') doc.dispatchEvent({ type: 'contextmenu', target: doc.body });
    router.syncOnAdded(node);
    assert.equal(popSheet.disabled, false, `${label} must wake pop-style`);
    flips = 0;

    // Stay open past 560ms warm window + trigger click reclaim checks
    doc.dispatchEvent({ type: 'click', target: doc.body });
    advance(1200);
    assert.equal(popSheet.disabled, false, `${label} must stay active past 1200ms`);
    assert.equal(flips, 0, `${label} must cause 0 disabled flips while open`);

    node.remove();
    router.syncOnRemoved(node);
    advance(300);
    assert.equal(popSheet.disabled, true, `${label} removal must reclaim pop-style`);
  }

  // Sub-case: sidebar popover inside conversation-list-sidebar
  const sbList = mkEl('div', { 'data-testid': 'conversation-list-sidebar' }, doc);
  const sbPop = mkEl('div', { class: 'ag-prism-sidebar-popover', 'data-ag-owned': '1' }, doc);
  sbList.appendChild(sbPop);
  doc.body.appendChild(sbList);
  router.syncOnAdded(sbPop);
  assert.equal(popSheet.disabled, false, 'sidebar-nested popover must wake pop-style');
  sbPop.remove();
  router.syncOnRemoved(sbPop);
  advance(300);
  assert.equal(popSheet.disabled, true, 'sidebar-nested popover removal must reclaim pop-style');
  sbList.remove();

  // Ordinary owned dialog must remain blocked from waking pop-style
  const plainOwned = mkEl('div', { 'data-ag-owned': '1', role: 'dialog' }, doc);
  doc.body.appendChild(plainOwned);
  router.syncOnAdded(plainOwned);
  assert.equal(popSheet.disabled, true, 'ordinary host-owned dialog must not wake pop-style');
  plainOwned.remove();

  router.destroy();
});

test('borealis-client MutationObserver wakes & reclaims #ag-prism-overlay-portal > .ag-cs-ctx-menu and body overlays with zero ordinary owned ping-pong', () => {
  const doc = mkDoc();
  const baseStyle = mkEl('style', { id: 'ag-prism-theme-pack-css' }, doc);
  doc.head.appendChild(baseStyle);
  const portal = mkEl('div', { id: 'ag-prism-overlay-portal', 'data-ag-owned': '1' }, doc);
  doc.body.appendChild(portal);

  let now = 5000;
  let nextTid = 1;
  const timers = new Map();
  const observers = [];
  const win = {
    document: doc,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + Math.max(0, ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { fn(); return 1; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    MutationObserver: class {
      constructor(cb) { this.cb = cb; observers.push(this); }
      observe(target, opts) { this.target = target; this.opts = opts; }
      disconnect() {}
    },
  };
  win.window = win;
  win.globalThis = win;

  const advance = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 100; guard += 1) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      const [id, entry] = due[0];
      timers.delete(id);
      now = entry.at;
      entry.fn();
    }
    now = target;
  };

  vm.runInNewContext(readDlc('borealis-bus-router.js'), win, { filename: 'borealis-bus-router.js' });
  const mods = win.__agPrismBorealisModules;
  let ikSyncs = 0;
  mods.createIconKitController = () => ({ sync() { ikSyncs += 1; }, destroy() {} });

  vm.runInNewContext(readDlc('borealis-client.js'), win, { filename: 'borealis-client.js' });
  win.__agPrismThemePack.init({
    themeOverride: 'dark',
    borealisHomePreset: 'deep_night',
    motionLevel: 'ultra',
    cssText: '/*core*//*@BR_POP_S*/.p{color:red}/*@BR_POP_E*/',
  });
  const bodyObs = observers.find((o) => o.target === doc.body);
  assert.ok(bodyObs, 'client MutationObserver must observe doc.body');
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  assert.equal(popSheet.disabled, true);

  // 1) Mount .ag-cs-ctx-menu inside owned #ag-prism-overlay-portal
  ikSyncs = 0;
  const ctx = mkEl('div', { class: 'ag-cs-ctx-menu', 'data-ag-owned': '1' }, doc);
  portal.appendChild(ctx);
  bodyObs.cb([{ type: 'childList', target: portal, addedNodes: [ctx], removedNodes: [] }]);
  assert.equal(popSheet.disabled, false, 'portal child ctx-menu must wake pop-style');
  assert.equal(ikSyncs, 0, 'portal ctx-menu must not trigger iconKit.sync ping-pong');

  // Ordinary attribute mutation on owned portal must be ignored
  bodyObs.cb([{ type: 'attributes', target: portal, attributeName: 'data-state', addedNodes: [], removedNodes: [] }]);
  assert.equal(ikSyncs, 0, 'owned portal attr change must remain ignored');

  advance(900);
  assert.equal(popSheet.disabled, false, 'ctx-menu must keep pop-style alive past 900ms');

  ctx.remove();
  bodyObs.cb([{ type: 'childList', target: portal, addedNodes: [], removedNodes: [ctx] }]);
  advance(300);
  assert.equal(popSheet.disabled, true, 'removing ctx-menu from portal must reclaim pop-style');

  // 2) Mount .ag-cf-lightbox directly on doc.body with data-ag-prism-theme-pack-owned="1"
  ikSyncs = 0;
  const lb = mkEl('div', { class: 'ag-cf-lightbox', 'data-ag-prism-theme-pack-owned': '1' }, doc);
  doc.body.appendChild(lb);
  bodyObs.cb([{ type: 'childList', target: doc.body, addedNodes: [lb], removedNodes: [] }]);
  assert.equal(popSheet.disabled, false, 'body-mounted owned lightbox must wake pop-style');
  assert.equal(ikSyncs, 0, 'body-mounted owned lightbox must not trigger iconKit.sync');

  lb.remove();
  bodyObs.cb([{ type: 'childList', target: doc.body, addedNodes: [], removedNodes: [lb] }]);
  advance(300);
  assert.equal(popSheet.disabled, true, 'removing lightbox from body must reclaim pop-style');

  // 3) Ordinary owned node inside body must do nothing
  ikSyncs = 0;
  const ord = mkEl('div', { 'data-ag-owned': '1' }, doc);
  doc.body.appendChild(ord);
  bodyObs.cb([{ type: 'childList', target: doc.body, addedNodes: [ord], removedNodes: [] }]);
  assert.equal(popSheet.disabled, true, 'ordinary owned div on body must not wake pop-style');
  assert.equal(ikSyncs, 0, 'ordinary owned div must not trigger iconKit.sync');

  win.__agPrismThemePack.destroy();
});

test('borealis-styles-tokens.css exposes --ag-prism-bg-scrim and --ag-prism-scrim-backdrop:none', () => {
  const tokens = readDlc('borealis-styles-tokens.css');
  assert.ok(tokens.includes('--ag-prism-bg-scrim:var(--scrim);'), 'missing --ag-prism-bg-scrim:var(--scrim)');
  assert.ok(tokens.includes('--ag-prism-scrim-backdrop:none;'), 'missing --ag-prism-scrim-backdrop:none');
  assert.ok(tokens.includes('--scrim:var(--b-sc)!important;'), '--scrim must map to bipolar --b-sc');
  assert.ok(tokens.includes('--b-sc:#08090c9e;'), 'dark --b-sc intact');
  assert.ok(tokens.includes('--b-sc:#12162057;'), 'light --b-sc intact');
});

test('model-fiber and model-picker align with Antigravity 2.43+ zh-CN effort title, labels, and off/none parsing', () => {
  const win = { window: null, Math, Number, String, Boolean, Array, Object, Map, Set, RegExp };
  win.window = win;
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), win, { filename: 'borealis-model-fiber.js' });
  const mf = win.__agPrismBorealisModules.modelFiber;

  // Backward-compatible English exports stay intact
  assert.deepEqual(Array.from(mf.EFFORT_ORDER), ['low', 'medium', 'high', 'xhigh', 'ultra', 'max']);
  assert.deepEqual(Array.from(mf.ALL_EFFORT_ORDER), ['none', 'xlow', 'low', 'medium', 'high', 'xhigh', 'ultra', 'max']);
  assert.equal(mf.EFFORT_LABELS.ultra, 'Ultra');
  assert.equal(mf.EFFORT_LABELS.max, 'Max');

  // Official 2.43+ zh-CN labels with Ultra compatibility preserved
  assert.deepEqual({ ...mf.EFFORT_LABELS_ZH }, {
    none: '无',
    xlow: '极低',
    low: '低',
    medium: '中',
    high: '高',
    xhigh: '极高',
    ultra: 'Ultra',
    max: '最大',
  });

  // normEf handles off/none/无/無 and all zh-CN/EN tiers
  for (const [raw, exp] of [
    ['none', 'none'], ['off', 'none'], ['无', 'none'], ['無', 'none'],
    ['xlow', 'xlow'], ['minimal', 'xlow'], ['极低', 'xlow'], ['極低', 'xlow'],
    ['low', 'low'], ['低', 'low'],
    ['medium', 'medium'], ['中等', 'medium'], ['中', 'medium'],
    ['high', 'high'], ['高', 'high'],
    ['xhigh', 'xhigh'], ['extra high', 'xhigh'], ['极高', 'xhigh'], ['極高', 'xhigh'],
    ['ultra', 'ultra'],
    ['max', 'max'], ['最大', 'max'],
  ]) {
    assert.equal(mf.normEf(raw), exp, `normEf(${raw}) should be ${exp}`);
  }

  // parseEf & stripEf with ASCII/full-width parens, trailing thinking/推理, and brand guard
  assert.equal(mf.parseEf('Gemini 4 Neon (无)'), 'none');
  assert.equal(mf.stripEf('Gemini 4 Neon (无)'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini 4 Neon（無）'), 'none');
  assert.equal(mf.stripEf('Gemini 4 Neon（無）'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini 4 Neon (无推理)'), 'none');
  assert.equal(mf.stripEf('Gemini 4 Neon (无推理)'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini 4 Neon (极低)'), 'xlow');
  assert.equal(mf.stripEf('Gemini 4 Neon (极低)'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini 4 Neon (极高)'), 'xhigh');
  assert.equal(mf.stripEf('Gemini 4 Neon (极高)'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini 4 Neon 最大'), 'max');
  assert.equal(mf.stripEf('Gemini 4 Neon 最大'), 'Gemini 4 Neon');
  assert.equal(mf.parseEf('Gemini Ultra'), '');
  assert.equal(mf.stripEf('Gemini Ultra'), 'Gemini Ultra');
  assert.equal(mf.parseEf('Gemini 1.0 Ultra'), '');
  assert.equal(mf.stripEf('Gemini 1.0 Ultra'), 'Gemini 1.0 Ultra');

  // Picker UI renders title "推理等级" and 8-tier rail labels cleanly
  const doc = mkDoc();
  const trig = mkEl('button', { 'data-testid': 'model-selector-trigger' }, doc);
  trig.textContent = 'Gemini 4 Neon (无)';
  doc.body.appendChild(trig);
  const opts = [
    { label: 'Gemini 4 Neon (无)', modelId: 'n-none' },
    { label: 'Gemini 4 Neon (极低)', modelId: 'n-xlow' },
    { label: 'Gemini 4 Neon (低)', modelId: 'n-low' },
    { label: 'Gemini 4 Neon (中)', modelId: 'n-med' },
    { label: 'Gemini 4 Neon (高)', modelId: 'n-high' },
    { label: 'Gemini 4 Neon (极高)', modelId: 'n-xhigh' },
    { label: 'Gemini 4 Neon (Ultra)', modelId: 'n-ultra' },
    { label: 'Gemini 4 Neon (最大)', modelId: 'n-max' },
  ];
  trig.__reactFiber$1 = {
    memoizedProps: {
      value: { effortIndex: new Map(), modelOptions: opts },
      modelOptions: opts,
      selectedModel: opts[0],
      setIsOpen() {},
      setSelectedModel() {},
    },
    return: null,
  };

  const listeners = new Map();
  const pWin = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Map, Set, RegExp,
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener(t, fn) { if (!listeners.has(t)) listeners.set(t, []); listeners.get(t).push(fn); },
    removeEventListener() {},
    getComputedStyle: () => ({ position: 'static', display: 'block', visibility: 'visible', opacity: '1' }),
    innerWidth: 1280,
    innerHeight: 800,
  };
  pWin.window = pWin;
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), pWin, { filename: 'borealis-model-fiber.js' });
  vm.runInNewContext(readDlc('borealis-model-picker.js'), pWin, { filename: 'borealis-model-picker.js' });
  const mp = pWin.__agPrismBorealisModules.createModelPickerController();
  const ev = { type: 'click', target: trig, button: 0, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
  for (const fn of listeners.get('click') || []) fn(ev);

  assert.equal(mp.isOpen(), true);
  assert.equal(mp.getDebugState().selectedEffort, 'none');
  const titleEl = doc.querySelector('.ag-br-mp-effort-head span:first-child');
  assert.equal(titleEl.textContent, '推理等级');
  const labels = doc.querySelectorAll('.ag-br-mp-effort-seg')
    .filter((s) => s.getAttribute('data-visible') === 'true')
    .map((s) => s.textContent);
  assert.deepEqual(labels, ['无', '极低', '低', '中', '高', '极高', 'Ultra', '最大']);
  const noneSeg = doc.querySelector('.ag-br-mp-effort-seg[data-effort="none"]');
  assert.equal(noneSeg.getAttribute('aria-pressed'), 'true');
  mp.destroy();
});

test('owned popovers wake pop-style across 10 rapid model-picker & 5 quick-settings rounds without pointerenter', () => {
  const observers = [];
  const notifyMut = (rec) => {
    for (const o of observers) {
      if (!o.target) continue;
      if (rec.type === 'attributes' && o.opts?.attributeFilter && !o.opts.attributeFilter.includes(rec.attributeName)) continue;
      if (o.target === rec.target || (o.opts?.subtree && o.target.contains?.(rec.target))) {
        o.cb([rec]);
      }
    }
  };
  const wrapDomMut = (node) => {
    if (!node || node.__wrapped) return node;
    node.__wrapped = true;
    const origSet = node.setAttribute.bind(node);
    const origApp = node.appendChild.bind(node);
    const origIns = node.insertBefore.bind(node);
    const origRm = node.remove.bind(node);
    node.setAttribute = (k, v) => {
      origSet(k, v);
      notifyMut({ type: 'attributes', target: node, attributeName: k, addedNodes: [], removedNodes: [] });
    };
    node.appendChild = (c) => {
      const r = origApp(c);
      if (c) { wrapDomMut(c); notifyMut({ type: 'childList', target: node, addedNodes: [c], removedNodes: [] }); }
      return r;
    };
    node.insertBefore = (c, ref) => {
      const r = origIns(c, ref);
      if (c) { wrapDomMut(c); notifyMut({ type: 'childList', target: node, addedNodes: [c], removedNodes: [] }); }
      return r;
    };
    node.remove = () => {
      const p = node.parentNode;
      origRm();
      if (p) notifyMut({ type: 'childList', target: p, addedNodes: [], removedNodes: [node] });
    };
    return node;
  };

  const doc = mkDoc();
  const origCE = doc.createElement;
  const origCENS = doc.createElementNS;
  doc.createElement = (t) => wrapDomMut(origCE(t));
  doc.createElementNS = (ns, t) => wrapDomMut(origCENS(ns, t));
  wrapDomMut(doc.documentElement);
  wrapDomMut(doc.head);
  wrapDomMut(doc.body);

  const baseStyle = wrapDomMut(mkEl('style', { id: 'ag-prism-theme-pack-css' }, doc));
  doc.head.appendChild(baseStyle);

  const trig = wrapDomMut(mkEl('button', { 'data-testid': 'model-selector-trigger' }, doc));
  trig.textContent = 'Gemini 4 Neon (高)';
  doc.body.appendChild(trig);
  const opts = [
    { label: 'Gemini 4 Neon (中)', modelId: 'n-med' },
    { label: 'Gemini 4 Neon (高)', modelId: 'n-high' },
    { label: 'Gemini 4 Neon (极高)', modelId: 'n-xhigh' },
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

  const qsBtn = wrapDomMut(mkEl('button', { 'data-testid': 'settings-button' }, doc));
  doc.body.appendChild(qsBtn);

  let now = 2000;
  let nextTid = 1;
  let nextRaf = 1;
  const timers = new Map();
  const rafs = new Map();
  const winLsns = new Map();
  const docLsns = new Map();
  doc.addEventListener = (type, fn, cap) => {
    if (!docLsns.has(type)) docLsns.set(type, []);
    docLsns.get(type).push({ fn, cap: Boolean(cap) });
  };
  doc.removeEventListener = (type, fn, cap) => {
    const l = docLsns.get(type);
    if (!l) return;
    const i = l.findIndex((x) => x.fn === fn && x.cap === Boolean(cap));
    if (i >= 0) l.splice(i, 1);
  };

  const dispatchCapture = (type, target, extra = {}) => {
    let stopImm = false;
    let stopProp = false;
    const ev = {
      type,
      target,
      button: 0,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { stopProp = true; },
      stopImmediatePropagation() { stopImm = true; stopProp = true; },
      ...extra,
    };
    for (const entry of [...(winLsns.get(type) || [])]) {
      if (entry.cap) {
        entry.fn(ev);
        if (stopImm) return ev;
      }
    }
    if (stopProp) return ev;
    for (const entry of [...(docLsns.get(type) || [])]) {
      if (entry.cap) {
        entry.fn(ev);
        if (stopImm) return ev;
      }
    }
    return ev;
  };

  const flushRafs = () => {
    const list = [...rafs.entries()];
    rafs.clear();
    for (const [, fn] of list) fn(now);
  };
  const advance = (ms) => {
    const target = now + ms;
    for (let guard = 0; guard < 200; guard += 1) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at);
      if (!due.length) break;
      const [id, entry] = due[0];
      timers.delete(id);
      now = entry.at;
      entry.fn();
    }
    now = target;
  };

  const win = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Map, Set, RegExp, Promise, JSON,
    Date: { now: () => now },
    performance: { now: () => now },
    innerWidth: 1280,
    innerHeight: 800,
    getComputedStyle: () => ({ position: 'fixed', display: 'flex', visibility: 'visible', opacity: '1', colorScheme: 'dark' }),
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + Math.max(0, ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) {
      const id = nextRaf++;
      rafs.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) { rafs.delete(id); },
    addEventListener(type, fn, cap) {
      if (!winLsns.has(type)) winLsns.set(type, []);
      winLsns.get(type).push({ fn, cap: Boolean(cap) });
    },
    removeEventListener(type, fn, cap) {
      const l = winLsns.get(type);
      if (!l) return;
      const i = l.findIndex((x) => x.fn === fn && x.cap === Boolean(cap));
      if (i >= 0) l.splice(i, 1);
    },
    dispatchEvent() { return true; },
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    MutationObserver: class {
      constructor(cb) { this.cb = cb; observers.push(this); }
      observe(target, opts) { this.target = target; this.opts = opts; }
      disconnect() { this.target = null; }
    },
  };
  win.window = win;
  win.globalThis = win;

  for (const modName of ['borealis-bus-router.js', 'borealis-model-fiber.js', 'borealis-model-picker.js', 'borealis-quick-settings.js', 'borealis-client.js']) {
    vm.runInNewContext(readDlc(modName), win, { filename: modName });
  }
  const mods = win.__agPrismBorealisModules;
  let ikSyncs = 0;
  mods.createIconKitController = () => ({ sync() { ikSyncs += 1; }, destroy() {} });

  win.__agPrismThemePack.init({
    themeOverride: 'dark',
    borealisHomePreset: 'deep_night',
    motionLevel: 'ultra',
    cssText: '/*core*//*@BR_POP_S*/.ag-br-mp-portal{position:fixed}/*@BR_POP_E*//*@BR_SET_S*/.s{color:blue}/*@BR_SET_E*/',
  });
  flushRafs();
  assert.equal(typeof mods.warmSheet, 'function', 'mods.warmSheet must be exposed');
  assert.equal(typeof mods.reclaimSheet, 'function', 'mods.reclaimSheet must be exposed');

  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  assert.ok(popSheet);
  assert.equal(popSheet.disabled, true, 'pop-style starts disabled with no pointerenter warm');

  // 10 consecutive open/close rounds with 50ms / 100ms / 200ms reopen gaps
  const gaps = [50, 100, 200, 50, 100, 200, 50, 100, 200, 50];
  for (let i = 0; i < gaps.length; i += 1) {
    dispatchCapture('pointerdown', trig);
    dispatchCapture('click', trig);
    const portal = doc.querySelector('.ag-br-mp-portal');
    assert.ok(portal, `round ${i + 1}: portal must mount`);
    assert.equal(popSheet.disabled, false, `round ${i + 1}: pop-style must wake synchronously before raf`);
    assert.equal(portal.getAttribute('data-open'), '0', `round ${i + 1}: portal starts at data-open=0 before raf`);

    flushRafs();
    assert.equal(portal.getAttribute('data-open'), '1', `round ${i + 1}: raf flips portal to data-open=1`);
    assert.equal(popSheet.disabled, false, `round ${i + 1}: pop-style stays enabled on open frame`);

    advance(700);
    assert.equal(popSheet.disabled, false, `round ${i + 1}: pop-style stays enabled past 700ms`);
    assert.equal(doc.querySelector('.ag-br-mp-portal')?.getAttribute('data-open'), '1');

    // Programmatic synthetic click outside (e.g. Prism auto-collapse thinking-collapsible-trigger) must NOT slam picker shut
    dispatchCapture('click', doc.body, { isTrusted: false });
    assert.equal(doc.querySelector('.ag-br-mp-portal')?.getAttribute('data-open'), '1', `round ${i + 1}: untrusted synthetic outside click must not close picker`);
    assert.equal(popSheet.disabled, false, `round ${i + 1}: pop-style stays enabled after untrusted click`);

    // Close via real pointerdown+click on trigger, then wait gap before reopening
    dispatchCapture('pointerdown', trig);
    dispatchCapture('click', trig);
    advance(gaps[i]);
  }
  // After final close, settle past fade + reclaim window
  advance(700);
  assert.equal(doc.querySelector('.ag-br-mp-portal'), null, 'final closed portal removed cleanly');
  assert.equal(popSheet.disabled, true, 'pop-style reclaims after final model-picker close');

  // QuickSettings 5 rapid open/close rounds with click-only stopImmediatePropagation
  const qsGaps = [50, 100, 200, 50, 100];
  for (let i = 0; i < qsGaps.length; i += 1) {
    dispatchCapture('click', qsBtn);
    flushRafs();
    const qsPop = doc.getElementById('ag-br-qs-popover');
    assert.ok(qsPop, `qs round ${i + 1}: popover must mount`);
    assert.equal(qsPop.getAttribute('data-open'), 'true');
    assert.equal(popSheet.disabled, false, `qs round ${i + 1}: pop-style must wake immediately`);
    advance(700);
    assert.equal(popSheet.disabled, false, `qs round ${i + 1}: pop-style stays alive past 700ms`);
    dispatchCapture('click', qsBtn);
    advance(qsGaps[i]);
  }
  advance(700);
  assert.equal(popSheet.disabled, true, 'pop-style reclaims cleanly after quick-settings close');

  // Status tooltip data-visible 0 -> 1 -> 0 wakes & reclaims pop-style with zero iconKit ping-pong
  ikSyncs = 0;
  const tip = wrapDomMut(mkEl('div', { class: 'ag-br-status-tooltip', role: 'tooltip', 'data-ag-prism-theme-pack-owned': '1', 'data-visible': '0' }, doc));
  doc.body.appendChild(tip);
  advance(700);
  assert.equal(popSheet.disabled, true, 'hidden status tooltip (data-visible=0) must not hold pop-style open');
  tip.setAttribute('data-visible', '1');
  assert.equal(popSheet.disabled, false, 'status tooltip data-visible=1 must wake pop-style via MO');
  assert.equal(ikSyncs, 0, 'owned data-visible mutation must not trigger iconKit.sync');
  advance(700);
  assert.equal(popSheet.disabled, false, 'visible status tooltip must keep pop-style alive past 700ms');
  tip.setAttribute('data-visible', '0');
  advance(700);
  assert.equal(popSheet.disabled, true, 'status tooltip data-visible=0 must reclaim pop-style');
  tip.remove();

  win.__agPrismThemePack.destroy();
  assert.equal(mods.warmSheet, undefined, 'destroy must clean up mods.warmSheet');
  assert.equal(mods.reclaimSheet, undefined, 'destroy must clean up mods.reclaimSheet');
});

test('modified files satisfy size budget, encoding, pure ASCII CSS, zero :has(, zero innerHTML, and zero internal codes', () => {
  const files = [
    'borealis-bus-router.js',
    'borealis-client.js',
    'borealis-styles-tokens.css',
    'borealis-model-fiber.js',
    'borealis-model-picker.js',
  ];
  for (const f of files) {
    const buf = readDlcBuf(f);
    assert.ok(buf.length <= 40960, `${f} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${f} has UTF-8 BOM`);
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, `${f} has CRLF`);
    assert.equal(/\bTH-\d+\b/.test(txt), false, `${f} contains internal TH- code`);
    if (f.endsWith('.css')) {
      assert.equal(/[^\x00-\x7f]/.test(txt), false, `${f} must be pure ASCII`);
      assert.equal(/:has\(/.test(txt), false, `${f} must not use :has(`);
      assert.equal(/backdrop-filter/i.test(txt), false, `${f} must not use backdrop-filter`);
    } else {
      assert.equal(/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(txt), false, `${f} must avoid HTML sinks`);
    }
  }
});

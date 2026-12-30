import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const BUS_PATH = path.join(DLC_DIR, 'borealis-bus-router.js');
const CEL_PATH = path.join(DLC_DIR, 'borealis-celebrate-fx.js');
const HOST_CSS_PATH = path.join(DLC_DIR, 'borealis-styles-host-native.css');
const SELF_PATH = fileURLToPath(import.meta.url);

const readText = (p) => {
  const rel = path.relative(DLC_DIR, p).split(path.sep).join('/');
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return readDlcGroup(rel, DLC_DIR);
  return fs.readFileSync(p, 'utf8');
};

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
      const m = body.match(/^([^\s=*^$|~]+)(?:\s*(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+)))?$/);
      if (!m) return false;
      const av = el.getAttribute(m[1]);
      if (av === null) return false;
      if (m[2]) {
        const exp = m[3] ?? m[4] ?? m[5] ?? '';
        if (m[2] === '=' && av !== exp) return false;
        if (m[2] === '^=' && !av.startsWith(exp)) return false;
        if (m[2] === '$=' && !av.endsWith(exp)) return false;
        if (m[2] === '*=' && !av.includes(exp)) return false;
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
      if (matchesSelList(el, s.slice(5, end))) return false;
      s = s.slice(end + 1);
    } else if (s.startsWith(':first-child')) {
      if ((el.parentNode?.children || [])[0] !== el) return false;
      s = s.slice(':first-child'.length);
    } else {
      return false;
    }
  }
  return true;
}

function matchesSelList(el, sel) {
  return splitTop(String(sel || ''), ',').some((one) => {
    const parts = [];
    let cur = '';
    let d = 0;
    let q = '';
    for (let i = 0; i < one.length; i += 1) {
      const ch = one[i];
      if (q) { cur += ch; if (ch === q && one[i - 1] !== '\\') q = ''; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') d += 1;
      else if (ch === ')' || ch === ']') d = Math.max(0, d - 1);
      if (d === 0 && (ch === '>' || /\s/.test(ch))) {
        if (cur) parts.push(cur);
        if (ch === '>') parts.push('>');
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur) parts.push(cur);
    if (!parts.length) return false;
    if (!matchesCompound(el, parts[parts.length - 1])) return false;
    let node = el.parentElement;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      if (parts[i] === '>') {
        i -= 1;
        if (i < 0 || !node || !matchesCompound(node, parts[i])) return false;
        node = node.parentElement;
        continue;
      }
      while (node && !matchesCompound(node, parts[i])) node = node.parentElement;
      if (!node) return false;
      node = node.parentElement;
    }
    return true;
  });
}

function makeMiniEl(tag = 'div', attrs = {}, opts = {}) {
  const map = new Map();
  let cls = '';
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') cls = String(v);
    else map.set(k, String(v));
  }
  const children = [];
  const listeners = new Map();
  const counters = opts.counters || null;
  const el = {
    nodeType: 1,
    tagName: String(tag).toUpperCase(),
    isConnected: true,
    parentNode: null,
    parentElement: null,
    hidden: false,
    disabled: false,
    textContent: '',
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
    get children() { return children; },
    get childElementCount() { return children.length; },
    get firstChild() { return children[0] || null; },
    get firstElementChild() { return children[0] || null; },
    get nextElementSibling() {
      if (!el.parentNode) return null;
      const idx = el.parentNode.children.indexOf(el);
      return idx >= 0 ? (el.parentNode.children[idx + 1] || null) : null;
    },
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
      if (c.parentNode) c.remove();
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
    contains(other) {
      for (let c = other; c; c = c.parentNode) if (c === el) return true;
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
      if (counters) counters.closest += 1;
      for (let c = el; c; c = c.parentElement) if (matchesSelList(c, sel)) return c;
      return null;
    },
    querySelector(sel) {
      if (counters) counters.qs += 1;
      return el.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      if (counters) counters.qsa += 1;
      const out = [];
      const walk = (n) => {
        for (const ch of n.children) {
          if (matchesSelList(ch, sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return out;
    },
    getBoundingClientRect() {
      if (counters) counters.gbcr += 1;
      return opts.rect ? { ...opts.rect } : { left: 10, top: 10, right: 210, bottom: 110, width: 200, height: 100 };
    },
  };
  if (opts.withCheckVisibility !== false) {
    el.checkVisibility = () => {
      if (counters) counters.checkVis += 1;
      return !el.hidden && el.style.display !== 'none' && el.style.visibility !== 'hidden';
    };
  }
  return el;
}

function makeDoc(counters) {
  const html = makeMiniEl('html', { 'data-ag-theme-id': 'borealis', 'data-ag-borealis-motion': 'ultra' }, { counters });
  const head = makeMiniEl('head', {}, { counters });
  const body = makeMiniEl('body', {}, { counters });
  html.appendChild(head);
  html.appendChild(body);
  const findById = (node, id) => {
    for (const ch of node.children) {
      if (ch.id === id) return ch;
      const hit = findById(ch, id);
      if (hit) return hit;
    }
    return null;
  };
  return {
    documentElement: html,
    head,
    body,
    hidden: false,
    createElement: (t) => makeMiniEl(t, {}, { counters }),
    createElementNS: (_ns, t) => makeMiniEl(t, {}, { counters }),
    getElementById: (id) => findById(html, id),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener: (type, fn) => html.addEventListener(type, fn),
    removeEventListener: (type, fn) => html.removeEventListener(type, fn),
    dispatchEvent: (ev) => html.dispatchEvent(ev),
  };
}

function mountBusRouter(doc, startNow = 1000) {
  let now = startNow;
  let tid = 1;
  const timers = new Map();
  const win = {
    document: doc,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = tid++;
      timers.set(id, { fn, at: now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { fn(now); return 1; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readText(BUS_PATH), win, { filename: 'borealis-bus-router.js' });
  const router = win.__agPrismBorealisModules.createBusRouter(doc);
  const baseStyle = makeMiniEl('style', { id: 'ag-prism-theme-pack-css' });
  doc.head.appendChild(baseStyle);
  router.applySheets(
    doc,
    baseStyle,
    '/*core*/body{color:#fff}/*@BR_SET_S*/.s{color:blue}/*@BR_SET_E*//*@BR_AUX_S*/.a{color:green}/*@BR_AUX_E*//*@BR_POP_S*/.p{color:red}/*@BR_POP_E*/',
  );
  router.syncSheets(doc, false);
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
  return { router, win, timers, advance, setNow: (v) => { now = v; }, getNow: () => now };
}

test('bus-router: eliminates hover-induced stylesheet flip storms while keeping pointerdown/click/contextmenu warming', () => {
  const counters = { closest: 0, qs: 0, qsa: 0, gbcr: 0, checkVis: 0 };
  const doc = makeDoc(counters);
  const { router, advance } = mountBusRouter(doc);

  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  const setSheet = doc.getElementById('ag-prism-borealis-set-style');
  const auxSheet = doc.getElementById('ag-prism-borealis-aux-style');
  assert.equal(popSheet.disabled, true);
  assert.equal(setSheet.disabled, true);
  assert.equal(auxSheet.disabled, true);

  const trackFlips = (el) => {
    let val = el.disabled;
    let flips = 0;
    Object.defineProperty(el, 'disabled', {
      configurable: true,
      get: () => val,
      set: (v) => {
        const b = Boolean(v);
        if (b !== val) { val = b; flips += 1; }
      },
    });
    return () => flips;
  };
  const popFlips = trackFlips(popSheet);
  const setFlips = trackFlips(setSheet);
  const auxFlips = trackFlips(auxSheet);

  const modelBtn = makeMiniEl('button', { 'data-testid': 'model-selector-trigger' }, { counters });
  const settingsBtn = makeMiniEl('button', { 'data-testid': 'settings-button' }, { counters });
  const auxBtn = makeMiniEl('button', { 'data-testid': 'toggle-aux-sidebar' }, { counters });
  doc.body.appendChild(modelBtn);
  doc.body.appendChild(settingsBtn);
  doc.body.appendChild(auxBtn);

  // Sweeping pointer across buttons must trigger 0 stylesheet toggles and 0 closest() walks
  counters.closest = 0;
  for (let i = 0; i < 10; i += 1) {
    for (const btn of [modelBtn, settingsBtn, auxBtn]) {
      doc.dispatchEvent({ type: 'pointerenter', target: btn });
      doc.dispatchEvent({ type: 'pointerout', target: btn });
    }
    advance(600);
  }
  assert.equal(popFlips(), 0, 'hovering triggers must never flip pop-style.disabled');
  assert.equal(setFlips(), 0, 'hovering triggers must never flip set-style.disabled');
  assert.equal(auxFlips(), 0, 'hovering triggers must never flip aux-style.disabled');
  assert.equal(counters.closest, 0, 'pointerenter/pointerout at rest must execute 0 closest() scans');

  // Actual interaction (pointerdown / contextmenu) still warms sheets immediately
  doc.dispatchEvent({ type: 'pointerdown', target: modelBtn, button: 0 });
  assert.equal(popSheet.disabled, false, 'pointerdown on pop trigger must warm pop-style');
  doc.dispatchEvent({ type: 'pointerdown', target: settingsBtn, button: 0 });
  assert.equal(setSheet.disabled, false, 'pointerdown on settings trigger must warm set-style');
  doc.dispatchEvent({ type: 'pointerdown', target: auxBtn, button: 0 });
  assert.equal(auxSheet.disabled, false, 'pointerdown on aux trigger must warm aux-style');

  advance(700);
  assert.equal(popSheet.disabled, true, 'unused pop-style reclaims after warm window');
  assert.equal(setSheet.disabled, true, 'unused set-style reclaims after warm window');
  assert.equal(auxSheet.disabled, true, 'unused aux-style reclaims after warm window');

  doc.dispatchEvent({ type: 'contextmenu', target: doc.body });
  assert.equal(popSheet.disabled, false, 'contextmenu must still warm pop-style');

  router.destroy();
});

test('bus-router: isElVis avoids getBoundingClientRect reflow when checkVisibility exists and falls back cleanly when absent', () => {
  const counters = { closest: 0, qs: 0, qsa: 0, gbcr: 0, checkVis: 0 };
  const doc = makeDoc(counters);
  const { router } = mountBusRouter(doc);
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');

  // 1) Element with checkVisibility -> 0 gBCR calls
  const menu = makeMiniEl('div', { role: 'menu' }, { counters, withCheckVisibility: true });
  doc.body.appendChild(menu);
  counters.gbcr = 0;
  counters.checkVis = 0;
  router.syncOnAdded(menu);
  assert.equal(popSheet.disabled, false, 'visible menu must enable pop-style');
  assert.ok(counters.checkVis >= 1, 'isElVis must use checkVisibility when available');
  assert.equal(counters.gbcr, 0, 'isElVis must NOT call getBoundingClientRect when checkVisibility is present');
  menu.remove();

  // 2) Hidden element with checkVisibility returning false -> 0 gBCR calls and stays disabled
  popSheet.disabled = true;
  const hiddenMenu = makeMiniEl('div', { role: 'menu' }, { counters, withCheckVisibility: true });
  hiddenMenu.checkVisibility = () => { counters.checkVis += 1; return false; };
  doc.body.appendChild(hiddenMenu);
  counters.gbcr = 0;
  router.syncOnAdded(hiddenMenu);
  assert.equal(popSheet.disabled, true, 'checkVisibility=false menu must not wake pop-style');
  assert.equal(counters.gbcr, 0, 'hidden checkVisibility element must avoid gBCR');
  hiddenMenu.remove();

  // 3) Legacy element without checkVisibility -> falls back to gBCR and rejects 0x0 boxes
  const zeroBox = makeMiniEl('div', { role: 'menu' }, { counters, withCheckVisibility: false, rect: { width: 0, height: 0 } });
  doc.body.appendChild(zeroBox);
  counters.gbcr = 0;
  router.syncOnAdded(zeroBox);
  assert.equal(counters.gbcr, 1, 'fallback without checkVisibility must query gBCR');
  assert.equal(popSheet.disabled, true, '0x0 menu must stay disabled');
  zeroBox.remove();

  const visLegacy = makeMiniEl('div', { role: 'menu' }, { counters, withCheckVisibility: false, rect: { width: 120, height: 80 } });
  doc.body.appendChild(visLegacy);
  counters.gbcr = 0;
  router.syncOnAdded(visLegacy);
  assert.equal(counters.gbcr, 1, 'visible fallback element must query gBCR');
  assert.equal(popSheet.disabled, false, 'non-zero fallback menu must wake pop-style');
  visLegacy.remove();

  router.destroy();
});

test('bus-router: TTL-caches hasLivePop and hasLiveSet within 180ms and skips prose scans in syncOnAdded', () => {
  const counters = { closest: 0, qs: 0, qsa: 0, gbcr: 0, checkVis: 0 };
  const doc = makeDoc(counters);
  const { router, advance } = mountBusRouter(doc, 2000);
  const popSheet = doc.getElementById('ag-prism-borealis-pop-style');
  const setSheet = doc.getElementById('ag-prism-borealis-set-style');

  // Consecutive syncSheets calls within 180ms must reuse cached pop/set/aux checks with 0 doc.querySelectorAll scans
  advance(300);
  counters.qsa = 0;
  router.syncSheets(doc, false);
  const firstPassQsa = counters.qsa;
  assert.ok(firstPassQsa >= 4, `initial uncached syncSheets should probe aux/pop/listbox/set (got ${firstPassQsa})`);

  counters.qsa = 0;
  advance(50);
  router.syncSheets(doc, false);
  router.syncSheets(doc, false);
  assert.equal(counters.qsa, 0, `cached syncSheets within 180ms must execute 0 querySelectorAll scans (got ${counters.qsa})`);

  // Plain conversation markdown/prose nodes added during streaming must bypass heavy scans
  const p = makeMiniEl('p', { class: 'markdown-p' }, { counters });
  const strong = makeMiniEl('strong', {}, { counters });
  strong.textContent = 'Streaming token';
  p.appendChild(strong);
  const pre = makeMiniEl('pre', {}, { counters });
  const code = makeMiniEl('code', {}, { counters });
  pre.appendChild(code);
  const leafSpan = makeMiniEl('span', { class: 'hljs-keyword' }, { counters });
  doc.body.appendChild(p);
  doc.body.appendChild(pre);
  doc.body.appendChild(leafSpan);

  counters.qsa = 0;
  counters.closest = 0;
  router.syncOnAdded(p);
  router.syncOnAdded(pre);
  router.syncOnAdded(leafSpan);
  assert.equal(counters.qsa, 0, 'plain prose nodes must trigger 0 querySelectorAll scans in syncOnAdded');
  assert.equal(counters.closest, 0, 'plain prose nodes must trigger 0 closest() walks in syncOnAdded');
  assert.equal(popSheet.disabled, true);

  // Real settings dialog invalidates set cache and enables set-style cleanly
  const dlg = makeMiniEl('div', { 'data-testid': 'settings-main-scroller' }, { counters });
  doc.body.appendChild(dlg);
  router.syncOnAdded(dlg);
  router.syncSheets(doc, false);
  assert.equal(setSheet.disabled, false, 'newly added settings scroller must invalidate set cache and enable set-style');
  dlg.remove();
  router.syncOnRemoved(dlg);
  advance(260);
  assert.equal(setSheet.disabled, true, 'removed settings scroller must reclaim set-style');

  router.destroy();
});

test('celebrate-fx: pointerover fast-bails with 0 closest() calls when idle or outside conversation, while preserving tree highlight', () => {
  const counters = { closest: 0, qs: 0, qsa: 0, gbcr: 0, checkVis: 0 };
  const doc = makeDoc(counters);
  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    Date,
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readText(CEL_PATH), win, { filename: 'borealis-celebrate-fx.js' });

  const fx = win.__agPrismBorealisModules.celebrateFx.create({ doc, root: win });
  const sidebarBtn = makeMiniEl('button', { 'data-testid': 'sidebar-toggle' }, { counters });
  doc.body.appendChild(sidebarBtn);

  // 1) No conversation tree nodes active -> early bailout with 0 closest() calls
  counters.closest = 0;
  for (let i = 0; i < 20; i += 1) {
    doc.dispatchEvent({ type: 'pointerover', target: sidebarBtn });
  }
  assert.equal(counters.closest, 0, 'pointerover must bail out with 0 closest() calls when no tree nodes are active');

  // 2) Mount conversation tree with worked-for (L0) -> tool-group (L1) -> tool-call-row (L2)
  const cv = makeMiniEl('div', { 'data-testid': 'conversation-view' }, { counters });
  const wfHead = makeMiniEl('button', { 'data-testid': 'worked-for-collapsible', 'aria-expanded': 'true' }, { counters });
  const wfBody = makeMiniEl('div', {}, { counters });
  const tgHead = makeMiniEl('button', { 'data-testid': 'tool-group-collapsible', 'aria-expanded': 'true' }, { counters });
  const tgBody = makeMiniEl('div', {}, { counters });
  const toolRow = makeMiniEl('div', { 'data-testid': 'tool-call-row' }, { counters });
  const toolLabel = makeMiniEl('span', {}, { counters });
  toolRow.appendChild(toolLabel);
  tgBody.appendChild(toolRow);
  wfBody.appendChild(tgHead);
  wfBody.appendChild(tgBody);
  cv.appendChild(wfHead);
  cv.appendChild(wfBody);
  doc.body.appendChild(cv);

  fx.sync();
  const st = fx.getState();
  assert.equal(st.treeCounts.l0, 1);
  assert.equal(st.treeCounts.l1, 1);
  assert.equal(st.treeCounts.l2, 1);

  // 3) Hovering outside conversation-view still executes 0 closest() calls
  counters.closest = 0;
  doc.dispatchEvent({ type: 'pointerover', target: sidebarBtn });
  assert.equal(counters.closest, 0, 'hovering outside conversation-view must skip closest() completely');

  // 4) Hovering inside L2 tool row highlights L1 and L0 ancestors with 0 closest() calls
  counters.closest = 0;
  doc.dispatchEvent({ type: 'pointerover', target: toolLabel });
  assert.equal(counters.closest, 0, 'in-tree pointerover must walk parent attrs directly with 0 closest() calls');
  assert.equal(tgBody.getAttribute('data-ag-br-branch-hot'), '1', 'L1 group body must highlight on L2 hover');
  assert.equal(wfBody.getAttribute('data-ag-br-branch-hot'), '1', 'L0 worked-for body must highlight on L2 hover');

  // 5) pointerout to element outside branch clears highlights cleanly with 0 closest() calls
  counters.closest = 0;
  doc.dispatchEvent({ type: 'pointerout', target: toolLabel, relatedTarget: sidebarBtn });
  assert.equal(counters.closest, 0, 'pointerout must clear hot branch with 0 closest() calls');
  assert.equal(tgBody.getAttribute('data-ag-br-branch-hot'), null);
  assert.equal(wfBody.getAttribute('data-ag-br-branch-hot'), null);

  // 6) Collapsed tool-group (LVH="1", l1=0, l2=0) inside expanded worked-for (LV0="0", l0=1) still highlights L0
  tgHead.setAttribute('aria-expanded', 'false');
  tgBody.style.display = 'none';
  toolRow.remove();
  fx.sync();
  const stCollapsed = fx.getState();
  assert.equal(stCollapsed.treeCounts.l0, 1);
  assert.equal(stCollapsed.treeCounts.l1, 0);
  assert.equal(stCollapsed.treeCounts.l2, 0);
  counters.closest = 0;
  doc.dispatchEvent({ type: 'pointerover', target: tgHead });
  assert.equal(counters.closest, 0, 'collapsed LVH="1" hover must still execute 0 closest() calls');
  assert.equal(wfBody.getAttribute('data-ag-br-branch-hot'), '1', 'collapsed tool-group inside expanded worked-for must highlight L0 branch');
  doc.dispatchEvent({ type: 'pointerout', target: tgHead, relatedTarget: sidebarBtn });
  assert.equal(wfBody.getAttribute('data-ag-br-branch-hot'), null);

  fx.destroy();
});

test('borealis-styles-host-native.css: stays <= 40,960 B, pure ASCII, 0 :has(, balanced delimiters, and enforces lower rightmost :is() ratchet', () => {
  const sheetPaths = [HOST_CSS_PATH, path.join(DLC_DIR, 'borealis-styles-host-native-continued.css')].filter((p) => fs.existsSync(p));
  for (const sp of sheetPaths) {
    const buf = fs.readFileSync(sp);
    const part = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${path.basename(sp)} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'UTF-8 BOM forbidden');
    assert.equal(/\r\n/.test(part), false, 'CRLF forbidden');
    assert.equal(/[^\x00-\x7f]/.test(part), false, 'CSS must be 100% pure ASCII');
    assert.equal(/:has\s*\(/.test(part), false, 'CSS must contain 0 :has(');
    const stack = [];
    const pairs = { '}': '{', ')': '(', ']': '[' };
    for (let i = 0; i < part.length; i += 1) {
      const ch = part[i];
      if (ch === '{' || ch === '(' || ch === '[') stack.push(ch);
      else if (pairs[ch]) assert.equal(stack.pop(), pairs[ch], `unbalanced ${ch} in ${path.basename(sp)} at offset ${i}`);
    }
    assert.equal(stack.length, 0, `unclosed delimiter in ${path.basename(sp)}`);
  }
  const css = readText(HOST_CSS_PATH);

  // Slice markers intact and balanced
  for (const tag of ['POP', 'SET', 'WS', 'AUX']) {
    const starts = (css.match(new RegExp(`/\\*!@BR_${tag}_S\\*/`, 'g')) || []).length;
    const ends = (css.match(new RegExp(`/\\*!@BR_${tag}_E\\*/`, 'g')) || []).length;
    assert.ok(starts >= 1 && starts === ends, `unbalanced /*!@BR_${tag}_S*/ markers (${starts}/${ends})`);
  }

  // Count rightmost :is(...) and pure universal-bucket rightmost :is(...)
  const getRm = (sel) => {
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
  };

  let allRmIs = 0;
  let pureRmIs = 0;
  const walk = (src) => {
    let i = 0;
    while (i < src.length) {
      while (i < src.length && /\s/.test(src[i])) i += 1;
      if (i >= src.length) break;
      if (src.startsWith('/*', i)) {
        const e = src.indexOf('*/', i + 2);
        i = e < 0 ? src.length : e + 2;
        continue;
      }
      const start = i;
      let p = 0;
      let b = 0;
      let q = '';
      while (i < src.length) {
        const c = src[i];
        if (q) { if (c === q && src[i - 1] !== '\\') q = ''; i += 1; continue; }
        if (c === '"' || c === "'") { q = c; i += 1; continue; }
        if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
        if (c === '(') p += 1;
        else if (c === ')') p = Math.max(0, p - 1);
        else if (c === '[') b += 1;
        else if (c === ']') b = Math.max(0, b - 1);
        if (p === 0 && b === 0 && (c === '{' || c === ';')) break;
        i += 1;
      }
      if (i >= src.length) break;
      if (src[i] === ';') { i += 1; continue; }
      const header = src.slice(start, i).trim();
      const blockStart = i + 1;
      let depth = 1;
      i += 1;
      q = '';
      while (i < src.length && depth > 0) {
        const c = src[i];
        if (q) { if (c === q && src[i - 1] !== '\\') q = ''; i += 1; continue; }
        if (c === '"' || c === "'") { q = c; i += 1; continue; }
        if (c === '{') depth += 1;
        else if (c === '}') depth -= 1;
        i += 1;
      }
      const body = src.slice(blockStart, i - 1);
      if (header.startsWith('@keyframes')) continue;
      if (header.startsWith('@media')) { walk(body); continue; }
      for (const s of splitTop(header, ',')) {
        const rm = getRm(s);
        if (/:is\(/.test(rm)) {
          allRmIs += 1;
          let st = '';
          let d = 0;
          for (let k = 0; k < rm.length; k += 1) {
            if (rm[k] === '(') d += 1;
            else if (rm[k] === ')') d = Math.max(0, d - 1);
            else if (d === 0) st += rm[k];
          }
          if (!/#[A-Za-z0-9_-]|\.[A-Za-z0-9_-]|^[A-Za-z]|\[|^&/.test(st)) pureRmIs += 1;
        }
      }
      walk(body);
    }
  };
  walk(css);

  // Ratchets strictly below the pre-optimization baseline (49 allRmIs, 14 pureRmIs, 54 total :is()
  assert.ok(allRmIs <= 24, `rightmost :is(...) count regressed above ratchet (${allRmIs} > 24)`);
  assert.ok(pureRmIs <= 4, `pure universal-bucket :is(...) count regressed above ratchet (${pureRmIs} > 4)`);
  const totalIs = (css.match(/:is\(/g) || []).length;
  assert.ok(totalIs <= 29, `total :is( count regressed above ratchet (${totalIs} > 29)`);

  // Verify key flattened rules exist cleanly
  assert.ok(css.includes('[role="button"]:focus-visible,[role="tab"]:focus-visible,'), 'CORE focus-visible roles must stay flattened');
  assert.ok(css.includes('.agy-dialog:not([data-ag-ext-plugin="1"],[data-closed]),div[role="dialog"]:not('), 'BR_POP dialog rule must stay flattened');
  assert.ok(css.includes('[data-radix-dialog-overlay]:not([data-ag-ext-plugin="1"],[data-closed]),'), 'BR_POP dialog overlay rule must stay flattened');
  assert.ok(css.includes('&[data-ag-borealis-motion="off"],&[data-ag-borealis-motion="reduced"],&[data-ag-cs-motion="off"]{'), 'CORE reduced-motion rule must stay flattened');
});

test('owned router/celebrate/CSS/test files satisfy size budget, LF/no-BOM encoding, and zero HTML sinks', () => {
  for (const fp of [BUS_PATH, CEL_PATH, HOST_CSS_PATH, SELF_PATH]) {
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= 40960, `${path.basename(fp)} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${path.basename(fp)} has UTF-8 BOM`);
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, `${path.basename(fp)} has CRLF`);
    if (fp.endsWith('.js')) {
      assert.equal(/\.(?:innerHTML|outerHTML)\b|\binsertAdjacentHTML\b/.test(txt), false, `${path.basename(fp)} must not use HTML sinks`);
    }
  }
});

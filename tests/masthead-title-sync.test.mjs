import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MH_PATH = path.join(ROOT, 'prism-dlc', 'borealis-session-masthead.js');
const TEST_PATH = path.join(ROOT, 'tests', 'masthead-title-sync.test.mjs');
const MAX_BYTES = 40 * 1024;

function readMasthead() {
  return readDlcGroup('borealis-session-masthead.js');
}

function makeFakeEnv() {
  let nextTimer = 1;
  const timers = new Map();
  const observers = [];
  const docListeners = new Map();

  class MiniClassList {
    constructor(el) {
      this.el = el;
      this.set = new Set();
    }
    syncFromAttr(val) {
      this.set = new Set(String(val || '').split(/\s+/).filter(Boolean));
    }
    add(...names) {
      for (const n of names) if (n) this.set.add(n);
      this.el._className = [...this.set].join(' ');
    }
    remove(...names) {
      for (const n of names) this.set.delete(n);
      this.el._className = [...this.set].join(' ');
    }
    contains(name) {
      return this.set.has(name);
    }
  }

  function matchSimple(el, sel) {
    if (!el || el.nodeType !== 1) return false;
    const s = sel.trim();
    if (!s) return false;
    let rest = s;
    const tagM = rest.match(/^[a-zA-Z][a-zA-Z0-9-]*/);
    if (tagM) {
      if (el.tagName.toLowerCase() !== tagM[0].toLowerCase()) return false;
      rest = rest.slice(tagM[0].length);
    }
    const attrRe = /\[([^\]=*~^$|]+)(?:([*^$|~]?=)"([^"]*)")?\]/g;
    let am;
    while ((am = attrRe.exec(rest))) {
      const [, k, op, v] = am;
      const got = el.getAttribute(k);
      if (!op) {
        if (got == null) return false;
      } else if (op === '=') {
        if (got !== v) return false;
      } else if (op === '*=') {
        if (got == null || !got.includes(v)) return false;
      }
    }
    const restNoAttr = rest.replace(/\[[^\]]*\]/g, '');
    for (const cm of restNoAttr.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
      if (!el.classList.contains(cm[1])) return false;
    }
    return true;
  }

  function matchChain(el, sel) {
    const parts = sel.trim().split(/\s+/);
    let cur = el;
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (i === parts.length - 1) {
        if (!matchSimple(cur, parts[i])) return false;
      } else {
        let p = cur.parentElement;
        while (p && !matchSimple(p, parts[i])) p = p.parentElement;
        if (!p) return false;
        cur = p;
      }
    }
    return true;
  }

  function splitSelectorList(sel) {
    return String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
  }

  class MiniNode {
    constructor(nodeType, nodeValue = '') {
      this.nodeType = nodeType;
      this.nodeValue = nodeValue;
      this.parentNode = null;
      this.childNodes = [];
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    get isConnected() {
      return !this._detached;
    }
    remove() {
      if (this.parentNode) {
        const idx = this.parentNode.childNodes.indexOf(this);
        if (idx >= 0) this.parentNode.childNodes.splice(idx, 1);
        this.parentNode = null;
      }
      this._detached = true;
    }
  }

  class MiniEl extends MiniNode {
    constructor(tag, attrs = {}, cls = '') {
      super(1);
      this.tagName = String(tag).toUpperCase();
      this.attrs = new Map();
      this.style = { setProperty() {}, removeProperty() {} };
      this.hidden = false;
      this.classList = new MiniClassList(this);
      this._className = '';
      if (cls) this.className = cls;
      for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
    }
    get className() { return this._className; }
    set className(v) {
      this._className = String(v || '');
      this.classList.syncFromAttr(this._className);
    }
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get firstChild() { return this.childNodes[0] || null; }
    get lastElementChild() {
      const ch = this.children;
      return ch.length ? ch[ch.length - 1] : null;
    }
    get textContent() {
      return this.childNodes.map((n) => (n.nodeType === 3 ? n.nodeValue : n.textContent)).join('');
    }
    set textContent(v) {
      this.childNodes = [];
      const s = v == null ? '' : String(v);
      if (s) this.appendChild(new MiniNode(3, s));
    }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    setAttribute(k, v) {
      const sv = String(v);
      this.attrs.set(k, sv);
      if (k === 'class') this.className = sv;
    }
    removeAttribute(k) { this.attrs.delete(k); }
    appendChild(child) {
      if (child.parentNode) child.remove();
      child.parentNode = this;
      child._detached = false;
      this.childNodes.push(child);
      return child;
    }
    insertBefore(child, ref) {
      if (child.parentNode) child.remove();
      child.parentNode = this;
      child._detached = false;
      const idx = ref ? this.childNodes.indexOf(ref) : -1;
      if (idx >= 0) this.childNodes.splice(idx, 0, child);
      else this.childNodes.push(child);
      return child;
    }
    contains(other) {
      let cur = other;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    matches(sel) {
      return splitSelectorList(sel).some((s) => matchChain(this, s));
    }
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.nodeType === 1 && cur.matches(sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const list = splitSelectorList(sel);
      const walk = (node) => {
        for (const ch of node.children || []) {
          if (list.some((s) => matchChain(ch, s))) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    addEventListener() {}
    removeEventListener() {}
  }

  class MiniObserver {
    constructor(cb) {
      this.cb = cb;
      this.targets = [];
      this.disconnected = 0;
      observers.push(this);
    }
    observe(target, opts) {
      this.targets.push({ target, opts });
    }
    disconnect() {
      this.targets = [];
      this.disconnected += 1;
    }
    emit(records) {
      this.cb(records, this);
    }
  }

  const doc = {
    hidden: false,
    documentElement: new MiniEl('html', { 'data-ag-br-view': 'workspace' }),
    body: new MiniEl('body'),
    createElement: (tag) => new MiniEl(tag),
    createElementNS: (_ns, tag) => new MiniEl(tag),
    querySelector: (sel) => doc.body.querySelector(sel),
    querySelectorAll: (sel) => doc.body.querySelectorAll(sel),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
  };

  const win = {
    document: doc,
    devicePixelRatio: 1,
    MutationObserver: MiniObserver,
    setTimeout(fn, ms) {
      const id = nextTimer++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    addEventListener() {},
    removeEventListener() {},
    performance: { now: () => 1000 },
  };
  win.window = win;
  win.globalThis = win;

  function flushTimers(minMs = 0) {
    for (const [id, entry] of [...timers.entries()]) {
      if (entry.ms >= minMs && entry.ms <= 500) {
        timers.delete(id);
        entry.fn();
      }
    }
  }

  function makeConversation() {
    const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
    const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' });
    const inn = new MiniEl('div');
    vp.appendChild(inn);
    cv.appendChild(vp);
    doc.body.appendChild(cv);
    return { cv, vp, inn };
  }

  function findTitleObserver() {
    return observers.find((o) => o.targets.some((t) => t.opts && t.opts.characterData === true));
  }

  vm.runInNewContext(readMasthead(), win, { filename: 'borealis-session-masthead.js' });
  return { doc, win, MiniEl, MiniNode, timers, observers, flushTimers, makeConversation, findTitleObserver };
}

test('masthead updates title on breadcrumb characterData mutation without extra sync()', () => {
  const env = makeFakeEnv();
  const header = new env.MiniEl('div', { 'data-main-content-header': 'true' });
  const nav = new env.MiniEl('nav', { 'aria-label': 'Breadcrumb' });
  const repoSeg = new env.MiniEl('span', { 'data-testid': 'breadcrumb-segment' });
  repoSeg.textContent = 'email';
  const titleSeg = new env.MiniEl('span', { 'data-testid': 'breadcrumb-segment', 'aria-current': 'page' });
  const titleText = new env.MiniNode(3, '\u4f60\u597d');
  titleSeg.appendChild(titleText);
  nav.appendChild(repoSeg);
  nav.appendChild(titleSeg);
  header.appendChild(nav);
  env.doc.body.appendChild(header);
  env.makeConversation();

  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
  ctrl.sync('light', true, { headerOnly: true });

  const titleEl = env.doc.querySelector('.v4-masthead-title');
  const metaEl = env.doc.querySelector('.v4-masthead-meta');
  assert.equal(titleEl.textContent, '\u4f60\u597d');
  assert.ok(metaEl.textContent.endsWith(' \u00b7 email'));

  const obs = env.findTitleObserver();
  assert.ok(obs, 'expected a title MutationObserver with characterData: true');
  assert.ok(obs.targets.some((t) => t.target === nav), 'breadcrumb nav should be observed');

  // Simulate async React in-place text update without triggering ctrl.sync()
  titleText.nodeValue = '\u95ee\u5019\u548c\u4f60\u597d';
  obs.emit([{ type: 'characterData', target: titleText }]);
  env.flushTimers(0);
  assert.equal(titleEl.textContent, '\u95ee\u5019\u548c\u4f60\u597d');

  // Simulate parent repo breadcrumb rename updating masthead meta
  repoSeg.textContent = 'mailo';
  obs.emit([{ type: 'childList', target: repoSeg }]);
  env.flushTimers(0);
  assert.ok(metaEl.textContent.endsWith(' \u00b7 mailo'));

  ctrl.destroy();
  assert.equal(obs.targets.length, 0, 'destroy() must disconnect title observer');
});

test('masthead catches late-mounted breadcrumb inside main-content-header', () => {
  const env = makeFakeEnv();
  const header = new env.MiniEl('div', { 'data-main-content-header': 'true' });
  env.doc.body.appendChild(header);
  env.makeConversation();

  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
  ctrl.sync('light', true, { headerOnly: true });

  const titleEl = env.doc.querySelector('.v4-masthead-title');
  assert.equal(titleEl.textContent, '\u5f53\u524d\u4f1a\u8bdd');

  const obs = env.findTitleObserver();
  assert.ok(obs.targets.some((t) => t.target === header));

  const nav = new env.MiniEl('nav', { 'aria-label': 'Breadcrumb' });
  const seg = new env.MiniEl('span', { 'data-testid': 'breadcrumb-segment', 'aria-current': 'page' });
  seg.textContent = '\u65b0\u5bf9\u8bdd\u6807\u9898';
  nav.appendChild(seg);
  header.appendChild(nav);
  obs.emit([{ type: 'childList', target: header }]);
  env.flushTimers(0);

  assert.equal(titleEl.textContent, '\u65b0\u5bf9\u8bdd\u6807\u9898');
  assert.ok(obs.targets.some((t) => t.target === nav), 'late-mounted breadcrumb nav should be added to observer');

  ctrl.destroy();
});

test('masthead ignores owned status-slot mutations and clears observer when leaving conversation', () => {
  const env = makeFakeEnv();
  const row = new env.MiniEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-selected': 'true' });
  const label = new env.MiniEl('span');
  label.textContent = '\u4f60\u597d';
  const slot = new env.MiniEl('span', {}, 'ag-br-status-slot');
  const slotText = new env.MiniNode(3, '1.2s');
  slot.appendChild(slotText);
  row.appendChild(slot);
  row.appendChild(label);
  env.doc.body.appendChild(row);
  const { cv } = env.makeConversation();

  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(env.doc);
  ctrl.sync('dark', true, { headerOnly: true });

  const titleEl = env.doc.querySelector('.v4-masthead-title');
  assert.equal(titleEl.textContent, '\u4f60\u597d');

  const obs = env.findTitleObserver();
  assert.ok(obs.targets.some((t) => t.target === row));

  // Owned status-slot mutation should not schedule a refresh timer
  const timersBefore = env.timers.size;
  obs.emit([{ type: 'characterData', target: slotText }]);
  assert.equal(env.timers.size, timersBefore);

  // Genuine sidebar row rename should update masthead title
  label.textContent = '\u95ee\u5019\u548c\u4f60\u597d';
  obs.emit([{ type: 'childList', target: label }]);
  env.flushTimers(0);
  assert.equal(titleEl.textContent, '\u95ee\u5019\u548c\u4f60\u597d');

  // Pending debounce timer and observer are cleaned up when conversation view is removed
  obs.emit([{ type: 'childList', target: label }]);
  assert.ok(env.timers.size > 0);
  cv.remove();
  ctrl.sync('dark', true, { headerOnly: true });
  assert.equal(obs.targets.length, 0);
  assert.equal(env.timers.size, 0);

  ctrl.destroy();
});

test('modified files satisfy size budget, encoding, zero innerHTML, and ASCII hygiene', () => {
  for (const fp of [MH_PATH, TEST_PATH]) {
    const buf = fs.readFileSync(fp);
    assert.ok(buf.length <= MAX_BYTES, `${path.basename(fp)} exceeds 40,960 B (${buf.length} B)`);
    assert.ok(!(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf), 'no UTF-8 BOM');
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, `${path.basename(fp)} must use LF`);
    if (fp === MH_PATH) {
      assert.equal(/[^\x00-\x7f]/.test(txt), false, 'borealis-session-masthead.js must remain pure ASCII');
      assert.equal(/\.innerHTML\b|innerHTML\s*=/.test(txt), false, 'no innerHTML');
    }
  }
});

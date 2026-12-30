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
const SCRIPT_PATH = path.resolve(ROOT_DIR, 'prism-dlc', 'borealis-icons-status.js');
const SCRIPT_CODE = readDlcGroup('borealis-icons-status.js');

function splitTopLevel(str, delim) {
  const out = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === quote && str[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (ch === delim && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchCompound(el, raw) {
  if (!el || el.nodeType !== 1) return false;
  let s = raw.trim();
  if (!s) return false;
  if (s === '*') return true;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '#') {
      const m = s.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
      if (!m || el.id !== m[0]) return false;
      i += 1 + m[0].length;
    } else if (ch === '.') {
      const m = s.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
      if (!m || !el.classList.contains(m[0])) return false;
      i += 1 + m[0].length;
    } else if (ch === '[') {
      const end = s.indexOf(']', i + 1);
      if (end < 0) return false;
      const inner = s.slice(i + 1, end).trim();
      const m = inner.match(/^([^\s=*^$|~]+)(?:\s*(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))(?:\s+([iI]))?)?$/);
      if (!m) return false;
      const attrVal = el.getAttribute(m[1]);
      if (attrVal === null) return false;
      if (m[2]) {
        const expected = m[3] ?? m[4] ?? m[5] ?? '';
        const a = m[6] ? attrVal.toLowerCase() : attrVal;
        const b = m[6] ? expected.toLowerCase() : expected;
        if (m[2] === '=' && a !== b) return false;
        if (m[2] === '*=' && !a.includes(b)) return false;
        if (m[2] === '^=' && !a.startsWith(b)) return false;
        if (m[2] === '$=' && !a.endsWith(b)) return false;
      }
      i = end + 1;
    } else if (ch === ':') {
      const m = s.slice(i + 1).match(/^([a-z-]+)\(/i);
      if (!m) return false;
      const name = m[1].toLowerCase();
      let p = i + 1 + m[0].length;
      let depth = 1;
      while (p < s.length && depth > 0) {
        if (s[p] === '(') depth += 1;
        else if (s[p] === ')') depth -= 1;
        p += 1;
      }
      const arg = s.slice(i + 1 + m[0].length, p - 1);
      if (name === 'not' && matchesSelector(el, arg)) return false;
      if (name === 'is' && !matchesSelector(el, arg)) return false;
      i = p;
    } else {
      const m = s.slice(i).match(/^[A-Za-z0-9_-]+/);
      if (!m) return false;
      if (el.tagName.toLowerCase() !== m[0].toLowerCase()) return false;
      i += m[0].length;
    }
  }
  return true;
}

function tokenizeCombinators(sel) {
  const tokens = [];
  let depth = 0;
  let quote = '';
  let cur = '';
  for (let i = 0; i < sel.length; i += 1) {
    const ch = sel[i];
    if (quote) {
      cur += ch;
      if (ch === quote && sel[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && ch === '>') {
      if (cur.trim()) tokens.push(cur.trim());
      tokens.push('>');
      cur = '';
      continue;
    }
    if (depth === 0 && /\s/.test(ch)) {
      if (cur.trim()) tokens.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) tokens.push(cur.trim());
  return tokens;
}

function matchChain(el, tokens, idx) {
  if (!matchCompound(el, tokens[idx])) return false;
  if (idx === 0) return true;
  if (tokens[idx - 1] === '>') {
    return Boolean(el.parentElement && matchChain(el.parentElement, tokens, idx - 2));
  }
  let cur = el.parentElement;
  while (cur) {
    if (matchChain(cur, tokens, idx - 1)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function matchesSelector(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  for (const branch of splitTopLevel(sel, ',')) {
    const tokens = tokenizeCombinators(branch);
    if (tokens.length && matchChain(el, tokens, tokens.length - 1)) return true;
  }
  return false;
}

function createFakeEnv() {
  class FakeStyle {
    constructor() {
      this._props = new Map();
    }
    setProperty(k, v, p) {
      this._props.set(k, { value: String(v), priority: p || '' });
    }
    removeProperty(k) {
      const prev = this._props.get(k);
      this._props.delete(k);
      return prev ? prev.value : '';
    }
    getPropertyValue(k) {
      return this._props.get(k)?.value || '';
    }
    getPropertyPriority(k) {
      return this._props.get(k)?.priority || '';
    }
    get display() {
      return this.getPropertyValue('display');
    }
  }

  class FakeElement {
    constructor(tagName) {
      this.nodeType = 1;
      this.tagName = String(tagName || 'div').toUpperCase();
      this.id = '';
      this._className = '';
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.parentElement = null;
      this.hidden = false;
      this._text = '';
      this.style = new FakeStyle();
    }
    get className() {
      return this._className;
    }
    set className(v) {
      this._className = String(v || '');
      this.attributes.set('class', this._className);
    }
    get classList() {
      const self = this;
      return {
        contains: (c) => self._className.split(/\s+/).filter(Boolean).includes(c),
        add: (...cs) => {
          const set = new Set(self._className.split(/\s+/).filter(Boolean));
          for (const c of cs) set.add(c);
          self.className = [...set].join(' ');
        },
        remove: (...cs) => {
          const drop = new Set(cs);
          self.className = self._className.split(/\s+/).filter((c) => c && !drop.has(c)).join(' ');
        },
      };
    }
    get firstChild() {
      return this.children[0] || null;
    }
    get lastElementChild() {
      return this.children[this.children.length - 1] || null;
    }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === document.documentElement) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join('');
    }
    set textContent(v) {
      this.children = [];
      this._text = String(v ?? '');
    }
    setAttribute(k, v) {
      const str = String(v);
      if (k === 'id') this.id = str;
      if (k === 'class') this._className = str;
      this.attributes.set(k, str);
    }
    getAttribute(k) {
      if (k === 'id' && this.id) return this.id;
      if (k === 'class') return this.attributes.has('class') ? this.attributes.get('class') : null;
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    hasAttribute(k) {
      return this.getAttribute(k) !== null;
    }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
      if (k === 'class') this._className = '';
      this.attributes.delete(k);
    }
    appendChild(child) {
      if (!child) return child;
      child.remove();
      child.parentNode = this;
      child.parentElement = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      if (!ref) return this.appendChild(child);
      const idx = this.children.indexOf(ref);
      if (idx < 0) return this.appendChild(child);
      child.remove();
      child.parentNode = this;
      child.parentElement = this;
      this.children.splice(idx, 0, child);
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      const p = this.parentNode;
      const idx = p.children.indexOf(this);
      if (idx >= 0) p.children.splice(idx, 1);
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
    matches(sel) {
      return matchesSelector(this, sel);
    }
    closest(sel) {
      let cur = this;
      while (cur) {
        if (matchesSelector(cur, sel)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelector(sel) {
      for (const ch of this.children) {
        if (matchesSelector(ch, sel)) return ch;
        const deep = ch.querySelector(sel);
        if (deep) return deep;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      for (const ch of this.children) {
        if (matchesSelector(ch, sel)) out.push(ch);
        out.push(...ch.querySelectorAll(sel));
      }
      return out;
    }
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 200, bottom: 34, width: 200, height: 34 };
    }
  }

  const document = {
    documentElement: new FakeElement('html'),
    head: new FakeElement('head'),
    body: new FakeElement('body'),
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (_ns, tag) => new FakeElement(tag),
    getElementById: (id) => document.documentElement.querySelector(`#${id}`),
    querySelector: (sel) => document.documentElement.querySelector(sel),
    querySelectorAll: (sel) => document.documentElement.querySelectorAll(sel),
  };
  document.documentElement.lang = 'zh-CN';
  document.documentElement.appendChild(document.head);
  document.documentElement.appendChild(document.body);

  class FakeSidebarStatusEngine {
    constructor() {
      this.entries = new Map();
    }
    registerThread(tid, slotEl, st = 'idle') {
      slotEl.setAttribute('data-state', st);
      this.entries.set(tid, { slotEl, state: st });
    }
    getThreadState(tid) {
      return this.entries.get(tid)?.state || 'idle';
    }
    setThreadState(tid, st) {
      const entry = this.entries.get(tid);
      if (entry) {
        entry.state = st;
        if (entry.slotEl) entry.slotEl.setAttribute('data-state', st);
      }
    }
    beginSettle(tid) {
      this.setThreadState(tid, 'settling');
    }
    unregisterThread(tid) {
      this.entries.delete(tid);
    }
    refreshReducedMotion() {}
    setTheme() {}
    isRafActive() {
      return false;
    }
    destroy() {
      this.entries.clear();
    }
  }

  const win = {
    document,
    innerWidth: 1280,
    innerHeight: 800,
    __agPrismBorealisKitEngine: {
      SidebarStatusEngine: FakeSidebarStatusEngine,
    },
  };
  win.window = win;
  win.globalThis = win;

  vm.runInContext(SCRIPT_CODE, vm.createContext(win));
  const controller = win.__agPrismBorealisModules.createIconsStatusController(document, {});

  function mkEl(tag, attrs = {}, text = '') {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    return el;
  }

  const list = mkEl('div', { 'data-testid': 'conversation-list-sidebar' });
  document.body.appendChild(list);

  return { win, document, list, controller, mkEl };
}

test('conversation titles with trigger keywords inside nav links never hide links or trigger waiting status', () => {
  const { list, controller, mkEl } = createFakeEnv();
  const titles = [
    'Material Design指南确认与页面设计技能',
    '等待审批批准待处理拦截提问回复追问',
    'Confirm approval waiting pending question reply ask',
  ];
  const links = titles.map((title, i) => {
    const row = mkEl('div', {
      'data-testid': 'conversation-row-sidebar',
      'data-conversation-id': `c-${i}`,
    });
    const link = mkEl('a', {
      href: `/c/c-${i}`,
      class: 'absolute inset-0',
      'aria-label': title,
    });
    const label = mkEl('span', { class: 'truncate', title }, title);
    const ariaWrap = mkEl('div', { 'aria-label': title }, title);
    row.appendChild(link);
    row.appendChild(label);
    row.appendChild(ariaWrap);
    list.appendChild(row);
    return { row, link, label, ariaWrap };
  });

  // Also cover role="link" and custom [href] elements, plus a wrapper containing a[href]
  const roleRow = mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-conversation-id': 'c-role' });
  const roleLink = mkEl('div', { role: 'link', 'aria-label': '等待审批的任务' }, '等待审批的任务');
  const hrefDiv = mkEl('div', { href: '/c/c-role', 'aria-label': '确认配置' });
  const navWrap = mkEl('div', { 'aria-label': '待处理审批' });
  const innerAnchor = mkEl('a', { href: '/c/c-wrap', 'aria-label': '普通标题' });
  navWrap.appendChild(innerAnchor);
  roleRow.appendChild(roleLink);
  roleRow.appendChild(hrefDiv);
  roleRow.appendChild(navWrap);
  list.appendChild(roleRow);

  // Sanity check that our selector matcher actually finds the links under test
  assert.equal(links[0].row.querySelectorAll('a[href]').length, 1);

  controller.sync('dark', false);

  for (const { row, link, label, ariaWrap } of links) {
    assert.equal(row.querySelector('[data-testid="borealis-status-badge"]'), null);
    assert.equal(link.getAttribute('data-ag-br-status-replaced'), null);
    assert.equal(link.style.display, '');
    assert.equal(label.getAttribute('data-ag-br-status-replaced'), null);
    assert.equal(label.style.display, '');
    assert.equal(ariaWrap.getAttribute('data-ag-br-status-replaced'), null);
    assert.equal(ariaWrap.style.display, '');
  }
  assert.equal(roleRow.querySelector('[data-testid="borealis-status-badge"]'), null);
  assert.equal(roleLink.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(hrefDiv.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(navWrap.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(innerAnchor.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(controller.getDebugState().statusSlotCount, 0);

  controller.destroy();
});

test('real waiting status svg nested inside an anchor is detected without hiding the anchor', () => {
  const { list, controller, mkEl } = createFakeEnv();
  const row = mkEl('div', {
    'data-testid': 'conversation-row-sidebar',
    'data-conversation-id': 'c-wait',
  });
  const link = mkEl('a', {
    href: '/c/c-wait',
    'aria-label': '普通对话标题',
  });
  const icon = mkEl('svg', { class: 'lucide lucide-shield-alert' });
  link.appendChild(icon);
  row.appendChild(link);
  list.appendChild(row);

  controller.sync('dark', false);

  const badge = row.querySelector('[data-testid="borealis-status-badge"]');
  assert.ok(badge, 'expected status badge for lucide-shield-alert');
  assert.equal(badge.getAttribute('data-state'), 'approval');
  assert.equal(icon.getAttribute('data-ag-br-status-replaced'), '1');
  assert.equal(icon.style.display, 'none');
  assert.equal(link.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(link.style.display, '');

  // Transition back to idle: hidden status icon must be restored immediately
  icon.remove();
  const staleHidden = mkEl('span', {
    'data-ag-br-status-replaced': '1',
  });
  staleHidden.style.setProperty('display', 'none', 'important');
  row.appendChild(staleHidden);

  controller.sync('dark', false);

  assert.equal(row.querySelector('[data-testid="borealis-status-badge"]'), null);
  assert.equal(staleHidden.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(staleHidden.style.display, '');
  assert.equal(controller.getDebugState().statusSlotCount, 0);

  controller.destroy();
});

test('real question and approval status signals stay detected and unreg restores replaced nodes', () => {
  const { list, controller, mkEl } = createFakeEnv();

  const qRow = mkEl('div', {
    'data-testid': 'conversation-row-sidebar',
    'data-conversation-id': 'c-q',
    'data-status': 'question',
  });
  const qIcon = mkEl('svg', { class: 'lucide lucide-circle-help' });
  qRow.appendChild(qIcon);
  list.appendChild(qRow);

  const aRow = mkEl('div', {
    'data-testid': 'conversation-row-sidebar',
    'data-conversation-id': 'c-a',
  });
  const aDot = mkEl('span', { 'aria-label': 'Waiting for approval' });
  aRow.appendChild(aDot);
  list.appendChild(aRow);

  // Settings button icon hidden by syncSet must not be disturbed by sidebar unreg
  const setBtn = mkEl('button', { 'data-testid': 'settings-button' });
  const setSvg = mkEl('svg', { class: 'lucide lucide-settings' });
  setBtn.appendChild(setSvg);
  list.appendChild(setBtn);

  controller.sync('dark', false);

  assert.equal(qRow.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state'), 'question');
  assert.equal(qIcon.getAttribute('data-ag-br-status-replaced'), '1');
  assert.equal(qIcon.style.display, 'none');

  assert.equal(aRow.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state'), 'approval');
  assert.equal(aDot.getAttribute('data-ag-br-status-replaced'), '1');
  assert.equal(aDot.style.display, 'none');
  assert.equal(setSvg.getAttribute('data-ag-br-status-replaced'), '1');

  // Clear approval indicator -> unreg restores aDot without reload, leaves settings svg untouched
  aDot.removeAttribute('aria-label');
  controller.sync('dark', false);
  assert.equal(aRow.querySelector('[data-testid="borealis-status-badge"]'), null);
  assert.equal(aDot.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(aDot.style.display, '');
  assert.equal(setSvg.getAttribute('data-ag-br-status-replaced'), '1');

  // Destroy restores remaining replaced nodes
  controller.destroy();
  assert.equal(qIcon.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(qIcon.style.display, '');
  assert.equal(setSvg.getAttribute('data-ag-br-status-replaced'), null);
  assert.equal(setSvg.style.display, '');
});

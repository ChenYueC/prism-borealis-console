import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { candidate } from '../build/candidate.mjs';

const { files, plan } = candidate();

function assertCssHygiene(name, buf) {
  assert.ok(Buffer.isBuffer(buf), `${name} must be emitted as Buffer`);
  assert.ok(buf.length <= 40960, `${name} must stay <= 40,960 B (got ${buf.length} B)`);
  assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${name} must not have UTF-8 BOM`);
  const text = buf.toString('utf8');
  assert.equal(/\r/.test(text), false, `${name} must use LF line endings only`);
  assert.equal(/[^\x00-\x7f]/.test(text), false, `${name} must be 100% pure ASCII`);
  assert.equal(/:has\s*\(/.test(text), false, `${name} must contain 0 :has( selectors`);
  let depth = 0;
  for (const ch of text) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, `${name} has stray closing brace`);
  }
  assert.equal(depth, 0, `${name} must have balanced braces`);
  return text;
}

function mkNode(tag = 'div') {
  const attrs = new Map();
  const children = [];
  let cls = '';
  const node = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    isConnected: true,
    parentElement: null,
    parentNode: null,
    children,
    style: {},
    shadowRoot: null,
    get id() { return attrs.get('id') || ''; },
    set id(v) { if (v) attrs.set('id', String(v)); else attrs.delete('id'); },
    get className() { return cls; },
    set className(v) { cls = String(v || ''); },
    getAttribute(k) { return k === 'class' ? (cls || null) : (attrs.has(k) ? attrs.get(k) : null); },
    hasAttribute(k) { return k === 'class' ? Boolean(cls) : attrs.has(k); },
    setAttribute(k, v) { if (k === 'class') cls = String(v || ''); else attrs.set(k, String(v)); },
    removeAttribute(k) { if (k === 'class') cls = ''; else attrs.delete(k); },
    appendChild(child) {
      child.parentElement = node;
      child.parentNode = node;
      children.push(child);
      return child;
    },
    contains(target) {
      for (let cur = target; cur; cur = cur.parentElement) if (cur === node) return true;
      return false;
    },
    matches(sel) {
      return String(sel).split(',').map((s) => s.trim()).filter(Boolean).some((part) => {
        if (part.startsWith('.')) return cls.split(/\s+/).includes(part.slice(1));
        if (part.startsWith('#')) return node.id === part.slice(1);
        const attrMatch = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(part);
        if (attrMatch) {
          const val = node.getAttribute(attrMatch[1]);
          return attrMatch[2] !== undefined ? val === attrMatch[2] : val !== null;
        }
        return false;
      });
    },
    closest(sel) {
      for (let cur = node; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur;
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const ch of n.children) {
          if (ch.matches(sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(node);
      return out;
    },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
    getElementById(id) { return node.querySelector('#' + id); },
  };
  return node;
}

function createDoc() {
  const documentElement = mkNode('html');
  const body = mkNode('body');
  documentElement.appendChild(body);
  return {
    documentElement,
    body,
    createElement: (tag) => mkNode(tag),
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
    getElementById: (id) => documentElement.getElementById(id),
  };
}

function loadCompat(doc) {
  const win = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Promise, Date, Map, Set, JSON, RegExp, parseFloat,
    setTimeout: () => 1,
    clearTimeout() {},
  };
  win.window = win;
  for (const rel of plan.groups['borealis-prism-compat.js']) {
    vm.runInNewContext(files.get(rel).toString('utf8'), win, { filename: rel });
  }
  return win.__agPrismBorealisModules.createPrismCompatController(doc);
}

test('borealis-styles-composer.css lifts outer .z-10[data-ag-br-pv-open="1"] above input-layer and scroll-bottom', () => {
  const compCss = assertCssHygiene(
    'borealis-styles-composer.css',
    files.get('borealis-styles-composer.css'),
  );
  const inputLayerIdx = compCss.indexOf('& .z-10[data-ag-cs-input-layer="1"]{z-index:25!important}');
  const pvOpenIdx = compCss.indexOf('& .z-10[data-ag-br-pv-open="1"]{z-index:9999!important}');
  assert.ok(inputLayerIdx >= 0, 'expected existing input-layer rule');
  assert.ok(pvOpenIdx > inputLayerIdx, '.z-10[data-ag-br-pv-open="1"] must appear after input-layer rule at matching specificity');
  assert.deepEqual(plan.blockers, [], 'candidate build must report 0 blockers');
});

test('prism-compat stamps and clears data-ag-br-pv-open on the outer composer .z-10 wrapper inside conversation-view', () => {
  const doc = createDoc();
  const outerZ10 = doc.createElement('div');
  outerZ10.className = 'relative z-10';
  const cv = doc.createElement('div');
  cv.setAttribute('data-testid', 'conversation-view');
  const innerZ10 = doc.createElement('div');
  innerZ10.className = 'relative z-10 flex flex-col gap-1';
  const box = doc.createElement('div');
  box.setAttribute('data-testid', 'agent-input-box');
  const sc = doc.createElement('div');
  sc.className = 'surface-composer';
  const card = doc.createElement('div');
  card.className = 'surface-composer-card';
  const footer = doc.createElement('div');
  footer.className = 'agy-composer-footer';
  const pulse = doc.createElement('div');
  pulse.id = 'ag-prism-pulse-bar';
  const sr = doc.createElement('div');
  const bar = doc.createElement('div');
  bar.className = 'bar';
  sr.appendChild(bar);
  pulse.shadowRoot = sr;

  footer.appendChild(pulse);
  card.appendChild(footer);
  sc.appendChild(card);
  box.appendChild(sc);
  innerZ10.appendChild(box);
  cv.appendChild(innerZ10);
  outerZ10.appendChild(cv);
  doc.body.appendChild(outerZ10);

  const ctrl = loadCompat(doc);
  ctrl.sync('light', false);
  assert.equal(innerZ10.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(outerZ10.getAttribute('data-ag-br-pv-open'), null);

  pulse.setAttribute('data-pv-open', '1');
  ctrl.sync('light', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(box.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(innerZ10.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(outerZ10.getAttribute('data-ag-br-pv-open'), null);

  pulse.removeAttribute('data-pv-open');
  ctrl.sync('light', false);
  assert.equal(innerZ10.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(box.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), null);

  pulse.setAttribute('data-pv-open', '1');
  ctrl.sync('light', false);
  assert.equal(innerZ10.getAttribute('data-ag-br-pv-open'), '1');
  ctrl.destroy();
  assert.equal(innerZ10.getAttribute('data-ag-br-pv-open'), null);
});

test('prism-compat never lifts a .z-10 ancestor outside conversation-view', () => {
  const doc = createDoc();
  const outsideZ10 = doc.createElement('div');
  outsideZ10.className = 'relative z-10';
  const cv = doc.createElement('div');
  cv.setAttribute('data-testid', 'conversation-view');
  const box = doc.createElement('div');
  box.setAttribute('data-testid', 'agent-input-box');
  const sc = doc.createElement('div');
  sc.className = 'surface-composer';
  const footer = doc.createElement('div');
  footer.className = 'agy-composer-footer';
  const pulse = doc.createElement('div');
  pulse.id = 'ag-prism-pulse-bar';
  pulse.shadowRoot = doc.createElement('div');

  footer.appendChild(pulse);
  sc.appendChild(footer);
  box.appendChild(sc);
  cv.appendChild(box);
  outsideZ10.appendChild(cv);
  doc.body.appendChild(outsideZ10);

  const ctrl = loadCompat(doc);
  pulse.setAttribute('data-pv-open', '1');
  ctrl.sync('dark', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(box.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(outsideZ10.getAttribute('data-ag-br-pv-open'), null);
  ctrl.destroy();
});

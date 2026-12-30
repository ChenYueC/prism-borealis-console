import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DLC_DIR = path.join(ROOT, 'prism-dlc');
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
    offsetWidth: 0,
    offsetHeight: 32,
    offsetTop: 0,
    clientWidth: 640,
    shadowRoot: null,
    style: {
      width: '',
      display: '',
      setProperty(k, v) { this[k] = String(v); },
      removeProperty(k) { delete this[k]; },
    },
    dataset: {},
    get id() { return map.get('id') || ''; },
    set id(v) { if (v) map.set('id', String(v)); else map.delete('id'); },
    get className() { return cls; },
    set className(v) { cls = String(v || ''); },
    get classList() {
      const tokens = () => cls.split(/\s+/).filter(Boolean);
      return {
        contains: (t) => tokens().includes(t),
        add: (...ts) => { const s = new Set(tokens()); for (const t of ts) if (t) s.add(t); cls = [...s].join(' '); },
        remove: (...ts) => { const s = new Set(tokens()); for (const t of ts) s.delete(t); cls = [...s].join(' '); },
      };
    },
    get textContent() { return children.length ? children.map((c) => c.textContent).join('') : text; },
    set textContent(v) { children.length = 0; text = String(v ?? ''); },
    get children() { return children; },
    get childElementCount() { return children.length; },
    get firstChild() { return children[0] || null; },
    get lastChild() { return children[children.length - 1] || null; },
    getAttribute(k) {
      if (k === 'class') return cls || null;
      return map.has(k) ? map.get(k) : null;
    },
    hasAttribute(k) { return k === 'class' ? Boolean(cls) : map.has(k); },
    setAttribute(k, v) {
      if (k === 'class') { cls = String(v); return; }
      const s = String(v);
      map.set(k, s);
      if (k === 'hidden') el.hidden = true;
    },
    removeAttribute(k) {
      if (k === 'class') { cls = ''; return; }
      map.delete(k);
      if (k === 'hidden') el.hidden = false;
    },
    appendChild(c) {
      if (!c) return c;
      if (c.isFrag) {
        for (const x of [...c.children]) el.appendChild(x);
        return c;
      }
      if (c.parentNode && c.parentNode !== el) {
        const idx = c.parentNode.children.indexOf(c);
        if (idx >= 0) c.parentNode.children.splice(idx, 1);
      }
      const prev = children.indexOf(c);
      if (prev >= 0) children.splice(prev, 1);
      c.parentNode = el;
      c.parentElement = el;
      children.push(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!ref) return el.appendChild(c);
      const i = children.indexOf(ref);
      if (i < 0) return el.appendChild(c);
      if (c.parentNode) {
        const prev = c.parentNode.children.indexOf(c);
        if (prev >= 0) c.parentNode.children.splice(prev, 1);
      }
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
      const list = listeners.get(type);
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
      return true;
    },
    matches(sel) { return matchesSelectorList(el, sel); },
    closest(sel) {
      for (let c = el; c; c = c.parentElement) if (matchesSelectorList(c, sel)) return c;
      return null;
    },
    querySelector(sel) { return queryAll(el, sel)[0] || null; },
    querySelectorAll(sel) { return queryAll(el, sel); },
    getElementById(id) { return queryAll(el, `#${id}`)[0] || null; },
    getBoundingClientRect() { return { left: 100, top: 100, right: 220, bottom: 132, width: 120, height: 32 }; },
  };
  return el;
}

function matchesSimple(el, part) {
  let s = part.trim();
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
      const body = s.slice(1, end);
      const eq = body.indexOf('=');
      if (eq < 0) {
        if (!el.hasAttribute(body.trim())) return false;
      } else {
        const k = body.slice(0, eq).trim();
        const v = body.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (el.getAttribute(k) !== v) return false;
      }
      s = s.slice(end + 1);
    } else if (s.startsWith(':last-child')) {
      const ps = el.parentNode?.children || [];
      if (ps[ps.length - 1] !== el) return false;
      s = s.slice(':last-child'.length);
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

function matchesSelectorList(el, sel) {
  return String(sel || '').split(',').some((one) => {
    const parts = one.trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return false;
    if (!matchesSimple(el, parts[parts.length - 1])) return false;
    let cur = el.parentElement;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      while (cur && !matchesSimple(cur, parts[i])) cur = cur.parentElement;
      if (!cur) return false;
      cur = cur.parentElement;
    }
    return true;
  });
}

function queryAll(root, sel) {
  const out = [];
  const walk = (n) => {
    for (const c of n.children || []) {
      if (matchesSelectorList(c, sel)) out.push(c);
      walk(c);
    }
  };
  walk(root);
  return out;
}

function mkDoc() {
  const docEl = mkEl('html', { 'data-ag-theme-id': 'borealis', 'data-ag-borealis-polarity': 'dark' });
  const body = mkEl('body', {}, null);
  docEl.appendChild(body);
  const doc = {
    documentElement: docEl,
    body,
    hidden: false,
    activeElement: body,
    createElement: (t) => mkEl(t, {}, doc),
    createElementNS: (_ns, t) => mkEl(t, {}, doc),
    createDocumentFragment: () => ({ isFrag: true, children: [], appendChild(c) { this.children.push(c); return c; } }),
    querySelector: (sel) => queryAll(docEl, sel)[0] || null,
    querySelectorAll: (sel) => queryAll(docEl, sel),
    getElementById: (id) => queryAll(docEl, `#${id}`)[0] || null,
    addEventListener() {},
    removeEventListener() {},
  };
  docEl.ownerDocument = doc;
  body.ownerDocument = doc;
  return doc;
}

test('DLC hygiene and size budgets hold for modified files', () => {
  const files = [
    'borealis-styles-composer.css',
    'borealis-prism-compat.js',
    'borealis-model-fiber.js',
    'borealis-model-picker.js',
    'borealis-home-popovers.js',
    'borealis-account-hero.js',
  ];
  for (const f of files) {
    const buf = readDlcBuf(f);
    const txt = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${f} exceeds 40,960 B (${buf.length} B)`);
    assert.ok(!/\bTH-\d+\b/.test(txt), `${f} contains uppercase internal codename`);
    if (f.endsWith('.css')) {
      assert.ok(!txt.includes(':has('), `${f} must not use :has(`);
      assert.ok(![...buf].some((b) => b > 127), `${f} must be pure ASCII`);
    } else {
      assert.ok(!/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(txt), `${f} must avoid HTML sinks`);
    }
  }
});

test('composer stacking fix removes card z-index trap and lifts composer via data-ag-br-pv-open', () => {
  const compCss = readDlc('borealis-styles-composer.css');
  const livingCss = readDlc('borealis-styles-living.css');

  // Base .surface-composer-card rule must override host Tailwind z-[1] with z-index:auto!important.
  assert.match(compCss, /\.surface-composer-card\{position:relative;z-index:auto!important;background:var\(--b-sf\)!important;/);
  assert.ok(!/\.surface-composer-card\{position:relative;z-index:1;/.test(compCss));

  // Lifting rule uses lightweight JS-synced attribute, never :has(, and covers composer, footer, and input-box.
  assert.ok(compCss.includes('.surface-composer[data-ag-br-pv-open="1"],.surface-composer[data-ag-br-pv-open="1"] .agy-composer-footer,[data-testid="agent-input-box"][data-ag-br-pv-open="1"]{z-index:9999!important}'));

  // Effort rail compact spacing activates only for 5-6 visible tiers, leaving hidden segments at padding:0.
  assert.ok(compCss.includes('.ag-br-mp-effort-stage[data-many="1"] .ag-br-mp-effort-seg:not([data-visible="false"]){padding:0 4px;font-size:11px}'));

  // Closed-state stacking hierarchy in living.css remains intact.
  assert.ok(livingCss.includes('[data-testid="conversation-view"] [data-testid="agent-input-box"]{position:relative;z-index:20}'));
  assert.ok(livingCss.includes('[data-testid="conversation-view"] .surface-composer{position:relative;z-index:25}'));
  assert.ok(livingCss.includes('button[data-testid="holiday-hat-button"],[data-testid="holiday-hat-party-burst"]){z-index:26}'));

  // Behavioral check: prism-compat stamps/clears data-ag-br-pv-open across open, close, and destroy.
  const doc = mkDoc();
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
  doc.body.appendChild(box);

  const win = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Promise, Date, Map, Set, JSON, RegExp, parseFloat,
    setTimeout: () => 1,
    clearTimeout() {},
  };
  win.window = win;
  vm.runInNewContext(readDlc('borealis-prism-compat.js'), win);
  const ctrl = win.__agPrismBorealisModules.createPrismCompatController(doc);

  ctrl.sync('dark', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(box.getAttribute('data-ag-br-pv-open'), null);

  pulse.setAttribute('data-pv-open', '1');
  ctrl.sync('dark', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), '1');
  assert.equal(box.getAttribute('data-ag-br-pv-open'), '1');

  pulse.removeAttribute('data-pv-open');
  ctrl.sync('dark', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(box.getAttribute('data-ag-br-pv-open'), null);

  pulse.setAttribute('data-pv-open', '1');
  ctrl.sync('dark', false);
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), '1');
  ctrl.destroy();
  assert.equal(sc.getAttribute('data-ag-br-pv-open'), null);
  assert.equal(box.getAttribute('data-ag-br-pv-open'), null);
});

test('model-fiber supports Ultra/Max ordering, brand guard, 90 elements, and distinct sub-variants', () => {
  const win = { window: null, Math, Number, String, Boolean, Array, Object, Map, Set, RegExp };
  win.window = win;
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), win);
  const mf = win.__agPrismBorealisModules.modelFiber;

  assert.deepEqual(Array.from(mf.EFFORT_ORDER), ['low', 'medium', 'high', 'xhigh', 'ultra', 'max']);
  assert.equal(mf.EFFORT_LABELS.ultra, 'Ultra');
  assert.equal(mf.EFFORT_LABELS.max, 'Max');

  // Brand-name anti-strip guard vs effort parsing.
  assert.equal(mf.parseEf('Gemini Ultra'), '');
  assert.equal(mf.stripEf('Gemini Ultra'), 'Gemini Ultra');
  assert.equal(mf.parseEf('Gemini 1.0 Ultra'), '');
  assert.equal(mf.stripEf('Gemini 1.0 Ultra'), 'Gemini 1.0 Ultra');
  assert.equal(mf.parseEf('Gemini Ultra (High)'), 'high');
  assert.equal(mf.stripEf('Gemini Ultra (High)'), 'Gemini Ultra');
  assert.equal(mf.parseEf('Gemini Ultra (Ultra)'), 'ultra');
  assert.equal(mf.stripEf('Gemini Ultra (Ultra)'), 'Gemini Ultra');
  assert.equal(mf.parseEf('Gemini 4 Carbon (Ultra)'), 'ultra');
  assert.equal(mf.stripEf('Gemini 4 Carbon (Ultra)'), 'Gemini 4 Carbon');
  assert.equal(mf.parseEf('Gemini 4 Carbon Ultra'), 'ultra');
  assert.equal(mf.stripEf('Gemini 4 Carbon Ultra'), 'Gemini 4 Carbon');
  assert.equal(mf.parseEf('Gemini 4 Carbon (Max)'), 'max');
  assert.equal(mf.stripEf('Gemini 4 Carbon (Max)'), 'Gemini 4 Carbon');

  // 90 chemical elements & canary/placeholder classification without swallowing partner models.
  for (const name of [
    'Gemini 5 Krypton (High)',
    'Xenon',
    'Osmium (Low)',
    'Gold',
    'Mercury',
    'Oganesson',
    'MODEL_PLACEHOLDER_M465',
    'Neon-S',
    'canary-build',
  ]) {
    const meta = mf.classifyModelMeta(name, false);
    assert.equal(meta.pool, 'gemini', `expected gemini pool for ${name}`);
    assert.equal(meta.icon, 'gemini', `expected gemini icon for ${name}`);
  }
  assert.equal(mf.classifyModelMeta('Claude Opus 4 (Max)', false).pool, 'partner');
  assert.equal(mf.classifyModelMeta('Claude Opus 4 (Max)', false).icon, 'claude');
  assert.equal(mf.classifyModelMeta('GPT-5 Iron (High)', false).pool, 'partner');
  assert.equal(mf.classifyModelMeta('GPT-5 Iron (High)', false).icon, 'gpt');

  // Word-boundary protection: unrelated words containing element substrings must stay 'other'.
  assert.equal(mf.classifyModelMeta('Continue Leader Model', false).pool, 'other');

  // normIdx must NOT collapse distinct sub-variants sharing one raw effortIndex bucket.
  const neonOpts = [
    { label: 'Gemini 4 Neon (Low)', modelId: 'neon-l' },
    { label: 'Gemini 4 Neon (Medium)', modelId: 'neon-m' },
    { label: 'Gemini 4 Neon (High)', modelId: 'neon-h' },
    { label: 'Gemini 4 Neon (XHigh)', modelId: 'neon-x' },
    { label: 'Gemini 4 Neon (Ultra)', modelId: 'neon-u' },
    { label: 'Gemini 4 Neon (Max)', modelId: 'neon-max' },
    { label: 'Neon-S (High)', modelId: 'neon-s-h' },
    { label: 'Neon V2 (High)', modelId: 'neon-v2-h' },
    { label: 'Gemini 5 Krypton (High)', modelId: 'krypton-h' },
    { label: 'MODEL_PLACEHOLDER_M465', modelId: 'm465' },
  ];
  const poisonedIdx = new Map([
    ['gemini 4 neon', new Map([
      ['low', neonOpts[0]],
      ['medium', neonOpts[1]],
      ['high', neonOpts[2]],
      ['xhigh', neonOpts[3]],
      ['ultra', neonOpts[4]],
      ['max', neonOpts[5]],
      ['high', neonOpts[6]],
    ])],
  ]);
  const trigger = {
    textContent: 'Neon-S (High)',
    __reactFiber$1: {
      memoizedProps: {
        value: { effortIndex: poisonedIdx, modelOptions: neonOpts },
        modelOptions: neonOpts,
        selectedModel: neonOpts[6],
        setIsOpen() {},
        setSelectedModel() {},
      },
      return: null,
    },
  };
  const ctx = mf.readRealHostModelContext(trigger, null);
  const cat = mf.buildCatalogFromFiber(ctx);
  const names = cat.models.map((m) => m.name);
  assert.ok(names.includes('Gemini 4 Neon'));
  assert.ok(names.includes('Neon-S'));
  assert.ok(names.includes('Neon V2'));
  assert.ok(names.includes('Gemini 5 Krypton'));
  assert.ok(names.includes('MODEL_PLACEHOLDER_M465'));
  assert.equal(names.length, 5);

  const neon = cat.models.find((m) => m.name === 'Gemini 4 Neon');
  assert.deepEqual(Array.from(neon.efforts), ['low', 'medium', 'high', 'xhigh', 'ultra', 'max']);

  const active = mf.matchActiveState(ctx, trigger, cat.models, cat.plannerFamilies);
  assert.equal(cat.models[active.idx].name, 'Neon-S');
  assert.equal(active.eff, 'high');
});

test('model-picker toggles data-many="1" only for 5-6 effort tiers', () => {
  const doc = mkDoc();
  const trig = doc.createElement('button');
  trig.setAttribute('data-testid', 'model-selector-trigger');
  trig.textContent = 'Gemini 4 Neon (High)';
  doc.body.appendChild(trig);

  const mkOpts = (count) => {
    const tiers = ['Low', 'Medium', 'High', 'XHigh', 'Ultra', 'Max'].slice(0, count);
    return tiers.map((t) => ({ label: `Gemini 4 Neon (${t})`, modelId: `n-${t.toLowerCase()}` }));
  };
  let opts = mkOpts(6);
  const attachFiber = (list) => {
    trig.__reactFiber$1 = {
      memoizedProps: {
        value: { effortIndex: new Map(), modelOptions: list },
        modelOptions: list,
        selectedModel: list[2],
        setIsOpen() {},
        setSelectedModel() {},
      },
      return: null,
    };
  };
  attachFiber(opts);

  const listeners = new Map();
  const win = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Map, Set, RegExp,
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
    removeEventListener(type, fn) { const l = listeners.get(type); if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
    getComputedStyle: () => ({ position: 'static', display: 'block', visibility: 'visible', opacity: '1' }),
    innerWidth: 1280,
    innerHeight: 800,
  };
  win.window = win;
  const clickTrig = () => {
    const ev = { type: 'click', target: trig, button: 0, composedPath: () => [trig, doc.body], preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
    for (const fn of [...(listeners.get('click') || [])]) fn(ev);
  };
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), win);
  vm.runInNewContext(readDlc('borealis-model-picker.js'), win);
  const mp = win.__agPrismBorealisModules.createModelPickerController();
  clickTrig();
  assert.equal(mp.isOpen(), true, 'model picker should open on trigger click');
  let stage = doc.querySelector('.ag-br-mp-effort-stage');
  assert.equal(stage.getAttribute('data-many'), '1');
  const segCount6 = doc.querySelectorAll('.ag-br-mp-effort-seg').filter((s) => s.getAttribute('data-visible') === 'true').length;
  assert.equal(segCount6, 6);
  mp.close();

  opts = mkOpts(4);
  attachFiber(opts);
  clickTrig();
  assert.equal(mp.isOpen(), true, 'model picker should reopen on trigger click');
  stage = doc.querySelector('.ag-br-mp-effort-stage');
  assert.equal(stage.getAttribute('data-many'), null);
  const segCount4 = doc.querySelectorAll('.ag-br-mp-effort-seg').filter((s) => s.getAttribute('data-visible') === 'true').length;
  assert.equal(segCount4, 4);
  mp.destroy();
});

test('quota subgrid contract stays intact and etaMs/expPct/paceTrend/pace forward silently without ~ETA surface clutter', () => {
  const doc = mkDoc();
  const futureIso = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
  const snap = {
    groups: [
      {
        id: 'gemini',
        name: 'Gemini',
        windows: {
          '5h': { remaining: 0.72, resetAt: futureIso, etaMs: null, expPct: 60, paceTrend: 'steady', pace: 'ok' },
          weekly: { remaining: 0.84, resetAt: futureIso, etaMs: 5400000, expPct: 50, paceTrend: 'fast', pace: 'tight' },
        },
      },
      {
        id: 'claude',
        name: 'Claude',
        windows: {
          '5h': { remaining: 0.65, resetAt: futureIso, etaMs: 5400000, expPct: null, paceTrend: 'slow', pace: 'ok' },
        },
      },
    ],
  };

  const win = {
    document: doc,
    Math, Number, String, Boolean, Array, Object, Promise, Date, Map, Set, JSON, RegExp, parseFloat,
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame() {},
    CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    dispatchEvent() {},
    __agPrismTelemetry: { getLatestSnapshot: () => snap },
  };
  win.window = win;
  vm.runInNewContext(readDlc('borealis-prism-compat.js'), win);

  // Verify injected pulse CSS preserves Prism host subgrid, .pv-qval alignment, .pv-qbar overflow:visible, and pace-trend marks.
  const pulse = doc.createElement('div');
  pulse.id = 'ag-prism-pulse-bar';
  const sr = doc.createElement('div');
  pulse.shadowRoot = sr;
  doc.body.appendChild(pulse);
  const compatCtrl = win.__agPrismBorealisModules.createPrismCompatController(doc);
  compatCtrl.sync('dark', false);
  const injectedCss = sr.querySelector('#ag-br-pulse-ceramic-css')?.textContent || '';
  assert.ok(injectedCss.includes('.pv-qbar') && injectedCss.includes('overflow:visible!important'));
  assert.ok(injectedCss.includes('.pv-qmark{') && injectedCss.includes('&[data-pace-trend="slow"]') && injectedCss.includes('&[data-pace-trend="fast"]'));
  assert.ok(!/\.pv-qrows\{[^}]*(?:display|grid-template-columns)/.test(injectedCss));
  assert.ok(!/\.pv-qrow\{[^}]*(?:display|grid-column|grid-template-columns)/.test(injectedCss));
  assert.ok(!/\.pv-qval\{[^}]*(?:justify-self|text-align|min-width)/.test(injectedCss));
  compatCtrl.destroy();

  // Verify pWin/sumPool forward etaMs/expPct/paceTrend/pace cleanly with steady -> on_track and null preservation.
  const live = win.__agPrismBorealisModules.prismCompat.readLiveQuotas(null);
  assert.equal(live.gemini.etaMs, null);
  assert.equal(live.gemini.expPct, 60);
  assert.equal(live.gemini.paceTrend, 'on_track');
  assert.equal(live.gemini.pace, 'ok');
  assert.equal(live.gemini.etaMsWeek, 5400000);
  assert.equal(live.gemini.expPctWeek, 50);
  assert.equal(live.gemini.paceTrendWeek, 'fast');
  assert.equal(live.partner.etaMs, 5400000);
  assert.equal(live.partner.expPct, null);
  assert.equal(live.partner.paceTrend, 'slow');

  // Verify home-popovers keeps compact surface labels clean of ~ETA and shows forecast ETA only in hover tooltip when etaMs > 0.
  const hostEl = doc.createElement('div');
  const qDock = doc.createElement('div');
  qDock.className = 'hv4-island-stack is-quotas';
  const cards = [];
  for (let i = 0; i < 2; i += 1) {
    const card = doc.createElement('div');
    card.className = 'hv4-island-card is-pool';
    for (const c of ['hv4-pool-name', 'hv4-pool-status', 'hv4-pool-reset-short', 'hv4-pool-win-tag', 'hv4-pool-hero-pct', 'hv4-m3e-wavy-bar', 'hv4-pool-week-label', 'hv4-pool-week-pct']) {
      const n = doc.createElement('div');
      n.className = c;
      card.appendChild(n);
    }
    qDock.appendChild(card);
    cards.push(card);
  }
  const tipEl = doc.createElement('div');
  tipEl.className = 'hv4-island-tooltip';
  for (const c of ['hv4-island-tooltip-title', 'hv4-island-tooltip-sub']) {
    const n = doc.createElement('div');
    n.className = c;
    tipEl.appendChild(n);
  }
  hostEl.appendChild(qDock);
  hostEl.appendChild(tipEl);
  doc.body.appendChild(hostEl);
  win.__agPrismBorealisFluidEngine = {
    createHomeV4StatsPopovers: () => ({ open() {}, destroy() {}, syncPosition() {}, getTopCenterAnchor: () => null }),
  };
  vm.runInNewContext(readDlc('borealis-home-popovers.js'), win);
  const hp = win.__agPrismBorealisModules.createHomeStatsPopoversController(doc, {
    hostEl,
    isReducedMotion: () => true,
  });
  assert.ok(hp, 'home stats popovers controller must initialize');
  hp.open('quotas');

  assert.equal(win.__agBrQuotaSnapshot.gemini.etaMs, null);
  assert.equal(win.__agBrQuotaSnapshot.gemini.paceTrend, 'on_track');
  assert.equal(win.__agBrQuotaSnapshot.partner.etaMs, 5400000);
  assert.equal(win.__agBrQuotaSnapshot.partner.expPct, null);

  assert.equal(cards[0].querySelector('.hv4-pool-hero-pct').textContent, '72%');
  assert.equal(cards[0].querySelector('.hv4-pool-week-pct').textContent, '84%');
  assert.ok(!cards[0].querySelector('.hv4-m3e-wavy-bar').getAttribute('aria-label').includes('预计耗尽'));
  assert.equal(cards[1].querySelector('.hv4-pool-hero-pct').textContent, '65%');
  assert.ok(!cards[1].querySelector('.hv4-pool-hero-pct').textContent.includes('~'));
  assert.ok(cards[1].querySelector('.hv4-m3e-wavy-bar').getAttribute('aria-label').includes('预计耗尽约 1h30m'));
  hp.destroy();

  // Verify account-hero sync renders live quota rows cleanly without ~ETA clutter, and classifies Krypton via modelFiber.
  win.HTMLElement = function HTMLElement() {};
  win.getComputedStyle = () => ({ position: 'static', display: 'block', visibility: 'visible', opacity: '1', overflowY: 'visible', flexGrow: '0' });
  win.addEventListener = () => {};
  win.removeEventListener = () => {};
  const dlg = doc.createElement('div');
  dlg.setAttribute('role', 'dialog');
  dlg.setAttribute('data-ag-cs-settings-dlg', '1');
  const mn = doc.createElement('main');
  mn.setAttribute('data-testid', 'settings-main-scroller');
  doc.head = doc.createElement('head');
  doc.documentElement.insertBefore(doc.head, doc.body);
  const box = doc.createElement('div');
  const h1 = doc.createElement('h1');
  h1.textContent = 'Account';
  const signOut = doc.createElement('button');
  signOut.textContent = 'Sign out';
  box.appendChild(h1);
  box.appendChild(signOut);
  mn.appendChild(box);
  dlg.appendChild(mn);
  doc.body.appendChild(dlg);
  win.__agPrismBorealisModules.userProfile = {
    getCachedStore: () => ({
      getState: () => ({
        userStatus: {
          cascadeModelConfigData: {
            clientModelConfigs: [
              { label: 'Gemini 5 Krypton (High)', quotaInfo: { remainingFraction: 0.72, resetTime: futureIso } },
              { label: 'Claude Sonnet 4', quotaInfo: { remainingFraction: 0.65, resetTime: futureIso } },
            ],
          },
        },
      }),
    }),
  };
  vm.runInNewContext(readDlc('borealis-model-fiber.js'), win);
  vm.runInNewContext(readDlc('borealis-account-hero.js'), win);
  const ah = win.__agPrismBorealisModules.createAccountHeroController(doc, {});
  ah.sync('dark', false);
  const qEl = doc.querySelector('#ag-br-account-quota');
  assert.ok(qEl, 'account quota panel should mount');
  const rpcts = qEl.querySelectorAll('.ag-br-aq-rpct').map((n) => n.textContent);
  assert.ok(rpcts.includes('72%'), `expected 72% in ${JSON.stringify(rpcts)}`);
  assert.ok(rpcts.includes('65%'), `expected 65% in ${JSON.stringify(rpcts)}`);
  assert.ok(!qEl.textContent.includes('~'), 'compact account quota text must not contain ~ETA');
  // Also test fallback readStoreQuotas (without __agBrQuotaSnapshot) classifies Krypton via modelFiber.
  delete win.__agBrQuotaSnapshot;
  win.__agPrismTelemetry = { getLatestSnapshot: () => ({ groups: [] }) };
  ah.sync('dark', false);
  const rpctsStore = qEl.querySelectorAll('.ag-br-aq-rpct').map((n) => n.textContent);
  assert.ok(rpctsStore.includes('72%'), `expected Krypton 72% from store fallback, got ${JSON.stringify(rpctsStore)}`);
  ah.destroy();
});

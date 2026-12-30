import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
// Keep self-contained so build/lab.mjs can execute this test file in an isolated temp workspace.
const WORKSPACE_FACTORIES = {
  'borealis-action-orb.js': 'borealis-orb-gestures.js',
  'borealis-ambient-stage.js': 'borealis-ambient-field.js',
  'borealis-conversation-fx.js': 'borealis-conversation-shapes.js',
  'borealis-swarm-glyphs.js': 'borealis-swarm-drawing.js',
  'borealis-session-masthead.js': 'borealis-masthead-fields.js',
  'borealis-workspace-fx.js': 'borealis-workspace-transitions.js',
  'borealis-client.js': 'borealis-client-bindings.js',
};
const readDlc = (name) => {
  const factory = WORKSPACE_FACTORIES[name];
  const factoryPath = factory ? path.join(DLC_DIR, factory) : '';
  if (factoryPath && fs.existsSync(factoryPath)) {
    return `${fs.readFileSync(factoryPath, 'utf8')}\n${fs.readFileSync(path.join(DLC_DIR, name), 'utf8')}`;
  }
  return fs.readFileSync(path.join(DLC_DIR, name), 'utf8');
};

function splitTop(str, sep) {
  const out = [];
  let depth = 0, quote = '', cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) { cur += ch; if (ch === quote && str[i - 1] !== '\\') quote = ''; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '[' || ch === '(') { depth += 1; cur += ch; continue; }
    if (ch === ']' || ch === ')') { depth = Math.max(0, depth - 1); cur += ch; continue; }
    if (depth === 0 && ch === sep) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  let rest = sel.trim();
  const notRe = /:not\(([^()]+)\)/g;
  const nots = [];
  rest = rest.replace(notRe, (_, inner) => { nots.push(inner); return ''; });
  for (const np of nots) if (matchSel(el, np)) return false;
  if (rest.includes(':focus-within') || rest.includes(':focus-visible')) return false;
  const attrRe = /\[([^\]=^$*]+)(?:([*^$])?=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?(?:\s+i)?\]/g;
  let m;
  while ((m = attrRe.exec(rest)) !== null) {
    const key = m[1].trim(), op = m[2] || '', val = m[3] ?? m[4] ?? m[5], ci = /\s+i\]$/.test(m[0]);
    if (val === undefined) { if (!el.hasAttribute(key)) return false; continue; }
    const got = el.getAttribute(key);
    if (got === null) return false;
    const a = ci ? got.toLowerCase() : got, b = ci ? val.toLowerCase() : val;
    if (op === '' && a !== b) return false;
    if (op === '^' && !a.startsWith(b)) return false;
    if (op === '$' && !a.endsWith(b)) return false;
    if (op === '*' && !a.includes(b)) return false;
  }
  rest = rest.replace(attrRe, '');
  const idM = /#([A-Za-z0-9_\\-]+)/.exec(rest);
  if (idM) {
    if (el.id !== idM[1].replace(/\\/g, '')) return false;
    rest = rest.replace(idM[0], '');
  }
  const clsRe = /\.([A-Za-z0-9_-]+)/g;
  while ((m = clsRe.exec(rest)) !== null) if (!el.classList.contains(m[1])) return false;
  rest = rest.replace(clsRe, '').trim();
  if (rest && rest !== '*' && el.tagName.toLowerCase() !== rest.toLowerCase()) return false;
  return true;
}

function matchChain(el, chain) {
  const tokens = chain.replace(/\s*>\s*/g, ' > ').trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return false;
  let idx = tokens.length - 1;
  if (!matchSimple(el, tokens[idx])) return false;
  idx -= 1;
  let cur = el;
  while (idx >= 0) {
    if (tokens[idx] === '>') {
      idx -= 1;
      cur = cur.parentElement;
      if (!cur || !matchSimple(cur, tokens[idx])) return false;
      idx -= 1;
      continue;
    }
    let found = null, p = cur.parentElement;
    while (p) { if (matchSimple(p, tokens[idx])) { found = p; break; } p = p.parentElement; }
    if (!found) return false;
    cur = found;
    idx -= 1;
  }
  return true;
}

function matchSel(el, selector) {
  if (!el || el.nodeType !== 1 || !selector) return false;
  for (const part of splitTop(selector, ',')) if (matchChain(el, part)) return true;
  return false;
}

class MiniStyle {
  constructor() {
    this._props = new Map();
    this.display = '';
    this.width = '';
    this.height = '';
    this.minHeight = '';
    this.containIntrinsicBlockSize = '';
    this._transform = '';
    this.transformWrites = 0;
  }
  get transform() { return this._transform; }
  set transform(v) { this._transform = String(v); this.transformWrites += 1; }
  setProperty(k, v) { this._props.set(String(k), String(v)); this[k] = String(v); }
  getPropertyValue(k) { return this._props.get(String(k)) || ''; }
  removeProperty(k) {
    this._props.delete(String(k));
    if (k === 'contain-intrinsic-block-size') this.containIntrinsicBlockSize = '';
    delete this[k];
  }
}

class MiniEl {
  constructor(tag, attrs = {}, doc = null) {
    this.nodeType = 1;
    this.tagName = String(tag).toUpperCase();
    this.ownerDocument = doc;
    this._attrs = new Map();
    this._listeners = new Map();
    this.children = [];
    this.parentElement = null;
    this.parentNode = null;
    this.hidden = false;
    this.disabled = false;
    this.style = new MiniStyle();
    this._text = '';
    this._rect = { left: 0, top: 0, width: 100, height: 40 };
    this._ctx2d = null;
    this._ctxGl = null;
    this.width = 0;
    this.height = 0;
    this.scrollTop = 0;
    this.clientHeight = 0;
    this.scrollHeight = 0;
    this.offsetHeight = 0;
    this.clientWidth = 0;
    this._onSetAttr = null;
    this._onClosest = null;
    this._onQsa = null;
    this.classList = {
      add: (...cs) => {
        const cur = new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean));
        for (const c of cs) if (c) cur.add(c);
        this.setAttribute('class', [...cur].join(' '));
      },
      remove: (...cs) => {
        const cur = new Set((this.getAttribute('class') || '').split(/\s+/).filter(Boolean));
        for (const c of cs) cur.delete(c);
        this.setAttribute('class', [...cur].join(' '));
      },
      contains: (c) => (this.getAttribute('class') || '').split(/\s+/).includes(c),
    };
    for (const [k, v] of Object.entries(attrs)) this.setAttribute(k, v);
  }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', String(v)); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', String(v)); }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get childNodes() { return this.children; }
  get childElementCount() { return this.children.length; }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument?.documentElement || cur === this.ownerDocument?.body) return true;
      cur = cur.parentElement;
    }
    return false;
  }
  get textContent() {
    return this.children.length === 0 ? this._text : this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) { this._text = String(v ?? ''); }
  setAttribute(k, v) {
    const key = String(k), val = String(v);
    this._attrs.set(key, val);
    this._onSetAttr?.(key, val);
  }
  getAttribute(k) { return this._attrs.has(String(k)) ? this._attrs.get(String(k)) : null; }
  hasAttribute(k) { return this._attrs.has(String(k)); }
  removeAttribute(k) { this._attrs.delete(String(k)); }
  appendChild(child) {
    if (!child) return child;
    if (child.parentElement) child.remove();
    child.parentElement = this;
    child.parentNode = this;
    child.ownerDocument = this.ownerDocument;
    this.children.push(child);
    return child;
  }
  insertBefore(child, ref) {
    if (!ref) return this.appendChild(child);
    if (child.parentElement) child.remove();
    child.parentElement = this;
    child.parentNode = this;
    child.ownerDocument = this.ownerDocument;
    const idx = this.children.indexOf(ref);
    if (idx >= 0) this.children.splice(idx, 0, child);
    else this.children.push(child);
    return child;
  }
  remove() {
    if (!this.parentElement) return;
    const arr = this.parentElement.children;
    const idx = arr.indexOf(this);
    if (idx >= 0) arr.splice(idx, 1);
    this.parentElement = null;
    this.parentNode = null;
  }
  contains(other) {
    let cur = other;
    while (cur) { if (cur === this) return true; cur = cur.parentElement; }
    return false;
  }
  matches(sel) { return matchSel(this, sel); }
  closest(sel) {
    this._onClosest?.(sel);
    let cur = this;
    while (cur) { if (matchSel(cur, sel)) return cur; cur = cur.parentElement; }
    return null;
  }
  querySelectorAll(sel) {
    this._onQsa?.(sel);
    const out = [];
    const walk = (n) => {
      for (const c of n.children) { if (matchSel(c, sel)) out.push(c); walk(c); }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(ev, fn) {
    if (!this._listeners.has(ev)) this._listeners.set(ev, new Set());
    this._listeners.get(ev).add(fn);
  }
  removeEventListener(ev, fn) { this._listeners.get(ev)?.delete(fn); }
  dispatchEvent(ev) {
    const set = this._listeners.get(ev.type);
    if (set) for (const fn of [...set]) fn(ev);
    return true;
  }
  getBoundingClientRect() { return { ...this._rect }; }
  getAnimations() { return []; }
  getContext(type) {
    if (type === '2d') return this._ctx2d;
    if (type === 'webgl2') return this._ctxGl;
    return null;
  }
  click() {}
  focus() {}
}

function makeMiniDoc({ onCreateCanvas } = {}) {
  const doc = {
    hidden: false,
    visibilityState: 'visible',
    activeElement: null,
    _listeners: new Map(),
    createElement(tag) {
      const el = new MiniEl(tag, {}, doc);
      if (String(tag).toLowerCase() === 'canvas' && onCreateCanvas) onCreateCanvas(el);
      return el;
    },
    createElementNS(_ns, tag) { return new MiniEl(tag, {}, doc); },
    querySelector(sel) { return doc.documentElement.querySelector(sel); },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    addEventListener(ev, fn) {
      if (!doc._listeners.has(ev)) doc._listeners.set(ev, new Set());
      doc._listeners.get(ev).add(fn);
    },
    removeEventListener(ev, fn) { doc._listeners.get(ev)?.delete(fn); },
    dispatchEvent(ev) {
      const set = doc._listeners.get(ev.type);
      if (set) for (const fn of [...set]) fn(ev);
      return true;
    },
  };
  doc.documentElement = new MiniEl('html', {}, doc);
  doc.head = new MiniEl('head', {}, doc);
  doc.body = new MiniEl('body', {}, doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  return doc;
}

function makeMock2d() {
  const stats = { clearRect: 0, fill: 0, stroke: 0, drawImage: 0, arc: 0 };
  return {
    stats,
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: 'butt',
    setTransform() {},
    clearRect() { stats.clearRect += 1; },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() { stats.arc += 1; },
    ellipse() {},
    fill() { stats.fill += 1; },
    fillRect() {},
    stroke() { stats.stroke += 1; },
    drawImage() { stats.drawImage += 1; },
  };
}

function makeMockGl() {
  let draws = 0;
  let nextLoc = 1;
  return {
    get drawCalls() { return draws; },
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    DEPTH_TEST: 5, BLEND: 6, COLOR_BUFFER_BIT: 7, TRIANGLES: 8,
    createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true, deleteShader() {},
    createProgram: () => ({}), attachShader() {}, linkProgram() {}, getProgramParameter: () => true, deleteProgram() {},
    useProgram() {}, disable() {}, createVertexArray: () => ({}), bindVertexArray() {},
    getUniformLocation: () => nextLoc++, viewport() {}, uniform1f() {}, uniform2f() {}, uniform3fv() {},
    clearColor() {}, clear() {}, drawArrays() { draws += 1; }, getError: () => 0,
    getExtension: () => ({ loseContext() {} }),
  };
}

function makeClockWin(doc, extra = {}) {
  let now = extra.now ?? 2000;
  let nextRaf = 1, nextTmr = 1;
  const rafs = new Map(), tmrs = new Map(), winListeners = new Map();
  const win = {
    document: doc,
    devicePixelRatio: 2,
    performance: { now: () => now },
    Date: class FakeDate extends Date { static now() { return now; } },
    requestAnimationFrame(fn) { const id = nextRaf++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms) { const id = nextTmr++; tmrs.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { tmrs.delete(id); },
    addEventListener(ev, fn) {
      if (!winListeners.has(ev)) winListeners.set(ev, new Set());
      winListeners.get(ev).add(fn);
    },
    removeEventListener(ev, fn) { winListeners.get(ev)?.delete(fn); },
    dispatchEvent(ev) {
      const set = winListeners.get(ev.type);
      if (set) for (const fn of [...set]) fn(ev);
      return true;
    },
    matchMedia: () => ({ matches: false }),
    ...extra,
  };
  win.window = win;
  win.globalThis = win;
  const stepRaf = (stepMs, count = 1) => {
    for (let i = 0; i < count; i += 1) {
      now += stepMs;
      const batch = [...rafs.entries()];
      rafs.clear();
      for (const [, fn] of batch) fn(now);
    }
  };
  const advanceTimers = (ms) => {
    now += ms;
    const due = [...tmrs.entries()].filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at);
    for (const [id, t] of due) {
      if (!tmrs.has(id)) continue;
      tmrs.delete(id);
      t.fn();
    }
  };
  return { win, rafs, tmrs, winListeners, stepRaf, advanceTimers, getNow: () => now };
}

test('ambient-stage paces dots & wave to <= 65 FPS on 300Hz (<= 33 FPS in eco) and throttles data-dot-parallax writes', () => {
  let dotCtx = null, dotCanvas = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) { cv._ctx2d = makeMock2d(); dotCtx = cv._ctx2d; dotCanvas = cv; },
  });
  doc.documentElement.setAttribute('data-ag-br-view', 'workspace');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  cv._rect = { left: 0, top: 0, width: 1200, height: 800 };
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  vp.scrollTop = 0;
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  const env = makeClockWin(doc);
  vm.runInNewContext(readDlc('borealis-ambient-stage.js'), env.win, { filename: 'borealis-ambient-stage.js' });
  const stage = env.win.__agPrismBorealisModules.ambientStage.create({
    doc, root: env.win, preset: 'terracotta', polarity: 'dark', motionLevel: 'ultra',
  });
  stage.reconcile();
  env.stepRaf(16.67, 2); // initial paint

  let parAttrWrites = 0;
  dotCanvas._onSetAttr = (k) => { if (k === 'data-dot-parallax') parAttrWrites += 1; };

  // 1) Active scroll at 300Hz (300 frames over 1s) without hover: paced <= 65 canvas redraws, throttled parallax attr writes
  dotCtx.stats.clearRect = 0;
  dotCtx.stats.stroke = 0;
  for (let i = 1; i <= 150; i += 1) {
    vp.scrollTop = i * 4;
    vp.dispatchEvent({ type: 'scroll' });
    env.stepRaf(3.333, 1);
  }
  assert.ok(dotCtx.stats.clearRect >= 25 && dotCtx.stats.clearRect <= 34, `500ms at 300Hz scroll must pace dots to ~60fps (got ${dotCtx.stats.clearRect} draws)`);
  assert.equal(dotCtx.stats.stroke, 0, 'unhovered scroll fast-path must skip near-dot bucket strokes');
  assert.ok(parAttrWrites <= 4, `data-dot-parallax must be throttled during 500ms scroll (got ${parAttrWrites} writes)`);

  // Flush final paced scroll frame, then settle scroll -> final parallax attribute syncs cleanly
  env.stepRaf(16.67, 1);
  env.advanceTimers(200);
  assert.equal(dotCanvas.getAttribute('data-dot-parallax'), String(Math.round(vp.scrollTop * 0.25 * 10) / 10));

  // 2) Hovering dots at 300Hz (1s = 300 ticks) caps redraws to <= 65 FPS (not 300!)
  dotCtx.stats.clearRect = 0;
  for (let i = 0; i < 300; i += 1) {
    cv.dispatchEvent({ type: 'pointermove', clientX: 400 + (i % 60), clientY: 300 });
    env.stepRaf(3.333, 1);
  }
  assert.ok(dotCtx.stats.clearRect >= 50 && dotCtx.stats.clearRect <= 65, `300Hz hovered dots must pace to ~60fps (got ${dotCtx.stats.clearRect})`);
  cv.dispatchEvent({ type: 'pointerleave' });
  env.stepRaf(25, 120);

  // 3) Wave animation at 300Hz (1s = 300 ticks) caps SVG transform writes to <= 65 FPS, and <= 33 FPS in battery/eco
  const backSvg = doc.querySelector('.ag-br-ambient-wave.is-back');
  stage.setRunning(true);
  backSvg.style.transformWrites = 0;
  env.stepRaf(3.333, 300);
  assert.ok(backSvg.style.transformWrites >= 50 && backSvg.style.transformWrites <= 65, `300Hz wave must pace to ~60fps (got ${backSvg.style.transformWrites})`);

  doc.documentElement.setAttribute('data-ag-br-battery', 'on');
  backSvg.style.transformWrites = 0;
  env.stepRaf(3.333, 300);
  assert.ok(backSvg.style.transformWrites >= 25 && backSvg.style.transformWrites <= 34, `battery/eco wave must pace to ~30fps (got ${backSvg.style.transformWrites})`);

  stage.destroy();
});

test('action-orb coalesces rapid input events via rAF, skips non-composer input, and cuts rAF detSt polling while bus streams', () => {
  const gl = makeMockGl();
  let slot2d = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) {
      cv._ctxGl = gl;
      cv._ctx2d = makeMock2d();
      if (!slot2d) slot2d = cv._ctx2d;
    },
  });
  const box = new MiniEl('div', { 'data-testid': 'agent-input-box' }, doc);
  const editor = new MiniEl('textarea', {}, doc);
  const actions = new MiniEl('div', {}, doc);
  const sendBtn = new MiniEl('button', { 'data-testid': 'send-button' }, doc);
  actions.appendChild(sendBtn);
  box.appendChild(editor);
  box.appendChild(actions);
  const unrelatedInput = new MiniEl('input', { type: 'search' }, doc);
  doc.body.appendChild(box);
  doc.body.appendChild(unrelatedInput);

  let busStreaming = false;
  const env = makeClockWin(doc, {
    __agPrismDomBus: { isStreaming: () => busStreaming },
  });
  vm.runInNewContext(readDlc('borealis-action-orb.js'), env.win, { filename: 'borealis-action-orb.js' });
  const ctrl = env.win.__agPrismBorealisModules.createActionOrbController({
    isReducedMotion: () => false,
    isSuspended: () => false,
    getPreset: () => 'terracotta',
    getPolarity: () => 'dark',
    triggerSendRipple() {},
  });
  ctrl.syncDom();

  // 1) Rapid keystrokes inside composer coalesce to 0 synchronous WebGL draws and 1 rAF draw
  const drawsBefore = ctrl.getStateSummary().drawCount;
  const glBefore = gl.drawCalls;
  for (let i = 0; i < 8; i += 1) {
    editor.value = 'hello'.slice(0, i + 1);
    doc.dispatchEvent({ type: 'input', target: editor });
  }
  assert.equal(ctrl.getStateSummary().drawCount, drawsBefore, 'input event handler must NOT synchronously invoke WebGL draw');
  assert.equal(gl.drawCalls, glBefore, 'input event handler must NOT execute synchronous gl.drawArrays');
  env.stepRaf(16, 1);
  assert.equal(ctrl.getStateSummary().drawCount, drawsBefore + 1, 'coalesced rAF runs exactly once for 8 keystrokes');
  assert.equal(ctrl.getStateSummary().states[0], 'ready');

  // 2) Typing in unrelated input outside composer schedules 0 rAF / 0 syncDom
  const rafsBefore = env.rafs.size;
  const drawsBeforeUnrel = ctrl.getStateSummary().drawCount;
  doc.dispatchEvent({ type: 'input', target: unrelatedInput });
  assert.equal(env.rafs.size, rafsBefore, 'non-composer input must not schedule orb rAF');
  assert.equal(ctrl.getStateSummary().drawCount, drawsBeforeUnrel);

  // 3) While DOM bus confirms active streaming, rAF detSt DOM scan skips 180ms polling (runs <= 1 time over 900ms)
  const cancelBtn = new MiniEl('button', { 'data-testid': 'input-cancel-button' }, doc);
  actions.appendChild(cancelBtn);
  editor.value = '';
  busStreaming = true;
  ctrl.syncDom();
  assert.equal(ctrl.getStateSummary().states[0], 'running');

  let boxQsaCount = 0;
  box._onQsa = () => { boxQsaCount += 1; };
  env.stepRaf(16.67, 50); // ~833ms (< 1000ms fallback interval)
  assert.equal(boxQsaCount, 0, `while bus.isStreaming() stays true, 833ms of rAF must perform 0 detSt DOM scans (got ${boxQsaCount})`);

  // Flipping bus streaming to false triggers immediate detSt on next rAF
  cancelBtn.remove();
  busStreaming = false;
  env.stepRaf(16.67, 1);
  assert.equal(ctrl.getStateSummary().states[0], 'settling', 'bus streaming false must immediately trigger detSt transition');

  ctrl.destroy();
});

test('conversation-fx syncFloat preserves native loading="lazy" and decoding="async" on conversation images', () => {
  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const pill = new MiniEl('div', { class: 'inline-pill' }, doc);
  const img1 = new MiniEl('img', { loading: 'lazy', decoding: 'async' }, doc);
  img1.loading = 'lazy';
  img1.decoding = 'async';
  let decodeCalls = 0;
  img1.decode = () => { decodeCalls += 1; return Promise.resolve(); };
  pill.appendChild(img1);

  const swarmBtn = new MiniEl('button', { title: 'Swarm' }, doc);
  const img2 = new MiniEl('img', { loading: 'lazy', decoding: 'async' }, doc);
  img2.loading = 'lazy';
  img2.decoding = 'async';
  img2.decode = () => { decodeCalls += 1; return Promise.resolve(); };
  swarmBtn.appendChild(img2);

  cv.appendChild(pill);
  cv.appendChild(swarmBtn);
  doc.body.appendChild(cv);

  const env = makeClockWin(doc);
  vm.runInNewContext(readDlc('borealis-conversation-fx.js'), env.win, { filename: 'borealis-conversation-fx.js' });
  const fx = env.win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);

  assert.equal(img1.loading, 'lazy', 'inline-pill img must stay loading="lazy"');
  assert.equal(img1.decoding, 'async', 'inline-pill img must stay decoding="async"');
  assert.equal(img1.getAttribute('loading'), 'lazy');
  assert.equal(img2.loading, 'lazy', 'Swarm button img must stay loading="lazy"');
  assert.equal(img2.decoding, 'async', 'Swarm button img must stay decoding="async"');
  assert.equal(decodeCalls, 0, 'syncFloat must never force synchronous decode()');
  fx.destroy();
});

test('swarm-glyphs paintWavy caches rail width on register and updates via ResizeObserver with 0 layout reads per 60fps frame', () => {
  const doc = makeMiniDoc();
  let roCb = null;
  const roObserved = new Set();
  class FakeRO {
    constructor(cb) { roCb = cb; }
    observe(el) { roObserved.add(el); }
    unobserve(el) { roObserved.delete(el); }
    disconnect() { roObserved.clear(); }
  }
  const env = makeClockWin(doc, { ResizeObserver: FakeRO });
  vm.runInNewContext(readDlc('borealis-swarm-glyphs.js'), env.win, { filename: 'borealis-swarm-glyphs.js' });
  const sm = env.win.__agPrismBorealisModules.stepMorph;

  const rail = new MiniEl('div', { class: 'v4-wavy-rail' }, doc);
  let cwReads = 0, gbcrReads = 0, widthVal = 220;
  Object.defineProperty(rail, 'clientWidth', {
    get() { cwReads += 1; return widthVal; },
    configurable: true,
  });
  rail.getBoundingClientRect = () => { gbcrReads += 1; return { width: widthVal, height: 12 }; };

  const svg = new MiniEl('svg', {}, doc);
  const act = new MiniEl('path', {}, doc);
  const trk = new MiniEl('path', {}, doc);
  svg.appendChild(trk);
  svg.appendChild(act);
  rail.appendChild(svg);
  doc.body.appendChild(rail);

  assert.equal(sm.registerWavy('w-cache', rail, svg, act, trk, doc), true);
  assert.equal(svg.getAttribute('width'), '220');
  assert.equal(roObserved.has(rail), true, 'ResizeObserver must observe wavy rail');
  assert.equal(cwReads, 1, 'initial registerWavy measures clientWidth once');

  // Run 60 animation frames: ZERO clientWidth or getBoundingClientRect calls
  cwReads = 0;
  gbcrReads = 0;
  for (let i = 1; i <= 60; i += 1) sm.stepFrame(2000 + i * 20);
  assert.equal(cwReads, 0, '60fps paintWavy loop must trigger 0 clientWidth reads');
  assert.equal(gbcrReads, 0, '60fps paintWavy loop must trigger 0 getBoundingClientRect calls');

  // ResizeObserver updates width without reading clientWidth/gBCR
  roCb([{ target: rail, contentRect: { width: 164 } }]);
  sm.stepFrame(3400);
  assert.equal(svg.getAttribute('width'), '164', 'ResizeObserver must update cached wavy width');
  assert.equal(svg.getAttribute('viewBox'), '0 -2.5 164 12');
  assert.equal(cwReads, 0);
  assert.equal(gbcrReads, 0);

  sm.unregisterWavy('w-cache');
  assert.equal(roObserved.has(rail), false, 'unregisterWavy must unobserve rail from ResizeObserver');
  sm.destroy();
});

test('session-masthead ensureCvIo batches all DOM reads before any DOM writes (zero mid-loop forced layout)', () => {
  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  const inn = new MiniEl('div', {}, doc);
  const floor = new MiniEl('div', {}, doc);
  const list = new MiniEl('div', { class: 'gap-y-3' }, doc);
  const ops = [];

  const turns = [];
  for (let i = 0; i < 14; i += 1) {
    const t = new MiniEl('div', { class: 'flex items-start' }, doc);
    let oh = 180 + i * 10;
    Object.defineProperty(t, 'offsetHeight', {
      get() { ops.push('R:offsetHeight'); return oh; },
      set(v) { oh = v; },
      configurable: true,
    });
    const origSetProp = t.style.setProperty.bind(t.style);
    t.style.setProperty = (k, v) => { ops.push('W:style'); return origSetProp(k, v); };
    const origAdd = t.classList.add.bind(t.classList);
    t.classList.add = (...cs) => { ops.push('W:classAdd'); return origAdd(...cs); };
    const origRem = t.classList.remove.bind(t.classList);
    t.classList.remove = (...cs) => { ops.push('W:classRem'); return origRem(...cs); };
    list.appendChild(t);
    turns.push(t);
  }
  const msg = new MiniEl('div', { 'data-testid': 'planner-response-text' }, doc);
  turns[13].appendChild(msg);
  floor.appendChild(list);
  inn.appendChild(floor);
  vp.appendChild(inn);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  let stVal = 2400, shVal = 3000, chVal = 600;
  Object.defineProperty(vp, 'scrollTop', {
    get() { ops.push('R:vpScrollTop'); return stVal; },
    set(v) { ops.push('W:vpScrollTop'); stVal = v; },
    configurable: true,
  });
  Object.defineProperty(vp, 'scrollHeight', {
    get() { ops.push('R:vpScrollHeight'); return shVal; },
    set(v) { shVal = v; },
    configurable: true,
  });
  Object.defineProperty(vp, 'clientHeight', {
    get() { ops.push('R:vpClientHeight'); return chVal; },
    set(v) { chVal = v; },
    configurable: true,
  });

  let ioCb = null;
  class FakeIO {
    constructor(cb) { ioCb = cb; }
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  const env = makeClockWin(doc, { now: 1000, IntersectionObserver: FakeIO });
  vm.runInNewContext(readDlc('borealis-session-masthead.js'), env.win, { filename: 'borealis-session-masthead.js' });
  const ctrl = env.win.__agPrismBorealisModules.createSessionMastheadController(doc);
  ctrl.sync('dark', true);
  env.advanceTimers(500); // past settle window

  ops.length = 0;
  // Mixed batch: entering turn (bh=220), leaving turn needing offsetHeight fallback (bh=0),
  // another leaving turn (bh=260), and another leaving turn needing offsetHeight fallback (bh=0)
  ioCb([
    { target: turns[0], isIntersecting: true, boundingClientRect: { height: 220 } },
    { target: turns[1], isIntersecting: false, boundingClientRect: { height: 0 } },
    { target: turns[2], isIntersecting: false, boundingClientRect: { height: 260 } },
    { target: turns[3], isIntersecting: false, boundingClientRect: { height: 0 } },
  ]);

  // All offsetHeight reads and initial vpPos reads must happen strictly BEFORE the first style/class write
  const firstWriteIdx = ops.findIndex((o) => o.startsWith('W:'));
  const lastOffsetReadIdx = ops.lastIndexOf('R:offsetHeight');
  assert.ok(firstWriteIdx > 0, `expected reads before writes, got ops=${JSON.stringify(ops)}`);
  assert.ok(lastOffsetReadIdx >= 0 && lastOffsetReadIdx < firstWriteIdx, `offsetHeight read must precede all DOM writes, got ops=${JSON.stringify(ops)}`);
  assert.equal(turns[1].classList.contains('ag-br-turn-cv'), true);
  assert.equal(turns[2].classList.contains('ag-br-turn-cv'), true);
  assert.equal(turns[3].classList.contains('ag-br-turn-cv'), true);
  assert.equal(turns[0].classList.contains('ag-br-turn-cv'), false);

  ctrl.destroy();
});

test('workspace-fx fast-bails global pointermove/pointerenter with 0 closest() scans outside magnetic targets while keeping magnetic tilt intact', () => {
  const doc = makeMiniDoc();
  const prose = new MiniEl('p', {}, doc);
  const plainBtn = new MiniEl('button', {}, doc);
  const orbSlot = new MiniEl('div', { class: 'ag-br-orb-slot' }, doc);
  orbSlot._rect = { left: 100, top: 200, width: 54, height: 38 };
  const orbBtn = new MiniEl('button', { class: 'ag-br-orb-btn' }, doc);
  const orbIcon = new MiniEl('svg', {}, doc);
  orbBtn.appendChild(orbIcon);
  orbSlot.appendChild(orbBtn);
  doc.body.appendChild(prose);
  doc.body.appendChild(plainBtn);
  doc.body.appendChild(orbSlot);

  let closestCalls = 0;
  for (const el of [prose, plainBtn, orbSlot, orbBtn, orbIcon]) {
    el._onClosest = () => { closestCalls += 1; };
  }

  const env = makeClockWin(doc);
  vm.runInNewContext(readDlc('borealis-workspace-fx.js'), env.win, { filename: 'borealis-workspace-fx.js' });
  const ctrl = env.win.__agPrismBorealisModules.createWorkspaceFxController();

  // 1) Moving and entering across non-magnetic elements performs 0 closest() scans
  for (let i = 0; i < 40; i += 1) {
    doc.dispatchEvent({ type: 'pointerenter', target: i % 2 ? prose : plainBtn });
    doc.dispatchEvent({ type: 'pointermove', target: i % 2 ? prose : plainBtn, clientX: i * 3, clientY: i * 2 });
  }
  assert.equal(closestCalls, 0, `pointerenter/pointermove on non-magnetic nodes must run 0 closest() scans (got ${closestCalls})`);

  // 2) Entering magnetic slot + moving over child icon paints magnetic offset via rAF with 0 closest() scans
  doc.dispatchEvent({ type: 'pointerenter', target: orbSlot });
  doc.dispatchEvent({ type: 'pointermove', target: orbIcon, clientX: 154, clientY: 238 });
  env.stepRaf(16, 1);
  assert.equal(closestCalls, 0, 'magnetic tracking over .ag-br-orb-slot must require 0 closest() scans');
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-x'), '3.50px');
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-y'), '3.50px');

  // Leaving a child node inside orbSlot must NOT kill magnetic state
  doc.dispatchEvent({ type: 'pointerleave', target: orbIcon });
  doc.dispatchEvent({ type: 'pointermove', target: orbBtn, clientX: 100, clientY: 200 });
  env.stepRaf(16, 1);
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-x'), '-3.50px');
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-y'), '-3.50px');

  // Leaving orbSlot itself clears magnetic CSS custom properties cleanly
  doc.dispatchEvent({ type: 'pointerleave', target: orbSlot });
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-x'), '');
  assert.equal(orbSlot.style.getPropertyValue('--ag-br-mag-y'), '');

  // Moving on prose after leaving clears cleanly with 0 closest() calls
  doc.dispatchEvent({ type: 'pointermove', target: prose, clientX: 10, clientY: 10 });
  assert.equal(closestCalls, 0);

  ctrl.destroy();
});

test('A-2: client + ambient-stage rebind scroll parallax when autoscroll-viewport is replaced inside persistent conversation-view', () => {
  let dotCanvas = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) { cv._ctx2d = makeMock2d(); dotCanvas = cv; },
  });
  doc.documentElement.setAttribute('data-ag-br-view', 'workspace');
  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  cv._rect = { left: 0, top: 0, width: 1200, height: 800 };
  const vp1 = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  vp1.scrollTop = 0;
  cv.appendChild(vp1);
  doc.body.appendChild(cv);

  const env = makeClockWin(doc);
  const obsEntries = [];
  env.win.MutationObserver = class {
    constructor(cb) { this.cb = cb; this.targets = []; obsEntries.push(this); }
    observe(t) { this.targets.push(t); }
    disconnect() {}
  };
  env.win.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  env.win.setInterval = () => 1;
  env.win.clearInterval = () => {};
  env.win.dispatchEvent = () => {};

  const ctx = vm.createContext(env.win);
  vm.runInContext(readDlc('borealis-bus-router.js'), ctx, { filename: 'borealis-bus-router.js' });
  vm.runInContext(readDlc('borealis-ambient-stage.js'), ctx, { filename: 'borealis-ambient-stage.js' });
  vm.runInContext(readDlc('borealis-client.js'), ctx, { filename: 'borealis-client.js' });

  const api = env.win.__agPrismBorealis;
  api.init({ themeOverride: 'dark', borealisHomePreset: 'deep_night', motionLevel: 'ultra', targetFps: 'native', cssText: '/*base*/' });
  env.stepRaf(16.67, 2);

  // Initial viewport scroll drives parallax
  vp1.scrollTop = 400;
  vp1.dispatchEvent({ type: 'scroll' });
  env.stepRaf(16.67, 2);
  assert.equal(api.getDebugState().ambientStage.dotParallaxY, 100);
  env.advanceTimers(200);

  // Replace direct child autoscroll-viewport while conversation-view stays connected
  const bodyObs = obsEntries.find((o) => o.targets.includes(doc.body));
  assert.ok(bodyObs, 'client body MutationObserver must exist');
  vp1.remove();
  const vp2 = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  vp2.scrollTop = 0;
  cv.appendChild(vp2);
  bodyObs.cb([{ type: 'childList', target: cv, addedNodes: [vp2], removedNodes: [vp1] }]);
  env.advanceTimers(200);
  env.stepRaf(16.67, 2);

  vp2.scrollTop = 240;
  vp2.dispatchEvent({ type: 'scroll' });
  env.stepRaf(16.67, 2);
  assert.equal(api.getDebugState().ambientStage.dotParallaxY, 60, 'replaced direct autoscroll-viewport must rebind scroll parallax');
  env.advanceTimers(200);

  // Replace via nested wrapper <div> containing new autoscroll-viewport
  vp2.remove();
  const wrap = new MiniEl('div', { class: 'conv-wrap' }, doc);
  const vp3 = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  vp3.scrollTop = 0;
  wrap.appendChild(vp3);
  cv.appendChild(wrap);
  bodyObs.cb([{ type: 'childList', target: cv, addedNodes: [wrap], removedNodes: [vp2] }]);
  env.advanceTimers(200);
  env.stepRaf(16.67, 2);

  vp3.scrollTop = 160;
  vp3.dispatchEvent({ type: 'scroll' });
  env.stepRaf(16.67, 2);
  assert.equal(api.getDebugState().ambientStage.dotParallaxY, 40, 'wrapper-nested autoscroll-viewport replacement must rebind scroll parallax');
  assert.ok(dotCanvas, 'ambient dot canvas mounted');
  api.destroy();
});

test('A-3: ambient-stage paces accurately on 75Hz/90Hz/144Hz for native, 60fps, 120fps, and battery 30fps without halving', () => {
  let dotCtx = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) { cv._ctx2d = makeMock2d(); dotCtx = cv._ctx2d; },
  });
  doc.documentElement.setAttribute('data-ag-br-view', 'workspace');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  cv._rect = { left: 0, top: 0, width: 1200, height: 800 };
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  const env = makeClockWin(doc);
  vm.runInNewContext(readDlc('borealis-ambient-stage.js'), env.win, { filename: 'borealis-ambient-stage.js' });
  const stage = env.win.__agPrismBorealisModules.ambientStage.create({
    doc, root: env.win, preset: 'terracotta', polarity: 'dark', motionLevel: 'ultra',
  });
  stage.reconcile();
  env.stepRaf(16.67, 2);

  const backSvg = doc.querySelector('.ag-br-ambient-wave.is-back');
  stage.setRunning(true);

  const measureWave = (hz, targetFps, batteryOn = false) => {
    if (batteryOn) doc.documentElement.setAttribute('data-ag-br-battery', 'on');
    else doc.documentElement.removeAttribute('data-ag-br-battery');
    stage.sync({ motionLevel: 'ultra', polarity: 'dark', preset: 'terracotta', targetFps, running: true });
    const stepMs = 1000 / hz;
    env.stepRaf(stepMs, 5); // warm up
    backSvg.style.transformWrites = 0;
    env.stepRaf(stepMs, hz); // 1 full second
    return backSvg.style.transformWrites;
  };

  const measureDots = (hz, targetFps, batteryOn = false) => {
    if (batteryOn) doc.documentElement.setAttribute('data-ag-br-battery', 'on');
    else doc.documentElement.removeAttribute('data-ag-br-battery');
    stage.sync({ motionLevel: 'ultra', polarity: 'dark', preset: 'terracotta', targetFps, running: false });
    const stepMs = 1000 / hz;
    for (let i = 0; i < 5; i += 1) {
      cv.dispatchEvent({ type: 'pointermove', clientX: 420 + (i % 40), clientY: 300 });
      env.stepRaf(stepMs, 1);
    }
    dotCtx.stats.clearRect = 0;
    for (let i = 0; i < hz; i += 1) {
      cv.dispatchEvent({ type: 'pointermove', clientX: 420 + (i % 80), clientY: 300 });
      env.stepRaf(stepMs, 1);
    }
    return dotCtx.stats.clearRect;
  };

  // 1) targetFps='native' passes full native refresh rate through on 75Hz/90Hz/144Hz
  for (const hz of [60, 75, 90, 120, 144, 300]) {
    const w = measureWave(hz, 'native');
    assert.ok(w >= hz - 1 && w <= hz, `native wave at ${hz}Hz must run full refresh (got ${w})`);
    const d = measureDots(hz, 'native');
    console.log('Borealis simulation', hz, w, d);
    assert.ok(d >= hz - 1 && d <= hz, `native dots at ${hz}Hz must run full refresh (got ${d})`);
  }

  // 2) targetFps='60' stays steady near 60fps on 75Hz/90Hz/144Hz (NEVER halves to 37.5/45/48fps)
  for (const hz of [75, 90, 144]) {
    const w = measureWave(hz, '60');
    assert.ok(w >= 58 && w <= 62, `60fps wave at ${hz}Hz must pace near 60fps (got ${w})`);
    const d = measureDots(hz, '60');
    assert.ok(d >= 58 && d <= 62, `60fps dots at ${hz}Hz must pace near 60fps (got ${d})`);
  }

  // 3) targetFps='120' on 144Hz paces near 120fps (not 72fps)
  const w120 = measureWave(144, '120');
  assert.ok(w120 >= 116 && w120 <= 124, `120fps wave at 144Hz must pace near 120fps (got ${w120})`);

  // 4) Battery saver overrides native to steady ~30fps on 75Hz/144Hz
  for (const hz of [75, 144]) {
    const wb = measureWave(hz, 'native', true);
    assert.ok(wb >= 28 && wb <= 32, `battery wave at ${hz}Hz must pace near 30fps (got ${wb})`);
    const db = measureDots(hz, 'native', true);
    assert.ok(db >= 28 && db <= 32, `battery dots at ${hz}Hz must pace near 30fps (got ${db})`);
  }

  stage.destroy();
});

test('all 6 workspace runtime modules stay <= 40,960 B, UTF-8 no BOM, LF, 0 innerHTML', () => {
  const files = [
    'borealis-ambient-stage.js',
    'borealis-action-orb.js',
    'borealis-conversation-fx.js',
    'borealis-swarm-glyphs.js',
    'borealis-session-masthead.js',
    'borealis-workspace-fx.js',
  ];
  for (const name of files) {
    const buf = fs.readFileSync(path.join(DLC_DIR, name));
    assert.ok(buf.length <= 40960, `${name} exceeds 40,960 B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${name} must not have UTF-8 BOM`);
    const raw = buf.toString('utf8');
    assert.equal(raw.includes('\r\n'), false, `${name} must use LF line endings`);
    assert.equal(/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(raw), false, `${name} must have 0 HTML sink usage`);
    new vm.Script(raw, { filename: name });
  }
});

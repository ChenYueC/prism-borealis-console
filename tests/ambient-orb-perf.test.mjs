import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (name) => readDlcGroup(name, DLC_DIR);
const readDlcRaw = (name) => fs.readFileSync(path.join(DLC_DIR, name), 'utf8');

function splitTopLevel(str, sep) {
  const out = [];
  let depth = 0, quote = '', cur = '';
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === quote && str[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '[' || ch === '(') { depth += 1; cur += ch; continue; }
    if (ch === ']' || ch === ')') { depth = Math.max(0, depth - 1); cur += ch; continue; }
    if (depth === 0 && ch === sep) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function matchSimple(el, sel) {
  if (!el || el.nodeType !== 1 || !sel) return false;
  let rest = sel.trim();
  const notRe = /:not\(([^()]+)\)/g;
  const notParts = [];
  rest = rest.replace(notRe, (_, inner) => { notParts.push(inner); return ''; });
  for (const np of notParts) {
    if (matchSelector(el, np)) return false;
  }
  const attrRe = /\[([^\]=^$*]+)(?:([*^$])?=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?(?:\s+i)?\]/g;
  let m;
  while ((m = attrRe.exec(rest)) !== null) {
    const key = m[1].trim();
    const op = m[2] || '';
    const val = m[3] ?? m[4] ?? m[5];
    const ci = /\s+i\]$/.test(m[0]);
    const has = el.hasAttribute(key);
    if (val === undefined) { if (!has) return false; continue; }
    const got = el.getAttribute(key);
    if (got === null) return false;
    const a = ci ? got.toLowerCase() : got;
    const b = ci ? val.toLowerCase() : val;
    if (op === '' && a !== b) return false;
    if (op === '^' && !a.startsWith(b)) return false;
    if (op === '$' && !a.endsWith(b)) return false;
    if (op === '*' && !a.includes(b)) return false;
  }
  rest = rest.replace(attrRe, '');
  const idMatch = /#([A-Za-z0-9_\\-]+)/.exec(rest);
  if (idMatch) {
    const wantId = idMatch[1].replace(/\\/g, '');
    if (el.id !== wantId) return false;
    rest = rest.replace(idMatch[0], '');
  }
  const clsRe = /\.([A-Za-z0-9_-]+)/g;
  while ((m = clsRe.exec(rest)) !== null) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(clsRe, '').trim();
  if (rest && rest !== '*') {
    if (el.tagName.toLowerCase() !== rest.toLowerCase()) return false;
  }
  return true;
}

function matchCompoundChain(el, chain) {
  const tokens = chain.trim().split(/\s+/).filter(Boolean);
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
    let found = null;
    let p = cur.parentElement;
    while (p) {
      if (matchSimple(p, tokens[idx])) { found = p; break; }
      p = p.parentElement;
    }
    if (!found) return false;
    cur = found;
    idx -= 1;
  }
  return true;
}

function matchSelector(el, selector) {
  if (!el || el.nodeType !== 1 || !selector) return false;
  for (const part of splitTopLevel(selector, ',')) {
    if (!part) continue;
    const clean = part.replace(/\s*>\s*/g, ' > ');
    if (matchCompoundChain(el, clean)) return true;
  }
  return false;
}

class MiniStyle {
  constructor() { this._props = new Map(); this.transform = ''; this.display = ''; this.width = ''; this.height = ''; }
  setProperty(k, v) { this._props.set(String(k), String(v)); this[k] = String(v); }
  getPropertyValue(k) { return this._props.get(String(k)) || ''; }
  removeProperty(k) { this._props.delete(String(k)); delete this[k]; }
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
    this._rect = { left: 0, top: 0, width: 800, height: 600 };
    this._ctx2d = null;
    this._ctxGl = null;
    this.width = 0;
    this.height = 0;
    this.sheet = this.tagName === 'STYLE' ? { disabled: false } : null;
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
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument?.documentElement || cur === this.ownerDocument?.body) return true;
      cur = cur.parentElement;
    }
    return false;
  }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this._text = String(v ?? '');
    if (this.tagName === 'STYLE') {
      // Simulate Chromium CSSOM re-parse resetting sheet.disabled unless explicitly kept in sync
      this.sheet = { disabled: false };
    }
  }
  get attributes() {
    return [...this._attrs.entries()].map(([name, value]) => ({ name, value }));
  }
  setAttribute(k, v) { this._attrs.set(String(k), String(v)); }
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
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentElement;
    }
    return false;
  }
  matches(sel) { return matchSelector(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur) {
      if (matchSelector(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    if (this._onQsa) this._onQsa(sel);
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (matchSelector(c, sel)) out.push(c);
        walk(c);
      }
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
    _listeners: new Map(),
    createElement(tag) {
      const el = new MiniEl(tag, {}, doc);
      if (String(tag).toLowerCase() === 'canvas' && onCreateCanvas) onCreateCanvas(el);
      return el;
    },
    createElementNS(_ns, tag) { return new MiniEl(tag, {}, doc); },
    getElementById(id) { return doc.documentElement.querySelector(`#${id}`); },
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

function makeMockGl() {
  const udlRefs = [];
  let nextLoc = 1;
  const locNames = new Map();
  return {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    DEPTH_TEST: 5,
    BLEND: 6,
    COLOR_BUFFER_BIT: 7,
    TRIANGLES: 8,
    udlRefs,
    createShader: () => ({}),
    shaderSource() {},
    compileShader() {},
    getShaderParameter: () => true,
    deleteShader() {},
    createProgram: () => ({}),
    attachShader() {},
    linkProgram() {},
    getProgramParameter: () => true,
    deleteProgram() {},
    useProgram() {},
    disable() {},
    createVertexArray: () => ({}),
    bindVertexArray() {},
    getUniformLocation(_p, n) { const id = nextLoc++; locNames.set(id, n); return id; },
    viewport() {},
    uniform1f() {},
    uniform2f() {},
    uniform3fv(loc, arr) { if (locNames.get(loc) === 'uDL') udlRefs.push(arr); },
    clearColor() {},
    clear() {},
    drawArrays() {},
    getError: () => 0,
    getExtension: () => ({ loseContext() {} }),
  };
}

function makeMock2d() {
  const stats = { beginPath: 0, stroke: 0, fill: 0, drawImage: 0, moveTo: 0, lineTo: 0, arc: 0 };
  return {
    stats,
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: 'butt',
    setTransform() {},
    clearRect() {},
    beginPath() { stats.beginPath += 1; },
    moveTo() { stats.moveTo += 1; },
    lineTo() { stats.lineTo += 1; },
    arc() { stats.arc += 1; },
    ellipse() {},
    fill() { stats.fill += 1; },
    fillRect() {},
    stroke() { stats.stroke += 1; },
    drawImage() { stats.drawImage += 1; },
  };
}

test('action orb caps unhovered running/waiting <= 36 FPS on native displays, keeps hover/steer/ready high-FPS, and caches packHexes', () => {
  const gl = makeMockGl();
  let slot2d = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) {
      cv._ctxGl = gl;
      cv._ctx2d = makeMock2d();
      if (!slot2d) slot2d = cv._ctx2d;
    },
  });
  doc.documentElement.setAttribute('data-ag-br-fps', 'native');

  const box = new MiniEl('div', { 'data-testid': 'agent-input-box' }, doc);
  const editor = new MiniEl('textarea', {}, doc);
  const actions = new MiniEl('div', {}, doc);
  const sendBtn = new MiniEl('button', { 'data-testid': 'send-button' }, doc);
  const cancelBtn = new MiniEl('button', { 'data-testid': 'input-cancel-button' }, doc);
  actions.appendChild(sendBtn);
  actions.appendChild(cancelBtn);
  box.appendChild(editor);
  box.appendChild(actions);
  doc.body.appendChild(box);

  let now = 1000;
  let nextRaf = 1;
  const rafs = new Map();
  let nextTmr = 1;
  const tmrs = new Map();
  const win = {
    document: doc,
    devicePixelRatio: 2,
    performance: { now: () => now },
    Date: { now: () => now },
    requestAnimationFrame(fn) { const id = nextRaf++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms) { const id = nextTmr++; tmrs.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { tmrs.delete(id); },
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(readDlc('borealis-action-orb.js'), win, { filename: 'borealis-action-orb.js' });
  const ctrl = win.__agPrismBorealisModules.createActionOrbController({
    isReducedMotion: () => false,
    isSuspended: () => false,
    getPreset: () => 'terracotta',
    getPolarity: () => 'dark',
    triggerSendRipple() {},
  });
  ctrl.syncDom();

  const stepAt = (stepMs, count) => {
    for (let i = 0; i < count; i += 1) {
      now += stepMs;
      const batch = [...rafs.entries()];
      rafs.clear();
      for (const [, fn] of batch) fn(now);
    }
  };

  // Warm past initial wake/running transition (~500ms)
  stepAt(8.33, 70);
  const startDraws = ctrl.getStateSummary().drawCount;
  const startUdlLen = gl.udlRefs.length;

  // Simulate 1 second at 120Hz (120 frames x 8.33ms) while running and NOT hovered
  stepAt(8.333, 120);
  const unhoveredRunDraws = ctrl.getStateSummary().drawCount - startDraws;
  assert.ok(unhoveredRunDraws > 20 && unhoveredRunDraws <= 36, `unhovered running on native must be <= 36 FPS (got ${unhoveredRunDraws})`);

  // Verify packHexes cache reused exact same Float32Array reference across every frame
  assert.ok(gl.udlRefs.length > startUdlLen + 15, 'uDL must be uploaded on drawn frames');
  const ref0 = gl.udlRefs[startUdlLen];
  for (let i = startUdlLen + 1; i < gl.udlRefs.length; i += 1) {
    assert.strictEqual(gl.udlRefs[i], ref0, 'packHexes must return cached Float32Array reference');
  }
  assert.ok(ctrl.getStateSummary().packCacheSize >= 1);

  // Hovering the orb unlocks silky high-FPS (~120 FPS on native)
  const orbBtn = doc.querySelector('[data-testid="borealis-action-orb"]');
  assert.ok(orbBtn, 'orb button mounted');
  orbBtn.dispatchEvent({ type: 'pointerenter' });
  const hovStart = ctrl.getStateSummary().drawCount;
  stepAt(8.333, 60); // 500ms at 120Hz
  const hovDraws = ctrl.getStateSummary().drawCount - hovStart;
  assert.ok(hovDraws >= 48, `hovered orb on native must stay high-FPS (>= 48 draws/500ms, got ${hovDraws})`);
  orbBtn.dispatchEvent({ type: 'pointerleave' });

  // Steer state (typing while streaming) also maintains high-FPS
  editor.value = 'follow-up steer';
  ctrl.syncDom();
  const steerStart = ctrl.getStateSummary().drawCount;
  stepAt(8.333, 60); // 500ms at 120Hz
  const steerDraws = ctrl.getStateSummary().drawCount - steerStart;
  assert.ok(steerDraws >= 48, `steer state on native must stay high-FPS (>= 48 draws/500ms, got ${steerDraws})`);

  // Transition to waiting (unhovered) -> capped <= 36 FPS
  editor.value = '';
  cancelBtn.remove();
  const approval = new MiniEl('div', { 'data-testid': 'interaction-takeover-card' }, doc);
  doc.body.appendChild(approval);
  ctrl.syncDom();
  // Drain settling timer
  now += 500;
  for (const [id, t] of [...tmrs]) { if (t.at <= now) { tmrs.delete(id); t.fn(); } }
  ctrl.syncDom();
  stepAt(8.333, 80); // let waiting state settle smoothly
  const waitStart = ctrl.getStateSummary().drawCount;
  stepAt(8.333, 120); // 1 second at 120Hz
  const waitDraws = ctrl.getStateSummary().drawCount - waitStart;
  assert.ok(waitDraws > 20 && waitDraws <= 36, `unhovered waiting on native must be <= 36 FPS (got ${waitDraws})`);

  // Remove approval -> idle -> converges to 0 rAF
  approval.remove();
  ctrl.syncDom();
  stepAt(16.67, 120);
  assert.equal(ctrl.getStateSummary().rafActive, false, 'settled idle orb must run 0 rAF');

  // Typing draft enters ready -> high-FPS interactive, then settles to 0 rAF after 1.1s
  editor.value = 'hello world';
  ctrl.syncDom();
  const readyStart = ctrl.getStateSummary().drawCount;
  stepAt(8.333, 40); // 333ms at 120Hz
  const readyDraws = ctrl.getStateSummary().drawCount - readyStart;
  assert.ok(readyDraws >= 32, `ready state on native must stay high-FPS (>= 32 draws/333ms, got ${readyDraws})`);
  stepAt(25, 60); // > 1.1s later, unhovered ready returns to 0 rAF
  assert.equal(ctrl.getStateSummary().rafActive, false, 'unhovered ready settles back to 0 rAF after 1.1s');
  assert.ok(slot2d.stats.drawImage > 0);
  ctrl.destroy();
});

test('ambient stage guarantees 0 rAF at idle, dpr <= 1.0, bucketed <= 5 strokes, and GPU translate3d twin hills with 0 path d rewrites', () => {
  let dotCtx = null;
  let dotCanvas = null;
  const doc = makeMiniDoc({
    onCreateCanvas(cv) {
      cv._ctx2d = makeMock2d();
      dotCtx = cv._ctx2d;
      dotCanvas = cv;
    },
  });
  doc.documentElement.setAttribute('data-ag-br-view', 'workspace');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  cv._rect = { left: 0, top: 0, width: 1200, height: 800 };
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  vp.scrollTop = 0;
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  let now = 2000;
  let nextRaf = 1;
  const rafs = new Map();
  let nextTmr = 1;
  const tmrs = new Map();
  const win = {
    document: doc,
    devicePixelRatio: 2,
    performance: { now: () => now },
    Date: { now: () => now },
    requestAnimationFrame(fn) { const id = nextRaf++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms) { const id = nextTmr++; tmrs.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { tmrs.delete(id); },
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;

  vm.runInNewContext(readDlc('borealis-ambient-stage.js'), win, { filename: 'borealis-ambient-stage.js' });
  const stage = win.__agPrismBorealisModules.ambientStage.create({
    doc,
    root: win,
    preset: 'terracotta',
    polarity: 'dark',
    motionLevel: 'ultra',
  });
  stage.reconcile();

  // Flush initial one-shot static dot paint
  const flushRafs = (stepMs = 16.67, maxSteps = 1) => {
    for (let i = 0; i < maxSteps && rafs.size > 0; i += 1) {
      now += stepMs;
      const batch = [...rafs.entries()];
      rafs.clear();
      for (const [, fn] of batch) fn(now);
    }
  };
  flushRafs(16.67, 5);

  // 1) Idle state must have strictly 0 rAF and 0 timers
  const idleSt = stage.getState();
  assert.equal(idleSt.mounted, true);
  assert.equal(idleSt.dotsRafActive, false, 'idle dots must converge to 0 rAF');
  assert.equal(idleSt.waveRafActive, false, 'idle waves must run 0 rAF');
  assert.equal(rafs.size, 0, '0 pending rAF callbacks when idle');
  assert.equal(tmrs.size, 0, '0 pending wave timers when idle');

  // 2) Dot canvas DPR capped at 1.0 even on 2x HiDPI display
  assert.equal(idleSt.dotDpr, 1, 'dot canvas DPR must be capped at 1.0');
  assert.equal(dotCanvas.width, 1200, 'canvas width matches CSS px at 1x DPR');
  assert.equal(dotCanvas.height, 800, 'canvas height matches CSS px at 1x DPR');

  // 3) Hover field draws many near dots using <= 5 bucketed batch strokes
  cv.dispatchEvent({ type: 'pointermove', clientX: 600, clientY: 400 });
  dotCtx.stats.stroke = 0;
  dotCtx.stats.beginPath = 0;
  flushRafs(16.67, 1);
  const hoverSt = stage.getState();
  assert.ok(hoverSt.dotsDrawn > 60, `expected > 60 near dots around cursor (got ${hoverSt.dotsDrawn})`);
  assert.ok(dotCtx.stats.stroke >= 1 && dotCtx.stats.stroke <= 5, `bucketed strokes must be <= 5 (got ${dotCtx.stats.stroke} for ${hoverSt.dotsDrawn} dots)`);

  // Leave and converge back to 0 rAF
  cv.dispatchEvent({ type: 'pointerleave' });
  flushRafs(25, 160);
  assert.equal(stage.getState().dotsRafActive, false, 'dots must return to 0 rAF after pointerleave');

  // 4) Twin ceramic hills use static seamless periodic SVG paths + GPU translate3d with 0 <path d> rewrites
  const backSvg = doc.querySelector('.ag-br-ambient-wave.is-back');
  const frontSvg = doc.querySelector('.ag-br-ambient-wave.is-front');
  assert.ok(backSvg && frontSvg, 'both back and front hill SVGs mounted');
  const backPath = backSvg.querySelector('path');
  const frontPath = frontSvg.querySelector('path');
  assert.equal(backPath.getAttribute('fill'), 'currentColor');
  assert.equal(backPath.getAttribute('fill-opacity'), '1');
  assert.equal(frontPath.getAttribute('fill'), 'currentColor');
  assert.equal(frontPath.getAttribute('fill-opacity'), '1');
  assert.equal(backSvg.style.width, '200%');
  assert.equal(frontSvg.style.width, '200%');

  // Verify exact periodic continuity between x=0, x=1200, and x=2400
  for (const pEl of [backPath, frontPath]) {
    const dStr = pEl.getAttribute('d');
    const y0 = /L0,([0-9.]+)/.exec(dStr)?.[1];
    const y1200 = / 1200,([0-9.]+)/.exec(dStr)?.[1];
    const y2400 = / 2400,([0-9.]+)/.exec(dStr)?.[1];
    assert.ok(y0 && y1200 && y2400, 'periodic checkpoints must exist');
    assert.equal(y0, y1200, 'tile 0 and tile 1 start y must match seamlessly');
    assert.equal(y0, y2400, 'tile end y must match start y seamlessly');
  }

  let pathDRewrites = 0;
  for (const pEl of [backPath, frontPath]) {
    const origSet = pEl.setAttribute.bind(pEl);
    pEl.setAttribute = (k, v) => {
      if (k === 'd') pathDRewrites += 1;
      return origSet(k, v);
    };
  }

  const beforeBackTf = backSvg.style.transform;
  const beforeFrontTf = frontSvg.style.transform;
  stage.setRunning(true);
  flushRafs(20, 40);
  assert.equal(pathDRewrites, 0, 'streaming waves must NEVER rewrite SVG <path d>');
  assert.equal(stage.getState().waveRafActive, true, 'wave rAF active while streaming');
  assert.notEqual(backSvg.style.transform, beforeBackTf, 'back hill animates via GPU translate3d');
  assert.notEqual(frontSvg.style.transform, beforeFrontTf, 'front hill animates via GPU translate3d');
  assert.match(backSvg.style.transform, /^translate3d\(-[0-9.]+%,[0-9.-]+px,0\)$/);
  assert.match(frontSvg.style.transform, /^translate3d\(-[0-9.]+%,[0-9.-]+px,0\)$/);

  // Verify all 4 studios x 2 polarities apply exact matte palette hex
  const pal = win.__agPrismBorealisModules.ambientStage.WAVE_PALETTE;
  const host = doc.querySelector('.ag-br-ambient-host');
  for (const pol of ['light', 'dark']) {
    for (const pr of ['terracotta', 'porcelain', 'lilac_mint', 'deep_night']) {
      stage.sync({ polarity: pol, preset: pr, motionLevel: 'ultra', running: true });
      assert.equal(host.style.getPropertyValue('--ag-br-wave-col'), pal[pol][pr].hex);
    }
  }

  // Stop running -> decays smoothly back to 0 rAF
  stage.setRunning(false);
  flushRafs(30, 120);
  assert.equal(stage.getState().waveEnergy, 0);
  assert.equal(stage.getState().waveRafActive, false, 'waves must settle back to 0 rAF after streaming stops');
  assert.equal(pathDRewrites, 0, 'decay must also never rewrite SVG <path d>');
  stage.destroy();
});

test('client & icon-kit enforce bidirectional owned exemption, streaming pre-screen/frame-slicing, and route-level Home CSS sheet.disabled', () => {
  const doc = makeMiniDoc();
  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const vp = new MiniEl('div', { 'data-testid': 'autoscroll-viewport' }, doc);
  cv.appendChild(vp);
  doc.body.appendChild(cv);

  let now = 5000;
  let tid = 1;
  const timers = new Map();
  let rid = 1;
  const rafs = new Map();
  const obsEntries = [];
  const emitMuts = (muts) => {
    for (const ent of obsEntries) {
      if (ent.targets.includes(doc.body)) ent.cb(muts);
    }
  };
  let burst = false;
  const ikCalls = [];
  const addedCalls = [];

  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) { const id = tid++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame(fn) { const id = rid++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    MutationObserver: class {
      constructor(cb) { this._ent = { cb, targets: [] }; obsEntries.push(this._ent); }
      observe(target) { this._ent.targets.push(target); }
      disconnect() {}
    },
  };
  win.window = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  vm.runInContext(readDlc('borealis-bus-router.js'), ctx, { filename: 'borealis-bus-router.js' });
  const realCreateBus = win.__agPrismBorealisModules.createBusRouter;
  win.__agPrismBorealisModules.createBusRouter = (d, o) => {
    const r = realCreateBus(d, o);
    const origAdded = r.syncOnAdded;
    r.syncOnAdded = (n) => { addedCalls.push(n); return origAdded(n); };
    r.isStreamBurst = () => burst;
    return r;
  };
  win.__agPrismBorealisModules.createIconKitController = () => ({
    sync(pol, sc) { ikCalls.push({ pol, sc }); },
    setSuspended() {},
    getDebugState: () => ({}),
    destroy() {},
  });
  vm.runInContext(readDlc('borealis-client.js'), ctx, { filename: 'borealis-client.js' });

  const drainTimers = () => {
    for (const [id, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      timers.delete(id);
      now = Math.max(now, t.at);
      t.fn();
    }
  };
  const drainRafs = () => {
    const batch = [...rafs.entries()];
    rafs.clear();
    for (const [, fn] of batch) fn(now);
  };

  const api = win.__agPrismBorealis;
  const sampleCss = '/*core*/body{color:#fff}/*@BR_HOME_S*/.agy-home{color:#111}/*@BR_HOME_E*//*@BR_WS_S*/.ws{color:#222}/*@BR_WS_E*/';
  api.init({ themeOverride: 'dark', borealisHomePreset: 'deep_night', motionLevel: 'ultra', cssText: sampleCss });

  // 1) Route-level Home CSS sheet.disabled on Workspace -> Home -> Workspace
  const homeStyle = doc.getElementById('ag-prism-borealis-home-style');
  assert.ok(homeStyle, 'home style element mounted');
  assert.equal(homeStyle.disabled, true, 'home style element disabled on workspace');
  assert.equal(homeStyle.sheet.disabled, true, 'home style sheet.disabled true on workspace');

  // Re-sync CSS on workspace must NOT leave sheet.disabled reset to false
  api.sync({ themeOverride: 'dark', borealisHomePreset: 'deep_night', motionLevel: 'ultra', cssText: sampleCss + '/*v2*/' });
  assert.equal(homeStyle.disabled, true);
  assert.equal(homeStyle.sheet.disabled, true, 'CSS textContent refresh on workspace keeps sheet.disabled true');

  // Switch to Home route (.agy-home mounted and visible)
  const homeEl = new MiniEl('div', { class: 'agy-home' }, doc);
  doc.body.appendChild(homeEl);
  emitMuts([{ type: 'childList', target: doc.body, addedNodes: [homeEl], removedNodes: [] }]);
  drainTimers();
  assert.equal(homeStyle.disabled, false, 'home style enabled when Home route is visible');
  assert.equal(homeStyle.sheet.disabled, false, 'home style sheet.disabled false on Home route');

  // Class-hidden .agy-home (checkVisibility === false) must disable Home CSS
  homeEl.checkVisibility = () => false;
  api.rescan();
  assert.equal(homeStyle.disabled, true, 'hidden .agy-home disables Home style');
  assert.equal(homeStyle.sheet.disabled, true, 'hidden .agy-home sets sheet.disabled true');
  homeEl.remove();

  // 2) Bidirectional owned exemption in MutationObserver (both data-ag-owned and data-ag-prism-theme-pack-owned)
  ikCalls.length = 0;
  addedCalls.length = 0;
  const hostOwned = new MiniEl('div', { 'data-ag-owned': '1' }, doc);
  hostOwned.appendChild(new MiniEl('button', {}, doc));
  const packOwned = new MiniEl('div', { 'data-ag-prism-theme-pack-owned': '1' }, doc);
  packOwned.appendChild(new MiniEl('svg', {}, doc));
  cv.appendChild(hostOwned);
  cv.appendChild(packOwned);
  emitMuts([
    { type: 'childList', target: cv, addedNodes: [hostOwned, packOwned], removedNodes: [] },
    { type: 'attributes', target: hostOwned, attributeName: 'data-state', addedNodes: [], removedNodes: [] },
    { type: 'attributes', target: packOwned, attributeName: 'data-state', addedNodes: [], removedNodes: [] },
  ]);
  drainTimers();
  drainRafs();
  assert.equal(ikCalls.length, 0, 'owned node mutations must never trigger iconKit.sync');
  assert.equal(addedCalls.length, 0, 'owned node additions must never trigger router.syncOnAdded');

  // 3) Plain-text streaming inside conversation-view skips iconKit.sync completely
  ikCalls.length = 0;
  burst = true;
  const prose = new MiniEl('p', {}, doc);
  prose.textContent = 'Streaming prose token without buttons or icons';
  vp.appendChild(prose);
  emitMuts([{ type: 'childList', target: vp, addedNodes: [prose], removedNodes: [] }]);
  drainTimers();
  drainRafs();
  assert.equal(ikCalls.length, 0, 'plain-text streaming in conversation-view must skip iconKit.sync');

  // 4) Icon-bearing node added during stream burst triggers frame-sliced (rAF) iconKit.sync
  const pre = new MiniEl('pre', {}, doc);
  const copyBtn = new MiniEl('button', { 'data-testid': 'copy-code' }, doc);
  copyBtn.textContent = 'Copy';
  pre.appendChild(copyBtn);
  vp.appendChild(pre);
  emitMuts([{ type: 'childList', target: vp, addedNodes: [pre], removedNodes: [] }]);
  drainTimers();
  assert.equal(ikCalls.length, 0, 'during stream burst, iconKit.sync is frame-sliced to rAF');
  drainRafs();
  assert.equal(ikCalls.length, 1, 'frame-sliced iconKit.sync executes cleanly on rAF');

  api.destroy();
});

test('borealis-icon-kit skips owned nodes (while preserving #ag-prism-theme-toggle) and pre-screens plain prose subtrees', () => {
  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' }, doc);
  const prose = new MiniEl('div', { class: 'prose-block' }, doc);
  prose.appendChild(new MiniEl('p', {}, doc));
  cv.appendChild(prose);

  const hostOwnedBox = new MiniEl('div', { 'data-ag-owned': '1' }, doc);
  const hostCopyBtn = new MiniEl('button', { 'aria-label': 'Copy' }, doc);
  hostCopyBtn.appendChild(new MiniEl('svg', {}, doc));
  hostOwnedBox.appendChild(hostCopyBtn);
  doc.body.appendChild(hostOwnedBox);

  const themeToggle = new MiniEl('button', { id: 'ag-prism-theme-toggle', 'data-ag-owned': '1' }, doc);
  themeToggle.appendChild(new MiniEl('svg', {}, doc));
  doc.body.appendChild(themeToggle);
  doc.body.appendChild(cv);

  const win = { document: doc };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readDlc('borealis-icon-kit.js'), win, { filename: 'borealis-icon-kit.js' });
  const ik = win.__agPrismBorealisModules.createIconKitController(doc);

  // Plain prose scoped sync hits pre-screen fast exit with minimal queries (<= 2)
  let qsaCount = 0;
  prose._onQsa = () => { qsaCount += 1; };
  ik.sync('dark', prose);
  assert.ok(qsaCount <= 2, `plain prose pre-screen must avoid full scan (got ${qsaCount} qsa calls)`);

  // Scoped sync on host-owned container exits immediately with 0 queries
  let ownedQsa = 0;
  hostOwnedBox._onQsa = () => { ownedQsa += 1; };
  ik.sync('dark', hostOwnedBox);
  assert.equal(ownedQsa, 0, 'host-owned subtree must exit immediately with 0 queries');

  // Full document sync swaps #ag-prism-theme-toggle while leaving hostOwnedBox untouched
  ik.sync('dark', null);
  assert.equal(hostCopyBtn.getAttribute('data-ag-br-icon-swapped'), null, 'host-owned button must not be swapped');
  assert.equal(themeToggle.getAttribute('data-ag-br-icon-swapped'), '1', '#ag-prism-theme-toggle icon swap must remain intact');

  ik.destroy();
});

test('target files obey 40960 B budget, zero home CSS leakage outside HOME slices, and neutral hygiene', () => {
  const targets = [
    'borealis-action-orb.js',
    'borealis-ambient-stage.js',
    'borealis-client.js',
    'borealis-icon-kit.js',
  ];
  for (const name of targets) {
    const raw = readDlcRaw(name);
    const bytes = Buffer.byteLength(raw, 'utf8');
    assert.ok(bytes <= 40960, `${name} exceeds 40960 B (${bytes} B)`);
    assert.ok(!raw.startsWith('\uFEFF'), `${name} must not have UTF-8 BOM`);
    assert.ok(!raw.includes('\r\n'), `${name} must use LF line endings`);
    assert.ok(!/\bTH-0\d{2}\b/i.test(raw), `${name} must not contain internal codenames`);
    assert.ok(!/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/.test(raw), `${name} must not use unsafe HTML sinks`);
  }

  // Verify zero non-HOME CSS slices reference home-only custom properties
  for (const f of fs.readdirSync(DLC_DIR).filter((x) => x.endsWith('.css') && x !== 'borealis-styles-home.css')) {
    const stripped = readDlcRaw(f).replace(/\/\*!@BR_HOME_S\*\/[\s\S]*?\/\*!@BR_HOME_E\*\//g, '');
    const leak = stripped.match(/var\(--(?:h[123bcphtr]|hrp|hrc|hrcs|hrcsh|hrch|h-ws|h-dr|h-ab|h-ai|h-cs|h-co|h-sa|h-bb|h-bh|h-bi|ag-borealis-home-)[^)]*\)/g);
    assert.equal(leak, null, `${f} must not reference home-only vars outside HOME slice`);
  }
});

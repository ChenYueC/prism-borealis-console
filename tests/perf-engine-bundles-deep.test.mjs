import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const ENG_DIR = path.join(ROOT, 'prism-dlc', 'engines');
const readEng = (name) => fs.readFileSync(path.join(ENG_DIR, name), 'utf8');

function createBus() {
  const map = new Map();
  return {
    addEventListener(t, fn) { if (!map.has(t)) map.set(t, new Set()); map.get(t).add(fn); },
    removeEventListener(t, fn) { map.get(t)?.delete(fn); },
    dispatch(t, ev = {}) { const e = { type: t, preventDefault() {}, stopPropagation() {}, ...ev }; for (const fn of [...(map.get(t) || [])]) fn(e); },
    count(t) { return map.get(t)?.size || 0; },
  };
}

function makeStyleProxy(counters) {
  const store = Object.create(null);
  return new Proxy(store, {
    set(t, p, v) { t[p] = v; if (counters && p in counters) counters[p] += 1; return true; },
    get(t, p) {
      if (p === 'setProperty') return (k, v) => { t[k] = String(v); };
      if (p === 'removeProperty') return (k) => { delete t[k]; };
      if (p === 'getPropertyValue') return (k) => t[k] ?? '';
      return t[p] ?? '';
    },
  });
}

function createFakeGl(opts = {}) {
  const c = {
    VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714,
    ACTIVE_UNIFORMS: 35718, ACTIVE_ATTRIBUTES: 35721, MAX_TEXTURE_SIZE: 3379, MAX_CUBE_MAP_TEXTURE_SIZE: 34076,
    MAX_VERTEX_ATTRIBS: 34921, MAX_VERTEX_UNIFORM_VECTORS: 36347, MAX_VARYING_VECTORS: 36348,
    MAX_COMBINED_TEXTURE_IMAGE_UNITS: 35661, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 35660, MAX_TEXTURE_IMAGE_UNITS: 34930,
    MAX_FRAGMENT_UNIFORM_VECTORS: 36349, MAX_SAMPLES: 36183, FRAMEBUFFER: 36160, FRAMEBUFFER_COMPLETE: 36053,
    TEXTURE0: 33984, TEXTURE_2D: 3553, TEXTURE_2D_ARRAY: 35866, RENDERBUFFER: 36161,
    RGBA: 6408, RGBA8: 32856, RG8: 33323, RG16F: 33327, RG: 33319, HALF_FLOAT: 5131, UNSIGNED_BYTE: 5121,
    UNSIGNED_INT: 5125, UNSIGNED_SHORT: 5123, FLOAT: 5126, DEPTH_COMPONENT: 6402, DEPTH_COMPONENT24: 33190,
    COLOR_ATTACHMENT0: 36064, COLOR_ATTACHMENT1: 36065, DEPTH_ATTACHMENT: 36096,
    COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, STENCIL_BUFFER_BIT: 1024,
    LINEAR: 9729, NEAREST: 9728, LINEAR_MIPMAP_LINEAR: 9987, CLAMP_TO_EDGE: 33071, REPEAT: 10497,
    TRIANGLES: 4, TRIANGLE_STRIP: 5, LINES: 1, POINTS: 0, SAMPLES: 32937, RENDERER: 7937, VERSION: 7938,
    SHADING_LANGUAGE_VERSION: 35724, VENDOR: 7936, HIGH_FLOAT: 36338, MEDIUM_FLOAT: 36337, LOW_FLOAT: 36336,
    HIGH_INT: 36341, MEDIUM_INT: 36340, LOW_INT: 36339, MAX_DRAW_BUFFERS: 34852, MAX_COLOR_ATTACHMENTS: 36063,
    UNPACK_ROW_LENGTH: 3314, UNPACK_IMAGE_HEIGHT: 32878, UNPACK_SKIP_PIXELS: 3316, UNPACK_SKIP_ROWS: 3315,
    UNPACK_SKIP_IMAGES: 32877, ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044,
    DYNAMIC_DRAW: 35048, BACK: 1029, NONE: 0, READ_FRAMEBUFFER: 36008, DRAW_FRAMEBUFFER: 36009,
    CULL_FACE: 2884, DEPTH_TEST: 2929, BLEND: 3042, SCISSOR_TEST: 3089, DITHER: 3024,
    CW: 2304, CCW: 2305, LESS: 513, LEQUAL: 515, ALWAYS: 519, ONE: 1, ONE_MINUS_SRC_ALPHA: 771,
    SRC_ALPHA: 770, FUNC_ADD: 32774,
  };
  let id = 1;
  const loseExt = { loseContext() {} };
  const base = {
    ...c, canvas: opts.canvas || { width: 320, height: 320 }, drawingBufferWidth: 320, drawingBufferHeight: 320,
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true }),
    getError: () => 0, isContextLost: () => false, checkFramebufferStatus: () => c.FRAMEBUFFER_COMPLETE,
    getShaderParameter: () => true, getShaderInfoLog: () => '',
    getProgramParameter: (_p, pname) => (pname === c.LINK_STATUS ? true : 0), getProgramInfoLog: () => '',
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getSupportedExtensions: () => ['EXT_color_buffer_float', 'OES_texture_float_linear', 'WEBGL_lose_context'],
    getInternalformatParameter: () => [4, 2, 1],
    getParameter(p) {
      if (p === c.VERSION) return 'WebGL 2.0 (Mock)';
      if (p === c.SHADING_LANGUAGE_VERSION) return 'WebGL GLSL ES 3.00';
      if (p === c.RENDERER) return 'MockGL';
      if (p === c.MAX_TEXTURE_SIZE || p === c.MAX_CUBE_MAP_TEXTURE_SIZE) return 4096;
      if (p === c.MAX_SAMPLES) return 4;
      if (p === c.MAX_COMBINED_TEXTURE_IMAGE_UNITS || p === c.MAX_TEXTURE_IMAGE_UNITS || p === c.MAX_VERTEX_ATTRIBS || p === c.MAX_VARYING_VECTORS) return 16;
      if (p === c.MAX_VERTEX_UNIFORM_VECTORS || p === c.MAX_FRAGMENT_UNIFORM_VECTORS) return 256;
      if (p === c.MAX_DRAW_BUFFERS || p === c.MAX_COLOR_ATTACHMENTS) return 8;
      return 0;
    },
    getExtension(n) {
      if (n === 'WEBGL_lose_context') return loseExt;
      if (n === 'EXT_texture_filter_anisotropic') return { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 };
      return (n === 'EXT_color_buffer_float' || n === 'OES_texture_float_linear') ? {} : null;
    },
    createShader: () => ({ id: id++ }), createProgram: () => ({ id: id++ }), createBuffer: () => ({ id: id++ }),
    createTexture: () => ({ id: id++ }), createFramebuffer: () => ({ id: id++ }), createRenderbuffer: () => ({ id: id++ }),
    createVertexArray: () => ({ id: id++ }), getUniformLocation: (_p, name) => ({ name }), getAttribLocation: () => 0,
    readPixels(_x, _y, _w, _h, _f, _t, buf) { if (buf) buf.fill(0); },
  };
  return new Proxy(base, { get: (t, p) => (p in t ? t[p] : () => {}) });
}

function makeFake2dCtx(rec) {
  const ctx = {
    strokeStyle: '', fillStyle: '', globalAlpha: 1, lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
    createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }),
    setTransform() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, bezierCurveTo() {}, arc() {}, arcTo() {}, fillRect() {}, drawImage() {}, clip() {},
    clearRect() { if (rec) rec.clears += 1; },
    moveTo(x, y) { if (rec) rec.pts.push([x, y]); },
    lineTo(x, y) { if (rec) rec.pts.push([x, y]); },
    stroke() { if (rec) rec.strokes.push(ctx.strokeStyle); },
    fill() { if (rec) rec.fills.push(ctx.fillStyle); },
  };
  return ctx;
}

class MiniDomNode {
  constructor(tag, doc) {
    this.nodeType = 1; this.tagName = String(tag).toUpperCase(); this.ownerDocument = doc || null;
    this.attrs = new Map(); this.dataset = Object.create(null); this.style = makeStyleProxy();
    this.children = []; this.parentElement = null; this.parentNode = null; this.textContent = '';
    this.width = 0; this.height = 0; this.offsetWidth = 692; this.offsetHeight = 42; this.offsetLeft = 0;
    this._bus = createBus(); this.addListenerCount = 0;
    this.classList = {
      add: (...cs) => { const s = new Set(this.className.split(/\s+/).filter(Boolean)); for (const x of cs) if (x) s.add(x); this.className = [...s].join(' '); },
      remove: (...cs) => { const d = new Set(cs); this.className = this.className.split(/\s+/).filter((x) => x && !d.has(x)).join(' '); },
      contains: (x) => this.className.split(/\s+/).includes(x),
    };
  }
  get className() { return this.attrs.get('class') || ''; }
  set className(v) { this.attrs.set('class', String(v || '')); }
  get id() { return this.attrs.get('id') || ''; }
  set id(v) { this.attrs.set('id', String(v || '')); }
  get lastElementChild() { return this.children[this.children.length - 1] || null; }
  setAttribute(k, v) { this.attrs.set(String(k), String(v)); }
  getAttribute(k) { return this.attrs.has(String(k)) ? this.attrs.get(String(k)) : null; }
  hasAttribute(k) { return this.attrs.has(String(k)); }
  removeAttribute(k) { this.attrs.delete(String(k)); }
  appendChild(ch) {
    if (!ch) return ch;
    if (ch._isFrag) { for (const k of [...ch.children]) this.appendChild(k); return ch; }
    if (ch.parentElement) ch.remove();
    ch.parentElement = this; ch.parentNode = this; this.children.push(ch); return ch;
  }
  append(...kids) { for (const k of kids) this.appendChild(k); }
  replaceChildren(...kids) { for (const c of this.children) { c.parentElement = null; c.parentNode = null; } this.children = []; for (const k of kids) this.appendChild(k); }
  remove() { if (!this.parentElement) return; const i = this.parentElement.children.indexOf(this); if (i >= 0) this.parentElement.children.splice(i, 1); this.parentElement = null; this.parentNode = null; }
  cloneNode(deep = false) {
    const c = new MiniDomNode(this.tagName, this.ownerDocument);
    for (const [k, v] of this.attrs) c.attrs.set(k, v);
    c.textContent = this.textContent;
    if (deep) for (const ch of this.children) c.appendChild(ch.cloneNode(true));
    return c;
  }
  matches(sel) {
    return sel.split(',').some((raw) => {
      const s = raw.trim();
      if (!s) return false;
      if (s === '*') return true;
      if (s.startsWith('.')) return this.classList.contains(s.slice(1));
      if (s.startsWith('#')) return this.id === s.slice(1);
      const m = /^([a-zA-Z0-9_-]*)\[([^\]=^$*]+)(?:(\^=|\$=|=)"([^"]*)")?\]$/.exec(s);
      if (m) {
        if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
        const v = this.getAttribute(m[2]);
        if (v === null) return false;
        if (!m[3]) return true;
        if (m[3] === '=') return v === m[4];
        if (m[3] === '^=') return v.startsWith(m[4]);
        if (m[3] === '$=') return v.endsWith(m[4]);
      }
      return this.tagName === s.toUpperCase();
    });
  }
  closest(sel) { let c = this; while (c) { if (c.matches(sel)) return c; c = c.parentElement; } return null; }
  querySelectorAll(sel) { const o = []; const w = (n) => { for (const ch of n.children) { if (ch.matches(sel)) o.push(ch); w(ch); } }; w(this); return o; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(t, fn) { this.addListenerCount += 1; this._bus.addEventListener(t, fn); }
  removeEventListener(t, fn) { this._bus.removeEventListener(t, fn); }
  dispatchEvent(ev) { this._bus.dispatch(ev.type, ev); }
  getBoundingClientRect() { return { left: 100, top: 80, width: 120, height: 32, right: 220, bottom: 112 }; }
  getContext(type) { return type === '2d' ? (this._ctx2d || (this._ctx2d = makeFake2dCtx(this._recorder))) : null; }
}

function parseTinySvgXml(xml, doc) {
  const stack = [];
  let rootEl = null;
  const tagRe = /<(\/?)([a-zA-Z0-9:_-]+)([^>]*?)(\/?)>/g;
  let m;
  while ((m = tagRe.exec(xml)) !== null) {
    const [, closing, tag, attrStr, selfClose] = m;
    if (closing) { stack.pop(); continue; }
    const el = new MiniDomNode(tag, doc);
    for (const am of attrStr.matchAll(/([a-zA-Z0-9:_-]+)="([^"]*)"/g)) el.setAttribute(am[1], am[2]);
    if (stack.length > 0) stack[stack.length - 1].appendChild(el); else rootEl = el;
    if (!selfClose) stack.push(el);
  }
  return { documentElement: rootEl };
}

function createEnv({ withMO = true } = {}) {
  let nowMs = 100, rafId = 1, tmrId = 1;
  const rafs = new Map(), timers = new Map(), winBus = createBus(), docBus = createBus(), mos = [], ros = [];
  class FakeMO {
    constructor(cb) { this.cb = cb; this.target = null; this.opts = null; this.disconnected = false; mos.push(this); }
    observe(target, opts) { this.target = target; this.opts = opts || {}; this.disconnected = false; }
    disconnect() { this.disconnected = true; }
  }
  class FakeRO {
    constructor(cb) { this.cb = cb; this.targets = new Set(); ros.push(this); }
    observe(el) { this.targets.add(el); }
    disconnect() { this.targets.clear(); }
  }
  const htmlAttrs = new Map();
  const attrStats = { getCount: 0 };
  const notifyMo = (name) => {
    for (const mo of mos) {
      if (mo.disconnected || mo.target !== docEl) continue;
      if (!mo.opts?.attributeFilter || mo.opts.attributeFilter.includes(name)) mo.cb([{ type: 'attributes', target: docEl, attributeName: name }]);
    }
  };
  const docEl = {
    getAttribute(k) { attrStats.getCount += 1; return htmlAttrs.get(k) ?? null; },
    setAttribute(k, v) { htmlAttrs.set(k, String(v)); notifyMo(k); },
    removeAttribute(k) { htmlAttrs.delete(k); notifyMo(k); },
  };
  const doc = {
    hidden: false, documentElement: docEl, fonts: { ready: Promise.resolve() },
    createElement: (t) => new MiniDomNode(t, doc), createElementNS: (_ns, t) => new MiniDomNode(t, doc),
    createDocumentFragment() { const f = new MiniDomNode('#frag', doc); f._isFrag = true; return f; },
    importNode(n, d) { const c = n.cloneNode(d); c.ownerDocument = doc; return c; },
    getElementById: () => null, addEventListener: docBus.addEventListener, removeEventListener: docBus.removeEventListener,
    dispatchEvent: (ev) => docBus.dispatch(ev.type, ev),
  };
  const parserStats = { calls: 0 };
  class FakeDOMParser {
    parseFromString(str) { parserStats.calls += 1; return parseTinySvgXml(str, { _parsedDoc: true }); }
  }
  const win = {
    console, Math, Number, String, Boolean, Array, Object, Map, Set, WeakMap, Promise, Error, TypeError, Symbol, RegExp,
    Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer,
    Date: Object.assign(function FakeDate(...a) { return new Date(...a); }, { now: () => nowMs, parse: Date.parse }),
    performance: { now: () => nowMs }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    document: doc, Element: MiniDomNode, HTMLElement: MiniDomNode, DOMParser: FakeDOMParser, ResizeObserver: FakeRO,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener: winBus.addEventListener, removeEventListener: winBus.removeEventListener,
    dispatchEvent: (ev) => winBus.dispatch(ev.type, ev),
    requestAnimationFrame(cb) { const id = rafId++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms = 0) { const id = tmrId++; timers.set(id, { fn, at: nowMs + Math.max(0, ms) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    queueMicrotask,
    CustomEvent: class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
  };
  if (withMO) win.MutationObserver = FakeMO;
  win.window = win; win.globalThis = win; win.self = win;
  const stepRaf = (dtMs = 16.67) => { nowMs += dtMs; const b = [...rafs.entries()]; rafs.clear(); for (const [, cb] of b) cb(nowMs); };
  return { win, doc, docEl, rafs, timers, winBus, docBus, mos, ros, attrStats, parserStats, stepRaf, getNow: () => nowMs };
}

test('hygiene & security: 4 engine bundles + deep test obey LF, no BOM, valid JS, 0 innerHTML, 0 eval/Function/import()', () => {
  const files = [
    path.join(ENG_DIR, 'borealis-fluid-stage.bundle.js'),
    path.join(ENG_DIR, 'borealis-kit-status.bundle.js'),
    path.join(ENG_DIR, 'borealis-orb-v7.bundle.js'),
    path.join(ENG_DIR, 'borealis-props-3d.bundle.js'),
    __filename,
  ];
  const testBuf = fs.readFileSync(__filename);
  assert.ok(testBuf.length <= 40960, `perf-engine-bundles-deep.test.mjs exceeds 40,960 B (${testBuf.length} B)`);
  for (const abs of files) {
    const buf = fs.readFileSync(abs);
    const txt = buf.toString('utf8');
    const base = path.basename(abs);
    assert.equal(buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF, false, `${base} must have no BOM`);
    assert.equal(txt.includes('\r'), false, `${base} must use LF-only line endings`);
    if (abs.endsWith('.bundle.js')) {
      assert.doesNotThrow(() => new vm.Script(txt, { filename: base }), `${base} must parse cleanly`);
      assert.equal(/\.(?:innerHTML|outerHTML|insertAdjacentHTML)\b|\bdocument\s*\.\s*write(?:ln)?\s*\(/i.test(txt), false, `${base}: 0 HTML injection`);
      assert.equal(/\b(?:eval|Function|import)\s*\(/.test(txt), false, `${base}: 0 dynamic code exec`);
    }
  }
});

test('fluid-stage: static gt() cache, lazy ue telemetry, cached brP() policy, and lazy zn/popovers init', () => {
  const src = readEng('borealis-fluid-stage.bundle.js');
  const env = createEnv({ withMO: true });
  const { win, doc, docEl, mos, attrStats, stepRaf } = env;

  let dateCalls = 0, f64Calls = 0;
  win.Date = Object.assign(function SpyDate(...a) { dateCalls += 1; return new Date(...a); }, { now: () => env.getNow(), parse: Date.parse });
  class SpyF64 extends Float64Array { constructor(...a) { super(...a); f64Calls += 1; } }
  win.Float64Array = SpyF64;

  vm.runInNewContext(src, win, { filename: 'borealis-fluid-stage.bundle.js' });
  const eng = win.__agPrismBorealisFluidEngine;
  for (const k of ['createFluidBackdrop', 'PODIUM_STUDIO_SPECS', 'createM3EPodium', 'createHomeV4StatsPopovers', 'createThinkingTheater', 'createVerticalSpine']) {
    assert.ok(k in eng, `fluid-stage export ${k} must remain intact`);
  }
  assert.equal(dateCalls, 0, 'bundle load must allocate 0 Date objects');

  // 1. Static gt() cache in createM3EPodium().sample
  const podium = eng.createM3EPodium('terracotta');
  const baseArgs = {
    nowMs: 100, cx: 640, cy: 360, diameter: 300, introScale: 1, introRotDeg: 0,
    sampleRightWave: () => 0, composerPullStrength: 0, composerTargetX: 640, composerTargetY: 650,
    breathSec: 0, reducedMotion: false,
  };
  f64Calls = 0;
  const s0 = podium.sample(baseArgs);
  assert.equal(s0.points.length, 72);
  assert.ok(Number.isFinite(s0.points[0][0]) && Number.isFinite(s0.points[0][1]));
  assert.ok(f64Calls >= 1, 'initial static shape populates gt() cache');

  f64Calls = 0;
  for (let i = 0; i < 20; i += 1) {
    const si = podium.sample({ ...baseArgs, nowMs: 100 + i * 16, breathSec: i * 0.016 });
    assert.equal(si.points.length, 72);
  }
  assert.equal(f64Calls, 0, '20 repeated static frames must hit gt() cache with 0 Float64Array allocations');

  podium.setStudio('lilac', true);
  f64Calls = 0;
  const sLilac = podium.sample(baseArgs);
  assert.ok(f64Calls >= 1, 'switching studio computes gt() for new shape');
  assert.notDeepEqual(sLilac.points[0], s0.points[0], 'new studio shape geometry must differ from terracotta');
  f64Calls = 0;
  podium.sample({ ...baseArgs, breathSec: 0.1 });
  assert.equal(f64Calls, 0, 'second static frame on lilac hits cache');

  podium.setStudio('mint', false);
  f64Calls = 0;
  podium.sample({ ...baseArgs, nowMs: env.getNow() + 120 });
  assert.ok(f64Calls >= 1, 'active morph computes dynamic gt()');
  podium.sample({ ...baseArgs, nowMs: env.getNow() + 600 });
  podium.sample({ ...baseArgs, nowMs: env.getNow() + 620 });
  f64Calls = 0;
  podium.sample({ ...baseArgs, nowMs: env.getNow() + 640 });
  assert.equal(f64Calls, 0, 'settled post-morph frames reuse static cache');

  // 2. Lazy ue telemetry + cached brP() policy reads
  const makeCv = (d) => {
    const c = d.createElement('canvas');
    c.width = 1280; c.height = 800; c.clientWidth = 1280; c.clientHeight = 800;
    c.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800 });
    return c;
  };
  const palette = {
    studioId: 'terracotta', baseBg: '#f6efe7', leftArch: '#efd7b2',
    leftArchRotDeg: 22, polarity: 'light', surgeM3E: ['#ee9b6b', '#c25e28', '#efd7b2'], surgeRim: '#fff',
  };
  const fluid = eng.createFluidBackdrop(makeCv(doc), makeCv(doc), palette, false, false, false);
  const tel = fluid.getWaveTelemetry();
  for (const k of ['leftArchMaxX', 'leftArchMinTopY', 'rightScallopMinX', 'rightScallopMeanX', 'accentArcMinX', 'accentArcMinY', 'railExpandedSmooth', 'podiumMinX', 'podiumMaxX', 'podiumMinY', 'podiumMaxY', 'podiumRotationDeg', 'podiumMeanRadiusPx', 'podiumDiameterPx', 'leftWaveMaxDispPx', 'podiumWaveMaxDispPx', 'surgeActive']) {
    assert.ok(k in tel, `getWaveTelemetry() missing key ${k}`);
  }
  assert.equal(typeof tel.leftArchMaxX, 'number');
  assert.equal(typeof tel.surgeActive, 'boolean');

  attrStats.getCount = 0;
  for (let i = 0; i < 20; i += 1) stepRaf(3);
  assert.equal(attrStats.getCount, 0, 'fluid-stage with MO must perform 0 getAttribute calls during 300Hz ticks');

  docEl.setAttribute('data-ag-br-battery', 'on');
  const drawsBeforeEco = fluid.getDrawCount();
  for (let i = 0; i < 60; i += 1) stepRaf(5);
  assert.ok(fluid.getDrawCount() - drawsBeforeEco <= 11, 'battery="on" via MO caps to ~30fps');
  assert.ok(mos.length >= 1 && !mos[0].disconnected);
  fluid.destroy();
  assert.equal(mos[0].disconnected, true, 'fluid-stage destroy() disconnects policy MO');

  // Without MO: 0 getAttribute calls before FPS gate
  const envNoMo = createEnv({ withMO: false });
  vm.runInNewContext(src, envNoMo.win, { filename: 'borealis-fluid-stage.bundle.js' });
  const flNoMo = envNoMo.win.__agPrismBorealisFluidEngine.createFluidBackdrop(makeCv(envNoMo.doc), makeCv(envNoMo.doc), palette, false, false, false);
  envNoMo.attrStats.getCount = 0;
  for (let i = 0; i < 4; i += 1) envNoMo.stepRaf(3);
  assert.equal(envNoMo.attrStats.getCount, 0, 'fluid-stage without MO does 0 getAttribute calls before FPS gate');
  flNoMo.destroy();

  // 3. createHomeV4StatsPopovers lazy init (0 Dates & 0 dummy dot buttons before open('overview'), delegated listeners)
  dateCalls = 0;
  const hostEl = doc.createElement('div');
  const pop = eng.createHomeV4StatsPopovers({
    hostEl, getStageCenterX: () => 640, isReducedMotion: () => true, isCaptureMode: () => true, onRequestClose() {},
  });
  assert.equal(dateCalls, 0, 'popovers mount must allocate 0 Date objects');
  assert.equal(hostEl.querySelectorAll('.hv4-pixel-dot').length, 0, 'must not build 50 throwaway dot buttons before open("overview")');
  pop.open('overview');
  const dots30 = hostEl.querySelectorAll('.hv4-pixel-dot');
  assert.equal(dots30.length, 50);
  for (const d of dots30) assert.equal(d.addListenerCount, 0, 'heatmap dots must use delegated listeners');
  pop.setOverviewPeriod('7d', true);
  assert.equal(hostEl.querySelectorAll('.hv4-pixel-dot').length, 28);
  pop.setOverviewPeriod('26w', true);
  assert.equal(hostEl.querySelectorAll('.hv4-pixel-dot').length, 182);
  assert.equal(pop.getOverviewPeriod(), '26w');
  assert.equal(pop.getAudit().heatmapCellCount, 182);
  pop.destroy();
});

test('kit-status: SidebarStatusEngine sb:/pp: occlusion vs ov:/hc:/st: live, MO wake, Ii LUT, zi LUT, $n single-pass, DOMParser cache + unique mask IDs', () => {
  const src = readEng('borealis-kit-status.bundle.js');
  assert.equal(src.includes('n.replace(/(-?\\d+\\.\\d+),(-?\\d+\\.\\d+)/g'), false, '$n must drop regex re-parsing');

  const env = createEnv({ withMO: true });
  const { win, doc, docEl, rafs, mos, attrStats, parserStats, stepRaf } = env;
  vm.runInNewContext(src, win, { filename: 'borealis-kit-status.bundle.js' });
  const kit = win.__agPrismBorealisKitEngine;

  // 1. SidebarStatusEngine occlusion & wake behavior
  const eng = new kit.SidebarStatusEngine({ theme: 'dark', isReducedMotion: () => false, onSettleComplete() {} });
  const [sbSlot, ppSlot, ovSlot, hcSlot, stSlot] = Array.from({ length: 5 }, () => doc.createElement('span'));
  eng.registerThread('sb:c1', sbSlot, 'thinking');
  eng.registerThread('pp:c2', ppSlot, 'task');
  assert.equal(eng.hasAnyAnimatedEntry(), true);
  assert.equal(eng.isRafActive(), true);

  // Home active with expanded sidebar must NOT occlude sb:/pp: (sidebar remains visible on Home)
  const sbRec = { clears: 0, strokes: [], fills: [], pts: [] };
  sbSlot.children[0]._ctx2d = makeFake2dCtx(sbRec);
  eng.entries.get('sb:c1').ctx = sbSlot.children[0]._ctx2d;
  docEl.setAttribute('data-ag-br-home', '1');
  assert.equal(eng._brSbOcc, false, 'data-ag-br-home="1" must NOT occlude sb:/pp: when sidebar is expanded');
  assert.equal(eng.hasAnyAnimatedEntry(), true, 'sb:/pp: stay animated on html[data-ag-br-home="1"]');
  assert.equal(eng.isRafActive(), true);
  docEl.removeAttribute('data-ag-br-home');

  // Occlude via data-ag-br-sidebar-collapsed="1"
  docEl.setAttribute('data-ag-br-sidebar-collapsed', '1');
  assert.equal(eng._brSbOcc, true);
  assert.equal(eng.hasAnyAnimatedEntry(), false);
  assert.equal(eng.isRafActive(), false);
  assert.equal(rafs.size, 0);

  // CRITICAL: ov:, hc:, st: MUST STAY LIVE even when collapsed or on Home!
  for (const [tid, slot] of [['ov:bg1', ovSlot], ['hc:pop1', hcSlot], ['st:top1', stSlot]]) {
    eng.registerThread(tid, slot, 'thinking');
    assert.equal(eng.hasAnyAnimatedEntry(), true, `${tid} must stay LIVE when sidebar collapsed`);
    assert.equal(eng.isRafActive(), true, `${tid} must keep rAF alive when sidebar collapsed`);
    eng.setThreadState(tid, 'idle');
    assert.equal(eng.isRafActive(), false, `idling ${tid} returns occluded sb:/pp: to 0 rAF`);
  }

  // Coexistence: ov: renders while occluded sb: is skipped in handleFrame; 0 getAttribute calls with MO
  eng.registerThread('ov:live', ovSlot, 'thinking');
  const ovRec = { clears: 0, strokes: [], fills: [], pts: [] };
  ovSlot.children[0]._ctx2d = makeFake2dCtx(ovRec);
  eng.entries.get('ov:live').ctx = ovSlot.children[0]._ctx2d;
  sbRec.clears = 0;
  attrStats.getCount = 0;
  stepRaf(20);
  assert.equal(ovRec.clears, 1, 'live ov: entry renders while sidebar collapsed');
  assert.equal(sbRec.clears, 0, 'occluded sb: entry skips canvas render while collapsed');
  for (let i = 0; i < 10; i += 1) stepRaf(3);
  assert.equal(attrStats.getCount, 0, 'SidebarStatusEngine handleFrame does 0 getAttribute calls with MO');

  // Expanding sidebar wakes & repaints immediately; Home active attr must stay non-occluding while collapsed attrs occlude
  eng.setThreadState('ov:live', 'idle');
  sbRec.clears = 0;
  docEl.removeAttribute('data-ag-br-sidebar-collapsed');
  assert.equal(eng.isRafActive(), true, 'expanding sidebar immediately wakes rAF');
  assert.ok(sbRec.clears >= 1, 'expanding sidebar immediately repaints sidebar canvas');
  docEl.setAttribute('data-ag-borealis-home-active', '1');
  assert.equal(eng._brSbOcc, false, 'data-ag-borealis-home-active="1" must NOT occlude sb:/pp: when sidebar is expanded');
  assert.equal(eng.isRafActive(), true);
  docEl.removeAttribute('data-ag-borealis-home-active');
  docEl.setAttribute('data-ag-borealis-sidebar-collapsed', '1');
  assert.equal(eng.isRafActive(), false, 'data-ag-borealis-sidebar-collapsed="1" occludes sb:/pp:');
  docEl.removeAttribute('data-ag-borealis-sidebar-collapsed');
  assert.equal(eng.isRafActive(), true);

  // 2. Verify 37-entry Ii LUT exact RGBA colors (dark & light) + 64-vertex zi unit circle
  const expectedIi = (e, th) => {
    const pal = th === 'dark'
      ? { p: [246, 185, 78], s: [56, 189, 248], c: [91, 155, 255], h: [138, 184, 255] }
      : { p: [217, 130, 24], s: [14, 165, 233], c: [37, 99, 235], h: [29, 78, 216] };
    const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const mix = (a, b, t) => { const r = cl(t); return [Math.round(a[0] + (b[0] - a[0]) * r), Math.round(a[1] + (b[1] - a[1]) * r), Math.round(a[2] + (b[2] - a[2]) * r)]; };
    const r = cl(e); let op, rgb;
    if (r <= 0.24) { const u = r / 0.24; op = 0.85 * (u ** 1.15); rgb = u <= 0.48 ? pal.p : mix(pal.p, pal.s, ((u - 0.48) / 0.52) ** 2 * (3 - 2 * ((u - 0.48) / 0.52))); }
    else { const u = (r - 0.24) / 0.76; op = 0.85 + 0.15 * u; rgb = u <= 0.55 ? mix(pal.s, pal.c, u / 0.55) : mix(pal.c, pal.h, (u - 0.55) / 0.45); }
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${cl(op).toFixed(3)})`;
  };
  for (const theme of ['dark', 'light']) {
    eng.setTheme(theme);
    sbRec.strokes.length = 0; sbRec.fills.length = 0; sbRec.pts.length = 0;
    eng.renderEntryCanvas(eng.entries.get('sb:c1'), env.getNow() + 500);
    assert.equal(sbRec.strokes.length, 36);
    for (let i = 0; i < 36; i += 1) assert.equal(sbRec.strokes[i], expectedIi((i + 0.5) / 36, theme));
    assert.equal(sbRec.fills[0], expectedIi(1, theme));
    assert.equal(sbRec.pts.length, 64, `${theme} zi must draw 64 unit-circle vertices`);
  }

  assert.equal(mos[0].disconnected, false);
  eng.destroy();
  assert.equal(mos[0].disconnected, true, 'SidebarStatusEngine.destroy() disconnects MO');

  // 3. Single-pass $n / he output equivalence across shapes & sizes
  for (const sh of ['Circle', 'Square', 'Clover4Leaf', 'Diamond', 'Cookie7Sided', 'Flower']) {
    const d100 = kit.getStaticShapePathD(sh, 100);
    const d24 = kit.getStaticShapePathD(sh, 24);
    assert.match(d100, /^M-?\d+\.\d{2},-?\d+\.\d{2}(?:C-?\d+\.\d{2},-?\d+\.\d{2} -?\d+\.\d{2},-?\d+\.\d{2} -?\d+\.\d{2},-?\d+\.\d{2})+Z$/);
    assert.match(d24, /^M-?\d+\.\d{2},-?\d+\.\d{2}(?:C-?\d+\.\d{2},-?\d+\.\d{2} -?\d+\.\d{2},-?\d+\.\d{2} -?\d+\.\d{2},-?\d+\.\d{2})+Z$/);
    for (const v of d100.match(/-?\d+\.\d+/g).map(Number)) assert.ok(v >= 8 && v <= 92);
  }
  assert.equal(kit.getStaticShapePathD('Circle', 0).startsWith('M0.00,0.00'), true);

  // 4. DOMParser clone caching + unique mask IDs for new-chat, model, copy, prism-dock + brand mark
  parserStats.calls = 0;
  const allMaskIds = new Set();
  for (const id of ['new-chat', 'model', 'copy', 'prism-dock']) {
    for (let k = 0; k < 4; k += 1) {
      const dual = kit.createMicroIconDual(id, 16 + k);
      const filled = dual.querySelector('.is-filled');
      assert.equal(filled.getAttribute('width'), String(16 + k));
      const maskEl = filled.querySelector('mask[id]');
      const gMask = filled.querySelector('g[mask]');
      assert.ok(maskEl && gMask, `${id} filled icon must keep <mask> and <g mask>`);
      const mid = maskEl.getAttribute('id');
      assert.ok(mid && !mid.includes('__br_p__'));
      assert.equal(allMaskIds.has(mid), false, `duplicate mask id ${mid}`);
      allMaskIds.add(mid);
      assert.equal(gMask.getAttribute('mask'), `url(#${mid})`);
    }
  }
  assert.equal(parserStats.calls, 8, `4 icons x 2 variants must parse only 8 prototypes, got ${parserStats.calls}`);

  const beforeAttach = parserStats.calls;
  kit.createMicroIconDual('attach', 16);
  kit.createMicroIconDual('attach', 18);
  kit.createMicroIconDual('attach', 20);
  assert.equal(parserStats.calls - beforeAttach, 2);

  const beforeBrand = parserStats.calls;
  const b1 = kit.createBorealisBrandMark('dark', 20, 'br-sb-1');
  const b2 = kit.createBorealisBrandMark('dark', 24, 'br-sb-2');
  assert.equal(parserStats.calls - beforeBrand, 1, 'repeated dark brand marks parse prototype once');
  assert.ok(b1.querySelector('linearGradient[id="br-sb-1-orb"]'));
  assert.ok(b2.querySelector('linearGradient[id="br-sb-2-orb"]'));
  assert.equal(b2.getAttribute('width'), '24');
});

test('orb-v7: lazy zero-boot getter, transform write dedupe, rAF-coalesced pointermove + real UI selectors, cached brP()', async () => {
  const src = readEng('borealis-orb-v7.bundle.js');
  assert.equal(src.includes('.hv4-rail'), false, 'dead legacy .hv4-rail must be removed');
  assert.equal(src.includes('.v4-sidebar'), false, 'dead legacy .v4-sidebar must be removed');

  // 1. Lazy Factory Wrapper: Workspace-only window runs 0 boot & allows delete/override without booting
  const wsEnv = createEnv({ withMO: true });
  let freezeCalls = 0;
  const origFreeze = Object.freeze;
  wsEnv.win.Object = new Proxy(Object, {
    get(t, p) { return p === 'freeze' ? (x) => { freezeCalls += 1; return origFreeze(x); } : Reflect.get(t, p); },
  });
  vm.runInNewContext(src, wsEnv.win, { filename: 'borealis-orb-v7.bundle.js' });
  const desc = Object.getOwnPropertyDescriptor(wsEnv.win, '__agPrismBorealisOrbEngine');
  assert.equal(typeof desc?.get, 'function');
  assert.equal(desc.configurable, true);
  assert.equal(freezeCalls, 0, 'Workspace-only window must execute 0 orb-v7 boot work');
  delete wsEnv.win.__agPrismBorealisOrbEngine;
  assert.equal(freezeCalls, 0, 'deleting unbooted lazy getter must not trigger boot');

  const setEnv = createEnv({ withMO: true });
  vm.runInNewContext(src, setEnv.win, { filename: 'borealis-orb-v7.bundle.js' });
  const fake = { mock: true };
  setEnv.win.__agPrismBorealisOrbEngine = fake;
  assert.equal(setEnv.win.__agPrismBorealisOrbEngine, fake);

  // 2. First read boots transparently + runtime transform dedupe & rAF-coalesced pointermove
  const env = createEnv({ withMO: true });
  const { win, doc, rafs, winBus, mos, attrStats, stepRaf } = env;
  const makeOrbCanvas = (id) => {
    const bus = createBus();
    const counters = { transform: 0 };
    const el = {
      id, width: 320, height: 320, clientWidth: 144, ownerDocument: doc,
      style: makeStyleProxy(counters), _tfCounters: counters,
      setAttribute() {}, closest: () => null, setPointerCapture() {}, hasPointerCapture: () => false, releasePointerCapture() {},
      addEventListener: bus.addEventListener, removeEventListener: bus.removeEventListener,
      getBoundingClientRect: () => ({ left: 568, top: 210, width: 144, height: 144, right: 712, bottom: 354 }),
    };
    el.getContext = () => createFakeGl({ canvas: el });
    return el;
  };
  const orbCanvas = makeOrbCanvas('orb');
  const whipCanvas = makeOrbCanvas('whip');
  win.Image = class MockImage { constructor() { this.complete = true; this.naturalWidth = 4; } decode() { return Promise.resolve(); } };

  vm.runInNewContext(src, win, { filename: 'borealis-orb-v7.bundle.js' });
  const eng1 = win.__agPrismBorealisOrbEngine;
  assert.strictEqual(eng1, win.__agPrismBorealisOrbEngine);
  assert.equal(eng1.version, '7.0');
  assert.equal(Object.getOwnPropertyDescriptor(win, '__agPrismBorealisOrbEngine').get, undefined);

  let ready = false;
  const host = eng1.createBorealisOrbHost({
    orbCanvas, whipCanvas, initialSkin: 'classic', initialBgHex: '#f6efe7',
    loadAssetUrl: async (rel) => `mock://${rel}`, onReady: () => { ready = true; },
  });
  for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  assert.equal(ready, true);

  for (let i = 0; i < 80; i += 1) stepRaf(20);
  whipCanvas._tfCounters.transform = 0;
  attrStats.getCount = 0;
  for (let i = 0; i < 40; i += 1) stepRaf(20);
  for (let i = 0; i < 15; i += 1) stepRaf(3);
  assert.equal(whipCanvas._tfCounters.transform, 0, 'idle whipCanvas must skip unchanged r.style.transform writes');
  assert.equal(attrStats.getCount, 0, 'orb-v7 with MO must do 0 getAttribute calls across 300Hz & 60Hz ticks');

  // Repeated paintNow() at identical pose skips BOTH n.style.transform & r.style.transform writes
  host.paintNow();
  orbCanvas._tfCounters.transform = 0;
  whipCanvas._tfCounters.transform = 0;
  for (let i = 0; i < 10; i += 1) host.paintNow();
  assert.equal(orbCanvas._tfCounters.transform, 0, 'stationary paintNow() must skip redundant n.style.transform writes');
  assert.equal(whipCanvas._tfCounters.transform, 0, 'stationary paintNow() must skip redundant r.style.transform writes');

  // Action/shake updates transforms cleanly
  host.playAction('peek_zoom');
  for (let i = 0; i < 10; i += 1) stepRaf(20);
  assert.ok(orbCanvas._tfCounters.transform > 0, 'animated orb pose must update n.style.transform');

  // rAF-coalesced non-drag pointermove: 10 rapid moves -> 0 sync closest(), 1 hover rAF, 1 closest() on flush
  const uiTarget = doc.createElement('div');
  uiTarget.className = 'hv4-island-stack';
  let closestCalls = 0, lastSel = '';
  uiTarget.closest = (sel) => { closestCalls += 1; lastSel = sel; return uiTarget; };
  const rafsBefore = rafs.size;
  for (let i = 0; i < 10; i += 1) winBus.dispatch('pointermove', { clientX: 300 + i, clientY: 220, pointerId: 1, target: uiTarget });
  assert.equal(closestCalls, 0, 'non-drag pointermove must NOT call closest() synchronously');
  assert.equal(rafs.size, rafsBefore + 1, '10 rapid pointermoves must coalesce into 1 hover rAF');
  stepRaf(16.67);
  assert.equal(closestCalls, 1, 'flushed hover rAF calls closest() once');
  assert.ok(lastSel.includes('.hv4-island-stack') && lastSel.includes('[data-testid="agent-input-box"]') && lastSel.includes('.ag-br-home-bar') && lastSel.includes('.ag-br-mp-portal') && lastSel.includes('.ag-br-orch-subcard'));

  // Hidden cancels pending hover rAF cleanly
  winBus.dispatch('pointermove', { clientX: 400, clientY: 240, pointerId: 1, target: uiTarget });
  doc.hidden = true;
  env.docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0, 'document.hidden cancels main rAF and pending hover rAF');

  assert.ok(mos.length >= 1 && !mos[0].disconnected);
  host.destroy();
  assert.equal(mos[0].disconnected, true, 'orb-v7 destroy() disconnects policy MO');
});

test('props-3d: lazy zero-boot Three.js getter, transparent first-access boot, and cached brP() policy reads', () => {
  const src = readEng('borealis-props-3d.bundle.js');

  // 1. Workspace-only window: ZERO Three.js init / typed-array allocations
  const wsEnv = createEnv({ withMO: true });
  let threeAllocs = 0;
  class SpyF32 extends Float32Array { constructor(...a) { super(...a); threeAllocs += 1; } }
  class SpyU16 extends Uint16Array { constructor(...a) { super(...a); threeAllocs += 1; } }
  wsEnv.win.Float32Array = SpyF32;
  wsEnv.win.Uint16Array = SpyU16;
  vm.runInNewContext(src, wsEnv.win, { filename: 'borealis-props-3d.bundle.js' });

  const desc = Object.getOwnPropertyDescriptor(wsEnv.win, '__agPrismBorealisProps3DEngine');
  assert.equal(typeof desc?.get, 'function');
  assert.equal(desc.configurable, true);
  assert.equal(threeAllocs, 0, 'Workspace-only window must allocate 0 Three.js typed arrays');
  delete wsEnv.win.__agPrismBorealisProps3DEngine;
  assert.equal(threeAllocs, 0, 'Ch30 delete teardown on unbooted props-3d must not trigger boot');

  // 2. First access transparently boots Three.js + caches brP() policy via MO
  const env = createEnv({ withMO: true });
  const { win, doc, docEl, mos, attrStats, stepRaf } = env;
  vm.runInNewContext(src, win, { filename: 'borealis-props-3d.bundle.js' });

  const eng1 = win.__agPrismBorealisProps3DEngine;
  assert.strictEqual(eng1, win.__agPrismBorealisProps3DEngine);
  assert.equal(eng1.version, 'R21');
  assert.equal(Object.getOwnPropertyDescriptor(win, '__agPrismBorealisProps3DEngine').get, undefined);

  const canvas = doc.createElement('canvas');
  canvas.width = 1280; canvas.height = 800;
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 });
  const gl = createFakeGl({ canvas });
  canvas.getContext = (tp) => (tp === 'webgl2' ? gl : makeFake2dCtx());
  const stageEl = doc.createElement('section');

  const stage = eng1.createProps3DStage({
    canvas, stageEl, initialEnv: 'terracotta',
    getOrbCircle: () => ({ cx: 640, cy: 360, r: 68 }),
    onDragLook() {}, onSculptureHover() {}, onSculptureTap() {}, onOrbGraze() {},
  });

  attrStats.getCount = 0;
  for (let i = 0; i < 20; i += 1) stepRaf(3);
  for (let i = 0; i < 5; i += 1) stepRaf(20);
  assert.equal(attrStats.getCount, 0, 'props-3d with MO does 0 getAttribute calls across 300Hz & 60Hz ticks');

  docEl.setAttribute('data-ag-br-battery', 'on');
  const drawsBefore = stage.getDrawCount();
  for (let i = 0; i < 60; i += 1) stepRaf(5);
  assert.ok(stage.getDrawCount() - drawsBefore <= 11, 'props-3d battery="on" via MO caps to ~30fps');

  assert.ok(mos.length >= 1 && !mos[0].disconnected);
  stage.destroy();
  assert.equal(mos[0].disconnected, true, 'props-3d destroy() disconnects policy MO');
});

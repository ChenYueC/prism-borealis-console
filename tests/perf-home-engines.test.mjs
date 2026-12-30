import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const readDlc = (rel) => readDlcGroup(rel, path.join(ROOT, 'prism-dlc'));

function createEventBus() {
  const map = new Map();
  return {
    addEventListener(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      map.get(type)?.delete(fn);
    },
    dispatch(type, ev = {}) {
      const e = { type, preventDefault() {}, stopPropagation() {}, ...ev };
      for (const fn of [...(map.get(type) || [])]) fn(e);
    },
    count(type) {
      return map.get(type)?.size || 0;
    },
  };
}

function makeStyleProxy(counters) {
  const store = Object.create(null);
  return new Proxy(store, {
    set(target, prop, value) {
      target[prop] = value;
      if (counters && prop in counters) counters[prop] += 1;
      return true;
    },
    get(target, prop) {
      if (prop === 'setProperty') return (k, v) => { target[k] = v; };
      if (prop === 'removeProperty') return (k) => { delete target[k]; };
      return target[prop] ?? '';
    },
  });
}

function createFakeGl(opts = {}) {
  const counters = {
    loseContext: 0,
    texSubImage2D: 0,
    generateMipmap: 0,
    drawElements: 0,
    drawArrays: 0,
    activeTex: 0,
  };
  let activeTexUnit = 0;
  const consts = {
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
  let nextId = 1;
  const loseExt = { loseContext() { counters.loseContext += 1; } };
  const base = {
    ...consts,
    canvas: opts.canvas || { width: 320, height: 320 },
    drawingBufferWidth: 320,
    drawingBufferHeight: 320,
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true }),
    getError: () => 0,
    isContextLost: () => false,
    checkFramebufferStatus: () => consts.FRAMEBUFFER_COMPLETE,
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getProgramParameter: (_p, pname) => (pname === consts.LINK_STATUS ? true : 0),
    getProgramInfoLog: () => '',
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getSupportedExtensions: () => ['EXT_color_buffer_float', 'OES_texture_float_linear', 'WEBGL_lose_context'],
    getInternalformatParameter: () => [4, 2, 1],
    getParameter(p) {
      if (p === consts.VERSION) return 'WebGL 2.0 (Mock)';
      if (p === consts.SHADING_LANGUAGE_VERSION) return 'WebGL GLSL ES 3.00';
      if (p === consts.RENDERER) return 'MockGL';
      if (p === consts.MAX_TEXTURE_SIZE || p === consts.MAX_CUBE_MAP_TEXTURE_SIZE) return 4096;
      if (p === consts.MAX_SAMPLES) return 4;
      if (p === consts.MAX_COMBINED_TEXTURE_IMAGE_UNITS || p === consts.MAX_TEXTURE_IMAGE_UNITS) return 16;
      if (p === consts.MAX_VERTEX_ATTRIBS) return 16;
      if (p === consts.MAX_VERTEX_UNIFORM_VECTORS || p === consts.MAX_FRAGMENT_UNIFORM_VECTORS) return 256;
      if (p === consts.MAX_VARYING_VECTORS) return 16;
      if (p === consts.MAX_DRAW_BUFFERS || p === consts.MAX_COLOR_ATTACHMENTS) return 8;
      return 0;
    },
    getExtension(name) {
      if (name === 'WEBGL_lose_context') return loseExt;
      if (name === 'EXT_texture_filter_anisotropic') return { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 };
      if (name === 'EXT_color_buffer_float' || name === 'OES_texture_float_linear') return {};
      return null;
    },
    createShader: () => ({ id: nextId++ }),
    createProgram: () => ({ id: nextId++ }),
    createBuffer: () => ({ id: nextId++ }),
    createTexture: () => ({ id: nextId++ }),
    createFramebuffer: () => ({ id: nextId++ }),
    createRenderbuffer: () => ({ id: nextId++ }),
    createVertexArray: () => ({ id: nextId++ }),
    getUniformLocation: (_p, name) => ({ name }),
    getAttribLocation: () => 0,
    activeTexture(u) { activeTexUnit = u - consts.TEXTURE0; counters.activeTex = activeTexUnit; },
    texSubImage2D() { if (activeTexUnit === 13) counters.texSubImage2D += 1; },
    generateMipmap() { if (activeTexUnit === 13) counters.generateMipmap += 1; },
    drawElements() { counters.drawElements += 1; },
    drawArrays() { counters.drawArrays += 1; },
    readPixels(_x, _y, _w, _h, _f, _t, buf) { if (buf) buf.fill(0); },
  };
  const gl = new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    },
  });
  return { gl, counters };
}

function makeFake2dCtx(counters) {
  return new Proxy({
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
    drawImage() { if (counters) counters.drawImage += 1; },
    fillRect() { if (counters) counters.fillRect += 1; },
    clearRect() {},
    save() {}, restore() {}, setTransform() {}, beginPath() {}, moveTo() {}, bezierCurveTo() {},
    closePath() {}, fill() {}, stroke() {}, clip() {}, arc() {},
  }, {
    get(t, p) { return p in t ? t[p] : () => {}; },
  });
}

function createClockEnv() {
  let nowMs = 100;
  let rafId = 1;
  let tmrId = 1;
  const rafs = new Map();
  const timers = new Map();
  const winBus = createEventBus();
  const docBus = createEventBus();
  const resizeObservers = [];

  class FakeResizeObserver {
    constructor(cb) { this.cb = cb; this.targets = new Set(); resizeObservers.push(this); }
    observe(el) { this.targets.add(el); }
    unobserve(el) { this.targets.delete(el); }
    disconnect() { this.targets.clear(); }
    trigger(entries) { this.cb(entries); }
  }

  const htmlAttrs = new Map();
  const docEl = {
    getAttribute: (k) => htmlAttrs.get(k) ?? null,
    setAttribute: (k, v) => htmlAttrs.set(k, String(v)),
    removeAttribute: (k) => htmlAttrs.delete(k),
  };

  const doc = {
    hidden: false,
    documentElement: docEl,
    fonts: { ready: Promise.resolve() },
    addEventListener: docBus.addEventListener,
    removeEventListener: docBus.removeEventListener,
    dispatchEvent: (ev) => docBus.dispatch(ev.type, ev),
    _bus: docBus,
  };

  const win = {
    console,
    Math, Number, String, Boolean, Array, Object, Map, Set, WeakMap, Promise, Error, TypeError,
    Float32Array, Float64Array, Uint8Array, Uint16Array, Uint32Array, Int32Array, ArrayBuffer,
    Date: Object.assign(function FakeDate(...a) { return new Date(...a); }, { now: () => nowMs, parse: Date.parse }),
    performance: { now: () => nowMs },
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    document: doc,
    ResizeObserver: FakeResizeObserver,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener: winBus.addEventListener,
    removeEventListener: winBus.removeEventListener,
    dispatchEvent: (ev) => winBus.dispatch(ev.type, ev),
    requestAnimationFrame(cb) { const id = rafId++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms = 0) { const id = tmrId++; timers.set(id, { fn, at: nowMs + Math.max(0, ms) }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval: () => 0,
    clearInterval() {},
    queueMicrotask,
    CustomEvent: class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
  };
  win.window = win;
  win.globalThis = win;
  win.self = win;

  const stepRaf = (dtMs = 16.67) => {
    nowMs += dtMs;
    const batch = [...rafs.entries()];
    rafs.clear();
    for (const [, cb] of batch) cb(nowMs);
  };
  const flushTimers = (ms) => {
    const end = nowMs + ms;
    while (true) {
      let pick = null;
      for (const [id, t] of timers.entries()) {
        if (t.at <= end && (!pick || t.at < pick.at)) pick = { id, ...t };
      }
      if (!pick) break;
      timers.delete(pick.id);
      nowMs = Math.max(nowMs, pick.at);
      pick.fn();
    }
    nowMs = end;
  };
  const setNow = (v) => { nowMs = v; };
  const getNow = () => nowMs;
  return { win, doc, rafs, timers, winBus, docBus, resizeObservers, stepRaf, flushTimers, setNow, getNow };
}

test('props-3d: tessellation cap, screen-space prefilter + hover rAF coalescing, hidden rAF stop, and WEBGL_lose_context', () => {
  const src = readDlc('engines/borealis-props-3d.bundle.js');
  // Verify invisible over-tessellation was reduced while keeping smooth silhouettes
  assert.equal(src.includes('Zc(256,'), false, 'glass_keycap must not use 256-slice over-tessellation');
  assert.equal(src.includes('Zc(112,48,'), false, 'torus_pair must not use 112x48 over-tessellation');
  assert.ok(src.includes('Zc(160,r.length-1,'), 'glass_keycap should use 160 angular slices for crisp relief');
  assert.ok(src.includes('Zc(64,28,'), 'torus_pair should use 64x28 tessellation');

  const env = createClockEnv();
  const { win, doc, rafs, winBus, docBus, stepRaf } = env;
  class FakeElement {
    constructor(tag = 'div', uiMatch = false) {
      this.tagName = tag.toUpperCase();
      this.attrs = new Map();
      this.style = makeStyleProxy();
      this.width = 1280;
      this.height = 800;
      this._uiMatch = uiMatch;
      this.closestCalls = 0;
      this._bus = createEventBus();
    }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.get(k) ?? null; }
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 }; }
    addEventListener(t, fn) { this._bus.addEventListener(t, fn); }
    removeEventListener(t, fn) { this._bus.removeEventListener(t, fn); }
    closest() { this.closestCalls += 1; return this._uiMatch ? this : null; }
  }
  win.Element = FakeElement;
  win.HTMLElement = FakeElement;

  const canvas = new FakeElement('canvas');
  const { gl, counters: glCounters } = createFakeGl({ canvas });
  canvas.getContext = (tp) => (tp === 'webgl2' ? gl : makeFake2dCtx());
  const stageEl = new FakeElement('section');
  doc.createElement = (tag) => {
    const el = new FakeElement(tag);
    el.getContext = () => makeFake2dCtx();
    return el;
  };

  vm.runInNewContext(src, win, { filename: 'borealis-props-3d.bundle.js' });
  const hovers = [];
  const stage = win.__agPrismBorealisProps3DEngine.createProps3DStage({
    canvas,
    stageEl,
    initialEnv: 'terracotta',
    getOrbCircle: () => ({ cx: 640, cy: 360, r: 68 }),
    onDragLook() {},
    onSculptureHover: (spec) => hovers.push(spec ? spec.id : null),
    onSculptureTap() {},
    onOrbGraze() {},
  });

  // 1. Visible stage starts rAF and produces valid 4-sculpture snapshots
  assert.equal(rafs.size, 1, 'visible props stage must schedule main rAF');
  const snaps = stage.getSnapshots();
  assert.equal(snaps.length, 4, 'all 4 ceramic sculptures must be present');

  // 2. Rapid pointermove over empty center background coalesces to 1 hover rAF and skips closest() + hover hit
  const bgTarget = new FakeElement('div', false);
  for (let i = 0; i < 10; i += 1) {
    winBus.dispatch('pointermove', { clientX: 640 + i, clientY: 420, target: bgTarget, pointerId: 1 });
  }
  assert.equal(rafs.size, 2, '10 background pointermoves must coalesce into a single hover rAF (main + 1 hover)');
  stepRaf(16.67);
  assert.equal(bgTarget.closestCalls, 0, 'empty background hover must bypass Element.closest() via screen-space circle prefilter');
  assert.equal(hovers.length, 0, 'empty background must not trigger sculpture hover');

  // 3. Moving cursor directly onto a real projected sculpture center hits it accurately
  const targetSnap = snaps[0];
  const hitTarget = new FakeElement('div', false);
  winBus.dispatch('pointermove', { clientX: targetSnap.screenX, clientY: targetSnap.screenY, target: hitTarget, pointerId: 1 });
  stepRaf(16.67);
  assert.equal(hovers.at(-1), targetSnap.id, 'moving cursor over sculpture center must accurately hit it');
  assert.equal(stageEl.getAttribute('data-prop-hover'), 'true');

  // 4. Overlapping interactive UI element still clears hover cleanly
  const uiTarget = new FakeElement('button', true);
  winBus.dispatch('pointermove', { clientX: targetSnap.screenX, clientY: targetSnap.screenY, target: uiTarget, pointerId: 1 });
  stepRaf(16.67);
  assert.equal(hovers.at(-1), null);
  assert.equal(stageEl.getAttribute('data-prop-hover'), 'false');

  // 5. document.hidden cancels rAF immediately (0 rAF spin) and visibilitychange resumes cleanly
  doc.hidden = true;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0, 'props-3d must cancel rAF when document.hidden becomes true');
  const drawsWhileHidden = stage.getDrawCount();
  stepRaf(100);
  assert.equal(stage.getDrawCount(), drawsWhileHidden);
  assert.equal(rafs.size, 0);

  doc.hidden = false;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 1, 'props-3d must resume rAF on visibilitychange visible');
  stepRaf(20);
  assert.ok(stage.getDrawCount() > drawsWhileHidden, 'props-3d must render again after becoming visible');

  // 6. destroy() releases WebGL context via WEBGL_lose_context and cleans up visibilitychange listener
  const visBeforeDestroy = docBus.count('visibilitychange');
  assert.ok(visBeforeDestroy >= 1);
  stage.destroy();
  assert.equal(rafs.size, 0);
  assert.equal(glCounters.loseContext, 1, 'props-3d destroy() must invoke WEBGL_lose_context.loseContext()');
  assert.equal(docBus.count('visibilitychange'), visBeforeDestroy - 1, 'props-3d destroy() must remove visibilitychange listener');
  doc.hidden = true; docBus.dispatch('visibilitychange');
  doc.hidden = false; docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0, 'destroyed props-3d must never restart rAF');
});

test('orb-v7: projectStudio stops idle 72ms gBCR/drawImage/texSubImage2D polling, we() caches orbCssW, hidden stops rAF', async () => {
  const src = readDlc('engines/borealis-orb-v7.bundle.js');
  const env = createClockEnv();
  const { win, doc, rafs, winBus, docBus, resizeObservers, stepRaf } = env;

  const metrics = {
    orbGbcr: 0,
    bgGbcr: 0,
    clientWidthReads: 0,
    drawImage: 0,
  };
  let curClientWidth = 144;
  const studioHost = { dataset: { env: 'terracotta', drawer: 'closed' } };

  const backdropCanvas = {
    id: 'fluidBgCanvas',
    width: 1280,
    height: 800,
    getBoundingClientRect() {
      metrics.bgGbcr += 1;
      return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 };
    },
  };

  doc.getElementById = (id) => (id === 'fluidBgCanvas' ? backdropCanvas : null);
  doc.createElement = (tag) => {
    if (tag === 'canvas') {
      return { width: 256, height: 256, getContext: () => makeFake2dCtx(metrics) };
    }
    return { style: makeStyleProxy() };
  };

  const makeCanvasEl = (id) => {
    const bus = createEventBus();
    const el = {
      id,
      width: 320,
      height: 320,
      ownerDocument: doc,
      style: makeStyleProxy(),
      setAttribute() {},
      closest: (sel) => (sel === '[data-env]' ? studioHost : null),
      setPointerCapture() {},
      hasPointerCapture: () => false,
      releasePointerCapture() {},
      addEventListener: bus.addEventListener,
      removeEventListener: bus.removeEventListener,
      getBoundingClientRect() {
        metrics.orbGbcr += 1;
        return { left: 568, top: 210, width: curClientWidth, height: curClientWidth, right: 568 + curClientWidth, bottom: 210 + curClientWidth };
      },
      get clientWidth() {
        metrics.clientWidthReads += 1;
        return curClientWidth;
      },
    };
    const { gl, counters } = createFakeGl({ canvas: el });
    el.getContext = () => gl;
    el._glCounters = counters;
    return el;
  };

  const orbCanvas = makeCanvasEl('orb');
  const whipCanvas = makeCanvasEl('whip');
  win.Image = class MockImage {
    constructor() { this.complete = true; this.naturalWidth = 4; }
    decode() { return Promise.resolve(); }
  };

  vm.runInNewContext(src, win, { filename: 'borealis-orb-v7.bundle.js' });
  let readyFired = false;
  const host = win.__agPrismBorealisOrbEngine.createBorealisOrbHost({
    orbCanvas,
    whipCanvas,
    initialSkin: 'classic',
    initialBgHex: '#f6efe7',
    loadAssetUrl: async (rel) => `mock://${rel}`,
    onReady: () => { readyFired = true; },
  });

  // Wait for async loadVelvet microtasks across VM realm
  for (let i = 0; i < 3; i += 1) await new Promise((r) => setImmediate(r));
  assert.equal(readyFired, true, 'orb-v7 must finish async init cleanly');
  assert.equal(rafs.size, 1, 'visible orb-v7 must start rAF once ready');

  // Advance past initial 850ms fieldLiveUntil window and take 1 final settle frame
  for (let i = 0; i < 60; i += 1) stepRaf(20);

  // Reset idle counters and run 2,000ms (100 frames at 20ms) while completely idle
  metrics.orbGbcr = 0;
  metrics.bgGbcr = 0;
  metrics.clientWidthReads = 0;
  metrics.drawImage = 0;
  orbCanvas._glCounters.texSubImage2D = 0;
  orbCanvas._glCounters.generateMipmap = 0;

  const drawsBefore = host.getDrawCount();
  for (let i = 0; i < 100; i += 1) stepRaf(20);
  const drawsDuringIdle = host.getDrawCount() - drawsBefore;
  assert.ok(drawsDuringIdle >= 50, 'orb-v7 must stay smoothly animated while visible and idle');
  assert.equal(metrics.orbGbcr, 0, 'idle projectStudio() must NOT poll orbCanvas.getBoundingClientRect() every 72ms');
  assert.equal(metrics.bgGbcr, 0, 'idle projectStudio() must NOT poll backdrop.getBoundingClientRect() every 72ms');
  assert.equal(metrics.drawImage, 0, 'idle projectStudio() must NOT re-draw backdrop every 72ms');
  assert.equal(orbCanvas._glCounters.texSubImage2D, 0, 'idle projectStudio() must NOT upload texSubImage2D every 72ms');
  assert.equal(orbCanvas._glCounters.generateMipmap, 0, 'idle projectStudio() must NOT call generateMipmap every 72ms');
  assert.equal(metrics.clientWidthReads, 0, 'we() must use cached orbCssW instead of reading clientWidth every frame');

  // A-1: Fluid pixel revision bump past fieldLiveUntil re-samples reflection at 72ms throttle with 0 gBCR
  backdropCanvas.__agBrFluidRev = 1;
  stepRaf(20);
  assert.equal(metrics.orbGbcr, 0, 'fluid rev update must NOT call orbCanvas.getBoundingClientRect()');
  assert.equal(metrics.bgGbcr, 0, 'fluid rev update must NOT call backdrop.getBoundingClientRect()');
  assert.equal(metrics.drawImage, 1, 'fluid rev update past 72ms must re-sample backdrop');
  assert.equal(orbCanvas._glCounters.texSubImage2D, 1, 'fluid rev update must re-upload studio reflection texture');
  assert.equal(orbCanvas._glCounters.generateMipmap, 1, 'fluid rev update must regenerate mipmaps');

  // Rapid fluid rev bumps within 72ms window stay throttled (0 extra draws/gBCR)
  for (let i = 2; i <= 4; i += 1) {
    backdropCanvas.__agBrFluidRev = i;
    stepRaf(16);
  }
  assert.equal(metrics.drawImage, 1, 'rapid fluid rev updates within 72ms must stay throttled');
  assert.equal(metrics.orbGbcr, 0);
  assert.equal(metrics.bgGbcr, 0);

  // Crossing 72ms uploads latest rev=4 with 0 gBCR, then constant rev=4 stays at 0 uploads
  stepRaf(30);
  assert.equal(metrics.drawImage, 2, 'fluid rev update after 72ms must upload latest reflection frame');
  assert.equal(orbCanvas._glCounters.texSubImage2D, 2);
  assert.equal(metrics.orbGbcr, 0);
  assert.equal(metrics.bgGbcr, 0);
  for (let i = 0; i < 20; i += 1) stepRaf(20);
  assert.equal(metrics.drawImage, 2, 'constant fluid rev must perform 0 redundant reflection uploads');
  assert.equal(metrics.orbGbcr, 0);
  assert.equal(metrics.bgGbcr, 0);

  // Quiet (subtle) mode wakes on __agBrOnRev, syncs final fluid reflection, and sleeps cleanly at 0 rAF
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'subtle');
  for (let i = 0; i < 8 && rafs.size > 0; i += 1) stepRaf(20);
  assert.equal(rafs.size, 0, 'subtle quiet orb must settle to 0 rAF');
  backdropCanvas.__agBrFluidRev = 5;
  backdropCanvas.__agBrOnRev?.();
  assert.equal(rafs.size, 1, '__agBrOnRev must wake quiet orb to sync new fluid frame');
  for (let i = 0; i < 10 && rafs.size > 0; i += 1) stepRaf(20);
  assert.equal(metrics.drawImage, 3, 'quiet orb must upload final fluid reflection frame before sleeping');
  assert.equal(metrics.orbGbcr, 0);
  assert.equal(metrics.bgGbcr, 0);
  assert.equal(rafs.size, 0, 'quiet orb must return to 0 rAF once fluid rev is synced');
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'ultra');
  host.setPaused(false);
  stepRaf(20);

  // Studio env change MUST resume backdrop sampling cleanly
  studioHost.dataset.env = 'midnight';
  const envDrawsBefore = metrics.drawImage;
  const envTexBefore = orbCanvas._glCounters.texSubImage2D;
  stepRaf(20);
  assert.ok(metrics.drawImage > envDrawsBefore, 'studio env change must re-sample backdrop');
  assert.ok(orbCanvas._glCounters.texSubImage2D > envTexBefore, 'studio env change must re-upload studio reflection texture');

  // ResizeObserver updates cached orbCssW cleanly
  curClientWidth = 180;
  resizeObservers[0].trigger([{ target: orbCanvas, contentRect: { width: 180, height: 180 } }]);
  metrics.clientWidthReads = 0;
  stepRaf(20);
  assert.equal(metrics.clientWidthReads, 0, 'cached orbCssW from ResizeObserver must avoid per-frame clientWidth reads');

  // Rapid 250Hz pointermove must NOT bypass FPS cap (60fps default)
  const drawsBeforeMove = host.getDrawCount();
  for (let i = 0; i < 120; i += 1) {
    winBus.dispatch('pointermove', { clientX: 200 + i, clientY: 200, pointerId: 1, target: {} });
    stepRaf(4);
  }
  const drawsOn250HzMove = host.getDrawCount() - drawsBeforeMove;
  assert.ok(drawsOn250HzMove <= 40, `rapid 250Hz pointermove over 480ms must pace to ~60fps, got ${drawsOn250HzMove} draws`);

  // document.hidden cancels rAF immediately (0 rAF spin) and visibilitychange resumes cleanly
  doc.hidden = true;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0, 'orb-v7 must stop rAF when document.hidden becomes true');
  const hiddenDraws = host.getDrawCount();
  stepRaf(100);
  assert.equal(host.getDrawCount(), hiddenDraws);

  doc.hidden = false;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 1, 'orb-v7 must resume rAF when document becomes visible');
  stepRaf(20);
  assert.ok(host.getDrawCount() > hiddenDraws);

  // destroy() removes visibilitychange listener and releases both WebGL contexts
  const visBefore = docBus.count('visibilitychange');
  host.destroy();
  assert.equal(backdropCanvas.__agBrOnRev, undefined, 'orb-v7 destroy() must clean up backdrop __agBrOnRev hook');
  assert.equal(rafs.size, 0);
  assert.equal(docBus.count('visibilitychange'), visBefore - 1, 'orb-v7 destroy() must remove visibilitychange listener');
  assert.equal(orbCanvas._glCounters.loseContext, 1);
  assert.equal(whipCanvas._glCounters.loseContext, 1);
  doc.hidden = true; docBus.dispatch('visibilitychange');
  doc.hidden = false; docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0);
});

test('fluid-stage: hidden stops rAF cleanly, static/reduced avoids wasted rAF, and pointermove obeys FPS cap', () => {
  const src = readDlc('engines/borealis-fluid-stage.bundle.js');
  const env = createClockEnv();
  const { win, doc, rafs, docBus, stepRaf } = env;

  const makeCv = () => {
    const ctx = makeFake2dCtx();
    return {
      width: 1280, height: 800, clientWidth: 1280, clientHeight: 800,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
      getContext: () => ctx,
    };
  };

  vm.runInNewContext(src, win, { filename: 'borealis-fluid-stage.bundle.js' });
  const palette = {
    studioId: 'terracotta', baseBg: '#f6efe7', leftArch: '#efd7b2',
    leftArchRotDeg: 22, polarity: 'light', surgeM3E: ['#ee9b6b', '#c25e28', '#efd7b2'], surgeRim: '#fff',
  };

  const bgCv = makeCv();
  let revCallbacks = 0;
  bgCv.__agBrOnRev = () => { revCallbacks += 1; };
  const fluid = win.__agPrismBorealisFluidEngine.createFluidBackdrop(bgCv, makeCv(), palette, false, false, false);
  assert.equal(fluid.getDrawCount(), 1);
  assert.equal(bgCv.__agBrFluidRev, 1, 'fluid-stage initial draw must bump __agBrFluidRev');
  assert.equal(revCallbacks, 1, 'fluid-stage draw must invoke __agBrOnRev callback');
  assert.equal(rafs.size, 1, 'visible fluid stage must animate smoothly');

  // Active typing/ripple interaction bumps __agBrFluidRev on each painted frame
  const revBeforeAct = bgCv.__agBrFluidRev;
  fluid.pulseTypingBeat(0.9);
  fluid.triggerRadialPulse(400, 300, 0.8);
  stepRaf(20);
  assert.ok(bgCv.__agBrFluidRev > revBeforeAct, 'active fluid draw must increment __agBrFluidRev');

  // Rapid 250Hz setPointer calls must NOT bypass 60fps limiter
  const drawsBefore = fluid.getDrawCount();
  for (let i = 0; i < 120; i += 1) {
    fluid.setPointer(300 + i, 300);
    stepRaf(4);
  }
  const drawsOver480ms = fluid.getDrawCount() - drawsBefore;
  assert.ok(drawsOver480ms <= 36, `fluid setPointer at 250Hz must obey 60fps cap over 480ms, got ${drawsOver480ms}`);

  // document.hidden stops rAF and visibilitychange resumes (0 __agBrFluidRev bumps while hidden)
  doc.hidden = true;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 0, 'fluid-stage must stop rAF when document.hidden is true');
  const drawsHidden = fluid.getDrawCount();
  const revHidden = bgCv.__agBrFluidRev;
  stepRaf(100);
  assert.equal(fluid.getDrawCount(), drawsHidden);
  assert.equal(bgCv.__agBrFluidRev, revHidden, 'hidden/idle fluid must not bump __agBrFluidRev');

  doc.hidden = false;
  docBus.dispatch('visibilitychange');
  assert.equal(rafs.size, 1, 'fluid-stage must resume rAF on visibilitychange visible');
  stepRaf(20);
  assert.ok(fluid.getDrawCount() > drawsHidden);

  const visBefore = docBus.count('visibilitychange');
  fluid.destroy();
  assert.equal(rafs.size, 0);
  assert.equal(docBus.count('visibilitychange'), visBefore - 1, 'fluid-stage destroy() must remove visibilitychange listener');

  // Reduced motion paints 1 static frame and schedules 0 idle rAF
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'reduced');
  const staticFluid = win.__agPrismBorealisFluidEngine.createFluidBackdrop(makeCv(), makeCv(), palette, false, false, false);
  assert.equal(staticFluid.getDrawCount(), 1);
  assert.equal(rafs.size, 0, 'reduced-motion static fluid backdrop must not schedule wasted rAF');
  staticFluid.destroy();
});

test('home-stage: lazy warmV off Home, 12s normal / 5s eco VRAM reclaim, and rAF-coalesced pointermove', () => {
  const stageSrc = readDlc('borealis-home-stage.js');
  const popSrc = readDlc('borealis-home-popovers.js');
  const theaterSrc = readDlc('borealis-home-theater.js');
  const livingSrc = readDlc('borealis-home-living.js');
  const liteSrc = readDlc('borealis-home-orb-lite.js');

  const env = createClockEnv();
  const { win, doc, rafs, stepRaf, flushTimers } = env;

  const velvetCalls = [];
  let pointerCalls = 0;
  let lastPtr = null;

  class MiniNode {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.className = '';
      this.textContent = '';
      this.children = [];
      this.parentElement = null;
      this.style = makeStyleProxy();
      this.attrs = new Map();
      this.dataset = Object.create(null);
      this.hidden = false;
      this.width = 0;
      this.height = 0;
      this._bus = createEventBus();
      this.classList = {
        toggle: () => {},
        contains: (c) => this.className.split(/\s+/).includes(c),
        add: (c) => { this.className = `${this.className} ${c}`.trim(); },
        remove: () => {},
      };
    }
    get isConnected() {
      let cur = this;
      while (cur) { if (cur === doc.body || cur === doc.documentElement) return true; cur = cur.parentElement; }
      return false;
    }
    get firstChild() { return this.children[0] || null; }
    get nextSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx >= 0 ? (this.parentElement.children[idx + 1] || null) : null;
    }
    appendChild(ch) {
      if (ch.parentElement) ch.parentElement.removeChild(ch);
      ch.parentElement = this;
      this.children.push(ch);
      return ch;
    }
    insertBefore(ch, ref) {
      if (ch.parentElement) ch.parentElement.removeChild(ch);
      ch.parentElement = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, ch); else this.children.push(ch);
      return ch;
    }
    removeChild(ch) {
      const i = this.children.indexOf(ch);
      if (i >= 0) { this.children.splice(i, 1); ch.parentElement = null; }
      return ch;
    }
    replaceChildren(...kids) {
      for (const c of this.children) c.parentElement = null;
      this.children = [];
      for (const k of kids) this.appendChild(k);
    }
    remove() { this.parentElement?.removeChild(this); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.get(k) ?? null; }
    removeAttribute(k) { this.attrs.delete(k); }
    contains(n) { let c = n; while (c) { if (c === this) return true; c = c.parentElement; } return false; }
    matches(sel) {
      return sel.split(',').some((s) => {
        const t = s.trim();
        if (t.startsWith('.')) return this.className.split(/\s+/).includes(t.slice(1));
        return false;
      });
    }
    closest(sel) { let c = this; while (c) { if (c.matches?.(sel)) return c; c = c.parentElement; } return null; }
    querySelector(sel) {
      for (const ch of this.children) {
        if (ch.matches(sel)) return ch;
        const f = ch.querySelector(sel);
        if (f) return f;
      }
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => { for (const ch of n.children) { if (ch.matches(sel)) out.push(ch); walk(ch); } };
      walk(this);
      return out;
    }
    getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 }; }
    addEventListener(t, fn) { this._bus.addEventListener(t, fn); }
    removeEventListener(t, fn) { this._bus.removeEventListener(t, fn); }
    dispatchEvent(ev) { this._bus.dispatch(ev.type, ev); }
    getContext() { return makeFake2dCtx(); }
  }

  const body = new MiniNode('body');
  doc.body = body;
  doc.documentElement.appendChild = (ch) => { ch.parentElement = doc.documentElement; return ch; };
  body.parentElement = doc.documentElement;
  doc.createElement = (t) => new MiniNode(t);
  doc.createElementNS = (_ns, t) => new MiniNode(t);
  doc.querySelector = (s) => body.querySelector(s);
  doc.querySelectorAll = (s) => body.querySelectorAll(s);

  win.__agPrismBorealisAssetBridge = {
    loadAssetObjectUrl: (p) => { velvetCalls.push(p); return Promise.resolve(`blob://${p}`); },
  };
  win.__agPrismBorealisFluidEngine = {
    createFluidBackdrop: () => ({
      setPodiumAnchorProvider() {}, setPalette() {}, setReducedMotion() {}, setSuspended() {},
      paintNow() {}, isSuspended: () => false, getDrawCount: () => 1,
      setPointer(x, y) { pointerCalls += 1; lastPtr = [x, y]; },
      destroy() {},
    }),
  };
  win.__agPrismBorealisOrbEngine = {
    SKIN_IDS: ['classic', 'aurora', 'mint_sky', 'amber_gold'],
    SKINS: { classic: { name: '经典' } },
    createBorealisOrbHost: (opts) => {
      const api = {
        setSkin() {}, getSkin: () => 'classic', setBgHex() {}, setRimTint() {}, setWhipTintRgb() {},
        setAiMode() {}, setExternalLookTarget() {}, setExpression() {}, triggerWhip() {}, triggerPropBump() {},
        glanceAt() {}, resetOrientation() {}, playAction() {}, setSuspended() {}, setReducedMotion() {},
        isSuspended: () => false, isReady: () => true, getDrawCount: () => 1, paintNow() {},
        getSnapshot: () => ({ glError: 0, aiMode: 'idle' }), destroy() {},
      };
      opts.onReady?.(api);
      return api;
    },
  };
  win.__agPrismBorealisProps3DEngine = {
    createProps3DStage: () => ({
      setReducedMotion() {}, setSafeLeftInset() {}, setSuspended() {}, paintNow() {},
      syncLayout() {}, isSuspended: () => false, getDrawCount: () => 1, getGlError: () => 0,
      getSnapshots: () => [], destroy() {},
    }),
  };

  for (const [name, code] of [
    ['borealis-home-popovers.js', popSrc],
    ['borealis-home-theater.js', theaterSrc],
    ['borealis-home-living.js', livingSrc],
    ['borealis-home-orb-lite.js', liteSrc],
    ['borealis-home-stage.js', stageSrc],
  ]) {
    vm.runInNewContext(code, win, { filename: name });
  }

  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  doc.documentElement.setAttribute('data-ag-borealis-preset', 'deep_night');
  doc.documentElement.setAttribute('data-ag-br-battery', 'off');

  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'velvet3d' });

  // 1. Off Home: zero blind 450ms velvet 2K preload
  flushTimers(5000);
  assert.equal(velvetCalls.length, 0, 'home-stage must NOT preload 2K velvet textures when user is not on Home');
  stage.setOrbMode('static', { persist: false });
  stage.setOrbMode('velvet3d', { persist: false });
  flushTimers(2000);
  assert.equal(velvetCalls.length, 0, 'switching orbMode off Home must NOT trigger blind 2K preload');

  // 2. Entering Home warms velvet textures lazily
  const home = new MiniNode('div');
  home.className = 'agy-home';
  body.appendChild(home);
  stage.syncVisibility();
  flushTimers(500);
  stepRaf(20);
  assert.ok(velvetCalls.length >= 2, 'entering Home in velvet3d mode must warm velvet 2K textures');

  // 3. Coalesced pointermove: 8 rapid moves in one frame -> 1 fluid setPointer call with latest coords
  pointerCalls = 0;
  for (let i = 0; i < 8; i += 1) {
    home.dispatchEvent({ type: 'pointermove', clientX: 100 + i * 10, clientY: 200 + i * 5 });
  }
  assert.equal(pointerCalls, 0, 'pointermove must coalesce to rAF rather than running synchronously');
  stepRaf(16.67);
  assert.equal(pointerCalls, 1, '8 rapid pointermoves must flush once on rAF');
  assert.deepEqual(lastPtr, [170, 235]);

  // 4. Tighter post-Home VRAM retention: normal=12s (>8.5s existing contract), eco=5s
  home.remove();
  stage.syncVisibility();
  flushTimers(8500);
  assert.equal(stage.getDebugState().vramFreed, false, 'normal mode must still retain VRAM at 8.5s');
  flushTimers(4000);
  assert.equal(stage.getDebugState().vramFreed, true, 'normal mode must reclaim VRAM by 12.5s instead of 60s');

  // Re-enter Home in eco mode (battery="on") and verify 5s eco reclaim
  doc.documentElement.setAttribute('data-ag-br-battery', 'on');
  body.appendChild(home);
  stage.syncVisibility();
  flushTimers(500);
  stepRaf(20);
  stepRaf(20);
  assert.equal(stage.getDebugState().vramFreed, false);
  home.remove();
  stage.syncVisibility();
  flushTimers(5200);
  assert.equal(stage.getDebugState().vramFreed, true, 'eco mode must reclaim VRAM at 5s');

  stage.destroy();
  assert.equal(rafs.size, 0);
});

test('home-popovers: WingPiano settles and stops rAF while cursor rests stationary, paces to ~60fps, and skips redundant style writes', () => {
  const popSrc = readDlc('borealis-home-popovers.js');
  const stageSrc = readDlc('borealis-home-stage.js');

  for (const rel of ['borealis-home-stats.js', 'borealis-home-popovers.js', 'borealis-home-mount.js', 'borealis-home-stage.js']) {
    const fp = path.join(ROOT, 'prism-dlc', rel);
    if (!fs.existsSync(fp)) continue;
    const buf = fs.readFileSync(fp), txt = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${rel} > 40960 B (${buf.length})`);
    assert.equal(/\r\n/.test(txt), false, `${rel} LF`);
    assert.equal(/\.innerHTML\b|innerHTML\s*=/.test(txt), false, `${rel} innerHTML`);
  }

  const env = createClockEnv();
  const { win, doc, rafs, stepRaf } = env;
  const styleWrites = { fontVariationSettings: 0, color: 0, transform: 0 };
  const chars = [];

  const titleEl = {
    children: [],
    appendChild(n) { this.children.push(n); return n; },
  };
  doc.createElement = (tag) => {
    const idx = chars.length;
    const node = {
      tagName: tag.toUpperCase(),
      className: '',
      textContent: '',
      style: makeStyleProxy(styleWrites),
      setAttribute() {},
      getBoundingClientRect() {
        return { left: 100 + idx * 36, top: 100, width: 32, height: 64, right: 132 + idx * 36, bottom: 164 };
      },
    };
    chars.push(node);
    return node;
  };

  vm.runInNewContext(popSrc, win, { filename: 'borealis-home-popovers.js' });
  const hh = win.__agPrismBorealisModules.homeHelpers;
  const spec = hh.PRESET_SPECS.terracotta;
  const piano = hh.createWingPianoController(doc, titleEl, {
    getSpec: () => spec,
    isSuspended: () => false,
    isReduced: () => false,
  });

  // 1. Stationary pointer far from title MUST settle and stop rAF
  piano.setPointer(900, 700);
  assert.equal(rafs.size, 1);
  for (let i = 0; i < 40 && rafs.size > 0; i += 1) stepRaf(16.67);
  assert.equal(rafs.size, 0, 'WingPiano must stop rAF once settled even while px !== null (cursor resting on Home)');

  // 2. Stationary pointer DIRECTLY over a character settles to lifted pose and STILL stops rAF
  piano.setPointer(116, 132);
  assert.equal(rafs.size, 1);
  for (let i = 0; i < 80 && rafs.size > 0; i += 1) stepRaf(16.67);
  assert.equal(rafs.size, 0, 'WingPiano must stop rAF once hovered character converges to target');
  assert.ok(chars[0].style.fontVariationSettings.includes('"wght" 67'), 'hovered character must hold lifted variable-font weight');

  // 3. Moving pointer off Home restarts rAF, returns to rest, and stops rAF cleanly
  piano.setPointer(null, null);
  assert.equal(rafs.size, 1, 'leaving Home after hover settle must restart rAF to animate back to rest');
  for (let i = 0; i < 120 && rafs.size > 0; i += 1) stepRaf(16.67);
  assert.equal(rafs.size, 0, 'WingPiano must stop rAF after returning to rest');
  assert.ok(chars[0].style.fontVariationSettings.includes('"wght" 620.0'), 'character must return to resting weight 620.0');

  // 4. 240Hz pump during sweep obeys ~60fps pacing & skips redundant quantized style writes
  styleWrites.fontVariationSettings = 0;
  styleWrites.color = 0;
  piano.triggerSweep(0.85, 0.95);
  for (let i = 0; i < 480 && rafs.size > 0; i += 1) stepRaf(4.166);
  assert.equal(rafs.size, 0, 'sweep must finish and stop rAF');
  // 10 wing chars * 360 frames uncapped would be 3600 writes; with 60fps pacing + quantization it stays far below 650
  assert.ok(
    styleWrites.fontVariationSettings > 20 && styleWrites.fontVariationSettings < 650,
    `expected 60fps-paced + quantized fontVariationSettings writes (20..650), got ${styleWrites.fontVariationSettings}`,
  );
  assert.equal(styleWrites.color, styleWrites.fontVariationSettings, 'color and fontVariationSettings should update in lockstep');

  piano.destroy();
  assert.equal(rafs.size, 0);
});

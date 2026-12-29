import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const readDlc = (rel) => fs.readFileSync(path.join(ROOT, 'prism-dlc', rel), 'utf8');

function createEventBus() {
  const map = new Map();
  return {
    addEventListener(type, fn) {
      if (!map.has(type)) map.set(type, new Set());
      map.get(type).add(fn);
    },
    removeEventListener(type, fn) { map.get(type)?.delete(fn); },
    dispatch(type, ev = {}) {
      let stopped = false;
      const e = {
        type,
        preventDefault() {},
        stopPropagation() { stopped = true; e._stopped = true; },
        stopImmediatePropagation() { stopped = true; e._stopped = true; },
        ...ev,
      };
      for (const fn of [...(map.get(type) || [])]) {
        fn(e);
        if (stopped) break;
      }
      return e;
    },
  };
}

function makeStyleProxy(counters) {
  const store = Object.create(null);
  return new Proxy(store, {
    set(t, p, v) {
      t[p] = v;
      if (counters && p in counters) counters[p] += 1;
      return true;
    },
    get(t, p) {
      if (p === 'setProperty') return (k, v) => { t[k] = String(v); };
      if (p === 'getPropertyValue') return (k) => t[k] ?? '';
      if (p === 'removeProperty') return (k) => { delete t[k]; };
      return t[p] ?? '';
    },
  });
}

function makeFake2dCtx() {
  return new Proxy({}, { get: () => () => {} });
}

function matchAtom(el, sel) {
  if (!el || !sel) return false;
  let rest = sel.trim();
  for (const m of rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)) {
    const val = el.getAttribute(m[1]);
    if (!m[2]) { if (val === null) return false; }
    else if (m[2] === '=') { if (val !== m[3]) return false; }
    else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) return false; }
    else if (m[2] === '*=') { if (!val || !val.includes(m[3])) return false; }
    else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) return false; }
    rest = rest.replace(m[0], '');
  }
  for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
    if (!el.classList.contains(m[1])) return false;
  }
  rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
  const idm = rest.match(/#([A-Za-z0-9_-]+)/);
  if (idm) { if (el.id !== idm[1]) return false; rest = rest.replace(idm[0], ''); }
  const tag = rest.trim().toUpperCase();
  return !tag || tag === '*' || el.tagName === tag;
}

function matchSelector(el, list) {
  if (!el || !list) return false;
  for (const part of String(list).split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const ch = trimmed.split('>').map((s) => s.trim());
    if (ch.length === 2) {
      const wantFirst = ch[1].includes(':first-child');
      if (matchAtom(el, ch[1].replace(/:first-child$/, '')) && el.parentElement && matchAtom(el.parentElement, ch[0])) {
        if (!wantFirst || el.parentElement.children[0] === el) return true;
      }
      continue;
    }
    const segs = trimmed.split(/\s+/).filter(Boolean);
    if (segs.length > 1) {
      if (!matchAtom(el, segs[segs.length - 1])) continue;
      let cur = el.parentElement;
      let idx = segs.length - 2;
      while (cur && idx >= 0) { if (matchAtom(cur, segs[idx])) idx -= 1; cur = cur.parentElement; }
      if (idx < 0) return true;
      continue;
    }
    if (matchAtom(el, trimmed)) return true;
  }
  return false;
}

function createRuntimeEnv(opts = {}) {
  let nowMs = 1000;
  let rafSeq = 1;
  let tmrSeq = 1;
  let ivSeq = 1;
  const rafs = new Map();
  const timers = new Map();
  const intervals = new Map();
  const timerStats = { set: 0, clear: 0 };
  const queryLog = [];
  const resizeObservers = [];
  const winBus = createEventBus();
  const docBus = createEventBus();

  class FakeResizeObserver {
    constructor(cb) { this.cb = cb; this.targets = new Set(); resizeObservers.push(this); }
    observe(el) { this.targets.add(el); }
    unobserve(el) { this.targets.delete(el); }
    disconnect() { this.targets.clear(); }
    trigger(entries) { this.cb(entries); }
  }

  class MiniNode {
    constructor(tag, styleCounters) {
      this.nodeType = 1;
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.textContent = '';
      this.children = [];
      this.parentElement = null;
      this.parentNode = null;
      this.style = makeStyleProxy(styleCounters);
      this.attrs = new Map();
      this.dataset = Object.create(null);
      this.hidden = false;
      this.disabled = false;
      this.width = 0;
      this.height = 0;
      this.clientWidth = 148;
      this.clientHeight = 148;
      this._bus = createEventBus();
      this._rect = null;
      this.gbcrCalls = 0;
      this.closestCalls = 0;
      this.classList = {
        contains: (c) => this.className.split(/\s+/).includes(c),
        add: (c) => { if (!this.classList.contains(c)) this.className = `${this.className} ${c}`.trim(); },
        remove: (c) => { this.className = this.className.split(/\s+/).filter((x) => x && x !== c).join(' '); },
        toggle: (c, f) => {
          const on = f === undefined ? !this.classList.contains(c) : Boolean(f);
          if (on) this.classList.add(c); else this.classList.remove(c);
          return on;
        },
      };
    }
    get isConnected() {
      let c = this;
      while (c) { if (c === doc.body || c === doc.documentElement) return true; c = c.parentElement; }
      return false;
    }
    get firstChild() { return this.children[0] || null; }
    get nextSibling() {
      if (!this.parentElement) return null;
      const i = this.parentElement.children.indexOf(this);
      return i >= 0 ? (this.parentElement.children[i + 1] || null) : null;
    }
    get previousElementSibling() {
      if (!this.parentElement) return null;
      const i = this.parentElement.children.indexOf(this);
      return i > 0 ? this.parentElement.children[i - 1] : null;
    }
    appendChild(ch) {
      if (!ch) return ch;
      if (ch.parentElement) ch.parentElement.removeChild(ch);
      ch.parentElement = this;
      ch.parentNode = this;
      this.children.push(ch);
      opts.onDomMutate?.('appendChild', this, ch);
      return ch;
    }
    insertBefore(ch, ref) {
      if (!ch) return ch;
      if (ch.parentElement) ch.parentElement.removeChild(ch);
      ch.parentElement = this;
      ch.parentNode = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, ch); else this.children.push(ch);
      opts.onDomMutate?.('insertBefore', this, ch);
      return ch;
    }
    removeChild(ch) {
      const i = this.children.indexOf(ch);
      if (i >= 0) { this.children.splice(i, 1); ch.parentElement = null; ch.parentNode = null; }
      return ch;
    }
    replaceChildren(...kids) {
      for (const c of this.children) { c.parentElement = null; c.parentNode = null; }
      this.children = [];
      for (const k of kids) this.appendChild(k);
      opts.onDomMutate?.('replaceChildren', this, kids);
    }
    remove() {
      if (this.parentElement) {
        opts.onDomMutate?.('remove', this.parentElement, this);
        this.parentElement.removeChild(this);
      }
    }
    setAttribute(k, v) {
      const s = String(v);
      if (k === 'id') this.id = s;
      if (k === 'class') this.className = s;
      this.attrs.set(k, s);
    }
    getAttribute(k) {
      if (k === 'id' && this.id) return this.id;
      if (k === 'class') return this.className || null;
      return this.attrs.has(k) ? this.attrs.get(k) : null;
    }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
      if (k === 'class') this.className = '';
      this.attrs.delete(k);
    }
    contains(n) { let c = n; while (c) { if (c === this) return true; c = c.parentElement; } return false; }
    matches(sel) { return matchSelector(this, sel); }
    closest(sel) {
      this.closestCalls += 1;
      let c = this;
      while (c) { if (c.matches?.(sel)) return c; c = c.parentElement; }
      return null;
    }
    querySelector(sel) {
      queryLog.push({ method: 'qs', sel, host: this });
      for (const ch of this.children) {
        if (ch.matches(sel)) return ch;
        const f = ch.querySelector(sel);
        if (f) return f;
      }
      return null;
    }
    querySelectorAll(sel) {
      queryLog.push({ method: 'qsa', sel, host: this });
      const out = [];
      const walk = (n) => { for (const ch of n.children) { if (ch.matches(sel)) out.push(ch); walk(ch); } };
      walk(this);
      return out;
    }
    getBoundingClientRect() {
      this.gbcrCalls += 1;
      opts.onGbcr?.(this);
      if (typeof this._rect === 'function') return this._rect(this);
      if (this._rect) return { ...this._rect };
      return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 };
    }
    addEventListener(t, fn, o) { this._bus.addEventListener(t, fn, o); }
    removeEventListener(t, fn, o) { this._bus.removeEventListener(t, fn, o); }
    dispatchEvent(ev) { return this._bus.dispatch(ev.type, ev); }
    getContext() { return makeFake2dCtx(); }
  }

  const doc = {
    hidden: false,
    documentElement: null,
    body: null,
    fonts: { ready: Promise.resolve() },
    hasFocus: () => true,
    createElement: (t) => new MiniNode(t, opts.styleCountersFor?.(t)),
    createElementNS: (_ns, t) => new MiniNode(t),
    querySelector: (s) => doc.body.querySelector(s),
    querySelectorAll: (s) => doc.body.querySelectorAll(s),
    addEventListener: docBus.addEventListener,
    removeEventListener: docBus.removeEventListener,
    dispatchEvent: (ev) => docBus.dispatch(ev.type, ev),
    _bus: docBus,
  };
  doc.documentElement = new MiniNode('html');
  doc.body = new MiniNode('body');
  doc.documentElement.appendChild(doc.body);

  const win = {
    console,
    Math, Number, String, Boolean, Array, Object, Map, Set, WeakMap, Promise, Error, TypeError, RegExp, Intl,
    Date: Object.assign(function FakeDate(...a) { return new Date(...a); }, { now: () => nowMs, parse: Date.parse }),
    performance: { now: () => nowMs },
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    navigator: { language: 'zh-CN' },
    document: doc,
    ResizeObserver: FakeResizeObserver,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ fontSize: '96px', fontFamily: 'sans-serif', display: 'block', visibility: 'visible', opacity: '1' }),
    addEventListener: winBus.addEventListener,
    removeEventListener: winBus.removeEventListener,
    dispatchEvent: (ev) => winBus.dispatch(ev.type, ev),
    requestAnimationFrame(cb) { const id = rafSeq++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(fn, ms = 0) {
      timerStats.set += 1;
      const id = tmrSeq++;
      timers.set(id, { fn, at: nowMs + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { if (id) timerStats.clear += 1; timers.delete(id); },
    setInterval(fn, ms = 1000) { const id = ivSeq++; intervals.set(id, { fn, ms }); return id; },
    clearInterval(id) { intervals.delete(id); },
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
  const advanceNow = (dtMs) => { nowMs += dtMs; };
  return { win, doc, MiniNode, rafs, timers, timerStats, queryLog, resizeObservers, winBus, stepRaf, flushTimers, advanceNow };
}

function loadHomeModules(win) {
  for (const rel of [
    'borealis-home-popovers.js',
    'borealis-home-theater.js',
    'borealis-home-living.js',
    'borealis-home-orb-lite.js',
    'borealis-home-stage.js',
  ]) {
    vm.runInNewContext(readDlc(rel), win, { filename: rel });
  }
}

test('P1-A Stage: gOC/gPd return cached geometry with 0 idle gBCR/qs calls and invalidate on resize/RO/scroll/rail/visibility', () => {
  const { win, doc, MiniNode, queryLog, resizeObservers, winBus, stepRaf, flushTimers } = createRuntimeEnv();

  let podiumProvider = null;
  let orbCircleProvider = null;
  win.__agPrismBorealisFluidEngine = {
    createFluidBackdrop: () => ({
      setPodiumAnchorProvider(fn) { podiumProvider = fn; },
      setPalette() {}, setReducedMotion() {}, setSuspended() {}, paintNow() {},
      isSuspended: () => false, getDrawCount: () => 1, setPointer() {}, setExclusionZone() {},
      triggerRailPushWave() {}, setIntroState() {}, setComposerActive() {}, pulseTypingBeat() {}, destroy() {},
    }),
  };
  win.__agPrismBorealisProps3DEngine = {
    createProps3DStage: (opts) => {
      orbCircleProvider = opts.getOrbCircle;
      return {
        setReducedMotion() {}, setSafeLeftInset() {}, setSuspended() {}, paintNow() {}, syncLayout() {},
        triggerRailTideWave() {}, isSuspended: () => false, getDrawCount: () => 1, getGlError: () => 0,
        getSnapshots: () => [], destroy() {},
      };
    },
  };

  loadHomeModules(win);
  doc.documentElement.setAttribute('data-ag-borealis-polarity', 'dark');
  doc.documentElement.setAttribute('data-ag-borealis-preset', 'deep_night');

  const home = new MiniNode('div');
  home.className = 'agy-home';
  const ib = new MiniNode('div');
  ib.setAttribute('data-testid', 'agent-input-box');
  let ibRect = { left: 300, top: 560, width: 680, height: 100, right: 980, bottom: 660 };
  ib._rect = () => ibRect;
  home.appendChild(ib);
  doc.body.appendChild(home);

  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'static' });
  stage.syncVisibility();
  flushTimers(400);
  stepRaf(20);
  stepRaf(20);

  assert.equal(typeof podiumProvider, 'function');
  assert.equal(typeof orbCircleProvider, 'function');

  const stageEl = home.querySelector('[data-testid="borealis-home-stage"]');
  const orbEl = home.querySelector('[data-testid="borealis-home-orb"]');
  let stageRect = { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 };
  let orbRect = { left: 700, top: 200, width: 140, height: 140, right: 840, bottom: 340 };
  stageEl._rect = () => stageRect;
  orbEl._rect = () => orbRect;

  winBus.dispatch('resize');
  stepRaf(20);

  const o0 = orbCircleProvider();
  const p0 = podiumProvider();
  assert.deepEqual({ ...o0 }, { cx: 770, cy: 270, r: 70 });
  assert.equal(p0.cx, 770);
  assert.equal(p0.cy, 270);
  assert.equal(p0.composerX, 640);
  assert.equal(p0.composerY, 610);

  // 240 idle frame calls: 0 gBCR and 0 agent-input-box querySelector calls
  stageEl.gbcrCalls = 0;
  orbEl.gbcrCalls = 0;
  ib.gbcrCalls = 0;
  queryLog.length = 0;
  for (let i = 0; i < 240; i += 1) {
    assert.strictEqual(orbCircleProvider(), o0);
    assert.strictEqual(podiumProvider(), p0);
  }
  assert.equal(stageEl.gbcrCalls, 0);
  assert.equal(orbEl.gbcrCalls, 0);
  assert.equal(ib.gbcrCalls, 0);
  assert.equal(queryLog.filter((q) => q.sel.includes('agent-input-box')).length, 0);

  // ResizeObserver invalidates cache
  orbRect = { left: 500, top: 180, width: 140, height: 140, right: 640, bottom: 320 };
  ibRect = { left: 200, top: 520, width: 600, height: 100, right: 800, bottom: 620 };
  resizeObservers[0].trigger([{ target: home, contentRect: { width: 1024, height: 800 } }]);
  assert.equal(orbCircleProvider().cx, 570);
  assert.equal(podiumProvider().composerX, 500);
  stepRaf(20);

  // Window resize invalidates cache
  orbRect = { left: 620, top: 190, width: 140, height: 140, right: 760, bottom: 330 };
  winBus.dispatch('resize');
  assert.equal(orbCircleProvider().cx, 690);
  stepRaf(20);

  // Scroll on Home invalidates cache
  orbRect = { left: 620, top: 150, width: 140, height: 140, right: 760, bottom: 290 };
  home.dispatchEvent({ type: 'scroll' });
  assert.equal(orbCircleProvider().cy, 220);
  assert.equal(podiumProvider().cy, 220);

  // Rail toggle invalidates cache
  orbRect = { left: 800, top: 150, width: 140, height: 140, right: 940, bottom: 290 };
  stage.triggerRailPushWave(true);
  assert.equal(orbCircleProvider().cx, 870);

  // Visibility hide -> show invalidates cache
  home.hidden = true;
  stage.syncVisibility();
  orbRect = { left: 740, top: 210, width: 140, height: 140, right: 880, bottom: 350 };
  home.hidden = false;
  stage.syncVisibility();
  stepRaf(20);
  assert.equal(orbCircleProvider().cx, 810);
  assert.equal(podiumProvider().cy, 280);

  // Transient 0-width orb slot must NOT latch synthetic (0.62, 0.34) guess in gOC/gPd
  orbRect = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
  winBus.dispatch('resize');
  stepRaf(20);
  const synO = orbCircleProvider();
  const synP = podiumProvider();
  assert.equal(synO.r, 68, '0-width orb slot falls back to synthetic radius 68');
  assert.equal(synP.cx, 1280 * 0.62);
  // Once orb slot receives real geometry (even without a new resize), unlatched fallback picks it up immediately
  orbRect = { left: 660, top: 220, width: 140, height: 140, right: 800, bottom: 360 };
  assert.deepEqual({ ...orbCircleProvider() }, { cx: 730, cy: 290, r: 70 });
  assert.equal(podiumProvider().cx, 730);
  // Now real geometry IS latched (0 subsequent gBCR calls)
  orbEl.gbcrCalls = 0;
  stageEl.gbcrCalls = 0;
  assert.equal(orbCircleProvider().cx, 730);
  assert.equal(podiumProvider().cx, 730);
  assert.equal(orbEl.gbcrCalls, 0);
  assert.equal(stageEl.gbcrCalls, 0);

  stage.destroy();
});

test('P1-A Lazy Engine Globals: off-Home never triggers lazy getters, static Pure Fluid Home skips OrbEngine boot', () => {
  const { win, doc, MiniNode, stepRaf, flushTimers } = createRuntimeEnv();

  let orbBoots = 0;
  let propsBoots = 0;
  Object.defineProperty(win, '__agPrismBorealisOrbEngine', {
    configurable: true,
    enumerable: true,
    get() {
      orbBoots += 1;
      const api = {
        SKIN_IDS: ['classic', 'aurora', 'mint_sky', 'amber_gold'],
        SKINS: { classic: { name: '极光经典', en: 'Borealis Classic' } },
        createBorealisOrbHost: (opts) => {
          const h = {
            setSkin() {}, getSkin: () => 'classic', setBgHex() {}, setRimTint() {}, setWhipTintRgb() {},
            setAiMode() {}, setExternalLookTarget() {}, setExpression() {}, triggerWhip() {}, triggerPropBump() {},
            glanceAt() {}, resetOrientation() {}, playAction() {}, setSuspended() {}, setReducedMotion() {},
            isSuspended: () => false, isReady: () => true, getDrawCount: () => 1, paintNow() {},
            getSnapshot: () => ({ glError: 0, aiMode: 'idle' }), destroy() {},
          };
          opts.onReady?.(h);
          return h;
        },
      };
      Object.defineProperty(win, '__agPrismBorealisOrbEngine', { value: api, writable: true, configurable: true, enumerable: true });
      return api;
    },
  });
  Object.defineProperty(win, '__agPrismBorealisProps3DEngine', {
    configurable: true,
    enumerable: true,
    get() {
      propsBoots += 1;
      const api = {
        createProps3DStage: () => ({
          setReducedMotion() {}, setSafeLeftInset() {}, setSuspended() {}, paintNow() {}, syncLayout() {},
          isSuspended: () => false, getDrawCount: () => 1, getGlError: () => 0, getSnapshots: () => [], destroy() {},
        }),
      };
      Object.defineProperty(win, '__agPrismBorealisProps3DEngine', { value: api, writable: true, configurable: true, enumerable: true });
      return api;
    },
  });

  loadHomeModules(win);
  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'static' });

  stage.syncVisibility();
  flushTimers(3000);
  assert.equal(orbBoots, 0, 'off-Home must never trigger OrbEngine lazy getter');
  assert.equal(propsBoots, 0, 'off-Home must never trigger Props3DEngine lazy getter');

  const home = new MiniNode('div');
  home.className = 'agy-home';
  doc.body.appendChild(home);
  stage.syncVisibility();
  flushTimers(500);
  stepRaf(20);
  assert.equal(orbBoots, 0, 'static Pure Fluid Home must not trigger OrbEngine lazy getter via dock swatch builder');
  assert.equal(propsBoots, 1, 'Home mount boots Props3DEngine lazily');
  assert.equal(home.querySelector('[data-skin="classic"]')?.getAttribute('title'), '极光经典');

  stage.setOrbMode('velvet3d', { persist: false });
  assert.equal(orbBoots, 1, 'switching to velvet3d on Home boots OrbEngine lazily');
  stage.destroy();
});

test('P1-B Live Hero Title & WingPiano: single-pass measureLockedWidth, <0.002 deadzone, 60fps pacing, and fk/tk/ck write caching', () => {
  const domEvents = [];
  const styleWrites = { fontVariationSettings: 0, transform: 0, color: 0 };
  const { win, doc, MiniNode, rafs, stepRaf } = createRuntimeEnv({
    onDomMutate(op, parent) {
      if (parent.tagName === 'BODY' && (op === 'appendChild' || op === 'remove')) domEvents.push(`${op}:body`);
      else if (op === 'replaceChildren') domEvents.push('replaceChildren');
    },
    onGbcr(node) {
      if (node.parentElement && node.parentElement.parentElement?.tagName === 'BODY') domEvents.push(`gbcr:${node.children.length}`);
    },
    styleCountersFor: (t) => (t === 'span' ? styleWrites : null),
  });

  const origCreate = doc.createElement;
  let charIdx = 0;
  doc.createElement = (t) => {
    const n = origCreate(t);
    n._rect = (self) => {
      if (self.className.includes('ag-br-wing-char')) {
        const i = self._ci ?? (self._ci = charIdx++);
        return { left: 100 + i * 36, top: 100, width: 32, height: 64, right: 132 + i * 36, bottom: 164 };
      }
      if (self.children.length > 0 && self.parentElement?.parentElement === doc.body) {
        const w = self.children.length * 42;
        return { left: -9999, top: -9999, width: w, height: 96, right: -9999 + w, bottom: -9903 };
      }
      return { left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 };
    };
    return n;
  };

  vm.runInNewContext(readDlc('borealis-home-popovers.js'), win, { filename: 'borealis-home-popovers.js' });
  vm.runInNewContext(readDlc('borealis-home-living.js'), win, { filename: 'borealis-home-living.js' });

  const hh = win.__agPrismBorealisModules.homeHelpers;
  const hl = win.__agPrismBorealisModules.homeLiving;
  const spec = hh.PRESET_SPECS.terracotta;
  const titleEl = new MiniNode('h1');
  doc.body.appendChild(titleEl);

  domEvents.length = 0;
  const living = hl.createLivingTitleController(doc, titleEl, {
    getSpec: () => spec,
    isSuspended: () => false,
    isReduced: () => false,
  });

  // 1. Single-pass measureLockedWidth: 6 contiguous gBCR reads with 0 intervening DOM writes
  const firstGbcr = domEvents.findIndex((e) => e.startsWith('gbcr:'));
  const lastGbcr = domEvents.map((e) => e.startsWith('gbcr:')).lastIndexOf(true);
  const gbcrSlice = domEvents.slice(firstGbcr, lastGbcr + 1);
  assert.equal(gbcrSlice.length, 6, `expected 6 contiguous phrase gBCR reads, got ${JSON.stringify(domEvents)}`);
  assert.equal(gbcrSlice.every((e) => e.startsWith('gbcr:')), true);
  const maxLen = Math.max(...hl.LIVING_TITLES.map((s) => s.length));
  assert.equal(living.getLockedWidth(), Math.ceil(maxLen * 42 + 2));

  // 2. Distant pointer (>303px, g < 0.002) clamps to 0 and settles immediately
  living.snapRest();
  styleWrites.fontVariationSettings = styleWrites.transform = styleWrites.color = 0;
  living.setPointer(2200, 1500);
  stepRaf(20);
  assert.equal(living.isRafActive(), false);
  const writesAfterFar = styleWrites.fontVariationSettings;
  living.setPointer(2250, 1520);
  stepRaf(20);
  assert.equal(living.isRafActive(), false);
  assert.equal(styleWrites.fontVariationSettings, writesAfterFar);

  // 3. Direct hover lifts cleanly with all 6 axes and stops rAF once converged
  living.setPointer(116, 132);
  assert.equal(living.isRafActive(), true);
  for (let i = 0; i < 80 && living.isRafActive(); i += 1) stepRaf(16.67);
  assert.equal(living.isRafActive(), false);
  const fvs = titleEl.children[0].style.fontVariationSettings;
  assert.ok(fvs.includes('"wght" 620') && fvs.includes('"ROND"') && fvs.includes('"slnt"') && fvs.includes('"GRAD"') && fvs.includes('"opsz" 144'));

  living.setPointer(null, null);
  for (let i = 0; i < 120 && living.isRafActive(); i += 1) stepRaf(16.67);
  assert.equal(living.isRafActive(), false);

  // 4. 240Hz pump obeys ~60fps 15ms pacing & quantized fk/tk/ck style caching
  styleWrites.fontVariationSettings = styleWrites.transform = styleWrites.color = 0;
  living.triggerSweep(0.85, 0.95);
  for (let i = 0; i < 480 && living.isRafActive(); i += 1) stepRaf(4.166);
  assert.equal(living.isRafActive(), false);
  assert.ok(styleWrites.fontVariationSettings > 20 && styleWrites.fontVariationSettings < 700, `got ${styleWrites.fontVariationSettings}`);
  assert.ok(styleWrites.color > 20 && styleWrites.color < 700, `got ${styleWrites.color}`);

  living.nextTitle({ manual: true, animate: true, sweep: false });
  assert.equal(living.isFlipping(), true);
  for (let i = 0; i < 200 && living.isRafActive(); i += 1) stepRaf(4.166);
  assert.equal(living.isFlipping(), false);
  assert.equal(living.isRafActive(), false);
  assert.equal(living.getTitle(), hl.LIVING_TITLES[1]);
  living.destroy();

  // 5. WingPiano deadzone clamp (< 0.002 -> 0) in borealis-home-popovers.js
  const wpEl = new MiniNode('h1');
  const wp = hh.createWingPianoController(doc, wpEl, { getSpec: () => spec, isSuspended: () => false, isReduced: () => false });
  wp.snapRest();
  styleWrites.fontVariationSettings = 0;
  wp.setPointer(2400, 1600);
  stepRaf(20);
  assert.equal(rafs.size, 0);
  const wpWrites = styleWrites.fontVariationSettings;
  wp.setPointer(2450, 1610);
  stepRaf(20);
  assert.equal(rafs.size, 0);
  assert.equal(styleWrites.fontVariationSettings, wpWrites);
  wp.destroy();
});

test('P1-C Keystroke, Gaze & syncVisibility: typing skips full runLay/epi.invalidateLayout/syncContext, cursorTmr is single-armed, syncVisibility short-circuits', () => {
  const { win, doc, MiniNode, timerStats, queryLog, stepRaf, flushTimers, advanceNow } = createRuntimeEnv();

  let editorReads = 0;
  win.__agPrismComposerDraftsDom = {
    readEditorPlainText(ed) { editorReads += 1; return ed.textContent || ''; },
  };
  loadHomeModules(win);
  const ht = win.__agPrismBorealisModules.homeTheater;
  let tagHomeCalls = 0;
  const origTagHome = ht.tagHomeAuxDom;
  ht.tagHomeAuxDom = (...a) => { tagHomeCalls += 1; return origTagHome(...a); };

  const home = new MiniNode('div');
  home.className = 'agy-home';
  const ib = new MiniNode('div');
  ib.setAttribute('data-testid', 'agent-input-box');
  ib._rect = { left: 300, top: 560, width: 680, height: 100, right: 980, bottom: 660 };
  const ed = new MiniNode('div');
  ed.setAttribute('contenteditable', 'true');
  ed._rect = { left: 320, top: 580, width: 640, height: 60, right: 960, bottom: 640 };
  ib.appendChild(ed);
  home.appendChild(ib);
  doc.body.appendChild(home);

  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'static' });
  stage.syncVisibility();
  flushTimers(400);
  // Advance past 800ms intro so cRdy=true and inspiration bloom is active
  stepRaf(500);
  stepRaf(400);
  stepRaf(20);

  const inspireRow = home.querySelector('[data-testid="borealis-home-inspire-row"]');
  assert.equal(inspireRow.getAttribute('data-bloom'), 'true');
  const heroChars = home.querySelectorAll('.ag-br-wing-char');
  assert.ok(heroChars.length > 0);
  home.dispatchEvent({ type: 'pointermove', clientX: 500, clientY: 500 });
  stepRaf(20);
  stepRaf(20);

  for (const ch of heroChars) ch.gbcrCalls = 0;
  editorReads = 0;
  queryLog.length = 0;

  for (let i = 0; i < 6; i += 1) {
    ed.textContent = `hello ${i}`;
    home.dispatchEvent({ type: 'input', target: ed });
    stepRaf(20);
  }
  assert.equal(inspireRow.getAttribute('data-bloom'), 'false');
  assert.equal(editorReads, 6, `expected 1 composer read per input (6 total), got ${editorReads}`);
  assert.equal(heroChars.reduce((s, ch) => s + ch.gbcrCalls, 0), 0, 'typing must not call epi.invalidateLayout()');
  assert.equal(queryLog.filter((q) => q.sel.includes('project-selector') || q.sel.includes('prompt-card')).length, 0);

  ed.textContent = '';
  home.dispatchEvent({ type: 'input', target: ed });
  stepRaf(20);
  assert.equal(inspireRow.getAttribute('data-bloom'), 'true');

  // Redundant syncVisibility() on same mounted visible Home skips tagHomeAuxDom()
  tagHomeCalls = 0;
  for (let i = 0; i < 20; i += 1) stage.syncVisibility();
  assert.equal(tagHomeCalls, 0);

  doc.documentElement.setAttribute('data-ag-borealis-sidebar-collapsed', '1');
  stage.syncVisibility();
  flushTimers(300);
  assert.ok(tagHomeCalls >= 1);
  stage.destroy();

  // elv.onPointerMove: single armed cursorTmr with timestamp reschedule
  const hl = win.__agPrismBorealisModules.homeLiving;
  const gazes = [];
  let orbCenterCalls = 0;
  const livingCtrl = hl.createHomeLivingController(doc, {
    getPreset: () => 'terracotta',
    getOrbC: () => { orbCenterCalls += 1; return { cx: 700, cy: 260, r: 70 }; },
    isBusy: () => false, isFocused: () => false, isSuspended: () => false, isReduced: () => false,
    setGaze: (k, x, y) => gazes.push([k, x, y]), getOrb: () => null, setSub: () => {}, getTitleCtrl: () => null,
  });

  timerStats.set = timerStats.clear = 0;
  for (let i = 0; i < 18; i += 1) {
    advanceNow(65);
    livingCtrl.onPointerMove({ clientX: 400 + i * 10, clientY: 300 });
  }
  assert.equal(orbCenterCalls, 18);
  assert.equal(timerStats.set, 1);
  assert.equal(timerStats.clear, 0);
  assert.equal(livingCtrl.getState().cursorGaze, true);

  flushTimers(600);
  assert.equal(livingCtrl.getState().cursorGaze, true);
  assert.equal(timerStats.set, 2);

  flushTimers(1200);
  assert.equal(livingCtrl.getState().cursorGaze, false);
  assert.deepEqual(gazes.at(-1), ['cursor', null, null]);
  livingCtrl.destroy();
});

test('P1-G Home Orb Lite: 0 per-frame getBoundingClientRect(), DPR resize detection, and ResizeObserver sync', () => {
  const { win, doc, MiniNode, resizeObservers, stepRaf } = createRuntimeEnv();

  vm.runInNewContext(readDlc('borealis-home-orb-lite.js'), win, { filename: 'borealis-home-orb-lite.js' });
  const canvas = new MiniNode('canvas');
  canvas._rect = { left: 100, top: 100, width: 150, height: 150, right: 250, bottom: 250 };
  doc.body.appendChild(canvas);

  const orb = win.__agPrismBorealisModules.homeOrbLite.createLiteOrbHost({
    orbCanvas: canvas, mode: 'static', studioId: 'terracotta', polarity: 'light', initialSkin: 'classic',
  });
  assert.equal(canvas.gbcrCalls, 1);
  assert.equal(canvas.width, 150);
  assert.equal(canvas.height, 150);

  canvas.gbcrCalls = 0;
  const dr0 = orb.getDrawCount();
  for (let i = 0; i < 25; i += 1) stepRaf(50);
  assert.equal(orb.getDrawCount(), dr0 + 25);
  assert.equal(canvas.gbcrCalls, 0);

  win.devicePixelRatio = 2;
  stepRaf(50);
  assert.equal(canvas.width, 300);
  assert.equal(canvas.height, 300);
  assert.equal(canvas.gbcrCalls, 0);

  const drBeforeRo = orb.getDrawCount();
  resizeObservers[0].trigger([{ target: canvas, contentRect: { width: 200, height: 200 } }]);
  assert.equal(canvas.width, 400);
  assert.equal(canvas.height, 400);
  assert.equal(orb.getDrawCount(), drBeforeRo + 1);
  orb.destroy();
});

test('P3-A Popovers & Glance Row: rAF-coalesced pointermove tooltip and authoritative Redux skip of sidebar DOM scan', () => {
  const tipWrites = { left: 0, top: 0 };
  const { win, doc, MiniNode, queryLog, stepRaf, flushTimers } = createRuntimeEnv();

  const hostEl = new MiniNode('section');
  const qDock = new MiniNode('section');
  qDock.className = 'hv4-island-stack is-quotas';
  const bar = new MiniNode('div');
  bar.className = 'hv4-m3e-wavy-bar';
  bar.setAttribute('data-real-tip-title', 'Gemini 共享池');
  bar.setAttribute('data-real-tip-sub', '5h 剩余 80%');
  bar._rect = { left: 100, top: 240, width: 260, height: 18, right: 360, bottom: 258 };
  qDock.appendChild(bar);

  const tipEl = new MiniNode('div', tipWrites);
  tipEl.className = 'hv4-island-tooltip';
  tipEl._rect = { left: 0, top: 0, width: 180, height: 42, right: 180, bottom: 42 };
  const tipT = new MiniNode('div'); tipT.className = 'hv4-island-tooltip-title';
  const tipS = new MiniNode('div'); tipS.className = 'hv4-island-tooltip-sub';
  tipEl.appendChild(tipT);
  tipEl.appendChild(tipS);
  hostEl.appendChild(qDock);
  hostEl.appendChild(tipEl);
  doc.body.appendChild(hostEl);

  win.__agPrismBorealisFluidEngine = {
    createHomeV4StatsPopovers: () => ({ open() {}, destroy() {}, syncPosition() {}, getTopCenterAnchor: () => null }),
  };

  vm.runInNewContext(readDlc('borealis-home-popovers.js'), win, { filename: 'borealis-home-popovers.js' });
  const mods = win.__agPrismBorealisModules;
  const pop = mods.createHomeStatsPopoversController(doc, { hostEl, isReducedMotion: () => true });
  pop.open('quotas');

  qDock.dispatchEvent({ type: 'pointerenter', target: bar, clientX: 150, clientY: 248 });
  assert.equal(tipEl.getAttribute('data-visible'), 'true');
  stepRaf(16);

  bar.closestCalls = 0;
  tipWrites.left = tipWrites.top = 0;
  let lastEv = null;
  for (let i = 0; i < 12; i += 1) {
    lastEv = qDock.dispatchEvent({ type: 'pointermove', target: bar, clientX: 160 + i * 10, clientY: 248 });
  }
  assert.equal(lastEv._stopped, true);
  assert.equal(bar.closestCalls, 0);
  assert.equal(tipWrites.left, 0);
  assert.equal(tipWrites.top, 0);

  stepRaf(16.67);
  assert.equal(tipWrites.left, 1);
  assert.equal(tipWrites.top, 1);
  assert.equal(tipEl.style.left, '270.0px');

  // After syncPosition() AND 440ms open settle timer, pointermove over hovered bar stays stp-blocked and re-measures rect
  bar._rect = { left: 100, top: 310, width: 260, height: 18, right: 360, bottom: 328 };
  pop.syncPosition();
  bar.gbcrCalls = 0;
  const evAfterSync = qDock.dispatchEvent({ type: 'pointermove', target: bar, clientX: 290, clientY: 318 });
  assert.equal(evAfterSync._stopped, true, 'pointermove after syncPosition() must remain stp-blocked');
  assert.equal(bar.gbcrCalls, 0, 'pointermove after syncPosition() must not sync-measure before rAF');
  stepRaf(16.67);
  assert.equal(bar.gbcrCalls, 1, 'rAF flush must re-measure dirty bar rect after syncPosition()');
  assert.equal(tipEl.style.top, '298.0px', 'tooltip top must reflect updated bar rect (310 - 12 = 298)');

  bar._rect = { left: 100, top: 340, width: 260, height: 18, right: 360, bottom: 358 };
  flushTimers(450);
  bar.gbcrCalls = 0;
  const evAfter440 = qDock.dispatchEvent({ type: 'pointermove', target: bar, clientX: 300, clientY: 348 });
  assert.equal(evAfter440._stopped, true, 'pointermove after 440ms settle timer must remain stp-blocked');
  stepRaf(16.67);
  assert.equal(bar.gbcrCalls, 1, 'rAF flush must re-measure dirty bar rect after 440ms settle timer');
  assert.equal(tipEl.style.top, '328.0px', 'tooltip top must reflect updated bar rect (340 - 12 = 328)');

  qDock.dispatchEvent({ type: 'pointermove', target: bar, clientX: 280, clientY: 248 });
  qDock.dispatchEvent({ type: 'pointerleave', target: bar });
  assert.equal(tipEl.getAttribute('data-visible'), 'false');
  stepRaf(16.67);
  assert.equal(tipEl.getAttribute('data-visible'), 'false');
  pop.destroy();

  // Glance Row: skip full-sidebar qsa(doc, RUN_ROW_SEL) when Redux authoritatively reports 0 running
  const sbRow = new MiniNode('div');
  sbRow.setAttribute('data-testid', 'conversation-row-sidebar');
  const spin = new MiniNode('span');
  spin.setAttribute('data-running', 'true');
  sbRow.appendChild(spin);
  doc.body.appendChild(sbRow);

  let swarmStats = { hasStore: true, activeCount: 0, activeIds: [], hasRunning: false };
  mods.userProfile = { getProfile: () => null, getSwarmLiveStats: () => swarmStats };

  const glance = mods.homeHelpers.createGlanceRowController(doc, {});
  doc.body.appendChild(glance.el);

  queryLog.length = 0;
  for (let i = 0; i < 5; i += 1) glance.sync();
  assert.equal(queryLog.filter((q) => q.sel.includes('conversation-row-sidebar') || q.sel.includes('running-items-panel')).length, 0);
  assert.equal(glance.getState().liveCount, 0);

  swarmStats = { hasStore: true, activeCount: 2, activeIds: ['c-1', 'c-2'], hasRunning: true };
  glance.sync();
  assert.equal(glance.getState().liveCount, 2);

  swarmStats = { hasStore: false, activeCount: 0, activeIds: [], hasRunning: false };
  queryLog.length = 0;
  glance.sync();
  assert.ok(queryLog.some((q) => q.sel.includes('conversation-row-sidebar')));
  assert.equal(glance.getState().liveCount, 1);
  glance.destroy();
});

test('P0-3 Hard/reduced-motion studio switch calls ef.setPalette strictly before eo.setBgHex', () => {
  const { win, doc, MiniNode, flushTimers, stepRaf } = createRuntimeEnv();
  const order = [];
  win.__agPrismBorealisFluidEngine = {
    createFluidBackdrop() {
      return {
        setPodiumAnchorProvider() {},
        setPalette() { order.push('setPalette'); },
        transitionToStudio() { order.push('transitionToStudio'); },
        setReducedMotion() {}, setSuspended() {}, paintNow() {}, destroy() {},
        setPointer() {}, setExclusionZone() {}, triggerRailPushWave() {},
        setIntroState() {}, setComposerActive() {}, pulseTypingBeat() {},
        getDrawCount: () => 1, isSuspended: () => false,
      };
    },
  };
  win.__agPrismBorealisOrbEngine = {
    SKINS: { classic: { name: 'Classic', swatch: '#c25e28' } },
    SKIN_IDS: ['classic'],
    createBorealisOrbHost(cfg) {
      const inst = {
        setSkin() {}, getSkin: () => 'classic',
        setBgHex() { order.push('setBgHex'); },
        setStudio() {}, setRimTint() {}, setWhipTintRgb() {},
        setReducedMotion() {}, setSuspended() {}, paintNow() {}, destroy() {},
        isReady: () => true, getDrawCount: () => 1, isSuspended: () => false,
      };
      cfg.onReady?.(inst);
      return inst;
    },
  };
  loadHomeModules(win);
  const home = new MiniNode('div');
  home.className = 'agy-home';
  home._rect = () => ({ left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800 });
  doc.body.appendChild(home);
  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'velvet3d' });
  stage.syncVisibility();
  flushTimers(400);
  stepRaf(20);
  stage.setReducedMotion(true);
  order.length = 0;
  stage.syncStudio('dark', 'deep_night');
  const palIdx = order.indexOf('setPalette');
  const bgIdx = order.indexOf('setBgHex');
  assert.ok(palIdx >= 0 && bgIdx >= 0 && palIdx < bgIdx, `expected setPalette before setBgHex on reduced-motion hard switch, got ${JSON.stringify(order)}`);
  stage.destroy();
});

test('Hygiene & Budget: all 5 owned Home runtime files and test file respect byte limits, LF, no BOM, 0 innerHTML/eval/Function/import()', () => {
  const files = [
    ['prism-dlc/borealis-home-stage.js', 40960],
    ['prism-dlc/borealis-home-living.js', 40960],
    ['prism-dlc/borealis-home-theater.js', 40960],
    ['prism-dlc/borealis-home-popovers.js', 40960],
    ['prism-dlc/borealis-home-orb-lite.js', 6800],
    ['tests/perf-home-stage-runtime.test.mjs', 40960],
  ];
  for (const [rel, cap] of files) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    assert.ok(buf.length <= cap, `${rel} exceeds ${cap} B (${buf.length} B)`);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel} has BOM`);
    const txt = buf.toString('utf8');
    assert.equal(/\r\n/.test(txt), false, `${rel} has CRLF`);
    if (rel.startsWith('prism-dlc/')) {
      assert.equal(/\.innerHTML\b|innerHTML\s*=/.test(txt), false, `${rel} has innerHTML`);
      assert.equal(/\beval\s*\(|\bnew\s+Function\s*\(|\bimport\s*\(/.test(txt), false, `${rel} has forbidden eval/Function/import`);
    }
  }
});

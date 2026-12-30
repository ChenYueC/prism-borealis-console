function createEventBus() {
  const map = new Map();
  return {
    count() { return [...map.values()].reduce((total, listeners) => total + listeners.size, 0); },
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

export function createRuntimeEnv(opts = {}) {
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
  return { win, doc, MiniNode, rafs, timers, intervals, timerStats, queryLog, resizeObservers, winBus, stepRaf, flushTimers, advanceNow };
}

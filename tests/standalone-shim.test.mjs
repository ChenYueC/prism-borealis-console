import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SHIM_PATH = path.resolve(ROOT_DIR, 'standalone', 'standalone-shim.js');
const SHIM_CODE = fs.readFileSync(SHIM_PATH, 'utf8');

function matchesSelector(el, sel) {
  if (!el || el.nodeType !== 1) return false;
  const s = sel.trim();
  if (!s) return false;
  if (s.includes(',')) return s.split(',').some((part) => matchesSelector(el, part));
  if (s.startsWith('#')) return el.id === s.slice(1);
  if (s.startsWith('.')) return el.classList.contains(s.slice(1));
  const mAttr = s.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
  if (mAttr) {
    const val = el.getAttribute(mAttr[1]);
    return mAttr[2] !== undefined ? val === mAttr[2] : val !== null;
  }
  return el.tagName.toLowerCase() === s.toLowerCase();
}

function createFakeEnv(initialWindowProps = {}) {
  const observerInstances = new Set();
  const rootListeners = new Map();
  const docListeners = new Map();
  const createdUrls = new Set();
  const revokedUrls = new Set();
  let urlSeq = 0;

  function notifyObservers(type, payload) {
    for (const obs of observerInstances) obs._notify(type, payload);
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
      this.disabled = false;
      this.type = '';
      this._text = '';
      this.listeners = new Map();
    }
    get className() {
      return this._className;
    }
    set className(v) {
      this._className = String(v || '');
    }
    get classList() {
      const self = this;
      return {
        contains: (c) => self._className.split(/\s+/).filter(Boolean).includes(c),
        add: (...cs) => {
          const set = new Set(self._className.split(/\s+/).filter(Boolean));
          for (const c of cs) set.add(c);
          self._className = [...set].join(' ');
        },
        remove: (...cs) => {
          const drop = new Set(cs);
          self._className = self._className.split(/\s+/).filter((c) => c && !drop.has(c)).join(' ');
        },
      };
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
      this.attributes.set(k, str);
      notifyObservers('attributes', { target: this, attributeName: k });
    }
    getAttribute(k) {
      if (k === 'id' && this.id) return this.id;
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
      this.attributes.delete(k);
      notifyObservers('attributes', { target: this, attributeName: k });
    }
    appendChild(child) {
      if (!child) return child;
      child.parentNode = this;
      child.parentElement = this;
      this.children.push(child);
      notifyObservers('childList', { target: this, addedNodes: [child] });
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      const p = this.parentNode;
      const idx = p.children.indexOf(this);
      if (idx >= 0) p.children.splice(idx, 1);
      this.parentNode = null;
      this.parentElement = null;
      notifyObservers('childList', { target: p, addedNodes: [] });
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
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      const arr = this.listeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    }
    click() {
      const ev = { type: 'click', target: this, stopPropagation() {} };
      for (const fn of [...(this.listeners.get('click') || [])]) fn(ev);
    }
  }

  class FakeMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.targets = [];
      this.active = false;
    }
    observe(target, opts = {}) {
      this.targets.push({ target, opts });
      this.active = true;
      observerInstances.add(this);
    }
    disconnect() {
      this.active = false;
      this.targets = [];
      observerInstances.delete(this);
    }
    _notify(type, payload) {
      if (!this.active) return;
      if (type === 'childList') {
        const hit = this.targets.some((t) => t.opts.childList && t.target === payload.target);
        if (hit) this.cb([{ type: 'childList', addedNodes: payload.addedNodes }]);
      } else if (type === 'attributes') {
        const hit = this.targets.some((t) => t.opts.attributes && t.target === payload.target && (!t.opts.attributeFilter || t.opts.attributeFilter.includes(payload.attributeName)));
        if (hit) this.cb([{ type: 'attributes', attributeName: payload.attributeName, target: payload.target }]);
      }
    }
  }

  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const document = {
    documentElement: new FakeElement('html'),
    head: null,
    body: null,
    createElement: (tag) => new FakeElement(tag),
    getElementById: (id) => document.documentElement.querySelector(`#${id}`),
    querySelector: (sel) => document.documentElement.querySelector(sel),
    querySelectorAll: (sel) => document.documentElement.querySelectorAll(sel),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = docListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(docListeners.get(ev.type) || [])]) fn(ev);
    },
  };
  document.head = new FakeElement('head');
  document.body = new FakeElement('body');
  document.documentElement.appendChild(document.head);
  document.documentElement.appendChild(document.body);
  document.documentElement.lang = 'zh-CN';

  const lsMap = new Map();
  const win = {
    document,
    navigator: { language: 'zh-CN' },
    MutationObserver: FakeMutationObserver,
    CustomEvent: FakeCustomEvent,
    Blob,
    atob: (b64) => Buffer.from(b64, 'base64').toString('binary'),
    setTimeout,
    clearTimeout,
    URL: {
      createObjectURL() {
        const u = `blob:borealis-test/${++urlSeq}`;
        createdUrls.add(u);
        return u;
      },
      revokeObjectURL(u) {
        revokedUrls.add(u);
      },
    },
    localStorage: {
      getItem: (k) => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v)),
    },
    addEventListener(type, fn) {
      if (!rootListeners.has(type)) rootListeners.set(type, []);
      rootListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = rootListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(ev) {
      for (const fn of [...(rootListeners.get(ev.type) || [])]) fn(ev);
    },
    ...initialWindowProps,
  };
  win.window = win;
  win.globalThis = win;

  const ctx = vm.createContext(win);
  return {
    win,
    document,
    observerInstances,
    rootListeners,
    docListeners,
    createdUrls,
    revokedUrls,
    runShim: () => vm.runInContext(SHIM_CODE, ctx),
  };
}

test('standalone-shim immediately yields when real Obsidian Prism is present', () => {
  const env = createFakeEnv({
    __agPrism: { version: '1.1.1' },
    __agBrStandaloneInjected: false,
  });
  env.runShim();
  assert.equal(env.win.__agBorealisStandalone, undefined);
  assert.equal(env.win.__agPrismThemeAssetBridge, undefined);
  assert.equal(env.win.__agPrismBorealisAssetBridge, undefined);
  assert.equal(env.document.getElementById('ag-br-standalone-style'), null);
  assert.equal(env.document.documentElement.getAttribute('data-ag-br-standalone'), null);
});

test('standalone-shim mounts fallback CSS, asset bridge dedup, theme toggle, QS card & 3-zero destroy', async () => {
  const actions = [];
  const assetCalls = [];
  const revealCalls = [];
  const dispatchedWinEvents = [];
  const dispatchedDocEvents = [];

  const pkgVersion = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8')).version;
  const env = createFakeEnv({
    __agBrStandaloneInit: {
      version: pkgVersion,
      config: {
        borealisHomePreset: 'deep_night',
        themeOverride: 'dark',
        motionLevel: 'ultra',
        autoUpdate: true,
        language: 'zh-CN',
      },
      updateState: {
        currentVersion: pkgVersion,
        updateAvailable: false,
      },
    },
    __agBrStandaloneAction: (raw) => actions.push(JSON.parse(raw)),
    __agPrismThemeAssetCall: (raw) => assetCalls.push(JSON.parse(raw)),
    __agBrAnchorReveal: (anchor, commit) => {
      revealCalls.push(anchor);
      commit();
    },
  });

  env.win.addEventListener('ag-prism-theme-switch', (ev) => dispatchedWinEvents.push(ev.detail));
  env.document.addEventListener('ag-prism-theme-switch', (ev) => dispatchedDocEvents.push(ev.detail));
  const baseWinSwitchListeners = (env.rootListeners.get('ag-prism-theme-switch') || []).length;
  const baseDocSwitchListeners = (env.docListeners.get('ag-prism-theme-switch') || []).length;

  env.runShim();

  const html = env.document.documentElement;
  assert.equal(html.getAttribute('data-ag-br-standalone'), '1');
  assert.equal(html.getAttribute('data-ag-borealis-preset'), 'deep_night');
  assert.equal(html.getAttribute('data-ag-borealis-polarity'), 'dark');
  assert.equal(html.getAttribute('data-ag-borealis-motion'), 'ultra');
  assert.equal(html.getAttribute('data-ag-br-update-dot'), null);

  // Verify standalone style suppresses Prism-only Home bar pills & leaves clean 2x2 QS tiles untouched
  const styleEl = env.document.getElementById('ag-br-standalone-style');
  assert.ok(styleEl);
  const css = styleEl.textContent;
  assert.match(css, /borealis-home-quotas-btn/);
  assert.match(css, /borealis-home-overview-btn/);
  assert.match(css, /\.ag-br-ruler-divider:nth-of-type\(-n\+2\)/);
  assert.doesNotMatch(css, /\[data-qs-key="telemetry"\]/);
  assert.doesNotMatch(css, /\[data-qs-key="silentPower"\]/);
  assert.match(css, /#ag-br-standalone-update-card/);
  assert.match(css, /data-ag-br-update-dot="1"/);

  // Asset bridge exposes both Borealis & generic Prism aliases, deduplicates concurrent requests, and decodes directly without data-URL fetch
  let fetchCalled = 0;
  env.win.fetch = () => { fetchCalled += 1; throw new Error('unexpected_data_fetch'); };
  assert.equal(env.win.__agPrismThemeAssetBridge, env.win.__agPrismBorealisAssetBridge);
  const b64 = Buffer.from('FAKE_WEBP').toString('base64');
  const p1 = env.win.__agPrismBorealisAssetBridge.loadAssetObjectUrl('velvet_micro_pile_2k.webp', 'borealis');
  const p2 = env.win.__agPrismThemeAssetBridge.loadAssetObjectUrl('velvet_micro_pile_2k.webp', 'borealis');
  assert.equal(assetCalls.length, 1);
  assert.equal(assetCalls[0].relPath, 'assets/velvet_micro_pile_2k.webp');
  env.win.__agPrismThemeAssetResolve(assetCalls[0].reqId, null, { mime: 'image/webp', base64: b64 });
  const [u1, u2] = await Promise.all([p1, p2]);
  assert.equal(fetchCalled, 0);
  assert.equal(u1, u2);
  assert.equal(env.createdUrls.has(u1), true);
  assert.equal(env.win.__agPrismBorealisAssetBridge.getStats().cached, 1);
  env.win.__agPrismBorealisAssetBridge.revokeAll();
  assert.equal(env.revokedUrls.has(u1), true);
  assert.equal(env.win.__agPrismBorealisAssetBridge.getStats().cached, 0);

  // Theme toggle drives View Transition reveal, DOM polarity & daemon action
  env.win.__agPrismToggleTheme('light', 120, 240);
  assert.equal(revealCalls.length, 1);
  assert.equal(revealCalls[0].x, 120);
  assert.equal(revealCalls[0].y, 240);
  assert.equal(html.getAttribute('data-ag-borealis-polarity'), 'light');
  assert.equal(html.getAttribute('data-ag-cs-theme'), 'light');
  assert.equal(dispatchedWinEvents.length, 1);
  assert.equal(dispatchedDocEvents.length, 1);
  assert.deepEqual(actions.pop(), { action: 'toggle-theme', polarity: 'light', themeOverride: 'light' });

  // Open QuickSettings popover -> idempotent mount, ZH/EN bilingual switch, update actions
  const pop = env.document.createElement('div');
  pop.id = 'ag-br-qs-popover';
  const mid = env.document.createElement('div');
  mid.className = 'ag-br-qs-sheet-mid';
  pop.appendChild(mid);
  env.document.body.appendChild(pop);

  let card = env.document.getElementById('ag-br-standalone-update-card');
  assert.ok(card);
  pop.setAttribute('data-open', 'true');
  assert.equal(mid.querySelectorAll('#ag-br-standalone-update-card').length, 1);

  const ttl = card.querySelector('.ag-br-sa-ttl');
  const swBtn = card.querySelector('.ag-br-sa-sw');
  const actBtn = card.querySelector('.ag-br-sa-btn');
  assert.equal(ttl.textContent, 'Borealis · 独立模式');
  assert.equal(actBtn.textContent, '检查更新');

  // Switch language to English via attribute observer
  html.setAttribute('data-ag-cs-lang', 'en');
  assert.equal(ttl.textContent, 'Borealis · Standalone');
  assert.equal(actBtn.textContent, 'Check');

  // Toggle auto-update switch off
  swBtn.click();
  assert.equal(swBtn.getAttribute('aria-checked'), 'false');
  assert.deepEqual(actions.pop(), { action: 'set-auto-update', enabled: false });

  // Trigger manual check-update
  actBtn.click();
  assert.deepEqual(actions.pop(), { action: 'check-update' });

  // Update available -> dot lights up & button becomes Update now -> click triggers apply-update
  env.win.__agBorealisStandalone.syncUpdateState({
    checking: false,
    updateAvailable: true,
    pendingApply: true,
    latestVersion: '0.2.1',
  });
  assert.equal(html.getAttribute('data-ag-br-update-dot'), '1');
  assert.equal(actBtn.getAttribute('data-accent'), '1');
  assert.equal(actBtn.textContent, 'Update now');
  actBtn.click();
  assert.deepEqual(actions.pop(), { action: 'apply-update' });

  const observerCount = env.observerInstances.size;
  pop.remove();
  assert.equal(env.observerInstances.size, observerCount - 1);
  assert.equal(mid.querySelector('#ag-br-standalone-update-card'), null);
  env.document.body.appendChild(pop);
  assert.equal(env.observerInstances.size, observerCount);
  assert.ok(mid.querySelector('#ag-br-standalone-update-card'));

  // Re-create one cached Blob URL before destroy() to assert destroy revokes it
  const p3 = env.win.__agPrismBorealisAssetBridge.loadAssetObjectUrl('sticker_lab_tag.png', 'borealis');
  const req3 = assetCalls[1].reqId;
  env.win.__agPrismThemeAssetResolve(req3, null, { mime: 'image/png', base64: b64 });
  const u3 = await p3;

  // Destroy -> 3-zero cleanup
  env.win.__agBorealisStandalone.destroy();
  assert.equal(env.observerInstances.size, 0);
  assert.equal((env.rootListeners.get('ag-br:audio-change') || []).length, 0);
  assert.equal((env.rootListeners.get('ag-prism-theme-switch') || []).length, baseWinSwitchListeners);
  assert.equal((env.docListeners.get('ag-prism-theme-switch') || []).length, baseDocSwitchListeners);
  assert.equal(env.revokedUrls.has(u3), true);
  assert.equal(env.document.getElementById('ag-br-standalone-style'), null);
  assert.equal(env.document.getElementById('ag-br-standalone-update-card'), null);
  assert.equal(html.getAttribute('data-ag-br-standalone'), null);
  assert.equal(html.getAttribute('data-ag-br-update-dot'), null);
  assert.equal(env.win.__agBorealisStandalone, undefined);
  assert.equal(env.win.__agPrismThemeAssetBridge, undefined);
  assert.equal(env.win.__agPrismBorealisAssetBridge, undefined);
});

test('offline preferences persist only normalized presentation fields', () => {
  const env = createFakeEnv();
  env.runShim();
  env.win.__agPrismSetting(JSON.stringify({ action: 'patch-batch', entries: {
    soundEnabled: false, performanceMode: 'balanced', targetFps: '120', batterySaver: 'on',
    themePrefs: { borealis: { orbMode: 'static', note: 'private-marker' } },
    updateApiBase: 'private-marker', conversation: 'private-marker', language: 'private-marker',
  } }));
  const raw = env.win.localStorage.getItem('ag_br_standalone_cfg_v1');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.themePrefs.borealis.orbMode, 'static');
  assert.equal(parsed.soundEnabled, false);
  assert.equal(parsed.performanceMode, 'balanced');
  assert.equal(parsed.targetFps, '120');
  assert.equal(parsed.batterySaver, 'on');
  assert.doesNotMatch(raw, /private-marker/);
  env.win.__agBorealisStandalone.destroy();
});

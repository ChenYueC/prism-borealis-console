import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');

const HOST_CSS = fs.readFileSync(path.join(DLC_DIR, 'borealis-styles-host-native.css'), 'utf8');
const COMP_CSS = fs.readFileSync(path.join(DLC_DIR, 'borealis-styles-composer.css'), 'utf8');
const BUS_JS = fs.readFileSync(path.join(DLC_DIR, 'borealis-bus-router.js'), 'utf8');
const QS_JS = fs.readFileSync(path.join(DLC_DIR, 'borealis-quick-settings.js'), 'utf8');

function createQsEnv() {
  const timers = new Map();
  let timerSeq = 1;

  class FakeStyle {
    constructor() {
      this._props = new Map();
    }
    setProperty(k, v) {
      this._props.set(k, String(v));
    }
    removeProperty(k) {
      this._props.delete(k);
    }
    getPropertyValue(k) {
      return this._props.get(k) || '';
    }
  }

  class FakeElement {
    constructor(tagName) {
      this.nodeType = 1;
      this.tagName = String(tagName || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.parentElement = null;
      this.textContent = '';
      this.style = new FakeStyle();
      this.disabled = false;
      this.listeners = new Map();
    }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === document.documentElement) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    setAttribute(k, v) {
      const str = String(v);
      if (k === 'id') this.id = str;
      this.attributes.set(k, str);
    }
    getAttribute(k) {
      if (k === 'id' && this.id) return this.id;
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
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
    querySelector(sel) {
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        for (const ch of this.children) {
          if (ch.id === id) return ch;
          const deep = ch.querySelector(sel);
          if (deep) return deep;
        }
      }
      return null;
    }
    querySelectorAll() {
      return [];
    }
    getBoundingClientRect() {
      return { left: 12, top: 720, right: 44, bottom: 752, width: 32, height: 32 };
    }
  }

  const document = {
    documentElement: new FakeElement('html'),
    head: new FakeElement('head'),
    body: new FakeElement('body'),
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (_ns, tag) => new FakeElement(tag),
    getElementById: (id) => document.documentElement.querySelector(`#${id}`),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  };
  document.documentElement.lang = 'zh-CN';
  document.documentElement.appendChild(document.head);
  document.documentElement.appendChild(document.body);

  const win = {
    document,
    innerWidth: 1280,
    innerHeight: 800,
    navigator: { platform: 'Win32' },
    setTimeout(fn, ms) {
      const id = timerSeq++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;

  vm.runInContext(QS_JS, vm.createContext(win));
  const ctrl = win.__agPrismBorealisModules.createQuickSettingsController(document, {});

  function flushTimers(maxMs = Infinity) {
    for (const [id, entry] of [...timers]) {
      if (entry.ms <= maxMs) {
        timers.delete(id);
        entry.fn();
      }
    }
  }

  return { document, ctrl, flushTimers, timers };
}

test('voice docked overlay is excluded from inline-pill rules and active voice-live-pill unlocks height', () => {
  assert.equal(HOST_CSS.includes('.agy-live-dock-slot'), false, 'host-native CSS must not style .agy-live-dock-slot as an inline pill');
  assert.equal(HOST_CSS.includes('[data-testid="live-docked"]'), false, 'host-native CSS must not style [data-testid="live-docked"] as an inline pill');

  const lockedLine = COMP_CSS.split('\n').find((l) => l.includes('height:30px!important;border-radius:10px!important')) || '';
  assert.ok(lockedLine.includes('[data-testid="voice-live-pill"]:not(.bg-red-600,[data-recording="true"],[data-phase="recording"],[data-phase="paused"],[data-ag-br-voice-phase="recording"],[data-ag-br-voice-phase="paused"],[data-ag-br-voice-phase="transcribing"])'), '30px height lock must apply only when voice-live-pill is idle');

  const voiceLine = COMP_CSS.split('\n').find((l) => l.includes('[data-testid="voice-live-pill"]{border:0!important')) || '';
  assert.ok(voiceLine.includes('height:auto!important;min-height:30px;'), 'active voice-live-pill must unlock height:auto with min-height:30px');
});

test('aux-drawer closed state and browser-hole rules guard against stale overlays', () => {
  assert.ok(
    HOST_CSS.includes(':is(.aux-drawer-popup,.aux-drawer-backdrop):not([data-ag-ext-plugin="1"])[data-closed]{opacity:0!important;pointer-events:none!important}'),
    'standalone [data-closed] rule must live outside :not([data-closed])'
  );
  assert.ok(
    HOST_CSS.includes('&>body:is([data-has-drawer-browser-hole="true"],[data-has-browser-hole="true"]){'),
    'transparent browser-hole passthrough must cover both data-has-drawer-browser-hole and data-has-browser-hole'
  );
  assert.ok(
    HOST_CSS.includes('[data-bh-spb]{transition:none!important}'),
    'browser-hole active state must disable [data-bh-spb] transitions'
  );
  assert.ok(
    BUS_JS.includes('.aux-drawer-popup:not([data-state="closed"],[data-closed],[data-ending-style])'),
    'AUX_LIVE_SEL must exclude .aux-drawer-popup[data-closed]'
  );
});

test('quick-settings popover unmounts from body on close before stylesheet is disabled', () => {
  const { document, ctrl, flushTimers } = createQsEnv();
  const trigger = document.createElement('button');
  trigger.setAttribute('data-testid', 'settings-button');
  document.body.appendChild(trigger);

  const styleEl = document.getElementById('ag-br-qs-css');
  assert.ok(styleEl);
  assert.equal(document.getElementById('ag-br-qs-popover'), null);
  assert.equal(styleEl.disabled, true);

  // Open -> popover mounted and stylesheet enabled
  ctrl.open(trigger);
  const pop = document.getElementById('ag-br-qs-popover');
  assert.ok(pop);
  assert.equal(pop.getAttribute('data-open'), 'true');
  assert.equal(styleEl.disabled, false);

  // Animated close -> stays styled during exit transition, then removed before styleEl is disabled
  ctrl.close(false);
  assert.equal(styleEl.disabled, false);
  assert.equal(document.getElementById('ag-br-qs-popover')?.getAttribute('data-open'), 'false');
  flushTimers(320);
  assert.equal(document.getElementById('ag-br-qs-popover'), null);
  assert.equal(styleEl.disabled, true);

  // Reopen within close window cancels unmount
  ctrl.open(trigger);
  assert.ok(document.getElementById('ag-br-qs-popover'));
  ctrl.close(false);
  ctrl.open(trigger);
  flushTimers(500);
  assert.ok(document.getElementById('ag-br-qs-popover'));
  assert.equal(styleEl.disabled, false);

  // Immediate close removes popover and disables stylesheet at once
  ctrl.close(true);
  assert.equal(document.getElementById('ag-br-qs-popover'), null);
  assert.equal(styleEl.disabled, true);

  ctrl.destroy();
  assert.equal(document.getElementById('ag-br-qs-popover'), null);
  assert.equal(document.getElementById('ag-br-qs-css'), null);
});

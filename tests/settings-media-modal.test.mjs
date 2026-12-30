import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST_NATIVE_CSS_PATH = path.join(ROOT_DIR, 'prism-dlc', 'borealis-styles-host-native.css');
const ICON_KIT_JS_PATH = path.join(ROOT_DIR, 'prism-dlc', 'borealis-icon-kit.js');

const hostNativeCss = () => readDlcGroup('borealis-styles-host-native.css');
const iconKitJs = () => readDlcGroup('borealis-icon-kit.js');

function extractSection(css, startMarker, endMarker) {
  const i0 = css.indexOf(startMarker);
  assert.ok(i0 >= 0, `missing marker ${startMarker}`);
  const i1 = css.indexOf(endMarker, i0 + startMarker.length);
  assert.ok(i1 > i0, `missing marker ${endMarker}`);
  return css.slice(i0 + startMarker.length, i1);
}

test('#17: Settings switches exclude .bg-primary override and reset Tailwind v4 translate on thumb', () => {
  const css = hostNativeCss();
  const switchLine = css.split('\n').find((l) => l.startsWith('[role="switch"]:not([data-ag-ext-plugin="1"]){'));
  assert.ok(switchLine, 'missing [role="switch"] base rule');
  assert.match(
    switchLine,
    /&>span,&>div\{[^}]*translate:\s*none!important/,
    'switch thumb (>span,>div) must reset CSS translate:none!important so Tailwind v4 translate-x-* does not stack with transform',
  );

  const primaryBtnLine = css.split('\n').find((l) => l.startsWith('button:is(.bg-primary,'));
  assert.ok(primaryBtnLine, 'missing primary button rule');
  assert.match(
    primaryBtnLine,
    /:not\([^)]*\[role="switch"\][^)]*\)/,
    'primary button rule must exclude [role="switch"] so checked switches keep var(--b-ac)',
  );
});

test('#18: Settings sidebar maps v2.43.0 Usage screen and avoids double-gap on .ag-br-kit-lead', () => {
  const js = iconKitJs();
  const screensMatch = js.match(/const NAV_SCREENS\s*=\s*Object\.freeze\(\{([\s\S]*?)\}\)/);
  assert.ok(screensMatch, 'missing NAV_SCREENS map in borealis-icon-kit.js');
  assert.match(
    screensMatch[1],
    /\busage\s*:\s*'[^']+'/,
    'NAV_SCREENS must include usage for Antigravity v2.43.0 Settings sidebar',
  );

  // Runtime check: mount icon kit on a synthetic Settings sidebar containing Usage
  class MiniEl {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.nodeType = 1;
      this.attributes = new Map();
      this.children = [];
      this.parentElement = null;
      this.parentNode = null;
      this.style = {
        setProperty(k, v) { this[k] = v; },
        removeProperty(k) { delete this[k]; },
      };
      this.className = '';
      this.textContent = '';
      this.hidden = false;
      this.isConnected = true;
    }
    get firstChild() { return this.children[0] || null; }
    setAttribute(k, v) {
      this.attributes.set(k, String(v));
      if (k === 'class') this.className = String(v);
    }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null; }
    hasAttribute(k) { return this.attributes.has(k); }
    removeAttribute(k) { this.attributes.delete(k); }
    appendChild(child) {
      child.parentElement = this;
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      child.parentElement = this;
      child.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    }
    remove() {
      if (!this.parentElement) return;
      const idx = this.parentElement.children.indexOf(this);
      if (idx >= 0) this.parentElement.children.splice(idx, 1);
      this.parentElement = null;
      this.parentNode = null;
      this.isConnected = false;
    }
    matches(sel) {
      return sel.split(',').some((raw) => {
        const s = raw.trim();
        if (!s) return false;
        if (s === 'svg') return this.tagName === 'SVG';
        if (s === '[data-testid^="settings-nav-item-"]') return String(this.getAttribute('data-testid') || '').startsWith('settings-nav-item-');
        if (s === '[data-testid="settings-sidebar"]') return this.getAttribute('data-testid') === 'settings-sidebar';
        if (s === '[data-testid="settings-sidebar"] button') return this.tagName === 'BUTTON' && Boolean(this.closest('[data-testid="settings-sidebar"]'));
        if (s === '[data-ag-prism-theme-pack-owned="1"]') return this.getAttribute('data-ag-prism-theme-pack-owned') === '1';
        if (s === '[data-ag-br-kit-svg="1"]') return this.getAttribute('data-ag-br-kit-svg') === '1';
        if (s === '.ag-br-kit-icon') return this.className.split(/\s+/).includes('ag-br-kit-icon');
        return false;
      });
    }
    closest(sel) {
      for (let cur = this; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur;
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const visit = (node) => {
        for (const ch of node.children) {
          if (ch.matches(sel)) out.push(ch);
          visit(ch);
        }
      };
      visit(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  const rootEl = new MiniEl('div');
  const sidebar = new MiniEl('div');
  sidebar.setAttribute('data-testid', 'settings-sidebar');
  const usageBtn = new MiniEl('button');
  usageBtn.setAttribute('data-testid', 'settings-nav-item-Usage');
  const nativeSvg = new MiniEl('svg');
  const labelSpan = new MiniEl('span');
  labelSpan.textContent = 'Usage';
  usageBtn.appendChild(nativeSvg);
  usageBtn.appendChild(labelSpan);
  sidebar.appendChild(usageBtn);
  rootEl.appendChild(sidebar);

  const doc = {
    documentElement: rootEl,
    createElement: (tag) => new MiniEl(tag),
    createElementNS: (_ns, tag) => new MiniEl(tag),
    querySelector: (sel) => rootEl.querySelector(sel),
    querySelectorAll: (sel) => rootEl.querySelectorAll(sel),
  };
  const sandbox = { window: null, globalThis: null };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(js, sandbox);
  const ctrl = sandbox.__agPrismBorealisModules.createIconKitController(doc);
  ctrl.sync('light', doc);

  assert.equal(usageBtn.getAttribute('data-ag-br-icon-lead'), '1', 'Usage nav button should receive Borealis lead icon');
  assert.ok(usageBtn.querySelector('.ag-br-kit-icon'), 'Usage nav button should contain .ag-br-kit-icon wrapper');
  assert.equal(nativeSvg.getAttribute('data-ag-br-orig-icon-hidden'), '1', 'Usage native svg should be hidden after swap');
  ctrl.destroy();

  const css = hostNativeCss();
  const settingsNavBlock = css.slice(css.indexOf('[data-ag-cs-settings-nav="1"],[data-testid="settings-sidebar"]{'));
  assert.match(
    settingsNavBlock,
    /\.ag-br-kit-lead\{[^}]*margin-right:\s*0!important/,
    'Settings sidebar must zero .ag-br-kit-lead margin-right so it does not double-stack with gap:10px!important',
  );
});

test('#19: media-modal is excluded from opaque dialog rules and [data-closed] dialogs/backdrops bypass BR_POP animations', () => {
  const css = hostNativeCss();
  const baseDialogLine = css.split('\n').find((l) => l.startsWith('.agy-dialog,div[role="dialog"]'));
  assert.ok(baseDialogLine, 'missing base div[role="dialog"] rule');
  assert.match(
    baseDialogLine,
    /div\[role="dialog"\]:not\([^)]*\[data-testid="media-modal"\][^)]*\)/,
    'base div[role="dialog"] rule must exclude [data-testid="media-modal"]',
  );

  const popSection = extractSection(css, '/*!@BR_POP_S*/', '/*!@BR_POP_E*/');
  const popDialogLine = popSection.split('\n').find((l) => l.includes('.agy-dialog') && l.includes('div[role="dialog"]'));
  assert.ok(popDialogLine, 'missing BR_POP dialog rule');
  assert.match(
    popDialogLine,
    /\[data-testid="media-modal"\]/,
    'BR_POP dialog rule must exclude [data-testid="media-modal"]',
  );
  assert.match(
    popDialogLine,
    /:not\([^)]*\[data-closed\][^)]*\)/,
    'BR_POP dialog rule must exclude [data-closed] so [data-modal-shell][data-closed] unmounts cleanly without aborted exit animations',
  );

  const popBackdropLine = popSection.split('\n').find((l) => l.includes('[data-base-ui-backdrop]'));
  assert.ok(popBackdropLine, 'missing BR_POP dialog backdrop rule');
  assert.match(
    popBackdropLine,
    /:not\([^)]*\[data-closed\][^)]*\)/,
    'BR_POP dialog backdrop rule must exclude [data-closed]',
  );
});

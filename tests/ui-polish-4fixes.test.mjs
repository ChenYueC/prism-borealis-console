import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');

const readDlc = (rel) => readDlcGroup(rel, DLC_DIR);

function createMiniDom() {
  class MiniStyle {
    constructor() { this._map = new Map(); }
    setProperty(k, v) { this._map.set(k, String(v)); }
    removeProperty(k) { this._map.delete(k); }
    getPropertyValue(k) { return this._map.get(k) || ''; }
    get width() { return this._map.get('width') || ''; }
    set width(v) { this._map.set('width', String(v)); }
    get height() { return this._map.get('height') || ''; }
    set height(v) { this._map.set('height', String(v)); }
    get transform() { return this._map.get('transform') || ''; }
    set transform(v) { this._map.set('transform', String(v)); }
    get display() { return this._map.get('display') || ''; }
    set display(v) { this._map.set('display', String(v)); }
  }

  class MiniEl {
    constructor(tag) {
      this.nodeType = 1;
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this._className = '';
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.parentElement = null;
      this.textContent = '';
      this.hidden = false;
      this.isConnected = true;
      this.scrollTop = 0;
      this.scrollLeft = 0;
      this.offsetWidth = 0;
      this.offsetHeight = 0;
      this.clientWidth = 0;
      this.style = new MiniStyle();
      this.shadowRoot = null;
      this._rect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
      this._computed = { position: 'static', flexGrow: '0', overflowY: 'visible' };
      this._listeners = [];
    }
    get className() { return this._className; }
    set className(v) {
      this._className = String(v || '');
      this.attributes.set('class', this._className);
    }
    get classList() {
      const self = this;
      const list = () => self._className.split(/\s+/).filter(Boolean);
      return {
        contains: (c) => list().includes(c),
        add: (...cs) => { self.className = [...new Set([...list(), ...cs])].join(' '); },
        remove: (...cs) => { const drop = new Set(cs); self.className = list().filter((c) => !drop.has(c)).join(' '); },
      };
    }
    get firstChild() { return this.children[0] || null; }
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.children.indexOf(this);
      return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
    }
    setAttribute(k, v) {
      const s = String(v);
      if (k === 'id') this.id = s;
      if (k === 'class') this._className = s;
      this.attributes.set(k, s);
    }
    getAttribute(k) {
      if (k === 'id' && this.id) return this.id;
      return this.attributes.has(k) ? this.attributes.get(k) : null;
    }
    hasAttribute(k) { return this.getAttribute(k) !== null; }
    removeAttribute(k) {
      if (k === 'id') this.id = '';
      if (k === 'class') this._className = '';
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
      for (let cur = other; cur; cur = cur.parentNode) if (cur === this) return true;
      return false;
    }
    addEventListener(type, fn, cap) { this._listeners.push({ type, fn, cap }); }
    removeEventListener(type, fn) { this._listeners = this._listeners.filter((l) => !(l.type === type && l.fn === fn)); }
    getBoundingClientRect() { return { ...this._rect }; }
    matches(sel) {
      return sel.split(',').some((raw) => matchSimpleChain(this, raw.trim()));
    }
    closest(sel) {
      for (let cur = this; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur;
      return null;
    }
    querySelectorAll(sel) {
      const out = [];
      const visit = (n) => {
        for (const ch of n.children) {
          if (ch.matches(sel)) out.push(ch);
          visit(ch);
        }
      };
      visit(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  function matchCompound(el, raw) {
    if (!el || el.nodeType !== 1 || !raw) return false;
    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '#') {
        const m = raw.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
        if (!m || el.id !== m[0]) return false;
        i += 1 + m[0].length;
      } else if (ch === '.') {
        const m = raw.slice(i + 1).match(/^[A-Za-z0-9_-]+/);
        if (!m || !el.classList.contains(m[0])) return false;
        i += 1 + m[0].length;
      } else if (ch === '[') {
        const end = raw.indexOf(']', i + 1);
        if (end < 0) return false;
        const inner = raw.slice(i + 1, end).trim();
        const m = inner.match(/^([^\s=*^$|~]+)(?:\s*(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+)))?$/);
        if (!m) return false;
        const val = el.getAttribute(m[1]);
        if (val === null) return false;
        if (m[2]) {
          const exp = m[3] ?? m[4] ?? m[5] ?? '';
          if (m[2] === '=' && val !== exp) return false;
          if (m[2] === '^=' && !val.startsWith(exp)) return false;
          if (m[2] === '$=' && !val.endsWith(exp)) return false;
          if (m[2] === '*=' && !val.includes(exp)) return false;
        }
        i = end + 1;
      } else if (ch === ':') {
        const m = raw.slice(i + 1).match(/^([a-z-]+)\(/i);
        if (!m) return false;
        let p = i + 1 + m[0].length;
        let depth = 1;
        while (p < raw.length && depth > 0) {
          if (raw[p] === '(') depth += 1;
          else if (raw[p] === ')') depth -= 1;
          p += 1;
        }
        const arg = raw.slice(i + 1 + m[0].length, p - 1);
        if (m[1] === 'not' && el.matches(arg)) return false;
        if (m[1] === 'is' && !el.matches(arg)) return false;
        i = p;
      } else {
        const m = raw.slice(i).match(/^[A-Za-z0-9_-]+/);
        if (!m || el.tagName.toLowerCase() !== m[0].toLowerCase()) return false;
        i += m[0].length;
      }
    }
    return true;
  }

  function matchSimpleChain(el, sel) {
    if (!sel) return false;
    const parts = [];
    let cur = '';
    let depth = 0;
    let quote = '';
    for (let i = 0; i < sel.length; i += 1) {
      const ch = sel[i];
      if (quote) {
        cur += ch;
        if (ch === quote && sel[i - 1] !== '\\') quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') depth += 1;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if (depth === 0 && /\s/.test(ch)) {
        if (cur) parts.push(cur);
        cur = '';
        continue;
      }
      cur += ch;
    }
    if (cur) parts.push(cur);
    let node = el;
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      if (i === parts.length - 1) {
        if (!matchCompound(node, parts[i])) return false;
      } else {
        let found = false;
        for (node = node.parentElement; node; node = node.parentElement) {
          if (matchCompound(node, parts[i])) { found = true; break; }
        }
        if (!found) return false;
      }
    }
    return true;
  }

  const documentElement = new MiniEl('html');
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  documentElement.appendChild(head);
  documentElement.appendChild(body);
  const document = {
    documentElement,
    head,
    body,
    hidden: false,
    createElement: (tag) => new MiniEl(tag),
    getElementById: (id) => documentElement.querySelector(`#${id}`),
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {},
  };
  return { MiniEl, document };
}

test('Issue 1: model-picker sheet-top/sheet-bot enforce stable stacking without shadow bleed', () => {
  const css = readDlc('borealis-styles-composer.css');
  const topBlock = [...css.matchAll(/\.ag-br-mp-sheet-top\{([^}]+)\}/g)].map((m) => m[1]).find((b) => b.includes('padding:9px 8px')) || '';
  const botBlock = [...css.matchAll(/\.ag-br-mp-sheet-bot\{([^}]+)\}/g)].map((m) => m[1]).find((b) => b.includes('padding:10px 12px 12px')) || '';
  assert.match(topBlock, /position:\s*relative/, '.ag-br-mp-sheet-top must stay positioned');
  assert.match(topBlock, /z-index:\s*1\b/, '.ag-br-mp-sheet-top must set z-index:1');
  assert.match(botBlock, /position:\s*relative/, '.ag-br-mp-sheet-bot must be positioned');
  assert.match(botBlock, /z-index:\s*2\b/, '.ag-br-mp-sheet-bot must paint above top sheet shadow (z-index:2)');
});

test('Issue 2: settings scrollbar aligns flush, all overlay scrollbars unify, and mercury pill ignores entrance scale', () => {
  const css = readDlc('borealis-styles-host-native.css');
  const sbBlock = css.match(/\[data-testid="overlay-scrollbar"\]\{[\s\S]*?opacity:1!important\}\}/)?.[0] || '';
  assert.ok(sbBlock.length > 0, 'missing overlay-scrollbar rule block');
  assert.equal(/width:\s*9px/.test(sbBlock), false, 'vertical overlay-scrollbar must not clamp width to 9px');
  assert.equal(/height:\s*9px/.test(sbBlock), false, 'horizontal overlay-scrollbar must not clamp height to 9px');
  assert.match(sbBlock, /&\[data-orientation="vertical"\]\{--w:3\.5px;/, 'vertical scrollbar rule must cover inline and fixed scrollbars');
  assert.match(sbBlock, /&\[data-orientation="horizontal"\]\{--h:3\.5px;\[data-testid\$="-scrollbar-thumb"\]\{min-width:28px;height:var\(--h\)!important;opacity:\.28!important\}\}/, 'horizontal scrollbar resting opacity must match vertical .28');
  assert.match(css, /\[data-ag-cs-settings-nav="1"\],\[data-testid="settings-sidebar"\]\{padding:0!important;/, 'settings sidebar outer container must remove 20px shell padding');
  assert.match(css, /\[data-testid="settings-sidebar"\]\{>div:first-of-type\{padding-inline:2px 4px!important;/, 'settings sidebar inner scroller must use first-of-type with compact inset');
  assert.match(css, />div:last-of-type:not\(:first-of-type\)\{padding:8px 10px 10px!important;/, 'account footer padding must use last-of-type to stay immune to appended navPill span');

  // Runtime check on createAccountHeroController syncMercuryNav under scale(0.965)
  const { MiniEl, document } = createMiniDom();
  const dlg = new MiniEl('div');
  dlg.setAttribute('role', 'dialog');
  const sb = new MiniEl('div');
  sb.setAttribute('data-testid', 'settings-sidebar');
  const scroller = new MiniEl('div');
  scroller._computed = { position: 'relative', flexGrow: '0', overflowY: 'auto' };
  scroller.offsetWidth = 224;
  scroller.offsetHeight = 500;
  scroller._rect = { left: 100, top: 100, right: 316.16, bottom: 582.5, width: 216.16, height: 482.5 };

  const activeBtn = new MiniEl('button');
  activeBtn.setAttribute('data-testid', 'settings-nav-item-Models');
  activeBtn.setAttribute('aria-current', 'page');
  activeBtn.textContent = 'Models';
  activeBtn.offsetWidth = 202;
  activeBtn.offsetHeight = 36;
  activeBtn._rect = { left: 109.65, top: 196.5, right: 304.58, bottom: 231.24, width: 194.93, height: 34.74 };

  const main = new MiniEl('div');
  main.setAttribute('data-testid', 'settings-main-scroller');
  scroller.appendChild(activeBtn);
  sb.appendChild(scroller);
  dlg.appendChild(sb);
  dlg.appendChild(main);
  document.body.appendChild(dlg);

  const win = {
    document,
    getComputedStyle: (el) => el._computed || { position: 'static', flexGrow: '0', overflowY: 'visible' },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readDlc('borealis-account-hero.js'), win);
  const ctrl = win.__agPrismBorealisModules.createAccountHeroController(document, {});
  ctrl.sync('dark', false);
  const pill = scroller.querySelector('.ag-br-sm-nav-pill');
  assert.ok(pill, 'mercury nav pill must mount inside scroller');
  assert.equal(pill.style.width, '202px', 'pill width must stay unshrunk under scale(0.965)');
  assert.equal(pill.style.height, '36px', 'pill height must stay unshrunk under scale(0.965)');
  assert.equal(pill.style.transform, 'translate3d(10px,100px,0)', 'pill offset must undo scale(0.965) cleanly');
  ctrl.destroy();
});

test('Issue 3: pulse-bar restores --ui font, prevents vertical clipping, guards .route-mm, hides empty cache chip, and bounds flex-grow sibling width', () => {
  const { MiniEl, document } = createMiniDom();
  const footer = new MiniEl('div');
  footer.className = 'agy-composer-footer';
  footer.clientWidth = 740;

  const leftGrow = new MiniEl('div');
  leftGrow._computed = { position: 'relative', flexGrow: '1', overflowY: 'visible' };
  leftGrow.offsetWidth = 520;
  const modelBtn = new MiniEl('button');
  modelBtn.offsetWidth = 110;
  const permBtn = new MiniEl('button');
  permBtn.offsetWidth = 70;
  leftGrow.appendChild(modelBtn);
  leftGrow.appendChild(permBtn);

  const absMask = new MiniEl('div');
  absMask._computed = { position: 'absolute', flexGrow: '0', overflowY: 'visible' };
  absMask.offsetWidth = 400;

  const host = new MiniEl('div');
  host.id = 'ag-prism-pulse-bar';
  host.setAttribute('data-show-tok', '1');
  host.setAttribute('data-hide-cache', '1');
  const sr = new MiniEl('div');
  host.shadowRoot = sr;
  const bar = new MiniEl('div');
  bar.className = 'bar';
  sr.appendChild(bar);

  const mkChip = (card, visible = true) => {
    const c = new MiniEl('div');
    c.className = 'chip';
    c.setAttribute('data-card', card);
    if (!visible) c.hidden = true;
    bar.appendChild(c);
    return c;
  };
  const weekChip = mkChip('week');
  const cacheChip = mkChip('cache');
  const cacheTotal = new MiniEl('span');
  cacheTotal.id = 'cache-total';
  cacheTotal.textContent = '\u2014';
  cacheChip.appendChild(cacheTotal);
  const ctxChip = mkChip('context');
  const pct = new MiniEl('span');
  pct.id = 'context-percent';
  pct.textContent = '42%';
  ctxChip.appendChild(pct);

  footer.appendChild(leftGrow);
  footer.appendChild(absMask);
  footer.appendChild(host);
  document.body.appendChild(footer);

  const win = {
    document,
    getComputedStyle: (el) => el._computed || { position: 'static', flexGrow: '0', overflowY: 'visible' },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readDlc('borealis-prism-compat.js'), win);
  const ctrl = win.__agPrismBorealisModules.createPrismCompatController(document);
  ctrl.sync('dark', false);

  const styleEl = sr.querySelector('style');
  assert.ok(styleEl, 'pulse-bar stylesheet must be injected');
  const cssText = styleEl.textContent;
  assert.match(cssText, /--ui:"Google Sans Flex"/, 'expanded pulse-bar CSS must restore --ui font variable');
  assert.match(cssText, /line-height:1\.45!important/, 'chip line-height must prevent vertical clipping');
  assert.match(cssText, />[\s]*\*:not\(#context-ring\)\{overflow:visible!important;max-width:none!important;?\}/, 'chip children except #context-ring must allow full visible width');
  assert.match(cssText, /\.route-mm:not\(\[hidden\]\)\{/, '.route-mm rule must stay scoped to :not([hidden])');

  assert.equal(cacheChip.getAttribute('data-br-fold'), '1', 'empty hidden-cache chip with dash tokens must fold');
  assert.equal(cacheChip.getAttribute('data-br-vis'), null, 'empty hidden-cache chip must not be marked visible');
  assert.equal(weekChip.getAttribute('data-br-first'), '1', 'first real visible chip must receive data-br-first');
  assert.equal(bar.getAttribute('data-br-folded'), null, 'empty cache chip must not trigger folded indicator dot');
  assert.equal(bar.getAttribute('data-br-tier'), 'full', 'flex-grow container and absolute overlay must not falsely fold wide footer');

  // When real token text arrives, cache chip becomes visible again
  cacheTotal.textContent = '12.4K';
  ctrl.sync('dark', false);
  assert.equal(cacheChip.getAttribute('data-br-vis'), '1', 'cache chip must re-appear once real token count arrives');
  ctrl.destroy();
});

test('Issue 3b: nested pulse-bar skips self/ancestors, absolute overlays, and empty flex-1 spacers', () => {
  const { MiniEl, document } = createMiniDom();
  const footer = new MiniEl('div');
  footer.className = 'agy-composer-footer';
  footer.clientWidth = 480;

  const leftGrow = new MiniEl('div');
  leftGrow._computed = { position: 'relative', flexGrow: '1', overflowY: 'visible' };
  leftGrow.offsetWidth = 300;
  const modelBtn = new MiniEl('button');
  modelBtn.offsetWidth = 90;
  const absChild = new MiniEl('div');
  absChild._computed = { position: 'absolute', flexGrow: '0', overflowY: 'visible' };
  absChild.offsetWidth = 260;
  const emptySpacer = new MiniEl('div');
  emptySpacer._computed = { position: 'relative', flexGrow: '1', overflowY: 'visible' };
  emptySpacer.offsetWidth = 220;
  leftGrow.appendChild(modelBtn);
  leftGrow.appendChild(absChild);
  leftGrow.appendChild(emptySpacer);

  const wrapper = new MiniEl('div');
  wrapper._computed = { position: 'relative', flexGrow: '0', overflowY: 'visible' };
  wrapper.offsetWidth = 260;
  const host = new MiniEl('div');
  host.id = 'ag-prism-pulse-bar';
  host.offsetWidth = 240;
  const sr = new MiniEl('div');
  host.shadowRoot = sr;
  const bar = new MiniEl('div');
  bar.className = 'bar';
  sr.appendChild(bar);
  for (const card of ['five', 'week', 'context']) {
    const c = new MiniEl('div');
    c.className = 'chip';
    c.setAttribute('data-card', card);
    bar.appendChild(c);
  }
  wrapper.appendChild(host);
  footer.appendChild(leftGrow);
  footer.appendChild(wrapper);
  document.body.appendChild(footer);

  const win = {
    document,
    getComputedStyle: (el) => el._computed || { position: 'static', flexGrow: '0', overflowY: 'visible' },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.globalThis = win;
  vm.runInNewContext(readDlc('borealis-prism-compat.js'), win);
  const ctrl = win.__agPrismBorealisModules.createPrismCompatController(document);
  ctrl.sync('dark', false);

  // Occupied width = only modelBtn(90+4)+8 = 102 -> avail = 480 - (102+16) = 362 >= 172 (five+week+context)
  assert.equal(bar.getAttribute('data-br-tier'), 'full', 'wrapped host must not count itself, absolute children, or empty flex-1 spacers');
  assert.equal(bar.getAttribute('data-br-folded'), null, 'wide enough nested footer must not prematurely fold');
  ctrl.destroy();
});

test('Issue 4: Home bottom bar and masthead no longer dim via data-retreating or onRetreatChange', () => {
  for (const rel of ['borealis-styles-islands.css', 'borealis-styles-home.css', 'borealis-home-stage.js']) {
    const text = readDlc(rel);
    assert.equal(text.includes('data-retreating'), false, `${rel} must not contain data-retreating`);
    assert.equal(text.includes('onRetreatChange'), false, `${rel} must not contain onRetreatChange`);
  }
});

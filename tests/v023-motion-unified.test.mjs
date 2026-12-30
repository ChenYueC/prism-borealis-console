import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readDlcGroup } from './dlc-group-reader.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');
const readDlc = (rel) => readDlcGroup(rel, DLC_DIR);

class MiniStyle {
  constructor() {
    this._m = new Map();
    this.display = '';
    this.pointerEvents = '';
    this.marginRight = '';
  }
  setProperty(k, v) { this._m.set(String(k), String(v)); }
  getPropertyValue(k) { return this._m.get(String(k)) || ''; }
  removeProperty(k) { this._m.delete(String(k)); }
}

class MiniClassList {
  constructor(el) { this._el = el; }
  _set() { return new Set(String(this._el.className || '').split(/\s+/).filter(Boolean)); }
  _save(s) {
    const val = [...s].join(' ');
    this._el.className = val;
    this._el.attributes.set('class', val);
  }
  add(...xs) { const s = this._set(); for (const x of xs) if (x) s.add(x); this._save(s); }
  remove(...xs) { const s = this._set(); for (const x of xs) s.delete(x); this._save(s); }
  contains(x) { return this._set().has(x); }
  toggle(x, f) { const s = this._set(); const on = f !== undefined ? Boolean(f) : !s.has(x); on ? s.add(x) : s.delete(x); this._save(s); return on; }
}

function simpleMatches(el, selectorList) {
  if (!el || el.nodeType !== 1 || !selectorList) return false;
  const parts = [];
  let cur = '';
  let depth = 0;
  for (const ch of String(selectorList)) {
    if (ch === '[' || ch === '(') depth += 1;
    else if (ch === ']' || ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  for (const sel of parts) {
    if (!sel) continue;
    let ok = true;
    let rest = sel;
    const attrs = [...rest.matchAll(/\[([^\]=^*$|~]+)(?:(\^=|\*=|\$=|=)"([^"]*)")?\]/g)];
    for (const m of attrs) {
      const val = el.getAttribute(m[1]);
      if (!m[2]) { if (val === null) { ok = false; break; } }
      else if (m[2] === '=') { if (val !== m[3]) { ok = false; break; } }
      else if (m[2] === '^=') { if (!val || !val.startsWith(m[3])) { ok = false; break; } }
      else if (m[2] === '*=') { if (!val || !val.includes(m[3])) { ok = false; break; } }
      else if (m[2] === '$=') { if (!val || !val.endsWith(m[3])) { ok = false; break; } }
      rest = rest.replace(m[0], '');
    }
    if (!ok) continue;
    for (const m of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
      if (!el.classList.contains(m[1])) { ok = false; break; }
    }
    if (!ok) continue;
    rest = rest.replace(/\.[A-Za-z0-9_-]+/g, '');
    const idm = rest.match(/#([A-Za-z0-9_-]+)/);
    if (idm) {
      if (el.id !== idm[1]) continue;
      rest = rest.replace(idm[0], '');
    }
    const tag = rest.trim().toUpperCase();
    if (tag && tag !== '*' && el.tagName !== tag) continue;
    return true;
  }
  return false;
}

class MiniEl {
  constructor(tag, attrs = {}, cls = '') {
    this.nodeType = 1;
    this.tagName = String(tag || 'div').toUpperCase();
    this.id = attrs.id || '';
    this.className = cls || attrs.class || '';
    this.classList = new MiniClassList(this);
    this.attributes = new Map();
    if (this.className) this.attributes.set('class', this.className);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') continue;
      this.attributes.set(k, String(v));
    }
    this.children = [];
    this.parentNode = null;
    this.parentElement = null;
    this.style = new MiniStyle();
    this.textContent = '';
    this.hidden = false;
    this.clientWidth = 0;
    this._listeners = new Map();
  }
  get childElementCount() { return this.children.length; }
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
  }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur._isDocRoot) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  getAttribute(k) {
    if (k === 'id' && this.id) return this.id;
    if (k === 'class') return this.className || null;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  hasAttribute(k) {
    if (k === 'id') return Boolean(this.id);
    if (k === 'class') return Boolean(this.className);
    return this.attributes.has(k);
  }
  setAttribute(k, v) {
    const s = String(v);
    if (k === 'id') this.id = s;
    if (k === 'class') this.className = s;
    this.attributes.set(k, s);
  }
  removeAttribute(k) {
    if (k === 'id') this.id = '';
    if (k === 'class') this.className = '';
    this.attributes.delete(k);
  }
  appendChild(ch) {
    if (!ch) return ch;
    ch.remove?.();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.push(ch);
    return ch;
  }
  removeChild(ch) {
    const i = this.children.indexOf(ch);
    if (i >= 0) {
      this.children.splice(i, 1);
      ch.parentNode = null;
      ch.parentElement = null;
    }
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const idx = this.children.indexOf(ref);
    if (idx < 0) return this.appendChild(ch);
    ch.remove();
    ch.parentNode = this;
    ch.parentElement = this;
    this.children.splice(idx, 0, ch);
    return ch;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i >= 0) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
    this.parentElement = null;
  }
  matches(sel) { return simpleMatches(this, sel); }
  closest(sel) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (simpleMatches(cur, sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (simpleMatches(ch, sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    const a = this._listeners.get(type);
    if (!a) return;
    const i = a.indexOf(fn);
    if (i >= 0) a.splice(i, 1);
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth || 16, height: 16, right: this.clientWidth || 16, bottom: 16 }; }
}

function makeMiniDoc() {
  const html = new MiniEl('html');
  html._isDocRoot = true;
  const head = new MiniEl('head');
  const body = new MiniEl('body');
  html.appendChild(head);
  html.appendChild(body);
  const listeners = new Map();
  return {
    documentElement: html,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    createElement: (t) => new MiniEl(t),
    createElementNS: (_ns, t) => new MiniEl(t),
    getElementById: (id) => html.querySelector(`#${id}`),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = listeners.get(type);
      if (!a) return;
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    _listeners: listeners,
  };
}

function makeRuntime(doc, clock) {
  let rafSeq = 1;
  const rafs = new Map();
  const win = {
    document: doc,
    performance: { now: () => clock.now },
    requestAnimationFrame: (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame: (id) => { rafs.delete(id); },
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: undefined,
  };
  win.window = win;
  win.globalThis = win;
  return { win, ctx: vm.createContext(win), rafs };
}

test('v2 motion: 6 action kinds + waiting/error classification in user-profile.js', () => {
  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });

  const up = win.__agPrismBorealisModules.userProfile;
  const kindCases = [
    ['viewFile', 'read_file', 'read'],
    ['grepSearch', 'grep_search', 'search'],
    ['codeAction', 'edit_file', 'edit'],
    ['runCommand', 'run_command', 'exec'],
    ['browserSubagent', 'browser_open', 'browser'],
    ['mcpTool', 'mcp_server_tool', 'agent'],
  ];
  for (const [sc, tn, expected] of kindCases) {
    assert.equal(up.classifyStepActionKind(sc, tn), expected, `classifyStepActionKind(${sc}, ${tn})`);
    const row = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    row.__reactProps$t = { step: { status: 2, case: sc, metadata: { toolCall: { name: tn } } } };
    const fb = up.readStepFiber(row);
    assert.equal(fb.actionKind, expected);
    assert.equal(fb.isActive, true);
    assert.equal(up.actionKindOf(row, fb), expected);
    assert.equal(up.stepStateOf(row, fb), 'active');
  }

  const waitRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow.__reactProps$t = { step: { status: 9, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  const waitFb = up.readStepFiber(waitRow);
  assert.equal(waitFb.isWaiting, true);
  assert.equal(waitFb.isError, false);
  assert.equal(up.stepStateOf(waitRow, waitFb), 'waiting');

  const waitRow2 = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow2.__reactProps$t = { step: { status: 'waiting', isWaiting: true, case: 'viewFile' } };
  assert.equal(up.readStepFiber(waitRow2).isWaiting, true);

  for (const errStep of [
    { status: 7, case: 'runCommand' },
    { status: 6, case: 'codeAction' },
    { status: 3, case: 'runCommand', error: 'boom' },
    { status: 'failed', case: 'viewFile' },
    { status: 'canceled', case: 'viewFile' },
  ]) {
    const errRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    errRow.__reactProps$t = { step: errStep };
    const errFb = up.readStepFiber(errRow);
    assert.equal(errFb.isError, true, `expected isError for ${JSON.stringify(errStep)}`);
    assert.equal(up.stepStateOf(errRow, errFb), 'error');
  }

  // 10-action mapping: board_post / board_read / timer / plan / agent split cleanly
  for (const [stepObj, expected, label] of [
    [{ status: 3, case: 'generic', step: { value: { name: 'post_message' } } }, 'board_post', 'post_message via step.value.name'],
    [{ status: 3, case: 'send_message' }, 'board_post', 'send_message'],
    [{ status: 3, case: 'readSwarmBoard', metadata: { toolCall: { name: 'read_board' } } }, 'board_read', 'readSwarmBoard'],
    [{ status: 3, case: 'manageSwarm', metadata: { toolCall: { name: 'swarm' } } }, 'agent', 'manageSwarm'],
    [{ status: 3, case: 'checkSwarmStatus' }, 'agent', 'checkSwarmStatus'],
    [{ status: 3, case: 'waitTimer', metadata: { toolCall: { name: 'schedule' } } }, 'timer', 'waitTimer'],
    [{ status: 3, case: 'timed' }, 'timer', 'timed'],
    [{ status: 3, case: 'swarm_wait' }, 'timer', 'swarm_wait'],
    [{ status: 3, case: 'sleep' }, 'timer', 'sleep'],
    [{ status: 3, case: 'cron' }, 'timer', 'cron'],
    [{ status: 3, case: 'generic', metadata: { toolCall: { name: 'update_steps' } } }, 'plan', 'update_steps'],
    [{ status: 3, case: 'generic', metadata: { toolCall: { name: 'update_focus' } } }, 'plan', 'update_focus'],
    [{ status: 3, case: 'generic', metadata: { toolCall: { name: 'ask_question' } } }, 'plan', 'ask_question'],
    [{ status: 3, case: 'generic', metadata: { toolCall: { name: 'read_resource' } } }, 'read', 'read_resource'],
  ]) {
    const r = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    r.__reactProps$t = { step: stepObj };
    const fb = up.readStepFiber(r);
    assert.equal(fb.actionKind, expected, `${label} must classify as ${expected}`);
    assert.equal(up.actionKindOf(r, fb), expected);
  }

  // 10-tier merge priority: edit > exec > browser > board_post > board_read > timer > plan > agent > search > read
  const grpCases = [
    [['viewFile', 'grepSearch', 'codeAction', 'viewFile'], 'edit'],
    [['viewFile', 'runCommand', 'board_post'], 'exec'],
    [['viewFile', 'browserSubagent', 'timer'], 'browser'],
    [['viewFile', 'read_board', 'post_message'], 'board_post'],
    [['viewFile', 'schedule', 'read_board'], 'board_read'],
    [['viewFile', 'update_focus', 'schedule'], 'timer'],
    [['viewFile', 'manageSwarm', 'update_steps'], 'plan'],
    [['viewFile', 'manageSwarm', 'viewFile'], 'agent'],
    [['viewFile', 'grepSearch', 'viewFile'], 'search'],
  ];
  for (const [cases, expected] of grpCases) {
    const g = new MiniEl('div', { 'data-testid': 'tool-group-collapsible' });
    g.__reactProps$g = { steps: cases.map((c) => ({ status: 3, case: c })) };
    assert.equal(up.readStepFiber(g).actionKind, expected, `group ${cases.join(',')} must merge to ${expected}`);
  }

  // Real host fiber shape: d=3 spreads gemini_coder.Step with inner exa.cortex_pb.CortexStepGeneric;
  // extractStepFromProps must NOT stop at inner proto and must read d=4 full envelope.
  const hostStepCases = [
    ['post_message', 'board_post'],
    ['schedule', 'timer'],
    ['read_board', 'board_read'],
    ['swarm', 'agent'],
    ['read_file', 'read'],
    ['edit_file', 'edit'],
    ['write_file', 'edit'],
    ['read_url_content', 'read'],
    ['manage_task', 'exec'],
    ['search_documents', 'search'],
    ['search_marketplace', 'search'],
    ['ask_question', 'plan'],
  ];
  for (const [toolName, expectedKind] of hostStepCases) {
    const el = new MiniEl('div', { 'data-step-index': '900' });
    el.__reactFiber$t = {
      memoizedProps: { className: 'row' },
      return: {
        memoizedProps: {
          $typeName: 'gemini_coder.Step',
          type: 132,
          status: 3,
          step: { $typeName: 'exa.cortex_pb.CortexStepGeneric', args: '{}', result: {} },
          metadata: null,
        },
        return: {
          memoizedProps: {
            step: {
              $typeName: 'gemini_coder.Step',
              type: 132,
              status: 3,
              step: { case: 'generic', value: { $typeName: 'exa.cortex_pb.CortexStepGeneric' } },
              metadata: { toolCall: { name: toolName } },
            },
          },
          return: null,
        },
      },
    };
    const fb = up.readStepFiber(el);
    assert.ok(fb, `${toolName} must resolve d=4 gemini_coder.Step`);
    assert.equal(fb.statusCode, 3, `${toolName} must recover statusCode=3`);
    assert.equal(fb.toolName, toolName);
    assert.equal(fb.actionKind, expectedKind, `${toolName} must classify as ${expectedKind}`);
  }
});

test('v2 motion: 6-shape 680ms M3E spring continuous glyphs (60fps/0ms freeze) and same-row wavy rail clamp/blur/0fps guards', () => {
  const sgJs = readDlc('borealis-swarm-glyphs.js');
  const wsCss = readDlc('borealis-styles-workspace.css');
  assert.equal(/Math\.min\(\s*160/.test(sgJs), false, 'swarm-glyphs.js must drop 160px wavy rail hard clamp');
  assert.ok(wsCss.includes('.ag-br-petal-morph-svg'));
  assert.ok(wsCss.includes('.v4-done-flower-svg'));
  assert.ok(wsCss.includes('.v4-wavy-rail'));
  assert.ok(wsCss.includes('flex:1 1 240px!important'), 'workspace.css must stretch active wavy rail to 240px basis');
  assert.ok(wsCss.includes('max-width:300px!important'), 'workspace.css must cap wavy rail at 300px');

  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(sgJs, ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sm = win.__agPrismBorealisModules.stepMorph;
  const pureExpected = ['Circle', 'Square', 'Clover4Leaf', 'Diamond', 'Cookie6Sided', 'Oval'];
  assert.deepEqual([...sm.PURE_PETAL_SHAPES], pureExpected);
  for (const g of Object.keys(sm.ACTION_MORPH_GROUPS)) {
    for (const sh of sm.ACTION_MORPH_GROUPS[g]) {
      assert.ok(pureExpected.includes(sh), `${g} must use approved 6-shape set, got ${sh}`);
      assert.equal(/Burst|Scallop|Clover8|Bun/i.test(sh), false, `${g} must exclude banned shape ${sh}`);
    }
  }
  assert.equal(sm.PETAL_BEAT_MS, 680);
  assert.ok(sm.m3eSpring(0.278) > 1.08);
  const fPeak = sm.sampleGroupFrame('explore', 278, 24, false);
  const fTail = sm.sampleGroupFrame('explore', 620, 24, false);
  const fNext = sm.sampleGroupFrame('explore', 700, 24, false);
  assert.equal(fTail.resting, false);
  assert.ok(fPeak.localProgress > 1.08);
  assert.equal(fNext.fromShape, 'Square');
  assert.ok(fNext.rotationDeg > fPeak.rotationDeg);

  const morph = sm.createMorphSvg(doc, 'explore', 16);
  assert.equal(morph.svg.className, 'ag-br-petal-morph-svg');
  assert.equal(morph.svg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(morph.svg.children.length, 1, 'solid morph SVG must not add center dot');
  assert.equal(morph.path.getAttribute('fill'), 'currentColor');
  assert.equal(morph.path.getAttribute('stroke'), 'none');
  assert.equal(morph.path.getAttribute('fill-opacity'), null, 'solid morph must drop fill-opacity');
  assert.equal(morph.path.getAttribute('stroke-width'), null, 'solid morph must drop stroke-width');
  assert.equal(morph.svg.querySelector('circle'), null, 'solid morph must drop center circle');

  const doneSvg = sm.createDonePetalSvg(doc);
  assert.equal(doneSvg.className, 'v4-done-flower-svg');
  assert.equal(doneSvg.getAttribute('width'), '15');
  assert.equal(doneSvg.getAttribute('height'), '15');
  assert.equal(doneSvg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(doneSvg.getAttribute('data-done-flower'), '4');
  assert.equal(doneSvg.children.length, 1, 'solid done petal must not add center dot');
  const donePath = doneSvg.querySelector('path');
  assert.equal(donePath.getAttribute('fill'), 'currentColor');
  assert.equal(donePath.getAttribute('stroke'), 'none');
  assert.equal(doneSvg.querySelector('circle'), null);
  assert.ok(wsCss.includes('--df-ink'), 'workspace.css must define --df-ink for done petal');
  assert.ok(wsCss.includes('.v4-done-flower-svg{width:15px;height:15px}'), 'workspace.css must size done petal to 15px');
  const cfJs = readDlc('borealis-conversation-fx.js');
  assert.ok(cfJs.includes("createMorphSvg(doc,'explore',16)"), 'thinking morph must mount at 16px');
  assert.ok(cfJs.includes("createMorphSvg(doc,'explore',15)"), 'todo morph must mount at 15px');
  assert.ok(cfJs.includes('createDonePetalSvg(d,15)'), 'done petal must mount at 15px');
  assert.ok(cfJs.includes('[data-testid="side-question-tab-conversation"]'), 'CV_SEL must include side-question-tab-conversation');

  const host = new MiniEl('span');
  host.appendChild(morph.svg);
  doc.body.appendChild(host);
  assert.equal(sm.register('row-1', host, morph.path, 'explore', doc, 24), true);
  assert.equal(sm.getDebugState(doc).targetFps, 60);

  const railWide = new MiniEl('div', {}, 'v4-wavy-rail');
  railWide.clientWidth = 360;
  const wSvg1 = new MiniEl('svg');
  const wAct1 = new MiniEl('path');
  const wTrk1 = new MiniEl('path');
  wSvg1.appendChild(wTrk1);
  wSvg1.appendChild(wAct1);
  railWide.appendChild(wSvg1);
  doc.body.appendChild(railWide);
  assert.equal(sm.registerWavy('w-wide', railWide, wSvg1, wAct1, wTrk1, doc), true);
  assert.equal(wSvg1.getAttribute('width'), '300');
  assert.equal(wSvg1.getAttribute('height'), '12');
  assert.equal(wSvg1.getAttribute('viewBox'), '0 -2.5 300 12');
  assert.equal(railWide.getAttribute('data-active'), 'true');

  const railNarrow = new MiniEl('div', {}, 'v4-wavy-rail');
  railNarrow.clientWidth = 24;
  const wSvg2 = new MiniEl('svg');
  const wAct2 = new MiniEl('path');
  wSvg2.appendChild(wAct2);
  railNarrow.appendChild(wSvg2);
  doc.body.appendChild(railNarrow);
  assert.equal(sm.registerWavy('w-narrow', railNarrow, wSvg2, wAct2, null, doc), true);
  assert.equal(wSvg2.getAttribute('width'), '48');
  assert.equal(wSvg2.getAttribute('height'), '12');
  assert.equal(wSvg2.getAttribute('viewBox'), '0 -2.5 48 12');

  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 24);
  assert.equal(railWide.getAttribute('data-active'), 'false');
  assert.equal(railNarrow.getAttribute('data-active'), 'false');

  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  doc.documentElement.setAttribute('data-ag-borealis-motion', 'off');
  sm.syncMotion();
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  assert.equal(railWide.getAttribute('data-active'), 'false');

  doc.documentElement.removeAttribute('data-ag-borealis-motion');
  sm.destroy();
});

test('v2 motion: conversation-fx 13 solid monochrome <mask> sculpts, unique agsc-*-m ids, 0 legacy clip/sc-b, active->done same-node reuse', () => {
  const cfJs = readDlc('borealis-conversation-fx.js');
  const moCss = readDlc('borealis-styles-motion.css');
  assert.equal(/createThinkingTheater|runRaf/.test(cfJs), false, 'conversation-fx.js must drop legacy theater rAF');
  assert.equal(/TOOL_ICONS/.test(cfJs), false, 'conversation-fx.js must drop legacy TOOL_ICONS reference');
  assert.equal(/clipPath|\.sc-b\b|\.sc-ix(?:-fill)?\b|\.sc-fg\b/.test(cfJs), false, 'conversation-fx.js must drop dual-layer clipPath/sc-b/sc-ix/sc-fg');
  assert.equal(/clipPath|\.sc-b\b|\.sc-ix(?:-fill)?\b|\.sc-fg\b/.test(moCss), false, 'motion.css must drop dual-layer clipPath/sc-b/sc-ix/sc-fg');
  for (const tok of ['.ag-br-sculpt-svg', '.sc-a', '.sc-m', '.sc-d', '.sc-p', 'data-step-action', 'data-step-phase']) {
    assert.ok(moCss.includes(tok), `motion.css must define ${tok}`);
  }

  const doc = makeMiniDoc();
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const actionDefs = [
    ['viewFile', 'read_file', 'read'],
    ['grepSearch', 'grep_search', 'search'],
    ['codeAction', 'edit_file', 'edit'],
    ['runCommand', 'run_command', 'exec'],
    ['browserSubagent', 'browser_open', 'browser'],
    ['generic', 'post_message', 'board_post'],
    ['generic', 'read_board', 'board_read'],
    ['generic', 'schedule', 'timer'],
    ['generic', 'update_steps', 'plan'],
    ['mcpTool', 'mcp_server_tool', 'agent'],
  ];
  const rowsByKind = new Map();
  for (const [sc, tn, kind] of actionDefs) {
    const row = new MiniEl('div', { 'data-testid': 'tool-call-row' });
    row.__reactProps$t = { step: { status: 2, case: sc, metadata: { toolCall: { name: tn } } } };
    cv.appendChild(row);
    rowsByKind.set(kind, row);
  }
  const waitRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  waitRow.__reactProps$t = { step: { status: 9, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  const matChev = new MiniEl('svg', { viewBox: '0 -960 960 960', class: 'ml-1 h-3.5 w-3.5 shrink-0' });
  matChev.appendChild(new MiniEl('path', { d: 'M517.85-480L354.92-642.92q-8' }));
  waitRow.appendChild(matChev);
  cv.appendChild(waitRow);
  const errRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  errRow.__reactProps$t = { step: { status: 7, case: 'runCommand', metadata: { toolCall: { name: 'run_command' } } } };
  cv.appendChild(errRow);

  const card = new MiniEl('div', { 'data-testid': 'changed-files-card' });
  const acceptBtn = new MiniEl('button', { 'data-diff-action': 'accept' });
  card.appendChild(acceptBtn);
  cv.appendChild(card);
  doc.body.appendChild(cv);

  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });
  vm.runInContext(cfJs, ctx, { filename: 'borealis-conversation-fx.js' });

  const fx = win.__agPrismBorealisModules.createConversationFxController(doc, {});
  fx.sync('dark', false);
  for (const fn of doc._listeners.get('click') || []) fn({ target: acceptBtn });

  const seal = cv.querySelector('[data-testid="borealis-approval-seal"]');
  assert.ok(seal, 'accept click must render borealis-approval-seal');

  const allSvgs = cv.querySelectorAll('.ag-br-sculpt-svg');
  assert.equal(allSvgs.length, 13, 'expected 10 actions + waiting + error + approval-confirmed sculptures');
  const seenIds = new Set();
  const seenKinds = new Set();
  for (const svg of allSvgs) {
    assert.equal(svg.getAttribute('viewBox'), '0 0 64 64');
    assert.equal(svg.getAttribute('data-sculpt'), 'ceramic');
    seenKinds.add(svg.getAttribute('data-sculpt-kind'));
    assert.equal(svg.querySelectorAll('clipPath').length, 0, `${svg.getAttribute('data-sculpt-kind')} must not emit clipPath`);
    assert.equal(svg.querySelectorAll('.sc-b,.sc-ix-fill,.sc-fg').length, 0, `${svg.getAttribute('data-sculpt-kind')} must not emit legacy dual-layer nodes`);
    assert.ok(svg.querySelector('.sc-a'), `${svg.getAttribute('data-sculpt-kind')} must render solid .sc-a silhouette`);
    for (const defEl of svg.querySelectorAll('mask')) {
      const id = defEl.getAttribute('id');
      assert.ok(id && /^agsc-\d+-m$/.test(id), `unexpected mask id ${id}`);
      assert.equal(seenIds.has(id), false, `duplicate mask id ${id}`);
      seenIds.add(id);
    }
  }
  for (const k of ['read', 'search', 'edit', 'exec', 'browser', 'board_post', 'board_read', 'timer', 'plan', 'agent', 'waiting', 'error', 'approval-confirmed']) {
    assert.ok(seenKinds.has(k), `missing sculpture kind ${k}`);
  }
  assert.ok(rowsByKind.get('plan').querySelector('mask'), 'plan clipboard must cut out details via <mask>');
  assert.ok(rowsByKind.get('timer').querySelector('mask').querySelector('.sc-m'), 'timer must animate long hand .sc-m inside <mask>');
  assert.ok(rowsByKind.get('edit').querySelector('.sc-p'), 'edit pencil must include companion stroke .sc-p');
  assert.ok(rowsByKind.get('agent').querySelector('.sc-p'), 'agent sparkle must include companion star .sc-p');
  assert.equal(rowsByKind.get('board_read').querySelector('mask').querySelectorAll('.sc-d').length, 3, 'board_read must cut 3 waving dots inside <mask>');

  const sealMask = seal.querySelector('.ag-br-sculpt-svg').querySelector('mask');
  assert.ok(sealMask, 'approval seal must cut out checkmark via <mask>');
  const sealCut = sealMask.querySelector('path');
  assert.ok(sealCut && sealCut.getAttribute('fill') === 'none', 'approval seal mask checkmark path must set fill="none"');
  assert.equal(matChev.getAttribute('data-ag-br-orig-icon-hidden'), null, 'Material Symbols 960 chevron must not be hidden');
  assert.notEqual(matChev.style.display, 'none', 'Material Symbols 960 chevron must stay visible');

  const activeSvgs = new Map();
  for (const [kind, row] of rowsByKind.entries()) {
    const wrap = row.querySelector('.ag-br-tool-icon');
    assert.equal(wrap.getAttribute('data-step-action'), kind);
    assert.equal(wrap.getAttribute('data-step-phase'), 'active');
    activeSvgs.set(kind, wrap.querySelector('.ag-br-sculpt-svg'));
    row.__reactProps$t.step.status = 3;
  }

  fx.sync('dark', false);
  for (const [kind, row] of rowsByKind.entries()) {
    const wrap = row.querySelector('.ag-br-tool-icon');
    assert.equal(wrap.getAttribute('data-step-action'), kind);
    assert.equal(wrap.getAttribute('data-step-phase'), 'done');
    assert.equal(wrap.querySelector('.ag-br-sculpt-svg'), activeSvgs.get(kind), `${kind} active->done must reuse same <svg>`);
  }

  fx.destroy();
  assert.equal((doc._listeners.get('click') || []).length, 0);
});

test('v2 motion: scroll-bottom steady disc + dual 64x64 organic halo plate toggles data-ag-br-sb-halo and drops immediately to 0fps', () => {
  for (const cssFile of ['borealis-styles-motion.css', 'borealis-styles-living.css']) {
    const lines = readDlc(cssFile).split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].includes('.agy-scroll-bottom')) {
        assert.equal(/\btransform\s*:/i.test(lines[i]), false, `${cssFile}:${i + 1} must not declare transform on .agy-scroll-bottom`);
      }
    }
  }

  const clock = { now: 0 };
  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, clock);
  vm.runInContext(readDlc('engines/borealis-kit-status.bundle.js'), ctx, { filename: 'borealis-kit-status.bundle.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const sm = win.__agPrismBorealisModules.stepMorph;
  assert.deepEqual([...sm.SB_SHAPES_B], ['Pentagon', 'Cookie6Sided', 'Oval', 'Clover4Leaf', 'Pill']);
  assert.deepEqual([...sm.SB_SHAPES_A], ['Clover4Leaf', 'Oval', 'Pentagon', 'Square', 'Cookie6Sided']);

  const btn = new MiniEl('button', {}, 'agy-scroll-bottom');
  const origMatches = btn.matches.bind(btn);
  btn.matches = (sel) => (sel === ':focus-visible' ? true : origMatches(sel));
  const nativeArrow = new MiniEl('svg');
  btn.appendChild(nativeArrow);
  doc.body.appendChild(btn);

  assert.equal(sm.syncScrollBottom(btn, doc), true);
  assert.equal(btn.getAttribute('data-ag-br-sb-morph'), '1');
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0', 'rest state must keep halo tucked');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  assert.equal(btn.children.length, 3, 'scroll-bottom must layer [plate, disc, arrow]');
  const plate = btn.children[0];
  const disc = btn.children[1];
  assert.equal(plate.className, 'ag-br-sb-morph-plate');
  assert.equal(plate.getAttribute('viewBox'), '0 0 64 64');
  assert.equal(plate.children.length, 2, 'plate must contain back and front organic halo paths');
  const pathB = plate.children[0];
  const pathA = plate.children[1];
  assert.equal(pathB.className, 'ag-br-sb-halo-b');
  assert.equal(pathA.className, 'ag-br-sb-halo-a');
  assert.equal(disc.className, 'ag-br-sb-disc');
  assert.equal(btn.children[2], nativeArrow);
  const initB = pathB.getAttribute('d');
  const initA = pathA.getAttribute('d');
  assert.ok(initB && initB.length > 8 && initA && initA.length > 8);

  doc.documentElement.setAttribute('data-ag-cs-stream-active', '1');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).scrollBottomCount, 1);
  assert.equal(sm.getDebugState(doc).rafActive, true);

  clock.now = 100;
  assert.equal(sm.stepFrame(clock.now), true);
  clock.now = 800;
  assert.equal(sm.stepFrame(clock.now), true);
  assert.notEqual(pathB.getAttribute('d'), initB, 'back halo must morph');
  assert.notEqual(pathA.getAttribute('d'), initA, 'front halo must morph');
  const trB = String(pathB.getAttribute('transform') || '');
  const trA = String(pathA.getAttribute('transform') || '');
  assert.ok(trB.includes('translate(') && trB.includes('rotate('), `back halo transform unexpected: ${trB}`);
  assert.ok(trA.includes('translate(') && trA.includes('rotate('), `front halo transform unexpected: ${trA}`);
  assert.notEqual(trB, trA, 'dual halo layers must counter-rotate/drift out of phase');

  // Hover immediately hides halo and drops to 0fps
  for (const fn of btn._listeners.get('pointerenter') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  for (const fn of btn._listeners.get('pointerleave') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // Focus-visible immediately hides halo and drops to 0fps
  for (const fn of btn._listeners.get('focusin') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  for (const fn of btn._listeners.get('focusout') || []) fn();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // win-blur immediately hides halo and drops to 0fps
  doc.documentElement.setAttribute('data-ag-cs-win-blur', '1');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  doc.documentElement.removeAttribute('data-ag-cs-win-blur');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '1');
  assert.equal(sm.getDebugState(doc).rafActive, true);

  // Stream end immediately hides halo and drops to 0fps
  doc.documentElement.removeAttribute('data-ag-cs-stream-active');
  sm.syncMotion();
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), '0');
  assert.equal(sm.getDebugState(doc).targetFps, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);

  sm.destroy();
  assert.equal(btn.getAttribute('data-ag-br-sb-morph'), null);
  assert.equal(btn.getAttribute('data-ag-br-sb-halo'), null);
  assert.equal(btn.querySelector('.ag-br-sb-morph-plate'), null);
  assert.equal(btn.querySelector('.ag-br-sb-disc'), null);
  for (const ev of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
    assert.equal((btn._listeners.get(ev) || []).length, 0, `destroy() must detach ${ev}`);
  }
  assert.equal(sm.getDebugState(doc).scrollBottomCount, 0);
  assert.equal(sm.getDebugState(doc).rafActive, false);
  assert.equal(sm.getDebugState(doc).targetFps, 0);
});

test('v2 motion: official Redux trajectorySummaries strictly separates Swarm vs plain subagents and keeps Material roles', () => {
  const doc = makeMiniDoc();
  const { win, ctx } = makeRuntime(doc, { now: 0 });
  vm.runInContext(readDlc('borealis-user-profile.js'), ctx, { filename: 'borealis-user-profile.js' });
  vm.runInContext(readDlc('borealis-swarm-glyphs.js'), ctx, { filename: 'borealis-swarm-glyphs.js' });

  const mods = win.__agPrismBorealisModules;
  const sg = mods.swarmGlyphs;
  const up = mods.userProfile;

  // Wire mock Redux store onto doc root with exact official Antigravity schema
  const summaries = {
    'cid-coord': { status: 2, trajectoryMetadata: { subagentSpec: { typeName: 'self', role: 'Coordinator' } } },
    'cid-worker': { status: 2, trajectoryMetadata: { subagentSpec: { typeName: 'worker', role: 'Swarm Worker (perf-helium)' } } },
    'cid-self': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'self', role: 'NB3 craft ops scout final' } } },
    'cid-research': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'research', role: 'worker scout' } } },
    'cid-image': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'image-generator', role: 'Borealis poster' } } },
    'cid-browser': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'browser', role: 'QA browser' } } },
    'cid-colab': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'colab_ops_engineer', role: 'Colab ops' } } },
    'cid-dc': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'DeepCoder', role: 'Coder' } } },
    'cid-dciw': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: 'DeepCoderImprovementWorker', role: 'Refactor' } } },
    'cid-empty': { status: 3, trajectoryMetadata: { subagentSpec: { typeName: '', role: 'plain helper' } } },
  };
  const rootEl = new MiniEl('div', { id: 'root' });
  rootEl.__reactFiber$r = {
    memoizedProps: {
      store: {
        getState: () => ({
          trajectorySummaries: {
            summaries,
            indexes: { coordinator: { 'cid-coord': true } },
          },
        }),
      },
    },
    return: null,
  };
  doc.body.appendChild(rootEl);

  const mkSub = (cid, text, tid = 'subagent-node', cls = '') => {
    const el = new MiniEl('div', { 'data-testid': tid, 'data-cascade-id': cid }, cls);
    el.ownerDocument = doc;
    el.textContent = text;
    return el;
  };

  assert.equal(sg.classifyMemberKind(mkSub('cid-coord', 'Coordinator')), 'coordinator');
  assert.equal(sg.classifyMemberKind(mkSub('cid-worker', 'Swarm Worker (perf-helium)')), 'worker');
  assert.equal(sg.classifyMemberKind(mkSub('cid-worker', 'ws-craft', 'subagent-call-row', 'group/agent-ref')), 'worker');

  for (const [cid, txt] of [
    ['cid-self', 'NB3 craft ops monitor'],
    ['cid-research', 'worker scout'],
    ['cid-image', 'Borealis poster'],
    ['cid-browser', 'QA browser'],
    ['cid-colab', 'Colab ops'],
    ['cid-dc', 'DeepCoder'],
    ['cid-dciw', 'DeepCoderImprovementWorker'],
    ['cid-empty', 'plain helper'],
  ]) {
    assert.equal(sg.classifyMemberKind(mkSub(cid, txt)), 'subagent', `${cid} must NOT be misclassified as Swarm worker`);
  }

  // Fallback without Redux summary only matches explicit Swarm Worker (...) or coordinator/orchestrator
  const noSumWorker = new MiniEl('div', { 'data-testid': 'subagent-node' });
  noSumWorker.textContent = 'Swarm Worker (native-craft)';
  assert.equal(sg.classifyMemberKind(noSumWorker), 'worker');
  const noSumPlain = new MiniEl('div', { 'data-testid': 'subagent-node' });
  noSumPlain.textContent = 'alpha ops monitor';
  assert.equal(sg.classifyMemberKind(noSumPlain), 'subagent');

  // Role keyword verification (English + Chinese)
  assert.equal(sg.resolveSubagentRole('image-generator'), 'image');
  assert.equal(sg.resolveSubagentRole('research'), 'research');
  assert.equal(sg.resolveSubagentRole('browser'), 'browser');
  assert.equal(sg.resolveSubagentRole('DeepCoder'), 'coder');
  assert.equal(sg.resolveSubagentRole('v5-blind-judge'), 'review');
  assert.equal(sg.resolveSubagentRole('self'), 'self');
  assert.equal(sg.resolveSubagentRole('\u8c03\u7814'), 'research');
  assert.equal(sg.resolveSubagentRole('\u6d4f\u89c8\u5668'), 'browser');
  assert.equal(sg.resolveSubagentRole('\u7f16\u7801'), 'coder');
  assert.equal(sg.resolveSubagentRole('\u5ba1\u8ba1'), 'review');
  assert.equal(sg.resolveSubagentRole('\u751f\u56fe'), 'image');

  // collectActionRows must yield .group/agent-ref and subagent launch rows to session-masthead.js
  const cv = new MiniEl('div', { 'data-testid': 'conversation-view' });
  const toolRow = new MiniEl('div', { 'data-testid': 'tool-call-row' });
  const wRef = mkSub('cid-worker', 'Swarm Worker (ws-craft)', 'subagent-call-row', 'group/agent-ref');
  const launchRow = new MiniEl('div', { 'data-testid': 'subagent-launch-row' });
  cv.appendChild(toolRow);
  cv.appendChild(wRef);
  cv.appendChild(launchRow);
  doc.body.appendChild(cv);
  const collected = up.collectActionRows([cv]);
  assert.equal(collected.includes(toolRow), true);
  assert.equal(collected.includes(wRef), false, 'collectActionRows must not grab .group/agent-ref');
  assert.equal(collected.includes(launchRow), false, 'collectActionRows must yield subagent launch rows');

  // session-masthead.js contract checks
  const smJs = readDlc('borealis-session-masthead.js');
  assert.ok(smJs.includes('.group\\\\/agent-ref'), 'session-masthead must watch .group/agent-ref');
  assert.ok(smJs.includes("pk&&pk!=='subagent'?pk:(sg?sg.classifyMemberKind(n)"), 'session-masthead must allow subagent->worker/coordinator upgrade');
  assert.ok(smJs.includes('sg.resolveSubagentRole(') && smJs.includes(',n):'), 'session-masthead must pass node as 2nd arg to resolveSubagentRole');
});

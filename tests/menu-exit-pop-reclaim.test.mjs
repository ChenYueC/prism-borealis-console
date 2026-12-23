import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOTION_CSS_PATH = path.join(ROOT_DIR, 'prism-dlc', 'borealis-styles-motion.css');
const BUS_JS_PATH = path.join(ROOT_DIR, 'prism-dlc', 'borealis-bus-router.js');

const motionCss = () => fs.readFileSync(MOTION_CSS_PATH, 'utf8');
const busJs = () => fs.readFileSync(BUS_JS_PATH, 'utf8');

function splitPopBlocks(css) {
  const popParts = [];
  let core = '';
  let pos = 0;
  const startMark = '/*!@BR_POP_S*/';
  const endMark = '/*!@BR_POP_E*/';
  while (pos < css.length) {
    const i0 = css.indexOf(startMark, pos);
    if (i0 < 0) {
      core += css.slice(pos);
      break;
    }
    core += css.slice(pos, i0);
    const i1 = css.indexOf(endMark, i0 + startMark.length);
    assert.ok(i1 > i0, 'unbalanced /*!@BR_POP_S*/ block');
    popParts.push(css.slice(i0 + startMark.length, i1));
    pos = i1 + endMark.length;
  }
  return { core, pop: popParts.join('\n') };
}

test('#22: exit keyframes and [data-ending-style] rules stay outside lazy BR_POP blocks', () => {
  const css = motionCss();
  const { core, pop } = splitPopBlocks(css);

  for (const kf of ['@keyframes ag-br-m-ov-out', '@keyframes ag-br-m-dlg-out', '@keyframes ag-br-m-tip-out']) {
    assert.ok(core.includes(kf), `${kf} must stay in core CSS so pop-style disable never aborts or replays exits`);
    assert.ok(!pop.includes(kf), `${kf} must not remain inside BR_POP lazy block`);
  }

  for (const sel of [
    '[role="menu"][data-ending-style]',
    '[role="menu"][data-state="closed"]',
    '[role="listbox"][data-ending-style]',
    '[data-base-ui-popup][data-ending-style]',
    '[role="tooltip"][data-ending-style]',
  ]) {
    assert.ok(core.includes(sel), `${sel} exit rule must stay in core CSS`);
    assert.ok(!pop.includes(sel), `${sel} exit rule must not be inside BR_POP lazy block`);
  }

  // Enter animations remain in lazy BR_POP
  assert.ok(pop.includes('@keyframes ag-br-m-ov-in'), 'enter keyframe stays in BR_POP');
  assert.ok(pop.includes('animation:ag-br-m-ov-in'), 'enter rule stays in BR_POP');
});

test('#22: bus-router defers pop-style reclaim while closing popup has running exit animation', () => {
  const timers = new Map();
  let nextTid = 1;
  let now = 1000;
  let animState = 'running';

  const popStyleEl = { id: 'ag-prism-borealis-pop-style', disabled: false, textContent: '', remove() {} };
  const baseStyleEl = { id: 'ag-prism-theme-pack-css', disabled: false, textContent: '' };
  const byId = new Map([
    [popStyleEl.id, popStyleEl],
    [baseStyleEl.id, baseStyleEl],
  ]);

  const endingMenu = {
    nodeType: 1,
    isConnected: true,
    getAttribute(k) {
      if (k === 'role') return 'menu';
      if (k === 'data-closed' || k === 'data-ending-style') return '';
      return null;
    },
    hasAttribute(k) { return k === 'data-closed' || k === 'data-ending-style'; },
    getAnimations() { return animState ? [{ playState: animState }] : []; },
  };

  const doc = {
    documentElement: {
      nodeType: 1,
      getAttribute: () => null,
      setAttribute() {},
      removeAttribute() {},
    },
    head: {
      appendChild(el) { byId.set(el.id, el); return el; },
    },
    body: { nodeType: 1 },
    createElement(tag) {
      return { tagName: String(tag).toUpperCase(), id: '', disabled: false, textContent: '', setAttribute() {}, remove() { byId.delete(this.id); } };
    },
    getElementById(id) { return byId.get(id) || null; },
    querySelector: () => null,
    querySelectorAll(sel) {
      if (sel.includes('[role="menu"][data-ending-style]')) return [endingMenu];
      return [];
    },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };

  const sandbox = {
    Date: { now: () => now },
    performance: { now: () => now },
    setTimeout(fn, ms) {
      const id = nextTid++;
      timers.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(busJs(), sandbox, { filename: 'borealis-bus-router.js' });
  const router = sandbox.__agPrismBorealisModules.createBusRouter(doc);
  router.applySheets(doc, baseStyleEl, '/*core*/\n/*@BR_POP_S*/.x{color:red}/*@BR_POP_E*/');
  const mountedPop = byId.get('ag-prism-borealis-pop-style');
  assert.ok(mountedPop, 'pop style sheet should be mounted');

  // While exit animation is running, syncSheets must keep pop-style enabled and queue follow-up reclaim
  router.syncSheets(doc, false);
  assert.equal(mountedPop.disabled, false, 'pop-style must stay enabled while exit animation is running');
  assert.ok(timers.size >= 1, 'follow-up reclaim timer should be scheduled');

  // Once the exit animation finishes, the scheduled follow-up reclaim disables pop-style cleanly
  animState = 'finished';
  now += 250;
  for (const [id, entry] of [...timers]) {
    if (entry.at <= now) {
      timers.delete(id);
      entry.fn();
    }
  }
  assert.equal(mountedPop.disabled, true, 'pop-style should be reclaimed after exit animation finishes');

  router.destroy();
});

test('#22: modified files satisfy size budget, pure ASCII CSS, zero :has(, and LF encoding', () => {
  for (const filePath of [MOTION_CSS_PATH, BUS_JS_PATH]) {
    const buf = fs.readFileSync(filePath);
    assert.ok(buf.length <= 40960, `${path.basename(filePath)} exceeds 40,960 B (${buf.length} B)`);
    assert.ok(!(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf), 'UTF-8 BOM forbidden');
    const txt = buf.toString('utf8');
    assert.ok(!/\r\n/.test(txt), 'CRLF forbidden');
    if (filePath.endsWith('.css')) {
      assert.ok(!/[^\x00-\x7f]/.test(txt), 'CSS must be pure ASCII');
      assert.ok(!/:has\(/.test(txt), 'CSS must have 0 :has(');
    }
  }
});

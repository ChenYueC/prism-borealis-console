import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { createRuntimeEnv } from './home-runtime-fixture.mjs';
import { compact } from '../build/compact.mjs';
import { candidate, emit } from '../build/candidate.mjs';

const signed = new URL('../prism-dlc/', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL('dlc.manifest.json', signed)));
const { files, plan } = candidate();

test('two offline builds reproduce every byte, signable inventory and entry order', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'br-rebuild-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const output = path.join(tmp, 'prism-dlc');
  const approvedBytes = JSON.parse(fs.readFileSync(new URL('../build/review.json', import.meta.url)));
  assert.deepEqual(plan, approvedBytes, 'source differs from review inventory, inspect build before --record');
  assert.deepEqual(emit(tmp), plan);
  const snapshot = () => [...files.keys()].map(rel => fs.readFileSync(path.join(output, rel)));
  const first = snapshot();
  assert.deepEqual(first, [...files.values()]);
  emit(tmp);
  assert.deepEqual(first, snapshot());
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp, 'signing-plan.json'))), plan);
  assert.equal(fs.existsSync(path.join(output, 'dlc.manifest.json')), false);
  assert.ok(files.size <= 128);
  assert.deepEqual(plan.entry.engines, manifest.entry.engines);
  assert.deepEqual(plan.entry.scripts.filter(file => manifest.entry.scripts.includes(file)), manifest.entry.scripts);
  for (const [key, styles] of Object.entries(manifest.entry.styles)) {
    const original = Buffer.concat(styles.map(f => fs.readFileSync(new URL(f, signed))));
    assert.deepEqual(Buffer.concat(plan.entry.styles[key].map(f => files.get(f))), original);
  }
  let selectors = 0;
  for (const [rel, bytes] of files) {
    if (!/\.(js|css)$/.test(rel)) continue;
    const text = bytes.toString('utf8');
    assert.ok(bytes.equals(Buffer.from(text)) && !/^\uFEFF|\r/.test(text), rel);
    if (rel.startsWith('engines/')) assert.equal(plan.hashes[rel], manifest.integrity.files[rel]);
    else assert.ok(bytes.length <= 40960, rel);
    if (rel.endsWith('.js')) {
      assert.doesNotMatch(text, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval|new\s+Function)\b/, rel);
      execFileSync(process.execPath, ['--check', path.join(output, rel)]);
    } else {
      assert.doesNotMatch(text, /[^\x00-\x7f]|:has\s*\(|backdrop-filter\s*:(?!\s*none\b)/i, rel);
      const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
      selectors += (css.match(/(?:^|[\s,>+~(])\*(?!\s*\.?\d)(?=\s*[,{.):>+~#\[])/gm) || []).length;
      for (const tag of ['HOME', 'WS', 'SET', 'AUX', 'POP']) {
        assert.equal(text.split('@BR_' + tag + '_S').length, text.split('@BR_' + tag + '_E').length);
      }
    }
  }
  assert.ok(selectors <= 4);
  assert.ok(plan.budget.jsBytes <= plan.budget.limit);
  assert.ok(plan.budget.estimatedPayloadBytes <= plan.budget.limit);
  assert.deepEqual(plan.blockers, []);
  assert.equal(plan.engineWarnings.length, plan.entry.engines.length);
  assert.ok(plan.budget.rawBytes <= 2220748, 'must not grow past signed baseline');
});

test('candidate registers the same public module surface and keeps WebGL lazy', () => {
  function boot(scripts, read) {
    const context = vm.createContext({});
    context.window = context;
    for (const file of [...manifest.entry.engines, ...scripts]) {
      vm.runInContext(read(file).toString(), context, { filename: file });
    }
    for (const name of ['Orb', 'Props3D']) {
      assert.equal(typeof Object.getOwnPropertyDescriptor(context, '__agPrismBorealis' + name + 'Engine').get, 'function');
    }
    return {
      modules: Object.keys(context.__agPrismBorealisModules).filter(k => !k.endsWith('Unit')).sort(),
      pack: Object.keys(context.__agPrismThemePack).sort(),
    };
  }
  assert.deepEqual(boot(plan.entry.scripts, f => files.get(f)),
    boot(manifest.entry.scripts, f => fs.readFileSync(new URL(f, signed))));
});

test('Home releases partially configured engines and ignores late ready after replacing the orb', () => {
  const { win, doc, MiniNode, flushTimers, stepRaf } = createRuntimeEnv();
  const disposed = [];
  const ready = [];
  let paints = 0;
  win.__agPrismBorealisFluidEngine = { createFluidBackdrop: () => ({
    setPalette() { throw new Error('palette'); },
    destroy() { disposed.push('fluid'); },
  }) };
  win.__agPrismBorealisProps3DEngine = { createProps3DStage: () => ({
    setSafeLeftInset() { throw new Error('layout'); },
    destroy() { disposed.push('props'); },
  }) };
  win.__agPrismBorealisOrbEngine = { createBorealisOrbHost(opts) {
    const orb = {
      setBgHex() { paints++; }, setReducedMotion() {}, paintNow() {}, destroy() {},
      getDrawCount: () => 1, isReady: () => true, getSkin: () => 'classic',
    };
    ready.push(() => opts.onReady(orb));
    return orb;
  } };
  for (const name of ['home-popovers', 'home-theater', 'home-living', 'home-orb-lite', 'home-stage']) {
    for (const rel of plan.groups['borealis-' + name + '.js']) {
      vm.runInNewContext(files.get(rel).toString(), win, { filename: rel });
    }
  }
  const home = new MiniNode('div');
  home.className = 'agy-home';
  doc.body.appendChild(home);
  const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'velvet3d' });
  stage.syncVisibility();
  flushTimers(400);
  stepRaf(20);
  assert.deepEqual(disposed.sort(), ['fluid', 'props']);
  stage.setOrbMode('static');
  stage.setOrbMode('velvet3d');
  assert.equal(ready.length, 2);
  const before = paints;
  ready[0]();
  assert.equal(paints, before);
  ready[1]();
  assert.ok(paints > before);
  stage.destroy();
});

test('missing model context forwards one host click, never after destroy', () => {
  const { win, doc, MiniNode, winBus, flushTimers } = createRuntimeEnv();
  vm.runInNewContext(files.get('borealis-model-picker.js').toString(), win);
  const trigger = new MiniNode('button');
  trigger.setAttribute('data-testid', 'model-selector-trigger');
  doc.body.appendChild(trigger);
  let clicks = 0;
  trigger.click = () => { clicks++; };
  const picker = win.__agPrismBorealisModules.createModelPickerController();
  const press = () => winBus.dispatch('keydown', { key: 'Enter', target: trigger });
  press();
  flushTimers(1);
  assert.equal(clicks, 1);
  press();
  picker.destroy();
  flushTimers(1);
  assert.equal(clicks, 1);
});

test('offline folding preserves strings, adjacent operators and line-sensitive returns', () => {
  const input = "(() => {\n const msg = 'x   y';\n let n = 2;\n const k = n + ++n;\n return [msg,k,/a  b/.source];\n})()";
  assert.equal(JSON.stringify(vm.runInNewContext(compact(input))), JSON.stringify(vm.runInNewContext(input)));
  assert.throws(() => compact('const x = `one\n two`;'), /single-line/);
  assert.equal(vm.runInNewContext(compact('(() => {\nreturn\n 7;\n})()')), undefined);
});

test('destroy cancels transient animation frames, classes and the pending view transition observer', async () => {
  const { win, doc, MiniNode, rafs, timers } = createRuntimeEnv();
  for (const name of ['celebrate-fx', 'client']) {
    for (const rel of plan.groups['borealis-' + name + '.js']) {
      vm.runInNewContext(files.get(rel).toString(), win, { filename: rel });
    }
  }
  const moments = win.__agPrismBorealisModules.celebrateFx.create({ doc, root: win });
  const el = new MiniNode('div');
  doc.body.appendChild(el);
  moments.triggerMoment('complete', el);
  assert.ok(el.classList.contains('ag-br-lv-flower-bloom'));
  moments.triggerMoment('complete', el);
  assert.ok(rafs.size > 0);
  moments.destroy();
  assert.equal(rafs.size, 0);
  assert.ok(!el.classList.contains('ag-br-lv-flower-bloom'));

  const observers = new Set();
  win.MutationObserver = class {
    observe() { observers.add(this); }
    disconnect() { observers.delete(this); }
  };
  let finished;
  doc.startViewTransition = run => ({ finished: finished = run() });
  const pack = win.__agPrismThemePack;
  pack.init({ themeId: 'borealis', cssText: 'html{}' });
  const before = observers.size;
  win.__agBrAnchorReveal(null, () => new Promise(() => {}));
  assert.ok(observers.size > before);
  pack.destroy();
  await finished;
  assert.equal(observers.size, 0);
  assert.equal(timers.size, 0);
});

test('100 synthetic Home round trips release per-instance subscriptions and scheduled work', () => {
  const { win, doc, MiniNode, rafs, timers, intervals, winBus, flushTimers, stepRaf } = createRuntimeEnv();
  const owner = new MiniNode('div');
  owner.className = 'agy-home';
  doc.body.appendChild(owner);
  for (const name of ['home-popovers', 'home-theater', 'home-living', 'home-orb-lite', 'home-stage']) {
    for (const rel of plan.groups['borealis-' + name + '.js']) {
      vm.runInNewContext(files.get(rel).toString(), win, { filename: rel });
    }
  }
  const snapshot = () => [winBus.count(), doc._bus.count(), timers.size, intervals.size, rafs.size];
  const before = snapshot();
  const presets = ['terracotta', 'lilac_mint', 'porcelain', 'deep_night'];
  for (let i = 0; i < 100; i++) {
    const stage = win.__agPrismBorealisModules.homeStage.createHomeStageController(doc, { initialOrbMode: 'static' });
    stage.syncVisibility();
    flushTimers(400);
    stepRaf(17);
    stage.syncStudio(i % 2 ? 'light' : 'dark', presets[Math.floor(i / 2) % 4]);
    stage.destroy();
    stage.destroy();
    assert.deepEqual(snapshot(), before, 'residual work on cycle ' + i);
  }
});

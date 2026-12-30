import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { candidate } from './candidate.mjs';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const root = path.resolve(import.meta.dirname, '..');
const times = [0, 80, 160, 320, 480, 680];

function sample(files, scripts) {
  const win = vm.createContext({});
  win.window = win;
  const wanted = ['home-stats', 'home-popovers', 'swarm-drawing', 'swarm-glyphs'];
  const modules = scripts.filter(name => wanted.some(part => name === 'borealis-' + part + '.js'));
  for (const rel of ['engines/borealis-kit-status.bundle.js', ...modules]) {
    vm.runInContext(files.get(rel).toString(), win, { filename: rel, timeout: 2500 });
  }
  const { homeHelpers, stepMorph } = win.__agPrismBorealisModules;
  const studios = ['deep_night', 'terracotta', 'porcelain', 'lilac_mint'].flatMap(id =>
    ['light', 'dark'].map(mode => ({ id, mode, palette: homeHelpers.resolveStudio(id, mode).fluid })));
  const frames = times.map(ms => ({ ms, ...stepMorph.sampleGroupFrame('explore', ms, 24, false) }));
  return JSON.parse(JSON.stringify({ studios, frames }));
}

export function capture() {
  const signed = verifyDlcDirectory(path.join(root, 'prism-dlc'));
  if (!signed.ok) throw new Error('unverified_base');
  const { files, plan } = candidate();
  const base = sample(signed.filesMap, signed.manifest.entry.scripts);
  const next = sample(files, plan.entry.scripts);
  const fluid = 'engines/borealis-fluid-stage.bundle.js';
  if (!signed.filesMap.get(fluid).equals(files.get(fluid))) throw new Error('fluid_engine_changed');
  return { base, next, version: plan.base, engine: files.get(fluid), groups: plan.groups, files };
}

function simulate(dir, result) {
  const test = 'tests/perf-workspace-runtime.test.mjs';
  const work = fs.mkdtempSync(path.join(dir, 'timing-'));
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  try {
    fs.mkdirSync(path.join(work, 'tests'));
    fs.mkdirSync(path.join(work, 'prism-dlc'));
    fs.copyFileSync(path.join(root, test), path.join(work, test));
    const rel = 'borealis-ambient-stage.js';
    fs.writeFileSync(path.join(work, 'prism-dlc', rel), result.groups[rel].map(f => result.files.get(f)).join('\n'));
    const run = spawnSync(process.execPath, ['--test', '--test-name-pattern=A-3:', test],
      { cwd: work, env, encoding: 'utf8' });
    const values = [...run.stdout.matchAll(/Borealis simulation (\d+) (\d+) (\d+)/g)]
      .map(row => row.slice(1).map(Number));
    if (run.status !== 0 || values.length !== 6) throw new Error('timing_test_failed');
    return values;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const dir = path.join(root, 'dist', 'health');
  fs.mkdirSync(dir, { recursive: true });
  const result = capture();
  const { base, next, version, engine } = result;
  const rates = simulate(dir, result);
  const json = JSON.stringify({ base, next, rates, version }).replaceAll('<', '\\u003c');
  const view = fs.readFileSync(path.join(root, 'build', 'lab.html'), 'utf8');
  if (/<\/script/i.test(engine.toString())) throw new Error('unsafe_embedded_script');
  fs.writeFileSync(path.join(dir, 'lab.html'), view.replace('/*ENGINE*/', () => engine.toString())
    .replace('/*SAMPLES*/', () => json));
  console.log('Offline lab generated in dist/health/lab.html', rates);
}

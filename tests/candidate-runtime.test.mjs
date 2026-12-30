import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { candidate } from '../build/candidate.mjs';

// The original suites load individual controllers by name. Replay the same behavioral
// cases with each controller's factory prepended in signed entry order. Physical-file
// budgets are tested separately on emitted files, never on this logical concatenation.
const suites = [
  'ambient-orb-perf', 'composer-zindex-and-model-variants', 'conv-state-bridge',
  'icons-status', 'masthead-title-sync', 'perf-home-stage-runtime', 'perf-router-css',
  'perf-stream-core', 'perf-workspace-runtime', 'perf-ws-widgets', 'pop-keepalive-and-effort-zh',
  'scroll-anchor-approval-card', 'sidebar-drag-lock', 'v023-craft-finale', 'v023-home-orb-lite',
  'v023-motion-unified', 'voice-qs-browser-hole', 'ui-polish-4fixes',
];
const physical = '[Bb]udget|[Hh]ygiene|hard gates|all 6 workspace runtime modules|stays <= 40,960';

test('replay renderer and controller behavior on the offline build', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'br-replay-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const { files, plan } = candidate();
  const write = (rel, bytes) => {
    const dest = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
  };
  for (const [file, names] of Object.entries(plan.groups)) {
    write('prism-dlc/' + file, names.map(n => files.get(n).toString()).join('\n'));
  }
  for (const [file, buf] of files) {
    if (file.startsWith('engines/')) write('prism-dlc/' + file, buf);
    if (file.endsWith('.css') && !file.endsWith('-continued.css')) {
      const tail = files.get(file.replace('.css', '-continued.css'));
      write('prism-dlc/' + file, tail ? Buffer.concat([buf, tail]) : buf);
    }
  }
  for (const rel of ['tests/dlc-group-reader.mjs', 'tests/home-runtime-fixture.mjs', 'standalone/standalone-shim.js', 'standalone/constants.mjs', 'standalone/config-store.mjs']) {
    write(rel, fs.readFileSync(new URL('../' + rel, import.meta.url)));
  }
  const paths = suites.map(name => 'tests/' + name + '.test.mjs');
  for (const rel of paths) write(rel, fs.readFileSync(new URL('../' + rel, import.meta.url)));
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = spawnSync(process.execPath, ['--test', '--test-concurrency=2',
    '--test-skip-pattern=' + physical, ...paths], { cwd: tmp, env, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  if (run.error) throw run.error;
  const output = run.stdout + run.stderr;
  if (run.status !== 0) throw new Error(output.split('\n').map(line => line.slice(0, 240)).join('\n'));
  const passed = Number(/(?:pass|passed)\s+(\d+)/.exec(output)?.[1]);
  assert.ok(passed >= 92, 'expected at least 92 behavioral cases');
  t.diagnostic(passed + ' candidate cases passed');
});

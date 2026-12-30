import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { inspect, auditText } from '../build/health.mjs';
import { classifyTag } from '../build/release-policy.mjs';

test('beta tag classification preserves plain 0.x updater continuity and blocks accidental 1.0 graduation', () => {
  assert.equal(classifyTag('0.2.4').prerelease, false);
  assert.equal(classifyTag('0.2.5').prerelease, false);
  assert.equal(classifyTag('0.2.5-beta.1').prerelease, true);
  assert.equal(classifyTag('1.0.0-rc.1').prerelease, true);
  assert.throws(() => classifyTag('1.0.0'), /standalone_acceptance/);
});

test('privacy rules report categories only, without echoing supplied source', () => {
  for (const text of ['document.cookie', 'sendBeacon()', 'fetch("private-marker")', 'child_process',
    'pwsh -Command', 'Set-MpPreference', 'new Function("private-marker")']) {
    const alerts = auditText('src/test.js', text);
    assert.ok(alerts.length);
    assert.doesNotMatch(JSON.stringify(alerts), /private-marker/);
  }
  assert.deepEqual(auditText('src/role.js', 'const regex = /bash|powershell|shell/;'), []);
  assert.ok(auditText('src/style.css', 'a{background:url(https://example.invalid)}').length);
});

test('local package diagnostics are closed-schema, never claim live host verification', () => {
  const source = fileURLToPath(new URL('../tools/diagnose.mjs', import.meta.url));
  const data = JSON.parse(execFileSync(process.execPath, [source], { encoding: 'utf8' }));
  assert.deepEqual(Object.keys(data).sort(), ['fetchAvailable','format','nodeMajor','outerDigestMapPresent',
    'platform','runtimeCheck','signedFileCount','verifiedDlc','version','webSocketAvailable']);
  assert.equal(data.runtimeCheck, 'not-run');
  assert.equal(data.verifiedDlc, true);
});

test('reviewed source and shipping scripts satisfy privacy and dependency guardrails', () => {
  const report = inspect();
  assert.deepEqual(report.findings, []);
  assert.equal(report.stableEligible, false);
  assert.deepEqual(report.blockers, []);
  assert.equal(report.engineWarnings.length, 4);
  assert.ok(report.sizes.every(item => item.level !== 'blocked'));
  assert.ok(report.metrics.some(item => item.observers > 0));
});

test('eight studio palettes and six timed petal samples match the signed baseline', async () => {
  const { capture } = await import('../build/lab.mjs');
  const { base, next } = capture();
  assert.equal(new Set(next.studios.map(x => x.id + x.mode)).size, 8);
  assert.equal(next.frames.length, 6);
  assert.ok(next.frames.every(frame => frame.pathD.length > 0));
  assert.ok(new Set(next.frames.map(frame => frame.rotationDeg)).size > 3);
  assert.deepEqual(next, base);
});

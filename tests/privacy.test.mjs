import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rendererPatch, publicError, publicVersion } from '../standalone/privacy.mjs';

test('page patches cannot redirect updates or change background policy', () => {
  const patch = rendererPatch({ updateApiBase: 'private-marker', updateRepo: 'untrusted/test',
    checkIntervalMs: 1, allowPrerelease: true, autoUpdate: true, targetFps: 'native', soundEnabled: false });
  assert.deepEqual(patch, { targetFps: 'native', soundEnabled: false });
  assert.deepEqual(rendererPatch([]), {});
  assert.equal(publicError(new Error('sha256_mismatch:private-marker')), 'sha256_mismatch');
  assert.equal(publicVersion('0.2.4-beta.1'), '0.2.4-beta.1');
  assert.equal(publicVersion('0.2.4/private-marker'), '');
});

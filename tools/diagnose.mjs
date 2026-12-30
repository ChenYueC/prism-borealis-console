#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';
import { publicVersion } from '../standalone/privacy.mjs';

// Package-only check. No home discovery, settings, CDP, network or saved report.
const check = verifyDlcDirectory(fileURLToPath(new URL('../prism-dlc/', import.meta.url)));
const report = {
  format: 1,
  nodeMajor: Number(process.versions.node.split('.')[0]),
  platform: ['win32', 'darwin', 'linux'].includes(process.platform) ? process.platform : 'other',
  version: check.ok ? publicVersion(check.version) : '',
  verifiedDlc: check.ok,
  signedFileCount: check.ok ? check.filesMap.size : 0,
  outerDigestMapPresent: Boolean(check.ok && check.manifest.integrity.outerFiles),
  webSocketAvailable: typeof globalThis.WebSocket === 'function',
  fetchAvailable: typeof globalThis.fetch === 'function',
  runtimeCheck: 'not-run',
};
console.log(JSON.stringify(report, null, 2));
if (!check.ok || !report.webSocketAvailable || !report.fetchAvailable) process.exitCode = 1;

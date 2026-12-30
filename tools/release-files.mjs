import fs from 'node:fs';
import path from 'node:path';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';
import { verifiedOuterEntries } from '../standalone/auto-updater.mjs';

// Installation and packaging share an explicit inventory. Never sweep a working
// directory for potential release files, even if it looks like a clean checkout.
export const shellFiles = Object.freeze([
  'LICENSE', 'README.md', 'README.zh-CN.md', 'package.json', 'plugin.json',
  'sidecars/borealis-daemon/sidecar.json',
  'themes/borealis-dark.json', 'themes/borealis-light.json',
  ...['chat-dark', 'chat-light', 'home-dark', 'home-light'].map(x => 'assets/native-theme/borealis-' + x + '.svg'),
  ...['asset-rpc', 'auto-updater', 'cdp-client', 'config-store', 'constants', 'dlc-loader',
    'main', 'prism-detector', 'privacy', 'zip-utils'].map(x => 'standalone/' + x + '.mjs'),
  'standalone/standalone-shim.js', 'standalone/win-lnk.cjs',
  ...['diagnose.mjs', 'install.mjs', 'install.cmd', 'install.sh', 'uninstall.cmd', 'uninstall.sh',
    'bump-version.mjs', 'pack-release.mjs', 'release-files.mjs'].map(x => 'tools/' + x),
]);

function readEntry(root, rel) {
  let file = root;
  for (const part of rel.split('/')) {
    file = path.join(file, part);
    const st = fs.lstatSync(file);
    if (st.isSymbolicLink()) throw new Error('linked_release_input');
  }
  const st = fs.lstatSync(file);
  if (!st.isFile() || st.nlink !== 1 || st.size > 2 * 1024 * 1024) throw new Error('invalid_release_input');
  return fs.readFileSync(file);
}

export function readShell(root) {
  return shellFiles.map(rel => ({ path: rel, data: readEntry(root, rel) }));
}

export function releaseFiles(root) {
  const verified = verifyDlcDirectory(path.join(root, 'prism-dlc'));
  if (!verified.ok) throw new Error('DLC verification failed');
  const files = readShell(root);
  verifiedOuterEntries(files, 'nested-prism-dlc', verified.manifest);
  for (const [rel, data] of verified.filesMap) files.push({ path: 'prism-dlc/' + rel, data });
  const manifest = 'prism-dlc/dlc.manifest.json';
  files.push({ path: manifest, data: readEntry(root, manifest) });
  files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { files, verified };
}

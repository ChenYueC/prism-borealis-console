import { compact } from './compact.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { splitBorealisCss, verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const here = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(here), '..');
const source = path.join(root, 'src');
const target = path.join(root, 'dist', 'health');
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const cuts = {
  composer: [160, 'WS'],
  'host-native': [75, 'AUX'],
  islands: [151, 'POP'],
  motion: [205, 'POP'],
  'prism-addons': [130, 'WS'],
  sidebar: [13, 'html'],
  workspace: [100, 'html'],
};

// Each factory runs immediately before its consumer, after the four original engines.
const factories = {
  'action-orb': 'orb-gestures',
  'ambient-stage': 'ambient-field',
  'celebrate-fx': 'celebration-shapes',
  'conversation-fx': 'conversation-shapes',
  'swarm-glyphs': 'swarm-drawing',
  'workspace-fx': 'workspace-transitions',
  'client': 'client-bindings',
  'quick-settings': 'settings-controls',
  'account-hero': 'account-data',
  'session-masthead': 'masthead-fields',
  'home-popovers': 'home-stats',
  'home-stage': 'home-mount',
  'home-theater': 'home-interactions',
  'prism-compat': 'prism-surfaces',
  'icons-status': 'status-rows',
  'user-profile': 'cascade-state',
  'icon-kit': 'icon-paths',
};

function divideStyle(file, bytes) {
  const name = file.slice('borealis-styles-'.length, -4);
  if (!cuts[name]) return [[file, bytes]];
  const [line, section] = cuts[name];
  const lines = bytes.toString().split('\n');
  const anchor = section === 'html' ? 'html[' : '/*!@BR_' + section + '_S*/';
  if (!lines[line]?.startsWith(anchor)) throw new Error('Review changed CSS boundary in ' + file);
  const head = Buffer.from(lines.slice(0, line).join('\n') + '\n');
  return [[file, head], [file.replace('.css', '-continued.css'), bytes.subarray(head.length)]];
}

export function candidate() {
  const signed = verifyDlcDirectory(path.join(root, 'prism-dlc'));
  if (!signed.ok) throw new Error(signed.reason);
  const { manifest, filesMap } = signed;
  const files = new Map(filesMap);
  const entry = structuredClone(manifest.entry);
  const groups = {};
  for (const key of Object.keys(entry.styles)) {
    entry.styles[key] = entry.styles[key].flatMap(file => {
      const chunks = divideStyle(file, files.get(file));
      for (const [name, buf] of chunks) files.set(name, buf);
      return chunks.map(([name]) => name);
    });
  }
  const used = new Set();
  entry.scripts = entry.scripts.flatMap(file => {
    const name = file.slice('borealis-'.length, -3);
    const factory = factories[name];
    const paths = factory ? ['borealis-' + factory + '.js', file] : [file];
    for (const rel of paths) {
      const src = path.join(source, rel);
      const authored = factory || fs.existsSync(src);
      if (authored) used.add(rel);
      if (!authored && !['bus-router', 'home-living'].includes(name)) continue;
      const text = authored ? fs.readFileSync(src, 'utf8') : files.get(rel).toString();
      if (text.includes('\r') || text.startsWith('\uFEFF')) throw new Error('Invalid encoding ' + rel);
      // All indentation-sensitive literals in these sources occupy one physical line.
      files.set(rel, Buffer.from(compact(text)));
    }
    groups[file] = paths;
    return paths;
  });
  if (fs.existsSync(source)) {
    for (const name of fs.readdirSync(source)) if (!used.has(name)) throw new Error('Orphan source ' + name);
  }
  const css = splitBorealisCss({ entry }, files);
  const baseline = splitBorealisCss(manifest, filesMap);
  // The host trims each core piece. Splitting can remove empty lines between rules.
  const routed = text => text.replace(/}\n{2,}(?=html\[)/g, '}\n');
  if (routed(css) !== routed(baseline)) throw new Error('CSS routing or bytes changed');
  const changed = {};
  const hashes = {};
  let jsBytes = 0, cssBytes = 0;
  for (const [rel, bytes] of files) {
    if (rel.endsWith('.js')) jsBytes += bytes.length;
    if (rel.endsWith('.css')) cssBytes += bytes.length;
    if (!rel.startsWith('engines/') && /\.(js|css)$/.test(rel) && bytes.length > 40960) throw new Error(rel);
    hashes[rel] = digest(bytes);
    if (hashes[rel] !== manifest.integrity.files[rel]) changed[rel] = bytes.length;
  }
  const budget = { jsBytes, cssBytes, rawBytes: jsBytes + cssBytes, limit: 1966080 };
  const blockers = [...files].filter(([file, data]) => /\.(js|css)$/.test(file) && data.length > 40960)
    .map(([file, data]) => file + ' exceeds 40960 B by ' + (data.length - 40960));
  if (budget.rawBytes > budget.limit) blockers.push('Combined JS and CSS exceed limit by ' + (budget.rawBytes - budget.limit));
  const plan = { base: manifest.version, entry, groups, changed, hashes, budget, blockers };
  return { files, plan };
}

export function emit(directory) {
  const { files, plan } = candidate();
  // Refuse stale files and links. Never delete an old release or copy a stale signature.
  const payload = path.join(directory, 'prism-dlc');
  for (const item of [directory, payload, path.join(directory, 'signing-plan.json')]) {
    if (fs.lstatSync(item, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Linked output');
  }
  if (fs.existsSync(payload)) {
    const previous = fs.readdirSync(payload, { recursive: true, withFileTypes: true });
    for (const item of previous) {
      const rel = path.relative(payload, path.join(item.parentPath, item.name)).split(path.sep).join('/');
      if (item.isSymbolicLink() || (!item.isDirectory() && !files.has(rel))) throw new Error('Unexpected file ' + rel);
    }
  }
  for (const [rel, data] of files) {
    const dest = path.join(payload, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (fs.existsSync(dest) && !fs.lstatSync(dest).isFile()) throw new Error('Unexpected target ' + rel);
    fs.writeFileSync(dest, data);
  }
  fs.writeFileSync(path.join(directory, 'signing-plan.json'), JSON.stringify(plan, null, 2) + '\n');
  return plan;
}

if (process.argv[1] && path.resolve(process.argv[1]) === here) {
  const plan = emit(target);
  if (process.argv.includes('--record')) {
    fs.writeFileSync(path.join(root, 'build', 'review.json'), JSON.stringify(plan, null, 2) + '\n');
  }
  console.log('Unsigned review build in dist/health', plan.budget);
  for (const reason of plan.blockers) console.warn('BLOCKED', reason);
  if (process.argv.includes('--release-check') && plan.blockers.length) process.exitCode = 1;
}

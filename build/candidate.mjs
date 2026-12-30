import { compact } from './compact.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { splitBorealisCss, verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const here = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(here), '..');
const source = path.join(root, 'src');
const target = path.join(root, 'dist', 'health');
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
// Signed data remains the asset and engine baseline. Missing controller source
// must never silently fall back to an old production script.
const preserveFormatting = new Set([
  'borealis-ceramic-audio.js', 'borealis-model-fiber.js', 'borealis-dock-themes-slot.js',
  'borealis-composer-attachments.js', 'borealis-home-orb-lite.js',
]);
function readSource(file, used) {
  const location = path.join(source, file);
  if (!fs.lstatSync(location).isFile()) throw new Error('Expected a regular source file ' + file);
  const data = fs.readFileSync(location);
  const text = data.toString('utf8');
  if (!data.equals(Buffer.from(text)) || /\r|^\uFEFF/.test(text)) throw new Error('Invalid source ' + file);
  used.add(file);
  return data;
}
const sheetBoundary = '/* @next-sheet */\n';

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
  const pieces = bytes.toString().split(sheetBoundary);
  if (pieces.length === 1) return [[file, bytes]];
  if (pieces.length !== 2 || !pieces[0].endsWith('\n') || !pieces[1].trim()) {
    throw new Error('Invalid CSS split in ' + file);
  }
  return [[file, Buffer.from(pieces[0])], [file.replace('.css', '-continued.css'), Buffer.from(pieces[1])]];
}

export function candidate() {
  const signed = verifyDlcDirectory(path.join(root, 'prism-dlc'));
  if (!signed.ok) throw new Error(signed.reason);
  const { manifest, filesMap } = signed;
  const files = new Map(filesMap);
  const entry = structuredClone(manifest.entry);
  const groups = {};
  const used = new Set();
  const logicalStyles = new Map();
  const baselineStyles = {};
  const factoryFiles = new Set(Object.values(factories).map(name => 'borealis-' + name + '.js'));
  for (const key of Object.keys(entry.styles)) {
    const baseStyleList = entry.styles[key].filter(file => !file.endsWith('-continued.css'));
    baselineStyles[key] = baseStyleList;
    entry.styles[key] = baseStyleList.flatMap(file => {
      const chunks = divideStyle(file, readSource(file, used));
      logicalStyles.set(file, Buffer.concat(chunks.map(([, data]) => data)));
      for (const [name, buf] of chunks) files.set(name, buf);
      return chunks.map(([name]) => name);
    });
  }
  const baseScripts = entry.scripts.filter(file => !factoryFiles.has(file));
  entry.scripts = baseScripts.flatMap(file => {
    const name = file.slice('borealis-'.length, -3);
    const factory = factories[name];
    const paths = factory ? ['borealis-' + factory + '.js', file] : [file];
    for (const rel of paths) {
      const bytes = readSource(rel, used);
      files.set(rel, preserveFormatting.has(rel) ? bytes : Buffer.from(compact(bytes.toString())));
    }
    groups[file] = paths;
    return paths;
  });
  for (const name of fs.readdirSync(source)) {
    if (!used.has(name)) throw new Error('Orphan source ' + name);
  }
  const css = splitBorealisCss({ entry }, files);
  const baseline = splitBorealisCss({ entry: { styles: baselineStyles } }, logicalStyles);
  // The host trims each core piece. Splitting can remove empty lines between rules.
  const routed = text => text.replace(/}\n{2,}(?=html\[)/g, '}\n');
  if (routed(css) !== routed(baseline)) throw new Error('CSS routing or bytes changed');
  const changed = {};
  const hashes = {};
  let controllerJsBytes = 0, engineJsBytes = 0, cssBytes = 0;
  for (const [rel, bytes] of files) {
    if (rel.endsWith('.js')) {
      if (rel.startsWith('engines/')) engineJsBytes += bytes.length;
      else controllerJsBytes += bytes.length;
    }
    if (rel.endsWith('.css')) cssBytes += bytes.length;
    if (!rel.startsWith('engines/') && /\.(js|css)$/.test(rel) && bytes.length > 40960) throw new Error(rel);
    hashes[rel] = digest(bytes);
    if (hashes[rel] !== manifest.integrity.files[rel]) changed[rel] = bytes.length;
  }
  const jsBytes = controllerJsBytes + engineJsBytes;
  const compressedCssBytes = zlib.deflateRawSync(Buffer.from(css, 'utf8'), { level: 6 }).length;
  const estimatedPayloadBytes = jsBytes + compressedCssBytes;
  const budget = {
    controllerJsBytes,
    engineJsBytes,
    jsBytes,
    cssBytes,
    compressedCssBytes,
    rawBytes: jsBytes + cssBytes,
    estimatedPayloadBytes,
    limit: 1966080,
    note: 'Estimated Ch30 upper bound (raw JS + compressed CSS); verify exact compiled payload against Obsidian Prism Ch30 builder.',
  };
  const blockers = [...files]
    .filter(([file, data]) => !file.startsWith('engines/') && /\.(js|css)$/.test(file) && data.length > 40960)
    .map(([file, data]) => file + ' exceeds 40960 B by ' + (data.length - 40960));
  if (budget.estimatedPayloadBytes > budget.limit) {
    blockers.push('Estimated JS + compressed CSS payload exceeds limit by ' + (budget.estimatedPayloadBytes - budget.limit));
  }
  const engineWarnings = [...files]
    .filter(([file]) => file.startsWith('engines/') && file.endsWith('.js'))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([file, data]) => `${file}: ${data.length} B (prebuilt engine exempt from 40960 B controller cap)`);
  const plan = { base: manifest.version, entry, groups, changed, hashes, budget, blockers, engineWarnings };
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
  for (const note of plan.engineWarnings || []) console.log('NOTE', note);
  for (const reason of plan.blockers) console.warn('BLOCKED', reason);
  if (process.argv.includes('--release-check') && plan.blockers.length) process.exitCode = 1;
}

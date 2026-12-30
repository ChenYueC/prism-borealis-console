import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { releasePhase } from './release-policy.mjs';
import { candidate } from './candidate.mjs';
import { readShell } from '../tools/release-files.mjs';

const here = fileURLToPath(import.meta.url);
const root = path.dirname(path.dirname(here));

// Heuristics surface changes for review. They do not certify absence of data flows.
const checks = [
  ['sensitive-browser-data', /document\s*\.\s*cookie|\b(?:getCookies|setCookie|Storage\.getCookies|Network\.getAllCookies)\b/],
  ['process-control', /(?:node:)?child_process|(?:^|[\s"'\x60])(?:powershell|pwsh)(?:\.exe)?(?=$|[\s"'\x60])|wscript\.shell|Add-MpPreference|Set-MpPreference|DisableRealtimeMonitoring/i],
  ['dynamic-code', /\b(?:eval\s*\(|new\s+Function\b|innerHTML\b|outerHTML\b|insertAdjacentHTML\b)/],
  ['external-transport', /\b(?:sendBeacon|XMLHttpRequest|EventSource|WebTransport)\b|(?:node:)(?:https?|net|tls|dgram)\b/],
  ['private-path', /(?:[A-Z]:[\\/]Users[\\/]|\/(?:home|Users)\/)[\w.-]+[\\/]/i],
  ['credential-material', /(?:\bBearer\s+[A-Za-z0-9._-]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/],
];
export function auditText(file, text) {
  const findings = [];
  const flag = code => findings.push({ file, code });
  for (const [code, re] of checks) if (re.test(text)) flag(code);
  const network = text.replaceAll('root.fetch(\x60data:', 'decodeData(\x60data:');
  if (!['standalone/cdp-client.mjs', 'standalone/auto-updater.mjs'].includes(file)
      && /(?:\bfetch(?:Impl)?\s*\(|new\s+WebSocket(?:Impl)?\s*\()/.test(network)) flag('unreviewed-network');
  if (file.endsWith('.css') && /@import\b|url\s*\(\s*['"]?(?:https?:)?\/\//i.test(text)) flag('remote-style');
  return findings;
}

export function inspect() {
  const { files, plan } = candidate();
  const findings = [];
  const metrics = [];
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
  if (Object.keys(pkg.dependencies || {}).length || Object.keys(pkg.optionalDependencies || {}).length) {
    findings.push({ file: 'package.json', code: 'runtime-dependency' });
  }
  const inputs = [...readShell(root)];
  for (const name of fs.readdirSync(path.join(root, 'src')).sort()) {
    inputs.push({ path: 'src/' + name, data: fs.readFileSync(path.join(root, 'src', name)) });
  }
  for (const { path: file, data } of inputs) {
    if (!/\.(?:[mc]?js|css|sh|cmd)$/.test(file)) continue;
    const text = data.toString();
    findings.push(...auditText(file, text));
    const count = re => (text.match(re) || []).length;
    metrics.push({ file, lines: text.split('\n').length, longestLine: Math.max(...text.split('\n').map(x => x.length)),
      observers: count(/new\s+(?:\w+\.)?(?:Mutation|Resize|Intersection)Observer\b/g),
      emptyCatches: count(/\bcatch(?:\s*\([^)]*\))?\s*\{\s*\}/g),
      storageWrites: count(/(?:local|session)Storage.*?setItem/g) });
  }
  const sizes = [...files].filter(([k]) => /\.(?:js|css)$/.test(k)).map(([file, data]) => {
    const bytes = data.length;
    const level = file.startsWith('engines/') ? 'engine-exempt'
      : bytes > 40960 ? 'blocked' : bytes > 38912 ? 'critical' : bytes > 36864 ? 'tight'
      : bytes > 32768 ? 'watch' : 'ok';
    return { file, bytes, headroom: file.startsWith('engines/') ? null : 40960 - bytes, level };
  }).sort((a, b) => b.bytes - a.bytes);
  for (const name of plan.entry.scripts) {
    const bytes = files.get(name);
    findings.push(...auditText('candidate/' + name, bytes.toString()));
  }
  const positions = new Map(plan.entry.scripts.map((file, i) => [file, i]));
  if (positions.size !== plan.entry.scripts.length) findings.push({ file: 'scripts', code: 'duplicate-entry' });
  for (const [consumer, group] of Object.entries(plan.groups)) {
    if (group.at(-1) !== consumer || group.some((name, i) =>
      positions.get(name) !== positions.get(consumer) + i + 1 - group.length)) {
      findings.push({ file: consumer, code: 'factory-order' });
    }
  }
  return { phase: releasePhase, stableEligible: false, reviewVersion: plan.base, findings, sizes, metrics,
    budget: plan.budget, blockers: plan.blockers, engineWarnings: plan.engineWarnings,
    pending: ['standalone-device-acceptance', 'host-policy-review', 'av-lab', 'visual-review', 'candidate-signature'] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === here) {
  const result = inspect();
  const out = path.join(root, 'dist', 'health');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'health.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ phase: result.phase, findings: result.findings,
    alerts: result.sizes.filter(x => x.level !== 'ok'), pending: result.pending }, null, 2));
  if (result.findings.length || (process.argv.includes('--stable') && !result.stableEligible)) process.exitCode = 1;
}

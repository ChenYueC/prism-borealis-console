#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const MAX_SCRIPT_BYTES = 40 * 1024;

function walkFiles(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(abs, out);
    else if (ent.isFile()) out.push(abs);
  }
  return out;
}

function checkRepoHygiene() {
  const errors = [];
  const checkDirs = ['standalone', 'tools', 'tests', 'build'];
  for (const sub of checkDirs) {
    const dir = path.join(ROOT_DIR, sub);
    if (!fs.existsSync(dir)) {
      errors.push(`Missing directory: ${sub}`);
      continue;
    }
    for (const abs of walkFiles(dir)) {
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/');
      if (!/\.(?:mjs|cjs|js)$/.test(rel)) continue;
      const buf = fs.readFileSync(abs);
      if (buf.length > MAX_SCRIPT_BYTES) {
        errors.push(`File exceeds 40,960 B (${buf.length} B): ${rel}`);
      }
      if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
        errors.push(`UTF-8 BOM forbidden: ${rel}`);
      }
      const text = buf.toString('utf8');
      if (/\r\n/.test(text)) {
        errors.push(`CRLF forbidden in JS/MJS/CJS: ${rel}`);
      }
      try {
        execFileSync(process.execPath, ['--check', abs], { stdio: 'pipe' });
      } catch (err) {
        errors.push(`Syntax check failed for ${rel}: ${err.message}`);
      }
    }
  }

  // Standalone shim aesthetic & security hygiene
  const shimPath = path.join(ROOT_DIR, 'standalone', 'standalone-shim.js');
  if (fs.existsSync(shimPath)) {
    const shimText = fs.readFileSync(shimPath, 'utf8');
    if (/\.innerHTML\b|innerHTML\s*=/.test(shimText)) errors.push('standalone-shim.js contains innerHTML');
    const cssMatch = shimText.match(/const STANDALONE_CSS\s*=\s*\[([\s\S]*?)\]\.join\(''\)/);
    if (!cssMatch) {
      errors.push('standalone-shim.js missing STANDALONE_CSS block');
    } else {
      if (/:has\(/.test(cssMatch[1])) errors.push('standalone-shim.js STANDALONE_CSS contains :has(');
      if (/[^\x00-\x7f]/.test(cssMatch[1])) errors.push('standalone-shim.js STANDALONE_CSS must be pure ASCII');
    }
  } else {
    errors.push('Missing standalone/standalone-shim.js');
  }

  // Signed prism-dlc integrity & zero-pollution gate
  const dlcDir = path.join(ROOT_DIR, 'prism-dlc');
  const dlcCheck = verifyDlcDirectory(dlcDir);
  if (!dlcCheck.ok) {
    errors.push(`prism-dlc verifyDlcDirectory failed: ${dlcCheck.reason}`);
  }

  // Ensure no private playbook/memory docs or paths ever entered repo
  const forbiddenNames = [
    ['antigravity-theme-porting', 'playbook.md'].join('-'),
    ['borealis-design', 'charter.md'].join('-'),
    ['borealis', 'ops'].join('-'),
    ['maintainer-taste', 'profile.md'].join('-'),
    ['todo', 'ledger.md'].join('-'),
  ];
  const forbiddenContentPatterns = [
    new RegExp(['\\.antigravity', 'custom'].join('-'), 'i'),
    new RegExp(['borealis-design', 'charter'].join('-'), 'i'),
    new RegExp(['antigravity-theme-porting', 'playbook'].join('-'), 'i'),
    new RegExp(['maintainer-taste', 'profile'].join('-'), 'i'),
    new RegExp(`\\b${['borealis', 'ops'].join('-')}\\b`, 'i'),
  ];
  for (const name of forbiddenNames) {
    if (fs.existsSync(path.join(ROOT_DIR, name)) || fs.existsSync(path.join(ROOT_DIR, 'docs', name))) {
      errors.push(`Private memory/doc leaked into repo: ${name}`);
    }
  }
  const dirCheck = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      if (forbiddenNames.includes(ent.name.toLowerCase())) {
        errors.push(`Forbidden private entry leaked into repo: ${path.relative(ROOT_DIR, abs).replace(/\\/g, '/')}`);
      }
      if (ent.isDirectory() && ent.name !== '.git' && ent.name !== 'node_modules' && ent.name !== 'dist') {
        dirCheck(abs);
      }
    }
  };
  dirCheck(ROOT_DIR);
  const scanRoots = [
    ...['standalone', 'tools', 'tests', 'docs', 'prism-dlc', 'src', 'build', '.github', 'themes', 'assets/native-theme'].map((d) => path.join(ROOT_DIR, d)),
    path.join(ROOT_DIR, 'SECURITY.md'),
    path.join(ROOT_DIR, 'AGENTS.md'),
    path.join(ROOT_DIR, 'README.md'),
    path.join(ROOT_DIR, 'README.zh-CN.md'),
  ];
  for (const target of scanRoots) {
    if (!fs.existsSync(target)) continue;
    const files = fs.statSync(target).isDirectory() ? walkFiles(target) : [target];
    for (const abs of files) {
      if (path.resolve(abs) === __filename) continue;
      if (!/\.(?:mjs|cjs|js|css|json|md|yml|yaml|sh|cmd|svg)$/i.test(abs)) continue;
      const rel = path.relative(ROOT_DIR, abs).replace(/\\/g, '/');
      const base = path.basename(abs).toLowerCase();
      if (forbiddenNames.includes(base)) {
        errors.push(`Forbidden private file leaked into repo: ${rel}`);
      }
      const txt = fs.readFileSync(abs, 'utf8');
      for (const re of forbiddenContentPatterns) {
        if (re.test(txt)) {
          errors.push(`Forbidden private reference matched (${re.source}) in ${rel}`);
        }
      }
    }
  }
  return errors;
}

function main() {
  const testsDir = path.join(ROOT_DIR, 'tests');
  const testFiles = fs
    .readdirSync(testsDir)
    .filter((name) => name.endsWith('.test.mjs'))
    .sort()
    .map((name) => path.join(testsDir, name));

  const results = [];
  let failed = false;

  for (const filePath of testFiles) {
    const rel = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
    const started = Date.now();
    const res = spawnSync(
      process.execPath,
      ['--max-old-space-size=1024', '--test', filePath],
      { cwd: ROOT_DIR, encoding: 'utf8' },
    );
    const ms = Date.now() - started;
    const ok = res.status === 0;
    if (!ok) failed = true;
    results.push({ name: rel, ok, ms, stdout: res.stdout, stderr: res.stderr });
  }

  const hygieneErrors = checkRepoHygiene();
  const hygieneOk = hygieneErrors.length === 0;
  if (!hygieneOk) failed = true;

  console.log('\n=== Borealis Standalone Test & Gate Summary ===');
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name} (${r.ms}ms)`);
    if (!r.ok) {
      if (r.stdout) console.log(r.stdout.trim());
      if (r.stderr) console.error(r.stderr.trim());
    }
  }
  console.log(`${hygieneOk ? 'PASS' : 'FAIL'}  repo-hygiene-gate`);
  if (!hygieneOk) {
    for (const err of hygieneErrors) console.error(`  - ${err}`);
  }

  if (failed) process.exit(1);
  console.log(`\nALL PASSED (${results.length} test suites + repo-hygiene-gate).`);
}

main();

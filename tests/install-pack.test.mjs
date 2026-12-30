import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { verifyDlcZipEntries } from '../standalone/dlc-loader.mjs';
import { extractDlcEntriesFromZip, parseZipBuffer } from '../standalone/zip-utils.mjs';

const require = createRequire(import.meta.url);
const winLnk = require('../standalone/win-lnk.cjs');

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACK_SCRIPT = path.join(ROOT_DIR, 'tools', 'pack-release.mjs');
const INSTALL_SCRIPT = path.join(ROOT_DIR, 'tools', 'install.mjs');
const EXPECTED_DLC_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'prism-dlc', 'dlc.manifest.json'), 'utf8')).version;

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeSyntheticAntigravityLnk(lnkPath) {
  fs.mkdirSync(path.dirname(lnkPath), { recursive: true });
  const hdr = Buffer.alloc(0x4c);
  hdr.writeUInt32LE(0x4c, 0);
  Buffer.from([0x01, 0x14, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0xc0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46]).copy(hdr, 4);
  hdr.writeUInt32LE(0x80 | 0x08, 20); // IsUnicode | HasRelativePath
  const relStr = 'Programs\\Antigravity\\Antigravity.exe';
  const relLen = Buffer.alloc(2);
  relLen.writeUInt16LE(relStr.length, 0);
  const buf = Buffer.concat([hdr, relLen, Buffer.from(relStr, 'utf16le'), Buffer.alloc(4)]);
  fs.writeFileSync(lnkPath, buf);
}

test('pack-release builds single cross-platform ZIP passing both standalone and Prism DLC verification', () => {
  const tmp = makeTempDir('br-pack-test-');
  try {
    const out = execFileSync(process.execPath, [PACK_SCRIPT, '--out-dir', tmp, '--json'], { encoding: 'utf8' });
    const summary = JSON.parse(out);
    assert.equal(summary.ok, true);
    assert.equal(summary.dlcMode, 'nested-prism-dlc');
    assert.ok(fs.existsSync(summary.zipPath));
    assert.ok(fs.existsSync(summary.shaPath));

    const zipBuf = fs.readFileSync(summary.zipPath);
    const parsed = parseZipBuffer(zipBuf);
    assert.equal(parsed.ok, true);

    const names = new Set(parsed.entries.map((e) => e.path));
    assert.ok(names.has('plugin.json'));
    assert.ok(names.has('package.json'));
    assert.ok(names.has('sidecars/borealis-daemon/sidecar.json'));
    assert.ok(names.has('standalone/main.mjs'));
    assert.ok(names.has('standalone/standalone-shim.js'));
    assert.ok(names.has('tools/install.mjs'));
    assert.ok(names.has('tools/install.cmd'));
    assert.ok(names.has('tools/install.sh'));
    assert.ok(names.has('themes/borealis-dark.json'));
    assert.ok(names.has('themes/borealis-light.json'));
    assert.ok(names.has('assets/native-theme/borealis-home-dark.svg'));
    assert.ok(names.has('assets/native-theme/borealis-home-light.svg'));
    assert.ok(names.has('assets/native-theme/borealis-chat-dark.svg'));
    assert.ok(names.has('assets/native-theme/borealis-chat-light.svg'));
    assert.equal([...names].some((n) => n.startsWith('assets/renders/') || n.startsWith('assets/covers/')), false, 'must not bundle heavy renders/covers in release zip');
    assert.ok(names.has('prism-dlc/dlc.manifest.json'));

    const extracted = extractDlcEntriesFromZip(parsed.entries);
    assert.equal(extracted.ok, true);
    assert.equal(extracted.mode, 'nested-prism-dlc');
    assert.equal(extracted.entries.length, 72);

    const verified = verifyDlcZipEntries(parsed.entries);
    assert.equal(verified.ok, true, `DLC verification failed: ${verified.reason}`);
    assert.equal(verified.version, EXPECTED_DLC_VERSION);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('install.mjs sandbox handles install, old-DLC warning, status, and uninstall (with/without Prism)', () => {
  const tmp = makeTempDir('br-inst-test-');
  try {
    // Prepare host config + old Prism DLC + synthetic shortcut
    const hostCfgPath = path.join(tmp, '.gemini', 'config', 'config.json');
    fs.mkdirSync(path.dirname(hostCfgPath), { recursive: true });
    fs.writeFileSync(hostCfgPath, JSON.stringify({ plugins: { 'other-plugin': { enabled: true } }, userSettings: { lang: 'zh-CN' } }, null, 2));

    const oldDlcDir = path.join(tmp, '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism', 'dlc', 'theme-borealis');
    fs.mkdirSync(oldDlcDir, { recursive: true });
    fs.writeFileSync(path.join(oldDlcDir, 'old.txt'), 'old');

    const lnkPath = path.join(tmp, 'Desktop', 'Antigravity.lnk');
    if (process.platform === 'win32') makeSyntheticAntigravityLnk(lnkPath);

    // Install
    const instOut = execFileSync(process.execPath, [INSTALL_SCRIPT, '--install', '--target-home', tmp, '--json'], { encoding: 'utf8' });
    const inst = JSON.parse(instOut);
    assert.equal(inst.ok, true);
    assert.equal(inst.version, EXPECTED_DLC_VERSION);
    assert.equal(inst.oldPrismDlcFound, true);
    assert.ok(inst.oldPrismDlcHint.includes('--clean-prism-dlc'));
    assert.ok(fs.existsSync(`${hostCfgPath}.bak`));

    const afterCfg = JSON.parse(fs.readFileSync(hostCfgPath, 'utf8'));
    assert.equal(afterCfg.plugins['prism-borealis-console'].enabled, true);
    assert.equal(afterCfg.plugins['other-plugin'].enabled, true);
    assert.equal(afterCfg.userSettings.lang, 'zh-CN');

    if (process.platform === 'win32') {
      assert.equal(winLnk.readShortcutInfo(lnkPath).hasFlag('--remote-debugging-port=0'), true);
    }

    // Status
    const st = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, '--status', '--target-home', tmp, '--json'], { encoding: 'utf8' }));
    assert.equal(st.installed, true);
    assert.equal(st.enabled, true);
    assert.equal(st.version, EXPECTED_DLC_VERSION);
    const instDir = path.join(tmp, '.gemini', 'config', 'plugins', 'prism-borealis-console');
    for (const rel of [
      'themes/borealis-dark.json',
      'themes/borealis-light.json',
      'assets/native-theme/borealis-home-dark.svg',
      'assets/native-theme/borealis-home-light.svg',
      'assets/native-theme/borealis-chat-dark.svg',
      'assets/native-theme/borealis-chat-light.svg',
    ]) {
      assert.equal(fs.existsSync(path.join(instDir, ...rel.split('/'))), true, `installed plugin missing ${rel}`);
    }
    assert.equal(fs.existsSync(path.join(instDir, 'assets', 'renders')), false, 'must not install heavy assets/renders');

    // Uninstall while Prism IS installed -> must keep CDP flag!
    const prismPluginJson = path.join(tmp, '.gemini', 'config', 'plugins', 'obsidian-prism', 'plugin.json');
    fs.mkdirSync(path.dirname(prismPluginJson), { recursive: true });
    fs.writeFileSync(prismPluginJson, JSON.stringify({ name: 'obsidian-prism', version: '1.1.1' }));

    const unKeep = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, '--uninstall', '--target-home', tmp, '--json'], { encoding: 'utf8' }));
    assert.equal(unKeep.ok, true);
    assert.equal(unKeep.shortcut.action, 'kept-for-prism');
    if (process.platform === 'win32') {
      assert.equal(winLnk.readShortcutInfo(lnkPath).hasFlag('--remote-debugging-port=0'), true);
    }

    // Re-install with --clean-prism-dlc, remove Prism, then uninstall -> must strip CDP flag!
    const inst2 = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, '--install', '--clean-prism-dlc', '--target-home', tmp, '--json'], { encoding: 'utf8' }));
    assert.equal(inst2.oldPrismDlcCleaned, true);
    assert.equal(fs.existsSync(oldDlcDir), false);

    fs.rmSync(path.dirname(prismPluginJson), { recursive: true, force: true });
    const unStrip = JSON.parse(execFileSync(process.execPath, [INSTALL_SCRIPT, '--uninstall', '--target-home', tmp, '--json'], { encoding: 'utf8' }));
    assert.equal(unStrip.ok, true);
    if (process.platform === 'win32') {
      assert.equal(unStrip.shortcut.action, 'stripped');
      assert.equal(winLnk.readShortcutInfo(lnkPath).hasFlag('--remote-debugging-port=0'), false);
    }
    const finalCfg = JSON.parse(fs.readFileSync(hostCfgPath, 'utf8'));
    assert.equal(Object.prototype.hasOwnProperty.call(finalCfg.plugins, 'prism-borealis-console'), false);
    assert.equal(finalCfg.plugins['other-plugin'].enabled, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('failed install preserves prior plugin and host settings before and after the staged swap', t => {
  const root = makeTempDir('br-install-preserve-');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, '.gemini', 'config');
  const installed = path.join(dir, 'plugins', 'prism-borealis-console');
  const cfg = path.join(dir, 'config.json');
  fs.mkdirSync(installed, { recursive: true });
  fs.writeFileSync(path.join(installed, 'previous'), 'intact');
  fs.mkdirSync(cfg + '.bak');
  for (const data of ['{broken', '{"plugins":[]}','{"keep":1}']) {
    fs.writeFileSync(cfg, data);
    assert.throws(() => execFileSync(process.execPath, [INSTALL_SCRIPT, '--target-home', root, '--install', '--no-shortcut'], { stdio: 'pipe' }));
    assert.equal(fs.readFileSync(cfg, 'utf8'), data);
    assert.deepEqual(fs.readdirSync(installed), ['previous']);
    assert.deepEqual(fs.readdirSync(path.dirname(installed)), ['prism-borealis-console']);
  }
});

test('release inventory is exact and reproducible across time zones, version overrides cannot relabel', t => {
  const dir = makeTempDir('br-package-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pack = tz => {
    const summary = JSON.parse(execFileSync(process.execPath, [PACK_SCRIPT, '--out-dir', dir, '--json'],
      { env: { ...process.env, TZ: tz }, encoding: 'utf8' }));
    return fs.readFileSync(summary.zipPath);
  };
  const zip = pack('Asia/Shanghai');
  assert.ok(zip.equals(pack('America/Los_Angeles')));
  const names = parseZipBuffer(zip).entries.map(e => e.path);
  assert.ok(names.includes('tools/release-files.mjs'));
  assert.ok(names.includes('standalone/privacy.mjs'));
  assert.equal(names.some(name => /(?:^|\/)(?:\.env|config\.json|update-state\.json|dist|tests|src|node_modules)(?:\/|$)/i.test(name)), false);
  assert.throws(() => execFileSync(process.execPath, [PACK_SCRIPT, '--out-dir', dir, '--version', '9.9.9'], { stdio: 'pipe' }));
});

test('shortcut ownership requires the actual target and exact post-install bytes', t => {
  const dir = makeTempDir('br-owned-links-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'Antigravity.lnk');
  makeSyntheticAntigravityLnk(file);
  const flag = '--remote-debugging-port=0';
  const patched = winLnk.patchShortcutArg(file, flag);
  assert.equal(patched.changed, true);
  assert.equal(winLnk.removeShortcutArg(file, flag, new Set()).changed, false);
  const receipt = new Set([patched.fingerprint]);
  assert.equal(winLnk.removeShortcutArg(file, flag, receipt).changed, true);
  const bytes = fs.readFileSync(file);
  const index = bytes.indexOf(Buffer.from('Antigravity.exe', 'utf16le'));
  assert.ok(index > 0);
  bytes.writeUInt16LE(88, index);
  fs.writeFileSync(file, bytes);
  assert.equal(winLnk.findAntigravityShortcuts({ searchDirs: [dir] }).length, 0);
  assert.throws(() => winLnk.patchShortcutArg(file, flag), /unexpected_launcher/);
});

test('withWriteLock auto-reclaims dead-PID and expired locks while failing closed on live fresh locks', async () => {
  const { withWriteLock } = await import('../standalone/config-store.mjs');
  const dir = makeTempDir('br-wlock-');
  try {
    const target = path.join(dir, 'config.json');
    const lock = target + '.write-lock';
    // 1) Dead PID lock auto-reclaims
    fs.writeFileSync(lock, JSON.stringify({ pid: 999999, ts: Date.now() }), 'utf8');
    const r1 = withWriteLock(target, () => 'reclaimed-dead');
    assert.equal(r1, 'reclaimed-dead');
    assert.equal(fs.existsSync(lock), false);

    // 2) Live PID but expired (>15s) lock auto-reclaims
    fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, ts: Date.now() - 20000 }), 'utf8');
    const r2 = withWriteLock(target, () => 'reclaimed-stale');
    assert.equal(r2, 'reclaimed-stale');
    assert.equal(fs.existsSync(lock), false);

    // 3) Live fresh lock fails closed without unlinking
    fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, ts: Date.now() }), 'utf8');
    assert.throws(() => withWriteLock(target, () => 'should-fail', { maxAttempts: 2, backoffMs: 5 }), /EEXIST/);
    assert.equal(fs.existsSync(lock), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

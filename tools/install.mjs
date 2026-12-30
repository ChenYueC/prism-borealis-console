#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { withWriteLock, writeFileAtomicSync } from '../standalone/config-store.mjs';
import { PLUGIN_ID, resolvePaths } from '../standalone/constants.mjs';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const require = createRequire(import.meta.url);
const winLnk = require('../standalone/win-lnk.cjs');

const CDP_FLAG = '--remote-debugging-port=0';
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { releaseFiles } from './release-files.mjs';

function parseArgs(argv) {
  const args = {
    action: '',
    cleanPrismDlc: false,
    noShortcut: false,
    targetHome: '',
    sourceDir: ROOT_DIR,
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--install') args.action = 'install';
    else if (a === '--uninstall') args.action = 'uninstall';
    else if (a === '--status') args.action = 'status';
    else if (a === '--clean-prism-dlc') args.cleanPrismDlc = true;
    else if (a === '--no-shortcut') args.noShortcut = true;
    else if (a === '--json') args.json = true;
    else if (a === '--target-home') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --target-home');
      args.targetHome = path.resolve(argv[++i]);
    } else if (a === '--source-dir') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --source-dir');
      args.sourceDir = path.resolve(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      args.action = 'help';
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }
  if (!args.action) args.action = 'status';
  return args;
}

function readJsonSafe(fp) {
  try {
    if (!fs.existsSync(fp)) return null;
    const raw = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '');
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

function validatePath(home, target) {
  const rel = path.relative(home, target);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('unsafe_install_path');
  let current = home;
  for (const name of rel.split(path.sep)) {
    current = path.join(current, name);
    const st = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!st) break;
    if (st.isSymbolicLink()) throw new Error('linked_install_path');
  }
}

function readHostConfig(file) {
  const st = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!st) return { raw: null, data: {} };
  if (!st.isFile() || st.nlink !== 1 || st.size > 8 * 1024 * 1024) throw new Error('unsafe_host_config');
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw.replace(/^\uFEFF/, ''));
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!record(data) || ('plugins' in data && !record(data.plugins))) throw new Error('invalid_host_config');
  return { raw, data };
}

function saveHostConfig(file, snapshot, data) {
  if (readHostConfig(file).raw !== snapshot.raw) throw new Error('host_config_changed');
  if (snapshot.raw !== null) writeFileAtomicSync(file + '.bak', snapshot.raw);
  writeFileAtomicSync(file, JSON.stringify(data, null, 2) + '\n');
}

function isPrismInstalled(paths) {
  return fs.existsSync(path.join(paths.prismPluginDir, 'plugin.json'));
}

function getManagedLauncherPaths(homeDir, platform = process.platform) {
  if (platform === 'darwin') {
    return {
      appPath: path.join(homeDir, 'Applications', 'Antigravity Borealis.app'),
      markerRel: path.join('Contents', 'Resources', 'borealis-launcher.json'),
    };
  }
  if (platform === 'linux') {
    return {
      desktopPath: path.join(homeDir, '.local', 'share', 'applications', 'antigravity-borealis.desktop'),
    };
  }
  return {};
}

function shortcutReceipt(paths) {
  return path.join(paths.dataDir, 'owned-shortcuts.json');
}

function ownedShortcuts(paths) {
  const file = shortcutReceipt(paths);
  validatePath(paths.homeDir, file);
  const hashes = readJsonSafe(file)?.hashes;
  return new Set(Array.isArray(hashes) ? hashes.filter(x => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x)) : []);
}

function saveShortcuts(paths, owned) {
  writeFileAtomicSync(shortcutReceipt(paths), JSON.stringify({ hashes: [...owned] }) + '\n');
}

function ensureShortcutPatched(paths, homeDir, isSandbox) {
  if (process.platform === 'win32') {
    const searchDirs = isSandbox
      ? [
          path.join(homeDir, 'Desktop'),
          path.join(homeDir, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
        ]
      : undefined;
    const links = winLnk.findAntigravityShortcuts({ homeDir, searchDirs });
    if (links.some((l) => l.hasFlag(CDP_FLAG))) {
      return { action: 'already-present', count: links.length, patched: [] };
    }
    const owned = ownedShortcuts(paths);
    const patched = [];
    for (const l of links) {
      const r = winLnk.patchShortcutArg(l.lnkPath, CDP_FLAG);
      if (r.ok && r.changed) {
        owned.add(r.fingerprint);
        try { saveShortcuts(paths, owned); }
        catch (err) {
          winLnk.removeShortcutArg(l.lnkPath, CDP_FLAG, owned);
          throw err;
        }
        patched.push(l.lnkPath);
      }
    }
    return { action: patched.length ? 'patched' : 'none-found', count: links.length, patched };
  }

  if (process.platform === 'darwin') {
    const { appPath, markerRel } = getManagedLauncherPaths(homeDir, 'darwin');
    const targetApp = '/Applications/Antigravity.app';
    if (!isSandbox && !fs.existsSync(targetApp)) return { action: 'none-found', patched: [] };
    const macOsDir = path.join(appPath, 'Contents', 'MacOS');
    const resDir = path.join(appPath, 'Contents', 'Resources');
    validatePath(homeDir, macOsDir);
    validatePath(homeDir, resDir);
    if (fs.existsSync(appPath) && readJsonSafe(path.join(appPath, markerRel))?.managedBy !== PLUGIN_ID) {
      throw new Error('unmanaged_launcher');
    }
    fs.mkdirSync(macOsDir, { recursive: true });
    fs.mkdirSync(resDir, { recursive: true });
    const execPath = path.join(macOsDir, 'launcher');
    const script = [
      '#!/bin/sh',
      `exec /usr/bin/open -na "${targetApp}" --args ${CDP_FLAG} "$@"`,
      '',
    ].join('\n');
    writeFileAtomicSync(execPath, script, { mode: 0o755 });
    const plist = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
      '<plist version="1.0"><dict>',
      '<key>CFBundleIdentifier</key><string>io.github.rmvdesi.borealis.launcher</string>',
      '<key>CFBundleName</key><string>Antigravity Borealis</string>',
      '<key>CFBundleExecutable</key><string>launcher</string>',
      '<key>CFBundlePackageType</key><string>APPL</string>',
      '</dict></plist>',
      '',
    ].join('\n');
    writeFileAtomicSync(path.join(appPath, 'Contents', 'Info.plist'), plist, { mode: 0o644 });
    writeFileAtomicSync(path.join(appPath, markerRel), `${JSON.stringify({ managedBy: PLUGIN_ID }, null, 2)}\n`);
    return { action: 'created-launcher', patched: [appPath] };
  }

  if (process.platform === 'linux') {
    const { desktopPath } = getManagedLauncherPaths(homeDir, 'linux');
    validatePath(homeDir, desktopPath);
    if (fs.existsSync(desktopPath) && !/^X-Borealis-Managed=true$/m.test(fs.readFileSync(desktopPath, 'utf8'))) {
      throw new Error('unmanaged_launcher');
    }
    fs.mkdirSync(path.dirname(desktopPath), { recursive: true });
    const desktop = [
      '[Desktop Entry]',
      'Version=1.0',
      'Type=Application',
      'Name=Antigravity Borealis',
      `Exec=antigravity ${CDP_FLAG} %U`,
      'Terminal=false',
      'Categories=Development;IDE;',
      `X-Borealis-Managed=true`,
      '',
    ].join('\n');
    writeFileAtomicSync(desktopPath, desktop, { mode: 0o644 });
    return { action: 'created-launcher', patched: [desktopPath] };
  }

  return { action: 'unsupported-platform', patched: [] };
}

function stripShortcutIfSafe(paths, homeDir, isSandbox) {
  if (isPrismInstalled(paths)) {
    return { action: 'kept-for-prism', removed: [] };
  }
  if (process.platform === 'win32') {
    const searchDirs = isSandbox
      ? [
          path.join(homeDir, 'Desktop'),
          path.join(homeDir, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
        ]
      : undefined;
    const links = winLnk.findAntigravityShortcuts({ homeDir, searchDirs });
    const owned = ownedShortcuts(paths);
    const removed = [];
    for (const l of links) {
      if (!owned.has(l.fingerprint)) continue;
      const r = winLnk.removeShortcutArg(l.lnkPath, CDP_FLAG, owned);
      if (r.ok && r.changed) removed.push(l.lnkPath);
    }
    return { action: removed.length ? 'stripped' : 'none', removed };
  }
  if (process.platform === 'darwin') {
    const { appPath, markerRel } = getManagedLauncherPaths(homeDir, 'darwin');
    validatePath(homeDir, path.join(appPath, markerRel));
    const marker = readJsonSafe(path.join(appPath, markerRel));
    if (marker?.managedBy === PLUGIN_ID) {
      fs.rmSync(appPath, { recursive: true, force: true });
      return { action: 'removed-launcher', removed: [appPath] };
    }
    return { action: 'none', removed: [] };
  }
  if (process.platform === 'linux') {
    const { desktopPath } = getManagedLauncherPaths(homeDir, 'linux');
    validatePath(homeDir, desktopPath);
    if (fs.existsSync(desktopPath)) {
      const content = fs.readFileSync(desktopPath, 'utf8');
      if (/^X-Borealis-Managed=true$/m.test(content)) {
        fs.unlinkSync(desktopPath);
        return { action: 'removed-launcher', removed: [desktopPath] };
      }
    }
    return { action: 'none', removed: [] };
  }
  return { action: 'none', removed: [] };
}

function runInstall(args) {
  const homeDir = args.targetHome || os.homedir();
  const isSandbox = Boolean(args.targetHome);
  const paths = resolvePaths({ homeDir });
  const { files, verified } = releaseFiles(args.sourceDir);
  const snapshot = readHostConfig(paths.hostConfigPath);
  const plugins = snapshot.data.plugins || {};
  const next = { ...snapshot.data, plugins: {
    ...plugins, [PLUGIN_ID]: { ...plugins[PLUGIN_ID], enabled: true },
  } };
  const stageDir = path.join(paths.pluginsDir, `.${PLUGIN_ID}.stage-${process.pid}-${Date.now()}`);
  fs.mkdirSync(paths.pluginsDir, { recursive: true });
  let copiedFiles = 0;
  try {
    fs.mkdirSync(stageDir);
    for (const file of files) {
      const dest = path.join(stageDir, file.path);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, file.data, { flag: 'wx', mode: file.path.endsWith('.sh') ? 0o755 : 0o644 });
      copiedFiles++;
    }
    const staged = verifyDlcDirectory(path.join(stageDir, 'prism-dlc'));
    if (!staged.ok || staged.manifest.integrity.signature !== verified.manifest.integrity.signature) {
      throw new Error('staged_dlc_changed');
    }
    const backup = stageDir + '.previous';
    const replacing = fs.existsSync(paths.pluginDir);
    if (replacing) fs.renameSync(paths.pluginDir, backup);
    try {
      fs.renameSync(stageDir, paths.pluginDir);
      try {
        saveHostConfig(paths.hostConfigPath, snapshot, next);
      } catch (err) {
        fs.renameSync(paths.pluginDir, stageDir);
        throw err;
      }
    } catch (err) {
      if (replacing) fs.renameSync(backup, paths.pluginDir);
      throw err;
    }
    if (replacing) fs.rmSync(backup, { recursive: true, force: true });
  } catch (err) {
    fs.rmSync(stageDir, { recursive: true, force: true });
    throw err;
  }

  const shortcut = args.noShortcut
    ? { action: 'skipped', patched: [] }
    : ensureShortcutPatched(paths, homeDir, isSandbox);

  let oldPrismDlcFound = fs.existsSync(paths.prismOldDlcDir);
  let oldPrismDlcCleaned = false;
  let oldPrismDlcHint = '';
  if (oldPrismDlcFound) {
    if (args.cleanPrismDlc) {
      fs.rmSync(paths.prismOldDlcDir, { recursive: true, force: true });
      if (fs.existsSync(paths.prismBundleCachePath)) {
        try { fs.unlinkSync(paths.prismBundleCachePath); } catch {}
      }
      oldPrismDlcCleaned = true;
      oldPrismDlcFound = false;
    } else {
      oldPrismDlcHint = '检测到旧版 Prism 主题库副本，可能导致 Prism 优先加载旧版本。可加 --clean-prism-dlc 自动清理并刷新缓存。';
    }
  }

  return {
    ok: true,
    action: 'install',
    version: verified.version,
    pluginDir: paths.pluginDir,
    hostConfigPath: paths.hostConfigPath,
    copiedFiles,
    shortcut,
    prismInstalled: isPrismInstalled(paths),
    oldPrismDlcFound,
    oldPrismDlcCleaned,
    oldPrismDlcHint,
  };
}

function runUninstall(args) {
  const homeDir = args.targetHome || os.homedir();
  const isSandbox = Boolean(args.targetHome);
  const paths = resolvePaths({ homeDir });

  const snapshot = readHostConfig(paths.hostConfigPath);
  const hostCfg = snapshot.data;
  let configUpdated = false;
  if (hostCfg && hostCfg.plugins && Object.prototype.hasOwnProperty.call(hostCfg.plugins, PLUGIN_ID)) {
    const nextPlugins = { ...hostCfg.plugins };
    delete nextPlugins[PLUGIN_ID];
    saveHostConfig(paths.hostConfigPath, snapshot, { ...hostCfg, plugins: nextPlugins });
    configUpdated = true;
  }

  let removedPlugin = false;
  if (fs.existsSync(paths.pluginDir)) {
    fs.rmSync(paths.pluginDir, { recursive: true, force: true });
    removedPlugin = true;
  }
  const shortcut = stripShortcutIfSafe(paths, homeDir, isSandbox);
  const retained = process.platform === 'win32' && shortcut.action === 'kept-for-prism'
    ? ownedShortcuts(paths) : new Set();
  let removedData = false;
  if (fs.existsSync(paths.dataDir)) {
    fs.rmSync(paths.dataDir, { recursive: true, force: true });
    removedData = true;
  }
  // Keep only one-way ownership receipts if Prism still needs these arguments.
  if (retained.size) saveShortcuts(paths, retained);

  return {
    ok: true,
    action: 'uninstall',
    configUpdated,
    removedPlugin,
    removedData,
    prismInstalled: isPrismInstalled(paths),
    shortcut,
  };
}

function runStatus(args) {
  const homeDir = args.targetHome || os.homedir();
  const paths = resolvePaths({ homeDir });
  const hostCfg = readJsonSafe(paths.hostConfigPath);
  const enabled = hostCfg?.plugins?.[PLUGIN_ID]?.enabled === true;
  const installed = fs.existsSync(path.join(paths.pluginDir, 'plugin.json'));
  const manifest = readJsonSafe(path.join(paths.pluginDir, 'prism-dlc', 'dlc.manifest.json'));
  const prismInstalled = isPrismInstalled(paths);
  const oldPrismDlcFound = fs.existsSync(paths.prismOldDlcDir);
  return {
    ok: true,
    action: 'status',
    installed,
    enabled,
    version: manifest?.version || null,
    pluginDir: paths.pluginDir,
    dataDir: paths.dataDir,
    prismInstalled,
    oldPrismDlcFound,
  };
}

function printHuman(res) {
  if (res.action === 'install') {
    console.log(`[Borealis] 安装成功！版本: v${res.version}，共写入 ${res.copiedFiles} 个文件`);
    console.log(`  插件目录: ${res.pluginDir}`);
    console.log(`  快捷方式: ${res.shortcut.action}${res.shortcut.patched?.length ? ` (${res.shortcut.patched.length})` : ''}`);
    if (res.prismInstalled) {
      console.log('  提示: 已检测到 Obsidian Prism，由 Prism 接管时暂停独立渲染和更新检查。');
    }
    if (res.oldPrismDlcCleaned) {
      console.log('  已清理旧版 Prism DLC 副本并刷新缓存。');
    } else if (res.oldPrismDlcHint) {
      console.log(`  注意: ${res.oldPrismDlcHint}`);
    }
  } else if (res.action === 'uninstall') {
    console.log(`[Borealis] 卸载完成（移除插件=${res.removedPlugin}，清理数据=${res.removedData}，更新配置=${res.configUpdated}）`);
    console.log(`  启动参数处理: ${res.shortcut.action}`);
  } else {
    console.log(`[Borealis] 状态: installed=${res.installed} enabled=${res.enabled} version=${res.version || 'none'} prismInstalled=${res.prismInstalled} oldPrismDlc=${res.oldPrismDlcFound}`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.action === 'help') {
    console.log('Usage: node tools/install.mjs [--install|--uninstall|--status] [--clean-prism-dlc] [--no-shortcut] [--target-home <dir>] [--json]');
    return;
  }
  if (args.action === 'install' && !args.json) {
    console.log('[Borealis Beta] 将登记插件并备份宿主设置。');
    if (!args.noShortcut) console.log('将检查启动器并按需加入本机调试参数。可用 --no-shortcut 跳过。');
  }
  const home = args.targetHome || os.homedir();
  const paths = resolvePaths({ homeDir: home });
  for (const file of [paths.pluginDir, paths.dataDir, paths.hostConfigPath]) validatePath(home, file);
  if (args.cleanPrismDlc) {
    validatePath(home, paths.prismOldDlcDir);
    validatePath(home, paths.prismBundleCachePath);
  }
  const result = args.action === 'status' ? runStatus(args)
    : withWriteLock(paths.hostConfigPath, () => args.action === 'install' ? runInstall(args) : runUninstall(args));
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else printHuman(result);
}

try {
  main();
} catch (err) {
  console.error(`[Borealis] ERROR: ${err?.message || err}`);
  process.exit(1);
}

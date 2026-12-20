#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PLUGIN_ID, resolvePaths } from '../standalone/constants.mjs';
import { verifyDlcDirectory } from '../standalone/dlc-loader.mjs';

const require = createRequire(import.meta.url);
const winLnk = require('../standalone/win-lnk.cjs');

const CDP_FLAG = '--remote-debugging-port=0';
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INSTALL_ITEMS = Object.freeze([
  'plugin.json',
  'package.json',
  'sidecars',
  'standalone',
  'tools',
  'themes',
  'assets/native-theme',
  'prism-dlc',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
]);
const SKIP_NAMES = new Set(['.git', 'node_modules', 'tests', 'dist', '.DS_Store', 'Thumbs.db']);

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

function writeJsonAtomicWithBackup(fp, data) {
  const dir = path.dirname(fp);
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(fp)) {
    fs.copyFileSync(fp, `${fp}.bak`);
  }
  const tmp = path.join(dir, `.${path.basename(fp)}.tmp-${process.pid}-${Date.now()}`);
  try {
    fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
    fs.renameSync(tmp, fp);
  } catch (err) {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    throw err;
  }
}

function copyTreeClean(src, dst) {
  const st = fs.lstatSync(src);
  if (st.isSymbolicLink()) return 0;
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    let count = 0;
    for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
      if (SKIP_NAMES.has(ent.name) || ent.name.endsWith('.tmp') || ent.name.endsWith('.log')) continue;
      count += copyTreeClean(path.join(src, ent.name), path.join(dst, ent.name));
    }
    return count;
  }
  if (st.isFile()) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    if (process.platform !== 'win32' && src.endsWith('.sh')) {
      try { fs.chmodSync(dst, 0o755); } catch {}
    }
    return 1;
  }
  return 0;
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
    const patched = [];
    for (const l of links) {
      const r = winLnk.patchShortcutArg(l.lnkPath, CDP_FLAG);
      if (r.ok && r.changed) patched.push(l.lnkPath);
    }
    return { action: patched.length ? 'patched' : 'none-found', count: links.length, patched };
  }

  if (process.platform === 'darwin') {
    const { appPath, markerRel } = getManagedLauncherPaths(homeDir, 'darwin');
    const targetApp = '/Applications/Antigravity.app';
    if (!isSandbox && !fs.existsSync(targetApp)) return { action: 'none-found', patched: [] };
    const macOsDir = path.join(appPath, 'Contents', 'MacOS');
    const resDir = path.join(appPath, 'Contents', 'Resources');
    fs.mkdirSync(macOsDir, { recursive: true });
    fs.mkdirSync(resDir, { recursive: true });
    const execPath = path.join(macOsDir, 'launcher');
    const script = [
      '#!/bin/sh',
      `exec /usr/bin/open -na "${targetApp}" --args ${CDP_FLAG} "$@"`,
      '',
    ].join('\n');
    fs.writeFileSync(execPath, script, 'utf8');
    try { fs.chmodSync(execPath, 0o755); } catch {}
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
    fs.writeFileSync(path.join(appPath, 'Contents', 'Info.plist'), plist, 'utf8');
    fs.writeFileSync(path.join(appPath, markerRel), `${JSON.stringify({ managedBy: PLUGIN_ID }, null, 2)}\n`, 'utf8');
    return { action: 'created-launcher', patched: [appPath] };
  }

  if (process.platform === 'linux') {
    const { desktopPath } = getManagedLauncherPaths(homeDir, 'linux');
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
    fs.writeFileSync(desktopPath, desktop, 'utf8');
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
    const removed = [];
    for (const l of links) {
      const r = winLnk.removeShortcutArg(l.lnkPath, CDP_FLAG);
      if (r.ok && r.changed) removed.push(l.lnkPath);
    }
    return { action: removed.length ? 'stripped' : 'none', removed };
  }
  if (process.platform === 'darwin') {
    const { appPath, markerRel } = getManagedLauncherPaths(homeDir, 'darwin');
    const marker = readJsonSafe(path.join(appPath, markerRel));
    if (marker?.managedBy === PLUGIN_ID) {
      fs.rmSync(appPath, { recursive: true, force: true });
      return { action: 'removed-launcher', removed: [appPath] };
    }
    return { action: 'none', removed: [] };
  }
  if (process.platform === 'linux') {
    const { desktopPath } = getManagedLauncherPaths(homeDir, 'linux');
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
  const srcDlc = path.join(args.sourceDir, 'prism-dlc');
  const verified = verifyDlcDirectory(srcDlc);
  if (!verified || verified.ok !== true) {
    throw new Error(`Borealis prism-dlc signature check failed: ${verified?.error || verified?.reason || 'unknown'}`);
  }

  const stageDir = path.join(paths.pluginsDir, `.${PLUGIN_ID}.stage-${process.pid}-${Date.now()}`);
  fs.mkdirSync(paths.pluginsDir, { recursive: true });
  let copiedFiles = 0;
  try {
    fs.mkdirSync(stageDir, { recursive: true });
    for (const item of INSTALL_ITEMS) {
      const src = path.join(args.sourceDir, item);
      if (!fs.existsSync(src)) continue;
      copiedFiles += copyTreeClean(src, path.join(stageDir, item));
    }
    if (fs.existsSync(paths.pluginDir)) {
      const backupDir = path.join(paths.pluginsDir, `.${PLUGIN_ID}.bak-${process.pid}-${Date.now()}`);
      fs.renameSync(paths.pluginDir, backupDir);
      try {
        fs.renameSync(stageDir, paths.pluginDir);
        fs.rmSync(backupDir, { recursive: true, force: true });
      } catch (err) {
        if (!fs.existsSync(paths.pluginDir) && fs.existsSync(backupDir)) {
          fs.renameSync(backupDir, paths.pluginDir);
        }
        throw err;
      }
    } else {
      fs.renameSync(stageDir, paths.pluginDir);
    }
  } catch (err) {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
    throw err;
  }

  const hostCfg = readJsonSafe(paths.hostConfigPath) || {};
  const prevPlugins = hostCfg.plugins && typeof hostCfg.plugins === 'object' && !Array.isArray(hostCfg.plugins)
    ? hostCfg.plugins
    : {};
  const nextHostCfg = {
    ...hostCfg,
    plugins: {
      ...prevPlugins,
      [PLUGIN_ID]: { ...(prevPlugins[PLUGIN_ID] || {}), enabled: true },
    },
  };
  writeJsonAtomicWithBackup(paths.hostConfigPath, nextHostCfg);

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

  const hostCfg = readJsonSafe(paths.hostConfigPath);
  let configUpdated = false;
  if (hostCfg && hostCfg.plugins && Object.prototype.hasOwnProperty.call(hostCfg.plugins, PLUGIN_ID)) {
    const nextPlugins = { ...hostCfg.plugins };
    delete nextPlugins[PLUGIN_ID];
    writeJsonAtomicWithBackup(paths.hostConfigPath, { ...hostCfg, plugins: nextPlugins });
    configUpdated = true;
  }

  let removedPlugin = false;
  if (fs.existsSync(paths.pluginDir)) {
    fs.rmSync(paths.pluginDir, { recursive: true, force: true });
    removedPlugin = true;
  }
  let removedData = false;
  if (fs.existsSync(paths.dataDir)) {
    fs.rmSync(paths.dataDir, { recursive: true, force: true });
    removedData = true;
  }
  const shortcut = stripShortcutIfSafe(paths, homeDir, isSandbox);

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
      console.log('  提示: 已检测到 Obsidian Prism，将自动协同让位给 Prism 渲染并保持后台更新值守。');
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
  const result = args.action === 'install'
    ? runInstall(args)
    : args.action === 'uninstall'
      ? runUninstall(args)
      : runStatus(args);
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else printHuman(result);
}

try {
  main();
} catch (err) {
  console.error(`[Borealis] ERROR: ${err?.message || err}`);
  process.exit(1);
}

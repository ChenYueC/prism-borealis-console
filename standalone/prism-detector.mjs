import fs from 'node:fs';
import path from 'node:path';
import { writeFileAtomicSync } from './config-store.mjs';
import { MAX_METADATA_BYTES, resolvePaths } from './constants.mjs';

function readRegularJsonSync(filePath, maxBytes = MAX_METADATA_BYTES) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > maxBytes) return null;
    const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function defaultIsPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    // Signal 0 is silent & AV-safe on Windows/macOS/Linux (never spawns PowerShell/tasklist).
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

export function readDaemonLock(pidFile) {
  try {
    if (!pidFile || !fs.existsSync(pidFile)) return { pid: 0, token: '', valid: false };
    const st = fs.lstatSync(pidFile);
    if (st.isSymbolicLink() || !st.isFile() || st.size > 4096) {
      return { pid: 0, token: '', valid: false };
    }
    const raw = fs.readFileSync(pidFile, 'utf8').trim();
    if (!raw) return { pid: 0, token: '', valid: false };
    if (/^\d+$/.test(raw)) {
      const pid = Number.parseInt(raw, 10);
      return { pid: Number.isInteger(pid) && pid > 0 ? pid : 0, token: '', valid: pid > 0 };
    }
    const parsed = JSON.parse(raw);
    const pid = Number(parsed?.pid);
    const token = typeof parsed?.token === 'string' ? parsed.token.trim() : '';
    const valid = Number.isInteger(pid) && pid > 0;
    return { pid: valid ? pid : 0, token, valid };
  } catch {
    return { pid: 0, token: '', valid: false };
  }
}

const PRISM_IDS = Object.freeze(['obsidian-prism', 'antigravity-prism']);

function readPluginEntry(cfg, id) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return null;
  const nested = cfg.plugins && typeof cfg.plugins === 'object' && !Array.isArray(cfg.plugins)
    ? cfg.plugins[id]
    : undefined;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) return nested;
  const direct = cfg[id];
  if (direct && typeof direct === 'object' && !Array.isArray(direct)) return direct;
  return null;
}

function resolveEnabledState(hostCfg, pluginsCfg) {
  const obsEntries = [readPluginEntry(hostCfg, 'obsidian-prism'), readPluginEntry(pluginsCfg, 'obsidian-prism')].filter(Boolean);
  for (const e of obsEntries) {
    if (e.enabled === false) return { enabled: false, explicitEnabled: false };
  }
  for (const e of obsEntries) {
    if (e.enabled === true) return { enabled: true, explicitEnabled: true };
  }
  const legacyEntries = [readPluginEntry(hostCfg, 'antigravity-prism'), readPluginEntry(pluginsCfg, 'antigravity-prism')].filter(Boolean);
  for (const e of legacyEntries) {
    if (e.enabled === false) return { enabled: false, explicitEnabled: false };
  }
  for (const e of legacyEntries) {
    if (e.enabled === true) return { enabled: true, explicitEnabled: true };
  }
  return { enabled: true, explicitEnabled: false };
}

export function detectPrismStatus(opts = {}) {
  const paths = resolvePaths(opts);
  const prismManifestPath = path.join(paths.prismPluginDir, 'plugin.json');
  const manifest = readRegularJsonSync(prismManifestPath);
  const validName = !manifest?.name || PRISM_IDS.includes(String(manifest.name).trim());
  const installed = Boolean(manifest && validName);

  if (!installed) {
    return {
      installed: false,
      enabled: false,
      explicitEnabled: false,
      daemonAlive: false,
      active: false,
      shouldYield: false,
      pid: 0,
      reason: 'not-installed',
    };
  }

  const hostCfg = readRegularJsonSync(paths.hostConfigPath);
  const pluginsCfg = readRegularJsonSync(paths.pluginsConfigPath);
  const { enabled, explicitEnabled } = resolveEnabledState(hostCfg, pluginsCfg);

  if (!enabled) {
    return {
      installed: true,
      enabled: false,
      explicitEnabled: false,
      daemonAlive: false,
      active: false,
      shouldYield: false,
      pid: 0,
      reason: 'disabled-in-host-config',
    };
  }

  const lock = readDaemonLock(path.join(paths.prismPluginDir, '.daemon.pid'));
  const checkAlive = typeof opts.isPidAlive === 'function' ? opts.isPidAlive : defaultIsPidAlive;
  let daemonAlive = false;
  if (lock.valid && lock.pid > 0) {
    try {
      daemonAlive = Boolean(checkAlive(lock.pid, lock));
    } catch {
      daemonAlive = false;
    }
  }

  return {
    installed: true,
    enabled: true,
    explicitEnabled,
    daemonAlive,
    active: daemonAlive,
    shouldYield: Boolean(daemonAlive || explicitEnabled),
    pid: daemonAlive ? lock.pid : 0,
    reason: daemonAlive ? 'daemon-alive' : (lock.valid ? 'pid-not-alive' : 'no-pid-lock'),
  };
}

export function notifyPrismConfigRefresh(opts = {}) {
  const paths = resolvePaths(opts);
  const clearCache = opts.clearBundleCache !== false;
  let cacheCleared = false;
  let configTouched = false;

  if (clearCache) {
    try {
      if (fs.existsSync(paths.prismBundleCachePath)) {
        const dirSt = fs.lstatSync(path.dirname(paths.prismBundleCachePath));
        const fileSt = fs.lstatSync(paths.prismBundleCachePath);
        if (!dirSt.isSymbolicLink() && !fileSt.isSymbolicLink() && fileSt.isFile()) {
          fs.unlinkSync(paths.prismBundleCachePath);
          cacheCleared = true;
        }
      }
    } catch {}
  }

  try {
    const cfg = readRegularJsonSync(paths.prismConfigPath);
    if (cfg) {
      const next = { ...cfg, _borealisSyncAt: Date.now() };
      writeFileAtomicSync(paths.prismConfigPath, `${JSON.stringify(next, null, 2)}\n`);
      configTouched = true;
    }
  } catch {
    configTouched = false;
  }

  return { ok: cacheCleared || configTouched, cacheCleared, configTouched };
}

// Explicit enablement survives PID changes. Watch parent directories so atomic
// replacements and plugin removal wake the sidecar without a periodic timer.
export function watchPrismOwnership(paths, persistent, wake) {
  // Windows Node libuv fs.watch aborts via an uncatchable C assertion (fs-event.c:72)
  // when atomic renameSync occurs inside a watched directory; fall back to polling.
  if (process.platform === 'win32') return null;
  const targets = new Map();
  for (const file of [paths.hostConfigPath, paths.pluginsConfigPath, paths.prismPluginDir,
    path.join(paths.prismPluginDir, 'plugin.json')]) {
    const parent = path.dirname(file);
    if (!targets.has(parent)) targets.set(parent, new Set());
    targets.get(parent).add(path.basename(file).toLowerCase());
  }
  const handles = [];
  let active = true;
  const close = () => {
    active = false;
    for (const watcher of handles.splice(0)) watcher.close();
  };
  const signal = () => {
    if (!active) return;
    close();
    wake();
  };
  try {
    for (const [dir, names] of targets) {
      const watcher = fs.watch(dir, { persistent }, (_, name) => {
        if (!name || names.has(String(name).toLowerCase())) signal();
      });
      handles.push(watcher);
      watcher.once('error', signal);
      watcher.once('close', signal);
    }
    return close;
  } catch {
    close();
    return null;
  }
}

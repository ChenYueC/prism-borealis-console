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

function readDaemonLock(pidFile) {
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

export function detectPrismStatus(opts = {}) {
  const paths = resolvePaths(opts);
  const prismManifestPath = path.join(paths.prismPluginDir, 'plugin.json');
  const installed = (() => {
    try {
      const st = fs.lstatSync(prismManifestPath);
      return !st.isSymbolicLink() && st.isFile();
    } catch {
      return false;
    }
  })();

  if (!installed) {
    return {
      installed: false,
      enabled: false,
      daemonAlive: false,
      active: false,
      pid: 0,
      reason: 'not-installed',
    };
  }

  const hostCfg = readRegularJsonSync(paths.hostConfigPath);
  let enabled = true;
  if (hostCfg?.plugins?.['obsidian-prism']?.enabled === false) {
    enabled = false;
  } else if (
    hostCfg?.plugins?.['antigravity-prism']?.enabled === false
    && !hostCfg?.plugins?.['obsidian-prism']
  ) {
    enabled = false;
  }

  if (!enabled) {
    return {
      installed: true,
      enabled: false,
      daemonAlive: false,
      active: false,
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
    daemonAlive,
    active: daemonAlive,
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

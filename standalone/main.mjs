#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAssetRpcHandler } from './asset-rpc.mjs';
import { createAutoUpdater } from './auto-updater.mjs';
import { CdpSession, discoverActivePort, listPages } from './cdp-client.mjs';
import {
  patchStandaloneConfig,
  readStandaloneConfig,
  writeFileAtomicSync,
} from './config-store.mjs';
import { resolvePaths } from './constants.mjs';
import { buildStandalonePayload, verifyDlcZipEntries } from './dlc-loader.mjs';
import {
  defaultIsPidAlive,
  detectPrismStatus,
  notifyPrismConfigRefresh,
} from './prism-detector.mjs';

const BINDINGS = Object.freeze([
  '__agPrismSetting',
  '__agPrismThemeAssetCall',
  '__agBrStandaloneAction',
]);

const DESTROY_EXPR = `(() => {
  const owned = Boolean(window.__agBrStandaloneInjected || window.__agBorealisStandalone);
  try { window.__agBorealisStandalone?.destroy?.(); } catch {}
  if (owned) {
    try { window.__agPrismThemePack?.destroy?.(); } catch {}
  }
  try { delete window.__agBrStandaloneInjected; } catch {}
  return { ok: true, owned };
})()`;

const PROBE_EXPR = `(() => {
  const hasRealPrism = Boolean(window.__agPrism) && !window.__agBrStandaloneInjected;
  const pack = window.__agPrismThemePack;
  const st = pack?.getStatus?.()?.status || '';
  return {
    hasRealPrism,
    hasPack: Boolean(pack && st !== 'destroyed'),
    codeHash: String(pack?.__borealisCodeHash || ''),
    hasStandalone: Boolean(window.__agBorealisStandalone),
  };
})()`;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function claimPidLock(pidLockPath) {
  const token = `${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    if (fs.existsSync(pidLockPath)) {
      const st = fs.lstatSync(pidLockPath);
      if (!st.isSymbolicLink() && st.isFile() && st.size <= 4096) {
        const cur = JSON.parse(fs.readFileSync(pidLockPath, 'utf8'));
        const prevPid = Number(cur?.pid);
        if (Number.isInteger(prevPid) && prevPid > 0 && prevPid !== process.pid && defaultIsPidAlive(prevPid)) {
          return { ok: false, token: '', holderPid: prevPid };
        }
      }
    }
  } catch {}
  writeFileAtomicSync(
    pidLockPath,
    `${JSON.stringify({ pid: process.pid, token, startedAt: Date.now() })}\n`,
  );
  return { ok: true, token, holderPid: process.pid };
}

function releasePidLock(pidLockPath, token) {
  if (!pidLockPath || !token) return;
  try {
    if (!fs.existsSync(pidLockPath)) return;
    const st = fs.lstatSync(pidLockPath);
    if (st.isSymbolicLink() || !st.isFile()) return;
    const cur = JSON.parse(fs.readFileSync(pidLockPath, 'utf8'));
    if (cur?.token === token) fs.unlinkSync(pidLockPath);
  } catch {}
}

function readShimSource(pluginDir) {
  const candidates = [
    path.join(pluginDir, 'standalone', 'standalone-shim.js'),
    path.join(__dirname, 'standalone-shim.js'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && !fs.lstatSync(p).isSymbolicLink()) {
        return fs.readFileSync(p, 'utf8');
      }
    } catch {}
  }
  return '';
}

function buildInjectExpr(payload) {
  const initJson = JSON.stringify(payload.configPayload);
  const cssJson = JSON.stringify(payload.cssText);
  const hashJson = JSON.stringify(payload.codeHash);
  return `(() => {
    const __c = ${initJson};
    const __css = ${cssJson};
    window.__agBrStandaloneInjected = true;
    window.__agBrStandaloneInit = __c;
    window.__agPrismBorealisCss = __css;
    ${payload.jsBundle}
    const api = window.__agPrismThemePack;
    if (!api || typeof api.init !== 'function') return { ok: false, reason: 'pack-mount-failed' };
    api.__borealisCodeHash = ${hashJson};
    const cfg = Object.assign({}, __c, { cssText: __css });
    api.init(cfg);
    return { ok: true, codeHash: ${hashJson} };
  })()`;
}

function buildSyncExpr(payload, includeCss = false) {
  const baseCfg = includeCss
    ? { ...payload.configPayload, cssText: payload.cssText }
    : { ...payload.configPayload };
  const cfgJson = JSON.stringify(baseCfg);
  const updJson = JSON.stringify(payload.configPayload.updateStatus || {});
  const cssAssign = includeCss
    ? 'window.__agPrismBorealisCss = __c.cssText;'
    : "if (typeof window.__agPrismBorealisCss === 'string') __c.cssText = window.__agPrismBorealisCss;";
  return `(() => {
    const __c = ${cfgJson};
    ${cssAssign}
    window.__agBrStandaloneInit = __c;
    try { window.__agBorealisStandalone?.syncConfig?.(__c); } catch {}
    try { window.__agBorealisStandalone?.syncUpdateState?.(${updJson}); } catch {}
    try { window.__agPrismThemePack?.syncConfig?.(__c); } catch {}
    return { ok: true, mode: 'sync' };
  })()`;
}

function makeSyncSig(payload) {
  return `${payload.codeHash}\n${JSON.stringify(payload.configPayload || {})}`;
}

function fileStatSig(filePath) {
  try {
    const st = fs.lstatSync(filePath);
    return `${st.isSymbolicLink() ? 'L' : (st.isFile() ? 'F' : 'O')}:${st.size}:${st.mtimeMs}:${st.ctimeMs}`;
  } catch {
    return 'MISSING';
  }
}

function readLockPidLite(pidFile) {
  try {
    const st = fs.lstatSync(pidFile);
    if (st.isSymbolicLink() || !st.isFile() || st.size > 4096) return null;
    const raw = fs.readFileSync(pidFile, 'utf8').trim();
    if (!raw) return null;
    if (/^\d+$/.test(raw)) {
      const pid = Number.parseInt(raw, 10);
      return pid > 0 ? { pid, token: '', valid: true } : null;
    }
    const parsed = JSON.parse(raw);
    const pid = Number(parsed?.pid);
    const token = typeof parsed?.token === 'string' ? parsed.token.trim() : '';
    return Number.isInteger(pid) && pid > 0 ? { pid, token, valid: true } : null;
  } catch {
    return null;
  }
}

export function createStandaloneDaemon(opts = {}) {
  const paths = resolvePaths({
    pluginDir: opts.pluginDir || path.resolve(__dirname, '..'),
    ...opts,
  });
  const pollMs = Math.max(50, Math.min(10_000, Number(opts.pollIntervalMs) || 2500));
  const yieldPollMs = Math.max(50, Math.min(60_000, Number(opts.yieldPollIntervalMs) || 7500));
  const keepAlive = Boolean(opts.keepAlive);
  const logger = opts.logger === null ? null : (typeof opts.logger === 'function' ? opts.logger : (msg) => console.log(msg));
  const sessions = new Map();
  let mode = 'INIT';
  let running = false;
  let ticking = false;
  let pollTimer = null;
  let pidToken = '';
  let cachedPayload = null;
  let updater = null;
  let updaterActive = false;
  let lastLogKey = '';
  const prismOpts = opts.isPidAlive ? { ...paths, isPidAlive: opts.isPidAlive } : paths;
  const prismManifestPath = path.join(paths.prismPluginDir, 'plugin.json');
  const prismPidPath = path.join(paths.prismPluginDir, '.daemon.pid');
  const checkPrismPidAlive = typeof opts.isPidAlive === 'function' ? opts.isPidAlive : defaultIsPidAlive;
  let prismCache = null;
  let assetHandler = null;
  const getAssetHandler = () => {
    if (!assetHandler) assetHandler = createAssetRpcHandler(paths.dlcDir);
    return assetHandler;
  };
  const logOnce = (key, msg) => {
    if (!logger || lastLogKey === key) return;
    lastLogKey = key;
    try { logger(msg); } catch {}
  };

  const detectPrismStatusCached = () => {
    const manifestSig = fileStatSig(prismManifestPath);
    const hostCfgSig = fileStatSig(paths.hostConfigPath);
    const pluginsCfgSig = fileStatSig(paths.pluginsConfigPath);
    const pidSig = fileStatSig(prismPidPath);
    if (
      prismCache
      && prismCache.manifestSig === manifestSig
      && prismCache.hostCfgSig === hostCfgSig
      && prismCache.pluginsCfgSig === pluginsCfgSig
      && prismCache.pidSig === pidSig
    ) {
      if (!prismCache.status.installed || !prismCache.status.enabled || !prismCache.lock) {
        return prismCache.status;
      }
      let aliveNow = false;
      try { aliveNow = Boolean(checkPrismPidAlive(prismCache.lock.pid, prismCache.lock)); } catch { aliveNow = false; }
      if (aliveNow === prismCache.status.daemonAlive) return prismCache.status;
    }
    const status = detectPrismStatus(prismOpts);
    const lock = status.installed && status.enabled && pidSig !== 'MISSING'
      ? readLockPidLite(prismPidPath)
      : null;
    prismCache = { manifestSig, hostCfgSig, pluginsCfgSig, pidSig, lock, status };
    return status;
  };

  const getUpdateStatus = () => updater?.getStatus?.() || {};

  const loadPayload = (forceRebuild = false) => {
    const cfg = readStandaloneConfig(paths.configPath);
    const upd = getUpdateStatus();
    const cfgPatch = {
      borealisHomePreset: cfg.borealisHomePreset,
      themeOverride: cfg.themeOverride,
      motionLevel: cfg.motionLevel,
      performanceMode: cfg.performanceMode,
      targetFps: cfg.targetFps,
      batterySaver: cfg.batterySaver,
      sidebarCompact: cfg.sidebarCompact,
      soundEnabled: cfg.soundEnabled,
      themePrefs: cfg.themePrefs,
      autoUpdate: cfg.autoUpdate,
      updateStatus: upd,
    };
    if (!forceRebuild && cachedPayload?.ok) {
      return {
        ...cachedPayload,
        configPayload: {
          ...cachedPayload.configPayload,
          ...cfgPatch,
        },
      };
    }
    const shimJs = readShimSource(paths.pluginDir);
    const built = buildStandalonePayload(paths.dlcDir, shimJs, cfg, upd, opts);
    if (built.ok) {
      const merged = {
        ...built,
        configPayload: {
          ...built.configPayload,
          ...cfgPatch,
        },
      };
      cachedPayload = merged;
      return merged;
    }
    return built;
  };

  const broadcastUpdateState = async (status) => {
    const json = JSON.stringify(status || {});
    const expr = `(() => { try { window.__agBorealisStandalone?.syncUpdateState?.(${json}); } catch {} return true; })()`;
    await Promise.allSettled(
      [...sessions.values()].map((s) => (
        s.closed ? Promise.resolve() : s.send('Runtime.evaluate', { expression: expr, returnByValue: true }, 2000)
      )),
    );
  };

  const broadcastConfigSync = async () => {
    const payload = loadPayload(false);
    if (!payload.ok) return;
    const sig = makeSyncSig(payload);
    const expr = buildSyncExpr(payload, false);
    await Promise.allSettled(
      [...sessions.values()].map(async (s) => {
        if (s.closed || s.__brSyncSig === sig) return;
        await s.send('Runtime.evaluate', { expression: expr, returnByValue: true }, 2500);
        s.__brSyncSig = sig;
      }),
    );
  };

  const destroyAndDetachAll = async (sendTeardown = true) => {
    const active = [...sessions.entries()];
    sessions.clear();
    await Promise.allSettled(
      active.map(async ([, session]) => {
        try {
          session.__brBound = false;
          if (sendTeardown && !session.closed) {
            await session.send('Runtime.evaluate', { expression: DESTROY_EXPR, returnByValue: true }, 1200);
          }
        } catch {}
        session.close();
      }),
    );
  };

  const clearPollTimer = () => {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
  };

  const scheduleNext = () => {
    clearPollTimer();
    if (!running) return;
    const waitMs = mode === 'YIELD_TO_PRISM' ? yieldPollMs : pollMs;
    pollTimer = setTimeout(() => {
      pollTimer = null;
      void tick().finally(() => {
        if (running) scheduleNext();
      });
    }, waitMs);
    if (!keepAlive) pollTimer?.unref?.();
  };

  const stopUpdater = () => {
    if (!updaterActive) return;
    updaterActive = false;
    try { updater?.stop?.(); } catch {}
  };

  const startUpdater = () => {
    if (!updater) initUpdater();
    if (updaterActive) return;
    updaterActive = true;
    updater?.start?.();
  };

  const enterYield = async (sendTeardown = true, reason = 'obsidian-prism-active') => {
    const changed = mode !== 'YIELD_TO_PRISM';
    mode = 'YIELD_TO_PRISM';
    stopUpdater();
    await destroyAndDetachAll(sendTeardown);
    cachedPayload = null;
    assetHandler = null;
    if (changed) {
      logOnce(`yield:${reason}`, `[borealis-standalone] Yielding to Obsidian Prism (${reason}); 0-CDP standby (${yieldPollMs}ms poll).`);
    }
  };

  const handleBindingCall = async (session, params) => {
    const name = String(params?.name || '');
    const raw = params?.payload;
    if (name === '__agPrismThemeAssetCall') {
      await getAssetHandler()(raw, async (reqId, errMsg, dataObj) => {
        if (session.closed) return;
        const expr = `window.__agPrismThemeAssetResolve?.(${JSON.stringify(reqId)},${JSON.stringify(errMsg)},${JSON.stringify(dataObj)})`;
        await session.send('Runtime.evaluate', { expression: expr, returnByValue: true }, 4000).catch(() => {});
      });
      return;
    }

    let msg;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (name === '__agPrismSetting') {
      if (msg.action === 'patch-batch' && msg.entries && typeof msg.entries === 'object') {
        patchStandaloneConfig(msg.entries, paths.configPath);
        await broadcastConfigSync();
      }
      return;
    }

    if (name === '__agBrStandaloneAction') {
      const action = String(msg.action || '');
      if (action === 'set-auto-update') {
        patchStandaloneConfig({ autoUpdate: Boolean(msg.enabled) }, paths.configPath);
        await broadcastUpdateState(getUpdateStatus());
        await broadcastConfigSync();
      } else if (action === 'check-update') {
        await updater?.checkNow?.({ manual: true });
      } else if (action === 'apply-update') {
        await updater?.applyPending?.();
      } else if (action === 'patch-config' && msg.patch && typeof msg.patch === 'object') {
        patchStandaloneConfig(msg.patch, paths.configPath);
        await broadcastConfigSync();
      } else if (action === 'toggle-theme') {
        const nextPol = msg.polarity === 'light' || msg.polarity === 'dark' ? msg.polarity : 'dark';
        patchStandaloneConfig({ themeOverride: nextPol }, paths.configPath);
        await broadcastConfigSync();
      }
    }
  };

  const ensureBindings = async (session) => {
    try {
      await session.send('Runtime.enable', {}, 3000);
      let allOk = true;
      for (const binding of BINDINGS) {
        await session.send('Runtime.addBinding', { name: binding }, 3000).catch(() => {
          allOk = false;
        });
      }
      session.__brBound = allOk;
    } catch (err) {
      session.__brBound = false;
      throw err;
    }
  };

  const attachAndSyncTarget = async (target, payload) => {
    const id = String(target.id || target.webSocketDebuggerUrl);
    let session = sessions.get(id);
    if (!session || session.closed) {
      session = await CdpSession.connect(target.webSocketDebuggerUrl, opts);
      session.onClose = () => {
        session.__brBound = false;
        if (sessions.get(id) === session) sessions.delete(id);
      };
      session.onEvent('Runtime.executionContextsCleared', () => {
        session.__brBound = false;
        session.__brSyncSig = '';
      });
      session.onEvent('Runtime.bindingCalled', (p) => { void handleBindingCall(session, p); });
      sessions.set(id, session);
    }

    const probeRes = await session.send(
      'Runtime.evaluate',
      { expression: PROBE_EXPR, returnByValue: true },
      3000,
    );
    const probe = probeRes?.result?.value || {};
    if (probe.hasRealPrism) {
      await enterYield(Boolean(probe.hasStandalone), 'runtime-prism-detected');
      return 'yielded';
    }

    if (!session.__brBound || !probe.hasPack || !probe.hasStandalone) {
      session.__brBound = false;
      await ensureBindings(session);
    }
    const syncSig = makeSyncSig(payload);
    if (probe.hasPack && probe.codeHash === payload.codeHash && probe.hasStandalone) {
      if (session.__brSyncSig === syncSig) return 'unchanged';
      await session.send(
        'Runtime.evaluate',
        { expression: buildSyncExpr(payload, false), returnByValue: true },
        3500,
      );
      session.__brSyncSig = syncSig;
      return 'synced';
    }
    await session.send(
      'Runtime.evaluate',
      { expression: buildInjectExpr(payload), returnByValue: true },
      8000,
    );
    session.__brSyncSig = syncSig;
    return 'injected';
  };

  const tick = async () => {
    if (!running || ticking) return;
    ticking = true;
    try {
      const prism = detectPrismStatusCached();
      if (prism.shouldYield) {
        await enterYield(sessions.size > 0, prism.explicitEnabled && !prism.daemonAlive ? 'enabled-in-host-config' : prism.reason);
        return;
      }
      if (mode !== 'ALONE') {
        const wasYield = mode === 'YIELD_TO_PRISM';
        mode = 'ALONE';
        if (wasYield) {
          logOnce(`alone:${prism.reason}`, `[borealis-standalone] Obsidian Prism inactive (${prism.reason}); resuming standalone ALONE mode.`);
        } else {
          logOnce(`alone:init:${prism.reason}`, `[borealis-standalone] Starting standalone ALONE mode (${prism.reason}).`);
        }
      }
      startUpdater();
      const port = discoverActivePort(opts);
      if (!port) {
        await destroyAndDetachAll(false);
        return;
      }
      const pages = await listPages(port, opts).catch(() => []);
      if (!pages.length) return;
      const aliveIds = new Set(pages.map((t) => String(t.id || t.webSocketDebuggerUrl)));
      for (const [id, session] of [...sessions.entries()]) {
        if (!aliveIds.has(id) || session.closed) {
          sessions.delete(id);
          session.close();
        }
      }
      const payload = loadPayload(false);
      if (!payload.ok) return;
      for (const page of pages) {
        if (!running) break;
        const outcome = await attachAndSyncTarget(page, payload).catch(() => 'error');
        if (outcome === 'yielded') break;
      }
    } finally {
      ticking = false;
    }
  };

  const initUpdater = () => {
    updater = createAutoUpdater({
      pluginDir: paths.pluginDir,
      dlcDir: paths.dlcDir,
      configPath: paths.configPath,
      statePath: paths.statePath,
      verifyDlcZipEntries,
      isPrismActive: () => Boolean(detectPrismStatusCached().shouldYield),
      notifyPrismRefresh: () => notifyPrismConfigRefresh(paths),
      onStateChange: (status) => { void broadcastUpdateState(status); },
      onApplied: () => {
        cachedPayload = null;
        assetHandler = null;
        void tick();
      },
      fetchImpl: opts.fetchImpl,
      pubkeys: opts.pubkeys,
    });
  };

  const start = async ({ claimPid = true } = {}) => {
    if (running) return { ok: true, mode };
    if (claimPid) {
      const lock = claimPidLock(paths.pidLockPath);
      if (!lock.ok) return { ok: false, reason: 'already_running', holderPid: lock.holderPid };
      pidToken = lock.token;
    }
    running = true;
    // Fast synchronous local filesystem pre-check: 0 CDP, 0 DOM, 0 updater if Prism owns the host.
    const initialPrism = detectPrismStatusCached();
    if (initialPrism.shouldYield) {
      await enterYield(false, initialPrism.explicitEnabled && !initialPrism.daemonAlive ? 'enabled-in-host-config' : initialPrism.reason);
      scheduleNext();
      return { ok: true, mode };
    }
    await tick();
    scheduleNext();
    return { ok: true, mode };
  };

  const stop = async () => {
    if (!running) return;
    running = false;
    clearPollTimer();
    stopUpdater();
    await Promise.race([
      destroyAndDetachAll(true),
      new Promise((resolve) => {
        const t = setTimeout(resolve, 2000);
        t?.unref?.();
      }),
    ]);
    if (pidToken) {
      releasePidLock(paths.pidLockPath, pidToken);
      pidToken = '';
    }
  };

  return {
    paths,
    start,
    stop,
    tick,
    getMode: () => mode,
    getSessionCount: () => sessions.size,
    getStats: () => ({
      mode,
      sessions: sessions.size,
      updaterActive,
      pollIntervalMs: pollMs,
      yieldPollIntervalMs: yieldPollMs,
      hasCachedPayload: Boolean(cachedPayload),
      hasAssetHandler: Boolean(assetHandler),
    }),
  };
}

function isMainEntry(argv1, moduleUrl) {
  if (!argv1) return false;
  try {
    const selfPath = fileURLToPath(moduleUrl);
    return path.resolve(argv1).toLowerCase() === path.resolve(selfPath).toLowerCase();
  } catch {
    return false;
  }
}

if (isMainEntry(process.argv[1], import.meta.url)) {
  const daemon = createStandaloneDaemon({ keepAlive: true });
  let exiting = false;
  let retryTimer = null;
  let lastWaitKey = '';
  const logWaitOnce = (key, msg) => {
    if (lastWaitKey === key) return;
    lastWaitKey = key;
    console.log(msg);
  };
  const shutdown = async () => {
    if (exiting) return;
    exiting = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    const hardExit = setTimeout(() => process.exit(0), 2000);
    hardExit?.unref?.();
    try { await daemon.stop(); } catch {}
    process.exit(0);
  };
  const tryStart = async () => {
    if (exiting) return;
    try {
      const res = await daemon.start();
      if (!res.ok) {
        // Stay quietly resident instead of exiting into restart_policy: "always" respawn loops.
        logWaitOnce(`wait:${res.reason}:${res.holderPid || 0}`, `[borealis-standalone] Standby (${res.reason}${res.holderPid ? `, holder=${res.holderPid}` : ''}); sleeping 10s.`);
        retryTimer = setTimeout(() => { retryTimer = null; void tryStart(); }, 10_000);
      }
    } catch (err) {
      const code = String(err?.message || err || 'start_error');
      logWaitOnce(`err:${code}`, `[borealis-standalone] Start deferred (${code}); retrying in 10s.`);
      retryTimer = setTimeout(() => { retryTimer = null; void tryStart(); }, 10_000);
    }
  };
  process.on('SIGINT', () => { void shutdown(); });
  process.on('SIGTERM', () => { void shutdown(); });
  void tryStart();
}

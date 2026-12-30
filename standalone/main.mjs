#!/usr/bin/env node
import { publicError, rendererPatch } from './privacy.mjs';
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
  withWriteLock,
} from './config-store.mjs';
import { resolvePaths } from './constants.mjs';
import { buildStandalonePayload, verifyDlcZipEntries } from './dlc-loader.mjs';
import {
  defaultIsPidAlive,
  readDaemonLock,
  watchPrismOwnership,
  detectPrismStatus,
  notifyPrismConfigRefresh,
} from './prism-detector.mjs';

const BINDINGS = Object.freeze([
  '__agPrismSetting',
  '__agPrismThemeAssetCall',
  '__agBrStandaloneAction',
]);

const DESTROY_EXPR = `(() => {
  const pack = window.__agBrStandalonePack;
  const owned = Boolean(pack && pack === window.__agPrismThemePack);
  if (owned) {
    try { pack.destroy?.(); } catch {}
  }
  try { window.__agBorealisStandalone?.destroy?.(); } catch {}
  delete window.__agBrStandalonePack;
  delete window.__agBrStandaloneInit;
  if (owned) delete window.__agPrismBorealisCss;
  try { delete window.__agBrStandaloneInjected; } catch {}
  return { ok: true, owned };
})()`;

const PROBE_EXPR = `(() => {
  const hasRealPrism = Boolean(window.__agPrism) && window.__agPrism.__borealisStandalone !== true;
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
        if (Number.isInteger(prevPid) && prevPid > 0 && defaultIsPidAlive(prevPid)) {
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
    if (window.__agPrism && window.__agPrism.__borealisStandalone !== true) return { ok: false };
    if (window.__agBrStandalonePack === window.__agPrismThemePack) {
      window.__agBrStandalonePack?.destroy?.();
    }
    window.__agBrStandaloneInjected = true;
    window.__agBrStandaloneInit = __c;
    window.__agPrismBorealisCss = __css;
    ${payload.jsBundle}
    const api = window.__agPrismThemePack;
    if (!api || typeof api.init !== 'function') return { ok: false, reason: 'pack-mount-failed' };
    api.__borealisCodeHash = ${hashJson};
    const cfg = Object.assign({}, __c, { cssText: __css });
    window.__agBrStandalonePack = api;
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
    if (!window.__agBrStandalonePack || window.__agBrStandalonePack !== window.__agPrismThemePack) return { ok: false };
    const __c = ${cfgJson};
    ${cssAssign}
    window.__agBrStandaloneInit = __c;
    try { window.__agBorealisStandalone?.syncConfig?.(__c); } catch {}
    try { window.__agBorealisStandalone?.syncUpdateState?.(${updJson}); } catch {}
    window.__agBrStandalonePack.syncConfig?.(__c);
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
  let generation = 0;
  let ticking = false;
  const issue = (key) => logOnce(key, '[borealis-standalone] ' + key);
  const checked = response => {
    const value = response?.result?.value;
    if (response?.exceptionDetails || !value || value.ok === false) throw new Error('cdp_evaluation_failed');
    return value;
  };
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
    if (!assetHandler) {
      const hashes = cachedPayload?.manifest?.integrity?.files;
      if (!hashes) throw new Error('unverified_assets');
      assetHandler = createAssetRpcHandler(paths.dlcDir, { hashes });
    }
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
      if (!prismCache.status.installed || !prismCache.status.enabled || !prismCache.lock?.valid) {
        return prismCache.status;
      }
      let aliveNow = false;
      try { aliveNow = Boolean(checkPrismPidAlive(prismCache.lock.pid, prismCache.lock)); } catch { aliveNow = false; }
      if (aliveNow === prismCache.status.daemonAlive) return prismCache.status;
    }
    const status = detectPrismStatus(prismOpts);
    const lock = status.installed && status.enabled && pidSig !== 'MISSING'
      ? readDaemonLock(prismPidPath)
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
        checked(await s.send('Runtime.evaluate', { expression: expr, returnByValue: true }, 2500));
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

  let closeStandby = null;
  const clearPollTimer = () => {
    closeStandby?.();
    closeStandby = null;
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
  };

  const scheduleNext = () => {
    clearPollTimer();
    if (!running) return;
    const epoch = generation;
    const schedule = ms => {
      if (!running || epoch !== generation) return;
      clearPollTimer();
      pollTimer = setTimeout(() => {
        pollTimer = null;
        void tick().catch(() => issue('tick_failed'));
      }, ms);
      if (!keepAlive) pollTimer.unref?.();
    };
    const yielding = mode === 'YIELD_TO_PRISM';
    if (yielding && prismCache?.status.explicitEnabled) {
      closeStandby = watchPrismOwnership(paths, keepAlive, () => {
        prismCache = null;
        schedule(40);
      });
      if (closeStandby) {
        // Close the precheck-to-watch race before going fully idle.
        if (!detectPrismStatusCached().explicitEnabled) schedule(40);
        return;
      }
    }
    // A PID alone can disappear without a filesystem event.
    schedule(yielding ? yieldPollMs : pollMs);
  };

  const stopUpdater = () => {
    if (!updaterActive) return;
    updaterActive = false;
    updater?.stop();
    updater = null;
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
      logOnce(`yield:${reason}`, `[borealis-standalone] Yielding to Obsidian Prism (${reason}); 0-CDP standby.`);
    }
  };

  const handleBindingCall = async (session, params) => {
    const name = String(params?.name || '');
    const raw = params?.payload;
    if (name === '__agPrismThemeAssetCall') {
      await getAssetHandler()(raw, async (reqId, errMsg, dataObj) => {
        if (session.closed) return;
        const expr = `window.__agPrismThemeAssetResolve?.(${JSON.stringify(reqId)},${JSON.stringify(errMsg)},${JSON.stringify(dataObj)})`;
        await session.send('Runtime.evaluate', { expression: expr, returnByValue: true }, 10_000).catch(() => {});
      });
      return;
    }

    if (typeof raw !== 'string' || raw.length > 16384) return;
    const applyPreferences = async input => {
      const patch = rendererPatch(input);
      if (!Object.keys(patch).length) return;
      patchStandaloneConfig(patch, paths.configPath);
      await broadcastConfigSync();
    };
    let msg;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (name === '__agPrismSetting') {
      if (msg.action === 'patch-batch' && msg.entries && typeof msg.entries === 'object') {
        await applyPreferences(msg.entries);
      }
      return;
    }

    if (name === '__agBrStandaloneAction') {
      const action = String(msg.action || '');
      if (action === 'set-auto-update' && typeof msg.enabled === 'boolean') {
        patchStandaloneConfig({ autoUpdate: Boolean(msg.enabled) }, paths.configPath);
        await broadcastUpdateState(getUpdateStatus());
        await broadcastConfigSync();
      } else if (action === 'check-update') {
        await updater?.checkNow?.({ manual: true });
      } else if (action === 'apply-update') {
        await updater?.applyPending?.();
      } else if (action === 'patch-config' && msg.patch && typeof msg.patch === 'object') {
        await applyPreferences(msg.patch);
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
      if (!allOk) throw new Error('cdp_binding_failed');
      session.__brBound = true;
    } catch (err) {
      session.__brBound = false;
      throw err;
    }
  };

  const attachAndSyncTarget = async (target, payload, epoch) => {
    const id = String(target.id || target.webSocketDebuggerUrl);
    let session = sessions.get(id);
    if (session && session.endpoint !== target.webSocketDebuggerUrl) {
      session.close();
      session = null;
    }
    if (!session || session.closed) {
      session = await CdpSession.connect(target.webSocketDebuggerUrl, opts);
      if (!running || epoch !== generation || detectPrismStatusCached().shouldYield) {
        session.close();
        if (running && epoch === generation) await enterYield();
        return 'yielded';
      }
      session.endpoint = target.webSocketDebuggerUrl;
      session.onClose = () => {
        session.__brBound = false;
        if (sessions.get(id) === session) sessions.delete(id);
      };
      session.onEvent('Runtime.executionContextsCleared', () => {
        session.__brBound = false;
        session.__brSyncSig = '';
      });
      session.onEvent('Runtime.bindingCalled', (p) => {
        if (running && session.__brBound && sessions.get(id) === session && mode === 'ALONE') {
          void handleBindingCall(session, p).catch(() => issue('binding_failed'));
        }
      });
      sessions.set(id, session);
    }

    const probeRes = await session.send(
      'Runtime.evaluate',
      { expression: PROBE_EXPR, returnByValue: true },
      3000,
    );
    if (epoch !== generation || session.closed) return 'cancelled';
    const probe = checked(probeRes);
    if (typeof probe.hasRealPrism !== 'boolean') throw new Error('invalid_probe');
    if (probe.hasRealPrism) {
      await enterYield(true, 'runtime-prism-detected');
      return 'yielded';
    }

    if (!session.__brBound || !probe.hasPack || !probe.hasStandalone) {
      session.__brBound = false;
      await ensureBindings(session);
    }
    if (epoch !== generation || session.closed) return 'cancelled';
    if (detectPrismStatusCached().shouldYield) {
      await enterYield();
      return 'yielded';
    }
    const syncSig = makeSyncSig(payload);
    if (probe.hasPack && probe.codeHash === payload.codeHash && probe.hasStandalone) {
      if (session.__brSyncSig === syncSig) return 'unchanged';
      checked(await session.send(
        'Runtime.evaluate',
        { expression: buildSyncExpr(payload, false), returnByValue: true },
        3500,
      ));
      session.__brSyncSig = syncSig;
      return 'synced';
    }
    checked(await session.send(
      'Runtime.evaluate',
      { expression: buildInjectExpr(payload), returnByValue: true },
      8000,
    ));
    session.__brSyncSig = syncSig;
    return 'injected';
  };

  const tick = async () => {
    if (!running || ticking) return;
    const epoch = generation;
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
      const pages = await listPages(port, opts).catch(() => null);
      if (!pages || !running || generation !== epoch) return;
      const aliveIds = new Set(pages.map((t) => String(t.id || t.webSocketDebuggerUrl)));
      for (const [id, session] of [...sessions.entries()]) {
        if (!aliveIds.has(id) || session.closed) {
          sessions.delete(id);
          session.close();
        }
      }
      if (!pages.length) return;
      const payload = loadPayload(false);
      if (!payload.ok) return issue('payload_verification_failed');
      for (const page of pages) {
        if (!running || generation !== epoch) break;
        const outcome = await attachAndSyncTarget(page, payload, epoch).catch(() => {
          issue('target_sync_failed');
          return 'error';
        });
        if (outcome === 'yielded') break;
      }
    } finally {
      if (generation === epoch) {
        ticking = false;
        scheduleNext();
      }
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
        void tick().catch(() => issue('tick_failed'));
      },
      fetchImpl: opts.fetchImpl,
      pubkeys: opts.pubkeys,
    });
  };

  const start = async ({ claimPid = true } = {}) => {
    if (running) return { ok: true, mode };
    if (claimPid) {
      const lock = withWriteLock(paths.pidLockPath, () => claimPidLock(paths.pidLockPath));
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
    await tick().catch(() => issue('tick_failed'));
    return { ok: true, mode };
  };

  const stop = async () => {
    if (!running) return;
    running = false;
    generation++;
    ticking = false;
    cachedPayload = assetHandler = null;
    clearPollTimer();
    stopUpdater();
    // Each teardown request already has its own bounded timeout.
    await destroyAndDetachAll(true);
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
      watching: Boolean(closeStandby),
      polling: Boolean(pollTimer),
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
        logWaitOnce('already_running', '[borealis-standalone] Another instance is running. Retrying in 10s.');
        retryTimer = setTimeout(() => { retryTimer = null; void tryStart(); }, 10_000);
      }
    } catch (err) {
      const code = publicError(err);
      logWaitOnce(`err:${code}`, `[borealis-standalone] Start deferred (${code}); retrying in 10s.`);
      retryTimer = setTimeout(() => { retryTimer = null; void tryStart(); }, 10_000);
    }
  };
  process.on('SIGINT', () => { void shutdown(); });
  process.on('SIGTERM', () => { void shutdown(); });
  void tryStart();
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_MOTIONS,
  ALLOWED_PRESETS,
  DEFAULT_REPO,
  DEFAULT_UPDATE_TTL_MS,
  resolvePaths,
} from './constants.mjs';

export const DEFAULT_CONFIG = Object.freeze({
  borealisHomePreset: 'terracotta',
  themeOverride: 'dark',
  motionLevel: 'standard',
  performanceMode: 'balanced',
  targetFps: '60',
  batterySaver: 'off',
  sidebarCompact: false,
  soundEnabled: true,
  themePrefs: Object.freeze({ borealis: Object.freeze({}) }),
  autoUpdate: true,
  updateRepo: DEFAULT_REPO,
  updateApiBase: '',
  checkIntervalMs: DEFAULT_UPDATE_TTL_MS,
});

const DEFAULT_UPDATE_STATE = Object.freeze({
  currentVersion: '',
  latestVersion: '',
  updateAvailable: false,
  pendingApply: false,
  lastCheckedAt: 0,
  lastError: '',
  lastAppliedAt: 0,
});

const PRESET_SET = new Set(ALLOWED_PRESETS);
const MOTION_SET = new Set(ALLOWED_MOTIONS);
const PERF_SET = new Set(['quality', 'balanced', 'performance', 'eco']);
const FPS_SET = new Set(['60', '120', '180', 'native']);
const ORB_SKIN_SET = new Set(['classic', 'aurora', 'mint_sky', 'amber_gold']);
const ORB_MODE_SET = new Set(['velvet3d', 'static']);
const CLOCK_SHAPE_SET = new Set(['Cookie7Sided', 'Clover4Leaf', 'Square']);
const HOME_CLOCK_MODE_SET = new Set(['digital', 'analog']);
const MASTHEAD_CLOCK_MODE_SET = new Set(['analog', 'stacked']);
const READING_SCALE_SET = new Set([90, 100, 110, 120]);
const LAST_MOTION_SET = new Set(['subtle', 'standard', 'ultra']);
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export function sanitizeBorealisPrefs(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (typeof raw.orbSkin === 'string' && ORB_SKIN_SET.has(raw.orbSkin.trim())) {
    out.orbSkin = raw.orbSkin.trim();
  }
  if (Object.hasOwn(raw, 'orbMode') && typeof raw.orbMode === 'string') {
    const m = raw.orbMode.trim();
    if (m === 'liquid2d') out.orbMode = 'static';
    else if (ORB_MODE_SET.has(m)) out.orbMode = m;
  }
  if (typeof raw.homeClockShape === 'string' && CLOCK_SHAPE_SET.has(raw.homeClockShape.trim())) {
    out.homeClockShape = raw.homeClockShape.trim();
  }
  if (typeof raw.homeClockMode === 'string' && HOME_CLOCK_MODE_SET.has(raw.homeClockMode.trim())) {
    out.homeClockMode = raw.homeClockMode.trim();
  }
  if (typeof raw.mastheadClockMode === 'string' && MASTHEAD_CLOCK_MODE_SET.has(raw.mastheadClockMode.trim())) {
    out.mastheadClockMode = raw.mastheadClockMode.trim();
  }
  if (raw.readingScale !== null && raw.readingScale !== undefined && raw.readingScale !== '' && typeof raw.readingScale !== 'boolean') {
    const scale = Number(raw.readingScale);
    if (READING_SCALE_SET.has(scale)) out.readingScale = scale;
  }
  if (typeof raw.soundEnabled === 'boolean') {
    out.soundEnabled = raw.soundEnabled;
  }
  if (typeof raw.lastMotion === 'string') {
    const rawLm = raw.lastMotion.trim().toLowerCase();
    const normLm = rawLm === 'full' ? 'ultra' : rawLm === 'reduced' ? 'subtle' : rawLm;
    if (LAST_MOTION_SET.has(normLm)) out.lastMotion = normLm;
  }
  return out;
}

function sanitizeThemePrefs(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    borealis: sanitizeBorealisPrefs(src.borealis),
  };
}

function sanitizeConfig(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const preset = typeof src.borealisHomePreset === 'string' && PRESET_SET.has(src.borealisHomePreset.trim())
    ? src.borealisHomePreset.trim()
    : DEFAULT_CONFIG.borealisHomePreset;
  const themeOverride = src.themeOverride === 'light' || src.themeOverride === 'dark'
    ? src.themeOverride
    : DEFAULT_CONFIG.themeOverride;
  const rawMotion = typeof src.motionLevel === 'string' ? src.motionLevel.trim().toLowerCase() : '';
  const motionNorm = rawMotion === 'full' ? 'ultra' : rawMotion === 'reduced' ? 'subtle' : rawMotion;
  const motionLevel = MOTION_SET.has(motionNorm) ? motionNorm : DEFAULT_CONFIG.motionLevel;
  const rawPerf = typeof src.performanceMode === 'string' ? src.performanceMode.trim().toLowerCase() : '';
  const performanceMode = PERF_SET.has(rawPerf) ? rawPerf : DEFAULT_CONFIG.performanceMode;
  const rawFps = src.targetFps == null ? '' : String(src.targetFps).trim().toLowerCase();
  const targetFps = FPS_SET.has(rawFps) ? rawFps : DEFAULT_CONFIG.targetFps;
  const rawBat = src.batterySaver;
  const batNorm = rawBat === true || rawBat === 1 ? 'on'
    : rawBat === false || rawBat === 0 ? 'off'
      : (typeof rawBat === 'string' ? rawBat.trim().toLowerCase() : '');
  const batterySaver = (batNorm === 'on' || batNorm === 'true' || batNorm === '1')
    ? 'on'
    : ((batNorm === 'off' || batNorm === 'false' || batNorm === '0') ? 'off' : DEFAULT_CONFIG.batterySaver);
  const repoCand = typeof src.updateRepo === 'string' ? src.updateRepo.trim() : '';
  const updateRepo = REPO_RE.test(repoCand) ? repoCand : DEFAULT_CONFIG.updateRepo;
  const apiBase = typeof src.updateApiBase === 'string' ? src.updateApiBase.trim() : '';
  const rawInterval = Number(src.checkIntervalMs);
  const checkIntervalMs = Number.isFinite(rawInterval) && rawInterval >= 60_000
    ? Math.floor(Math.min(7 * 24 * 60 * 60 * 1000, rawInterval))
    : DEFAULT_CONFIG.checkIntervalMs;

  const themePrefs = sanitizeThemePrefs(src.themePrefs);
  const soundEnabled = typeof src.soundEnabled === 'boolean'
    ? src.soundEnabled
    : (typeof themePrefs.borealis.soundEnabled === 'boolean'
      ? themePrefs.borealis.soundEnabled
      : DEFAULT_CONFIG.soundEnabled);

  return {
    borealisHomePreset: preset,
    themeOverride,
    motionLevel,
    performanceMode,
    targetFps,
    batterySaver,
    sidebarCompact: Boolean(src.sidebarCompact),
    soundEnabled,
    themePrefs,
    autoUpdate: src.autoUpdate !== false,
    updateRepo,
    updateApiBase: apiBase,
    checkIntervalMs,
  };
}

function sanitizeUpdateState(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const str = (v, max = 256) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const ts = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return {
    currentVersion: str(src.currentVersion, 64),
    latestVersion: str(src.latestVersion, 64),
    updateAvailable: Boolean(src.updateAvailable),
    pendingApply: Boolean(src.pendingApply),
    lastCheckedAt: ts(src.lastCheckedAt),
    lastError: str(src.lastError, 240),
    lastAppliedAt: ts(src.lastAppliedAt),
  };
}

function assertNotSymlinkFile(filePath) {
  const st = fs.lstatSync(filePath);
  if (st.isSymbolicLink() || !st.isFile()) {
    throw new Error(`Refusing non-regular file: ${filePath}`);
  }
  return st;
}

function readJsonSafe(filePath, maxBytes = 65536) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const st = assertNotSymlinkFile(filePath);
    if (st.size > maxBytes) return null;
    const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isLockPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

function sleepSyncMs(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(1, ms));
  } catch {}
}

function isLockStale(lockPath, staleMs) {
  let st;
  try {
    st = fs.lstatSync(lockPath);
  } catch (err) {
    return err?.code === 'ENOENT';
  }
  if (st.isSymbolicLink() || !st.isFile()) {
    throw new Error(`Refusing non-regular lock file: ${lockPath}`);
  }
  let pid = 0;
  let ts = st.mtimeMs || 0;
  try {
    const raw = fs.readFileSync(lockPath, 'utf8').trim();
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      pid = Number(parsed?.pid) || 0;
      if (Number.isFinite(Number(parsed?.ts)) && Number(parsed.ts) > 0) ts = Number(parsed.ts);
    } else if (/^\d+$/.test(raw)) {
      pid = Number(raw);
    }
  } catch {
    return Date.now() - ts > staleMs;
  }
  if (pid <= 0 || !isLockPidAlive(pid)) return true;
  return Date.now() - ts > staleMs;
}

// Serialize synchronous read/modify/rename operations across cooperating processes.
// Auto-reclaims abandoned locks (dead PID or >15s old) with bounded backoff; active live locks fail closed.
export function withWriteLock(file, operation, opts = {}) {
  const lock = file + '.write-lock';
  const staleMs = Math.max(1000, Number(opts.staleMs) || 15000);
  const maxAttempts = Math.max(1, Number(opts.maxAttempts) || 8);
  const backoffMs = Math.max(5, Number(opts.backoffMs) || 20);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let acquired = false;
  let lastErr = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const payload = JSON.stringify({ pid: process.pid, ts: Date.now() });
      fs.writeFileSync(lock, payload, { flag: 'wx', mode: 0o600 });
      acquired = true;
      break;
    } catch (err) {
      if (err?.code !== 'EEXIST') throw err;
      lastErr = err;
      if (isLockStale(lock, staleMs)) {
        try { fs.unlinkSync(lock); } catch (uErr) { if (uErr?.code !== 'ENOENT') throw uErr; }
        continue;
      }
      if (attempt < maxAttempts - 1) sleepSyncMs(backoffMs);
    }
  }
  if (!acquired) throw lastErr || new Error(`Lock busy: ${lock}`);
  try {
    return operation();
  } finally {
    try { fs.unlinkSync(lock); } catch (err) { if (err?.code !== 'ENOENT') throw err; }
  }
}

export function writeFileAtomicSync(filePath, content, { mode = 0o600 } = {}) {
  const target = path.resolve(filePath);
  const dir = path.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const existing = fs.lstatSync(target);
    if (existing.isSymbolicLink() || !existing.isFile() || existing.nlink > 1) {
      throw new Error(`Refusing to overwrite symlink: ${target}`);
    }
  } catch (err) {
    if (err && err.code !== 'ENOENT') throw err;
  }
  const tmp = path.join(dir, `.${path.basename(target)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(tmp, content, { encoding: 'utf8', mode, flag: 'wx' });
    fs.renameSync(tmp, target);
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch {}
    throw err;
  }
}

function resolveConfigFile(configPathOrOpts) {
  if (typeof configPathOrOpts === 'string' && configPathOrOpts.trim()) {
    return path.resolve(configPathOrOpts.trim());
  }
  if (configPathOrOpts && typeof configPathOrOpts === 'object') {
    if (typeof configPathOrOpts.configPath === 'string' && configPathOrOpts.configPath.trim()) {
      return path.resolve(configPathOrOpts.configPath.trim());
    }
    return resolvePaths(configPathOrOpts).configPath;
  }
  return resolvePaths().configPath;
}

function resolveStateFile(statePathOrOpts) {
  if (typeof statePathOrOpts === 'string' && statePathOrOpts.trim()) {
    return path.resolve(statePathOrOpts.trim());
  }
  if (statePathOrOpts && typeof statePathOrOpts === 'object') {
    if (typeof statePathOrOpts.statePath === 'string' && statePathOrOpts.statePath.trim()) {
      return path.resolve(statePathOrOpts.statePath.trim());
    }
    return resolvePaths(statePathOrOpts).statePath;
  }
  return resolvePaths().statePath;
}

const MAX_CONFIG_CACHE_ENTRIES = 32;
const configCache = new Map();

function cloneConfig(cfg) {
  return {
    ...cfg,
    themePrefs: {
      borealis: { ...(cfg.themePrefs?.borealis || {}) },
    },
  };
}

function setConfigCache(filePath, entry) {
  configCache.delete(filePath);
  configCache.set(filePath, entry);
  while (configCache.size > MAX_CONFIG_CACHE_ENTRIES) {
    const oldestKey = configCache.keys().next().value;
    configCache.delete(oldestKey);
  }
}

export function readStandaloneConfig(configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  let st;
  try {
    st = fs.lstatSync(filePath);
  } catch {
    configCache.delete(filePath);
    return sanitizeConfig(DEFAULT_CONFIG);
  }
  if (st.isSymbolicLink() || !st.isFile() || st.size > 65536) {
    configCache.delete(filePath);
    return sanitizeConfig(DEFAULT_CONFIG);
  }
  const cached = configCache.get(filePath);
  if (
    cached
    && cached.ctimeMs === st.ctimeMs
    && cached.mtimeMs === st.mtimeMs
    && cached.size === st.size
    && cached.ino === st.ino
  ) {
    configCache.delete(filePath);
    configCache.set(filePath, cached);
    return cloneConfig(cached.value);
  }
  try {
    const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(text);
    const raw = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    const normalized = sanitizeConfig(raw || DEFAULT_CONFIG);
    setConfigCache(filePath, {
      ctimeMs: st.ctimeMs,
      mtimeMs: st.mtimeMs,
      size: st.size,
      ino: st.ino,
      value: normalized,
    });
    return cloneConfig(normalized);
  } catch {
    configCache.delete(filePath);
    return sanitizeConfig(DEFAULT_CONFIG);
  }
}

export function writeStandaloneConfig(nextConfig, configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  return withWriteLock(filePath, () => saveConfig(nextConfig, filePath));
}

function saveConfig(nextConfig, filePath) {
  const normalized = sanitizeConfig(nextConfig);
  configCache.delete(filePath);
  writeFileAtomicSync(filePath, `${JSON.stringify(normalized, null, 2)}\n`);
  try {
    const st = fs.lstatSync(filePath);
    if (!st.isSymbolicLink() && st.isFile() && st.size <= 65536) {
      setConfigCache(filePath, {
        ctimeMs: st.ctimeMs,
        mtimeMs: st.mtimeMs,
        size: st.size,
        ino: st.ino,
        value: normalized,
      });
    }
  } catch {}
  return cloneConfig(normalized);
}

export function patchStandaloneConfig(patch, configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  return withWriteLock(filePath, () => mergeConfig(patch, filePath));
}

function mergeConfig(patch, filePath) {
  // Display reads may fall back to defaults. A write must preserve a broken original.
  let cur = sanitizeConfig(DEFAULT_CONFIG);
  if (fs.existsSync(filePath)) {
    const raw = readJsonSafe(filePath);
    if (!raw) throw new Error('invalid_standalone_config');
    cur = sanitizeConfig(raw);
  }
  const safePatch = patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {};
  const merged = { ...cur };
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    if (key === 'themePrefs') continue;
    if (Object.hasOwn(safePatch, key)) merged[key] = safePatch[key];
  }
  const curBorealis = sanitizeBorealisPrefs(cur.themePrefs?.borealis);
  const hasThemePatch = Object.hasOwn(safePatch, 'themePrefs')
    && safePatch.themePrefs
    && typeof safePatch.themePrefs === 'object'
    && !Array.isArray(safePatch.themePrefs);
  const patchBorealis = hasThemePatch ? sanitizeBorealisPrefs(safePatch.themePrefs.borealis) : {};
  const mergedBorealis = { ...curBorealis, ...patchBorealis };
  const hasTopSound = Object.hasOwn(safePatch, 'soundEnabled') && typeof safePatch.soundEnabled === 'boolean';
  const hasPrefSound = Object.hasOwn(patchBorealis, 'soundEnabled');
  if (hasTopSound) {
    merged.soundEnabled = safePatch.soundEnabled;
    if (!hasPrefSound) mergedBorealis.soundEnabled = safePatch.soundEnabled;
  } else if (hasPrefSound) {
    merged.soundEnabled = patchBorealis.soundEnabled;
  }
  merged.themePrefs = { borealis: mergedBorealis };
  return saveConfig(merged, filePath);
}

export function readUpdateState(statePathOrOpts) {
  const filePath = resolveStateFile(statePathOrOpts);
  const raw = readJsonSafe(filePath);
  return sanitizeUpdateState(raw || DEFAULT_UPDATE_STATE);
}

export function writeUpdateState(nextState, statePathOrOpts) {
  const filePath = resolveStateFile(statePathOrOpts);
  const prev = readUpdateState(filePath);
  const src = nextState && typeof nextState === 'object' && !Array.isArray(nextState) ? nextState : {};
  const normalized = sanitizeUpdateState({ ...prev, ...src });
  writeFileAtomicSync(filePath, `${JSON.stringify(normalized, null, 2)}\n`);
  return normalized;
}

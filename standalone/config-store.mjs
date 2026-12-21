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
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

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

  return {
    borealisHomePreset: preset,
    themeOverride,
    motionLevel,
    performanceMode,
    targetFps,
    batterySaver,
    sidebarCompact: Boolean(src.sidebarCompact),
    soundEnabled: src.soundEnabled !== false,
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

export function writeFileAtomicSync(filePath, content, { mode = 0o600 } = {}) {
  const target = path.resolve(filePath);
  const dir = path.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  try {
    const existing = fs.lstatSync(target);
    if (existing.isSymbolicLink()) {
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

export function readStandaloneConfig(configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  const raw = readJsonSafe(filePath);
  return sanitizeConfig(raw || DEFAULT_CONFIG);
}

export function writeStandaloneConfig(nextConfig, configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  const normalized = sanitizeConfig(nextConfig);
  writeFileAtomicSync(filePath, `${JSON.stringify(normalized, null, 2)}\n`);
  return normalized;
}

export function patchStandaloneConfig(patch, configPathOrOpts) {
  const filePath = resolveConfigFile(configPathOrOpts);
  const cur = readStandaloneConfig(filePath);
  const safePatch = patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {};
  const merged = { ...cur };
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    if (Object.hasOwn(safePatch, key)) merged[key] = safePatch[key];
  }
  return writeStandaloneConfig(merged, filePath);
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

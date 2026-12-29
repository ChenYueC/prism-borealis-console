import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_REPO,
  DEFAULT_UPDATE_TTL_MS,
  MAX_ZIP_BYTES,
  OFFICIAL_ED25519_PUBKEYS,
  resolvePaths,
} from './constants.mjs';
import {
  readStandaloneConfig,
  readUpdateState,
  writeUpdateState,
} from './config-store.mjs';
import { verifyDlcZipEntries as defaultVerifyDlcZipEntries } from './dlc-loader.mjs';
import { extractDlcEntriesFromZip, parseZipBuffer } from './zip-utils.mjs';

const PROD_ALLOWED_HOSTS = new Set([
  'api.github.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
  'rmvdesi.github.io',
]);
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const RELEASE_ASSET_RE = /^(?:theme-)?borealis-v.*\.zip$/i;
const OUTER_REPLACE_ITEMS = Object.freeze([
  'plugin.json',
  'package.json',
  'sidecars',
  'standalone',
  'tools',
  'themes',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
]);
const OUTER_REPLACE_PREFIXES = Object.freeze(['assets/native-theme']);
const PRESERVED_CONFIG_BASES = new Set(['config.json', 'update-state.json']);

function parseSemver(raw) {
  const clean = String(raw || '').trim().replace(/^v/i, '').split('+')[0];
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(clean);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ? m[4].split('.') : [],
  };
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (const k of ['major', 'minor', 'patch']) {
    if (pa[k] !== pb[k]) return pa[k] > pb[k] ? 1 : -1;
  }
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return 1;
  if (pb.pre.length === 0) return -1;
  const len = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < len; i += 1) {
    if (i >= pa.pre.length) return -1;
    if (i >= pb.pre.length) return 1;
    const sa = pa.pre[i];
    const sb = pb.pre[i];
    if (sa === sb) continue;
    const na = /^\d+$/.test(sa);
    const nb = /^\d+$/.test(sb);
    if (na && nb) return Number(sa) > Number(sb) ? 1 : -1;
    if (na) return -1;
    if (nb) return 1;
    return sa > sb ? 1 : -1;
  }
  return 0;
}

function isAllowedUrl(rawUrl, apiBaseOverride) {
  let u;
  try { u = new URL(String(rawUrl || '')); } catch { return false; }
  if (u.username || u.password) return false;
  const host = u.hostname.toLowerCase();
  let allowLoopback = false;
  if (apiBaseOverride) {
    try {
      const bu = new URL(String(apiBaseOverride));
      if (LOOPBACK_HOSTS.has(bu.hostname.toLowerCase())) allowLoopback = true;
    } catch {}
  }
  if (allowLoopback && (u.protocol === 'http:' || u.protocol === 'https:') && LOOPBACK_HOSTS.has(host)) {
    return true;
  }
  if (u.protocol !== 'https:' || u.port) return false;
  return PROD_ALLOWED_HOSTS.has(host);
}

async function readResponseWithLimit(res, maxBytes) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) throw new Error('download_too_large');
    return Buffer.from(ab);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      total += chunk.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw new Error('download_too_large');
      }
      chunks.push(chunk);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  return Buffer.concat(chunks, total);
}

async function fetchWithRedirects(fetchImpl, lifetime, url, apiBaseOverride, maxBytes, timeoutMs = 60_000, headers = {}) {
  const signal = AbortSignal.any([lifetime, AbortSignal.timeout(timeoutMs)]);
  let cur = url;
  for (let hop = 0; hop <= 5; hop += 1) {
    if (!isAllowedUrl(cur, apiBaseOverride)) throw new Error('untrusted_update_url');
    const res = await fetchImpl(cur, {
      redirect: 'manual',
      signal,
      headers: {
        'User-Agent': 'Borealis-Standalone-Updater/0.2',
        ...headers,
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers?.get?.('location');
      try { await res.body?.cancel?.(); } catch {}
      if (!loc) throw new Error('invalid_redirect');
      cur = new URL(loc, cur).toString();
      continue;
    }
    if (!res.ok) {
      try { await res.body?.cancel?.(); } catch {}
      throw new Error(`http_${res.status}`);
    }
    const lenHdr = Number(res.headers?.get?.('content-length') || 0);
    if (lenHdr > maxBytes) {
      try { await res.body?.cancel?.(); } catch {}
      throw new Error('download_too_large');
    }
    return readResponseWithLimit(res, maxBytes);
  }
  throw new Error('too_many_redirects');
}

function readLocalManifestVersion(dlcDir) {
  try {
    const raw = fs.readFileSync(path.join(dlcDir, 'dlc.manifest.json'), 'utf8');
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
    return String(parsed?.version || '0.0.0').trim() || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

function pickReleaseAsset(release) {
  if (!release || typeof release !== 'object') return null;
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const preferred = assets.find((a) => /^borealis-v.*\.zip$/i.test(String(a?.name || '')));
  const fallback = assets.find((a) => RELEASE_ASSET_RE.test(String(a?.name || '')));
  const chosen = preferred || fallback || null;
  if (!chosen || !chosen.browser_download_url) return null;
  return {
    name: String(chosen.name || ''),
    url: String(chosen.browser_download_url),
    size: Number(chosen.size || 0),
    tag: String(release.tag_name || '').trim(),
  };
}

export function extractOuterEntries(rawEntries, dlcMode) {
  if (dlcMode !== 'nested-prism-dlc') return [];
  const out = [];
  for (const e of rawEntries) {
    const rel = String(e.path ?? e.name ?? '').replace(/\\/g, '/');
    if (!rel || rel.startsWith('prism-dlc/')) continue;
    const base = path.posix.basename(rel);
    if (PRESERVED_CONFIG_BASES.has(base.toLowerCase())) continue;
    const top = rel.split('/')[0];
    const matchPref = OUTER_REPLACE_PREFIXES.some((p) => rel.startsWith(`${p}/`));
    if (!OUTER_REPLACE_ITEMS.includes(top) && !matchPref) continue;
    out.push({ path: rel, data: e.data, extAttr: e.extAttr || 0 });
  }
  return out;
}

function pickBestReleaseAsset(releases) {
  if (!Array.isArray(releases)) return null;
  let best = null;
  for (const rel of releases) {
    if (!rel || typeof rel !== 'object' || rel.draft === true) continue;
    const asset = pickReleaseAsset(rel);
    if (!asset || !parseSemver(asset.tag)) continue;
    if (!best || compareSemver(asset.tag, best.tag) > 0) best = asset;
  }
  return best;
}

function rollback(transactions, cause) {
  const failures = [];
  for (const tx of transactions.reverse()) {
    try {
      if (tx.existed && !fs.existsSync(tx.backup)) throw new Error('missing_backup');
      if (fs.existsSync(tx.target)) fs.rmSync(tx.target, { recursive: true, force: true });
      if (tx.existed) fs.renameSync(tx.backup, tx.target);
    } catch (err) {
      failures.push(path.basename(tx.target) + '/' + (err.code || 'restore_failed'));
    }
  }
  if (failures.length) return new Error('rollback_failed ' + failures.join(', ') + ' after ' + cause.message);
  return cause;
}

export function verifiedOuterEntries(entries, mode, manifest) {
  // Only V2 metadata is authenticated. Legacy releases may update the DLC alone.
  const hashes = manifest.integrity.outerFiles;
  if (hashes === undefined) return [];
  const files = extractOuterEntries(entries, mode);
  if (!hashes || typeof hashes !== 'object' || Array.isArray(hashes)
      || Object.keys(hashes).length !== files.length) throw new Error('outer_file_count_mismatch');
  for (const file of files) {
    const digest = crypto.createHash('sha256').update(file.data).digest('hex');
    if (hashes[file.path] !== digest) throw new Error('outer_sha256_mismatch');
  }
  return files;
}

function cleanupTxBackup(tx) {
  if (!tx?.backup) return;
  try { fs.rmSync(tx.backup, { recursive: true, force: true }); }
  catch (err) { console.warn('[borealis] retained update backup', err.code); }
}

function writeEntriesAtomicIntoDir(targetDir, entries, stagingParent, { keepBackup = false } = {}) {
  const absTarget = path.resolve(targetDir);
  const absParent = path.resolve(stagingParent || path.dirname(absTarget));
  fs.mkdirSync(absParent, { recursive: true });
  const stage = path.join(absParent, `.${path.basename(absTarget)}.stage-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
  const backup = path.join(absParent, `.${path.basename(absTarget)}.bak-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
  let existed = false;
  try {
    fs.mkdirSync(stage);
    for (const e of entries) {
      const rel = String(e.path ?? e.name ?? '');
      const dest = path.resolve(stage, ...rel.split('/'));
      if (dest !== stage && !dest.startsWith(`${stage}${path.sep}`)) {
        throw new Error('unsafe_stage_path');
      }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const mode = rel.endsWith('.sh') ? 0o755 : 0o644;
      fs.writeFileSync(dest, e.data, { flag: 'wx', mode: mode || 0o644 });
    }
    if (fs.existsSync(absTarget)) {
      existed = true;
      fs.renameSync(absTarget, backup);
      try {
        fs.renameSync(stage, absTarget);
      } catch (err) {
        if (!fs.existsSync(absTarget) && fs.existsSync(backup)) fs.renameSync(backup, absTarget);
        throw err;
      }
      if (!keepBackup) fs.rmSync(backup, { recursive: true, force: true });
      return { target: absTarget, backup: keepBackup ? backup : null, existed: true };
    }
    fs.renameSync(stage, absTarget);
    return { target: absTarget, backup: null, existed: false };
  } catch (err) {
    try { fs.rmSync(stage, { recursive: true, force: true }); } catch {}
    throw err;
  }
}

function applyOuterEntriesAtomically(pluginDir, outerEntries, stagingDir) {
  if (!outerEntries.length) return [];
  const groups = new Map();
  for (const e of outerEntries) {
    const pref = OUTER_REPLACE_PREFIXES.find((p) => e.path.startsWith(`${p}/`));
    const key = pref || e.path.split('/')[0];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  const absPlugin = path.resolve(pluginDir);
  const absStageParent = path.resolve(stagingDir);
  fs.mkdirSync(absStageParent, { recursive: true });
  const txs = [];

  try {
    for (const [key, items] of groups.entries()) {
      const destTarget = path.resolve(absPlugin, ...key.split('/'));
      if (destTarget !== absPlugin && !destTarget.startsWith(`${absPlugin}${path.sep}`)) {
        throw new Error('unsafe_outer_path');
      }
      for (const dir of [absPlugin, path.dirname(destTarget), destTarget]) {
        if (fs.lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('linked_outer_target');
      }
      if (items.length === 1 && items[0].path === key) {
        const tmp = path.join(path.dirname(destTarget), `.${path.basename(destTarget)}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
        const bak = path.join(absStageParent, `.${path.basename(destTarget)}.bak-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
        fs.mkdirSync(path.dirname(destTarget), { recursive: true });
        const mode = 0o644;
        let existed = false;
        let movedBak = false;
        try {
          fs.writeFileSync(tmp, items[0].data, { flag: 'wx', mode: mode || 0o644 });
          if (fs.existsSync(destTarget)) {
            if (fs.statSync(destTarget).isDirectory()) throw new Error('outer_target_is_directory');
            fs.copyFileSync(destTarget, bak);
            existed = true;
            movedBak = true;
          }
          fs.renameSync(tmp, destTarget);
          txs.push({ target: destTarget, backup: movedBak ? bak : null, existed });
        } catch (err) {
          try { if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true }); } catch {}
          if (movedBak) cleanupTxBackup({ backup: bak });
          throw err;
        }
      } else {
        fs.mkdirSync(path.dirname(destTarget), { recursive: true });
        const stripped = items.map((x) => ({
          path: x.path.slice(key.length + 1),
          data: x.data,
          extAttr: x.extAttr,
        }));
        txs.push(writeEntriesAtomicIntoDir(destTarget, stripped, absStageParent, { keepBackup: true }));
      }
    }
    return txs;
  } catch (err) {
    throw rollback(txs, err);
  }
}

export function createAutoUpdater(opts = {}) {
  const paths = resolvePaths(opts);
  const pluginDir = path.resolve(opts.pluginDir || paths.pluginDir);
  const dlcDir = path.resolve(opts.dlcDir || path.join(pluginDir, 'prism-dlc'));
  const configPath = path.resolve(opts.configPath || paths.configPath);
  const statePath = path.resolve(opts.statePath || paths.statePath);
  const stagingDir = path.resolve(opts.stagingDir || path.join(path.dirname(pluginDir), `.borealis-staging`));
  const verifyEntriesFn = typeof opts.verifyDlcZipEntries === 'function' ? opts.verifyDlcZipEntries : defaultVerifyDlcZipEntries;
  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : globalThis.fetch;
  const pubkeys = Array.isArray(opts.pubkeys) && opts.pubkeys.length ? opts.pubkeys : OFFICIAL_ED25519_PUBKEYS;
  const isPrismActiveFn = typeof opts.isPrismActive === 'function' ? opts.isPrismActive : () => false;
  const notifyPrismRefreshFn = typeof opts.notifyPrismRefresh === 'function' ? opts.notifyPrismRefresh : () => {};
  const onAppliedFn = typeof opts.onApplied === 'function' ? opts.onApplied : () => {};
  const onStateChangeFn = typeof opts.onStateChange === 'function' ? opts.onStateChange : () => {};

  let timer = null;
  const lifetime = new AbortController();
  let stopped = false;
  let pendingBundle = null;
  let inFlightCheck = null;
  let inFlightApply = null;

  const persisted = readUpdateState(statePath) || {};
  const cfg0 = readStandaloneConfig(configPath) || {};
  const state = {
    currentVersion: readLocalManifestVersion(dlcDir),
    latestVersion: persisted.latestVersion || readLocalManifestVersion(dlcDir),
    autoUpdate: cfg0.autoUpdate !== false,
    checking: false,
    downloading: false,
    applying: false,
    updateAvailable: Boolean(persisted.updateAvailable),
    pendingApply: Boolean(persisted.pendingApply),
    lastCheckedAt: Number(persisted.lastCheckedAt || 0),
    lastError: persisted.lastError || '',
    mode: isPrismActiveFn() ? 'yield-to-prism' : 'standalone',
  };

  function persistState() {
    if (stopped) return;
    try {
      writeUpdateState({
        currentVersion: state.currentVersion,
        latestVersion: state.latestVersion,
        updateAvailable: state.updateAvailable,
        pendingApply: state.pendingApply,
        lastCheckedAt: state.lastCheckedAt,
        lastError: state.lastError,
        pendingAssetUrl: pendingBundle ? (persisted.pendingAssetUrl || '') : '',
        pendingAssetVersion: pendingBundle ? pendingBundle.version : '',
      }, statePath);
    } catch (err) { state.lastError = 'update_state_write_failed/' + (err.code || 'unknown'); }
  }

  function emitState() {
    if (stopped) return;
    const cfg = readStandaloneConfig(configPath) || {};
    state.autoUpdate = cfg.autoUpdate !== false;
    state.mode = isPrismActiveFn() ? 'yield-to-prism' : 'standalone';
    try { onStateChangeFn({ ...state }); } catch {}
  }

  function getStatus() {
    const cfg = readStandaloneConfig(configPath) || {};
    return {
      ...state,
      autoUpdate: cfg.autoUpdate !== false,
      mode: isPrismActiveFn() ? 'yield-to-prism' : 'standalone',
    };
  }

  async function resolveReleaseUrl(cfg) {
    const repo = String(cfg.updateRepo || DEFAULT_REPO).trim();
    const base = String(cfg.updateApiBase || '').trim().replace(/\/+$/, '');
    const apiRoot = base || `https://api.github.com/repos/${repo}`;
    const hdrs = { Accept: 'application/vnd.github+json' };
    if (!cfg.allowPrerelease) {
      try {
        const body = await fetchWithRedirects(fetchImpl, lifetime.signal, `${apiRoot}/releases/latest`, base, 512 * 1024, 15_000, hdrs);
        const asset = pickReleaseAsset(JSON.parse(body.toString('utf8')));
        if (asset) return { ok: true, asset, apiBase: base };
      } catch (err) {
        if (String(err?.message || err) !== 'http_404') throw err;
      }
    }
    const listBody = await fetchWithRedirects(fetchImpl, lifetime.signal, `${apiRoot}/releases?per_page=10`, base, 512 * 1024, 15_000, hdrs);
    const asset = pickBestReleaseAsset(JSON.parse(listBody.toString('utf8')));
    if (!asset) return { ok: false, error: 'no_matching_release_asset' };
    return { ok: true, asset, apiBase: base };
  }

  async function downloadAndVerify(asset, apiBase) {
    state.downloading = true;
    emitState();
    try {
      const zipBuf = await fetchWithRedirects(fetchImpl, lifetime.signal, asset.url, apiBase, MAX_ZIP_BYTES, 90_000);
      if (stopped) return { ok: false, error: 'updater_stopped' };
      const parsed = parseZipBuffer(zipBuf, { maxArchiveBytes: MAX_ZIP_BYTES });
      if (!parsed.ok) return { ok: false, error: parsed.error || 'zip_parse_failed' };

      const extracted = extractDlcEntriesFromZip(parsed.entries);
      if (!extracted.ok) return { ok: false, error: extracted.error || 'dlc_extract_failed' };

      const verified = verifyEntriesFn(parsed.entries, { pubkeys });
      if (!verified || verified.ok !== true) {
        return { ok: false, error: verified?.error || verified?.reason || 'signature_verify_failed' };
      }
      const nextVersion = String(verified.version || '').trim();
      if (!parseSemver(nextVersion) || nextVersion !== asset.tag.replace(/^v/i, '')) {
        return { ok: false, error: 'signed_version_mismatch' };
      }
      if (!extracted.entries.some(entry => entry.path === 'dlc.manifest.json')) {
        return { ok: false, error: 'canonical_manifest_missing' };
      }
      const outerEntries = verifiedOuterEntries(parsed.entries, extracted.mode, verified.manifest);
      return {
        ok: true,
        bundle: {
          version: nextVersion,
          sha256: crypto.createHash('sha256').update(zipBuf).digest('hex'),
          outerEntries,
          dlcEntries: extracted.entries.filter(entry =>
            entry.path === 'dlc.manifest.json' || verified.filesMap.has(entry.path)),
        },
      };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    } finally {
      state.downloading = false;
      emitState();
    }
  }

  async function applyBundle(bundle) {
    if (stopped) return { ok: false, error: 'updater_stopped' };
    if (inFlightApply) return inFlightApply;
    if (compareSemver(bundle.version, readLocalManifestVersion(dlcDir)) <= 0) {
      return { ok: false, error: 'stale_signed_version' };
    }
    const task = (async () => {
      state.applying = true;
      state.lastError = '';
      emitState();
      let dlcTx = null;
      let outerTxs = [];
      try {
        const dlcStageParent = path.dirname(dlcDir);
        const { outerEntries } = bundle;
        dlcTx = writeEntriesAtomicIntoDir(dlcDir, bundle.dlcEntries, dlcStageParent, { keepBackup: true });
        if (outerEntries.length > 0) {
          outerTxs = applyOuterEntriesAtomically(pluginDir, outerEntries, stagingDir);
        }
        cleanupTxBackup(dlcTx);
        for (const tx of outerTxs) cleanupTxBackup(tx);
        pendingBundle = null;
        state.currentVersion = bundle.version;
        state.latestVersion = bundle.version;
        state.updateAvailable = false;
        state.pendingApply = false;
        state.lastError = '';
        persistState();

        // Commit is complete. A failed notification must never undo committed files.
        try {
          if (isPrismActiveFn()) await notifyPrismRefreshFn({ version: bundle.version });
          else await onAppliedFn({ version: bundle.version, sha256: bundle.sha256 });
        } catch (err) {
          state.lastError = 'update_notification_failed/' + (err.code || 'unknown');
        }
        return { ok: true, applied: true, version: bundle.version, shellUpdated: outerEntries.length > 0 };
      } catch (err) {
        const failure = rollback([dlcTx, ...outerTxs].filter(Boolean), err);
        state.lastError = String(failure.message || failure);
        persistState();
        return { ok: false, error: state.lastError };
      } finally {
        state.applying = false;
        emitState();
      }
    })();
    inFlightApply = task.finally(() => { inFlightApply = null; });
    return inFlightApply;
  }

  async function checkNow({ manual = false } = {}) {
    if (stopped) return { ok: false, error: 'updater_stopped' };
    if (inFlightCheck) return inFlightCheck;
    if (typeof fetchImpl !== 'function') {
      state.lastError = 'fetch_unavailable';
      emitState();
      return { ok: false, error: 'fetch_unavailable' };
    }
    inFlightCheck = (async () => {
      state.checking = true;
      state.lastError = '';
      state.currentVersion = readLocalManifestVersion(dlcDir);
      emitState();
      try {
        const cfg = readStandaloneConfig(configPath) || {};
        state.autoUpdate = cfg.autoUpdate !== false;
        const rel = await resolveReleaseUrl(cfg);
        if (stopped) return { ok: false, error: 'updater_stopped' };
        state.lastCheckedAt = Date.now();
        if (!rel.ok) {
          state.lastError = rel.error;
          persistState();
          return { ok: false, error: rel.error };
        }
        const remoteVer = rel.asset.tag.replace(/^v/i, '');
        if (!remoteVer) {
          state.lastError = 'invalid_release_tag';
          persistState();
          return { ok: false, error: 'invalid_release_tag' };
        }
        state.latestVersion = remoteVer;
        const isNewer = compareSemver(remoteVer, state.currentVersion) > 0;
        if (!isNewer) {
          pendingBundle = null;
          state.updateAvailable = false;
          state.pendingApply = false;
          persistState();
          return { ok: true, updateAvailable: false, currentVersion: state.currentVersion, latestVersion: remoteVer };
        }

        const verified = await downloadAndVerify(rel.asset, rel.apiBase);
        if (stopped) return { ok: false, error: 'updater_stopped' };
        if (!verified.ok) {
          pendingBundle = null;
          state.updateAvailable = false;
          state.pendingApply = false;
          state.lastError = verified.error;
          persistState();
          return { ok: false, error: verified.error };
        }

        state.latestVersion = verified.bundle.version;
        state.updateAvailable = true;
        const autoOn = (readStandaloneConfig(configPath) || {}).autoUpdate !== false;
        state.autoUpdate = autoOn;
        if (autoOn) {
          const applied = await applyBundle(verified.bundle);
          return { ...applied, updateAvailable: !applied.ok, manual };
        }
        pendingBundle = verified.bundle;
        state.pendingApply = true;
        persistState();
        return {
          ok: true,
          updateAvailable: true,
          pendingApply: true,
          currentVersion: state.currentVersion,
          latestVersion: verified.bundle.version,
        };
      } catch (err) {
        if (stopped) return { ok: false, error: 'updater_stopped' };
        state.lastCheckedAt = Date.now();
        state.lastError = String(err?.message || err);
        persistState();
        return { ok: false, error: state.lastError };
      } finally {
        state.checking = false;
        emitState();
        inFlightCheck = null;
      }
    })();
    return inFlightCheck;
  }

  async function applyPending() {
    if (stopped) return { ok: false, error: 'updater_stopped' };
    if (pendingBundle) return applyBundle(pendingBundle);
    const cfg = readStandaloneConfig(configPath) || {};
    const rel = await resolveReleaseUrl(cfg).catch((err) => ({ ok: false, error: String(err?.message || err) }));
    if (stopped) return { ok: false, error: 'updater_stopped' };
    if (!rel.ok) {
      state.lastError = rel.error;
      persistState();
      emitState();
      return { ok: false, error: rel.error };
    }
    const verified = await downloadAndVerify(rel.asset, rel.apiBase);
    if (!verified.ok) {
      state.lastError = verified.error;
      persistState();
      emitState();
      return { ok: false, error: verified.error };
    }
    return applyBundle(verified.bundle);
  }

  function start() {
    if (stopped || timer) return;
    const cfg = readStandaloneConfig(configPath) || {};
    const intervalMs = Math.max(60_000, Number(cfg.checkIntervalMs) || DEFAULT_UPDATE_TTL_MS);
    timer = setInterval(() => {
      if (stopped) return;
      void checkNow({ manual: false });
    }, intervalMs);
    timer?.unref?.();
  }

  function stop() {
    stopped = true;
    lifetime.abort();
    pendingBundle = null;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  return {
    getStatus,
    checkNow,
    applyPending,
    start,
    stop,
  };
}

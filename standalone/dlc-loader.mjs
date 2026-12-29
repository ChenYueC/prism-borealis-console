import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  MAX_DLC_FILES,
  MAX_DLC_TOTAL_BYTES,
  MAX_METADATA_BYTES,
  OFFICIAL_ED25519_PUBKEYS,
  PACK_ID,
  THEME_ID,
} from './constants.mjs';
import { extractDlcEntriesFromZip } from './zip-utils.mjs';

const SHA256_HEX_RE = /^[0-9a-f]{64}$/;
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const META_FILES = new Set(['dlc.manifest.json', 'manifest.json', '.dlc-meta.json']);

const sha256Hex = (data) => crypto.createHash('sha256').update(data).digest('hex').toLowerCase();

export function canonicalJson(value, depth = 0) {
  if (depth > 16) throw new Error('DLC manifest exceeds metadata depth budget');
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item, depth + 1)).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value)
      .filter((key) => value[key] !== undefined)
      .sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key], depth + 1)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function buildDlcIntegritySignPayload(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return '';
  const id = typeof manifest.id === 'string' ? manifest.id.trim() : '';
  const version = typeof manifest.version === 'string' ? manifest.version.trim() : '';
  if (!id || !version || /[\r\n]/.test(id) || /[\r\n]/.test(version)) return '';
  const files = manifest.integrity?.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) return '';
  const proto = Object.getPrototypeOf(files);
  if (proto !== Object.prototype && proto !== null) return '';
  const keys = Object.keys(files);
  if (keys.length === 0) return '';

  const sigVersion = manifest.integrity?.sigVersion;
  if (sigVersion === 2) {
    if (manifest.kind !== 'theme' || manifest.integrity.sigAlg !== 'ed25519') return '';
    const { signature: _sig, ...integrityWithoutSig } = manifest.integrity;
    return `obsidian-prism-dlc-v2\n${canonicalJson({ ...manifest, integrity: integrityWithoutSig })}`;
  }
  if (sigVersion !== undefined) return '';

  keys.sort();
  const lines = [];
  for (const rel of keys) {
    if (!rel || /[\r\n]/.test(rel) || files[rel] === null || files[rel] === undefined) return '';
    const digest = String(files[rel]).trim().toLowerCase();
    if (!digest || /[\r\n]/.test(digest)) return '';
    lines.push(`${rel}:${digest}`);
  }
  return `obsidian-prism-dlc-v1\n${id}\n${version}\n${lines.join('\n')}`;
}

function parseEd25519PublicKey(entry) {
  if (typeof entry !== 'string') return null;
  const trimmed = entry.trim();
  if (!trimmed) return null;
  try {
    if (trimmed.includes('BEGIN PUBLIC KEY')) {
      const key = crypto.createPublicKey(trimmed);
      return key.asymmetricKeyType === 'ed25519' ? key : null;
    }
    const raw = Buffer.from(trimmed, 'base64');
    if (raw.length === 32) {
      return crypto.createPublicKey({
        key: Buffer.concat([ED25519_SPKI_PREFIX, raw]),
        format: 'der',
        type: 'spki',
      });
    }
    if (raw.length > 32) {
      const key = crypto.createPublicKey({ key: raw, format: 'der', type: 'spki' });
      return key.asymmetricKeyType === 'ed25519' ? key : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function verifyManifestSignature(manifest, pubkeys = OFFICIAL_ED25519_PUBKEYS) {
  if (!manifest || typeof manifest !== 'object') return false;
  if (manifest.integrity?.sigAlg !== 'ed25519') return false;
  const sigStr = typeof manifest.integrity?.signature === 'string'
    ? manifest.integrity.signature.trim()
    : '';
  if (!sigStr) return false;
  let sigBuf;
  try {
    sigBuf = Buffer.from(sigStr, 'base64');
  } catch {
    return false;
  }
  if (sigBuf.length !== 64) return false;
  const payload = buildDlcIntegritySignPayload(manifest);
  if (!payload) return false;
  const payloadBuf = Buffer.from(payload, 'utf8');
  const keys = Array.isArray(pubkeys) && pubkeys.length > 0 ? pubkeys : OFFICIAL_ED25519_PUBKEYS;
  for (const entry of keys) {
    const keyObj = parseEd25519PublicKey(entry);
    if (!keyObj) continue;
    try {
      if (crypto.verify(null, payloadBuf, keyObj, sigBuf)) return true;
    } catch {}
  }
  return false;
}

export function isSafeRelPath(rel) {
  if (typeof rel !== 'string' || !rel || rel.length > 256) return false;
  if (rel.includes('\\') || rel.startsWith('/') || /^[A-Za-z]:/.test(rel) || rel.includes('\0')) {
    return false;
  }
  const parts = rel.split('/');
  return parts.length <= 12 && parts.every((seg) => seg && seg !== '.' && seg !== '..');
}

function readRegularFileBounded(absPath, maxBytes) {
  const st = fs.lstatSync(absPath);
  if (st.isSymbolicLink() || !st.isFile()) throw new Error('non_regular_file');
  if (st.nlink > 1) throw new Error('hardlink_not_allowed');
  if (st.size < 0 || st.size > maxBytes) throw new Error('file_size_exceeded');
  const fd = fs.openSync(absPath, 'r');
  try {
    const fstat = fs.fstatSync(fd);
    if (!fstat.isFile() || fstat.nlink > 1 || fstat.size !== st.size) {
      throw new Error('file_changed_during_read');
    }
    const buf = Buffer.allocUnsafe(fstat.size);
    let offset = 0;
    while (offset < fstat.size) {
      const read = fs.readSync(fd, buf, offset, fstat.size - offset, offset);
      if (read <= 0) break;
      offset += read;
    }
    if (offset !== fstat.size) throw new Error('short_file_read');
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

function validateManifestCore(manifest, opts = {}) {
  const expectedId = opts.expectedPackId || PACK_ID;
  const pubkeys = opts.pubkeys || OFFICIAL_ED25519_PUBKEYS;
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { ok: false, reason: 'invalid_manifest_json' };
  }
  if (manifest.id !== expectedId || manifest.kind !== 'theme') {
    return { ok: false, reason: 'manifest_id_or_kind_mismatch' };
  }
  if (manifest.sleeping === true || manifest.integrity?.algorithm !== 'sha256') {
    return { ok: false, reason: 'manifest_inactive_or_bad_alg' };
  }
  if (manifest.integrity.sigVersion !== 2 || !verifyManifestSignature(manifest, pubkeys)) {
    return { ok: false, reason: 'invalid_ed25519_signature' };
  }
  const declared = manifest.integrity.files;
  if (!declared || typeof declared !== 'object' || Array.isArray(declared)) {
    return { ok: false, reason: 'missing_integrity_files' };
  }
  const declaredKeys = Object.keys(declared);
  if (!declaredKeys.length || declaredKeys.length > MAX_DLC_FILES) {
    return { ok: false, reason: 'integrity_file_count_out_of_bounds' };
  }
  for (const rel of declaredKeys) {
    if (!isSafeRelPath(rel) || META_FILES.has(rel)) {
      return { ok: false, reason: `unsafe_manifest_path:${rel}` };
    }
    const hex = String(declared[rel] || '').trim().toLowerCase();
    if (!SHA256_HEX_RE.test(hex)) {
      return { ok: false, reason: `invalid_manifest_sha256:${rel}` };
    }
  }
  return { ok: true, declared, declaredKeys };
}

function walkDiskFilesStrict(rootDir, realRootDir) {
  const filesMap = new Map();
  let totalBytes = 0;

  const walk = (curDir, prefix, depth) => {
    if (depth > 10) throw new Error('directory_depth_exceeded');
    const ents = fs.readdirSync(curDir, { withFileTypes: true });
    for (const ent of ents) {
      const name = ent.name;
      const rel = prefix ? `${prefix}/${name}` : name;
      const abs = path.join(curDir, name);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) throw new Error(`symlink_not_allowed:${rel}`);
      if (st.isDirectory()) {
        walk(abs, rel, depth + 1);
        continue;
      }
      if (!st.isFile()) throw new Error(`special_file_not_allowed:${rel}`);
      if (META_FILES.has(rel)) continue;
      if (!isSafeRelPath(rel)) throw new Error(`unsafe_disk_path:${rel}`);
      if (filesMap.size >= MAX_DLC_FILES) throw new Error('too_many_dlc_files');
      const realFile = fs.realpathSync(abs);
      const relFromRoot = path.relative(realRootDir, realFile);
      if (!relFromRoot || relFromRoot.startsWith('..') || path.isAbsolute(relFromRoot)) {
        throw new Error(`path_escape:${rel}`);
      }
      const remaining = MAX_DLC_TOTAL_BYTES - totalBytes;
      const buf = readRegularFileBounded(abs, remaining);
      totalBytes += buf.length;
      if (totalBytes > MAX_DLC_TOTAL_BYTES) throw new Error('dlc_total_size_exceeded');
      filesMap.set(rel, buf);
    }
  };

  walk(rootDir, '', 0);
  return filesMap;
}

export function verifyDlcDirectory(dlcDir, opts = {}) {
  try {
    const resolved = path.resolve(dlcDir || '');
    if (!fs.existsSync(resolved)) {
      return { ok: false, version: '', manifest: null, filesMap: null, reason: 'dlc_dir_missing' };
    }
    const dirSt = fs.lstatSync(resolved);
    if (dirSt.isSymbolicLink() || !dirSt.isDirectory()) {
      return { ok: false, version: '', manifest: null, filesMap: null, reason: 'dlc_dir_invalid' };
    }
    const realDir = fs.realpathSync(resolved);

    let manifestBuf = null;
    for (const mName of ['dlc.manifest.json', 'manifest.json']) {
      const mPath = path.join(resolved, mName);
      if (fs.existsSync(mPath)) {
        manifestBuf = readRegularFileBounded(mPath, MAX_METADATA_BYTES);
        break;
      }
    }
    if (!manifestBuf) {
      return { ok: false, version: '', manifest: null, filesMap: null, reason: 'manifest_missing' };
    }
    const manifest = JSON.parse(manifestBuf.toString('utf8').replace(/^\uFEFF/, ''));
    const core = validateManifestCore(manifest, opts);
    if (!core.ok) {
      return { ok: false, version: '', manifest, filesMap: null, reason: core.reason };
    }

    const filesMap = walkDiskFilesStrict(resolved, realDir);
    if (filesMap.size !== core.declaredKeys.length) {
      return { ok: false, version: '', manifest, filesMap: null, reason: 'file_count_mismatch' };
    }
    for (const rel of core.declaredKeys) {
      const buf = filesMap.get(rel);
      if (!buf) {
        return { ok: false, version: '', manifest, filesMap: null, reason: `missing_file:${rel}` };
      }
      if (sha256Hex(buf) !== String(core.declared[rel]).toLowerCase()) {
        return { ok: false, version: '', manifest, filesMap: null, reason: `sha256_mismatch:${rel}` };
      }
    }
    return {
      ok: true,
      version: String(manifest.version || ''),
      manifest,
      filesMap,
      reason: 'ok',
    };
  } catch (err) {
    return {
      ok: false,
      version: '',
      manifest: null,
      filesMap: null,
      reason: String(err?.message || 'dlc_verify_failed'),
    };
  }
}

export function verifyDlcZipEntries(entries, opts = {}) {
  try {
    if (!Array.isArray(entries) || entries.length === 0) {
      return { ok: false, version: '', manifest: null, filesMap: null, mode: '', reason: 'empty_zip_entries' };
    }
    const extracted = extractDlcEntriesFromZip(entries);
    const mode = extracted?.mode || '';
    const dlcEntries = Array.isArray(extracted?.entries) ? extracted.entries : [];
    if (!dlcEntries.length) {
      return { ok: false, version: '', manifest: null, filesMap: null, mode, reason: 'no_dlc_entries' };
    }

    const manifestEntry = dlcEntries.find((e) => e.path === 'dlc.manifest.json')
      || dlcEntries.find((e) => e.path === 'manifest.json');
    if (!manifestEntry || !Buffer.isBuffer(manifestEntry.data)) {
      return { ok: false, version: '', manifest: null, filesMap: null, mode, reason: 'manifest_missing' };
    }
    if (manifestEntry.data.length > MAX_METADATA_BYTES) {
      return { ok: false, version: '', manifest: null, filesMap: null, mode, reason: 'manifest_too_large' };
    }
    const manifest = JSON.parse(manifestEntry.data.toString('utf8').replace(/^\uFEFF/, ''));
    const core = validateManifestCore(manifest, opts);
    if (!core.ok) {
      return { ok: false, version: '', manifest, filesMap: null, mode, reason: core.reason };
    }

    const filesMap = new Map();
    let totalBytes = 0;
    for (const ent of dlcEntries) {
      const rel = String(ent?.path || '');
      if (META_FILES.has(rel)) continue;
      if (!isSafeRelPath(rel)) {
        return { ok: false, version: '', manifest, filesMap: null, mode, reason: `unsafe_zip_path:${rel}` };
      }
      if (filesMap.has(rel)) {
        return { ok: false, version: '', manifest, filesMap: null, mode, reason: `duplicate_zip_file:${rel}` };
      }
      const data = Buffer.isBuffer(ent.data) ? ent.data : Buffer.from(ent.data || '');
      totalBytes += data.length;
      if (filesMap.size >= MAX_DLC_FILES || totalBytes > MAX_DLC_TOTAL_BYTES) {
        return { ok: false, version: '', manifest, filesMap: null, mode, reason: 'dlc_zip_budget_exceeded' };
      }
      filesMap.set(rel, data);
    }

    if (filesMap.size !== core.declaredKeys.length) {
      return { ok: false, version: '', manifest, filesMap: null, mode, reason: 'file_count_mismatch' };
    }
    for (const rel of core.declaredKeys) {
      const buf = filesMap.get(rel);
      if (!buf) {
        return { ok: false, version: '', manifest, filesMap: null, mode, reason: `missing_file:${rel}` };
      }
      if (sha256Hex(buf) !== String(core.declared[rel]).toLowerCase()) {
        return { ok: false, version: '', manifest, filesMap: null, mode, reason: `sha256_mismatch:${rel}` };
      }
    }

    return {
      ok: true,
      version: String(manifest.version || ''),
      manifest,
      filesMap,
      mode,
      reason: 'ok',
    };
  } catch (err) {
    return {
      ok: false,
      version: '',
      manifest: null,
      filesMap: null,
      mode: '',
      reason: String(err?.message || 'zip_verify_failed'),
    };
  }
}

export function splitBorealisCss(manifest, filesMap) {
  const entryStyles = manifest?.entry?.styles;
  const coreList = [];
  const homeList = [];
  const wsList = [];
  if (entryStyles && typeof entryStyles === 'object' && !Array.isArray(entryStyles)) {
    for (const rel of entryStyles.core || []) coreList.push(rel);
    for (const rel of entryStyles.home || []) homeList.push(rel);
    for (const rel of entryStyles.workspace || []) wsList.push(rel);
  } else if (Array.isArray(entryStyles)) {
    for (const rel of entryStyles) coreList.push(rel);
  }

  const cssParts = [];
  const homeParts = [];
  const wsParts = [];
  const setParts = [];
  const auxParts = [];
  const popParts = [];

  const splitTaggedCss = (raw) => {
    const coreChunks = [];
    const re = /\/\*!@BR_(HOME|WS|SET|AUX|POP)_S\*\/([\s\S]*?)\/\*!@BR_\1_E\*\//g;
    let last = 0;
    let m;
    while ((m = re.exec(raw)) !== null) {
      if (m.index > last) coreChunks.push(raw.slice(last, m.index));
      const body = m[2].trim();
      if (body) {
        if (m[1] === 'HOME') homeParts.push(body);
        else if (m[1] === 'WS') wsParts.push(body);
        else if (m[1] === 'SET') setParts.push(body);
        else if (m[1] === 'AUX') auxParts.push(body);
        else popParts.push(body);
      }
      last = re.lastIndex;
    }
    if (last < raw.length) coreChunks.push(raw.slice(last));
    return coreChunks.join('\n').trim();
  };

  for (const rel of coreList) {
    const buf = filesMap.get(rel);
    if (!buf) continue;
    const coreCss = splitTaggedCss(buf.toString('utf8'));
    if (coreCss) cssParts.push(coreCss);
  }
  for (const rel of homeList) {
    const buf = filesMap.get(rel);
    if (!buf) continue;
    const text = buf.toString('utf8').trim();
    if (text) homeParts.unshift(text);
  }
  for (const rel of wsList) {
    const buf = filesMap.get(rel);
    if (!buf) continue;
    const text = buf.toString('utf8').trim();
    if (text) wsParts.push(text);
  }

  if (homeParts.length) cssParts.push(`/*@BR_HOME_S*/${homeParts.join('\n')}/*@BR_HOME_E*/`);
  if (wsParts.length) cssParts.push(`/*@BR_WS_S*/${wsParts.join('\n')}/*@BR_WS_E*/`);
  if (setParts.length) cssParts.push(`/*@BR_SET_S*/${setParts.join('\n')}/*@BR_SET_E*/`);
  if (auxParts.length) cssParts.push(`/*@BR_AUX_S*/${auxParts.join('\n')}/*@BR_AUX_E*/`);
  if (popParts.length) cssParts.push(`/*@BR_POP_S*/${popParts.join('\n')}/*@BR_POP_E*/`);
  return cssParts.join('\n');
}

export function buildStandalonePayload(dlcDir, shimJsSource, config = {}, updateStatus = {}, opts = {}) {
  const verified = verifyDlcDirectory(dlcDir, opts);
  if (!verified.ok) {
    return {
      ok: false,
      reason: verified.reason,
      codeHash: '',
      version: '',
      cssText: '',
      jsBundle: '',
      configPayload: null,
    };
  }
  const { manifest, filesMap, version } = verified;
  const cssText = splitBorealisCss(manifest, filesMap);
  const entry = manifest?.entry && typeof manifest.entry === 'object' ? manifest.entry : {};
  const parts = [];

  if (typeof shimJsSource === 'string' && shimJsSource.trim()) {
    parts.push(shimJsSource.trim().replace(/;?\s*$/, ';'));
  }
  for (const rel of entry.engines || []) {
    const buf = filesMap.get(rel);
    if (!buf) continue;
    parts.push(buf.toString('utf8').trim().replace(/;?\s*$/, ';'));
  }
  for (const rel of entry.scripts || []) {
    const buf = filesMap.get(rel);
    if (!buf) continue;
    parts.push(buf.toString('utf8').trim().replace(/;?\s*$/, ';'));
  }

  const jsBundle = parts.join('\n');
  const codeHash = sha256Hex(
    `${version}\0${manifest.integrity.signature || ''}\0${cssText}\0${jsBundle}`,
  );
  const configPayload = {
    themeId: THEME_ID,
    borealisHomePreset: config.borealisHomePreset || 'terracotta',
    themeOverride: config.themeOverride === 'light' || config.themeOverride === 'dark'
      ? config.themeOverride
      : 'dark',
    motionLevel: config.motionLevel || 'standard',
    sidebarCompact: Boolean(config.sidebarCompact),
    soundEnabled: config.soundEnabled !== false,
    themePrefs: config.themePrefs && typeof config.themePrefs === 'object' ? config.themePrefs : { borealis: {} },
    autoUpdate: config.autoUpdate !== false,
    standaloneVersion: version,
    updateStatus: updateStatus && typeof updateStatus === 'object' ? updateStatus : {},
  };

  return {
    ok: true,
    codeHash,
    version,
    cssText,
    jsBundle,
    configPayload,
    manifest,
  };
}

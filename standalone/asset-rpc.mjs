import fs from 'node:fs';
import path from 'node:path';
import { MAX_ASSET_BYTES, THEME_ID } from './constants.mjs';

const ALLOWED_MIME = Object.freeze({
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.glsl': 'text/plain; charset=utf-8',
});

function normalizeAssetRelPath(rawRel) {
  if (typeof rawRel !== 'string') return '';
  const trimmed = rawRel.trim().replace(/^\/+/, '');
  if (!trimmed || trimmed.length > 200) return '';
  if (trimmed.includes('\\') || trimmed.includes('\0') || /^[A-Za-z]:/.test(trimmed)) return '';
  const candidate = trimmed.includes('/') ? trimmed : `assets/${trimmed}`;
  const parts = candidate.split('/');
  if (parts.length < 2 || parts.length > 6) return '';
  if (parts.some((seg) => !seg || seg === '.' || seg === '..')) return '';
  const top = parts[0];
  if (top !== 'assets' && top !== 'covers') return '';
  const ext = path.posix.extname(candidate).toLowerCase();
  if (!Object.hasOwn(ALLOWED_MIME, ext)) return '';
  return candidate;
}

function verifyAssetPathAndStatSync(realDlcDir, relPath, maxBytes) {
  const parts = relPath.split('/');
  let cur = realDlcDir;
  for (let i = 0; i < parts.length; i += 1) {
    cur = path.join(cur, parts[i]);
    const st = fs.lstatSync(cur);
    if (st.isSymbolicLink()) throw new Error('symlink_asset_blocked');
    if (i < parts.length - 1 && !st.isDirectory()) throw new Error('invalid_asset_dir');
    if (i === parts.length - 1) {
      if (!st.isFile()) throw new Error('asset_not_file');
      if (st.nlink > 1) throw new Error('hardlink_asset_blocked');
      if (st.size < 0 || st.size > maxBytes) throw new Error('asset_too_large');
      const realTarget = fs.realpathSync(cur);
      const rel = path.relative(realDlcDir, realTarget);
      if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
        throw new Error('asset_path_escape');
      }
      return { absPath: realTarget, curPath: cur, st };
    }
  }
  throw new Error('asset_not_found');
}

function readAssetFdSync(curPath, st) {
  const fd = fs.openSync(curPath, 'r');
  try {
    const fstat = fs.fstatSync(fd);
    if (!fstat.isFile() || fstat.nlink > 1 || fstat.size !== st.size) {
      throw new Error('asset_changed_during_read');
    }
    const buf = Buffer.allocUnsafe(fstat.size);
    let offset = 0;
    while (offset < fstat.size) {
      const read = fs.readSync(fd, buf, offset, fstat.size - offset, offset);
      if (read <= 0) break;
      offset += read;
    }
    if (offset !== fstat.size) throw new Error('asset_short_read');
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

export function createAssetRpcHandler(dlcDir, opts = {}) {
  const maxBytes = Math.max(1024, Math.min(MAX_ASSET_BYTES, Number(opts.maxAssetBytes) || MAX_ASSET_BYTES));
  const maxCacheEntries = Math.max(0, Math.min(256, Number(opts.maxCacheEntries ?? 32) || 0));
  const maxCacheBytes = Math.max(0, Number(opts.maxCacheBytes ?? 16 * 1024 * 1024) || 0);
  const expectedTheme = typeof opts.themeId === 'string' && opts.themeId.trim()
    ? opts.themeId.trim()
    : THEME_ID;
  const cache = new Map();
  let cachedBytes = 0;

  const deleteCacheKey = (key) => {
    const prev = cache.get(key);
    if (!prev) return;
    cache.delete(key);
    cachedBytes -= prev.cacheBytes;
  };

  const putCache = (absPath, entry) => {
    deleteCacheKey(absPath);
    if (maxCacheEntries <= 0 || maxCacheBytes <= 0 || entry.cacheBytes > maxCacheBytes) return;
    while (cache.size >= maxCacheEntries || cachedBytes + entry.cacheBytes > maxCacheBytes) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey === undefined) break;
      deleteCacheKey(oldestKey);
    }
    cache.set(absPath, entry);
    cachedBytes += entry.cacheBytes;
  };

  const handleCall = async function handleCall(rawPayload, sendResolve) {
    let reqId = 0;
    const reply = async (errMsg, dataObj) => {
      if (typeof sendResolve === 'function') {
        await sendResolve(reqId, errMsg || null, dataObj || null);
      }
    };

    try {
      const payload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
      if (!payload || typeof payload !== 'object') {
        await reply('invalid_asset_request', null);
        return { ok: false, error: 'invalid_asset_request' };
      }
      reqId = Number(payload.reqId);
      if (!Number.isSafeInteger(reqId) || reqId < 0) {
        return { ok: false, error: 'invalid_req_id' };
      }
      const themeId = typeof payload.themeId === 'string' && payload.themeId.trim()
        ? payload.themeId.trim()
        : expectedTheme;
      if (themeId !== expectedTheme) {
        await reply('unsupported_theme_id', null);
        return { ok: false, error: 'unsupported_theme_id' };
      }
      const relRaw = typeof payload.relPath === 'string'
        ? payload.relPath
        : (typeof payload.assetPath === 'string' ? payload.assetPath : '');
      const relPath = normalizeAssetRelPath(relRaw);
      if (!relPath) {
        await reply('forbidden_asset_path', null);
        return { ok: false, error: 'forbidden_asset_path' };
      }

      const resolvedRoot = path.resolve(dlcDir || '');
      const rootSt = fs.lstatSync(resolvedRoot);
      if (rootSt.isSymbolicLink() || !rootSt.isDirectory()) {
        await reply('dlc_dir_invalid', null);
        return { ok: false, error: 'dlc_dir_invalid' };
      }
      const realDlcDir = fs.realpathSync(resolvedRoot);
      const { absPath, curPath, st } = verifyAssetPathAndStatSync(realDlcDir, relPath, maxBytes);
      const ext = path.posix.extname(relPath).toLowerCase();
      const mime = ALLOWED_MIME[ext];

      const hit = cache.get(absPath);
      if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size && hit.ino === st.ino) {
        cache.delete(absPath);
        cache.set(absPath, hit);
        await reply(null, {
          mime: hit.mime,
          base64: hit.base64,
          sizeBytes: hit.sizeBytes,
          relPath,
        });
        return { ok: true, relPath, mime: hit.mime, sizeBytes: hit.sizeBytes, cached: true };
      }

      const buf = readAssetFdSync(curPath, st);
      const base64 = buf.toString('base64');
      putCache(absPath, {
        mtimeMs: st.mtimeMs,
        size: st.size,
        ino: st.ino,
        mime,
        base64,
        sizeBytes: buf.length,
        cacheBytes: base64.length,
      });
      const data = {
        mime,
        base64,
        sizeBytes: buf.length,
        relPath,
      };
      await reply(null, data);
      return { ok: true, relPath, mime, sizeBytes: buf.length, cached: false };
    } catch (err) {
      const code = String(err?.message || 'asset_read_failed');
      await reply(code, null);
      return { ok: false, error: code };
    }
  };

  handleCall.getCacheStats = () => ({
    entries: cache.size,
    bytes: cachedBytes,
    maxEntries: maxCacheEntries,
    maxBytes: maxCacheBytes,
  });

  return handleCall;
}

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DEFAULT_MAX_FILES = 256;
const DEFAULT_MAX_TOTAL_BYTES = 32 * 1024 * 1024;
const DEFAULT_MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const WIN_BAD_SEG_RE = /[<>:"|?*]/;
const WIN_RESERVED_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function normalizeEntryPath(rawName, isDir = false) {
  if (typeof rawName !== 'string' || !rawName || rawName.length > 260) {
    return { ok: false, error: 'invalid_zip_entry_path' };
  }
  if (/[\x00-\x1f\x7f]/.test(rawName) || rawName.includes(':')) {
    return { ok: false, error: 'zip_slip_detected' };
  }
  const unified = rawName.replace(/\\/g, '/');
  if (unified.startsWith('/') || /^[a-zA-Z]:/.test(unified) || path.posix.isAbsolute(unified)) {
    return { ok: false, error: 'zip_slip_detected' };
  }
  const trimmed = isDir ? unified.replace(/\/+$/, '') : unified;
  if (!trimmed) {
    return isDir ? { ok: true, normalized: '' } : { ok: false, error: 'invalid_zip_entry_path' };
  }
  if (trimmed.endsWith('/')) return { ok: false, error: 'zip_slip_detected' };
  const segs = trimmed.split('/');
  if (!segs.length || segs.length > 16) return { ok: false, error: 'invalid_zip_entry_path' };
  for (const seg of segs) {
    if (!seg || seg === '.' || seg === '..') return { ok: false, error: 'zip_slip_detected' };
    if (WIN_BAD_SEG_RE.test(seg) || seg.endsWith('.') || seg.endsWith(' ')) {
      return { ok: false, error: 'invalid_zip_entry_path' };
    }
    if (WIN_RESERVED_RE.test(seg) || seg.toLowerCase() === '.git') {
      return { ok: false, error: 'forbidden_zip_entry_path' };
    }
  }
  return { ok: true, normalized: segs.join('/') };
}

function assertNoSymlinkChain(targetPath, stopRoot) {
  const absTarget = path.resolve(targetPath);
  const absStop = stopRoot ? path.resolve(stopRoot) : path.parse(absTarget).root;
  let cur = absTarget;
  for (let i = 0; i < 64; i += 1) {
    try {
      const st = fs.lstatSync(cur);
      if (st.isSymbolicLink()) throw new Error(`symlink_not_allowed:${cur}`);
    } catch (err) {
      if (err?.code !== 'ENOENT') throw err;
    }
    if (cur === absStop) break;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
}

export function parseZipBuffer(input, opts = {}) {
  const buf = Buffer.isBuffer(input) ? input : (input instanceof Uint8Array ? Buffer.from(input) : null);
  const maxFiles = Math.max(1, Math.floor(Number(opts.maxFiles) || DEFAULT_MAX_FILES));
  const maxTotalBytes = Math.max(1, Math.floor(Number(opts.maxTotalBytes) || DEFAULT_MAX_TOTAL_BYTES));
  const maxArchiveBytes = Math.max(1, Math.floor(Number(opts.maxArchiveBytes) || DEFAULT_MAX_ARCHIVE_BYTES));

  if (!buf || buf.byteLength < 22) return { ok: false, error: 'invalid_zip_buffer' };
  if (buf.byteLength > maxArchiveBytes) return { ok: false, error: 'zip_archive_too_large' };

  const u16 = (o) => buf.readUInt16LE(o);
  const u32 = (o) => buf.readUInt32LE(o);

  let eocd = -1;
  const minOff = Math.max(0, buf.byteLength - 65557);
  for (let i = buf.byteLength - 22; i >= minOff; i -= 1) {
    if (u32(i) === 0x06054b50 && i + 22 + u16(i + 20) === buf.byteLength) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { ok: false, error: 'invalid_zip_eocd' };

  const diskNo = u16(eocd + 4);
  const cdDiskNo = u16(eocd + 6);
  const diskEntries = u16(eocd + 8);
  const totalEntries = u16(eocd + 10);
  const cdSize = u32(eocd + 12);
  const cdOffset = u32(eocd + 16);

  if (diskNo !== 0 || cdDiskNo !== 0 || diskEntries !== totalEntries) {
    return { ok: false, error: 'unsupported_multipart_zip' };
  }
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    return { ok: false, error: 'zip64_not_supported' };
  }
  if (totalEntries === 0) return { ok: false, error: 'empty_zip_archive' };
  if (totalEntries > maxFiles) return { ok: false, error: 'zip_too_many_entries' };
  if (cdOffset + cdSize > eocd) return { ok: false, error: 'corrupt_zip_central_dir' };

  const entries = [];
  const seen = new Set();
  const parents = new Set();
  let totalUncompressed = 0;
  let cdPos = cdOffset;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cdPos + 46 > cdOffset + cdSize || u32(cdPos) !== 0x02014b50) {
      return { ok: false, error: 'corrupt_zip_entry' };
    }
    const flags = u16(cdPos + 8);
    const method = u16(cdPos + 10);
    const expectedCrc = u32(cdPos + 16);
    const compSize = u32(cdPos + 20);
    const uncompSize = u32(cdPos + 24);
    const nameLen = u16(cdPos + 28);
    const extraLen = u16(cdPos + 30);
    const commentLen = u16(cdPos + 32);
    const extAttr = u32(cdPos + 38);
    const localOffset = u32(cdPos + 42);
    const nextCd = cdPos + 46 + nameLen + extraLen + commentLen;
    if (nextCd > cdOffset + cdSize) return { ok: false, error: 'corrupt_zip_entry' };

    const rawName = buf.subarray(cdPos + 46, cdPos + 46 + nameLen).toString('utf8');
    cdPos = nextCd;

    if (flags & 0x0001) return { ok: false, error: 'zip_encrypted_entry', file: rawName };
    if (compSize === 0xffffffff || uncompSize === 0xffffffff || localOffset === 0xffffffff) {
      return { ok: false, error: 'zip64_not_supported', file: rawName };
    }

    const unixType = (extAttr >>> 16) & 0o170000;
    if (unixType === 0o120000) return { ok: false, error: 'zip_symlink_not_allowed', file: rawName };
    if (unixType !== 0 && unixType !== 0o100000 && unixType !== 0o040000) {
      return { ok: false, error: 'zip_special_file_not_allowed', file: rawName };
    }

    const isDir = rawName.endsWith('/') || rawName.endsWith('\\') || unixType === 0o040000;
    const norm = normalizeEntryPath(rawName, isDir);
    if (!norm.ok) return { ok: false, error: norm.error, file: rawName };
    if (isDir) continue;

    const entryPath = norm.normalized;
    const low = entryPath.toLowerCase();
    const segments = low.split('/');
    for (let j = 1; j < segments.length; j++) {
      const parent = segments.slice(0, j).join('/');
      if (seen.has(parent)) return { ok: false, error: 'zip_path_conflict', file: entryPath };
      parents.add(parent);
    }
    if (parents.has(low)) return { ok: false, error: 'zip_path_conflict', file: entryPath };
    if (seen.has(low)) return { ok: false, error: 'duplicate_zip_entry', file: entryPath };
    seen.add(low);

    if (uncompSize > maxTotalBytes - totalUncompressed) {
      return { ok: false, error: 'zip_size_limit_exceeded', file: entryPath };
    }
    if (localOffset + 30 > cdOffset || u32(localOffset) !== 0x04034b50) {
      return { ok: false, error: 'corrupt_local_header', file: entryPath };
    }
    const lfNameLen = u16(localOffset + 26);
    const lfExtraLen = u16(localOffset + 28);
    const localName = buf.subarray(localOffset + 30, localOffset + 30 + lfNameLen);
    if (lfNameLen !== nameLen || !localName.equals(Buffer.from(rawName))
        || flags !== u16(localOffset + 6) || method !== u16(localOffset + 8)
        || (!(flags & 8) && (u32(localOffset + 14) !== expectedCrc
          || u32(localOffset + 18) !== compSize || u32(localOffset + 22) !== uncompSize))) {
      return { ok: false, error: 'zip_local_header_mismatch', file: entryPath };
    }
    const dataStart = localOffset + 30 + lfNameLen + lfExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > cdOffset) return { ok: false, error: 'corrupt_local_data', file: entryPath };

    const compSlice = buf.subarray(dataStart, dataEnd);
    let data;
    if (method === 0) {
      if (compSize !== uncompSize) return { ok: false, error: 'zip_size_mismatch', file: entryPath };
      data = Buffer.from(compSlice);
    } else if (method === 8) {
      try {
        data = zlib.inflateRawSync(compSlice, { maxOutputLength: maxTotalBytes - totalUncompressed + 1 });
      } catch {
        return { ok: false, error: 'zip_inflate_failed', file: entryPath };
      }
      if (data.byteLength !== uncompSize) {
        return { ok: false, error: 'zip_size_mismatch', file: entryPath };
      }
    } else {
      return { ok: false, error: 'unsupported_zip_method', file: entryPath, method };
    }

    if (crc32(data) !== expectedCrc) {
      return { ok: false, error: 'zip_crc_mismatch', file: entryPath };
    }

    totalUncompressed += data.byteLength;
    entries.push({
      path: entryPath,
      name: entryPath,
      data,
      size: data.byteLength,
      crc: expectedCrc,
      method,
      extAttr,
    });
  }

  if (entries.length === 0) return { ok: false, error: 'empty_zip_archive' };
  return { ok: true, entries, totalBytes: totalUncompressed };
}

export function extractDlcEntriesFromZip(input) {
  const list = Array.isArray(input) ? input : (Array.isArray(input?.entries) ? input.entries : null);
  if (!list) return { ok: false, error: 'invalid_zip_entries', mode: 'none', entries: [] };

  const clean = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const p = String(raw.path ?? raw.name ?? '').replace(/\\/g, '/');
    if (!p || p.endsWith('/')) continue;
    const norm = normalizeEntryPath(p, false);
    if (!norm.ok) return { ok: false, error: norm.error, mode: 'none', entries: [] };
    clean.push({
      ...raw,
      path: norm.normalized,
      name: norm.normalized,
      data: Buffer.isBuffer(raw.data) ? raw.data : Buffer.from(raw.data || []),
    });
  }

  const hasRootManifest = clean.some((e) => {
    const low = e.path.toLowerCase();
    return low === 'dlc.manifest.json' || low === 'manifest.json';
  });
  if (hasRootManifest) {
    return { ok: true, mode: 'root-dlc', prefix: '', entries: clean };
  }

  const hasNestedManifest = clean.some((e) => {
    const low = e.path.toLowerCase();
    return low === 'prism-dlc/dlc.manifest.json' || low === 'prism-dlc/manifest.json';
  });
  if (hasNestedManifest) {
    const stripped = [];
    const seen = new Set();
    for (const e of clean) {
      if (!e.path.startsWith('prism-dlc/')) continue;
      const rel = e.path.slice('prism-dlc/'.length);
      if (!rel) continue;
      const low = rel.toLowerCase();
      if (seen.has(low)) return { ok: false, error: 'duplicate_nested_dlc_entry', mode: 'nested-prism-dlc', entries: [] };
      seen.add(low);
      stripped.push({ ...e, path: rel, name: rel });
    }
    return { ok: true, mode: 'nested-prism-dlc', prefix: 'prism-dlc/', entries: stripped };
  }

  return { ok: false, error: 'missing_dlc_manifest', mode: 'none', entries: [] };
}

function toDosTimeDate(date = new Date()) {
  const year = Math.max(1980, date.getUTCFullYear());
  const dosTime = ((date.getUTCHours() & 0x1f) << 11) | ((date.getUTCMinutes() & 0x3f) << 5) | ((date.getUTCSeconds() >> 1) & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | (((date.getUTCMonth() + 1) & 0x0f) << 5) | (date.getUTCDate() & 0x1f);
  return { dosTime, dosDate };
}

export function createZipBuffer(files, opts = {}) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('createZipBuffer requires a non-empty array of files');
  }
  const level = opts.level !== undefined ? Math.max(0, Math.min(9, Number(opts.level))) : 6;
  const fixedDate = opts.mtime instanceof Date ? opts.mtime : new Date('2026-01-01T00:00:00Z');
  const { dosTime, dosDate } = toDosTimeDate(fixedDate);
  const seen = new Set();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const item of files) {
    const norm = normalizeEntryPath(String(item.path ?? item.name ?? ''), false);
    if (!norm.ok) throw new Error(`Invalid ZIP entry path (${norm.error}): ${item.path ?? item.name}`);
    const entryPath = norm.normalized;
    const low = entryPath.toLowerCase();
    if (seen.has(low)) throw new Error(`Duplicate ZIP entry path: ${entryPath}`);
    seen.add(low);

    const rawData = Buffer.isBuffer(item.data) ? item.data : Buffer.from(item.data || '');
    const nameBuf = Buffer.from(entryPath, 'utf8');
    const crc = crc32(rawData);
    const shouldDeflate = level > 0 && rawData.byteLength > 0 && !/\.(?:webp|png|jpg|jpeg|woff2|zip)$/i.test(entryPath);
    const compData = shouldDeflate ? zlib.deflateRawSync(rawData, { level }) : rawData;
    const useDeflate = shouldDeflate && compData.byteLength < rawData.byteLength;
    const payload = useDeflate ? compData : rawData;
    const method = useDeflate ? 8 : 0;
    const mode = typeof item.mode === 'number' ? (item.mode & 0o777) : (/\.(?:sh)$/i.test(entryPath) ? 0o755 : 0o644);
    const extAttr = ((0o100000 | mode) << 16) >>> 0;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0x0800, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(payload.byteLength, 18);
    lfh.writeUInt32LE(rawData.byteLength, 22);
    lfh.writeUInt16LE(nameBuf.byteLength, 26);
    lfh.writeUInt16LE(0, 28);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE((3 << 8) | 20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0x0800, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(dosTime, 12);
    cdh.writeUInt16LE(dosDate, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(payload.byteLength, 20);
    cdh.writeUInt32LE(rawData.byteLength, 24);
    cdh.writeUInt16LE(nameBuf.byteLength, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(extAttr, 38);
    cdh.writeUInt32LE(offset, 42);

    localParts.push(lfh, nameBuf, payload);
    centralParts.push(cdh, nameBuf);
    offset += lfh.byteLength + nameBuf.byteLength + payload.byteLength;
  }

  const cdOffset = offset;
  let cdSize = 0;
  for (const part of centralParts) cdSize += part.byteLength;

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(cdOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

export function extractZipToDir(buf, targetDir, opts = {}) {
  const parsed = parseZipBuffer(buf, opts);
  if (!parsed.ok) return parsed;

  const absRoot = path.resolve(targetDir);
  const filter = typeof opts.filter === 'function' ? opts.filter : null;
  const selected = [];
  for (const entry of parsed.entries) {
    if (filter && !filter(entry.path, entry)) continue;
    const norm = normalizeEntryPath(entry.path, false);
    if (!norm.ok) return { ok: false, error: norm.error, file: entry.path };
    const dest = path.resolve(absRoot, ...norm.normalized.split('/'));
    if (dest !== absRoot && !dest.startsWith(`${absRoot}${path.sep}`)) {
      return { ok: false, error: 'zip_slip_detected', file: entry.path };
    }
    selected.push({ entry, rel: norm.normalized, dest });
  }

  if (selected.length === 0) return { ok: false, error: 'empty_zip_extraction' };

  const parentDir = path.dirname(absRoot);
  fs.mkdirSync(parentDir, { recursive: true });
  assertNoSymlinkChain(parentDir, parentDir);
  const stageDir = path.join(parentDir, `.${path.basename(absRoot)}.stage-${process.pid}-${Date.now()}`);
  try {
    fs.mkdirSync(stageDir, { recursive: true });
    for (const item of selected) {
      const stageDest = path.resolve(stageDir, ...item.rel.split('/'));
      fs.mkdirSync(path.dirname(stageDest), { recursive: true });
      const mode = (item.entry.extAttr >>> 16) & 0o777;
      fs.writeFileSync(stageDest, item.entry.data, { flag: 'wx', mode: mode ? mode : 0o644 });
    }
    if (opts.replace === true && fs.existsSync(absRoot)) {
      const backupDir = path.join(parentDir, `.${path.basename(absRoot)}.bak-${process.pid}-${Date.now()}`);
      fs.renameSync(absRoot, backupDir);
      try {
        fs.renameSync(stageDir, absRoot);
        fs.rmSync(backupDir, { recursive: true, force: true });
      } catch (err) {
        if (!fs.existsSync(absRoot) && fs.existsSync(backupDir)) fs.renameSync(backupDir, absRoot);
        throw err;
      }
    } else {
      fs.mkdirSync(absRoot, { recursive: true });
      assertNoSymlinkChain(absRoot, parentDir);
      for (const item of selected) {
        fs.mkdirSync(path.dirname(item.dest), { recursive: true });
        assertNoSymlinkChain(path.dirname(item.dest), absRoot);
        const stageSrc = path.resolve(stageDir, ...item.rel.split('/'));
        fs.renameSync(stageSrc, item.dest);
      }
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
  } catch (err) {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}
    return { ok: false, error: 'zip_extract_failed', detail: String(err?.message || err) };
  }

  return { ok: true, count: selected.length, files: selected.map((x) => x.rel) };
}

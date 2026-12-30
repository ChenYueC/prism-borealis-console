'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');

const LNK_HEADER_SIZE = 0x4c;
const LNK_MAX_BYTES = 1024 * 1024;
const LNK_CLSID = Buffer.from([
  0x01, 0x14, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00,
  0xc0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x46,
]);

const FLAG_HAS_IDLIST = 0x01;
const FLAG_HAS_LINK_INFO = 0x02;
const FLAG_HAS_NAME = 0x04;
const FLAG_HAS_RELATIVE_PATH = 0x08;
const FLAG_HAS_WORKING_DIR = 0x10;
const FLAG_HAS_ARGUMENTS = 0x20;
const FLAG_HAS_ICON_LOCATION = 0x40;
const FLAG_IS_UNICODE = 0x80;

function readCStr(buf, start, limit) {
  let end = start;
  while (end < limit && buf[end] !== 0) end += 1;
  return buf.subarray(start, end).toString('latin1');
}

function readWStr(buf, start, limit) {
  let end = start;
  while (end + 1 < limit && buf.readUInt16LE(end) !== 0) end += 2;
  return buf.subarray(start, end).toString('utf16le');
}

function encodeStringField(text, isUnicode) {
  const s = String(text || '');
  if (isUnicode) {
    if (s.length > 0xffff) throw new Error('lnk_string_too_long');
    const hdr = Buffer.allocUnsafe(2);
    hdr.writeUInt16LE(s.length, 0);
    return Buffer.concat([hdr, Buffer.from(s, 'utf16le')]);
  }
  const data = Buffer.from(s, 'latin1');
  if (data.length > 0xffff) throw new Error('lnk_string_too_long');
  const hdr = Buffer.allocUnsafe(2);
  hdr.writeUInt16LE(data.length, 0);
  return Buffer.concat([hdr, data]);
}

function readLinkInfoTarget(liBuf) {
  if (!Buffer.isBuffer(liBuf) || liBuf.length < 0x1c) return '';
  const size = liBuf.readUInt32LE(0);
  const hdrSize = liBuf.readUInt32LE(4);
  const flags = liBuf.readUInt32LE(8);
  if (size < 0x1c || hdrSize < 0x1c || size > liBuf.length) return '';
  const hasUni = hdrSize >= 0x24 && liBuf.length >= 0x24;

  let suffix = '';
  if (hasUni) {
    const sUni = liBuf.readUInt32LE(32);
    if (sUni >= hdrSize && sUni < size) suffix = readWStr(liBuf, sUni, size);
  }
  if (!suffix) {
    const sAnsi = liBuf.readUInt32LE(24);
    if (sAnsi >= hdrSize && sAnsi < size) suffix = readCStr(liBuf, sAnsi, size);
  }
  if (flags & 0x01) {
    let base = '';
    if (hasUni) {
      const bUni = liBuf.readUInt32LE(28);
      if (bUni >= hdrSize && bUni < size) base = readWStr(liBuf, bUni, size);
    }
    if (!base) {
      const bAnsi = liBuf.readUInt32LE(16);
      if (bAnsi >= hdrSize && bAnsi < size) base = readCStr(liBuf, bAnsi, size);
    }
    if (base) return suffix ? `${base.replace(/[\\/]+$/, '')}\\${suffix.replace(/^[\\/]+/, '')}` : base;
  }
  return '';
}

function readEnvBlockTarget(extraBuf) {
  let off = 0;
  while (off + 4 <= extraBuf.length) {
    const size = extraBuf.readUInt32LE(off);
    if (size < 4 || off + size > extraBuf.length) break;
    if (size >= 0x0314 && extraBuf.readUInt32LE(off + 4) === 0xa0000001) {
      const uni = readWStr(extraBuf, off + 268, off + 268 + 520);
      if (uni) return uni;
      const ansi = readCStr(extraBuf, off + 8, off + 8 + 260);
      if (ansi) return ansi;
    }
    off += size;
  }
  return '';
}

function parseLnkBuffer(buf, lnkPath = '') {
  if (!Buffer.isBuffer(buf) || buf.length < LNK_HEADER_SIZE) {
    throw new Error('invalid_lnk_header');
  }
  if (buf.readUInt32LE(0) !== LNK_HEADER_SIZE) {
    throw new Error('invalid_lnk_header_size');
  }
  if (!buf.subarray(4, 20).equals(LNK_CLSID)) {
    throw new Error('invalid_lnk_clsid');
  }
  const flags = buf.readUInt32LE(20);
  const isUnicode = Boolean(flags & FLAG_IS_UNICODE);
  let off = LNK_HEADER_SIZE;

  if (flags & FLAG_HAS_IDLIST) {
    if (off + 2 > buf.length) throw new Error('truncated_idlist');
    const idSize = buf.readUInt16LE(off);
    off += 2 + idSize;
    if (off > buf.length) throw new Error('truncated_idlist');
  }

  let linkInfoBuf = null;
  if (flags & FLAG_HAS_LINK_INFO) {
    if (off + 4 > buf.length) throw new Error('truncated_linkinfo');
    const liSize = buf.readUInt32LE(off);
    if (liSize < 0x1c || off + liSize > buf.length) throw new Error('invalid_linkinfo');
    linkInfoBuf = buf.subarray(off, off + liSize);
    off += liSize;
  }

  const stringDataStart = off;
  const specs = [
    [FLAG_HAS_NAME, 'name'],
    [FLAG_HAS_RELATIVE_PATH, 'relativePath'],
    [FLAG_HAS_WORKING_DIR, 'workingDir'],
    [FLAG_HAS_ARGUMENTS, 'arguments'],
    [FLAG_HAS_ICON_LOCATION, 'iconLocation'],
  ];
  const strings = {};
  let argsStart = off;
  let argsEnd = off;

  for (const [bit, key] of specs) {
    if (key === 'arguments' && !(flags & bit)) {
      argsStart = off;
      argsEnd = off;
    }
    if (!(flags & bit)) continue;
    if (off + 2 > buf.length) throw new Error(`truncated_string_len_${key}`);
    const count = buf.readUInt16LE(off);
    const bytes = isUnicode ? count * 2 : count;
    if (off + 2 + bytes > buf.length) throw new Error(`truncated_string_${key}`);
    const start = off;
    strings[key] = buf.subarray(off + 2, off + 2 + bytes).toString(isUnicode ? 'utf16le' : 'latin1');
    off += 2 + bytes;
    if (key === 'arguments') {
      argsStart = start;
      argsEnd = off;
    }
  }

  const extraBuf = buf.subarray(off);
  let targetPath = linkInfoBuf ? readLinkInfoTarget(linkInfoBuf) : '';
  if (!targetPath) targetPath = readEnvBlockTarget(extraBuf);
  if (!targetPath && strings.relativePath) {
    targetPath = lnkPath ? path.win32.resolve(path.win32.dirname(lnkPath), strings.relativePath) : strings.relativePath;
  }

  return {
    flags,
    isUnicode,
    targetPath: String(targetPath || ''),
    arguments: String(strings.arguments || ''),
    strings,
    offsets: { stringDataStart, argsStart, argsEnd, extraDataStart: off },
  };
}

function updateLnkArguments(buf, nextArgs) {
  const parsed = parseLnkBuffer(buf);
  const str = String(nextArgs || '');
  const want = str.length > 0;
  const needUnicode = !parsed.isUnicode && want && /[^\x00-\x7f]/.test(str);

  if (!needUnicode) {
    const nextFlags = want
      ? (parsed.flags | FLAG_HAS_ARGUMENTS) >>> 0
      : (parsed.flags & ~FLAG_HAS_ARGUMENTS) >>> 0;
    const prefix = Buffer.from(buf.subarray(0, parsed.offsets.argsStart));
    prefix.writeUInt32LE(nextFlags, 20);
    const argChunk = want ? encodeStringField(str, parsed.isUnicode) : Buffer.alloc(0);
    return Buffer.concat([prefix, argChunk, buf.subarray(parsed.offsets.argsEnd)]);
  }

  const nextFlags = (parsed.flags | FLAG_IS_UNICODE | FLAG_HAS_ARGUMENTS) >>> 0;
  const head = Buffer.from(buf.subarray(0, parsed.offsets.stringDataStart));
  head.writeUInt32LE(nextFlags, 20);
  const parts = [head];
  if (parsed.flags & FLAG_HAS_NAME) parts.push(encodeStringField(parsed.strings.name, true));
  if (parsed.flags & FLAG_HAS_RELATIVE_PATH) parts.push(encodeStringField(parsed.strings.relativePath, true));
  if (parsed.flags & FLAG_HAS_WORKING_DIR) parts.push(encodeStringField(parsed.strings.workingDir, true));
  parts.push(encodeStringField(str, true));
  if (parsed.flags & FLAG_HAS_ICON_LOCATION) parts.push(encodeStringField(parsed.strings.iconLocation, true));
  parts.push(buf.subarray(parsed.offsets.extraDataStart));
  return Buffer.concat(parts);
}

function readSafeLnk(lnkPath) {
  const st = fs.lstatSync(lnkPath);
  if (st.isSymbolicLink() || !st.isFile() || st.nlink > 1) throw new Error('lnk_not_regular_file');
  if (st.size > LNK_MAX_BYTES) throw new Error('lnk_too_large');
  return fs.readFileSync(lnkPath);
}

function writeAtomicLnk(lnkPath, data, original) {
  const dir = path.dirname(lnkPath);
  const tmp = path.join(dir, `.${path.basename(lnkPath)}.tmp-${process.pid}-${Date.now()}`);
  try {
    fs.writeFileSync(tmp, data, { flag: 'wx' });
    if (!readSafeLnk(lnkPath).equals(original)) throw new Error('lnk_changed_during_patch');
    fs.renameSync(tmp, lnkPath);
  } catch (err) {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    throw err;
  }
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasFlag(args, flag) {
  const key = String(flag || '').split('=')[0];
  if (!key) return false;
  const re = new RegExp(`(?:^|\\s)${escapeRegExp(key)}(?:=[^\\s]+)?(?=\\s|$)`, 'i');
  return re.test(String(args || ''));
}

function fingerprint(lnkPath, bytes) {
  return crypto.createHash('sha256').update(path.resolve(lnkPath).toLowerCase()).update('\0').update(bytes).digest('hex');
}

function readShortcutInfo(lnkPath) {
  const buf = readSafeLnk(lnkPath);
  const parsed = parseLnkBuffer(buf, lnkPath);
  return {
    lnkPath,
    fingerprint: fingerprint(lnkPath, buf),
    targetPath: parsed.targetPath,
    arguments: parsed.arguments,
    hasFlag: (flag) => hasFlag(parsed.arguments, flag),
  };
}

function patchShortcutArg(lnkPath, flag) {
  const cleanFlag = String(flag || '').trim();
  if (!cleanFlag) return { ok: false, changed: false, error: 'empty_flag' };
  const buf = readSafeLnk(lnkPath);
  const parsed = parseLnkBuffer(buf, lnkPath);
  if (path.win32.basename(parsed.targetPath).toLowerCase() !== 'antigravity.exe') throw new Error('unexpected_launcher');
  if (hasFlag(parsed.arguments, cleanFlag)) {
    return { ok: true, changed: false, lnkPath, arguments: parsed.arguments };
  }
  const base = parsed.arguments;
  const nextArgs = base ? `${base} ${cleanFlag}` : cleanFlag;
  const nextBuf = updateLnkArguments(buf, nextArgs);
  const verify = parseLnkBuffer(nextBuf, lnkPath);
  if (verify.arguments !== nextArgs) throw new Error('lnk_roundtrip_mismatch');
  writeAtomicLnk(lnkPath, nextBuf, buf);
  return { ok: true, changed: true, lnkPath, arguments: verify.arguments, fingerprint: fingerprint(lnkPath, nextBuf) };
}

function removeShortcutArg(lnkPath, flag, owned) {
  const cleanFlag = String(flag || '').trim();
  if (!cleanFlag) return { ok: false, changed: false, error: 'empty_flag' };
  const buf = readSafeLnk(lnkPath);
  const parsed = parseLnkBuffer(buf, lnkPath);
  if (!owned?.has(fingerprint(lnkPath, buf)) || !hasFlag(parsed.arguments, cleanFlag)) {
    return { ok: true, changed: false, lnkPath, arguments: parsed.arguments };
  }
  if (parsed.arguments !== cleanFlag && !parsed.arguments.endsWith(' ' + cleanFlag)) throw new Error('shortcut_changed');
  const nextArgs = parsed.arguments === cleanFlag ? '' : parsed.arguments.slice(0, -cleanFlag.length - 1);
  const nextBuf = updateLnkArguments(buf, nextArgs);
  const verify = parseLnkBuffer(nextBuf, lnkPath);
  if (verify.arguments !== nextArgs) throw new Error('lnk_roundtrip_mismatch');
  writeAtomicLnk(lnkPath, nextBuf, buf);
  return { ok: true, changed: true, lnkPath, arguments: verify.arguments };
}

function walkLnkDir(rootDir, out, seen, depth = 0, budget = { count: 0 }) {
  if (!rootDir || depth > 3 || budget.count > 1000) return;
  let items;
  try { items = fs.readdirSync(rootDir, { withFileTypes: true }); } catch { return; }
  for (const item of items) {
    if (budget.count++ > 1000) break;
    const fp = path.join(rootDir, item.name);
    if (item.isSymbolicLink()) continue;
    if (item.isDirectory()) {
      walkLnkDir(fp, out, seen, depth + 1, budget);
    } else if (item.isFile() && /\.lnk$/i.test(item.name)) {
      const low = fp.toLowerCase();
      if (seen.has(low)) continue;
      seen.add(low);
      try {
        const info = readShortcutInfo(fp);
        if (path.win32.basename(info.targetPath).toLowerCase() === 'antigravity.exe') {
          out.push(info);
        }
      } catch {}
    }
  }
}

function findAntigravityShortcuts(opts = {}) {
  let dirs;
  if (Array.isArray(opts.searchDirs)) {
    dirs = opts.searchDirs;
  } else {
    const home = opts.homeDir || os.homedir();
    const appData = opts.appData || process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    const progData = opts.programData || process.env.PROGRAMDATA || 'C:\\ProgramData';
    dirs = [
      path.join(home, 'Desktop'),
      path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
      path.join(appData, 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar'),
      path.join(progData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    ];
  }
  const out = [];
  const seen = new Set();
  for (const d of dirs) walkLnkDir(d, out, seen);
  return out;
}

module.exports = {
  parseLnkBuffer,
  updateLnkArguments,
  readShortcutInfo,
  patchShortcutArg,
  removeShortcutArg,
  findAntigravityShortcuts,
};

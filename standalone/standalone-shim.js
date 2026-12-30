(function (root) {
'use strict';
if (!root || !root.document) return;

// 1. Dual-mode safety shield: immediately yield if real Obsidian Prism owns this page.
const isRealPrismActive = () => Boolean(root.__agPrism) && root.__agPrism.__borealisStandalone !== true;
if (isRealPrismActive()) return;

// Tear down any previous standalone shim cleanly on hot reload.
try { root.__agBorealisStandalone?.destroy?.(); } catch {}

const STYLE_ID = 'ag-br-standalone-style';
const CARD_ID = 'ag-br-standalone-update-card';
const POPOVER_ID = 'ag-br-qs-popover';
const OWNED = 'data-ag-prism-theme-pack-owned';
const AT_SA = 'data-ag-br-standalone';
const AT_DOT = 'data-ag-br-update-dot';
const LS_CFG_KEY = 'ag_br_standalone_cfg_v1';
const PRESETS = new Set(['terracotta', 'porcelain', 'lilac_mint', 'deep_night']);
const MOTIONS = new Set(['off', 'subtle', 'standard', 'ultra']);
const ORB_SKINS = new Set(['classic', 'aurora', 'mint_sky', 'amber_gold']);
const ORB_MODES = new Set(['velvet3d', 'static']);
const CLOCK_SHAPES = new Set(['Cookie7Sided', 'Clover4Leaf', 'Square']);
const HOME_CLOCK_MODES = new Set(['digital', 'analog']);
const MASTHEAD_CLOCK_MODES = new Set(['analog', 'stacked']);
const READING_SCALES = new Set([90, 100, 110, 120]);
const LAST_MOTIONS = new Set(['subtle', 'standard', 'ultra']);
const ASSET_TIMEOUT_MS = 10000;

const isFn = (v) => typeof v === 'function';
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const ok = (fn) => { try { return fn(); } catch { return undefined; } };
const de = (doc) => doc?.documentElement || null;
const ga = (el, k) => el?.getAttribute?.(k) ?? null;
const sa = (el, k, v) => ok(() => { if (el && ga(el, k) !== String(v)) el.setAttribute(k, String(v)); });
const ra = (el, k) => ok(() => el?.removeAttribute?.(k));
const qs = (n, s) => ok(() => n?.querySelector?.(s)) || null;
const rm = (n) => ok(() => n?.remove?.());
const app = (p, ...cs) => { for (const c of cs) if (c) p?.appendChild?.(c); return p; };
const mk = (doc, tag, cls, txt, attrs) => {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  if (txt != null) el.textContent = txt;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'id') el.id = v;
      else if (k === 'type') el.type = v;
      else sa(el, k, v);
    }
  }
  return el;
};

// Pure ASCII CSS, 0 :has(), 0 external URLs, 0 universal selectors.
const LT = ':not([data-ag-borealis-polarity="dark"],[data-ag-cs-theme="dark"],[data-ag-cs-theme-override="dark"]):is([data-ag-borealis-polarity="light"],[data-ag-cs-theme="light"],.theme-light)';
const STANDALONE_CSS = [
  'html[data-ag-br-standalone="1"]:not(#_):not(#_):not(#_){',
  '.ag-br-home-bar{display:inline-flex!important;width:auto!important;min-width:0!important;justify-content:center!important;padding:0 12px!important;gap:0!important}',
  '.ag-br-home-bar>[data-testid="borealis-home-quotas-btn"],.ag-br-home-bar>[data-testid="borealis-home-overview-btn"],.ag-br-home-bar>.ag-br-ruler-divider:nth-of-type(-n+2){display:none!important}',
  '.ag-br-home-bar>.ag-br-ruler-controls{justify-self:center!important;padding:0 2px!important}',
  '#ag-br-qs-popover{',
  '#ag-br-standalone-update-card{margin-top:2px;padding:10px 11px;border-radius:14px;background:var(--q4);color:var(--q6);display:flex;flex-direction:column;gap:8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);font-family:inherit}',
  '.ag-br-sa-hd,.ag-br-sa-ft{display:flex;align-items:center;justify-content:space-between;gap:8px}',
  '.ag-br-sa-ft{min-height:24px}',
  '.ag-br-sa-id{display:inline-flex;align-items:center;gap:6px;min-width:0}',
  '.ag-br-sa-ttl{font-size:11.5px;font-weight:600;line-height:1.35;color:var(--q6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.ag-br-sa-ver{flex:none;padding:2px 6px;border-radius:99px;background:var(--q0);color:var(--q7);font-size:10px;font-weight:560;line-height:1.25;font-variant-numeric:tabular-nums}',
  '.ag-br-sa-sw{appearance:none;border:0;outline:0;padding:0;background:transparent;display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--q7);font:500 10.5px/1.2 inherit;flex:none}',
  '.ag-br-sa-sw:hover{color:var(--q6)}.ag-br-sa-sw:focus-visible{outline:1.5px solid var(--q6);outline-offset:2px;border-radius:99px}',
  '.ag-br-sa-trk{position:relative;width:28px;height:16px;border-radius:99px;background:var(--q5);transition:background .18s ease;display:inline-block;flex:none}',
  '.ag-br-sa-knb{position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:99px;background:var(--q7);transition:transform .24s var(--sp,cubic-bezier(.22,1,.36,1)),background .18s ease}',
  '.ag-br-sa-sw[aria-checked="true"] .ag-br-sa-trk{background:var(--qs-on)}',
  '.ag-br-sa-sw[aria-checked="true"] .ag-br-sa-knb{transform:translate3d(12px,0,0);background:var(--qs-oi)}',
  '.ag-br-sa-st{flex:1 1 auto;min-width:0;font-size:10.5px;line-height:1.35;color:var(--q7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.ag-br-sa-st[data-tone="warn"]{color:#e6915c}.ag-br-sa-st[data-tone="ready"]{color:var(--q6);font-weight:540}',
  '.ag-br-sa-btn{appearance:none;border:0;outline:0;flex:none;height:24px;padding:0 10px;border-radius:99px;background:var(--q0);color:var(--q6);font:560 10.5px/1 inherit;cursor:pointer;transition:background .16s ease,color .16s ease,transform .14s ease,opacity .16s ease}',
  '.ag-br-sa-btn:hover:not(:disabled){background:var(--q5)}.ag-br-sa-btn:active:not(:disabled){transform:scale(.95)}.ag-br-sa-btn:disabled{opacity:.55;cursor:default}.ag-br-sa-btn:focus-visible{outline:1.5px solid var(--q6);outline-offset:1px}',
  '.ag-br-sa-btn[data-accent="1"]{background:#d97b4c;color:#14100d;font-weight:620}.ag-br-sa-btn[data-accent="1"]:hover:not(:disabled){background:#e58b5c}',
  '}}',
  `html[data-ag-br-standalone="1"]${LT}:not(#_):not(#_):not(#_) #ag-br-qs-popover{`,
  '#ag-br-standalone-update-card{box-shadow:inset 0 0 0 1px rgba(31,30,28,.07)}',
  '.ag-br-sa-st[data-tone="warn"]{color:#b85a26}',
  '.ag-br-sa-btn[data-accent="1"]{background:#c25e28;color:#fff}.ag-br-sa-btn[data-accent="1"]:hover:not(:disabled){background:#ad5221}',
  '}',
  'html[data-ag-br-standalone="1"][data-ag-br-update-dot="1"]:not(#_):not(#_):not(#_){',
  '[data-testid="settings-button"],[data-testid="open-settings-button"]{position:relative}',
  '[data-testid="settings-button"]::after,[data-testid="open-settings-button"]::after{content:"";position:absolute;top:5px;right:5px;width:5px;height:5px;border-radius:99px;background:#e6915c;box-shadow:0 0 0 1.5px rgba(20,22,28,.82),0 0 6px rgba(230,145,92,.45);pointer-events:none;z-index:3}',
  '}',
  `html[data-ag-br-standalone="1"][data-ag-br-update-dot="1"]${LT}:not(#_):not(#_):not(#_){`,
  '[data-testid="settings-button"]::after,[data-testid="open-settings-button"]::after{background:#c25e28;box-shadow:0 0 0 1.5px rgba(248,245,240,.92),0 0 5px rgba(194,94,40,.34)}',
  '}',
].join('');

function normPreset(v, fb = 'terracotta') {
  const s = String(v || '').trim().toLowerCase();
  return PRESETS.has(s) ? s : fb;
}
function normPolarity(v, fb = 'dark') {
  const s = String(v || '').trim().toLowerCase();
  return s === 'light' || s === 'dark' ? s : fb;
}
function normMotion(v, fb = 'standard') {
  const s = String(v || '').trim().toLowerCase();
  if (s === 'full') return 'ultra';
  if (s === 'reduced') return 'subtle';
  return MOTIONS.has(s) ? s : fb;
}
const PERFS = new Set(['quality', 'balanced', 'performance', 'eco']);
const FPS_SET = new Set(['60', '120', '180', 'native']);
function normPerf(v, fb = 'quality') {
  const s = String(v || '').trim().toLowerCase();
  return PERFS.has(s) ? s : fb;
}
function normFps(v, fb = '60') {
  const s = String(v ?? '').trim().toLowerCase();
  return FPS_SET.has(s) ? s : fb;
}
function normBattery(v, fb = 'off') {
  if (v === true || v === 1) return 'on';
  if (v === false || v === 0) return 'off';
  const s = String(v || '').trim().toLowerCase();
  if (s === 'on' || s === 'true' || s === '1') return 'on';
  if (s === 'off' || s === 'false' || s === '0') return 'off';
  return fb;
}
function sanitizeBorealisPrefs(raw) {
  const out = {};
  if (!isObj(raw)) return out;
  if (typeof raw.orbSkin === 'string' && ORB_SKINS.has(raw.orbSkin.trim())) out.orbSkin = raw.orbSkin.trim();
  if (Object.hasOwn(raw, 'orbMode') && typeof raw.orbMode === 'string') {
    const m = raw.orbMode.trim();
    if (m === 'liquid2d') out.orbMode = 'static';
    else if (ORB_MODES.has(m)) out.orbMode = m;
  }
  if (typeof raw.homeClockShape === 'string' && CLOCK_SHAPES.has(raw.homeClockShape.trim())) out.homeClockShape = raw.homeClockShape.trim();
  if (typeof raw.homeClockMode === 'string' && HOME_CLOCK_MODES.has(raw.homeClockMode.trim())) out.homeClockMode = raw.homeClockMode.trim();
  if (typeof raw.mastheadClockMode === 'string' && MASTHEAD_CLOCK_MODES.has(raw.mastheadClockMode.trim())) out.mastheadClockMode = raw.mastheadClockMode.trim();
  if (raw.readingScale !== null && raw.readingScale !== undefined && raw.readingScale !== '' && typeof raw.readingScale !== 'boolean') {
    const sc = Number(raw.readingScale);
    if (READING_SCALES.has(sc)) out.readingScale = sc;
  }
  if (typeof raw.soundEnabled === 'boolean') out.soundEnabled = raw.soundEnabled;
  if (typeof raw.lastMotion === 'string') {
    const lm = normMotion(raw.lastMotion, '');
    if (LAST_MOTIONS.has(lm)) out.lastMotion = lm;
  }
  return out;
}
function isZhLang(doc) {
  const h = de(doc);
  const raw = String(ga(h, 'data-ag-cs-lang') || h?.lang || root.navigator?.language || '').toLowerCase();
  if (raw) return raw.startsWith('zh');
  return /[\u4e00-\u9fff]/.test(String(qs(doc, '[data-testid="new-conversation-button"]')?.textContent || ''));
}
function fmtVer(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  return s.startsWith('v') || s.startsWith('V') ? `v${s.slice(1)}` : `v${s}`;
}
function humanizeError(raw, zh) {
  const s = String(raw || '').toLowerCase();
  if (!s) return '';
  if (s.includes('sig') || s.includes('verify') || s.includes('sha') || s.includes('integrity')) {
    return zh ? '校验未通过，已自动放弃' : 'Signature check failed';
  }
  if (s.includes('timeout') || s.includes('network') || s.includes('fetch') || s.includes('enotfound') || s.includes('offline')) {
    return zh ? '网络暂不可用，稍后重试' : 'Network unavailable, try later';
  }
  if (s.includes('rate') || s.includes('403') || s.includes('429')) {
    return zh ? '请求频率受限，稍后重试' : 'Rate limited, try again soon';
  }
  return zh ? '检查未完成，稍后重试' : 'Check paused, try again';
}

const initRaw = isObj(root.__agBrStandaloneInit) ? root.__agBrStandaloneInit : {};
const initCfg = isObj(initRaw.config) ? initRaw.config : initRaw;
const initUpd = isObj(initRaw.updateState) ? initRaw.updateState : (isObj(initRaw.updateStatus) ? initRaw.updateStatus : {});

let destroyed = false;
let styleEl = null;
let bodyObs = null;
let popObs = null;
let langObs = null;
let observedPop = null;
let cardRefs = null;
const lsCleanups = [];
const ownedGlobals = [];

const initBorealisPrefs = sanitizeBorealisPrefs(initCfg.themePrefs?.borealis);
let cfgState = {
  borealisHomePreset: normPreset(initCfg.borealisHomePreset, 'terracotta'),
  themeOverride: normPolarity(initCfg.themeOverride, 'dark'),
  motionLevel: normMotion(initCfg.motionLevel, 'standard'),
  performanceMode: normPerf(initCfg.performanceMode, 'quality'),
  targetFps: normFps(initCfg.targetFps, '60'),
  batterySaver: normBattery(initCfg.batterySaver, 'off'),
  sidebarCompact: Boolean(initCfg.sidebarCompact),
  soundEnabled: typeof initCfg.soundEnabled === 'boolean'
    ? initCfg.soundEnabled
    : (typeof initBorealisPrefs.soundEnabled === 'boolean' ? initBorealisPrefs.soundEnabled : true),
  themePrefs: { borealis: initBorealisPrefs },
  autoUpdate: initCfg.autoUpdate !== false,
  language: typeof initCfg.language === 'string' ? initCfg.language.trim() : '',
};

let updateState = {
  currentVersion: String(initUpd.currentVersion || initRaw.version || '').trim(),
  latestVersion: String(initUpd.latestVersion || '').trim(),
  autoUpdate: initUpd.autoUpdate !== undefined ? Boolean(initUpd.autoUpdate) : cfgState.autoUpdate,
  checking: Boolean(initUpd.checking),
  downloading: Boolean(initUpd.downloading),
  applying: Boolean(initUpd.applying),
  updateAvailable: Boolean(initUpd.updateAvailable),
  pendingApply: Boolean(initUpd.pendingApply),
  lastCheckedAt: Number(initUpd.lastCheckedAt) || 0,
  lastError: String(initUpd.lastError || ''),
  mode: String(initUpd.mode || 'alone'),
};

function sendAction(payload) {
  if (destroyed || !isObj(payload) || !isFn(root.__agBrStandaloneAction)) return false;
  try { root.__agBrStandaloneAction(JSON.stringify(payload)); return true; } catch { return false; }
}

// 3a. Thin Asset Bridge over CDP binding (__agPrismThemeAssetCall / __agPrismThemeAssetResolve)
function createAssetBridge() {
  const pending = new Map();
  const inFlight = new Map();
  const objectUrls = new Map();
  let nextReqId = 0;
  let epoch = 0;
  let bridgeDead = false;

  function validRelPath(raw) {
    if (typeof raw !== 'string' || !raw || raw.length > 240 || /[\0-\x1f\x7f\\:]/.test(raw)) return '';
    const trimmed = raw.replace(/^\/+/, '');
    const parts = trimmed.split('/');
    if (!parts.length || parts.some((p) => !p || p === '.' || p === '..')) return '';
    if (!/\.(?:webp|png|woff2|glsl)$/i.test(trimmed)) return '';
    if (trimmed.startsWith('assets/') || trimmed.startsWith('covers/')) return trimmed;
    return `assets/${trimmed}`;
  }

  function decodeBase64ToBytes(b64) {
    const bin = typeof root.atob === 'function' ? root.atob(b64) : '';
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }

  function decodeBase64ToBlob(b64, mime) {
    const mt = mime || 'application/octet-stream';
    const BlobCtor = root.Blob || globalThis.Blob;
    if (isFn(root.fetch)) {
      return root.fetch(`data:${mt};base64,${b64}`)
        .then((r) => { if (!r.ok) throw 0; return r.blob(); })
        .catch(() => new BlobCtor([decodeBase64ToBytes(b64)], { type: mt }));
    }
    return Promise.resolve(new BlobCtor([decodeBase64ToBytes(b64)], { type: mt }));
  }

  function mimeFromPath(relPath) {
    const lo = String(relPath || '').toLowerCase();
    if (lo.endsWith('.webp')) return 'image/webp';
    if (lo.endsWith('.png')) return 'image/png';
    if (lo.endsWith('.woff2')) return 'font/woff2';
    if (lo.endsWith('.glsl')) return 'text/plain; charset=utf-8';
    return 'application/octet-stream';
  }

  // Accepts both (reqId, err, data) from asset-rpc.mjs and legacy (reqId, { ok, base64, mime, mimeType })
  function resolveAsset(reqId, arg2, arg3) {
    const waiter = pending.get(reqId);
    if (!waiter) return;
    pending.delete(reqId);
    let errMsg = '';
    let base64 = '';
    let bytes = null;
    let mimeType = waiter.mimeType;
    const readData = (d) => {
      if (typeof d === 'string') { base64 = d; return; }
      if (!isObj(d)) { errMsg = 'theme_asset_empty'; return; }
      if (d.ok === false) errMsg = String(d.error || 'theme_asset_failed');
      if (typeof d.base64 === 'string') base64 = d.base64;
      else if (typeof d.data === 'string') base64 = d.data;
      else if (d.bytes instanceof Uint8Array || d.bytes instanceof ArrayBuffer) bytes = d.bytes;
      const mt = d.mimeType || d.mime;
      if (typeof mt === 'string' && mt) mimeType = mt;
    };

    if (arguments.length >= 3 || arg2 == null || typeof arg2 === 'string' || arg2 instanceof Error) {
      if (arg2) errMsg = typeof arg2 === 'string' ? arg2 : String(arg2.message || 'theme_asset_failed');
      else readData(arg3);
    } else if (isObj(arg2)) {
      if (arg2.ok !== true) errMsg = String(arg2.error || 'theme_asset_failed');
      else readData(arg2);
    } else {
      errMsg = 'theme_asset_invalid';
    }

    if (errMsg) { waiter.reject(new Error(errMsg)); return; }
    try {
      if (base64) {
        decodeBase64ToBlob(base64, mimeType).then(waiter.resolve, () => waiter.reject(new Error('theme_asset_decode_failed')));
        return;
      }
      const payloadBytes = bytes instanceof Uint8Array ? bytes : (bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : null);
      if (!payloadBytes) throw new Error('theme_asset_payload_invalid');
      const BlobCtor = root.Blob || globalThis.Blob;
      waiter.resolve(new BlobCtor([payloadBytes], { type: mimeType || 'application/octet-stream' }));
    } catch {
      waiter.reject(new Error('theme_asset_decode_failed'));
    }
  }

  function requestAsset(themeId, relPath) {
    if (!isFn(root.__agPrismThemeAssetCall)) {
      return Promise.reject(new Error('theme_asset_binding_unavailable'));
    }
    const reqId = ++nextReqId;
    const assetPath = relPath.replace(/^assets\//, '');
    return new Promise((resolve, reject) => {
      const timer = isFn(root.setTimeout)
        ? root.setTimeout(() => { pending.delete(reqId); reject(new Error('theme_asset_timeout')); }, ASSET_TIMEOUT_MS)
        : 0;
      pending.set(reqId, {
        mimeType: mimeFromPath(relPath),
        resolve(val) { if (timer) ok(() => root.clearTimeout?.(timer)); resolve(val); },
        reject(err) { if (timer) ok(() => root.clearTimeout?.(timer)); reject(err); },
      });
      try {
        root.__agPrismThemeAssetCall(JSON.stringify({ reqId, themeId, relPath, assetPath }));
      } catch (err) {
        pending.delete(reqId);
        if (timer) ok(() => root.clearTimeout?.(timer));
        reject(err);
      }
    });
  }

  function loadAssetObjectUrl(rawPath, themeId = 'borealis') {
    const relPath = validRelPath(rawPath);
    if (bridgeDead || destroyed || !relPath || themeId !== 'borealis') {
      return Promise.reject(new Error('invalid_theme_asset'));
    }
    const key = `${themeId}:${relPath}`;
    if (objectUrls.has(key)) return Promise.resolve(objectUrls.get(key));
    if (inFlight.has(key)) return inFlight.get(key);
    const reqEpoch = epoch;
    const UrlApi = root.URL || globalThis.URL;
    const job = requestAsset(themeId, relPath).then((blob) => {
      if (bridgeDead || destroyed || reqEpoch !== epoch) throw new Error('theme_asset_cancelled');
      if (objectUrls.has(key)) return objectUrls.get(key);
      const url = UrlApi.createObjectURL(blob);
      if (bridgeDead || destroyed || reqEpoch !== epoch) {
        ok(() => UrlApi.revokeObjectURL(url));
        throw new Error('theme_asset_cancelled');
      }
      objectUrls.set(key, url);
      return url;
    }).finally(() => {
      if (inFlight.get(key) === job) inFlight.delete(key);
    });
    inFlight.set(key, job);
    return job;
  }

  function revokeAll() {
    epoch += 1;
    inFlight.clear();
    const UrlApi = root.URL || globalThis.URL;
    const urls = Array.from(objectUrls.values());
    objectUrls.clear();
    const waiters = Array.from(pending.values());
    pending.clear();
    for (const u of urls) ok(() => UrlApi?.revokeObjectURL?.(u));
    for (const w of waiters) ok(() => w.reject(new Error('theme_asset_cancelled')));
  }

  function getStats() {
    return { cached: objectUrls.size, pending: pending.size, inFlight: inFlight.size, destroyed: bridgeDead };
  }

  function destroy() {
    if (bridgeDead) return;
    bridgeDead = true;
    revokeAll();
  }

  return { loadAssetObjectUrl, revokeAll, getStats, destroy, resolveAsset };
}

const assetBridge = createAssetBridge();
if (!root.__agPrismBorealisAssetBridge) {
  root.__agPrismBorealisAssetBridge = {
    loadAssetObjectUrl: assetBridge.loadAssetObjectUrl,
    revokeAll: assetBridge.revokeAll,
    getStats: assetBridge.getStats,
    destroy: assetBridge.destroy,
  };
  ownedGlobals.push(['__agPrismBorealisAssetBridge', root.__agPrismBorealisAssetBridge]);
}
if (!root.__agPrismThemeAssetResolve) {
  root.__agPrismThemeAssetResolve = assetBridge.resolveAsset;
  ownedGlobals.push(['__agPrismThemeAssetResolve', root.__agPrismThemeAssetResolve]);
}

// 3b. LocalStorage fallback for __agPrismSetting when CDP binding is absent (tests/offline)
function saveLocalFallback() {
  const {
    borealisHomePreset, themeOverride, motionLevel, performanceMode, targetFps, batterySaver,
    sidebarCompact, soundEnabled, themePrefs, autoUpdate,
  } = cfgState;
  const safe = {
    borealisHomePreset, themeOverride, motionLevel, performanceMode, targetFps, batterySaver,
    sidebarCompact, soundEnabled, themePrefs: { borealis: sanitizeBorealisPrefs(themePrefs?.borealis) }, autoUpdate,
  };
  ok(() => root.localStorage?.setItem?.(LS_CFG_KEY, JSON.stringify(safe)));
}
if (!isFn(root.__agPrismSetting)) {
  const fallbackSetting = (raw) => {
    const msg = typeof raw === 'string' ? ok(() => JSON.parse(raw)) : raw;
    if (!isObj(msg)) return;
    const entries = msg.action === 'patch-batch' && isObj(msg.entries) ? msg.entries : msg;
    applyConfigState(entries, false);
    saveLocalFallback();
  };
  root.__agPrismSetting = fallbackSetting;
  ownedGlobals.push(['__agPrismSetting', fallbackSetting]);
}

// 3c. __agPrismToggleTheme preserving 360ms circular View Transition reveal & daemon sync
function applyPolarityDom(doc, pol) {
  const h = de(doc);
  if (!h) return;
  sa(h, 'data-ag-borealis-polarity', pol);
  sa(h, 'data-ag-cs-theme', pol);
  sa(h, 'data-ag-cs-theme-override', pol);
}

function toggleTheme(nextPol, x, y) {
  if (destroyed) return;
  const doc = root.document;
  const cur = ga(de(doc), 'data-ag-borealis-polarity') || cfgState.themeOverride || 'dark';
  const pol = nextPol === 'light' || nextPol === 'dark' ? nextPol : (cur === 'dark' ? 'light' : 'dark');
  const commit = () => {
    cfgState.themeOverride = pol;
    applyPolarityDom(doc, pol);
    sendAction({ action: 'toggle-theme', polarity: pol, themeOverride: pol });
    if (isFn(root.CustomEvent)) {
      const ev = new root.CustomEvent('ag-prism-theme-switch', {
        detail: { theme: pol, resolvedTheme: pol, source: 'borealis-standalone', x, y },
      });
      ok(() => root.dispatchEvent?.(ev));
      ok(() => doc?.dispatchEvent?.(ev));
    }
  };
  const anchor = Number.isFinite(x) && Number.isFinite(y)
    ? { x, y }
    : { x: Math.round((Number(root.innerWidth) || 1280) * 0.5), y: Math.round((Number(root.innerHeight) || 800) * 0.5) };
  if (isFn(root.__agBrAnchorReveal)) ok(() => root.__agBrAnchorReveal(anchor, commit));
  else commit();
}

if (!isFn(root.__agPrismToggleTheme)) {
  root.__agPrismToggleTheme = toggleTheme;
  ownedGlobals.push(['__agPrismToggleTheme', toggleTheme]);
}

// 2. Standalone stylesheet & root data-attributes
function ensureStandaloneStyle(doc) {
  if (destroyed || !doc) return;
  if (!styleEl || styleEl.isConnected === false) {
    styleEl = doc.getElementById?.(STYLE_ID) || mk(doc, 'style', '', null, { id: STYLE_ID, [OWNED]: '1' });
    if (styleEl.textContent !== STANDALONE_CSS) styleEl.textContent = STANDALONE_CSS;
    if (styleEl.isConnected === false || !styleEl.parentNode) app(doc.head || de(doc), styleEl);
  }
}

function syncUpdateDotAttr(doc) {
  const h = de(doc);
  if (!h) return;
  if (updateState.updateAvailable || updateState.pendingApply) sa(h, AT_DOT, '1');
  else ra(h, AT_DOT);
}

function applyConfigState(next, notifyClient) {
  const doc = root.document;
  const h = de(doc);
  if (!h || destroyed) return;
  const src = isObj(next) ? next : {};
  if (src.borealisHomePreset !== undefined) cfgState.borealisHomePreset = normPreset(src.borealisHomePreset, cfgState.borealisHomePreset);
  if (src.themeOverride !== undefined) cfgState.themeOverride = normPolarity(src.themeOverride, cfgState.themeOverride);
  if (src.motionLevel !== undefined) cfgState.motionLevel = normMotion(src.motionLevel, cfgState.motionLevel);
  if (src.performanceMode !== undefined) cfgState.performanceMode = normPerf(src.performanceMode, cfgState.performanceMode);
  if (src.targetFps !== undefined) cfgState.targetFps = normFps(src.targetFps, cfgState.targetFps);
  if (src.batterySaver !== undefined) cfgState.batterySaver = normBattery(src.batterySaver, cfgState.batterySaver);
  if (src.sidebarCompact !== undefined) cfgState.sidebarCompact = Boolean(src.sidebarCompact);
  const patchBp = isObj(src.themePrefs?.borealis) ? sanitizeBorealisPrefs(src.themePrefs.borealis) : null;
  if (patchBp && Object.keys(patchBp).length) {
    cfgState.themePrefs = { borealis: { ...(cfgState.themePrefs?.borealis || {}), ...patchBp } };
    if (src.soundEnabled === undefined && typeof patchBp.soundEnabled === 'boolean') {
      cfgState.soundEnabled = patchBp.soundEnabled;
    }
  }
  if (src.soundEnabled !== undefined) {
    cfgState.soundEnabled = src.soundEnabled !== false;
    cfgState.themePrefs = {
      borealis: { ...(cfgState.themePrefs?.borealis || {}), soundEnabled: cfgState.soundEnabled },
    };
  }
  if (src.autoUpdate !== undefined) {
    cfgState.autoUpdate = src.autoUpdate !== false;
    updateState.autoUpdate = cfgState.autoUpdate;
  }
  if (typeof src.language === 'string') cfgState.language = src.language.trim();

  sa(h, AT_SA, '1');
  sa(h, 'data-ag-borealis-preset', cfgState.borealisHomePreset);
  sa(h, 'data-ag-borealis-motion', cfgState.motionLevel);
  sa(h, 'data-ag-cs-motion', cfgState.motionLevel);
  sa(h, 'data-ag-cs-perf-mode', cfgState.performanceMode);
  sa(h, 'data-ag-br-fps', cfgState.targetFps);
  sa(h, 'data-ag-br-battery', cfgState.batterySaver);
  sa(h, 'data-ag-cs-sidebar-compact', cfgState.sidebarCompact ? 'on' : 'off');
  sa(h, 'data-ag-br-audio', cfgState.soundEnabled ? 'on' : 'off');
  if (cfgState.themePrefs?.borealis?.orbMode) sa(h, 'data-ag-borealis-orb-mode', cfgState.themePrefs.borealis.orbMode);
  applyPolarityDom(doc, cfgState.themeOverride);
  if (cfgState.language) sa(h, 'data-ag-cs-lang', cfgState.language);
  else if (!ga(h, 'data-ag-cs-lang') && h.lang) sa(h, 'data-ag-cs-lang', h.lang);
  syncUpdateDotAttr(doc);
  renderUpdateCard();

  if (notifyClient && isFn(root.__agPrismBorealis?.syncConfig)) {
    ok(() => root.__agPrismBorealis.syncConfig({
      borealisHomePreset: cfgState.borealisHomePreset,
      themeOverride: cfgState.themeOverride,
      motionLevel: cfgState.motionLevel,
      sidebarCompact: cfgState.sidebarCompact,
      soundEnabled: cfgState.soundEnabled,
      themePrefs: { borealis: { ...(cfgState.themePrefs?.borealis || {}) } },
      language: cfgState.language || undefined,
    }));
  }
}

// 4. QuickSettings native-matched Standalone Status & Auto-Update Card
function renderUpdateCard() {
  if (!cardRefs || destroyed) return;
  const zh = isZhLang(root.document);
  const tx = (c, e) => (zh ? c : e);
  const st = updateState;
  const ver = fmtVer(st.currentVersion);
  const latest = fmtVer(st.latestVersion);
  const busy = Boolean(st.checking || st.downloading || st.applying);
  const hasNew = Boolean(st.updateAvailable || st.pendingApply);

  cardRefs.titleEl.textContent = tx('Borealis · 独立模式', 'Borealis · Standalone');
  cardRefs.verEl.textContent = ver;
  cardRefs.verEl.hidden = !ver;

  const autoOn = st.autoUpdate !== false;
  cardRefs.swLbl.textContent = tx('自动更新', 'Auto');
  sa(cardRefs.swBtn, 'aria-checked', autoOn ? 'true' : 'false');
  sa(cardRefs.swBtn, 'aria-label', tx('自动更新开关', 'Toggle automatic updates'));

  let statusText = autoOn
    ? tx('已是最新 · 定时检查中', 'Up to date · Auto-checking')
    : tx('已是最新 · 手动检查', 'Up to date · Manual check');
  let tone = 'idle';
  if (st.applying) statusText = tx('正在应用更新…', 'Applying update...');
  else if (st.downloading) statusText = latest ? tx(`正在下载 ${latest}…`, `Downloading ${latest}...`) : tx('正在下载更新…', 'Downloading update...');
  else if (st.checking) statusText = tx('正在检查…', 'Checking...');
  else if (hasNew) { statusText = latest ? tx(`发现新版本 ${latest}`, `Update ready ${latest}`) : tx('发现新版本', 'Update available'); tone = 'ready'; }
  else if (st.lastError) { statusText = humanizeError(st.lastError, zh); tone = 'warn'; }
  cardRefs.statusEl.textContent = statusText;
  sa(cardRefs.statusEl, 'data-tone', tone);

  const btn = cardRefs.actBtn;
  btn.disabled = busy;
  if (st.applying) { btn.textContent = tx('应用中…', 'Applying...'); sa(btn, 'data-accent', '0'); }
  else if (st.downloading) { btn.textContent = tx('下载中…', 'Downloading...'); sa(btn, 'data-accent', '0'); }
  else if (st.checking) { btn.textContent = tx('检查中…', 'Checking...'); sa(btn, 'data-accent', '0'); }
  else if (hasNew) { btn.textContent = tx('立即更新', 'Update now'); sa(btn, 'data-accent', '1'); }
  else { btn.textContent = tx('检查更新', 'Check'); sa(btn, 'data-accent', '0'); }
}

function mountUpdateCard(popEl) {
  if (destroyed || !popEl || popEl.isConnected === false) return;
  const mid = qs(popEl, '.ag-br-qs-sheet-mid');
  if (!mid) return;
  const doc = root.document;
  const existing = qs(mid, `#${CARD_ID}`);
  if (existing && cardRefs && cardRefs.root === existing) { renderUpdateCard(); return; }
  if (existing) rm(existing);

  const card = mk(doc, 'div', 'ag-br-sa-card', null, { id: CARD_ID, [OWNED]: '1', 'data-testid': 'borealis-standalone-update-card' });
  const hd = mk(doc, 'div', 'ag-br-sa-hd');
  const idWrap = mk(doc, 'div', 'ag-br-sa-id');
  const titleEl = mk(doc, 'span', 'ag-br-sa-ttl', '');
  const verEl = mk(doc, 'span', 'ag-br-sa-ver', '');
  app(idWrap, titleEl, verEl);

  const swBtn = mk(doc, 'button', 'ag-br-sa-sw', null, {
    type: 'button', role: 'switch', 'aria-checked': 'true', 'data-testid': 'borealis-standalone-auto-update',
  });
  const swLbl = mk(doc, 'span', 'ag-br-sa-sw-l', '');
  const swTrk = mk(doc, 'span', 'ag-br-sa-trk', null, { 'aria-hidden': 'true' });
  app(swTrk, mk(doc, 'span', 'ag-br-sa-knb'));
  app(swBtn, swLbl, swTrk);
  swBtn.addEventListener('click', (ev) => {
    ev.stopPropagation?.();
    ok(() => root.__agBrAudio?.play?.('tap'));
    const nextEnabled = updateState.autoUpdate === false;
    cfgState.autoUpdate = nextEnabled;
    updateState.autoUpdate = nextEnabled;
    renderUpdateCard();
    if (!sendAction({ action: 'set-auto-update', enabled: nextEnabled }) && isFn(root.__agPrismSetting)) {
      ok(() => root.__agPrismSetting(JSON.stringify({ action: 'patch-batch', entries: { autoUpdate: nextEnabled } })));
    }
  });
  app(hd, idWrap, swBtn);

  const ft = mk(doc, 'div', 'ag-br-sa-ft');
  const statusEl = mk(doc, 'span', 'ag-br-sa-st', '', { 'data-tone': 'idle' });
  const actBtn = mk(doc, 'button', 'ag-br-sa-btn', '', {
    type: 'button', 'data-accent': '0', 'data-testid': 'borealis-standalone-update-action',
  });
  actBtn.addEventListener('click', (ev) => {
    ev.stopPropagation?.();
    if (updateState.checking || updateState.downloading || updateState.applying) return;
    ok(() => root.__agBrAudio?.play?.('tap'));
    if (updateState.updateAvailable || updateState.pendingApply) {
      updateState.applying = true;
      updateState.lastError = '';
      renderUpdateCard();
      sendAction({ action: 'apply-update' });
    } else {
      updateState.checking = true;
      updateState.lastError = '';
      renderUpdateCard();
      sendAction({ action: 'check-update' });
    }
  });
  app(ft, statusEl, actBtn);

  app(card, hd, ft);
  app(mid, card);
  cardRefs = { root: card, titleEl, verEl, swBtn, swLbl, statusEl, actBtn };
  renderUpdateCard();
}

function releasePopover() {
  ok(() => popObs?.disconnect?.());
  popObs = null;
  observedPop = null;
  const card = cardRefs?.root;
  cardRefs = null;
  rm(card);
}

function attachPopoverObserver(popEl) {
  if (!popEl || popEl === observedPop) return;
  releasePopover();
  observedPop = popEl;
  mountUpdateCard(popEl);
  if (isFn(root.MutationObserver)) {
    popObs = new root.MutationObserver(() => {
      if (destroyed) return;
      if (popEl !== observedPop) return;
      if (popEl.isConnected === false) return releasePopover();
      if (ga(popEl, 'data-open') === 'true' || !qs(popEl, `#${CARD_ID}`)) mountUpdateCard(popEl);
    });
    ok(() => popObs.observe(popEl, { attributes: true, attributeFilter: ['data-open'] }));
  }
}

function scanPopover(doc) {
  if (destroyed || !doc) return;
  const pop = doc.getElementById?.(POPOVER_ID);
  if (pop) attachPopoverObserver(pop);
}

function setupObservers(doc) {
  if (!doc || !isFn(root.MutationObserver)) return;
  if (doc.body) {
    bodyObs = new root.MutationObserver((muts) => {
      if (destroyed) return;
      if (observedPop?.isConnected === false) releasePopover();
      for (const m of muts) {
        if (!m.addedNodes?.length) continue;
        for (const n of m.addedNodes) {
          if (n && (n.id === POPOVER_ID || qs(n, `#${POPOVER_ID}`))) { scanPopover(doc); return; }
        }
      }
    });
    ok(() => bodyObs.observe(doc.body, { childList: true }));
  }
  const h = de(doc);
  if (h) {
    langObs = new root.MutationObserver(() => { if (!destroyed && cardRefs) renderUpdateCard(); });
    ok(() => langObs.observe(h, { attributes: true, attributeFilter: ['lang', 'data-ag-cs-lang'] }));
  }
}

function addListener(target, ev, fn, opt) {
  if (!isFn(target?.addEventListener)) return;
  target.addEventListener(ev, fn, opt);
  lsCleanups.push(() => ok(() => target.removeEventListener(ev, fn, opt)));
}

// 5. Full-lifecycle handle: window.__agBorealisStandalone
function syncConfig(nextCfg) {
  if (destroyed) return getState();
  applyConfigState(nextCfg, false);
  return getState();
}

function syncUpdateState(nextSt) {
  if (destroyed || !isObj(nextSt)) return getState();
  for (const k of ['currentVersion', 'latestVersion', 'lastError', 'mode']) {
    if (nextSt[k] !== undefined) updateState[k] = String(nextSt[k] || '').trim();
  }
  for (const k of ['autoUpdate', 'checking', 'downloading', 'applying', 'updateAvailable', 'pendingApply']) {
    if (nextSt[k] !== undefined) updateState[k] = Boolean(nextSt[k]);
  }
  if (nextSt.lastCheckedAt !== undefined) updateState.lastCheckedAt = Number(nextSt.lastCheckedAt) || 0;
  if (nextSt.autoUpdate !== undefined) cfgState.autoUpdate = updateState.autoUpdate;
  syncUpdateDotAttr(root.document);
  renderUpdateCard();
  return getState();
}

function getState() {
  return {
    destroyed,
    version: updateState.currentVersion,
    config: { ...cfgState, themePrefs: { borealis: { ...(cfgState.themePrefs?.borealis || {}) } } },
    updateState: { ...updateState },
    cardMounted: Boolean(cardRefs?.root && cardRefs.root.isConnected !== false),
    assets: assetBridge.getStats(),
  };
}

function destroy() {
  if (destroyed) return;
  destroyed = true;
  ok(() => bodyObs?.disconnect?.()); bodyObs = null;
  releasePopover();
  ok(() => langObs?.disconnect?.()); langObs = null;
  while (lsCleanups.length) ok(lsCleanups.pop());
  assetBridge.destroy();
  const doc = root.document;
  rm(styleEl);
  rm(doc?.getElementById?.(STYLE_ID));
  styleEl = null;
  const h = de(doc);
  ra(h, AT_SA);
  ra(h, AT_DOT);
  for (const [key, ref] of ownedGlobals) {
    if (root[key] === ref) { try { delete root[key]; } catch { root[key] = undefined; } }
  }
  ownedGlobals.length = 0;
  if (root.__agBorealisStandalone === api) {
    try { delete root.__agBorealisStandalone; } catch { root.__agBorealisStandalone = undefined; }
  }
}

const api = {
  get version() { return updateState.currentVersion; },
  syncConfig,
  syncUpdateState,
  getState,
  destroy,
};

const doc = root.document;
ensureStandaloneStyle(doc);
applyConfigState(cfgState, false);
setupObservers(doc);
scanPopover(doc);
addListener(root, 'ag-br:audio-change', (ev) => {
  if (!destroyed && typeof ev?.detail?.enabled === 'boolean') {
    cfgState.soundEnabled = ev.detail.enabled;
    cfgState.themePrefs = {
      borealis: { ...(cfgState.themePrefs?.borealis || {}), soundEnabled: ev.detail.enabled },
    };
  }
});
addListener(root, 'ag-prism-theme-switch', (ev) => {
  if (destroyed) return;
  const np = ev?.detail?.resolvedTheme || ev?.detail?.theme;
  if (np === 'light' || np === 'dark') cfgState.themeOverride = np;
});

root.__agBorealisStandalone = api;
})(typeof window !== 'undefined' ? window : globalThis);

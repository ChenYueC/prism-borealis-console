(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const TWO_PI = Math.PI * 2,
    SQRT3 = Math.sqrt(3),
    FLOW_PERIOD_SEC = 1.8;
  const EXACT_ROLES = new Set(['research', 'browser', 'coder', 'review', 'image', 'self']);
  const ga = (e, k) => e?.getAttribute?.(k);
  const ap = (p, ...cs) => {
    for (let i = 0; i < cs.length; i += 1) if (cs[i]) p.appendChild(cs[i]);
    return p;
  };
  const bz = (c, a, b, e, f, g, h) => c.bezierCurveTo(a, b, e, f, g, h);
  const mkPal = (sky, cobalt, head, rgb, sa, ma, core, dm, da, ba, hh, hd, sage) => Object.freeze({
    sky,
    cobalt,
    head,
    cobaltRgb: rgb,
    cobaltSoft: `rgba(${rgb},${sa})`,
    cobaltSoftA: sa,
    cobaltMuted: `rgba(${rgb},${ma})`,
    cobaltMutedA: ma,
    coreInk: core,
    dormantInk: `rgba(${dm},${da})`,
    standbyBead: `rgba(${dm},${ba})`,
    hexHairline: hh,
    hexDormant: `rgba(${dm},${hd})`,
    sage
  });
  const PALETTE = Object.freeze({
    dark: mkPal('#38BDF8', '#5B9BFF', '#8AB8FF', [91, 155, 255], 0.44, 0.26, '#F2F3F5', '200,204,214', 0.54, 0.34, 'rgba(255,255,255,0.06)', 0.24, '#52C48A'),
    light: mkPal('#0EA5E9', '#2563EB', '#1D4ED8', [37, 99, 235], 0.36, 0.22, '#18191C', '43,46,54', 0.48, 0.28, 'rgba(24,25,28,0.06)', 0.20, '#249A64')
  });
  const mkFlowGrad = (c, x0, y0, x1, y1, pal) => {
    if (typeof c?.createLinearGradient !== 'function') return pal.cobalt;
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, pal.sky || pal.cobalt);
    g.addColorStop(0.55, pal.cobalt);
    g.addColorStop(1, pal.head || pal.cobalt);
    return g;
  };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smoothstep = (e0, e1, x) => {
    if (e1 === e0) return x < e0 ? 0 : 1;
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const cobaltRgba = (p, a) => `rgba(${p.cobaltRgb},${clamp01(a).toFixed(3)})`;
  const computeFlow = (tSec, red) => {
    const s = red ? 0.45 : tSec,
      ph = TWO_PI * s / FLOW_PERIOD_SEC;
    return {
      thetaDeg: 200 * s + 28 * Math.sin(ph),
      breath: 0.5 - 0.5 * Math.cos(ph)
    };
  };
  function resolveSubagentRole(roleOrType, node) {
    const el = node || (roleOrType && typeof roleOrType === 'object' ? roleOrType : null);
    if (el) {
      const cid = ga(el, 'data-cascade-id');
      const rs = cid ? mods.resolveCascadeStatus?.(cid, el.ownerDocument) : null;
      if (rs?.subagentTypeName) return resolveSubagentRole(rs.subagentTypeName);
      const fb = mods.readStepFiber?.(el);
      if (fb) {
        if (/browser|computer/i.test(fb.stepCase) || /browser|computer/i.test(fb.toolName)) return 'browser';
        if (/image/i.test(fb.stepCase) || /image/i.test(fb.toolName)) return 'image';
      }
      const tid = String(ga(el, 'data-testid') || '').toLowerCase();
      if (tid.includes('browser') || tid.includes('computer')) return 'browser';
    }
    const n = String(typeof roleOrType === 'string' ? roleOrType : '').trim().toLowerCase();
    if (EXACT_ROLES.has(n)) return n;
    if (/browser|computer|playwright|chrome|cdp|dom|web|\u6d4f\u89c8|\u7f51\u9875|\u622a\u56fe/.test(n)) return 'browser';
    if (/image|imagen|art|visual|render|\u89c6\u89c9|\u751f\u56fe|\u753b|\u56fe/.test(n)) return 'image';
    if (/research|scout|explore|search|read|grep|find|investigat|\u8c03\u7814|\u63a2\u7d22|\u4fa6\u5bdf/.test(n)) return 'research';
    if (/coder|code|engineer|build|impl|dev|eng|edit|refactor|write|patch|craft|\u7f16\u7801|\u5f00\u53d1|\u5b9e\u88c5/.test(n)) return 'coder';
    if (/review|judge|qa|audit|verify|check|test|shield|guard|lint|monitor|\u5ba1\u67e5|\u5ba1\u8ba1|\u9a8c\u6536/.test(n)) return 'review';
    return 'self';
  }
  const EXPAND_MORE_RE = /^(?:show\s+\d+\s+more|see\s+all|view\s+all|load\s+more|\+\s*\d+\s+more|\u67e5\u770b\u5168\u90e8|\u5c55\u5f00\u66f4\u591a|\u663e\u793a\u66f4\u591a|\u663e\u793a\u5176\u4f59)/i;
  const NATIVE_SPIN_SEL = '[data-testid="status-loading-spinner"], .animate-spin';
  const BG_TASK_EXCL_SEL = '[data-testid="background-task-row"], [data-testid="running-items-tasks"]';
  const SELF_HIDE_SEL = '[data-ag-br-status-replaced="1"], [data-ag-br-swarm-hidden-native="1"], [data-ag-br-orig-icon-hidden="1"]';
  const SUB_TERM_SEL = '[data-testid="agent-status-done"], [data-testid="agent-status-killed"], [data-testid="agent-status-canceled"]';
  const SUB_TIDS = new Set(['subagent-node', 'subagent-row', 'subagent-call-row', 'subagent-launch-row', 'browser-subagent-row', 'browser-subagent-step', 'computer-subagent-row', 'browser-subagent-outgoing-message-row', 'computer-subagent-outgoing-message-row']);
  const isNativeSpinnerAlive = sp => Boolean(sp && sp.isConnected !== false && !sp.hidden && !sp.closest?.(`[data-ag-prism-theme-pack-owned="1"], ${BG_TASK_EXCL_SEL}`) && (sp.style?.display !== 'none' || sp.matches?.(SELF_HIDE_SEL) || sp.closest?.(SELF_HIDE_SEL)));
  function hasLiveNativeSpinner(node) {
    if (!node) return false;
    if (typeof node.querySelector === 'function') {
      const f = node.querySelector(NATIVE_SPIN_SEL);
      if (!f) return false;
      if (isNativeSpinnerAlive(f)) return true;
    }
    if (typeof node.querySelectorAll !== 'function') return false;
    const list = node.querySelectorAll(NATIVE_SPIN_SEL);
    for (let i = 0; i < list.length; i += 1) if (isNativeSpinnerAlive(list[i])) return true;
    return false;
  }
  const isExpandMoreButton = txt => EXPAND_MORE_RE.test(String(txt || '').replace(/\s+/g, ' ').trim());
  const SKIP_TID = new Set(['worked-for-collapsible', 'thinking-collapsible-trigger', 'step-plan-item', 'subagent-stop', 'subagent-group-collapsible', 'background-task-row', 'running-row', 'running-items-tasks', 'conversation-pill-icon-subagent']);
  function isSubagentLaunchRow(el) {
    if (!el || el.nodeType === 3) return false;
    const tag = String(el.tagName || '').toLowerCase();
    if (tag === 'svg' || tag === 'path' || tag === 'g') return false;
    const tid = String(ga(el, 'data-testid') || '').toLowerCase();
    if (SKIP_TID.has(tid) || tid.startsWith('conversation-pill-icon-') || tid.includes('-icon-') || tid.endsWith('-icon')) return false;
    if (el.closest?.(BG_TASK_EXCL_SEL)) return false;
    if (SUB_TIDS.has(tid)) return true;
    if (el.classList?.contains?.('group/agent-ref')) return true;
    if (ga(el, 'role') === 'button' && el.querySelector?.(SUB_TERM_SEL) && !el.querySelector?.('.group\\/agent-ref')) return true;
    if (ga(el, 'data-ag-sub-running') === '1') return true;
    const cid = ga(el, 'data-cascade-id');
    if (cid && el.closest?.('[data-testid="overview-panel"], [data-testid="subagent-tab-sidebar"]')) {
      const rs = mods.resolveCascadeStatus?.(cid, el.ownerDocument);
      if (rs && !rs.background) return true;
    }
    if (!el.querySelector?.('[data-step-index]') && (ga(el, 'role') === 'button' || el.hasAttribute?.('aria-expanded') || ga(el, 'data-step-index') !== null)) {
      const fb = mods.readStepFiber?.(el);
      if (fb?.isSubagent) return true;
    }
    return false;
  }
  const COORD_FB_RE = /(?:\b(?:coordinator|orchestrator)\b|\u603b\u63a7|\u534f\u8c03\u8005)/;
  const SWARM_WORKER_LBL_RE = /\bswarm\s+worker\s*\(/i;
  function classifyMemberKind(node) {
    const exp = String(ga(node, 'data-member-kind') || '').toLowerCase();
    if (exp === 'coordinator' || exp === 'worker' || exp === 'subagent') return exp;
    const fb = mods.readStepFiber?.(node);
    const cid = ga(node, 'data-cascade-id') || fb?.subagentCascadeId || '';
    const rs = cid ? mods.resolveCascadeStatus?.(cid, node?.ownerDocument) : null;
    const lbl = [ga(node, 'data-swarm-role'), ga(node, 'data-member-name'), ga(node, 'aria-label'), String(node?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80)].filter(Boolean).join(' ');
    if (rs) {
      if (rs.isCoordinator) return 'coordinator';
      if (String(rs.subagentTypeName || '').trim().toLowerCase() === 'worker' || SWARM_WORKER_LBL_RE.test(lbl)) return 'worker';
      return 'subagent';
    }
    if (COORD_FB_RE.test(lbl.toLowerCase())) return 'coordinator';
    if (SWARM_WORKER_LBL_RE.test(lbl)) return 'worker';
    return 'subagent';
  }
  const {
    drawT1Matrix,
    drawSwarmMember,
    drawSubagentGlyph,
    sv,
    createStaticSubagentSvg
  } = root.__agPrismBorealisModules.createSwarmDrawingUnit({
    TWO_PI,
    SQRT3,
    FLOW_PERIOD_SEC,
    ap,
    bz,
    PALETTE,
    mkFlowGrad,
    smoothstep,
    cobaltRgba,
    computeFlow
  });
  const PURE_PETAL_SHAPES = Object.freeze(['Circle', 'Square', 'Clover4Leaf', 'Diamond', 'Cookie6Sided', 'Oval']);
  const ACTION_MORPH_GROUPS = Object.freeze({
    explore: PURE_PETAL_SHAPES,
    edit: Object.freeze(['Square', 'Clover4Leaf', 'Diamond', 'Cookie6Sided', 'Oval', 'Circle']),
    exec: Object.freeze(['Diamond', 'Cookie6Sided', 'Oval', 'Circle', 'Square', 'Clover4Leaf']),
    agent: Object.freeze(['Clover4Leaf', 'Diamond', 'Cookie6Sided', 'Oval', 'Circle', 'Square'])
  });
  const SB_SHAPES_B = Object.freeze(['Pentagon', 'Cookie6Sided', 'Oval', 'Clover4Leaf', 'Pill']);
  const SB_SHAPES_A = Object.freeze(['Clover4Leaf', 'Oval', 'Pentagon', 'Square', 'Cookie6Sided']);
  const SB_SHAPES = SB_SHAPES_A;
  const PETAL_BEAT_MS = 680,
    SB_BEAT_B = 2400,
    SB_BEAT_A = 2000,
    WAVY_ENTER_MS = 460,
    WAVY_FLATTEN_MS = 320,
    WAVY_EXIT_MS = 480;
  const M3E_W = Math.sqrt(200),
    M3E_Z = 0.6,
    M3E_WD = M3E_W * Math.sqrt(1 - M3E_Z * M3E_Z),
    M3E_ZR = M3E_Z / Math.sqrt(1 - M3E_Z * M3E_Z);
  const m3eRaw = t => 1 - Math.exp(-M3E_Z * M3E_W * t) * (Math.cos(M3E_WD * t) + M3E_ZR * Math.sin(M3E_WD * t));
  const M3E_T = PETAL_BEAT_MS / 1000,
    M3E_END = m3eRaw(M3E_T);
  function m3eSpring(tSec) {
    const t = Number(tSec) || 0;
    if (t <= 0) return 0;
    if (t >= M3E_T) return 1;
    return m3eRaw(t) / M3E_END;
  }
  const FALLBACK_MORPH_D = 'M8 2.2A5.8 5.8 0 1 1 7.99 2.2Z';
  const FALLBACK_CLOVER4_24 = 'M12,4.28C14.45,2.4 17.52,2.6 19.46,4.54C21.4,6.48 21.6,9.55 19.72,12C21.6,14.45 21.4,17.52 19.46,19.46C17.52,21.4 14.45,21.6 12,19.72C9.55,21.6 6.48,21.4 4.54,19.46C2.6,17.52 2.4,14.45 4.28,12C2.4,9.55 2.6,6.48 4.54,4.54C6.48,2.6 9.55,2.4 12,4.28Z';
  const FALLBACK_HALO_64 = 'M32,11.4C38.5,6.4 46.7,6.9 51.9,12.1C57.1,17.3 57.6,25.5 52.6,32C57.6,38.5 57.1,46.7 51.9,51.9C46.7,57.1 38.5,57.6 32,52.6C25.5,57.6 17.3,57.1 12.1,51.9C6.9,46.7 6.4,38.5 11.4,32C6.4,25.5 6.9,17.3 12.1,12.1C17.3,6.9 25.5,6.4 32,11.4Z';
  const RM_LIVE_RE = /^(?:full|standard|ultra)$/;
  function sampleGroupFrame(group, elapsedMs, size = 24, reduced = false) {
    const g = ACTION_MORPH_GROUPS[group] ? group : 'explore',
      shapes = ACTION_MORPH_GROUPS[g],
      sz = Number(size) || 24,
      ke = root.__agPrismBorealisKitEngine;
    const fbD = sz === 24 ? FALLBACK_CLOVER4_24 : FALLBACK_MORPH_D;
    if (reduced || !ke || typeof ke.getMorphPathD !== 'function') {
      let d = '';
      if (typeof ke?.getStaticShapePathD === 'function') try {
        d = ke.getStaticShapePathD(shapes[0], sz);
      } catch {}
      return {
        group: g,
        pathD: d || fbD,
        rotationDeg: 0,
        scale: 1,
        resting: true,
        fromShape: shapes[0],
        toShape: shapes[0],
        localProgress: 0,
        timeFrac: 0
      };
    }
    const t = Math.max(0, Number(elapsedMs) || 0),
      beats = Math.floor(t / PETAL_BEAT_MS),
      loc = t - beats * PETAL_BEAT_MS;
    const n = shapes.length,
      idx = (beats % n + n) % n,
      fromShape = shapes[idx],
      toShape = shapes[(idx + 1) % n];
    const tf = loc / PETAL_BEAT_MS,
      sf = m3eSpring(loc / 1000),
      mp = Math.min(1, Math.max(0, sf));
    const sc = 1 + (sf - 1) * Math.sin(Math.PI * Math.min(1, tf * 1.45)) * 0.085 + Math.max(0, sf - 1) * 0.40;
    let pathD = '';
    try {
      pathD = ke.getMorphPathD(fromShape, toShape, mp, sz);
    } catch {}
    return {
      group: g,
      pathD: pathD || fbD,
      rotationDeg: (beats * 140 + 50 * tf + 90 * sf) % 360,
      scale: sc,
      resting: false,
      fromShape,
      toShape,
      localProgress: sf,
      timeFrac: tf
    };
  }
  function createDonePetalSvg(doc, size = 15) {
    const d = doc || root.document,
      sz = Number(size) || 15,
      ke = root.__agPrismBorealisKitEngine;
    let pd = '';
    if (typeof ke?.getStaticShapePathD === 'function') try {
      pd = ke.getStaticShapePathD('Clover4Leaf', 24);
    } catch {}
    return ap(sv(d, 'svg', {
      class: 'v4-done-flower-svg',
      width: sz,
      height: sz,
      viewBox: '0 0 24 24',
      fill: 'none',
      'data-done-flower': '4',
      'aria-hidden': 'true',
      'data-ag-br-kit-svg': '1'
    }), sv(d, 'path', {
      class: 'v4-done-flower-petal',
      d: pd || FALLBACK_CLOVER4_24,
      fill: 'currentColor',
      stroke: 'none'
    }));
  }
  function zenWavyPath(w, tSec, ampScale) {
    const x0 = 1,
      x1 = w - 1,
      span = Math.max(16, x1 - x0),
      trackD = `M${x0},3.5L${x1.toFixed(1)},3.5`;
    if (ampScale <= 0.004) return {
      activeD: trackD,
      trackD
    };
    const n = Math.max(14, Math.min(32, Math.round(span / 8))),
      dx = span / n,
      ys = new Array(n + 1);
    for (let i = 0; i <= n; i += 1) {
      const u = i / n,
        env = 2.65 * smoothstep(0, 0.10, u) * Math.exp(-2.15 * u) * ampScale;
      const ph = (u*(w/54)*(1-0.16*u)-tSec*0.36) * TWO_PI;
      ys[i] = 3.5 + env * Math.sin(ph);
    }
    let d = `M${x0},${ys[0].toFixed(2)}`;
    const c = dx / 3;
    for (let i = 0; i < n; i += 1) {
      const m0 = i === 0 ? ys[1] - ys[0] : (ys[i + 1] - ys[i - 1]) * 0.5;
      const m1 = i + 1 === n ? ys[n] - ys[n - 1] : (ys[i + 2] - ys[i]) * 0.5;
      const xa = x0 + i * dx,
        xb = x0 + (i + 1) * dx;
      d += `C${(xa + c).toFixed(1)},${(ys[i] + m0 / 3).toFixed(2)} ${(xb - c).toFixed(1)},${(ys[i + 1] - m1 / 3).toFixed(2)} ${xb.toFixed(1)},${ys[i + 1].toFixed(2)}`;
    }
    return {
      activeD: d,
      trackD
    };
  }
  function createStepMorphScheduler() {
    const entries = new Map(),
      wavies = new Map(),
      sbs = new Map(),
      elToRef = new Map();
    let rafId = 0,
      lastFrameMs = 0,
      prevStepMs = 0,
      startMs = 0,
      groupCalcsLastFrame = 0,
      boundDoc = null,
      io = null,
      ro = null,
      attrObs = null,
      visBound = false,
      rzBound = false;
    let cBlur = false,
      cStatic = false,
      cStream = false,
      fDoc = null;
    const isFn = v => typeof v === 'function';
    const nowMs = () => isFn(root.performance?.now) ? root.performance.now() : Date.now();
    const getDoc = d => d || boundDoc || root.document || null;
    const isHidden = d => Boolean(d && (d.hidden === true || d.visibilityState === 'hidden'));
    const readFlags = d => {
      fDoc = d || null;
      const h = d?.documentElement;
      if (!h) {
        cBlur = cStatic = cStream = false;
        return;
      }
      cBlur = ga(h, 'data-ag-cs-win-blur') === '1';
      cStream = ga(h, 'data-ag-cs-stream-active') === '1';
      const bm = String(ga(h, 'data-ag-borealis-motion') || '').toLowerCase(),
        cm = String(ga(h, 'data-ag-cs-motion') || '').toLowerCase(),
        pm = String(ga(h, 'data-ag-cs-perf-mode') || '').toLowerCase();
      if (bm === 'off' || bm === 'reduced' || cm === 'off' || pm === 'performance' || pm === 'eco') {
        cStatic = true;
        return;
      }
      if (ga(h, 'data-ag-cs-ignore-rm') === '1' || RM_LIVE_RE.test(bm) || RM_LIVE_RE.test(cm)) {
        cStatic = false;
        return;
      }
      try {
        cStatic = Boolean(isFn(root.matchMedia) && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch {
        cStatic = false;
      }
    };
    const ensureFlags = d => {
      if (d !== fDoc) readFlags(d);
    };
    const isBlur = d => {
      ensureFlags(d);
      return cBlur;
    };
    const isStream = d => {
      ensureFlags(d);
      return cStream;
    };
    const isStatic = d => {
      ensureFlags(d);
      return cStatic;
    };
    const isSbHid = b => Boolean(!b || b.isConnected === false || b.hidden || ga(b, 'data-visible') === 'false' || ga(b, 'aria-hidden') === 'true' || b.style?.display === 'none');
    const sbLive = (r, d) => Boolean(isStream(d) && !isBlur(d) && !isStatic(d) && !isHidden(d) && r.visible && !isSbHid(r.btn) && !r.hovered && !r.focused);
    const sbShape64 = name => {
      const ke = root.__agPrismBorealisKitEngine;
      if (isFn(ke?.getStaticShapePathD)) try {
        return ke.getStaticShapePathD(name, 64) || FALLBACK_HALO_64;
      } catch {}
      return FALLBACK_HALO_64;
    };
    const paintHaloLayer = (ke, el, shapes, beatMs, tMs, rotRate, dx, dy, ph, prev) => {
      const n = shapes.length,
        u = tMs / beatMs,
        idx = (Math.floor(u) % n + n) % n,
        f = u - Math.floor(u),
        p = f * f * f * (f * (f * 6 - 15) + 10);
      let pd = '';
      if (isFn(ke?.getMorphPathD)) try {
        pd = ke.getMorphPathD(shapes[idx], shapes[(idx + 1) % n], p, 64);
      } catch {}
      pd = pd || sbShape64(shapes[0]);
      if (pd !== prev.d) {
        el.setAttribute('d', pd);
        prev.d = pd;
      }
      const rot = (tMs / 1000 * rotRate % 360 + 360) % 360,
        sc = 1 + 0.032 * Math.sin(tMs * 0.0021 + ph);
      const tr = `translate(${(32 + dx).toFixed(2)} ${(32 + dy).toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(4)}) translate(-32 -32)`;
      if (tr !== prev.tr) {
        el.setAttribute('transform', tr);
        prev.tr = tr;
      }
    };
    const syncSbHalos = d => {
      for (const r of sbs.values()) {
        if (r.btn?.isConnected === false) continue;
        const hv = sbLive(r, d) ? '1' : '0';
        if (ga(r.btn, 'data-ag-br-sb-halo') !== hv) r.btn.setAttribute('data-ag-br-sb-halo', hv);
      }
    };
    const countWork = d => {
      let pVis = 0,
        wVis = 0,
        sbAct = 0;
      const bl = isBlur(d);
      for (const e of entries.values()) if (e.visible && e.el?.isConnected !== false) pVis += 1;
      if (!bl) for (const w of wavies.values()) if (w.visible && w.rail?.isConnected !== false) wVis += 1;
      for (const r of sbs.values()) if (r.btn?.isConnected !== false && sbLive(r, d)) sbAct += 1;
      return {
        pVis,
        wVis,
        sbAct,
        total: pVis + wVis + sbAct
      };
    };
    const stopRaf = () => {
      if (rafId) {
        root.cancelAnimationFrame?.(rafId);
        rafId = 0;
      }
      lastFrameMs = 0;
      prevStepMs = 0;
    };
    const paintStatic = e => {
      const fr = sampleGroupFrame(e.group, 0, e.size, true);
      if (e.path && fr.pathD !== e.lastD) {
        e.path.setAttribute('d', fr.pathD);
        e.lastD = fr.pathD;
      }
      if (e.path && e.lastRot !== '') {
        e.path.removeAttribute?.('transform');
        e.lastRot = '';
      }
    };
    const setWavyAct = f => {
      const v = f ? 'true' : 'false';
      for (const w of wavies.values()) if (!w.exiting && w.rail && ga(w.rail, 'data-active') !== v) w.rail.setAttribute('data-active', v);
    };
    const finishExitWavy = id => {
      const w = wavies.get(id);
      if (!w) return;
      const cb = w.onExitDone;
      w.onExitDone = null;
      w.exiting = false;
      try {
        w.rail?.removeAttribute?.('data-wavy-phase');
        w.rail?.setAttribute?.('data-active', 'false');
      } catch {}
      unregisterWavy(id);
      if (typeof cb === 'function') try {
        cb();
      } catch {}
    };
    const flushExitingWavies = () => {
      for (const [id, w] of wavies) if (w.exiting) finishExitWavy(id);
    };
    const haltStatic = d => {
      flushExitingWavies();
      stopRaf();
      groupCalcsLastFrame = 0;
      for (const e of entries.values()) paintStatic(e);
      setWavyAct(false);
      syncSbHalos(d);
    };
    const clampW = v => Math.min(300, Math.max(48, Math.round(v || 240)));
    const measureW = rail => clampW(rail.clientWidth || rail.getBoundingClientRect?.().width || 240);
    const paintWavy = (w, dt) => {
      const rw = w.cachedW > 0 ? w.cachedW : w.cachedW = measureW(w.rail);
      if (w.exiting) {
        w.exitMs += dt;
        const fp = Math.min(1, w.exitMs / WAVY_FLATTEN_MS),
          rem = 1 - fp;
        w.ampScale = w.exitAmp * rem * rem;
        w.phaseSec += dt / 1000 * (1 - 0.55 * fp);
      } else {
        w.enterMs += dt;
        const inv = 1 - Math.min(1, w.enterMs / WAVY_ENTER_MS);
        w.ampScale = 1 - inv * inv * inv;
        w.phaseSec += dt / 1000;
      }
      const g = zenWavyPath(rw, w.phaseSec, w.ampScale);
      if (rw !== w.lastW) {
        w.svg.setAttribute('width', String(rw));
        w.svg.setAttribute('height', '12');
        w.svg.setAttribute('viewBox', `0 -2.5 ${rw} 12`);
        w.lastW = rw;
      }
      if (g.activeD !== w.lastA) {
        w.active.setAttribute('d', g.activeD);
        w.lastA = g.activeD;
      }
      if (w.track && g.trackD !== w.lastT) {
        w.track.setAttribute('d', g.trackD);
        w.lastT = g.trackD;
      }
    };
    const ensureIo = () => {
      if (io || !isFn(root.IntersectionObserver)) return io;
      try {
        io = new root.IntersectionObserver(list => {
          let ch = false;
          for (const it of list) {
            const ref = elToRef.get(it.target);
            if (!ref) continue;
            const e = ref.k === 'p' ? entries.get(ref.id) : ref.k === 'w' ? wavies.get(ref.id) : sbs.get(ref.id);
            if (!e) continue;
            const v = Boolean(it.isIntersecting);
            if (e.visible !== v) {
              e.visible = v;
              ch = true;
            }
          }
          if (ch) syncLoop();
        }, {
          rootMargin: '80px 0px',
          threshold: 0
        });
      } catch {
        io = null;
      }
      return io;
    };
    const ensureRo = () => {
      if (ro || !isFn(root.ResizeObserver)) return ro;
      try {
        ro = new root.ResizeObserver(list => {
          for (const it of list) {
            const ref = elToRef.get(it.target);
            if (!ref || ref.k !== 'w') continue;
            const w = wavies.get(ref.id);
            if (!w) continue;
            const mw = it.contentRect?.width;
            w.cachedW = mw > 0 ? clampW(mw) : 0;
          }
        });
      } catch {
        ro = null;
      }
      return ro;
    };
    const onVis = () => syncLoop();
    const onRz = () => {
      if (!ro) for (const w of wavies.values()) w.cachedW = 0;
    };
    const bindDoc = d => {
      if (!d || boundDoc === d) return;
      unbindDoc();
      boundDoc = d;
      readFlags(d);
      if (!visBound && isFn(d.addEventListener)) {
        d.addEventListener('visibilitychange', onVis, false);
        visBound = true;
      }
      if (!rzBound && isFn(root.addEventListener)) {
        root.addEventListener('resize', onRz, {
          passive: true
        });
        rzBound = true;
      }
      if (!attrObs && d.documentElement && isFn(root.MutationObserver)) {
        try {
          attrObs = new root.MutationObserver(() => {
            readFlags(boundDoc);
            syncLoop();
          });
          attrObs.observe(d.documentElement, {
            attributes: true,
            attributeFilter: ['data-ag-cs-win-blur', 'data-ag-borealis-motion', 'data-ag-cs-motion', 'data-ag-cs-perf-mode', 'data-ag-cs-ignore-rm', 'data-ag-cs-stream-active']
          });
        } catch {
          attrObs = null;
        }
      }
    };
    const unbindDoc = () => {
      if (visBound && boundDoc?.removeEventListener) boundDoc.removeEventListener('visibilitychange', onVis, false);
      visBound = false;
      if (rzBound && isFn(root.removeEventListener)) root.removeEventListener('resize', onRz);
      rzBound = false;
      try {
        attrObs?.disconnect?.();
      } catch {}
      attrObs = null;
      boundDoc = null;
      fDoc = null;
      cBlur = cStatic = cStream = false;
    };
    const hasAny = () => entries.size > 0 || wavies.size > 0 || sbs.size > 0;
    const stepFrame = ts => {
      const d = getDoc();
      if (!hasAny() || isHidden(d)) {
        flushExitingWavies();
        syncSbHalos(d);
        stopRaf();
        groupCalcsLastFrame = 0;
        return false;
      }
      if (isStatic(d)) {
        haltStatic(d);
        return false;
      }
      const tNow = typeof ts === 'number' && Number.isFinite(ts) ? ts : nowMs();
      let bl = isBlur(d);
      const fMin = bl ? 1000 / 24 : 1000 / 60;
      if (lastFrameMs && tNow - lastFrameMs < fMin - 1.5) return true;
      if (!attrObs) {
        readFlags(d);
        if (cStatic) {
          haltStatic(d);
          return false;
        }
        bl = cBlur;
      }
      const dt = prevStepMs ? Math.max(1, Math.min(80, tNow - prevStepMs)) : 16;
      lastFrameMs = tNow;
      prevStepMs = tNow;
      if (!startMs) startMs = tNow;
      const elapsed = Math.max(0, tNow - startMs),
        cache = Object.create(null),
        ke = root.__agPrismBorealisKitEngine;
      let calcs = 0,
        live = 0;
      for (const [id, e] of entries) {
        if (!e.el || !e.path || e.el.isConnected === false) {
          unregister(id);
          continue;
        }
        if (!e.visible) continue;
        live += 1;
        const ck = `${e.group}:${e.size}`;
        let fr = cache[ck];
        if (!fr) {
          fr = sampleGroupFrame(e.group, elapsed, e.size, false);
          cache[ck] = fr;
          calcs += 1;
        }
        if (fr.pathD !== e.lastD) {
          e.path.setAttribute('d', fr.pathD);
          e.lastD = fr.pathD;
        }
        const half = e.size * 0.5,
          rot = `translate(${half} ${half}) rotate(${fr.rotationDeg.toFixed(2)}) scale(${(fr.scale || 1).toFixed(4)}) translate(${-half} ${-half})`;
        if (rot !== e.lastRot) {
          e.path.setAttribute('transform', rot);
          e.lastRot = rot;
        }
      }
      for (const [id, w] of wavies) {
        if (!w.rail || !w.svg || w.rail.isConnected === false) {
          if (w.exiting) finishExitWavy(id);else unregisterWavy(id);
          continue;
        }
        if (bl) {
          if (w.exiting) finishExitWavy(id);else if (ga(w.rail, 'data-active') !== 'false') w.rail.setAttribute('data-active', 'false');
          continue;
        }
        if (w.exiting) {
          if (!w.visible) {
            finishExitWavy(id);
            continue;
          }
          paintWavy(w, dt);
          if (w.exitMs >= WAVY_EXIT_MS) {
            finishExitWavy(id);
            continue;
          }
          live += 1;
          continue;
        }
        if (ga(w.rail, 'data-active') !== 'true') w.rail.setAttribute('data-active', 'true');
        if (!w.visible) continue;
        paintWavy(w, dt);
        live += 1;
      }
      for (const [btn, r] of sbs) {
        if (!btn || btn.isConnected === false) {
          unregisterScrollBottom(btn);
          continue;
        }
        if (sbLive(r, d)) {
          if (ga(btn, 'data-ag-br-sb-halo') !== '1') btn.setAttribute('data-ag-br-sb-halo', '1');
          r.phaseMs += dt;
          const tm = r.phaseMs;
          paintHaloLayer(ke, r.pathB, SB_SHAPES_B, SB_BEAT_B, tm, 18, 1.75 * Math.sin(tm * 0.0015), 1.5 * Math.cos(tm * 0.0012), 0, r.lb);
          paintHaloLayer(ke, r.pathA, SB_SHAPES_A, SB_BEAT_A, tm, -14, -1.5 * Math.cos(tm * 0.0018), 1.7 * Math.sin(tm * 0.0014), 2.6, r.la);
          live += 1;
        } else if (ga(btn, 'data-ag-br-sb-halo') !== '0') {
          btn.setAttribute('data-ag-br-sb-halo', '0');
        }
      }
      groupCalcsLastFrame = calcs;
      return live > 0 && hasAny();
    };
    const tick = ts => {
      rafId = 0;
      if (stepFrame(ts) && isFn(root.requestAnimationFrame)) rafId = root.requestAnimationFrame(tick);else if (!hasAny()) startMs = 0;
    };
    const syncLoop = () => {
      const d = getDoc();
      readFlags(d);
      syncSbHalos(d);
      if (!hasAny() || isHidden(d)) {
        flushExitingWavies();
        stopRaf();
        if (!entries.size && !wavies.size) startMs = 0;
        return;
      }
      if (cStatic) {
        haltStatic(d);
        return;
      }
      if (cBlur) flushExitingWavies();
      setWavyAct(!cBlur);
      if (countWork(d).total <= 0) {
        stopRaf();
        return;
      }
      if (!rafId && isFn(root.requestAnimationFrame)) rafId = root.requestAnimationFrame(tick);
    };
    function createMorphSvg(doc, group, size = 16) {
      const d = doc || getDoc(),
        sz = Number(size) || 16,
        g = ACTION_MORPH_GROUPS[group] ? group : 'explore',
        fr = sampleGroupFrame(g, 0, 24, true);
      const svg = sv(d, 'svg', {
        class: 'ag-br-petal-morph-svg',
        width: sz,
        height: sz,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
        'data-ag-prism-theme-pack-owned': '1',
        'data-ag-br-kit-svg': '1',
        'data-ag-br-morph-group': g
      });
      const path = sv(d, 'path', {
        class: 'ag-br-petal-morph-path',
        d: fr.pathD,
        fill: 'currentColor',
        stroke: 'none'
      });
      svg.appendChild(path);
      return {
        svg,
        path,
        group: g
      };
    }
    function register(id, el, pathEl, group, doc, size = 24) {
      if (!id || !el || !pathEl) return false;
      const g = ACTION_MORPH_GROUPS[group] ? group : 'explore',
        sz = Number(size) || 24,
        d = doc || el.ownerDocument || getDoc();
      if (d) bindDoc(d);
      const prev = entries.get(id);
      if (prev) {
        if (prev.el !== el) {
          try {
            io?.unobserve?.(prev.el);
          } catch {}
          elToRef.delete(prev.el);
          elToRef.set(el, {
            k: 'p',
            id
          });
          try {
            ensureIo()?.observe?.(el);
          } catch {}
        }
        prev.el = el;
        prev.path = pathEl;
        prev.group = g;
        prev.size = sz;
        prev.lastD = '';
        prev.lastRot = '';
        el.setAttribute?.('data-ag-br-morph-group', g);
        if (isStatic(d)) paintStatic(prev);
        syncLoop();
        return true;
      }
      const entry = {
        id,
        el,
        path: pathEl,
        group: g,
        size: sz,
        visible: true,
        lastD: '',
        lastRot: ''
      };
      entries.set(id, entry);
      elToRef.set(el, {
        k: 'p',
        id
      });
      try {
        ensureIo()?.observe?.(el);
      } catch {}
      if (isStatic(d)) paintStatic(entry);
      syncLoop();
      return true;
    }
    function unregister(id) {
      const e = entries.get(id);
      if (!e) return false;
      entries.delete(id);
      elToRef.delete(e.el);
      try {
        io?.unobserve?.(e.el);
      } catch {}
      if (!hasAny()) {
        stopRaf();
        startMs = 0;
        groupCalcsLastFrame = 0;
      } else syncLoop();
      return true;
    }
    function registerWavy(id, railEl, svgEl, activeEl, trackEl, doc) {
      if (!id || !railEl || !svgEl || !activeEl) return false;
      const d = doc || railEl.ownerDocument || getDoc();
      if (d) bindDoc(d);
      readFlags(d);
      const prev = wavies.get(id);
      let rec;
      if (prev) {
        if (prev.rail !== railEl) {
          try {
            io?.unobserve?.(prev.rail);
            ro?.unobserve?.(prev.rail);
          } catch {}
          elToRef.delete(prev.rail);
          elToRef.set(railEl, {
            k: 'w',
            id
          });
          try {
            ensureIo()?.observe?.(railEl);
            ensureRo()?.observe?.(railEl);
          } catch {}
        }
        prev.rail = railEl;
        prev.svg = svgEl;
        prev.active = activeEl;
        prev.track = trackEl || null;
        prev.visible = true;
        prev.exiting = false;
        prev.exitMs = 0;
        prev.onExitDone = null;
        prev.cachedW = measureW(railEl);
        const rem = Math.max(0, 1 - (prev.ampScale || 0));
        prev.enterMs = WAVY_ENTER_MS * (1 - Math.cbrt(rem));
        rec = prev;
      } else {
        rec = {
          id,
          rail: railEl,
          svg: svgEl,
          active: activeEl,
          track: trackEl || null,
          visible: true,
          phaseSec: 0,
          enterMs: 0,
          exiting: false,
          exitMs: 0,
          exitAmp: 1,
          ampScale: 0,
          onExitDone: null,
          cachedW: measureW(railEl),
          lastW: 0,
          lastA: '',
          lastT: ''
        };
        wavies.set(id, rec);
        elToRef.set(railEl, {
          k: 'w',
          id
        });
        try {
          ensureIo()?.observe?.(railEl);
          ensureRo()?.observe?.(railEl);
        } catch {}
      }
      railEl.removeAttribute?.('data-wavy-phase');
      if (isStatic(d) || isBlur(d)) railEl.setAttribute('data-active', 'false');else {
        railEl.setAttribute('data-active', 'true');
        paintWavy(rec, 0);
      }
      syncLoop();
      return true;
    }
    function exitWavy(id, onDone) {
      const w = wavies.get(id);
      if (!w) {
        if (typeof onDone === 'function') try {
          onDone();
        } catch {}
        return false;
      }
      const d = getDoc();
      readFlags(d);
      if (cStatic || cBlur || isHidden(d) || !w.visible || w.rail?.isConnected === false) {
        if (typeof onDone === 'function') w.onExitDone = onDone;
        finishExitWavy(id);
        return true;
      }
      if (!w.exiting) {
        w.exiting = true;
        w.exitMs = 0;
        w.exitAmp = Math.max(0.05, w.ampScale || 0.05);
        w.rail.setAttribute('data-active', 'false');
        w.rail.setAttribute('data-wavy-phase', 'exiting');
      }
      if (typeof onDone === 'function') w.onExitDone = onDone;
      syncLoop();
      return true;
    }
    function unregisterWavy(id) {
      const w = wavies.get(id);
      if (!w) return false;
      wavies.delete(id);
      elToRef.delete(w.rail);
      try {
        io?.unobserve?.(w.rail);
        ro?.unobserve?.(w.rail);
      } catch {}
      if (!hasAny()) {
        stopRaf();
        startMs = 0;
      } else syncLoop();
      return true;
    }
    const bindSb = (b, r, on) => {
      const m = on ? 'addEventListener' : 'removeEventListener';
      try {
        b[m]?.('pointerenter', r.onEnter, false);
        b[m]?.('pointerleave', r.onLeave, false);
        b[m]?.('focusin', r.onFocusIn, false);
        b[m]?.('focusout', r.onFocusOut, false);
      } catch {}
    };
    function unregisterScrollBottom(btn) {
      const r = sbs.get(btn);
      if (!r) return false;
      sbs.delete(btn);
      elToRef.delete(btn);
      try {
        io?.unobserve?.(btn);
      } catch {}
      bindSb(btn, r, false);
      try {
        r.svg?.remove?.();
        r.disc?.remove?.();
        btn.removeAttribute?.('data-ag-br-sb-morph');
        btn.removeAttribute?.('data-ag-br-sb-halo');
      } catch {}
      if (!hasAny()) {
        stopRaf();
        startMs = 0;
      } else syncLoop();
      return true;
    }
    function mountSbLayers(btn, svg, disc) {
      if (svg.parentNode !== btn || btn.firstChild !== svg) btn.insertBefore(svg, btn.firstChild || null);
      const sec = svg.nextSibling !== undefined ? svg.nextSibling : btn.children ? btn.children[1] || null : null;
      if (disc.parentNode !== btn || sec !== disc) btn.insertBefore(disc, sec);
    }
    function syncScrollBottom(btn, doc) {
      if (!btn || btn.isConnected === false) return false;
      const d = doc || btn.ownerDocument || getDoc();
      if (d) bindDoc(d);
      const ex = sbs.get(btn);
      if (ex) {
        mountSbLayers(btn, ex.svg, ex.disc);
        if (ga(btn, 'data-ag-br-sb-morph') !== '1') btn.setAttribute('data-ag-br-sb-morph', '1');
        syncLoop();
        return true;
      }
      const db = sbShape64(SB_SHAPES_B[0]),
        da = sbShape64(SB_SHAPES_A[0]);
      const svg = sv(d, 'svg', {
        class: 'ag-br-sb-morph-plate',
        viewBox: '0 0 64 64',
        fill: 'none',
        'aria-hidden': 'true',
        'data-ag-prism-theme-pack-owned': '1',
        'data-ag-br-kit-svg': '1'
      });
      try {
        svg.style.pointerEvents = 'none';
      } catch {}
      const pathB = sv(d, 'path', {
        class: 'ag-br-sb-halo-b',
        d: db
      });
      const pathA = sv(d, 'path', {
        class: 'ag-br-sb-halo-a',
        d: da
      });
      ap(svg, pathB, pathA);
      const disc = d.createElement('span');
      disc.className = 'ag-br-sb-disc';
      disc.setAttribute('data-ag-prism-theme-pack-owned', '1');
      disc.setAttribute('aria-hidden', 'true');
      try {
        disc.style.pointerEvents = 'none';
      } catch {}
      mountSbLayers(btn, svg, disc);
      btn.setAttribute('data-ag-br-sb-morph', '1');
      const r = {
        btn,
        svg,
        disc,
        pathB,
        pathA,
        visible: true,
        hovered: false,
        focused: false,
        phaseMs: 0,
        lb: {
          d: db,
          tr: ''
        },
        la: {
          d: da,
          tr: ''
        },
        onEnter: null,
        onLeave: null,
        onFocusIn: null,
        onFocusOut: null
      };
      r.onEnter = () => {
        r.hovered = true;
        syncLoop();
      };
      r.onLeave = () => {
        r.hovered = false;
        syncLoop();
      };
      r.onFocusIn = () => {
        let fv = true;
        try {
          fv = btn.matches(':focus-visible');
        } catch {}
        r.focused = fv;
        if (fv) syncLoop();
      };
      r.onFocusOut = () => {
        r.focused = false;
        syncLoop();
      };
      bindSb(btn, r, true);
      sbs.set(btn, r);
      elToRef.set(btn, {
        k: 's',
        id: btn
      });
      try {
        ensureIo()?.observe?.(btn);
      } catch {}
      syncLoop();
      return true;
    }
    function pruneScrollBottoms(validSet) {
      for (const btn of sbs.keys()) if (btn.isConnected === false || validSet && !validSet.has(btn)) unregisterScrollBottom(btn);
    }
    function destroy() {
      stopRaf();
      try {
        io?.disconnect?.();
      } catch {}
      io = null;
      try {
        ro?.disconnect?.();
      } catch {}
      ro = null;
      flushExitingWavies();
      for (const btn of sbs.keys()) unregisterScrollBottom(btn);
      entries.clear();
      wavies.clear();
      sbs.clear();
      elToRef.clear();
      unbindDoc();
      startMs = 0;
      groupCalcsLastFrame = 0;
    }
    function getDebugState(doc) {
      const d = getDoc(doc);
      readFlags(d);
      const hid = isHidden(d),
        stat = cStatic,
        bl = cBlur,
        wk = countWork(d);
      const act = entries.size + (bl ? 0 : wavies.size) + wk.sbAct,
        fps = !act || hid || stat || wk.total <= 0 ? 0 : bl ? 24 : 60;
      return {
        activeCount: act,
        visibleCount: wk.total,
        rafActive: Boolean(rafId),
        targetFps: fps,
        frameMinMs: fps ? Number((1000 / fps).toFixed(2)) : 0,
        isBlur: bl,
        isStatic: stat,
        isHidden: hid,
        groupCalcsLastFrame,
        wavyCount: wavies.size,
        scrollBottomCount: sbs.size
      };
    }
    return {
      PURE_PETAL_SHAPES,
      ACTION_MORPH_GROUPS,
      SB_SHAPES,
      SB_SHAPES_A,
      SB_SHAPES_B,
      PETAL_BEAT_MS,
      m3eSpring,
      sampleGroupFrame,
      createMorphSvg,
      createDonePetalSvg,
      register,
      unregister,
      registerWavy,
      exitWavy,
      unregisterWavy,
      syncScrollBottom,
      unregisterScrollBottom,
      pruneScrollBottoms,
      syncMotion: syncLoop,
      stepFrame,
      getDebugState,
      destroy
    };
  }
  const stepMorph = createStepMorphScheduler();
  mods.stepMorph = stepMorph;
  mods.swarmGlyphs = {
    PALETTE,
    NATIVE_SPIN_SEL,
    isNativeSpinnerAlive,
    hasLiveNativeSpinner,
    resolveSubagentRole,
    classifyMemberKind,
    isExpandMoreButton,
    isSubagentLaunchRow,
    createStaticSubagentSvg,
    drawT1Matrix,
    drawSwarmMember,
    drawSubagentGlyph,
    PURE_PETAL_SHAPES,
    ACTION_MORPH_GROUPS,
    sampleGroupFrame,
    createDonePetalSvg,
    stepMorph
  };
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const OWNED = 'data-ag-prism-theme-pack-owned',
    BH = 'data-has-browser-hole',
    AH = {
      'aria-hidden': 'true'
    },
    HOLE_SEL = `[${BH}="true"],[data-has-drawer-browser-hole="true"]`,
    MAIN_HOLE_SEL = `[${BH}="true"]`,
    fin = Number.isFinite;
  const T = s => `[data-testid="${s}"]`,
    Ts = (...ks) => ks.map(T).join(','),
    isFn = x => typeof x === 'function',
    tr = v => String(v || '').trim(),
    qs = (n, s) => n?.querySelector?.(s) || null,
    qsa = (n, s) => n?.querySelectorAll?.(s) || [];
  const sa = (n, k, v) => n?.setAttribute?.(k, String(v)),
    ga = (n, k) => n?.getAttribute?.(k) || '',
    ra = (n, k) => n?.removeAttribute?.(k);
  const sp = (n, k, v) => n?.style?.setProperty?.(k, String(v)),
    rect = n => n?.getBoundingClientRect?.() || null;
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v,
    pnow = () => root.performance?.now?.() ?? Date.now(),
    mr = Math.round,
    ma = Math.abs,
    hasRaf = () => isFn(root.requestAnimationFrame);
  const rAF = fn => hasRaf() ? root.requestAnimationFrame(fn) : 0,
    cAF = id => {
      if (id) root.cancelAnimationFrame?.(id);
    };
  const fx = (v, d = 2) => Number(v).toFixed(d),
    sT = (n, v) => {
      if (n) n.textContent = v;
      return n;
    };
  const addAll = (p, ks) => {
    for (const k of ks) p.appendChild(k);
    return p;
  };
  const mkNode = (doc, t, c, a, txt) => {
    const n = doc.createElement(t);
    if (c) n.className = c;
    sa(n, OWNED, '1');
    if (a) for (const [k, v] of Object.entries(a)) sa(n, k, v);
    if (txt != null) n.textContent = txt;
    return n;
  };
  const hasH = n => ga(n, BH) === 'true' || ga(n, 'data-has-drawer-browser-hole') === 'true';
  const hasHole = d => Boolean(d && (hasH(d.documentElement) || hasH(d.body) || qs(d, HOLE_SEL)));
  const hasMainHole = d => Boolean(d && (ga(d.documentElement, BH) === 'true' || ga(d.body, BH) === 'true' || qs(d, MAIN_HOLE_SEL)));
  const isMOff = d => {
    const h = d?.documentElement;
    return Boolean(h && (ga(h, 'data-ag-borealis-motion') === 'off' || ga(h, 'data-ag-cs-motion') === 'off' || ga(h, 'data-ag-cs-perf-mode') === 'performance'));
  };
  const bindTpSurge = getP => {
    const tp = root.__agPrismThemePack;
    if (tp && !tp.getHomeSurgeState) {
      tp.getHomeSurgeState = () => mods.homeSurge?.getDebugState?.() || null;
      tp.triggerHomeSurge = (m, x, y, p, o) => {
        const pr = p || getP?.();
        return m === 'return' ? mods.homeSurge?.playReturnBloom?.(pr, {
          x,
          y,
          ...(o || {})
        }) : mods.homeSurge?.triggerSendBreakthrough?.(x, y, pr, o);
      };
    }
  };
  const u = {
    OWNED,
    fin,
    T,
    qs,
    qsa,
    sa,
    ga,
    ra,
    sp,
    rect,
    clamp,
    pnow,
    rAF,
    cAF,
    fx,
    sT,
    addAll,
    mkNode,
    hasH,
    hasHole,
    hasMainHole,
    isMOff,
    bindTpSurge
  };
  const PERIOD_LABELS = {
      '7d': '近 7 天',
      '30d': '近 30 天',
      '26w': '近 26 周'
    },
    P_ORD = ['7d', '30d', '26w'],
    WK_S = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    SLOTS = ['晨间', '午后', '傍晚', '夜间'],
    W5_MS = 18e6;
  const Q_CL_RE = /claude|anthropic|gpt|openai|codex|o[134]-/i,
    Q_GM_RE = /gemini|google|neon|carbon|hydrogen|argon|helium|flash|orchestrator|wtu/i;
  const isoDateOffset = (dAgo, bMs) => {
    const d = new Date((bMs ?? Date.now()) - dAgo * 864e5);
    return {
      iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      label: `${d.getMonth() + 1}月${d.getDate()}日`,
      dowMon0: (d.getDay() + 6) % 7
    };
  };
  const formatTok = n => mods.prismCompat?.formatCompactTokens?.(n) || (!fin(n) || n <= 0 ? '0' : String(mr(n)));
  const poolStatusLabel = p => p == null ? '等待同步' : p >= 50 ? '充裕' : p >= 20 ? '适中' : '偏紧';
  const parseResetMsRaw = r => typeof r === 'number' && fin(r) ? r > 1e11 ? r : r * 1e3 : typeof r === 'string' && r.trim() ? fin(Date.parse(r)) ? Date.parse(r) : NaN : NaN;
  function parseEtaMs(s) {
    const t = tr(s);
    if (!t) return NaN;
    let tot = 0,
      hit = 0;
    for (const [re, m] of [[/(\d+)\s*d/i, 864e5], [/(\d+)\s*h/i, 36e5], [/(\d+)\s*m/i, 6e4]]) {
      const x = re.exec(t);
      if (x) {
        tot += +x[1] * m;
        hit = 1;
      }
    }
    return hit ? tot : NaN;
  }
  function resolve5hCountdownRatio(_k, q, h5) {
    if (!q || h5 == null) return {
      r: 0,
      ok: false
    };
    const rr = parseResetMsRaw(q.resetAt5h ?? q.resetMs5h ?? q.resetAt),
      rm = fin(rr) ? Math.max(0, rr - Date.now()) : parseEtaMs(q.eta5h);
    return fin(rm) ? {
      r: clamp(rm / W5_MS, 0, 1),
      ok: true
    } : {
      r: 0,
      ok: false
    };
  }
  function readPoolModels(kind, usage) {
    const out = [],
      seen = new Set(),
      rx = kind === 'partner' ? Q_CL_RE : Q_GM_RE,
      alt = kind === 'partner' ? Q_GM_RE : Q_CL_RE;
    const push = v => {
      const s = tr(typeof v === 'string' ? v : v?.displayName || v?.label || v?.name || v?.id);
      if (!s || s.length > 42 || /^(?:5h|weekly|quota|shared|pool|default|other)$/i.test(s)) return;
      const k = s.toLowerCase();
      if (!seen.has(k) && out.length < 4) {
        seen.add(k);
        out.push(s);
      }
    };
    let sn = null;
    try {
      sn = root.__agPrismTelemetry?.getLatestSnapshot?.() || null;
    } catch {}
    if (!sn?.groups?.length && isFn(root.__agPrismMetricsLast?.values)) {
      let at0 = -1;
      try {
        for (const e of root.__agPrismMetricsLast.values()) {
          const s = e && typeof e === 'object' ? e.snap || e : null;
          if (s?.groups?.length && +(e.at || s.at || 0) >= at0) {
            at0 = +(e.at || s.at || 0);
            sn = s;
          }
        }
      } catch {}
    }
    const cls = g => {
      let k = '';
      try {
        k = String(root.__agCsUsageCore?.quotaGroupKind?.(g) || '').toLowerCase();
      } catch {}
      if (k === 'claude' || k === 'partner' || k === 'gpt') return 'partner';
      if (k === 'gemini') return 'gemini';
      const t = [g?.id, g?.groupId, g?.name, g?.label, g?.displayName, g?.description].filter(Boolean).join(' ');
      return Q_CL_RE.test(t) ? 'partner' : Q_GM_RE.test(t) ? 'gemini' : 'other';
    };
    if (Array.isArray(sn?.groups)) for (const g of sn.groups) {
      if (cls(g) !== kind) continue;
      const ls = g.models || g.modelNames || g.modelIds || g.items;
      if (Array.isArray(ls)) for (const m of ls) push(m);
      if (!out.length && Array.isArray(sn.models)) for (const m of sn.models) if (cls(m) === kind || g.id && m?.groupId === g.id) push(m);
      const gn = g.displayName || g.label || g.name;
      if (!out.length && gn && !/共享池|shared\s*pool/i.test(String(gn))) push(gn);
    }
    if (!out.length && Array.isArray(usage?.models)) for (const m of usage.models) {
      const nm = tr(m?.name || m?.id);
      if (nm && rx.test(nm) && !alt.test(nm)) push(nm);
    }
    return out.length ? out : kind === 'partner' ? ['Claude', 'GPT'] : ['Gemini', 'Orchestrator'];
  }
  function buildHeatmapSpecs(period, nowMs) {
    const today = isoDateOffset(0, nowMs),
      cells = [];
    const push = (col, row, d, wd, slot = -1, inWin = true) => {
      if (d < 0) return cells.push({
        col,
        row,
        iso: '',
        lbl: WK_S[row] || '',
        fut: true,
        slot,
        inWin: false
      });
      const i = isoDateOffset(d, nowMs),
        lbl = slot >= 0 ? `${i.label} · ${SLOTS[slot]}` : wd ? `${i.label} · ${WK_S[wd === 1 ? i.dowMon0 : row]}` : i.label;
      cells.push({
        col,
        row,
        iso: i.iso,
        lbl,
        fut: false,
        slot,
        inWin
      });
    };
    if (period === '7d') {
      for (let r = 0; r < 4; r += 1) for (let c = 0; c < 7; c += 1) push(c, r, 6 - c, 0, r, true);
      return {
        cols: 7,
        rows: 4,
        waveStepMs: 24,
        cells
      };
    }
    if (period === '26w') {
      for (let r = 0; r < 7; r += 1) for (let c = 0; c < 26; c += 1) push(c, r, (25 - c) * 7 + (today.dowMon0 - r), 2, -1, true);
      return {
        cols: 26,
        rows: 7,
        waveStepMs: 9,
        cells
      };
    }
    for (let r = 0; r < 5; r += 1) for (let c = 0; c < 10; c += 1) {
      const d = 49 - (c * 5 + r);
      push(c, r, d, 0, -1, d < 30);
    }
    return {
      cols: 10,
      rows: 5,
      waveStepMs: 16,
      cells
    };
  }
  const {
    createHomeStatsPopoversController
  } = root.__agPrismBorealisModules.createHomeStatsUnit({
    root,
    mods,
    OWNED,
    fin,
    isFn,
    tr,
    qs,
    qsa,
    sa,
    ga,
    ra,
    sp,
    rect,
    clamp,
    pnow,
    mr,
    ma,
    hasRaf,
    rAF,
    cAF,
    fx,
    sT,
    addAll,
    mkNode,
    isMOff,
    PERIOD_LABELS,
    P_ORD,
    formatTok,
    poolStatusLabel,
    resolve5hCountdownRatio,
    readPoolModels,
    buildHeatmapSpecs
  });
  const PRESET_IDS = ['terracotta', 'lilac_mint', 'porcelain', 'deep_night'];
  const PRESET_ALIASES = {
    mint: 'porcelain',
    mint_frost: 'porcelain',
    lilac: 'lilac_mint',
    lilac_mist: 'lilac_mint',
    midnight: 'deep_night'
  };
  const CLOCK_SHAPES = ['Cookie7Sided', 'Clover4Leaf', 'Square'],
    CLOCK_SHAPE_LABELS = {
      Cookie7Sided: '7 瓣曲奇',
      Clover4Leaf: '四叶瓣',
      Square: '柔方圆'
    };
  const SKIN_LIGHT_WHIP_RGB = {
    classic: [.32, .59, 1],
    aurora: [.56, .45, 1],
    mint_sky: [.15, .82, .71],
    amber_gold: [1, .66, .21]
  };
  const normalizePresetId = id => {
    const k = tr(id);
    return PRESET_SPECS[k] ? k : PRESET_ALIASES[k] || 'terracotta';
  };
  const mkPreset = (id, label, swatch, dSkin, dClk, sid, bg, lArch, sMid, rimTint, rimStrength, wRest, wDye, s3, sRim, rot = 22) => {
    const polarity = id === 'deep_night' ? 'dark' : 'light',
      surgeM3E = [swatch, sMid, s3 || lArch],
      surgeRim = sRim || 'rgba(255,255,255,0.72)';
    const fluid = {
      studioId: sid,
      baseBg: bg,
      polarity,
      leftArch: lArch,
      leftArchRotDeg: rot,
      podiumColor: swatch,
      surgeM3E,
      surgeRim
    };
    return {
      id,
      label,
      swatch,
      polarity,
      defaultSkin: dSkin,
      defaultClockShape: dClk,
      studioId: sid,
      propsEnv: sid,
      leftArchRotDeg: rot,
      baseBg: bg,
      leftArch: lArch,
      podiumColor: swatch,
      surgeM3E,
      surgeRim,
      rimTint,
      rimStrength,
      wingRestRgba: wRest,
      wingDyeRgb: wDye,
      fluid
    };
  };
  const PRESET_SPECS = {
    terracotta: mkPreset('terracotta', '暖陶阳光', '#ee9b6b', 'classic', 0, 'terracotta', '#f6efe7', '#efd7b2', '#c25e28', [.96, .72, .56], .36, [34, 26, 23, .98], [194, 94, 40], 0, 'rgba(255,251,245,.72)'),
    lilac_mint: mkPreset('lilac_mint', '晴空丁香', '#b399f4', 'mint_sky', 1, 'lilac', '#f3eefa', '#ecc8dd', '#1da9a0', [.72, .66, .98], .34, [30, 23, 51, .98], [29, 169, 160], 0, 0, 24),
    porcelain: mkPreset('porcelain', '冰霜薄荷', '#6acbae', 'classic', 2, 'mint', '#ecf7f2', '#eccdb8', '#1d836b', [.52, .86, .84], .34, [19, 43, 37, .98], [29, 131, 107]),
    deep_night: mkPreset('deep_night', '深海极光夜', '#2654f0', 'mint_sky', 0, 'midnight', '#060810', '#113250', '#1ec2d6', [.22, .54, .92], .26, [244, 247, 255, .98], [30, 194, 214], '#705cf2', 'rgba(190,238,255,.36)')
  };
  const hexRgb = h => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const POL_OV = {
    'dark:terracotta': ['#151211', '#3a261c', '#e6915c', '#c25e28'],
    'dark:porcelain': ['#101514', '#19332b', '#5ec4a6', '#24967b'],
    'dark:lilac_mint': ['#131118', '#281f3d', '#a98ef5', '#7c5ee2'],
    'light:deep_night': ['#edf4fa', '#cfe4f5', '#9ecbe8', '#5ba4d6', '#1e5f8f']
  };
  const resolveStudio = (id, pol) => {
    const base = PRESET_SPECS[normalizePresetId(id)] || PRESET_SPECS.terracotta,
      t = pol ? POL_OV[`${pol}:${base.id}`] : null;
    if (!t) return base;
    const rgb = hexRgb(t[2]),
      dye = t[4] ? hexRgb(t[4]) : rgb,
      s3 = [t[2], t[3], t[1]],
      sRim = pol === 'dark' ? 'rgba(240,246,255,0.36)' : 'rgba(255,255,255,0.72)';
    const wRest = pol === 'dark' ? [244, 245, 250, 0.98] : [21, 32, 43, 0.98],
      rt = rgb.map(v => +(v / 255).toFixed(2));
    const ov = {
      baseBg: t[0],
      leftArch: t[1],
      podiumColor: t[2],
      polarity: pol,
      wingRestRgba: wRest,
      wingDyeRgb: dye,
      surgeM3E: s3,
      surgeRim: sRim,
      rimTint: rt
    };
    return {
      ...base,
      ...ov,
      fluid: {
        ...base.fluid,
        baseBg: t[0],
        leftArch: t[1],
        podiumColor: t[2],
        polarity: pol,
        surgeM3E: s3,
        surgeRim: sRim
      }
    };
  };
  const normalizeClockShape = n => n === 'Cookie7Sided' || n === 'cookie7' ? 'Cookie7Sided' : n === 'Clover4Leaf' || n === 'clover4' ? 'Clover4Leaf' : 'Square';
  function createWingPianoController(doc, titleEl, hooks) {
    const cs = [],
      rps = [];
    let px = null,
      py = null,
      cur = 0,
      sw0 = -99999,
      swA = 0,
      swD = 0.95,
      raf = 0,
      pMs = 0,
      dead = false,
      dirty = true;
    const txt = 'Make it real';
    for (let i = 0; i < txt.length; i += 1) {
      if (txt[i] === ' ') {
        titleEl.appendChild(mkNode(doc, 'span', 'ag-br-word-gap', AH));
        continue;
      }
      const ch = mkNode(doc, 'span', i === txt.length - 1 ? 'ag-br-wing-char is-tail' : 'ag-br-wing-char', null, txt[i]);
      titleEl.appendChild(ch);
      cs.push({
        el: ch,
        i: cs.length,
        a: 0,
        sl: -1,
        op: 1,
        ly: 0,
        cx: 0,
        cy: 0,
        hr: false,
        st: false,
        fk: -1,
        tk: -1
      });
    }
    const stop = () => {
      cAF(raf);
      raf = 0;
      pMs = 0;
    };
    function measure() {
      dirty = false;
      for (const c of cs) {
        const r = rect(c.el);
        if (r && r.width > 0 && r.height > 0) {
          c.cx = r.left + r.width * 0.5;
          c.cy = r.top + r.height * 0.5 + c.a * 6 - c.ly;
          c.hr = true;
        } else c.hr = false;
      }
    }
    function step(now, snap) {
      if (dead || !cs.length) return false;
      const dt = pMs ? clamp((now - pMs) / 1000, 0.001, 0.05) : 0.016;
      pMs = now;
      const spc = hooks.getSpec(),
        red = hooks.isReduced(),
        [rr, rg, rb, ra0] = spc.wingRestRgba,
        [dr, dg, db] = spc.wingDyeRgb;
      const sig = (Number(root.innerWidth) || 1280) <= 820 ? 58 : 86,
        ts2 = 2 * sig * sig;
      for (let i = rps.length - 1; i >= 0; i -= 1) if ((now - rps[i].t0) / 1000 > rps[i].d) rps.splice(i, 1);
      const swE = (now - sw0) / 1000,
        swOn = !red && swE >= 0 && swE < swD,
        swF = swE / swD * 9.6 - 0.8;
      if (!snap && !red && px !== null && py !== null && dirty) measure();
      let live = rps.length > 0 || swOn;
      for (const c of cs) {
        let tg = 0,
          sl = -1;
        if (!snap && !red && px !== null && py !== null && c.hr) {
          const dx = px - c.cx,
            dy = (py - c.cy) * 1.15;
          let g = Math.exp(-(dx * dx + dy * dy) / ts2);
          g = g < 0.002 ? 0 : g;
          if (g > tg) {
            tg = g;
            sl = dx >= 0 ? -1 : -0.82;
          }
        }
        if (!snap && !red) {
          for (const rp of rps) {
            const el = (now - rp.t0) / 1000;
            if (el < 0 || el > rp.d) continue;
            const p = el / rp.d,
              env = p < 0.14 ? p / 0.14 : Math.pow(1 - (p - 0.14) / 0.86, 1.35),
              w = 0.72 + p * 0.95,
              dI = c.i - rp.c,
              gk = Math.exp(-(dI * dI) / (2 * w * w)) * rp.a * env;
            if (gk > tg) {
              tg = gk;
              sl = dI >= 0 ? -1 : -0.78;
            }
          }
          if (swOn) {
            const dI = c.i - swF,
              gs = Math.exp(-(dI * dI) / 1.55) * swA * (0.35 + 0.65 * Math.sin(swE / swD * Math.PI));
            if (gs > tg) tg = gs;
          }
        }
        c.a += (tg - c.a) * (snap ? 1 : Math.min(1, dt * (tg > c.a ? 16 : 7.5)));
        c.sl += (sl - c.sl) * (snap ? 1 : Math.min(1, dt * 10));
        const set = ma(tg - c.a) <= 0.004 && ma(sl - c.sl) <= 0.01 && c.op >= 0.999 && ma(c.ly) < 0.01,
          rest = set && tg === 0;
        if (!set) live = true;
        if (rest && c.st && !snap) continue;
        c.st = rest;
        const a = rest ? 0 : clamp(c.a, 0, 1),
          qa = mr(a * 100),
          qs0 = mr(c.sl * 20),
          fk = qa + (qs0 + 32) * 101 + (rr * 256 + dr) * 6500,
          tk = qa * 4096 + mr(c.ly * 20),
          s = c.el.style;
        if (snap || c.fk !== fk) {
          c.fk = fk;
          const v = qa / 100,
            dye = Math.pow(v, 0.85);
          s.fontVariationSettings = `"wght" ${fx(620 + v * 52, 1)}, "ROND" ${fx(20 + v * 76, 1)}, "slnt" ${fx(v * 6 * (qs0 / 20))}, "wdth" 99, "GRAD" ${fx(v * 128, 1)}, "opsz" 144`;
          s.color = `rgba(${mr(rr + (dr - rr) * dye)},${mr(rg + (dg - rg) * dye)},${mr(rb + (db - rb) * dye)},${fx(ra0 + (1 - ra0) * dye, 3)})`;
        }
        if (snap || c.tk !== tk) {
          c.tk = tk;
          s.transform = `translate3d(0,${fx(-a * 6 + c.ly)}px,0)`;
        }
        if (c.op < 0.999) s.opacity = fx(c.op, 3);else if (s.opacity) s.opacity = '';
      }
      return live;
    }
    function loop() {
      if (dead || hooks.isSuspended() || hooks.isReduced() || raf) return;
      if (!hasRaf()) return void step(Date.now(), false);
      const tick = ts => {
        raf = 0;
        if (dead || hooks.isSuspended() || hooks.isReduced()) return;
        if (pMs && ts >= pMs && ts - pMs < 15) {
          raf = rAF(tick);
          return;
        }
        if (step(ts, false)) raf = rAF(tick);else pMs = 0;
      };
      raf = rAF(tick);
    }
    return {
      getCount: () => cs.length,
      invalidateLayout() {
        dirty = true;
      },
      setPointer(x, y) {
        if (x === px && y === py) return;
        px = x;
        py = y;
        if (x !== null || cs.some(c => !c.st)) loop();
      },
      setIntroAt(ms, easeFn) {
        if (dead) return;
        const ease = isFn(easeFn) ? easeFn : v => 1 - Math.pow(1 - v, 3);
        for (const c of cs) {
          const e = ease(clamp((ms - (280 + c.i * 22)) / 220, 0, 1));
          c.op = e;
          c.ly = 24 * (1 - e);
          c.st = false;
        }
        step(pnow(), false);
      },
      clearIntro() {
        dirty = true;
        for (const c of cs) {
          c.op = 1;
          c.ly = 0;
          c.st = false;
          c.el.style.opacity = '';
        }
        step(pnow(), true);
      },
      triggerKey(a = 1) {
        if (dead || hooks.isSuspended() || hooks.isReduced()) return;
        rps.push({
          c: cur,
          t0: pnow(),
          a,
          d: 0.62
        });
        cur = (cur + 1) % cs.length;
        if (rps.length > 6) rps.shift();
        loop();
      },
      triggerSweep(a = 0.85, d = 0.95) {
        if (dead || hooks.isSuspended() || hooks.isReduced()) return;
        sw0 = pnow();
        swA = Math.max(swA, a);
        swD = d;
        loop();
      },
      snapRest() {
        stop();
        dirty = true;
        for (const c of cs) {
          c.st = false;
          c.fk = c.tk = -1;
        }
        step(pnow(), true);
      },
      stop,
      destroy() {
        dead = true;
        stop();
        rps.length = 0;
        cs.length = 0;
      }
    };
  }
  function createHomeSurgeController(getDoc) {
    const docRef = () => isFn(getDoc) ? getDoc() : root.document;
    let veil = null,
      raf = 0,
      anim = null,
      lastPreset = 'terracotta',
      lastOrigin = null,
      triggers = 0,
      lastSurgeAt = 0,
      lastClip = null,
      navSlideCount = 0;
    const getTier = d => {
      const h = d?.documentElement;
      if (!h || ga(h, 'data-ag-cs-perf-mode') === 'performance' || isMOff(d)) return 'performance';
      const m = (ga(h, 'data-ag-cs-motion') || ga(h, 'data-ag-borealis-motion')).trim().toLowerCase();
      return m === 'off' || m === 'reduced' ? 'performance' : m === 'standard' || m === 'subtle' ? 'standard' : 'ultra';
    };
    const blocked = d => !d?.body || d.hidden || isMOff(d) || hasMainHole(d);
    function stageClip(d, vw, vh) {
      let lx = 0,
        ty = 46;
      const sr = rect(qs(d, `${T('sidebar-split')} > div:first-child`));
      if (sr && sr.width > 12 && sr.width < vw * 0.6) lx = Math.max(0, mr(sr.right > 0 ? sr.right : sr.width));
      const tr = rect(qs(d, `${T('sidebar-split')} > div:last-child div.shrink-0[style*="height: 46px"]`) || qs(d, T('pane-titlebar-toolbar')) || qs(d, T('title-menu-bar')));
      if (tr && tr.height >= 24 && tr.height <= 64) ty = mr(tr.bottom > 0 ? tr.bottom : tr.height);
      const hr = rect(qs(d, '.agy-home') || qs(d, T('conversation-view')));
      if (hr && hr.width > 160 && hr.height > 160) {
        if (!lx && hr.left > 12 && hr.left < vw * 0.6) lx = mr(hr.left);
        if (hr.top >= 24 && hr.top <= 64) ty = mr(hr.top);
      }
      if (vw <= 820 && lx > 72) lx = 0;
      return {
        x: lx,
        y: ty,
        w: Math.max(120, vw - lx),
        h: Math.max(120, vh - ty)
      };
    }
    function ensureVeil(d) {
      if (!d?.body) return null;
      if (!veil || veil.ownerDocument !== d) {
        veil?.remove?.();
        veil = mkNode(d, 'div', 'ag-br-surge-veil', {
          id: 'ag-br-home-surge-veil',
          ...AH
        });
        if (isFn(veil.appendChild)) addAll(veil, ['core', 'ring is-a', 'ring is-b'].map(c => mkNode(d, 'div', 'ag-br-surge-' + c, AH)));
        if (veil.style) veil.style.display = 'none';
      }
      if (!veil.isConnected) d.body.appendChild(veil);
      const vw = Math.max(320, Number(root.innerWidth) || 1280),
        vh = Math.max(240, Number(root.innerHeight) || 800);
      return {
        vw,
        vh,
        clip: stageClip(d, vw, vh)
      };
    }
    function clear() {
      cAF(raf);
      raf = 0;
      anim = null;
      if (veil) {
        if (veil.style) veil.style.display = 'none';
        ra(veil, 'data-mode');
        ra(veil, 'data-active');
        ra(veil, 'data-surge-tier');
      }
      const d = docRef();
      if (d?.documentElement) ra(d.documentElement, 'data-ag-br-surge');
    }
    const finish = () => {
      const cb = anim?.cb;
      clear();
      cb?.();
      return false;
    };
    function step(nowMs) {
      if (!anim) return false;
      const d = docRef();
      if (blocked(d)) return finish();
      const t = clamp((nowMs - anim.t0) / anim.dur, 0, 1);
      return t >= 1 ? finish() : true;
    }
    function kick(rev, ox, oy, preset, opts) {
      const o = preset && typeof preset === 'object' ? preset : opts || {},
        pIn = typeof preset === 'string' ? preset : o.preset,
        d = docRef(),
        h = d?.documentElement,
        isDark = ga(h, 'data-ag-borealis-polarity') === 'dark';
      const pid = normalizePresetId(pIn || ga(h, 'data-ag-borealis-preset') || lastPreset);
      lastPreset = pid;
      const tier = getTier(d);
      if (blocked(d) || tier === 'performance') {
        o.onComplete?.();
        return false;
      }
      const dim = ensureVeil(d);
      if (!dim) {
        o.onComplete?.();
        return false;
      }
      const cl = lastClip = dim.clip,
        s = resolveStudio(pid, isDark ? 'dark' : 'light');
      const cx = fin(ox) ? ox : fin(o.x) ? o.x : cl.x + cl.w * 0.56,
        cy = fin(oy) ? oy : fin(o.y) ? o.y : cl.y + cl.h * 0.34;
      const lx = mr(clamp(cx - cl.x, 0, cl.w)),
        ly = mr(clamp(cy - cl.y, 0, cl.h));
      const maxR = Math.ceil(Math.hypot(Math.max(lx, cl.w - lx), Math.max(ly, cl.h - ly)) * 1.08);
      const cols = rev ? [s.fluid.leftArch, s.fluid.podiumColor, s.fluid.baseBg] : s.fluid.surgeM3E;
      const finalBg = o.finalBg || s.baseBg || (isDark ? '#0e111a' : '#faf9f7');
      const mode = rev ? 'return' : 'send';
      const defDur = tier === 'standard' ? 220 : rev ? 440 : 340;
      const dur = Math.max(120, Number(o.durationMs) || defDur);
      lastOrigin = {
        x: mr(cx),
        y: mr(cy)
      };
      triggers += 1;
      lastSurgeAt = Date.now();
      cAF(raf);
      raf = 0;
      const st = veil.style;
      if (st) {
        const sv = (k, v) => sp(veil, '--ag-surge-' + k, v);
        st.left = `${cl.x}px`;
        st.top = `${cl.y}px`;
        st.width = `${cl.w}px`;
        st.height = `${cl.h}px`;
        sv('x', `${lx}px`);
        sv('y', `${ly}px`);
        sv('d', `${Math.max(240, maxR * 2)}px`);
        sv('dur', `${dur}ms`);
        sv('c0', cols[0] || '#58C0F8');
        sv('c1', cols[1] || cols[0] || '#58C0F8');
        sv('bg', finalBg);
        st.display = 'block';
      }
      sa(veil, 'data-mode', mode);
      sa(veil, 'data-surge-tier', tier);
      ra(veil, 'data-active');
      sa(veil, 'data-active', '1');
      sa(h, 'data-ag-br-surge', mode);
      anim = {
        rev,
        mode,
        ox: cx,
        oy: cy,
        dim,
        t0: pnow(),
        dur,
        tier,
        cb: isFn(o.onComplete) ? o.onComplete : null
      };
      if (hasRaf()) {
        let first = rev;
        const tick = ts => {
          raf = 0;
          if (first && anim) {
            anim.t0 = ts;
            first = false;
          }
          if (step(ts)) raf = rAF(tick);
        };
        raf = rAF(tick);
      } else {
        clear();
        o.onComplete?.();
      }
      return true;
    }
    function playNavSlide(preset) {
      const d = docRef();
      lastPreset = normalizePresetId(preset || ga(d?.documentElement, 'data-ag-borealis-preset') || lastPreset);
      navSlideCount += 1;
      lastSurgeAt = Date.now();
      if (anim?.rev) clear();
      return getTier(d) !== 'performance' && !blocked(d);
    }
    return {
      triggerSendBreakthrough: (x, y, preset, opts) => kick(false, x, y, preset, opts),
      playReturnBloom: (preset, opts) => kick(true, opts?.x, opts?.y, preset, opts),
      playNavSlide,
      clear,
      isActive: () => Boolean(anim),
      getDebugState: () => ({
        active: Boolean(anim),
        mode: anim ? anim.rev ? 'return' : 'send' : null,
        engine: 'gpu-ceramic-veil',
        lastPreset,
        lastOrigin,
        lastClip,
        triggerCount: triggers,
        surgeCount: triggers,
        navSlideCount,
        lastSurgeAt,
        canvasMounted: false,
        veilMounted: Boolean(veil && veil.isConnected)
      }),
      destroy() {
        clear();
        veil?.remove?.();
        veil = null;
      }
    };
  }
  const RUN_ROW_SEL = `${T('conversation-row-sidebar')},.ag-prism-part-conv-row`;
  const RUN_IND_SEL = `[data-ag-sub-running="1"],[data-running="true"],[data-state="running"],[aria-busy="true"],.ag-br-status-slot[data-state="thinking"],.ag-br-status-slot[data-state="task"],.ag-br-status-slot[data-state="tool"],${Ts('status-loading-spinner', 'status-task-running', 'task-running-spinner')},.animate-spin`;
  function createGlanceRowController(doc, h = {}) {
    const wrap = mkNode(doc, 'div', 'ag-br-glance-row', {
        'data-testid': 'borealis-home-glance'
      }),
      grEl = mkNode(doc, 'span', 'ag-br-glance-greet', {
        'data-testid': 'borealis-home-glance-greet'
      }, '');
    const liveBtn = mkNode(doc, 'button', 'ag-br-glance-live-pill', {
        type: 'button',
        'data-testid': 'borealis-home-live-pill',
        'data-active': 'false'
      }),
      lTxt = mkNode(doc, 'span', 'ag-br-glance-live-txt', null, '');
    addAll(liveBtn, [mkNode(doc, 'span', 'ag-br-glance-dot', AH), lTxt]);
    liveBtn.hidden = true;
    addAll(wrap, [grEl, liveBtn]);
    let dead = false,
      iv = 0,
      lCnt = 0,
      hasFb = false,
      hasRx = false,
      tRow = null,
      lGr = '';
    const tod = hr => hr >= 5 && hr < 9 ? '早安' : hr >= 9 && hr < 12 ? '上午好' : hr >= 12 && hr < 14 ? '午间好' : hr >= 14 && hr < 18 ? '午后好' : hr >= 18 && hr < 23 ? '晚上好' : '夜深了';
    const readNm = () => {
      try {
        const pr = mods.userProfile?.getProfile?.(doc);
        if (pr) return pr.privacyHidden ? '' : pr.name ? tr(String(pr.name).replace(/@.*$/, '')).slice(0, 16) : '';
      } catch {}
      try {
        const m = tr(qs(doc, `${T('home-greeting')}:not(.ag-prism-hero-h1)`)?.textContent).match(/[，,]\s*([^\s？?!！。]{1,20})[？?!！。]?$/);
        if (m?.[1]) return m[1].slice(0, 16);
      } catch {}
      return '';
    };
    const probe = () => {
      let rxC = 0,
        rxRun = false,
        rxSw = false,
        rxAuth = false,
        fbC = 0;
      const cids = [],
        pushId = id => {
          const s = tr(id);
          if (s && !cids.includes(s)) cids.push(s);
        };
      try {
        const rs = mods.userProfile?.getSwarmLiveStats?.(doc);
        if (rs && typeof rs === 'object') {
          rxAuth = Boolean(rs.hasStore);
          const ids = Array.isArray(rs.activeIds) ? rs.activeIds : [];
          rxC = Math.max(0, +rs.activeCount || 0, ids.length);
          rxRun = Boolean(rs.hasRunning || rxC > 0);
          rxSw = rxC > 0 || rxRun && +rs.totalCount > 0;
          ids.forEach(pushId);
          if (rxRun && rs.cascadeId) pushId(rs.cascadeId);
        }
      } catch {}
      if (rxAuth && rxC === 0 && !rxRun) return {
        cnt: 0,
        fb: false,
        rx: false,
        pick: null
      };
      if (!rxAuth) try {
        const fb = root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc) || root.__agPrismHostEnhancer?._activeFiberSubagents;
        if (fb) {
          const fIds = Array.isArray(fb.activeRootIds) ? fb.activeRootIds : [];
          fbC = +fb.activeCount || fIds.length;
          fIds.forEach(pushId);
          if (fbC > 0 && fb.cascadeId) pushId(fb.cascadeId);
        }
      } catch {}
      const rows = Array.from(qsa(doc, RUN_ROW_SEL)).filter(r => r?.isConnected !== false && (r.matches?.(RUN_IND_SEL) || qs(r, RUN_IND_SEL)));
      const pan = Array.from(qsa(doc, `${T('running-items-panel')} ${T('running-row')}`)).filter(n => n?.isConnected !== false);
      let pick = null;
      for (const id of cids) {
        const esc = id.replace(/["\\]/g, '');
        pick = qs(doc, `[data-cascade-id="${esc}"],a[href*="/c/${esc}"]`);
        if (pick) break;
      }
      return {
        cnt: Math.max(rxC, fbC, rows.length, pan.length, rxRun ? 1 : 0),
        fb: rxSw || fbC > 0,
        rx: rxRun,
        pick: pick || rows[0] || pan[0] || null
      };
    };
    function sync() {
      if (dead) return;
      const nm = readNm(),
        gt = nm ? `${tod(new Date().getHours())}，${nm}` : `${tod(new Date().getHours())}，灵感在线`;
      if (gt !== lGr) {
        lGr = gt;
        grEl.textContent = gt;
      }
      const lv = probe();
      lCnt = lv.cnt;
      hasFb = lv.fb;
      hasRx = lv.rx;
      tRow = lv.pick;
      liveBtn.hidden = !(lCnt > 0);
      sa(liveBtn, 'data-active', lCnt > 0 ? 'true' : 'false');
      if (lCnt > 0) {
        const t = hasFb ? `Swarm · ${lCnt} 运行中 · 点我直达` : lCnt > 1 ? `${lCnt} 个任务运行中 · 点我直达` : '运行中 · 点我直达';
        if (lTxt.textContent !== t) lTxt.textContent = t;
      }
    }
    liveBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      root.__agBrAudio?.play?.('tap');
      const tg = (tRow?.isConnected !== false ? tRow : null) || probe().pick || qs(doc, T('toggle-aux-sidebar'));
      h.onJump?.(tg);
      if (tg) {
        try {
          (qs(tg, 'a,button') || tg).click?.();
        } catch {}
      }
    });
    sync();
    if (isFn(root.setInterval)) iv = root.setInterval(() => {
      if (!dead && !doc?.hidden && !h.isSuspended?.() && wrap.isConnected) sync();
    }, 4000);
    return {
      el: wrap,
      sync,
      getState: () => ({
        greet: lGr,
        liveCount: lCnt,
        hasFiber: hasFb,
        hasRedux: hasRx
      }),
      destroy() {
        dead = true;
        if (iv) {
          root.clearInterval?.(iv);
          iv = 0;
        }
        wrap.remove?.();
      }
    };
  }
  mods.homeHelpers = {
    u,
    PRESET_IDS,
    PRESET_SPECS,
    CLOCK_SHAPES,
    CLOCK_SHAPE_LABELS,
    SKIN_LIGHT_WHIP_RGB,
    normalizePresetId,
    normalizeClockShape,
    resolveStudio,
    createWingPianoController,
    createHomeSurgeController,
    createGlanceRowController
  };
  mods.homeSurge = mods.homeSurge || createHomeSurgeController();
  mods.createHomeStatsPopoversController = createHomeStatsPopoversController;
  root.__agPrismBorealisHomeSurge = mods.homeSurge;
  bindTpSurge();
})(typeof window !== 'undefined' ? window : globalThis);

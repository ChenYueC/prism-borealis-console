(function (root) {
  'use strict';

  if (!root) return;
  const PRESETS = new Set(['terracotta', 'porcelain', 'lilac_mint', 'deep_night']),
    P_POL = Object.freeze({
      terracotta: 'light',
      porcelain: 'light',
      lilac_mint: 'light',
      deep_night: 'dark'
    });
  const MOTIONS = new Set(['off', 'subtle', 'standard', 'ultra']),
    PERFS = new Set(['quality', 'balanced', 'performance', 'eco']),
    FPS_SET = new Set(['60', '120', '180', 'native']),
    OM_RE = /^(velvet3d|static)$/,
    nOm = o => {
      const v = isO(o) && Object.hasOwn(o, 'orbMode') && isS(o.orbMode) ? o.orbMode.trim() : '';
      return v === 'liquid2d' ? 'static' : OM_RE.test(v) ? v : '';
    };
  const TF_FONT = "'Google Sans Code', 'JetBrains Mono', 'Cascadia Code', Consolas, 'Microsoft YaHei UI', monospace";
  const TF_LH = 1.32,
    TF_PUB = ['__agTerminal', 'terminal', '__xterm', '_xterm', 'xterm'],
    DT = s => `[data-testid="${s}"]`;
  const BR = s => 'data-ag-borealis-' + s,
    B = s => 'data-ag-br-' + s,
    CS = s => 'data-ag-cs-' + s,
    AP = BR('polarity'),
    AR = BR('preset'),
    AM = BR('motion'),
    AH = BR('home-active'),
    AO = BR('orb-mode'),
    AV = B('view'),
    AF = B('vt-freeze'),
    AFp = B('fps'),
    AB = B('battery'),
    AT = CS('theme'),
    AVo = CS('theme-override'),
    ABl = CS('win-blur'),
    ACm = CS('motion'),
    APm = CS('perf-mode'),
    ACf = CS('fps'),
    ATf = CS('target-fps'),
    ACb = CS('battery'),
    CSS_ID = 'ag-prism-theme-pack-css',
    HCS = 'ag-prism-borealis-home-style',
    OWN = 'data-ag-prism-theme-pack-owned',
    H_OWN = 'data-ag-owned',
    HM = '.agy-home',
    BH = 'data-has-browser-hole',
    DBH = 'data-has-drawer-browser-hole',
    AGY_T = 'data-agy-theme',
    DTC = 'data-turn-content',
    LD = 'light',
    DK = 'dark',
    SVT = 'startViewTransition',
    FF = 'fontFamily',
    LH = 'lineHeight';
  const PR_KEY = 'ag_br_preset_v1',
    SB_TOP = `${DT('sidebar-split')}>div:first-child`,
    RPOP = '[data-radix-popper-content-wrapper]';
  const HM_HOST_SEL = `${SB_TOP},[data-main-content-header="true"],${DT('title-menu-bar')},.ag-br-status-tooltip`;
  const VT_FRZ_SEL = `${SB_TOP},${DT('conversation-list-sidebar')},${DT('pane-titlebar-toolbar')}`;
  const Z_HOME = 1,
    Z_SB = 2,
    Z_CV = 4,
    Z_CP = 8,
    Z_OV = 16,
    Z_ST = 32,
    Z_PL = 64,
    Z_ALL = 127;
  // One per-instance state record shared with the paired factory.
  const state = {};
  let U;
  let status = 'idle';
  state.dead = false;
  state.config = null;
  state.preset = 'terracotta';
  state.polarity = DK;
  state.mT = 'ultra';
  state.targetFps = '60';
  state.bSav = 'off';
  let ownPm = false;
  state.mOff = false;
  state.susp = false;
  let dSp = false;
  state.sUn = 0;
  state.aUnt = 0;
  state.pLk = null;
  state.pPr = null;
  state.pTm = 0;
  state.rT = 0;
  state.rTA = 0;
  state.pMask = 0;
  state.pFull = false;
  state.pIk = false;
  let ikRaf = 0;
  let ikAll = false;
  let fPend = false;
  let fRaf = 0;
  let fFace = null;
  let fLoad = false;
  let fDone = false;
  state.hadB = false;
  state.mB = 0;
  state.wT = 0;
  let tT = 0;
  let tfHook = false;
  let lastCss = '';
  let pSig = '';
  let lAs = '';
  let lIh = null;
  state.lCv = null;
  state.lVp = null;
  const St = Set,
    WM = WeakMap,
    WS = WeakSet,
    obs = new St(),
    lsns = [],
    fSc = new St(),
    pSc = new St(),
    ikSc = new St(),
    rt = {
      fullScans: 0,
      zonedScans: 0,
      fastFlushes: 0
    };
  const tO = new WM(),
    tA = new WM(),
    tS = new St(),
    tNg = new WS(),
    tNs = new St();
  state.actionOrb = null;
  state.picker = null;
  state.settings = null;
  state.masthead = null;
  state.workspace = null;
  state.home = null;
  state.prism = null;
  state.router = null;
  state.icons = null;
  state.statusIcons = null;
  state.account = null;
  state.attachments = null;
  state.conversation = null;
  state.audio = null;
  state.ambient = null;
  state.celebrate = null;
  state.dbgRun = null;
  let lastRun = false;
  state.transitioning = false;
  state.vT = 0;
  let vST = 0;
  let pVtS = null;
  const tp = (v, t) => typeof v === t,
    isS = v => tp(v, 'string'),
    isF = v => tp(v, 'function'),
    isN = v => tp(v, 'number'),
    isB = v => tp(v, 'boolean'),
    isO = v => !!(v && tp(v, 'object')),
    isA = Array.isArray,
    iC = n => !!(n && n.isConnected !== false),
    ga = (e, k) => e?.getAttribute?.(k),
    is1 = (e, k) => ga(e, k) === '1',
    isT = (e, k) => ga(e, k) === 'true',
    sa = (e, k, v) => ga(e, k) !== String(v) && e?.setAttribute?.(k, String(v)),
    ra = (e, k) => e?.removeAttribute?.(k),
    de = d => d?.documentElement,
    ge = (d, i) => d?.getElementById?.(i),
    PR = v => Promise.resolve(v);
  const run = f => {
      try {
        return f();
      } catch {}
    },
    clOf = (e, s) => e?.closest?.(s),
    mtOf = (e, s) => e?.matches?.(s),
    qsOf = (e, s) => e?.querySelector?.(s),
    qa = (e, s) => e?.querySelectorAll?.(s) || [],
    now = () => Date.now(),
    ct = t => t && root.clearTimeout?.(t),
    sT = (f, m) => root.setTimeout?.(f, m),
    hSt = () => isF(root.setTimeout),
    hRaf = () => isF(root.requestAnimationFrame),
    raf = f => hRaf() ? root.requestAnimationFrame(f) : 0,
    caf = id => id && isF(root.cancelAnimationFrame) && root.cancelAnimationFrame(id),
    gM = () => root.__agPrismBorealisModules,
    gBr = () => root.__agPrismBorealisAssetBridge,
    pe = n => n?.parentElement;
  const isGuard = () => state.transitioning || state.router?.isDragResizing?.();
  const emitEv = (doc, n, d) => {
    if (!isF(root.CustomEvent)) return;
    const o = d !== U ? {
      detail: d
    } : U;
    for (const t of [root, doc]) run(() => t?.dispatchEvent?.(new root.CustomEvent(n, o)));
  };
  function getPol(doc, cfg) {
    if (state.pLk && now() < state.pLk.until && (state.pLk.pol === LD || state.pLk.pol === DK)) return state.pLk.pol;
    const h = de(doc),
      b = doc?.body,
      o = ga(h, AVo);
    if (o === LD || o === DK) return o;
    const c = ga(h, AT);
    if (c === LD || c === DK) return c;
    const cl = `${h?.className || ''} ${b?.className || ''}`;
    if (/(?:^|\s)(?:theme-light|light-theme|light|vs)(?:\s|$)/.test(cl)) return LD;
    if (/(?:^|\s)(?:theme-dark|dark-theme|dark|vs-dark)(?:\s|$)/.test(cl)) return DK;
    const ah = ga(h, AGY_T),
      ab = ga(b, AGY_T);
    if (ah === LD || ah === DK) return ah;
    if (ab === LD || ab === DK) return ab;
    try {
      if (isF(root.getComputedStyle) && h) {
        const cs = String(root.getComputedStyle(h)?.colorScheme || '').toLowerCase();
        if (cs.includes(LD) && !cs.includes(DK)) return LD;
        if (cs.includes(DK) && !cs.includes(LD)) return DK;
      }
    } catch {}
    return cfg?.themeOverride === LD || cfg?.themeOverride === DK ? cfg.themeOverride : DK;
  }
  const lc = v => String(v ?? '').trim().toLowerCase();
  const iMAO = doc => {
    const h = de(doc);
    if (!h) return false;
    const bm = ga(h, AM),
      cm = ga(h, ACm),
      pm = ga(h, APm);
    return bm === 'off' || bm === 'reduced' || cm === 'off' || pm === 'performance';
  };
  const nmT = v => v === 'full' ? 'ultra' : v === 'reduced' ? 'subtle' : v;
  const normMotion = (raw, perf, doc) => {
    if (perf === true || perf === 'performance') return 'off';
    const s = nmT(lc(raw));
    if (MOTIONS.has(s)) return s;
    const h = de(doc);
    if (ga(h, APm) === 'performance') return 'off';
    const cm = lc(ga(h, ACm));
    if (MOTIONS.has(cm)) return cm;
    const bm = nmT(lc(ga(h, AM)));
    return MOTIONS.has(bm) ? bm : 'ultra';
  };
  const normFps = (r, d) => {
    const s = lc(r);
    if (FPS_SET.has(s)) return s;
    const h = de(d),
      a = lc(ga(h, AFp) || ga(h, ATf) || ga(h, ACf));
    return FPS_SET.has(a) ? a : '60';
  };
  const isOnB = v => v === true || v === 1 || /^(on|true|1)$/.test(lc(v)),
    isOffB = v => v === false || v === 0 || /^(off|false|0)$/.test(lc(v));
  const normBat = (r, d) => isOnB(r) ? 'on' : isOffB(r) ? 'off' : isOnB(ga(de(d), AB) || ga(de(d), ACb)) ? 'on' : 'off';
  const eME = (doc, tier) => emitEv(doc, 'ag-br:motion-change', {
    motionLevel: tier,
    effectiveMotion: tier,
    off: tier === 'off'
  });
  const isRed = () => state.susp || state.mOff,
    isDocRed = () => dSp || state.mOff,
    isHardRed = doc => state.mOff || iMAO(doc),
    isDocSusp = doc => state.mOff || iMAO(doc) || !!doc?.hidden,
    isSusp = doc => isDocSusp(doc) || is1(de(doc), ABl);
  const setHomeSh = (d, on) => {
    const el = ge(d, HCS);
    if (!el) return;
    const off = !on;
    try {
      if (el.disabled !== off) el.disabled = off;
    } catch {}
    try {
      if (el.sheet && el.sheet.disabled !== off) el.sheet.disabled = off;
    } catch {}
  };
  const isHV = h => {
    if (!iC(h)) return false;
    const ht = gM()?.homeTheater?.isHomeVis;
    if (isF(ht) ? !ht(h) : h.hidden || isT(h, 'aria-hidden') || h.style?.display === 'none') return false;
    if (isF(h.checkVisibility) && !h.checkVisibility({
      checkOpacity: false,
      checkVisibilityCSS: true
    })) return false;
    return true;
  };
  const inHm = d => isHV(qsOf(d, HM));
  const sRC = (d, hh, sh, soft) => {
    if (!d) return;
    const h = de(d),
      ih = hh ?? (hh === U ? inHm(d) : false);
    if (ih && ga(h, AV) === 'workspace') {
      sa(h, AV, 'home');
      if (!isGuard()) state.workspace?.syncRoute?.();
    }
    state.router?.syncSheets?.(d, ih, sh === true ? {
      set: true
    } : null);
    setHomeSh(d, ih);
    if (!soft || ih !== lIh || !ih && !iC(state.lCv)) {
      lIh = ih;
      try {
        for (const el of qa(d, HM_HOST_SEL)) {
          if (ih) sa(el, B('home'), '1');else ra(el, B('home'));
        }
      } catch {}
    }
  };
  const fixHV = d => {
    if (ga(de(d), AV) === 'workspace' && inHm(d)) sRC(d, true);
    qPS(d);
  };
  const aCs = (doc, st, css) => {
    if (!isS(css)) return;
    lastCss = css;
    if (state.router?.applySheets) {
      state.router.applySheets(doc, st, css);
      setHomeSh(doc, inHm(doc));
    } else if (st.textContent !== css) st.textContent = css;
  };
  const LIVE_RUN_SEL = `[${B('thinking-live')}="1"],[${CS('thought-streaming')}="1"],[data-op-thought-state="streaming"],[${CS('spark-streaming')}="1"],${DT('input-cancel-button')},[data-streaming="true"],[${B('status')}="running"]`;
  const isLiveRun = doc => !!(state.actionOrb?.hasActive?.() || qsOf(doc, LIVE_RUN_SEL) || gM()?.userProfile?.getSwarmLiveStats?.(doc)?.hasRunning);
  const effRun = doc => state.dbgRun !== null ? state.dbgRun : isLiveRun(doc);
  const sLR = (doc, force) => {
    if (state.dead || !doc) return false;
    const r = effRun(doc);
    if (force || r !== lastRun) {
      lastRun = r;
      run(() => state.ambient?.setRunning?.(r));
    }
    return r;
  };
  const sLv = doc => {
    if (state.dead || !doc) return;
    const r = effRun(doc),
      red = isHardRed(doc),
      h = de(doc),
      ih = ga(h, AV) !== 'workspace' && inHm(doc),
      bh = isT(h, BH) || isT(doc.body, BH);
    const ak = `${+ih}|${state.preset}|${state.polarity}|${state.mT}|${state.targetFps}|${state.bSav}|${+red}|${+r}|${+state.susp}|${+bh}`;
    lastRun = r;
    const c = {
      ...(state.config || {}),
      preset: state.preset,
      polarity: state.polarity,
      motionLevel: state.mT,
      targetFps: state.targetFps,
      batterySaver: state.bSav,
      reduced: red,
      running: r
    };
    if (ak !== lAs || !ih && (!iC(state.lCv) || state.lVp && !iC(state.lVp))) {
      lAs = ak;
      state.lCv = ih ? null : qsOf(doc, CV_ROOT);
      state.lVp = state.lCv ? qsOf(state.lCv, VP_S) : null;
      run(() => {
        state.ambient?.sync?.(c);
        state.ambient?.setRunning?.(r);
      });
    }
    run(() => state.celebrate?.sync?.(c));
  };
  function setPause(doc) {
    const nx = isSusp(doc),
      dnx = isDocSusp(doc),
      cf = nx !== state.susp,
      cd = dnx !== dSp;
    if (!cf && !cd) return;
    state.susp = nx;
    dSp = dnx;
    if (cf) {
      if (nx) state.actionOrb?.pause?.();else state.actionOrb?.resume?.();
      state.home?.setReducedMotion?.(nx);
      state.audio?.sync?.();
      for (const c of [state.home, state.prism, state.icons, state.account, state.conversation]) c?.setSuspended?.(nx);
      sLv(doc);
    }
    if (cd) for (const c of [state.statusIcons, state.masthead]) c?.setSuspended?.(dnx);
  }
  const setVfCss = (doc, on) => run(() => {
    let e = ge(doc, 'ag-br-vt-freeze-style');
    if (!e && on && isF(doc?.createElement)) {
      e = doc.createElement('style');
      e.id = 'ag-br-vt-freeze-style';
      e.textContent = 'button,a,svg,span{transition:none!important}';
      (doc.head || de(doc))?.appendChild?.(e);
    }
    if (e) e.disabled = !on;
  });
  const setVtFrz = (doc, on) => run(() => {
    const h = de(doc);
    if (h) {
      if (on) sa(h, AF, '1');else ra(h, AF);
    }
    for (const el of qa(doc, VT_FRZ_SEL)) {
      if (on) sa(el, AF, '1');else ra(el, AF);
    }
    setVfCss(doc, on);
  });
  function resumeVt(doc) {
    if (state.dead) return;
    ct(state.vT);
    state.vT = 0;
    state.transitioning = false;
    if (pVtS) {
      const fn = pVtS;
      pVtS = null;
      ct(vST);
      if (hSt()) vST = sT(() => {
        vST = 0;
        if (!state.dead && !state.transitioning) fn();else if (!state.dead && !pVtS) pVtS = fn;
      }, 0);else fn();
    }
    fixHV(doc);
  }
  let finishTransition = null;
  function aRv(origin, applyFn) {
    if (state.dead) return;
    const doc = root.document,
      h = de(doc);
    let applied = false,
      cleaned = false;
    const runApply = () => {
      if (applied) return;
      applied = true;
      const sv = doc && isF(doc[SVT]) ? doc[SVT] : null;
      if (sv) try {
        doc[SVT] = cb => {
          let p;
          try {
            p = PR(isF(cb) ? cb() : U);
          } catch (e) {
            p = Promise.reject(e).catch(() => {});
          }
          return {
            updateCallbackDone: p,
            finished: p,
            skipTransition() {}
          };
        };
      } catch {}
      try {
        return isF(applyFn) ? applyFn() : U;
      } catch {} finally {
        if (sv) try {
          doc[SVT] = sv;
        } catch {}
      }
    };
    if (!h || state.transitioning || isDocSusp(doc) || !isF(doc[SVT])) return runApply();
    const vw = Math.max(1, +root.innerWidth || 1280),
      vh = Math.max(1, +root.innerHeight || 800);
    let x = vw * .5,
      y = vh * .5;
    try {
      if (origin && isN(origin.clientX) && isN(origin.clientY) && (origin.clientX || origin.clientY)) {
        x = origin.clientX;
        y = origin.clientY;
      } else {
        const el = origin?.currentTarget || origin?.target || (isF(origin?.getBoundingClientRect) ? origin : null);
        if (isF(el?.getBoundingClientRect)) {
          const r = el.getBoundingClientRect();
          if (r && (r.width > 0 || r.height > 0)) {
            x = r.left + r.width * .5;
            y = r.top + r.height * .5;
          }
        } else if (origin && isN(origin.x) && isN(origin.y)) {
          x = origin.x;
          y = origin.y;
        }
      }
    } catch {}
    const maxR = Math.ceil(Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)));
    state.transitioning = true;
    setVtFrz(doc, true);
    emitEv(doc, 'ag-br:vt-pause');
    const cleanup = () => {
      if (cleaned || state.dead) return;
      cleaned = true;
      finishTransition?.();
      setVtFrz(doc, false);
      if (!applied) runApply();
      if (state.transitioning) {
        resumeVt(doc);
        emitEv(doc, 'ag-br:vt-resume');
      }
    };
    if (hSt()) state.vT = sT(cleanup, 2200);
    try {
      const vt = doc[SVT](() => new Promise(resolve => {
        if (state.dead || cleaned) return resolve();
        try {
          const sp = h.style?.setProperty?.bind(h.style);
          sp?.('--vt-x', `${Math.round(x)}px`);
          sp?.('--vt-y', `${Math.round(y)}px`);
          sp?.('--vt-r', `${maxR}px`);
        } catch {}
        let done = false,
          mObs = null,
          hardT = 0, settleTimer = 0;
        const finish = () => {
          if (done) return;
          done = true;
          ct(hardT);
          ct(settleTimer);
          if (finishTransition === finish) finishTransition = null;
          try {
            mObs?.disconnect?.();
          } catch {}
          mObs = null;
          resolve();
        };
        finishTransition = finish;
        if (hSt()) hardT = sT(finish, 150);
        const snap = () => `${ga(h, AP)}|${ga(h, AR)}|${ga(h, AT)}|${h.className || ''}`,
          before = snap();
        if (isF(root.MutationObserver)) try {
          mObs = new root.MutationObserver(() => {
            if (snap() !== before) finish();
          });
          mObs.observe(h, {
            attributes: true,
            attributeFilter: [AP, AR, AT, AVo, 'class']
          });
          if (doc.body) mObs.observe(doc.body, {
            attributes: true,
            attributeFilter: ['class', AGY_T]
          });
        } catch {}
        PR(runApply()).then(() => {
          if (done) return;
          if (snap() !== before || !hSt()) finish();
          else settleTimer = sT(finish, 32);
        }).catch(finish);
      }));
      PR(vt?.finished).then(cleanup, cleanup);
    } catch {
      runApply();
      cleanup();
    }
  }
  const OV_OPT = {
      glyphsOnly: true
    },
    STR_OPT = {
      glyphsOnly: true,
      turnLayout: true
    },
    ROUTE_HEADER = {
      headerOnly: true
    },
    syncSw = () => gM()?.syncTopbarSwarmPill?.();
  const syncMh = o => {
    if (state.masthead?.sync?.(state.polarity, dSp, o)?.swarmChanged) syncSw();
  };
  const sHS = (tp, pr, o) => {
    if (!state.home) return;
    if (state.home.syncStudio) return state.home.syncStudio(tp, pr, o);
    if (tp === DK) {
      state.home.setPreset?.(pr);
      state.home.setPolarity?.(tp);
    } else {
      state.home.setPolarity?.(tp);
      state.home.setPreset?.(pr);
    }
  };
  const fIk = doc => {
    ikRaf = 0;
    if (state.dead || !doc) {
      ikSc.clear();
      ikAll = false;
      return;
    }
    const all = ikAll,
      ls = all ? null : [...ikSc];
    ikSc.clear();
    ikAll = false;
    if (all || !ls?.length) {
      state.icons?.sync?.(state.polarity, null);
      return;
    }
    for (const s of ls) if (iC(s)) state.icons?.sync?.(state.polarity, s);
  };
  const qIk = (doc, sc) => {
    if (state.dead || !state.icons) return;
    if (!sc) ikAll = true;else if (!ikAll) for (const s of isA(sc) ? sc : [sc]) if (iC(s)) ikSc.add(s);
    if (ikRaf) return;
    if (hRaf()) ikRaf = raf(() => fIk(doc));else fIk(doc);
  };
  function scan(doc, mask = Z_ALL, sc = null, doIk = true) {
    if (state.dead || !doc) return;
    let liv = false;
    if (mask & Z_PL) {
      const np = getPol(doc, state.config);
      if (np !== state.polarity) {
        state.polarity = np;
        sa(de(doc), AP, np);
        mask = Z_ALL;
        sc = null;
        doIk = true;
      } else if (mask !== Z_ALL) mask &= ~Z_PL;
      if (mask & Z_PL) {
        const ps = state.susp;
        state.picker?.refreshPolarity?.(state.polarity);
        state.settings?.sync?.(state.polarity, state.config);
        setPause(doc);
        liv = state.susp !== ps;
      }
    }
    if (!mask) return;
    if (mask === Z_ALL) rt.fullScans += 1;else rt.zonedScans += 1;
    if (mask & (Z_PL | Z_CP | Z_ST)) state.prism?.sync?.(state.polarity, state.susp);
    const homeLeave = mask & Z_CV && (is1(de(doc), AH) || state.home?.isHomeVisible?.() || now() - root.__agPrismBorealisLastHomeActiveAt < 2500);
    if (mask & (Z_PL | Z_HOME | Z_SB) || homeLeave) {
      state.home?.setPolarity?.(state.polarity);
      state.home?.syncVisibility?.();
      sRC(doc);
    } else if (mask & (Z_CV | Z_ST)) sRC(doc, U, U, !(mask & Z_ST));
    if (mask & (Z_PL | Z_SB | Z_OV | Z_CV | Z_CP | Z_ST)) {
      const runIk = doIk || mask !== Z_CV,
        slIk = runIk && mask === Z_CV && state.router?.isStreamBurst?.(),
        putIk = t => {
          if (slIk) qIk(doc, t);else if (runIk) state.icons?.sync?.(state.polarity, t);
        };
      if (mask === Z_ALL || !sc) {
        if (mask & Z_SB) state.router?.tagHotHost?.(mask === Z_ALL ? doc : qsOf(doc, SCL) || doc);
        putIk(null);
      } else if (isA(sc)) {
        const st = new Set(sc);
        for (const s of st) {
          if (!iC(s)) continue;
          let p = pe(s);
          while (p && !st.has(p)) p = pe(p);
          if (!p) {
            if (mask & Z_SB) state.router?.tagHotHost?.(s);
            putIk(s);
          }
        }
      } else {
        const t0 = iC(sc) ? sc : null;
        if (mask & Z_SB) state.router?.tagHotHost?.(t0 || qsOf(doc, SCL) || doc);
        putIk(t0);
      }
    }
    if (mask & (Z_PL | Z_SB | Z_OV)) state.statusIcons?.sync?.(state.polarity, dSp, mask === Z_OV);
    if (mask & (Z_PL | Z_ST)) state.account?.sync?.(state.polarity, state.susp);
    if (mask & (Z_PL | Z_CP | Z_HOME) || mask & Z_CV && state.actionOrb?.hasActive?.()) state.actionOrb?.syncDom?.();
    if (mask & (Z_PL | Z_CP)) state.attachments?.sync?.();
    if (mask & (Z_PL | Z_CV)) {
      state.workspace?.sync?.();
      state.conversation?.sync?.(state.polarity, state.susp);
      if (!liv) sLv(doc);
    } else if (mask & (Z_CP | Z_OV)) sLR(doc);
    if (mask & (Z_PL | Z_OV | Z_CV)) syncMh(!(mask & (Z_PL | Z_CV)) ? OV_OPT : !(mask & Z_PL) && state.router?.isStreamBurst?.() ? sc ? {
      ...STR_OPT,
      scopes: isA(sc) ? sc : [sc]
    } : STR_OPT : U);
    if (mask === Z_ALL) sTF(doc);
  }
  function fFa(doc) {
    fPend = false;
    fRaf = 0;
    if (state.dead || !doc) {
      fSc.clear();
      return;
    }
    const scs = new Set(fSc);
    fSc.clear();
    if (state.transitioning || now() < state.aUnt || state.router?.isDragResizing?.()) {
      for (const sc of scs) if (iC(sc)) sSc(doc, zoneOf(sc, doc) || Z_SB, sc);
      return;
    }
    rt.fastFlushes += 1;
    let m = 0;
    for (const sc of scs) {
      if (!iC(sc)) continue;
      let p = pe(sc);
      while (p && !scs.has(p)) p = pe(p);
      if (!p) {
        state.router?.tagHotHost?.(sc);
        state.icons?.sync?.(state.polarity, sc);
      }
      if (clOf(sc, S_OV) || clOf(sc, DT('aux-pane-split'))) {
        m |= Z_OV;
        if (mtOf(sc, S_CP) || qsOf(sc, CP_IN)) m |= Z_CP;
      } else if (!clOf(sc, S_MENU) && clOf(sc, S_SB)) m |= Z_SB;
    }
    if (m & Z_CP) {
      state.prism?.sync?.(state.polarity, state.susp);
      state.actionOrb?.syncDom?.();
    }
    if (m & Z_OV) syncMh(OV_OPT);
    if (m & (Z_OV | Z_CP)) sLR(doc);
    if (m & Z_SB) {
      let allCl = true;
      for (const sc of scs) if (iC(sc) && !clOf(sc, SCL)) {
        allCl = false;
        break;
      }
      state.statusIcons?.sync?.(state.polarity, dSp, false, allCl);
    }
  }
  function sFa(doc, sc) {
    if (state.dead || !sc) return;
    if (now() < state.aUnt) {
      sSc(doc, zoneOf(sc, doc) || Z_SB, sc);
      return;
    }
    fSc.add(sc);
    if (fPend) return;
    fPend = true;
    const fn = () => fFa(doc);
    if (hRaf()) fRaf = raf(fn);else PR().then(fn);
  }
  const SCL = DT('conversation-list-sidebar'),
    S_ST = `${DT('settings-main-scroller')},${DT('settings-sidebar')},[role="dialog"],[role="alertdialog"]`;
  const S_OV = `${DT('overview-panel')},[data-ag-cs-overview-shell="1"],.animate-overview-panel,[data-side-panel-body]`;
  const S_MENU = '[data-base-ui-portal],[role="menu"],[data-radix-menu-content],[data-testid*="context-menu"],.ag-cs-ctx-menu,.ag-prism-part-popup';
  const S_SB = `${SB_TOP},${SCL},${DT('title-menu-bar')},.ag-prism-partitions-root,[data-hover-card-popup],${RPOP}`;
  const S_POP = `${S_MENU},[role="tooltip"],${RPOP}`,
    CP_IN = `#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],${DT('subagent-tab-composer')},#antigravity\\.agentSidePanelInputBox`;
  const S_CP = `${DT('agent-input-box')},.surface-composer,${DT('model-selector-trigger')},${CP_IN}`;
  const CV_ROOT = DT('conversation-view'),
    VP_S = DT('autoscroll-viewport'),
    PS = HM + ',' + CV_ROOT,
    S_CV = `${CV_ROOT},${VP_S},${DT('subagent-tab-conversation')},${DT('side-question-tab-conversation')}`,
    Q_LAY = `${DT('pending-user-messages')},${DT('queued-messages-card')}`;
  const IG = `[${H_OWN}="1"],[${OWN}="1"],[data-testid*="overlay-scrollbar"]`,
    SC_SEL = `${S_OV},${S_SB},${S_CV},${S_CP},${S_ST}`,
    IK_SEL = 'button,svg,a,[role="menuitem"],[role="tab"],[data-testid^="settings-nav-item-"]';
  function zoneOf(el, doc) {
    if (!el || el.nodeType !== 1) return 0;
    if (el === de(doc)) return Z_PL | Z_HOME | Z_ST;
    if (el === doc?.body) return 0;
    const cl = isF(el.closest) ? el.closest.bind(el) : null;
    if (!cl) return Z_ALL;
    if (cl(S_ST)) return Z_ST;
    if (cl(S_CP)) return Z_CP;
    if (cl(HM)) return Z_HOME | Z_CP;
    if (cl(S_CV)) return Z_CV;
    if (cl(S_OV)) return Z_OV;
    if (cl(S_SB)) return Z_SB;
    if (cl(DT('aux-pane-split'))) return Z_OV;
    return cl(DT('sidebar-split')) ? Z_SB : 0;
  }
  function sSc(doc, mask = Z_ALL, sc = null, ik = true) {
    if (state.dead) return;
    state.pMask |= mask || Z_ALL;
    if (ik || mask !== Z_CV) state.pIk = true;
    if (mask === Z_ALL || !sc) {
      state.pFull = true;
      pSc.clear();
    } else if (!state.pFull) for (const s of isA(sc) ? sc : [sc]) {
      if (pSc.has(s)) continue;
      if (pSc.size >= 12) {
        state.pFull = true;
        pSc.clear();
        break;
      }
      pSc.add(s);
    }
    qPS(doc);
  }
  function qPS(doc) {
    if (state.dead || !state.pMask || isGuard()) return;
    const rD = () => state.pMask & (Z_PL | Z_HOME) ? 0 : Math.max(0, state.aUnt - now()),
      arm = w => {
        state.rTA = now() + w;
        state.rT = sT(run, w);
      },
      run = () => {
        state.rT = state.rTA = 0;
        if (state.dead || isGuard()) return;
        const rem = rD();
        if (rem > 0 && hSt()) {
          arm(Math.min(260, rem + 16));
          return;
        }
        const m = state.pMask,
          sr = state.pFull ? null : [...pSc],
          doIk = state.pIk;
        state.pMask = 0;
        state.pFull = false;
        state.pIk = false;
        pSc.clear();
        if (m) scan(doc, m, sr?.length ? sr : null, doIk);
      };
    if (!hSt()) {
      run();
      return;
    }
    const rem = rD(),
      urg = state.pMask & (Z_PL | Z_HOME),
      w = state.router?.isStreamBurst?.() && !(urg || state.pMask & Z_ST) ? 160 : rem > 0 ? Math.min(260, rem + 16) : state.rT && urg && state.rTA - now() > 16 ? 0 : 80;
    if (state.rT) {
      if (now() + w + 16 >= state.rTA) return;
      ct(state.rT);
      state.rT = 0;
    }
    arm(w);
  }
  const readPr = () => run(() => {
    const sv = root.localStorage?.getItem?.(PR_KEY);
    return PRESETS.has(sv) ? sv : '';
  }) || '';
  const savePr = p => PRESETS.has(p) && wLs(PR_KEY, p);
  const patchSet = e => !!(isF(root.__agPrismSetting) && run(() => (root.__agPrismSetting(JSON.stringify({
    action: 'patch-batch',
    entries: e
  })), true)));
  const PF_TB = [['orbSkin', 'borealis:v4:skin', /^(classic|aurora|mint_sky|amber_gold)$/], ['homeClockShape', 'borealis:v4:home-clock-shape', /^(Cookie7Sided|Clover4Leaf|Square)$/], ['homeClockMode', 'borealis:v4:home-clock-mode', /^(digital|analog)$/], ['mastheadClockMode', 'ag_br_masthead_clock_mode_v1', /^(analog|stacked)$/], ['readingScale', 'borealis:v4:reading-scale', /^(90|100|110|120)$/]];
  const rdBp = c => {
    const a = isO(c?.themePrefs?.borealis) ? c.themePrefs.borealis : null,
      b = isO(c?.currentThemePrefs) ? c.currentThemePrefs : null;
    return a && b ? {
      ...a,
      ...b
    } : b || a;
  };
  const wLs = (k, v) => run(() => root.localStorage?.setItem?.(k, String(v)));
  const pBP = p => {
    if (!isO(p)) return false;
    const sp = root.__agPrismThemePackSetPref;
    if (isF(sp)) return run(() => (sp('borealis', p), true)) || false;
    return patchSet({
      ...(isB(p.soundEnabled) ? {
        soundEnabled: p.soundEnabled
      } : {}),
      themePrefs: {
        borealis: p
      }
    });
  };
  const pfKey = c => run(() => JSON.stringify([isB(c?.soundEnabled) ? c.soundEnabled : null, rdBp(c)])) || '';
  function hyPf(d, c) {
    const bp = rdBp(c),
      h = de(d);
    if (bp) {
      for (const [k, lk, re] of PF_TB) {
        const v = bp[k];
        if ((isS(v) || isN(v)) && re.test(String(v))) wLs(lk, v);
      }
      const om = nOm(bp);
      if (om) {
        wLs('borealis:v4:orb-mode', om);
        sa(h, AO, om);
      }
      const lm = nmT(lc(bp.lastMotion));
      if (lm === 'subtle' || lm === 'standard' || lm === 'ultra') {
        root.__agBrLastMotion = lm;
        wLs('ag-br-last-motion', lm);
      }
    }
    const s = isB(bp?.soundEnabled) ? bp.soundEnabled : isB(c?.soundEnabled) ? c.soundEnabled : null;
    if (s !== null) {
      wLs('ag-br-ceramic-audio', s ? 'on' : 'off');
      sa(h, B('audio'), s ? 'on' : 'off');
    }
    return bp;
  }
  function loadFont() {
    if (state.dead || fDone || fLoad) return;
    const br = gBr(),
      FC = root.FontFace,
      fs = root.document?.fonts;
    if (!isF(br?.loadAssetObjectUrl) || !isF(FC) || !fs?.add) return;
    fLoad = true;
    PR(br.loadAssetObjectUrl('google-sans-flex-latin-full-normal.woff2', 'borealis')).then(u => !u || state.dead ? null : new FC('Google Sans Flex', `url("${u}")`, {
      weight: '100 1000',
      style: 'normal',
      display: 'swap'
    }).load().then(ld => {
      if (!state.dead) {
        fs.add(ld);
        fFace = ld;
        fDone = true;
      }
    })).catch(() => {}).finally(() => {
      fLoad = false;
    });
  }
  function sPD(doc, np, tp, sp) {
    state.preset = np;
    state.polarity = tp;
    if (isO(state.config)) state.config = {
      ...state.config,
      borealisHomePreset: np,
      ...(sp ? {
        themeOverride: tp
      } : {})
    };
    const h = de(doc);
    sa(h, AR, np);
    if (sp) sa(h, AP, tp);
    sHS(tp, np);
    state.settings?.sync?.(tp, state.config);
    state.picker?.refreshPolarity?.(tp);
  }
  function sPH(doc, tp) {
    if (state.dead) return;
    for (const c of [state.prism, state.account, state.conversation]) c?.sync?.(tp, state.susp);
    for (const c of [state.statusIcons, state.masthead]) c?.sync?.(tp, dSp);
    state.icons?.sync?.(tp);
    state.actionOrb?.syncDom?.();
    sLv(doc);
  }
  function cPV(doc, np, tp, sp, df) {
    if (state.dead) return;
    sPD(doc, np, tp, sp);
    if (df) {
      pVtS = () => sPH(doc, state.polarity);
      ct(vST);
      if (hSt()) vST = sT(() => {
        vST = 0;
        if (!state.dead && pVtS) {
          const fn = pVtS;
          pVtS = null;
          fn();
        }
      }, 1200);
      return;
    }
    pVtS = null;
    ct(vST);
    vST = 0;
    sPH(doc, tp);
  }
  function aPr(doc, np, m = null) {
    if (state.dead || !PRESETS.has(np)) return false;
    savePr(np);
    const sp = m?.syncPolarity === true,
      tp = sp ? P_POL[np] || state.polarity : state.polarity,
      tt = root.__agPrismToggleTheme;
    ct(state.pTm);
    state.pTm = 0;
    state.pPr = null;
    if (sp) {
      state.pLk = {
        pol: tp,
        preset: np,
        until: now() + 1400
      };
      state.sUn = now() + 700;
      patchSet({
        borealisHomePreset: np,
        themeOverride: tp
      });
      if (isF(tt)) {
        if (isF(doc?.[SVT])) {
          state.pPr = {
            np,
            tp
          };
          if (hSt()) state.pTm = sT(() => {
            state.pTm = 0;
            if (!state.dead && state.pPr) {
              const q = state.pPr;
              state.pPr = null;
              cPV(doc, q.np, q.tp, true);
            }
          }, 60);
          try {
            tt(tp, m?.originX, m?.originY);
          } catch {}
          return true;
        }
        cPV(doc, np, tp, true);
        try {
          tt(tp, m?.originX, m?.originY);
        } catch {}
        return true;
      }
    }
    cPV(doc, np, tp, sp);
    if (!sp) patchSet({
      borealisHomePreset: np
    });
    return true;
  }
  const uTF = cfg => {
    const v = lc(cfg?.terminalFont || 'default');
    return !v || v === 'default';
  };
  const iXO = (o, xEl) => isO(o) && (() => {
    try {
      return !!(o.options && isF(o.resize) && isF(o.refresh) && o.element && (!xEl || o.element === xEl));
    } catch {
      return false;
    }
  })();
  const fXE = x => {
    const p = o => iXO(o, x) ? o : isO(o) && iXO(o.current, x) ? o.current : null;
    for (let c = x, u = 0; c && u < 5; u++, c = pe(c)) for (const k of TF_PUB) {
      let v;
      try {
        v = p(c[k]);
      } catch {
        continue;
      }
      if (v) return v;
    }
    for (let el = x, u = 0; el && u < 4; u++, el = pe(el)) {
      let f = null;
      try {
        const k = Object.keys(el).find(n => n.startsWith('__reactFiber$') || n.startsWith('__reactInternalInstance$'));
        if (k) f = el[k];
      } catch {}
      for (let d = 0; f && d < 12; d++, f = f.return) {
        try {
          let v = p(f.stateNode) || p(f.ref) || p(f.memoizedProps?.terminal) || p(f.memoizedProps?.xterm);
          if (v) return v;
          for (let h = f.memoizedState, s = 0; h && s < 12; s++, h = h.next) if (v = p(h.memoizedState)) return v;
        } catch {
          break;
        }
      }
    }
    return null;
  };
  const sTN = (e, r) => {
    if (!e || e.done) return;
    e.done = true;
    tNs.delete(e);
    try {
      caf(e.id);
    } catch {}
    if (e.tid) ct(e.tid);
    if (e.host) {
      if (r && e.mod) try {
        if (e.host.style?.width === 'calc(100% - 1px)') e.host.style.width = e.pw;
      } catch {}
      tNg.delete(e.host);
    }
  };
  const nTR = t => {
    const h = pe(t?.element);
    if (!h?.style || tNg.has(h) || !hRaf()) return;
    tNg.add(h);
    const e = {
      id: 0,
      tid: 0,
      host: h,
      pw: h.style.width || '',
      mod: false,
      done: false
    };
    tNs.add(e);
    if (hSt()) {
      e.tid = sT(() => {
        e.tid = 0;
        sTN(e, true);
      }, 120);
      e.tid?.unref?.();
    }
    try {
      e.id = raf(() => {
        if (e.done) return;
        try {
          h.style.width = 'calc(100% - 1px)';
          e.mod = true;
        } catch {
          sTN(e, false);
          return;
        }
        try {
          e.id = raf(() => sTN(e, true));
        } catch {
          sTN(e, true);
        }
      });
    } catch {
      sTN(e, false);
    }
  };
  function cXT(d) {
    const o = [],
      s = new Set(),
      a = t => {
        if (iXO(t) && iC(t.element) && !s.has(t)) {
          s.add(t);
          o.push(t);
        }
      };
    try {
      const g = root.__agXtermInstances;
      if (g) for (const t of isA(g) ? g : [...g]) a(t);
    } catch {}
    for (const e of qa(d, '.xterm')) a(fXE(e));
    for (const t of [...tS]) if (!iC(t.element)) {
      tS.delete(t);
      tO.delete(t);
      tA.delete(t);
    }
    return o;
  }
  function rTF() {
    tT = ct(tT) || 0;
    for (const t of [...tS]) {
      const o = tO.get(t),
        p = tA.get(t),
        op = t?.options;
      tS.delete(t);
      tO.delete(t);
      tA.delete(t);
      if (!o || !op || !iC(t.element)) continue;
      try {
        let c = 0;
        if ((!p || op[FF] === p[FF]) && op[FF] !== o[FF]) {
          op[FF] = o[FF];
          c = 1;
        }
        if (!p || op[LH] === p[LH]) {
          if (o[LH] === U) {
            if (op[LH] !== U) {
              delete op[LH];
              c = 1;
            }
          } else if (op[LH] !== o[LH]) {
            op[LH] = o[LH];
            c = 1;
          }
        }
        if (c) nTR(t);
      } catch {}
    }
  }
  function sTF(d) {
    if (state.dead || !d) return;
    if (!uTF(state.config)) return rTF();
    if (!tfHook && d.fonts?.ready?.then) {
      tfHook = true;
      PR(d.fonts.ready).then(() => {
        if (!state.dead && uTF(state.config)) sTF(d);
      }).catch(() => {});
    }
    for (const t of cXT(d)) {
      const op = t.options;
      if (!tO.has(t)) {
        let ff = 'monospace',
          lh;
        try {
          ff = isS(op[FF]) && op[FF] ? op[FF] : 'monospace';
          lh = op[LH];
        } catch {}
        tO.set(t, {
          [FF]: ff,
          [LH]: lh
        });
      }
      tS.add(t);
      try {
        if (tA.get(t) && op[FF] === TF_FONT && op[LH] === TF_LH) continue;
        op[FF] = TF_FONT;
        op[LH] = TF_LH;
        tA.set(t, {
          [FF]: TF_FONT,
          [LH]: TF_LH
        });
        nTR(t);
      } catch {}
    }
  }
  function schedTf(d) {
    if (state.dead || tT || !d) return;
    if (!hSt()) return sTF(d);
    tT = sT(() => {
      tT = 0;
      if (!state.dead) sTF(d);
    }, 50);
    tT?.unref?.();
  }
  const {
    iSb
  } = root.__agPrismBorealisModules.createClientBindingsUnit({
    root,
    MOTIONS,
    nOm,
    B,
    CS,
    AP,
    AM,
    AH,
    AF,
    AFp,
    AB,
    AT,
    AVo,
    ABl,
    ACm,
    APm,
    ACf,
    ATf,
    ACb,
    HM,
    BH,
    DBH,
    AGY_T,
    DTC,
    LD,
    DK,
    Z_HOME,
    Z_SB,
    Z_CV,
    Z_CP,
    Z_OV,
    Z_ST,
    Z_PL,
    U,
    obs,
    lsns,
    pSc,
    isF,
    isO,
    ga,
    is1,
    sa,
    de,
    run,
    clOf,
    mtOf,
    qsOf,
    now,
    ct,
    sT,
    gM,
    isGuard,
    getPol,
    lc,
    iMAO,
    normMotion,
    normFps,
    normBat,
    eME,
    isRed,
    isDocRed,
    isHardRed,
    setHomeSh,
    sRC,
    fixHV,
    sLR,
    sLv,
    setPause,
    resumeVt,
    ROUTE_HEADER,
    syncSw,
    syncMh,
    scan,
    sFa,
    SCL,
    S_ST,
    S_OV,
    S_MENU,
    S_SB,
    S_POP,
    CP_IN,
    S_CP,
    CV_ROOT,
    VP_S,
    PS,
    S_CV,
    Q_LAY,
    IG,
    SC_SEL,
    IK_SEL,
    zoneOf,
    sSc,
    readPr,
    patchSet,
    rdBp,
    pBP,
    cPV,
    aPr,
    uTF,
    schedTf
  }, state);
  function sync(cfg = {}) {
    if (state.dead) return {
      ok: false,
      status: 'destroyed'
    };
    const doc = root.document,
      h = de(doc);
    if (state.pLk && (now() >= state.pLk.until || cfg.themeOverride && (cfg.themeOverride === state.pLk.pol || now() >= state.sUn && (cfg.themeOverride === LD || cfg.themeOverride === DK)))) state.pLk = null;
    const initPol = getPol(doc, cfg);
    let pr = PRESETS.has(cfg.borealisHomePreset) ? cfg.borealisHomePreset : readPr() || state.preset || (initPol === DK ? 'deep_night' : 'terracotta');
    if (state.pLk && now() < state.pLk.until && state.pLk.preset && cfg.themeOverride && cfg.themeOverride !== state.pLk.pol) pr = state.pLk.preset;
    if (!h) return {
      ok: false,
      status: 'no-document'
    };
    let st = ge(doc, CSS_ID);
    const pT0 = state.mT,
      fM = status === 'idle',
      tier = normMotion(cfg.motionLevel, cfg.performanceMode, doc),
      fps = normFps(cfg.targetFps, doc),
      bat = normBat(cfg.batterySaver, doc),
      pmRaw = lc(cfg.performanceMode),
      pm = PERFS.has(pmRaw) ? pmRaw : '',
      npf = pfKey(cfg);
    if (!fM && cfg.cssText && (cfg.cssText === lastCss || cfg.cssText === st?.textContent) && pr === state.preset && initPol === state.polarity && tier === state.mT && fps === state.targetFps && bat === state.bSav && state.susp === isSusp(doc) && dSp === isDocSusp(doc) && [['data-ag-theme-id', 'borealis'], [AP, state.polarity], [AR, pr], [AM, tier], [AFp, fps], [AB, bat]].every(([k, v]) => ga(h, k) === v) && (!pm || ga(h, APm) === pm) && npf === pSig && 'themeOverride,language,performanceMode,terminalFont,targetFps,batterySaver'.split(',').every(k => cfg[k] === state.config[k])) return {
      ok: true,
      status,
      preset: state.preset,
      polarity: state.polarity,
      motionLevel: tier,
      targetFps: fps,
      batterySaver: bat
    };
    if (fM || pr !== state.preset) savePr(pr);
    state.preset = pr;
    state.mT = tier;
    state.targetFps = fps;
    state.bSav = bat;
    pSig = npf;
    if (pm) {
      if (ga(h, APm) == null) ownPm = true;
      sa(h, APm, pm);
    }
    sa(h, 'data-ag-theme-id', 'borealis');
    sa(h, AR, pr);
    sa(h, AP, initPol);
    sa(h, AM, state.mT);
    sa(h, AFp, state.targetFps);
    sa(h, AB, state.bSav);
    state.mOff = tier === 'off' || iMAO(doc);
    const bp = hyPf(doc, cfg);
    state.config = {
      ...cfg,
      borealisHomePreset: pr,
      motionLevel: tier,
      targetFps: fps,
      batterySaver: bat,
      ...(bp ? {
        themePrefs: {
          ...(isO(cfg.themePrefs) ? cfg.themePrefs : {}),
          borealis: bp
        }
      } : {})
    };
    if (!st) {
      st = doc.createElement('style');
      st.id = CSS_ID;
      sa(st, OWN, '1');
      (doc.head || h).appendChild(st);
    }
    if (!state.router && isF(gM()?.createBusRouter)) state.router = gM().createBusRouter(doc, {
      onRouteTransitionStart: ms => {
        state.aUnt = Math.max(state.aUnt, now() + ms);
      }
    });
    const bm = gM();
    if (bm && state.router) {
      bm.warmSheet = (k, ms, retries) => state.router?.warmSheet?.(k, ms, retries);
      bm.reclaimSheet = (k, delayMs, retries) => state.router?.scheduleReclaim?.(k, delayMs, retries);
    }
    aCs(doc, st, cfg.cssText ?? root.__agPrismBorealisCss);
    state.polarity = initPol;
    if (!fM && state.mT !== pT0) eME(doc, state.mT);
    root.__agBrAnchorReveal = aRv;
    loadFont();
    iSb(doc);
    state.router?.tagHotHost?.(doc);
    state.audio?.sync?.(state.config);
    sRC(doc);
    sHS(state.polarity, pr, {
      isInit: fM,
      preserveSkin: true,
      orbSkin: bp?.orbSkin
    });
    const om = nOm(bp);
    if (om) state.home?.setOrbMode?.(om, {
      persist: false
    });
    if (state.transitioning && !fM) sSc(doc);else scan(doc);
    status = 'mounted';
    return {
      ok: true,
      status,
      preset: pr,
      polarity: state.polarity,
      motionLevel: state.mT,
      targetFps: state.targetFps,
      batterySaver: state.bSav
    };
  }
  const gd = x => x?.getDebugState?.() || null;
  const getDebugState = () => ({
    destroyed: state.dead,
    status,
    preset: state.preset,
    polarity: state.polarity,
    motionLevel: state.mT,
    targetFps: state.targetFps,
    batterySaver: state.bSav,
    suspended: state.susp,
    docSuspended: dSp,
    pendingFrames: +fPend,
    activeObservers: obs.size,
    activeListeners: lsns.length,
    routeTelemetry: {
      ...rt
    },
    assets: gBr()?.getStats?.() || {
      cached: 0,
      pending: 0
    },
    actionOrb: state.actionOrb?.getStateSummary?.() || null,
    modelPicker: gd(state.picker),
    home: gd(state.home),
    prismCompat: gd(state.prism),
    iconKit: gd(state.icons),
    iconsStatus: gd(state.statusIcons),
    accountHero: gd(state.account),
    quickSettings: gd(state.settings),
    sessionMasthead: gd(state.masthead),
    composerAttachments: gd(state.attachments),
    workspaceFx: gd(state.workspace),
    conversationFx: gd(state.conversation),
    ceramicAudio: gd(state.audio),
    ambientStage: state.ambient?.getState?.() || null,
    celebrateFx: state.celebrate?.getState?.() || null
  });
  function destroy() {
    if (state.dead) return;
    state.dead = true;
    finishTransition?.();
    status = 'destroyed';
    state.dbgRun = null;
    lastRun = false;
    for (const t of [state.rT, state.pTm, state.vT, vST, tT]) ct(t);
    state.rT = state.rTA = state.pTm = state.vT = vST = tT = 0;
    pVtS = null;
    state.transitioning = false;
    rTF();
    tfHook = false;
    state.pPr = null;
    state.pLk = null;
    if (state.wT) {
      root.clearInterval?.(state.wT);
      state.wT = 0;
    }
    try {
      caf(fRaf);
      caf(ikRaf);
    } catch {}
    fRaf = ikRaf = state.pMask = 0;
    ikAll = state.pFull = state.pIk = fPend = false;
    ikSc.clear();
    pSc.clear();
    fSc.clear();
    lastCss = '';
    pSig = '';
    lAs = '';
    lIh = state.lCv = state.lVp = null;
    for (const o of obs) o.disconnect?.();
    obs.clear();
    for (const [tg, nm, fn, op] of lsns) tg.removeEventListener?.(nm, fn, op);
    lsns.length = 0;
    for (const c of [state.actionOrb, state.picker, state.workspace, state.attachments, state.conversation, state.home, state.statusIcons, state.icons, state.account, state.prism, state.router, state.settings, state.masthead, state.audio, state.ambient, state.celebrate]) try {
      c?.destroy?.();
    } catch {}
    try {
      gM()?.stepMorph?.destroy?.();
    } catch {}
    const bm = gM();
    if (bm) {
      delete bm.warmSheet;
      delete bm.reclaimSheet;
    }
    state.actionOrb = state.picker = state.workspace = state.attachments = state.conversation = state.home = state.statusIcons = state.icons = state.account = state.prism = state.router = state.settings = state.masthead = state.audio = state.ambient = state.celebrate = null;
    const doc = root.document;
    if (fFace && doc?.fonts?.delete) try {
      doc.fonts.delete(fFace);
    } catch {}
    fFace = null;
    fDone = fLoad = false;
    gBr()?.revokeAll?.();
    for (const id of [CSS_ID, 'ag-br-vt-freeze-style']) ge(doc, id)?.remove?.();
    const clA = [B('home'), B('rail'), AF, B('focused'), BR('focused'), B('ai-beat')];
    try {
      for (const n of qa(doc, `[${OWN}="1"]`)) n.remove?.();
      for (const n of qa(doc, clA.map(a => `[${a}]`).join(','))) for (const a of clA) ra(n, a);
    } catch {}
    const h = de(doc);
    ra(h, 'data-ag-theme-id');
    if (ownPm) {
      ra(h, APm);
      ownPm = false;
    }
    try {
      h?.classList?.remove?.('ag-th-sw');
      for (const p of ['--vt-x', '--vt-y', '--vt-r']) h?.style?.removeProperty?.(p);
    } catch {}
    if (h?.attributes) for (const a of [...h.attributes]) if (/^data-ag-(?:borealis|br)-/.test(a.name)) ra(h, a.name);
    try {
      root.__agBrVelvetImgCache?.clear?.();
    } catch {}
    for (const k of '__agBrAnchorReveal,__agBrLiving,__agPrismBorealisModules,__agBrVelvetImgCache'.split(',')) try {
      delete root[k];
    } catch {}
  }
  const api = {
    init: sync,
    sync,
    syncConfig: sync,
    getStatus: () => ({
      status: state.dead ? 'destroyed' : status
    }),
    getDebugState,
    setHomePreset: (p, m = null) => aPr(root.document, p, m || {
      syncPolarity: false
    }),
    setOrbSkin: (id, o) => state.home?.setOrbSkin?.(id, o) || false,
    setOrbMode: (m, o) => state.home?.setOrbMode?.(nOm({
      orbMode: m
    }) || m, o) || false,
    pokeHomeOrb: () => state.home?.pokeOrb?.(),
    triggerHomeOrbAction: n => state.home?.triggerOrbAction?.(n) || false,
    triggerHomePropSpin: i => state.home?.triggerPropSpin?.(i) || null,
    rescan: () => scan(root.document),
    loadAssetObjectUrl: p => gBr()?.loadAssetObjectUrl?.(p, 'borealis'),
    destroy
  };
  root.__agPrismThemePack = api;
  root.__agPrismBorealis = api;
})(typeof window != 'undefined' ? window : globalThis);

(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    N,
    TR,
    FL,
    AH,
    S,
    lo,
    mX,
    mN,
    mR,
    OW,
    OW_S,
    TID,
    HIA,
    GCA,
    AN_A,
    MK_A,
    SR_A,
    MH,
    CV_C,
    BC_S,
    T,
    isF,
    qs,
    qa,
    ap,
    ct,
    st,
    raf,
    stp,
    ev,
    sTx,
    SKIP_TIDS,
    CKEY,
    SP_S,
    BG_EXCL,
    SH_SEL,
    HIDE_NAT,
    SN,
    SR,
    SPB,
    PN_SEL,
    PILL_SEL,
    CV_SEL,
    TT_SEL,
    WS_SEL,
    DF_SEL,
    FRESH_SUB,
    AUX_RE,
    CONV_IN,
    STARTERS,
    kl,
    ga,
    sa,
    rm,
    ra,
    hasC,
    rmC,
    isDead,
    isSvg,
    setSw,
    mk,
    sn,
    cleanLbl,
    shapeD,
    dotDeg,
    dateZh,
    isSubRun,
    isTrail,
    insPrompt
  } = root.__agPrismBorealisModules.createMastheadFieldsUnit({
    root
  });
  function createSessionMastheadController(doc, hooks = {}) {
    const isSuspFn = isF(hooks.isSuspended) ? hooks.isSuspended : () => FL;
    const getPolFn = isF(hooks.getPolarity) ? hooks.getPolarity : () => 'dark';
    const onSwFn = isF(hooks.onSwarmCountChange) ? hooks.onSwarmCountChange : N;
    let pol = getPolFn() === 'light' ? 'light' : 'dark',
      susp = FL,
      dead = FL;
    let cMode = 'analog',
      cTmr = 0,
      rafId = 0,
      t1 = N,
      cSeed = FL,
      lCv = N,
      lAct = -1,
      lTot = -1,
      lastTs = 0,
      lastPaint = 0;
    const frameMin = () => {
      const h = doc?.documentElement;
      if (ga(h, 'data-ag-cs-win-blur') === '1') return 42;
      const pm = ga(h, 'data-ag-cs-perf-mode');
      if (ga(h, 'data-ag-br-battery') === 'on' || ga(h, 'data-ag-cs-battery') === 'on' || pm === 'eco' || pm === 'performance') return 32.5;
      return 15.5;
    };
    const CV_MIN_TURNS = 12,
      CV_TAIL_KEEP = 4,
      CV_SETTLE_MS = 450;
    const CV_EXEMPT_SEL = `[data-turn-content="latest"],[data-ag-br-streaming="1"],[aria-busy="true"],${T('interaction-takeover-card')},${T('changed-files-card')},${T('ask-question-card')},${T('inline-permission-card')},${T('computer-confirmation-card')}`;
    const vs = new Map(),
      gls = new Map(),
      hNat = new Set(),
      cGls = new Set(),
      flSeen = isF(WeakSet) ? new WeakSet() : new Set();
    const cTr = new Set(),
      cEx = new Set(),
      cNr = new Set(),
      cNw = new Set(),
      cHm = isF(WeakMap) ? new WeakMap() : N;
    let cOr = [],
      cvIo = N,
      cIr = N,
      cvActive = FL,
      cEs = FL,
      cVp = N,
      cNt = 0,
      cEt = 0,
      cRa = 0,
      cRt = 0,
      uScrAt = 0,
      ttObs = N,
      ttTmr = 0,
      ttSet = new Set();
    const nowT = () => isF(root.performance?.now) ? root.performance.now() : Date.now();
    const vpPos = v => {
      const p = +v?.scrollTop || 0,
        h = +v?.scrollHeight || 0,
        c = +v?.clientHeight || 0,
        m = mX(0, h - c);
      return {
        p,
        h,
        c,
        m,
        bot: m > 0 && m - p <= 48
      };
    };
    const insMh = (v, inn, el) => {
      if (!inn) return;
      const s = v ? vpPos(v) : N;
      if (inn.firstChild) inn.insertBefore(el, inn.firstChild);else inn.appendChild(el);
      if (s && (s.h > 0 || s.p > 0)) {
        const nh = +v.scrollHeight || 0,
          nm = mX(0, nh - s.c);
        if (s.bot) {
          if (nh !== s.h || Math.abs(nm - (+v.scrollTop || 0)) > .5) v.scrollTop = nm;
        } else if (s.p > 0) {
          const dh = nh > s.h ? nh - s.h : +el.offsetHeight || 0;
          if (dh > 0) v.scrollTop = s.p + dh;
        }
      }
    };
    const setCvH = (el, raw) => {
      const h = mR(+raw || 0);
      if (h <= 20) return 0;
      cHm?.set(el, h);
      try {
        el.style?.setProperty?.('--ag-br-turn-h', `${h}px`);
        if (el.style) el.style.containIntrinsicBlockSize = `auto ${h}px`;
      } catch {}
      return h;
    };
    const clrCvS = el => {
      rmC(el, CV_C);
      try {
        el?.style?.removeProperty?.('--ag-br-turn-h');
        el?.style?.removeProperty?.('contain-intrinsic-block-size');
      } catch {}
    };
    const pruneHNat = () => {
      for (const n of hNat) if (isDead(n)) hNat.delete(n);
    };
    const stopTt = () => {
      ttTmr = ct(ttTmr);
      ttObs?.disconnect?.();
      ttSet.clear();
    };
    const isOwnM = m => {
      const n = m?.target,
        e = n?.nodeType === 3 ? n.parentElement : n;
      return !!e?.closest?.(`${OW_S},.ag-br-status-slot`);
    };
    function syncTt() {
      if (dead || !vs.size || !isF(root.MutationObserver)) {
        stopTt();
        return;
      }
      const nx = [...qa(doc, TT_SEL)].filter(n => n && n.nodeType === 1);
      if (nx.length === ttSet.size && nx.every(n => ttSet.has(n))) return;
      if (!ttObs) ttObs = new root.MutationObserver(ms => {
        if (dead || !vs.size || ms.every(isOwnM)) return;
        ttTmr = ct(ttTmr);
        ttTmr = st(() => {
          ttTmr = 0;
          if (dead || !vs.size) return;
          const mu = vs.size > 1;
          let ch = 0;
          for (const [c, h] of vs) {
            if (isDead(c)) continue;
            const d = readHead(c, mu);
            sTx(h.tEl, d.title);
            if (h.repo !== d.repo) {
              h.repo = d.repo;
              ch = 1;
            }
          }
          if (ch) updClk();
          syncTt();
        }, 80);
        ttTmr?.unref?.();
      });
      ttObs.disconnect();
      ttSet = new Set(nx);
      for (const n of ttSet) try {
        ttObs.observe(n, {
          childList: TR,
          characterData: TR,
          subtree: TR
        });
      } catch {}
    }
    const clrA = r => {
      if (r?.at) r.at = ct(r.at);
    };
    function cClr() {
      cNt = ct(cNt);
      cEt = ct(cEt);
      cRt = ct(cRt);
      for (const el of cTr) {
        clrCvS(el);
        cvIo?.unobserve?.(el);
      }
      if (cvIo) {
        try {
          cvIo.disconnect?.();
        } catch {}
        cvIo = cIr = N;
      }
      cTr.clear();
      cEx.clear();
      cNr.clear();
      cNw.clear();
      cOr = [];
      cvActive = cEs = FL;
      cVp = N;
      cRa = 0;
    }
    function eIo(vp) {
      if (cvIo && cIr === vp) return cvIo;
      if (cvIo) {
        try {
          cvIo.disconnect?.();
        } catch {}
        cvIo = cIr = N;
      }
      if (!vp || !isF(root.IntersectionObserver)) return N;
      cIr = vp;
      cvIo = new root.IntersectionObserver(entries => {
        if (dead || !cvActive) return;
        const settled = nowT() >= cRa,
          hUpd = [],
          rmCv = [],
          addCv = [];
        for (const en of entries) {
          const el = en?.target;
          if (!el || !cTr.has(el)) continue;
          let h = en.boundingClientRect?.height || 0;
          const fromB = h > 20;
          if (fromB) h = mR(h);else {
            h = cHm?.get(el) || 0;
            if (!en.isIntersecting && h <= 20) h = mR(el.offsetHeight || 0);
          }
          if (h > 20 && (fromB || cHm?.get(el) !== h)) {
            cHm?.set(el, h);
            hUpd.push(el, h);
          }
          if (en.isIntersecting) {
            cNr.add(el);
            rmCv.push(el);
          } else {
            cNr.delete(el);
            if (settled && h > 20 && !cEx.has(el) && !cNw.has(el) && !hasC(el, CV_C)) addCv.push(el);
          }
        }
        const s = addCv.length ? vpPos(vp) : N;
        for (let i = 0; i < hUpd.length; i += 2) setCvH(hUpd[i], hUpd[i + 1]);
        for (const el of rmCv) rmC(el, CV_C);
        for (const el of addCv) el.classList?.add?.(CV_C);
        if (addCv.length && s?.bot && Date.now() - uScrAt > 160) {
          const nm = mX(0, (+vp.scrollHeight || 0) - s.c);
          if (nm !== s.m || Math.abs(nm - (+vp.scrollTop || 0)) > .5) vp.scrollTop = nm;
        }
      }, {
        root: vp,
        rootMargin: '400px 0px'
      });
      return cvIo;
    }
    function syncTurnCv(vp, turns, exempt) {
      if (!vp || dead) return;
      const wasAct = cvActive && cVp === vp;
      if (cVp && cVp !== vp) cClr();
      if (cEs) return;
      if (turns.length < CV_MIN_TURNS) {
        if (cTr.size) cClr();
        return;
      }
      const io = eIo(vp);
      if (!io) return;
      cvActive = TR;
      cVp = vp;
      cOr = turns.slice();
      if (!wasAct) {
        cRa = nowT() + CV_SETTLE_MS;
        cRt = ct(cRt);
        cRt = st(() => {
          cRt = 0;
          if (!dead && cvActive && !cEs) cReo();
        }, CV_SETTLE_MS + 20);
        cRt?.unref?.();
      }
      const liveSet = new Set(turns);
      for (const el of cTr) {
        if (!liveSet.has(el) || isDead(el)) {
          rmC(el, CV_C);
          io.unobserve?.(el);
          cTr.delete(el);
          cEx.delete(el);
          cNr.delete(el);
          cNw.delete(el);
        }
      }
      const keepFrom = mX(0, turns.length - CV_TAIL_KEEP),
        focused = doc?.activeElement;
      for (let i = 0; i < turns.length; i++) {
        const el = turns[i],
          wasEx = cEx.has(el);
        if (cHm?.has(el) && !el.style?.getPropertyValue?.('--ag-br-turn-h')) setCvH(el, cHm.get(el));
        const ex = i >= keepFrom || exempt.has(el) || el.matches?.(':focus-within') || focused && el.contains?.(focused);
        if (ex) {
          cEx.add(el);
          rmC(el, CV_C);
        } else {
          cEx.delete(el);
          if (wasEx && cTr.has(el) && !cNr.has(el) && !cNw.has(el)) {
            io.unobserve?.(el);
            io.observe(el);
          }
        }
        if (!cTr.has(el)) {
          cTr.add(el);
          io.observe(el);
        }
      }
    }
    const cReo = subset => {
      if (dead || !cvActive || cEs || !cvIo) return;
      for (const el of subset || cTr) {
        if (!isDead(el) && cTr.has(el) && !cEx.has(el) && !cNr.has(el) && !cNw.has(el)) {
          cvIo.unobserve?.(el);
          cvIo.observe(el);
        }
      }
    };
    const isFindInput = el => {
      if (!el || el.tagName !== 'INPUT') return FL;
      if (lo(el.type) === 'search') return TR;
      return /find|search|\u67e5\u627e|\u641c\u7d22/i.test(`${ga(el, 'aria-label') || ''} ${ga(el, 'placeholder') || ''}`);
    };
    const armR = (ms, checkFind) => {
      cEt = ct(cEt);
      cEt = st(() => {
        cEt = 0;
        if (dead || !cvActive || !cEs) return;
        if (checkFind && isFindInput(doc?.activeElement)) {
          armR(6000, TR);
          return;
        }
        cEs = FL;
        cReo();
      }, ms);
      cEt?.unref?.();
    };
    const onEK = ev => {
      if (dead || !cvActive || !ev) return;
      const k = lo(ev.key);
      if ((ev.ctrlKey || ev.metaKey) && k === 'f') {
        cEs = TR;
        for (const el of cTr) {
          rmC(el, CV_C);
          cvIo?.unobserve?.(el);
        }
        armR(12000, TR);
      } else if (cEs && k === 'escape') armR(60, FL);else if (cEs && (k === 'f3' || k === 'enter')) armR(12000, TR);
    };
    const pickNavIdx = btn => {
      const len = cOr.length;
      if (!len) return -1;
      const di = ga(btn, 'data-turn-index') ?? ga(btn, 'data-index');
      if (di != N && /^\d+$/.test(di)) return mX(0, mN(len - 1, Number(di)));
      const ap0 = ga(btn, 'aria-posinset');
      if (ap0 != N && /^\d+$/.test(ap0)) return mX(0, mN(len - 1, Number(ap0) - 1));
      const nav = btn.closest?.(T('conversation-navigator')) || doc;
      const items = [...qa(nav, `${T('conversation-navigator-turn')},${T('conversation-navigator-group')}`)];
      const ni = items.indexOf(btn);
      if (ni < 0) return -1;
      if (items.length === len) return ni;
      return mX(0, mN(len - 1, mR(ni / mX(1, items.length - 1) * (len - 1))));
    };
    const onEC = ev => {
      if (dead || !cvActive || !ev?.target?.closest) return;
      const navBtn = ev.target.closest(`${T('conversation-navigator-turn')},${T('conversation-navigator-group')}`);
      if (navBtn) {
        const idx = pickNavIdx(navBtn),
          len = cOr.length;
        const lo0 = idx >= 0 ? mX(0, idx - 4) : len > 16 ? mX(0, len - 9) : 0;
        const hi = idx >= 0 ? mN(len - 1, idx + 4) : len - 1;
        for (let i = lo0; i <= hi; i++) {
          const el = cOr[i];
          if (el && cTr.has(el)) {
            cNw.add(el);
            rmC(el, CV_C);
          }
        }
        if (cNt) cNt = ct(cNt);
        if (cvIo) cNt = st(() => {
          cNt = 0;
          const prev = [...cNw];
          cNw.clear();
          cReo(prev);
        }, 900);
        return;
      }
      const tg = ev.target.closest('button[aria-expanded],summary,[data-testid*="collapsible"]');
      if (!tg) return;
      const turn = tg.closest?.('.' + CV_C);
      if (turn) {
        cEx.add(turn);
        rmC(turn, CV_C);
      }
    };
    const onWhl = ev => {
      if (ev && ev.deltaY < 0) uScrAt = Date.now();
    };
    ev(doc, 1, 'keydown', onEK, TR);
    ev(doc, 1, 'click', onEC, TR);
    ev(doc, 1, 'wheel', onWhl, {
      passive: TR,
      capture: TR
    });
    try {
      if (root.localStorage?.getItem?.(CKEY) === 'stacked') cMode = 'stacked';
    } catch {}
    function mkDial() {
      const svg = sn(doc, 'svg', {
        class: MH + 'dial-svg',
        width: 72,
        height: 72,
        viewBox: '0 0 100 100',
        [AH]: 'true'
      });
      const sh = ap(sn(doc, 'g', {
        class: MH + 'dial-shell'
      }), sn(doc, 'path', {
        class: MH + 'dial-shell-path',
        d: shapeD('Cookie12Sided', 0.025)
      }));
      const hG = ap(sn(doc, 'g', {
        class: MH + 'hand-hour',
        transform: 'rotate(0 50 50)'
      }), sn(doc, 'rect', {
        class: MH + 'hand-hour-rect',
        x: 46.375,
        y: 25.625,
        width: 7.25,
        height: 28,
        rx: 3.625,
        ry: 3.625
      }));
      const mG = ap(sn(doc, 'g', {
        class: MH + 'hand-minute',
        transform: 'rotate(0 50 50)'
      }), sn(doc, 'rect', {
        class: MH + 'hand-minute-rect',
        x: 46.375,
        y: 18.625,
        width: 7.25,
        height: 35,
        rx: 3.625,
        ry: 3.625
      }));
      const dp = ap(sn(doc, 'g', {
        class: MH + 'dot-pos',
        transform: 'rotate(180 50 50)'
      }), sn(doc, 'circle', {
        class: MH + 'dot',
        cx: 50,
        cy: 16.5,
        r: 4.25
      }));
      ap(svg, sh, ap(sn(doc, 'g', {
        class: MH + 'analog-layer'
      }), hG, mG, ap(sn(doc, 'g', {
        class: MH + 'dot-hover'
      }), dp)));
      return {
        svg,
        hG,
        mG,
        dp
      };
    }
    function mkView(cv) {
      const el = mk(doc, 'header', 'v4-session-masthead', N, {
        [OW]: '1',
        [TID]: 'borealis-session-masthead',
        'aria-label': '\u4f1a\u8bdd\u5f00\u7bc7\u6249\u9875'
      });
      const dBtn = mk(doc, 'button', MH + 'dial', N, {
        type: 'button',
        'data-mode': cMode,
        'aria-pressed': String(cMode === 'stacked'),
        title: '\u70b9\u51fb\u5207\u6362\u6a21\u62df\u8868\u76d8 / \u53e0\u5b57\u6570\u5b57\u949f'
      });
      const dl = mkDial(),
        hh = mk(doc, 'span', MH + 'stacked-hh', '00'),
        mm = mk(doc, 'span', MH + 'stacked-mm', '00');
      ap(dBtn, dl.svg, ap(mk(doc, 'span', MH + 'stacked', N, {
        [AH]: 'true'
      }), hh, mm));
      ev(dBtn, 1, 'click', e => {
        stp(e);
        cMode = cMode === 'analog' ? 'stacked' : 'analog';
        for (const x of vs.values()) {
          sa(x.dBtn, 'data-mode', cMode);
          sa(x.dBtn, 'aria-pressed', String(cMode === 'stacked'));
        }
        try {
          root.localStorage?.setItem?.(CKEY, cMode);
        } catch {}
        mods.patchBorealisPrefs?.({
          mastheadClockMode: cMode
        });
      });
      const inf = mk(doc, 'div', MH + 'info'),
        mEl = mk(doc, 'div', MH + 'meta'),
        tEl = mk(doc, 'h1', MH + 'title'),
        bns = mk(doc, 'div', MH + 'beans');
      const dfB = mk(doc, 'button', MH + 'bean is-diff', N, {
        type: 'button',
        'data-has-diff': 'false'
      });
      const pm = ap(sn(doc, 'svg', {
        class: MH + 'bean-icon',
        width: 12,
        height: 12,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.45,
        'stroke-linecap': 'round',
        [AH]: 'true'
      }), sn(doc, 'path', {
        d: 'M8 2.8V9.2M4.8 6H11.2M4.8 12.4H11.2'
      }));
      const dfT = mk(doc, 'span', MH + 'bean-text', '\u5de5\u4f5c\u533a\u51c0\u7a7a');
      ap(dfB, pm, dfT);
      ev(dfB, 1, 'click', e => {
        stp(e);
        const pn = cv.closest?.(PN_SEL) || cv,
          cd = qs(pn, T('changed-files-card')) || qs(doc, T('changed-files-card'));
        if (cd) {
          cd.scrollIntoView?.({
            behavior: 'smooth',
            block: 'center'
          });
          return;
        }
        qs(doc, T('toggle-aux-sidebar'))?.click?.();
      });
      const swB = mk(doc, 'button', MH + 'bean is-swarm', N, {
        type: 'button',
        'data-active': 'false'
      });
      const swT = mk(doc, 'span', MH + 'bean-text', 'Swarm \u5f85\u547d');
      ap(swB, mk(doc, 'span', MH + 'bean-dot', N, {
        [AH]: 'true'
      }), swT);
      ev(swB, 1, 'click', e => {
        stp(e);
        const pn = cv.closest?.(PN_SEL) || doc,
          pl = qs(pn, PILL_SEL) || qs(doc, PILL_SEL);
        if (pl) {
          pl.click();
          return;
        }
        qs(doc, T('toggle-aux-sidebar'))?.click?.();
      });
      ap(el, dBtn, ap(inf, mEl, tEl, ap(bns, dfB, swB)));
      const sDk = mk(doc, 'div', 'v4-starter-dock', N, {
        [OW]: '1',
        [TID]: 'borealis-starter-dock',
        'data-visible': 'false'
      });
      const sLs = mk(doc, 'div', 'v4-starter-list', N, {
        role: 'group',
        'aria-label': '\u7a7a\u4f1a\u8bdd\u5feb\u6377\u8d77\u6b65\u63d0\u793a'
      });
      for (const sp of STARTERS) {
        const b = mk(doc, 'button', 'v4-starter-pill', N, {
          type: 'button',
          'data-starter-id': sp.id,
          title: sp.pr
        });
        const s = ap(sn(doc, 'svg', {
          class: 'v4-starter-glyph-svg',
          width: 18,
          height: 18,
          viewBox: '0 0 100 100',
          [AH]: 'true'
        }), sn(doc, 'path', {
          class: 'v4-starter-glyph-path',
          d: shapeD(sp.sh, 0.04)
        }));
        ap(b, ap(mk(doc, 'span', 'v4-starter-glyph', N, {
          [AH]: 'true'
        }), s), mk(doc, 'span', 'v4-starter-label', sp.lb));
        ev(b, 1, 'click', e => {
          stp(e);
          insPrompt(doc, sp.pr, cv.closest?.(PN_SEL) || cv);
        });
        sLs.appendChild(b);
      }
      sDk.appendChild(sLs);
      const ent = {
        el,
        sDk,
        dBtn,
        dl,
        hh,
        mm,
        mEl,
        tEl,
        dfB,
        dfT,
        swB,
        swT,
        repo: '',
        cSig: ''
      };
      vs.set(cv, ent);
      if (!cTmr) armClk();
      return ent;
    }
    function updClk() {
      if (vs.size === 0 || dead) return;
      const nw = new Date(),
        h = nw.getHours(),
        m = nw.getMinutes();
      const hh = String(h).padStart(2, '0'),
        mm = String(m).padStart(2, '0'),
        ds = dateZh(nw),
        bk = `${hh}:${mm}:${ds}`;
      let hd = 0,
        md = 0,
        dd = 0,
        ok = FL;
      for (const mh of vs.values()) {
        const sig = `${bk}:${mh.repo}`;
        if (mh.cSig === sig) continue;
        if (!ok) {
          hd = Number(((h % 12 * 30 + m * 0.5) % 360).toFixed(2));
          md = Number((m * 6 % 360).toFixed(2));
          dd = dotDeg(hd, md);
          ok = TR;
        }
        mh.cSig = sig;
        sa(mh.dl.hG, 'transform', `rotate(${hd} 50 50)`);
        sa(mh.dl.mG, 'transform', `rotate(${md} 50 50)`);
        sa(mh.dl.dp, 'transform', `rotate(${dd} 50 50)`);
        sTx(mh.hh, hh);
        sTx(mh.mm, mm);
        sTx(mh.mEl, mh.repo ? `${ds} \u00b7 ${mh.repo}` : ds);
      }
    }
    const clrClk = () => {
      cTmr = ct(cTmr);
    };
    function armClk() {
      clrClk();
      if (dead || doc?.hidden || vs.size === 0) return;
      const nw = new Date(),
        ms = mX(200, (60 - nw.getSeconds()) * 1000 - nw.getMilliseconds() + 40);
      cTmr = st(() => {
        cTmr = 0;
        if (!dead && !doc?.hidden) {
          updClk();
          armClk();
        }
      }, ms);
    }
    function readHead(cv, multi) {
      const pn = cv.closest?.(PN_SEL) || N,
        sc = pn || cv,
        ss = pn || (!multi ? doc : cv);
      const cs = [...qa(ss, `${BC_S} ${T('breadcrumb-segment')}`)];
      const cur = cs.find(c => ga(c, 'aria-current') === 'page') || (cs.length ? cs[cs.length - 1] : N);
      const rt = cleanLbl(cur) || cleanLbl(qs(sc, `${T('pane-titlebar')} ${T('conversation-title')},${T('pane-titlebar')} h1`) || !multi && qs(doc, `${T('title-menu-bar')} ${T('breadcrumb-title')},${T('pane-titlebar')} ${T('conversation-title')}`)) || !multi && cleanLbl(qs(doc, `${T('conversation-row-sidebar')}[data-selected="true"]`));
      const prev = cs.length >= 2 ? cs[cs.length - 2] : N;
      const ws = qs(sc, WS_SEL) || (!multi ? qs(doc, WS_SEL) : N);
      return {
        pn,
        sc,
        title: rt ? rt.slice(0, 72) : '\u5f53\u524d\u4f1a\u8bdd',
        repo: (cleanLbl(prev) || cleanLbl(ws)).slice(0, 36)
      };
    }
    function readMeta(cv, multi, vp) {
      const hd = readHead(cv, multi),
        {
          pn,
          sc
        } = hd;
      let dfCnt = qa(sc, DF_SEL).length || 0;
      if (!dfCnt && !multi) {
        const rvRow = qs(doc, T('overview-panel-row-review-detail'));
        const rvNum = rvRow ? Number(S(qs(rvRow, '.rounded-full')?.textContent || rvRow.textContent).match(/\b(\d+)\b/)?.[1] || 0) : 0;
        dfCnt = rvNum || qa(sc, DF_SEL).length || 0;
      }
      const sSel = `${SN},[${GCA}="1"],${SPB} ${SR}`;
      const localSwarm = pn?.querySelectorAll?.(sSel);
      const sNs = pn && (localSwarm?.length || multi) ? localSwarm || [] : qa(doc, sSel);
      let aSw = 0;
      const seen = new Set();
      for (const n of sNs) {
        if (!n || seen.has(n) || isSvg(n) || ga(n, TID) === 'conversation-pill-icon-subagent' || n.matches?.(`${BG_EXCL},${T('running-row')}`) || n.closest?.(BG_EXCL)) continue;
        seen.add(n);
        if (isSubRun(n)) aSw += 1;
      }
      let hasRdx = FL;
      try {
        const rdx = mods.userProfile?.getSwarmLiveStats?.(doc);
        hasRdx = !!(rdx && rdx.hasStore);
        if (!multi && rdx) {
          const ra0 = Number(rdx.activeCount) || (rdx.hasRunning ? 1 : 0);
          if (ra0 > aSw) aSw = ra0;
        }
      } catch {}
      if (!hasRdx) {
        try {
          const fb = root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc) || root.__agPrismHostEnhancer?._activeFiberSubagents;
          if (fb && typeof fb.activeCount === 'number' && fb.activeCount > aSw) aSw = fb.activeCount;
        } catch {}
      }
      return {
        title: hd.title,
        repo: hd.repo,
        diff: dfCnt,
        aSw,
        empty: !qs(vp, `${T('user-input-step')},${T('planner-response-text')},${T('agent-response')},${T('load-older-messages-button')},${PM_S},${SP_S},.gap-y-3>div.flex.items-start`)
      };
    }
    const NM_A = 'data-br-no-minh',
      VP_S = T('autoscroll-viewport'),
      PM_S = T('pending-user-messages'),
      AUX_CV_S = `${T('subagent-tab-conversation')},${T('side-question-tab-conversation')}`,
      DET_S = T('detached-window-spacer'),
      MIN_H_RE = /(?:cqh|px|[sld]?vh)/i,
      REL_H_RE = /(?:cqh|[sld]?vh)/i;
    function findInn(vp) {
      for (const c of vp.children || []) if (c.tagName === 'DIV' && ga(c, OW) !== '1' && !hasC(c, 'ag-br-ambient-host')) return c;
      return vp;
    }
    function chkFloor(vp, aTg, chkA) {
      const inn = findInn(vp);
      let fl = N;
      for (const c of inn.children || []) if (c.tagName === 'DIV' && ga(c, OW) !== '1' && !hasC(c, 'v4-session-masthead') && ga(c, TID) !== 'detached-window-spacer') {
        fl = c;
        break;
      }
      if (!fl) return N;
      const sm = S(fl.style?.minHeight).trim(),
        pxM = sm.match(/^(\d+(?:\.\d+)?)px$/i),
        mh = pxM ? Number(pxM[1]) : 0,
        isRel = REL_H_RE.test(sm),
        seen = flSeen.has(fl);
      flSeen.add(fl);
      if (mh > 0 || isRel) {
        let chH = 0;
        if (!isRel) for (const ch of fl.children || []) if (ch.nodeType === 1 && ga(ch, OW) !== '1') {
          const r = ch.getBoundingClientRect?.();
          chH += r && r.height > 0 ? r.height : ch.offsetHeight || ch.scrollHeight || 0;
        }
        if (isRel || (chH > 0 ? mh > chH + 24 : mh >= 80)) {
          aTg.add(fl);
          return fl;
        }
      } else if (fl.getAnimations && (!seen || chkA)) aTg.add(fl);
      return N;
    }
    function sTL(vp, spOnly) {
      const list = qs(vp, '.gap-y-3'),
        qS = spOnly ? PM_S : PM_S + ',' + CV_EXEMPT_SEL;
      const turns = [],
        pend = new Map(),
        exempt = new Set(),
        mkd = new Set(),
        aTg = new Set(),
        rmH = [],
        addA = [];
      let newT = FL;
      const up = el => {
        let t = el;
        while (t && t !== list && t.parentElement !== list) t = t.parentElement;
        return t && t !== list ? t : N;
      };
      if (list) {
        for (const el of list.children || []) if (el?.tagName === 'DIV' && hasC(el, 'flex') && hasC(el, 'items-start')) turns.push(el);
        for (const el of qa(list, qS)) {
          const t = up(el);
          if (!t) continue;
          if (el.matches?.(PM_S) && !pend.has(t)) pend.set(t, el);
          if (!spOnly && el.matches?.(CV_EXEMPT_SEL)) exempt.add(t);
        }
        for (const pm of qa(list, PM_S)) if (pm.parentElement === list && !pend.has(pm)) pend.set(pm, pm);
      } else for (const pm of qa(vp, PM_S)) pend.set(pm, pm);
      const chk = (el, ca) => {
        if (!el || el.nodeType !== 1 || ga(el, TID) === 'detached-window-spacer') return;
        const ha = ga(el, NM_A) === '1',
          hs = MIN_H_RE.test(el.style?.minHeight || '');
        if (hs) rmH.push(el);
        if (!ha) {
          addA.push(el);
          newT = TR;
        }
        mkd.add(el);
        if (ca || !ha || hs) aTg.add(el);
      };
      for (let i = 0; i < turns.length; i += 1) {
        const t = turns[i],
          pm = pend.get(t);
        chk(t, !!pm);
        if (pm) for (const w of qa(t, '[style*="min-height"]')) if (!w.closest?.(DET_S) && (pm.contains?.(w) || w.matches?.('div.flex.items-start') || REL_H_RE.test(w.style?.minHeight || ''))) chk(w, 1);
      }
      for (const pm of pend.values()) {
        if (MIN_H_RE.test(pm?.style?.minHeight || '')) chk(pm, 1);
        for (const c of pm?.children || []) chk(c, 1);
        for (const w of qa(pm, '[style*="min-height"]')) if (!w.closest?.(DET_S)) chk(w, 1);
      }
      const flClr = chkFloor(vp, aTg, pend.size > 0 || newT),
        cAn = [];
      if (aTg.size) {
        let ans = [];
        if (aTg.size >= 8 && vp.getAnimations) ans = vp.getAnimations({
          subtree: TR
        }).filter(an => aTg.has(an.effect?.target));else for (const el of aTg) for (const an of el.getAnimations?.() || []) ans.push(an);
        for (const an of ans) try {
          if (an?.effect?.getKeyframes?.().some(k => k && 'minHeight' in k)) cAn.push(an);
        } catch {}
      }
      const willMut = rmH.length > 0 || !!flClr || cAn.length > 0,
        s = willMut ? vpPos(vp) : N;
      let mut = 0;
      for (const el of rmH) {
        el.style.minHeight = '';
        mut = 1;
      }
      for (const el of addA) sa(el, NM_A, '1');
      if (flClr) {
        flClr.style.minHeight = '';
        mut = 1;
      }
      for (const el of qa(vp, `[${NM_A}="1"]`)) if (!mkd.has(el)) ra(el, NM_A);
      for (const an of cAn) try {
        an.cancel();
        mut = 1;
      } catch {}
      if (mut && s?.bot && Date.now() - uScrAt > 160 && (s.h > 0 || s.p > 0)) {
        const nm = mX(0, (+vp.scrollHeight || 0) - s.c);
        if (Math.abs(nm - (+vp.scrollTop || 0)) > .5) vp.scrollTop = nm;
      }
      if (!spOnly) syncTurnCv(vp, turns, exempt);
    }
    function sAT() {
      for (const acv of qa(doc, AUX_CV_S)) {
        const vp = qs(acv, VP_S);
        sTL(vp || acv, TR);
      }
    }
    function unView(cv) {
      const r = vs.get(cv);
      if (!r) return;
      rm(r.el);
      rm(r.sDk);
      vs.delete(cv);
    }
    function syncMh(cvs, skipSp) {
      const al = new Set(cvs);
      for (const cv of vs.keys()) if (!al.has(cv) || isDead(cv)) unView(cv);
      if (lCv && (!al.has(lCv) || isDead(lCv))) {
        lCv = N;
        cSeed = FL;
        cGls.clear();
      }
      if (hNat.size) pruneHNat();
      if (!skipSp) sAT();
      if (!cvs.length) {
        if (cVp || cTr.size) cClr();
        clrClk();
        stopTt();
        return;
      }
      if (cVp && (isDead(cVp) || !cvs.some(c => c.contains?.(cVp)))) cClr();
      const multi = cvs.length > 1,
        pl = [];
      for (const cv of cvs) {
        const vp = qs(cv, VP_S);
        if (!skipSp) sTL(vp || cv, !vp);
        if (!vp) {
          unView(cv);
          continue;
        }
        const inn = findInn(vp);
        if (inn) pl.push([cv, inn, readMeta(cv, multi, vp), vp]);
      }
      for (const [cv, inn, mt, vp] of pl) {
        const mh = vs.get(cv) || mkView(cv);
        mh.repo = mt.repo;
        sTx(mh.tEl, mt.title);
        sa(mh.dfB, 'data-has-diff', mt.diff > 0 ? 'true' : 'false');
        sTx(mh.dfT, mt.diff > 0 ? `${mt.diff} \u5904\u5f85\u5ba1` : '\u5de5\u4f5c\u533a\u51c0\u7a7a');
        setSw(mh, mt.aSw);
        if (mh.el.parentNode !== inn || inn.firstChild !== mh.el) insMh(vp, inn, mh.el);
        sa(mh.sDk, 'data-visible', mt.empty ? 'true' : 'false');
        if (mh.sDk.hidden !== !mt.empty) mh.sDk.hidden = !mt.empty;
        if (mt.empty) {
          if (mh.sDk.parentNode !== inn) inn.appendChild(mh.sDk);
        } else if (mh.sDk.parentNode) mh.sDk.remove();
      }
      updClk();
      syncTt();
    }
    function szCv(cv, sz) {
      const dpr = mN(2, Number(root.devicePixelRatio) || 1),
        px = mR(sz * dpr),
        cp = `${sz}px`;
      if (cv.width !== px) cv.width = px;
      if (cv.height !== px) cv.height = px;
      if (cv.style.width !== cp) cv.style.width = cp;
      if (cv.style.height !== cp) cv.style.height = cp;
      return dpr;
    }
    function hideNat(n) {
      const mkH = e => {
        if (e.style?.display === 'none' && !e.matches?.(SH_SEL)) return;
        if (ga(e, HIA) !== '1') {
          sa(e, HIA, '1');
          hNat.add(e);
        }
      };
      if (!isF(n.querySelector) || qs(n, HIDE_NAT)) for (const h of qa(n, HIDE_NAT)) if (!h.closest?.('.ag-br-swarm-glyph-slot')) mkH(h);
      const svS = `svg:not(${OW_S})`;
      if (!isF(n.querySelector) || qs(n, svS)) for (const s of qa(n, svS)) if (!s.closest?.(OW_S) && !isTrail(s, n)) mkH(s);
    }
    function recSc(cv, scs) {
      const ls = qs(cv, '.gap-y-3'),
        wS = `${CV_SEL},${VP_S},${AUX_CV_S},.gap-y-3`;
      if (scs?.length) {
        const h = scs.filter(s => s && s !== cv && !isDead(s) && cv.contains?.(s) && !s.matches?.(wS) && (!ls || !s.contains?.(ls)));
        if (h.length) return h;
      }
      if (ls?.children?.length > 4) return [...ls.children].slice(-4);
      const tns = qa(cv, `${T('assistant-message')},${T('turn-container')}`);
      if (tns.length > 4) return [...tns].slice(-4);
      return [cv];
    }
    function collectGls(sg, cvs, glOnly, scs) {
      const dir = [...qa(doc, `${SN},${SPB} ${SR},${T('aux-pane-split')} ${SR}`)];
      const aSp = [...qa(doc, `${SPB} ${SP_S},${T('aux-pane-split')} ${SP_S}`)];
      const rawCand = [],
        seen = new Set();
      const skip = n => {
        const tag = lo(n?.tagName);
        if (tag === 'svg' || tag === 'path' || tag === 'g') return TR;
        const tid = lo(ga(n, TID));
        if (tid.startsWith('subagent-tab-') || tid === 'subagent-conversation' || tid === 'subagent-sidebar' || tid === 'subagent-header' || tid === 'subagent-composer') return TR;
        if (SKIP_TIDS.has(tid) || tid.startsWith('conversation-pill-icon-') || tid.includes('-icon-') || tid.endsWith('-icon')) return TR;
        if (tid.includes('scroll-to-bottom') || n.matches?.('.agy-scroll-bottom') || n.closest?.(BG_EXCL)) return TR;
        const lbl = cleanLbl(n);
        if (tid !== 'subagent-node' && tid !== 'subagent-row' && /^(?:full\s*view|working|completed|scroll\s*to\s*bottom|close\s*review|review)$/i.test(lbl)) return TR;
        return !!sg?.isExpandMoreButton?.(lbl);
      };
      for (const n of dir) {
        if (!n || seen.has(n) || skip(n) || n.closest?.(OW_S)) continue;
        seen.add(n);
        rawCand.push(n);
      }
      for (const sp of aSp) {
        if (!sp || sp.closest?.(`${CV_SEL},${T('subagent-tab-conversation')},${BG_EXCL},${T('step-plan')},${T('step-plan-card')},.agy-scroll-bottom`)) continue;
        const r = sp.closest?.(`${SN},${SR},[role="listitem"],li`) || N;
        if (!r || seen.has(r) || skip(r) || r.closest?.(OW_S)) continue;
        const tid = lo(ga(r, TID)),
          tx = cleanLbl(r);
        if (tid === 'subagent-node' || tid === 'subagent-row' || tx.length >= 2 && tx.length <= 160 && AUX_RE.test(tx)) {
          seen.add(r);
          rawCand.push(r);
        }
      }
      const leafOnly = arr => {
        if (arr.length <= 1) return arr;
        const set = new Set(arr),
          par = new Set();
        let hasPar = FL;
        for (let i = 0; i < arr.length; i++) {
          let p = arr[i].parentElement || arr[i].parentNode;
          if (p) hasPar = TR;
          for (let hops = 0; p && hops < 24; hops++) {
            if (set.has(p)) {
              par.add(p);
              break;
            }
            p = p.parentElement || p.parentNode;
          }
        }
        if (!hasPar) for (let i = 0; i < arr.length; i++) for (let j = 0; j < arr.length; j++) if (i !== j && arr[i].contains?.(arr[j])) {
          par.add(arr[i]);
          break;
        }
        return arr.filter(n => !par.has(n));
      };
      const out = leafOnly(rawCand),
        cv0 = cvs[0] || N;
      const scanConv = scList => {
        const cm = [];
        for (const sc of scList) {
          const ns0 = sc.matches?.(CONV_IN) ? [sc, ...qa(sc, CONV_IN)] : qa(sc, CONV_IN);
          for (const n of ns0) {
            if (!n || seen.has(n)) continue;
            if (gls.has(n)) {
              cm.push(n);
              continue;
            }
            if (skip(n) || n.closest?.(`${OW_S},${T('overview-panel')},${SPB},${BG_EXCL}`)) continue;
            if (sg ? sg.isSubagentLaunchRow(n) : ga(n, TID) === 'subagent-node') cm.push(n);
          }
        }
        for (const n of leafOnly(cm)) if (!seen.has(n)) {
          seen.add(n);
          out.push(n);
          cGls.add(n);
        }
      };
      if (glOnly && cSeed && cv0 === lCv) {
        const scList = [],
          bSel = `[aria-busy="true"],[data-running="true"],${SP_S}`;
        let fresh = FL;
        for (const cv of cvs) {
          if (!cv?.querySelector) continue;
          for (const sc of recSc(cv, scs)) {
            scList.push(sc);
            if (fresh) continue;
            if (sc.matches?.(FRESH_SUB) || qs(sc, FRESH_SUB)) {
              fresh = TR;
              continue;
            }
            const bs = sc.matches?.(bSel) ? [sc, ...qa(sc, bSel)] : qa(sc, bSel);
            for (const el of bs) {
              const r = el.closest?.(CONV_IN);
              if (r && !gls.has(r) && !r.closest?.(`${OW_S},${BG_EXCL}`) && (!sg || sg.isSubagentLaunchRow(r))) {
                fresh = TR;
                break;
              }
            }
          }
        }
        for (const n of cGls) {
          if (isDead(n)) {
            cGls.delete(n);
            continue;
          }
          if (!seen.has(n)) {
            seen.add(n);
            out.push(n);
          }
        }
        if (fresh) scanConv(scList);
        return out;
      }
      cGls.clear();
      scanConv(cvs);
      cSeed = TR;
      lCv = cv0;
      return out;
    }
    function syncGls(cvsA, glOnly, scs) {
      const sg = mods.swarmGlyphs,
        cvs = cvsA || [...qa(doc, CV_SEL)];
      const ns = collectGls(sg, cvs, glOnly, scs),
        al = new Set(ns),
        pl = [];
      let aCnt = 0;
      for (const n of ns) {
        const rec = gls.get(n);
        const pk = rec && ga(n, MK_A) ? rec.k : '',
          k = pk&&pk!=='subagent'?pk:(sg?sg.classifyMemberKind(n):pk||'subagent');
        const rl = k === 'subagent' ? rec && rec.k === 'subagent' && rec.rl && rec.rl !== 'self' ? rec.rl : sg ? sg.resolveSubagentRole(ga(n, 'data-subagent-role') || `${cleanLbl(n)} ${ga(n, 'aria-label') || ''}`,n): 'self' : '';
        const run = isSubRun(n),
          sz = 18;
        if (run) aCnt += 1;
        pl.push([n, k, rl, run, sz, run || !isF(sg?.createStaticSubagentSvg) ? 'canvas' : 'svg']);
      }
      const unG = (n, r) => {
        clrA(r);
        rm(r.w);
        ra(n, GCA);
        ra(n, MK_A);
        ra(n, SR_A);
      };
      for (const [n, r] of gls) if (!al.has(n) || isDead(n)) {
        unG(n, r);
        gls.delete(n);
        cGls.delete(n);
      }
      for (const [n, k, rl, run, sz, wm] of pl) {
        sa(n, MK_A, k);
        sa(n, SR_A, rl || N);
        sa(n, GCA, '1');
        let r = gls.get(n);
        if (!r) {
          hideNat(n);
          const wa = {
            [OW]: '1',
            [TID]: 'borealis-swarm-glyph',
            'data-member-kind': k,
            [AH]: 'true'
          };
          if (rl) wa['data-subagent-role'] = rl;
          const w = mk(doc, 'span', 'ag-br-swarm-glyph-slot ag-br-swarm-glyph ag-br-swarm-glyph-wrap', N, wa);
          if (n.firstChild) n.insertBefore(w, n.firstChild);else n.appendChild(w);
          r = {
            w,
            m: '',
            cv: N,
            ctx: N,
            sv: N,
            sk: '',
            k,
            rl,
            run,
            sz,
            hk: kl(n),
            at: 0
          };
          gls.set(n, r);
        } else {
          const wasR = r.run;
          r.k = k;
          r.rl = rl;
          r.run = run;
          r.sz = sz;
          sa(r.w, 'data-member-kind', k);
          sa(r.w, 'data-subagent-role', rl || N);
          if (wasR && !run) {
            clrA(r);
            sa(r.w, AN_A, '1');
            r.at = st(() => {
              r.at = 0;
              if (!dead) ra(r.w, AN_A);
            }, 700);
          } else if (!wasR && run) {
            clrA(r);
            ra(r.w, AN_A);
          }
          if (r.w.parentNode !== n || n.firstChild !== r.w || kl(n) !== r.hk) {
            hideNat(n);
            if (r.w.parentNode === n && n.firstChild !== r.w) n.insertBefore(r.w, n.firstChild);
            r.hk = kl(n);
          }
        }
        if (wm === 'svg') {
          const nk = `${k}:${rl}:${sz}:${pol}`;
          if (r.m !== 'svg' || r.sk !== nk) {
            rm(r.cv);
            r.cv = N;
            r.ctx = N;
            rm(r.sv);
            r.sv = N;
            const sv = sg.createStaticSubagentSvg(doc, k, rl || 'self', sz, sg.PALETTE[pol] || sg.PALETTE.dark);
            r.w.appendChild(sv);
            r.sv = sv;
            r.sk = nk;
            r.m = 'svg';
          }
        } else if (r.m !== 'canvas') {
          rm(r.sv);
          r.sv = N;
          r.sk = '';
          const cv = mk(doc, 'canvas', 'ag-br-swarm-glyph-cv');
          r.w.appendChild(cv);
          r.cv = cv;
          r.ctx = isF(cv.getContext) ? cv.getContext('2d') : N;
          r.m = 'canvas';
        }
      }
      let rdxAct = 0,
        rdxTot = 0;
      if (cvs.length <= 1) {
        try {
          const rdx = mods.userProfile?.getSwarmLiveStats?.(doc);
          if (rdx && typeof rdx === 'object') {
            rdxAct = Number(rdx.activeCount) || (rdx.hasRunning ? 1 : 0);
            rdxTot = mX(Number(rdx.totalCount) || 0, rdxAct);
          }
        } catch {}
      }
      const effAct = mX(aCnt, rdxAct),
        tCnt = mX(ns.length, rdxTot),
        pTot = lTot,
        cntChg = effAct !== lAct || tCnt !== lTot;
      lAct = effAct;
      lTot = tCnt;
      if (cntChg && glOnly && vs.size > 0) {
        const multi = cvs.length > 1;
        for (const [cv, mh] of vs) {
          if (isDead(cv)) continue;
          let n = effAct;
          if (multi) {
            const pn = cv.closest?.(PN_SEL);
            if (pn) {
              n = 0;
              for (let i = 0; i < pl.length; i++) if (pl[i][3] && pn.contains?.(pl[i][0])) n += 1;
            }
          }
          setSw(mh, n);
        }
      }
      let pill = qs(doc, PILL_SEL);
      const swEv = cntChg && (tCnt > 0 || pTot > 0 || !!pill);
      if (swEv || effAct > 0 && (!pill || ga(pill, 'data-standby') === 'true')) {
        if (swEv && onSwFn) try {
          onSwFn(effAct, tCnt);
        } catch {}
        try {
          mods.syncTopbarSwarmPill?.();
        } catch {}
        pill = qs(doc, PILL_SEL);
      }
      if (pill) {
        const dot = qs(pill, '.ag-br-swarm-dot');
        if (dot) {
          let cv = qs(dot, 'canvas.ag-br-t1-cv');
          if (!cv) {
            cv = mk(doc, 'canvas', 'ag-br-t1-cv', N, {
              [OW]: '1',
              [AH]: 'true'
            });
            dot.appendChild(cv);
            sa(dot, 'data-t1', '1');
          }
          const m = S(pill.textContent).match(/(\d+)/),
            act = ga(pill, 'data-standby') === 'true' ? 0 : m ? Number(m[1]) : 1;
          t1 = {
            cv,
            ctx: isF(cv.getContext) ? cv.getContext('2d') : N,
            act,
            sk: act > 0 ? '' : t1 && t1.cv === cv ? t1.sk : ''
          };
        }
      } else t1 = N;
      return {
        swarmChanged: swEv,
        activeSwarm: aCnt,
        totalSwarm: tCnt
      };
    }
    function paint(nowMs) {
      const sg = mods.swarmGlyphs;
      if (!sg) return;
      if (nowMs > 0) lastTs = nowMs;
      const pal = sg.PALETTE[pol] || sg.PALETTE.dark,
        red = !!(susp || isSuspFn()),
        ts = nowMs * 0.001;
      for (const r of gls.values()) {
        if (r.m !== 'canvas' || !r.ctx) continue;
        const dpr = szCv(r.cv, r.sz);
        r.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        r.ctx.clearRect(0, 0, r.sz, r.sz);
        if (r.k === 'subagent') sg.drawSubagentGlyph(r.ctx, r.sz, r.rl || 'self', r.run, ts, pal, red);else sg.drawSwarmMember(r.ctx, r.sz, r.k, r.run, ts, pal, red);
      }
      if (t1?.ctx && !isDead(t1.cv)) {
        const sk = t1.act <= 0 ? `${pol}:0` : '';
        if (sk && t1.sk === sk) return;
        const dpr = szCv(t1.cv, 13);
        t1.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        t1.ctx.clearRect(0, 0, 13, 13);
        sg.drawT1Matrix(t1.ctx, t1.act, ts, pal, red);
        t1.sk = sk;
      }
    }
    function hasAct() {
      if (t1 && t1.act > 0) return TR;
      for (const r of gls.values()) if (r.run) return TR;
      return FL;
    }
    const stopRaf = () => {
      if (rafId) {
        root.cancelAnimationFrame?.(rafId);
        rafId = 0;
      }
    };
    function tick(now) {
      rafId = 0;
      if (dead || susp || isSuspFn() || doc?.hidden || !hasAct()) return;
      if (!lastPaint || now < lastPaint || now - lastPaint >= frameMin()) {
        lastPaint = now;
        paint(now);
      }
      rafId = raf(tick);
    }
    function runRaf() {
      if (dead || susp || isSuspFn() || doc?.hidden || !hasAct()) {
        stopRaf();
        return;
      }
      if (rafId) return;
      const now = nowT();
      lastPaint = now;
      paint(now);
      rafId = raf(tick);
    }
    const onVis = () => {
      if (dead) return;
      if (doc?.hidden) {
        clrClk();
        stopRaf();
      } else {
        updClk();
        armClk();
        if (!susp && !isSuspFn() && hasAct() && !rafId) runRaf();
      }
    };
    const onFoc = () => {
      if (!dead && !doc?.hidden && !susp && !isSuspFn() && hasAct() && !rafId) runRaf();
    };
    ev(doc, 1, 'visibilitychange', onVis);
    ev(root, 1, 'focus', onFoc);
    return {
      sync(nPol, nSusp, opts) {
        if (dead) return;
        const pPol = pol;
        pol = nPol === 'light' ? 'light' : 'dark';
        if (typeof nSusp === 'boolean') susp = nSusp;
        const home = ga(doc.documentElement, 'data-ag-br-view') !== 'workspace' && qs(doc, '.agy-home');
        const cvs = home ? [] : [...qa(doc, CV_SEL)];
        if (t1 && isDead(t1.cv)) t1 = N;
        if (opts?.headerOnly) {
          syncMh(cvs, TR);
          if (hasAct() && !rafId && !susp && !isSuspFn() && !doc?.hidden) runRaf();
          return;
        }
        const gOnly = !!opts?.glyphsOnly;
        const polOnly = pPol !== pol && vs.size > 0 && cvs.length === vs.size && cvs.every(c => vs.has(c));
        if (!gOnly) syncMh(cvs, polOnly);else if (opts?.turnLayout) {
          for (const cv of cvs) {
            const vp = qs(cv, VP_S),
              r = vs.get(cv);
            if (r) {
              if (!vp || vp.contains && !vp.contains(r.el)) unView(cv);else if (r.el.parentNode?.firstChild !== r.el) insMh(vp, r.el.parentNode, r.el);
            }
            sTL(vp || cv, TR);
          }
          sAT();
        }
        const res = syncGls(cvs, gOnly, opts?.scopes);
        const needSt = !!(t1?.ctx && !isDead(t1.cv) && t1.act <= 0 && t1.sk !== `${pol}:0` || pPol !== pol && [...gls.values()].some(r => r.m === 'canvas'));
        if (susp || isSuspFn()) {
          stopRaf();
          if (hasAct() || needSt) paint(lastTs);
        } else if (!hasAct()) {
          stopRaf();
          if (needSt) paint(nowT());
        } else if (!rafId) runRaf();
        return res;
      },
      syncTurns() {
        if (dead) return;
        for (const cv of qa(doc, `${CV_SEL},${AUX_CV_S}`)) {
          const vp = qs(cv, VP_S);
          sTL(vp || cv, TR);
        }
      },
      setSuspended(flag) {
        susp = !!flag;
        if (susp) {
          stopRaf();
          if (hasAct()) paint(lastTs);
        } else if (!dead && !doc?.hidden && !isSuspFn() && hasAct() && !rafId) runRaf();
      },
      getDebugState: () => {
        let canvasGlyphCount = 0,
          svgGlyphCount = 0;
        for (const r of gls.values()) {
          if (r.m === 'canvas') canvasGlyphCount += 1;else if (r.m === 'svg') svgGlyphCount += 1;
        }
        return {
          mounted: vs.size > 0,
          viewCount: vs.size,
          clockMode: cMode,
          starterVisible: [...vs.values()].some(v => v.sDk && !v.sDk.hidden),
          glyphCount: gls.size,
          canvasGlyphCount,
          svgGlyphCount,
          rafActive: !!rafId,
          cvTurnCount: cTr.size,
          cvActive,
          cvReady: nowT() >= cRa
        };
      },
      destroy() {
        dead = TR;
        clrClk();
        stopTt();
        stopRaf();
        ev(doc, 0, 'visibilitychange', onVis);
        ev(root, 0, 'focus', onFoc);
        ev(doc, 0, 'keydown', onEK, TR);
        ev(doc, 0, 'click', onEC, TR);
        ev(doc, 0, 'wheel', onWhl, {
          passive: TR,
          capture: TR
        });
        cClr();
        for (const cv of vs.keys()) unView(cv);
        for (const [n, r] of gls) {
          clrA(r);
          rm(r.w);
          ra(n, GCA);
          ra(n, MK_A);
          ra(n, SR_A);
        }
        gls.clear();
        cGls.clear();
        cSeed = FL;
        lCv = N;
        lAct = -1;
        lTot = -1;
        if (t1?.cv) {
          ra(t1.cv.parentNode, 'data-t1');
          rm(t1.cv);
        }
        t1 = N;
        for (const n of hNat) ra(n, HIA);
        hNat.clear();
        for (const n of qa(doc, `[${NM_A}]`)) ra(n, NM_A);
      }
    };
  }
  mods.createSessionMastheadController = createSessionMastheadController;
})(typeof window !== 'undefined' ? window : globalThis);

(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    SVG_NS,
    A,
    T,
    Ts,
    OWN_S,
    KIT_SVG,
    SWG,
    REP_SP,
    ROW_ACT,
    ROW_TM,
    M_RDY,
    WS_HI,
    SET_OP,
    SET_AV,
    R_TIP,
    R_TIER,
    RAIL_A,
    HM_A,
    COL_A,
    BR_HOME,
    BR_MOT,
    RAIL_HDR,
    CS_COL,
    CS_RES,
    CS_DRAG,
    CS_BLUR,
    CS_MOT,
    CS_PM,
    CS_IGRM,
    KEEP_A,
    KEEP_W,
    KEEP_WV,
    SB_ACT,
    AUX_DUAL,
    MIN_KW,
    MUTEX_W,
    SP_BODY,
    AG_ST,
    DSEL,
    DACT,
    AL,
    VIS,
    DST,
    AEXP,
    AHID,
    TID,
    DINST,
    DC,
    HID,
    DTN,
    HIM,
    SLOT_CLS,
    SLOT_S,
    EX_S,
    PP,
    RL,
    SS,
    ROW_SB,
    ROW_PP,
    PROJ_HDR,
    TOGGLE_SEL,
    SET_SEL,
    LIST_SEL,
    SB_ROOT,
    ACT_ROW,
    STR,
    NAT_SP,
    AD,
    UNR_DOT,
    ATT_SEL,
    SB_P,
    BG_T,
    SN_T,
    OV_P,
    SUB_H,
    OV_ROOT,
    OV_SP,
    OV_BGR,
    HC_SEL,
    HC_SP,
    NAT_DOT,
    WAIT_Q,
    LIST_ATTRS,
    R_TIP_S,
    SET_DLG,
    CLK_SYNC,
    AUX_BTN,
    AUX_SP,
    AUX_EXCL,
    TIME_RE,
    TRANK,
    TIER_LBL,
    RAIL_LBL,
    N,
    TR,
    FL,
    Q,
    AP,
    ER,
    TK,
    TH,
    ID,
    DU,
    SET,
    DSP,
    IMP,
    SA_P,
    TT_C,
    WM,
    WS,
    Mp,
    St,
    S,
    tc,
    iF,
    nowMs,
    ga,
    g1,
    gt,
    gf,
    hasA,
    hasC,
    chN,
    pOf,
    sa,
    ra,
    s1,
    ok,
    qs,
    qsa,
    cl,
    rm,
    mt,
    cT,
    cI,
    sp,
    off,
    dead,
    app,
    ins0,
    isSel,
    toTier,
    isZh,
    fmtLbl,
    ea,
    mk,
    tagKit,
    isEdit,
    wsName,
    iRD,
    wsId,
    inEx,
    sv,
    pp,
    isRepHid,
    qVis,
    isProt,
    wkMap,
    dWt,
    pRow,
    iSt
  } = root.__agPrismBorealisModules.createStatusRowsUnit({
    root
  });
  function createIconsStatusController(doc, opts) {
    const isSuspFn = iF(opts?.isSuspended) ? opts.isSuspended : () => FL;
    let dF = FL,
      pol = 'dark',
      sus = FL,
      col = FL,
      rInit = FL,
      lHome = FL,
      lD = TR,
      sD = FL,
      dAll = TR,
      pD = TR,
      extS = FL,
      eng = N,
      wid = 1,
      rSig = '',
      pKey = '',
      pCss = '';
    let rBox = N,
      mP = N,
      mL = N,
      lRow = N,
      mRaf = 0,
      pRaf = 0,
      hRaf = 0,
      tipT = 0,
      tR = 0,
      sU = 0,
      pW = -1,
      lcK = '',
      lcSb = N,
      lcTm = N;
    let tE = N,
      tX = N,
      tA = N,
      tipM = '',
      tV = N,
      hE = N,
      oT = N,
      hObs = N,
      tObs = N,
      lRo = N,
      lObs = N,
      oL = N;
    let wExp = TR,
      mC = 0,
      kA = FL,
      fC = 0,
      uSt = N,
      sS0 = N,
      lSb = N,
      lSp = N,
      lS2 = N,
      lTs = N,
      lSm = N,
      lOp = N,
      lKd = N,
      nDr = FL;
    let rDom = new WM(),
      rDty = new WS();
    const ROW_ANY = `${ROW_SB},${ROW_PP},.${SB_P}row`,
      Tms = {},
      mCar = new Mp(),
      mAv = new Mp(),
      slots = new Mp(),
      oM = new Mp(),
      pI = new St(),
      rS = new St(),
      mR = new St(),
      mT = new St(),
      rId = new WM(),
      sTd = new WM(),
      lsns = [],
      hBr = n => !!n?.getBoundingClientRect,
      brOf = n => n?.getBoundingClientRect?.() || N,
      hR = () => iF(root.requestAnimationFrame),
      raf = fn => hR() ? root.requestAnimationFrame(fn) : 0,
      caf = id => id && root.cancelAnimationFrame?.(id),
      pn = n => n?.parentNode || N,
      kitOf = () => root.__agPrismBorealisKitEngine || N,
      de = () => doc?.documentElement,
      evD = () => {
        sD = TR;
        if (!iDR()) sSy(48);
      },
      rstC = () => {
        rDom = new WM();
        rDty = new WS();
      };
    const gL = () => qs(doc, LIST_SEL),
      gTb = () => {
        for (const b of qsa(doc, TOGGLE_SEL)) if (!cl(b, AUX_EXCL)) return b;
        return N;
      },
      gSb = () => lcSb && !dead(lcSb) ? lcSb : qs(doc, SB_ROOT);
    const vw = () => Number(root.innerWidth || de()?.clientWidth || 0),
      isB = v => typeof v === 'boolean',
      getSt = () => {
        const s = mods.userProfile?.getCachedStore?.(doc);
        return iF(s?.getState) ? s : N;
      },
      gSt = s => ok(() => (s || getSt())?.getState?.()) || N;
    const getSb = s => gSt(s)?.sideBar || N,
      iAO = () => {
        const sh = qs(doc, '.agy-sheet');
        return !!(sh && (gt(sh, 'data-side-panel-docked') || gt(sh, 'data-side-panel-maximized')) || gt(qs(doc, AUX_BTN), AEXP) || g1(qs(doc, AUX_SP), AUX_DUAL));
      };
    const iAM = () => {
      const w = vw();
      return w >= MIN_KW && w < MUTEX_W && iAO();
    };
    const shK = sb => {
      const h = de();
      return !!(h && !g1(h, CS_COL) && iAM() && (sb !== undefined ? sb : getSb())?.isOpen === TR);
    };
    const setKeep = on => {
      const h = de(),
        nx = !!on;
      if (!h || nx === kA) return;
      kA = nx;
      if (nx) {
        sa(h, KEEP_A, '1');
        sp(h, KEEP_W, KEEP_WV);
      } else {
        ra(h, KEEP_A);
        sp(h, KEEP_W, N);
      }
    };
    const dispSb = open => {
      const st = getSt();
      if (!iF(st?.dispatch)) return FL;
      ok(() => st.dispatch({
        type: SB_ACT,
        payload: !!open
      }));
      return TR;
    };
    const isHome = () => g1(de(), BR_HOME),
      isRed = () => iRD(de(), dF, sus, isSuspFn),
      iNM = iF(root.MutationObserver) && /\[native code\]/.test(S(root.MutationObserver)),
      iCN = kp => {
        const h = de();
        if (!h) return FL;
        if (g1(h, CS_COL)) return TR;
        if (kp) return FL;
        const sb = getSb();
        if (isB(sb?.isOpen) && !iAM()) return !sb.isOpen;
        return gf(gTb(), AEXP);
      };
    const mkObs = (el, o, fn) => iF(root.MutationObserver) && el ? ok(() => {
      const x = new root.MutationObserver(fn);
      x.observe(el, o);
      return x;
    }) : N;
    const hideSp = el => {
      if (!el || isProt(el) || g1(el, REP_SP)) return;
      s1(el, REP_SP, 1);
      sp(el, DSP, 'none', IMP);
      rS.add(el);
    };
    const unhideSp = el => {
      if (!el || !g1(el, REP_SP) || cl(el, SET_SEL)) return;
      ra(el, REP_SP);
      const p = pp(el.style, DSP);
      if (!el.style?.getPropertyPriority || p === IMP) sp(el, DSP, N);
      rS.delete(el);
    };
    const clrW = (r, kp) => {
      for (const x of qsa(r, `[${REP_SP}="1"]`)) if (x !== kp && !x.contains?.(kp) && (mt(x, WAIT_Q) || qs(x, `${ATT_SEL},.${SB_P}amber`))) unhideSp(x);
    };
    const setT = (k, fn, ms, f) => {
      if (dF || !f && Tms[k]) return;
      cT(Tms[k]);
      if (!iF(root.setTimeout)) {
        Tms[k] = 0;
        fn();
        return;
      }
      let dn = 0;
      const id = root.setTimeout(() => {
        dn = 1;
        Tms[k] = 0;
        if (!dF) fn();
      }, ms);
      Tms[k] = dn ? 0 : id;
    };
    const tx = (e, v) => {
      if (e) e.textContent = v;
    };
    const pRf = () => {
      for (const [k, v] of mCar) if (dead(k) || dead(v)) {
        rm(v);
        mCar.delete(k);
      }
      for (const [k, v] of mAv) if (dead(k) || dead(v.wrap)) {
        rm(v.wrap);
        mAv.delete(k);
      }
      for (const s of [rS, mR, mT]) for (const el of s) if (dead(el)) s.delete(el);
      if (lRow && dead(lRow)) {
        lRow = N;
        pKey = '';
      }
      if (tA && dead(tA)) hideTip();
      if (hE && dead(hE)) hE = N;
    };
    const sLc = (c, h) => {
      const k = `${c ? 1 : 0}:${h ? 1 : 0}`,
        sb = qs(doc, SB_ROOT),
        tm = qs(doc, T('title-menu-bar'));
      if (k === lcK && sb === lcSb && tm === lcTm) {
        if (tE) s1(tE, HM_A, h);
        return;
      }
      lcK = k;
      lcSb = sb;
      lcTm = tm;
      if (sb) {
        s1(sb, RAIL_A, c);
        s1(sb, HM_A, h);
      }
      for (const el of qsa(doc, RAIL_HDR)) {
        s1(el, RAIL_A, c);
        s1(el, HM_A, h);
      }
      if (tm) s1(tm, HM_A, h);
      if (tE) s1(tE, HM_A, h);
    };
    const syncSet = (sc, cr) => {
      sc = sc || doc;
      if (!sc?.querySelectorAll) return;
      const up = mods.userProfile?.getProfile?.(doc),
        hid = !!up?.privacyHidden,
        kit = cr ? kitOf() : N,
        url = hid ? '' : S(up?.effectiveAvatarUrl),
        ch = hid ? 'U' : S(up?.initial1 || up?.initials || 'A'),
        tn = hid || !(up?.name || up?.email) ? '' : S(up?.tone),
        ns = (t, a) => {
          const n = iF(doc.createElementNS) ? doc.createElementNS(SVG_NS, t) : doc.createElement(t);
          ea(n, a);
          return n;
        };
      for (const b of qsa(sc, SET_SEL)) {
        if (!b || cl(b, OWN_S)) continue;
        let r = mAv.get(b);
        if (!r || dead(r.wrap) || r.wrap.parentNode !== b) {
          if (r?.wrap) rm(r.wrap);
          const w = mk(doc, 'span', `${SA_P}avatar`, {
              [AHID]: 'true'
            }, 1),
            im = mk(doc, 'img', `${SA_P}av-img`, {
              alt: '',
              referrerpolicy: 'no-referrer'
            }),
            co = mk(doc, 'span', `${SA_P}av-core`);
          im.addEventListener?.('error', () => ra(w, HIM));
          app(w, im, co);
          sa(b, SET_AV, '1');
          ra(b, A('icon-swapped'));
          ins0(b, w);
          r = {
            wrap: w,
            img: im,
            core: co,
            n: -1,
            ch: '',
            tone: N,
            url: N
          };
          mAv.set(b, r);
        }
        if (r.n !== chN(b)) {
          for (const k of qsa(b, '.ag-br-kit-icon')) rm(k);
          for (const s of qsa(b, 'svg')) if (!g1(s, KIT_SVG) && !cl(s, OWN_S)) hideSp(s);
          r.n = chN(b);
        }
        if (r.ch !== ch) {
          tx(r.core, ch);
          r.ch = ch;
        }
        if (r.tone !== tn) {
          sp(r.core, '--av-bg', tn || N);
          sp(r.core, '--av-fg', tn ? '#fff' : N);
          r.tone = tn;
        }
        if (r.url !== url) {
          if (url) {
            sa(r.img, 'src', url);
            sa(r.wrap, HIM, '1');
          } else {
            ra(r.wrap, HIM);
            ra(r.img, 'src');
          }
          r.url = url;
        }
        if (cr && !mCar.has(b)) {
          const sv = ok(() => kit?.iconChevronDown?.(12)) || app(ns('svg', {
            width: 12,
            height: 12,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2
          }), ns('path', {
            d: 'M6 9l6 6 6-6'
          }));
          tagKit(sv);
          const c = app(mk(doc, 'span', `${SA_P}caret`, {
            [AHID]: 'true'
          }, 1), sv);
          app(b, c);
          mCar.set(b, c);
        }
      }
    };
    const sCS = () => {
      if (!mCar.size || !doc) return;
      const open = gt(doc.getElementById?.('ag-br-qs-popover'), 'data-open') || !!qs(doc, SET_DLG);
      for (const btn of mCar.keys()) s1(btn, SET_OP, open || gt(btn, AEXP) || ga(btn, DST) === 'open');
    };
    const rowTid = (el, pfx) => {
      const cid = ga(el, DC) || ga(el, 'data-conversation-id') || ga(el, 'data-conv-id');
      if (cid) return `${pfx}:${cid}`;
      let id = rId.get(el);
      if (!id) {
        id = `${pfx}:w${wid++}`;
        rId.set(el, id);
      }
      return id;
    };
    const sRA = (row, st) => {
      if (!row?.setAttribute) return;
      if (st && st !== ID) {
        sa(row, ROW_ACT, '1');
        mR.add(row);
        for (const el of qsa(row, `span,time,.${PP}pin`)) {
          if (!el || g1(el, ROW_TM) || inEx(el, row) || cl(el, '.agy-row-shortcut-badge')) continue;
          if (hasC(el, `${PP}pin`) || hasC(el, `${PP}conv-time`)) {
            sa(el, ROW_TM, '1');
            mT.add(el);
            continue;
          }
          if (el.children?.length > 0) continue;
          const t = tc(el);
          if (t && t.length <= 18 && TIME_RE.test(t)) {
            sa(el, ROW_TM, '1');
            mT.add(el);
          }
        }
      } else {
        s1(row, ROW_ACT, 0);
        mR.delete(row);
      }
    };
    const rmSl = s => {
        if (s) {
          if (tA === s) hideTip();
          rm(s);
        }
      },
      unreg = (e, tid, rec) => {
        const r = rec || slots.get(tid) || N;
        ok(() => {
          if (e?.unregisterThread) e.unregisterThread(tid);else if (e) {
            e.setThreadState?.(tid, ID);
            const x = e.entries?.get?.(tid);
            if (x) {
              ok(() => e.clearSettleTimer?.(x));
              x.canvas = x.ctx = x.slotEl = N;
              e.entries.delete(tid);
            }
            e.syncRafLoop?.();
          }
        });
        rmSl(r?.slot);
        slots.delete(tid);
        if (r?.host) {
          sRA(r.host, ID);
          if (!dead(r.host)) {
            const keep = n => {
              for (const o of slots.values()) if (o?.host && (o.host === n || o.host.contains?.(n))) return TR;
              return FL;
            };
            if (!keep(r.host)) {
              unhideSp(r.host);
              for (const x of qsa(r.host, `[${REP_SP}="1"]`)) if (!keep(x)) unhideSp(x);
            }
          }
        }
      };
    const ensureEng = () => {
      if (eng || dF) return eng;
      const kit = kitOf();
      if (!iF(kit?.SidebarStatusEngine)) return N;
      eng = ok(() => new kit.SidebarStatusEngine({
        theme: pol,
        isReducedMotion: isRed,
        onSettleComplete(tid) {
          if (dF || !eng) return;
          const rec = slots.get(tid);
          if (!rec || dead(rec.host) || isSel(rec.host)) return unreg(eng, tid, rec);
          eng.setThreadState(tid, DU);
          rec.state = DU;
          sRA(rec.host, DU);
        }
      }));
      ok(() => eng?.refreshReducedMotion?.());
      return eng;
    };
    const hideNat = (h, kp, wn, noW) => {
      const ex = `${EX_S},.agy-row-actions`,
        wS = `${ATT_SEL},.${SB_P}amber`;
      for (const s of qsa(h, `${NAT_SP},.${PP}spinner,.${SB_P}spin,${NAT_DOT}`)) if (s && s !== kp && !cl(s, ex) && !(noW && mt(s, wS))) hideSp(s);
      for (const d of qsa(h, '.bg-emerald-500,.bg-green-500,.bg-amber-500')) if (d && d !== kp && !tc(d) && !cl(d, ex) && !(noW && hasC(d, 'bg-amber-500'))) hideSp(d);
      if (wn) for (const n of wn) if (n && n !== kp) hideSp(n);
    };
    const ensureSlot = (tid, h, spEl, e, wn, noW) => {
      let r = slots.get(tid);
      if (!r || !r.slot || r.host !== h) {
        rmSl(r?.slot);
        const sl = mk(doc, 'span', SLOT_CLS, {
            [TID]: 'borealis-status-badge',
            [DST]: ID,
            [AHID]: 'true'
          }, 1),
          m = S(tid).startsWith('ov:') ? oM.get(tid) : N,
          t0 = m && nowMs() - m.at < 6e5 ? m.t0 : nowMs();
        if (m) oM.delete(tid);
        r = {
          host: h,
          slot: sl,
          state: ID,
          t0
        };
        slots.set(tid, r);
        sTd.set(sl, tid);
        e.registerThread(tid, sl, ID);
      }
      const a = pn(spEl) ? spEl : pn(wn?.[0]) ? wn[0] : N;
      if (a) {
        hideSp(a);
        hideNat(h, a, wn, noW);
        if (pn(r.slot) !== pn(a)) pn(a).insertBefore(r.slot, a);
      } else {
        hideNat(h, N, wn, noW);
        const l = h.lastElementChild,
          tg = qs(h, `.${PP}conv-meta`) || (l && S(l.className).includes('shrink-0') ? l : h);
        if (pn(r.slot) !== tg) app(tg, r.slot);
      }
      return r;
    };
    const resC = h => {
      const c = ga(h, DC);
      return c ? mods.resolveCascadeStatus?.(c, doc, h) : N;
    };
    const applyStatus = (tid, r, pr, e, cln) => {
      const rs = resC(r),
        pv = e.getThreadState(tid),
        des = iSt(r, pr, pv, rs),
        ov = rs?.source === 'fallback-override';
      if (des === ID) {
        if (slots.has(tid) || e.entries?.has?.(tid)) unreg(e, tid, slots.get(tid));
        return sRA(r, ID);
      }
      const exW = (pv === AP || pv === Q) && (des === TH || des === TK || des === DU);
      if (cln && !exW && !ov && (des === pv || des === 'keep-settling')) {
        const ex = slots.get(tid);
        if (ex && ex.host === r && !dead(ex.slot)) return;
      }
      if (exW || ov) clrW(r, pr.spE);
      const rec = ensureSlot(tid, r, pr.spE, e, exW || ov ? N : pr.w.nodes, exW || ov);
      let fs = pv;
      if (des === 'begin-settle') {
        e.beginSettle(tid, pv === TK ? TK : TH);
        fs = SET;
      } else if (des !== 'keep-settling' && des !== pv) {
        e.setThreadState(tid, des);
        fs = des;
        if (des === TH || des === TK) rec.t0 = nowMs();
      }
      rec.state = fs;
      sRA(r, fs);
    };
    const sbFlag = r => qVis(r, `${UNR_DOT}[${DTN}="error"]`) ? 3 : qVis(r, ATT_SEL) ? 2 : qVis(r, `${UNR_DOT},[${TID}*="unread" i],.bg-emerald-500,.bg-green-500`) ? 1 : 0,
      sSt = (list, fDom) => {
        const e = ensureEng();
        if (!e || !doc?.querySelectorAll) return;
        const up = mods.userProfile;
        up?.setViewPass?.(1);
        try {
          const al = new St(),
            sc = list || doc;
          if (!fDom && !lD && !sD && iNM && lObs && list && list === oL && !qs(doc, `.${SB_P}row`)) {
            for (const [tid, rec] of slots) if (/^(?:sb|pp|st):/.test(tid) && !dead(rec.host) && !dead(rec.slot)) al.add(tid);
          } else {
            const canC = !!lObs && sc === oL,
              useC = !fDom && !dAll && canC;
            if (fDom || dAll) {
              rstC();
              dAll = FL;
            }
            lD = FL;
            sD = FL;
            const scan = (s, sel, p, ss, fn, cOk, stOk) => {
              for (const r of qsa(s, sel)) ok(() => {
                const id = rowTid(r, p);
                al.add(id);
                let pr = cOk && !rDty.has(r) ? rDom.get(r) : N;
                if (pr && (pr.spE && dead(pr.spE) || pr.w?.nodes?.some?.(dead))) pr = N;
                const cln = !!pr;
                if (!pr) {
                  pr = pRow(r, ss, fn);
                  if (stOk) {
                    rDom.set(r, pr);
                    rDty.delete(r);
                  }
                }
                applyStatus(id, r, pr, e, cln);
              });
            };
            scan(sc, ROW_SB, 'sb', `${NAT_SP},.animate-spin`, sbFlag, useC, canC);
            scan(sc, ROW_PP, 'pp', `.${PP}spinner`, r => qVis(r, '.ag-pp-ud') ? 1 : 0, useC, canC);
            scan(doc, `.${SB_P}row`, 'st', `.${SB_P}spin`, r => qVis(r, `.${SB_P}amber`) ? 2 : 0, FL, FL);
          }
          const setSt = (id, h, s, k, wn) => {
            al.add(id);
            const r = ensureSlot(id, h, s, e, wn);
            if (e.getThreadState(id) !== k) {
              e.setThreadState(id, k);
              r.t0 = nowMs();
            }
            r.state = k;
          };
          const hasSw = h => g1(h, SWG) || !!ga(h, A('member-kind')) || !!qs(h, `.ag-br-swarm-glyph,.ag-br-swarm-glyph-slot,${T('borealis-swarm-glyph')},[${SWG}]`) || ga(h, TID) === SN_T && (iF(mods.createSessionMastheadController) || iF(mods.createSwarmGlyphsController)),
            isTk = (s, h) => {
              const t = ga(s, TID);
              return t === STR || t === 'task-running-spinner' || ga(h, TID) === BG_T;
            },
            wSt = (rs, w, s0, fb) => rs?.hasError ? ER : rs?.waiting ? wkMap(rs.waitingKind) : s0 === ER ? ER : w?.kind ? wkMap(w.kind) : s0 === 'waiting' ? AP : fb;
          for (const ov of qsa(doc, OV_ROOT)) {
            const inS = !!((mt(ov, SP_BODY) || cl(ov, SP_BODY)) && !cl(ov, OV_P));
            for (const s of qsa(ov, OV_SP)) {
              if (!s || cl(s, `${ROW_SB},${EX_S},.agy-hover-actions`)) continue;
              const h = cl(s, SUB_H) || (inS ? N : s.parentElement);
              if (!h) continue;
              if (cl(s, `[${SWG}="1"],${T(SN_T)}`) || hasSw(h)) {
                hideSp(s);
                continue;
              }
              const rs = resC(h),
                w = ga(s, TID) === AD ? dWt(h) : N;
              setSt(rowTid(h, 'ov'), h, s, wSt(rs, w, '', isTk(s, h) ? TK : TH), w?.nodes || N);
            }
            for (const r of qsa(ov, OV_BGR)) {
              if (!r || cl(r, ROW_SB)) continue;
              const id = rowTid(r, 'ov');
              if (al.has(id)) continue;
              let s = qs(r, `${NAT_SP},.animate-spin`);
              if (!s) for (const v of qsa(r, 'svg')) if (!g1(v, KIT_SVG) && !cl(v, `${EX_S},.agy-hover-actions,button`)) {
                s = v;
                break;
              }
              if (s) setSt(id, r, s, TK, N);
            }
          }
          for (const hc of qsa(doc, HC_SEL)) for (const s of qsa(hc, HC_SP)) {
            if (!s || cl(s, EX_S)) continue;
            if (hasA(s, `${AG_ST}-dot`) && cl(s.parentElement, NAT_SP)) {
              hideSp(s);
              continue;
            }
            const h = cl(s, `${ROW_SB},${SUB_H}`) || s.parentElement;
            if (!h) continue;
            const rs = resC(h),
              stA = ga(s, AG_ST) || ga(h, AG_ST) || '',
              w = dWt(h);
            setSt(rowTid(s, 'hc'), h, s, wSt(rs, w, stA, isTk(s, h) ? TK : TH), w.nodes);
          }
          const ovO = !!qs(doc, OV_P),
            fbR = !!ok(() => {
              const he = root.__agPrismHostEnhancer;
              return he?.getActiveFiberSubagents?.(doc)?.hasActive || he?._activeFiberSubagents?.hasActive;
            });
          for (const [id, rec] of slots) if (!al.has(id) || dead(rec.host) || dead(rec.slot)) {
            if (S(id).startsWith('ov:') && !ovO && (rec.state === TH || rec.state === TK || rec.state === AP || rec.state === Q)) {
              if (oM.size >= 32) oM.delete(oM.keys().next().value);
              oM.set(id, {
                state: rec.state,
                t0: rec.t0,
                at: nowMs()
              });
            }
            unreg(e, id, rec);
          }
          extS = ovO;
          if (!extS) for (const id of slots.keys()) if (!/^(?:sb|pp):/.test(id)) {
            extS = TR;
            break;
          }
          if (oM.size && !ovO && !fbR) {
            const n = nowMs();
            for (const [k, v] of oM) if (n - v.at > 30000) oM.delete(k);
          }
          if (e.entries?.entries) for (const [id, x] of e.entries) if (!slots.has(id) || dead(x?.slotEl)) unreg(e, id, slots.get(id) || N);
        } finally {
          up?.setViewPass?.(0);
        }
      };
    const hideTip = () => {
      cI(tipT);
      tipT = 0;
      if (tR) {
        caf(tR);
        tR = 0;
      }
      if (tV) {
        sa(tV[0], 'title', tV[1]);
        tV = N;
      }
      tA = N;
      tipM = '';
      if (tE) {
        sa(tE, VIS, '0');
        mods.reclaimSheet?.('pop', 220, 1);
      }
    };
    const resRailTip = el => {
      if (!el) return N;
      const zh = isZh(doc),
        idx = zh ? 0 : 1;
      if (hasC(el, `${RL}mono-btn`)) {
        const name = S(ga(el, R_TIP) || ga(el, AL)).trim();
        if (!name) return N;
        const tier = ga(el, R_TIER) || 'none';
        return {
          text: name + (TIER_LBL[tier] ? ` · ${TIER_LBL[tier][idx]}` : ''),
          state: tier === 'none' ? 'rail' : tier
        };
      }
      if (!col) return N;
      const id = ga(el, TID) || '',
        fb = RAIL_LBL[id] ? RAIL_LBL[id][idx] : hasC(el, 'ag-cs-sb-more-btn') ? zh ? '更多' : 'More' : '',
        text = fb || S(ga(el, AL) || (tV?.[0] === el ? tV[1] : ga(el, 'title'))).trim();
      return text ? {
        text,
        state: 'rail'
      } : N;
    };
    const updTip = () => {
      if (!tE || dead(tA)) return hideTip();
      if (tipM === 'rail') {
        const i = resRailTip(tA);
        if (!i) return hideTip();
        sa(tE, DST, i.state);
        if (tX) tX.textContent = i.text;
        return;
      }
      const tid = sTd.get(tA),
        rec = tid ? slots.get(tid) : N,
        st = rec?.state || ga(tA, DST) || ID,
        lbl = st && st !== ID ? fmtLbl(st, nowMs() - (rec?.t0 || nowMs()), isZh(doc)) : '';
      if (!lbl) return hideTip();
      sa(tE, DST, st);
      if (tX) tX.textContent = lbl;
    };
    const showTip = (anc, mode) => {
      if (dF || !hBr(anc) || !doc?.body || mode !== 'rail' && ga(anc, DST) === ID) return;
      const r = brOf(anc);
      if (!r) return;
      if (tR) {
        caf(tR);
        tR = 0;
      }
      if (tV && tV[0] !== anc) {
        sa(tV[0], 'title', tV[1]);
        tV = N;
      }
      if (mode === 'rail' && !tV && hasA(anc, 'title')) {
        const t = ga(anc, 'title');
        if (t !== N) {
          tV = [anc, t];
          ra(anc, 'title');
        }
      }
      mods.warmSheet?.('pop', 560, 1);
      if (dead(tE)) {
        tX = mk(doc, 'span');
        tE = app(mk(doc, 'div', TT_C, {
          role: 'tooltip',
          [VIS]: '0'
        }, 1), mk(doc, 'span', `${TT_C}-dot`), tX);
        s1(tE, HM_A, isHome());
        doc.body.appendChild(tE);
      }
      tA = anc;
      tipM = mode || 'status';
      updTip();
      if (!tA) return;
      const th = 26,
        w0 = root.innerWidth || 1280,
        vh = root.innerHeight || 800,
        est = Math.min(280, Math.max(72, S(tX?.textContent).length * 7 + 30)),
        place = tw => {
          let lf = r.right + 10;
          if (lf + tw + 10 > w0) lf = Math.max(8, r.left - tw - 10);
          tE.style.left = `${Math.round(lf)}px`;
          tE.style.top = `${Math.round(Math.max(8, Math.min(vh - th - 8, r.top + (r.height - th) / 2)))}px`;
        };
      place(est);
      if (r.right + 280 > w0 && hR()) tR = raf(() => {
        tR = 0;
        if (dF || !tE || tA !== anc) return;
        const rw = brOf(tE)?.width;
        if (rw > 20 && Math.abs(rw - est) > 6) place(rw);
      });
      sa(tE, VIS, '1');
      cI(tipT);
      tipT = 0;
      if (tipM === 'status') {
        const st = ga(anc, DST);
        if ((st === TH || st === TK) && iF(root.setInterval) && !isRed()) tipT = root.setInterval(updTip, 200);
      }
    };
    const onScroll = () => {
      sU = nowMs() + 150;
      if (tA) hideTip();
    };
    const iDR = () => g1(de(), CS_RES) || g1(de(), CS_DRAG) || !!root.__agPrismDomBus?.isDragResizing?.(),
      iRT = () => iDR() || !!root.__agPrismDomBus?.isRouteTransitioning?.(),
      dtL = () => {
        off(lRo);
        off(lObs);
        ok(() => oL?.removeEventListener?.('scroll', onScroll, FL));
        lRo = lObs = oL = N;
        lD = dAll = pD = TR;
        rstC();
      };
    const sPR = () => {
      if (dF) return;
      pD = TR;
      if (iDR()) return;
      if (!hR()) return sPl(TR);
      if (!pRaf) pRaf = raf(() => {
        pRaf = 0;
        if (!dF && !iDR()) sPl(TR);
      });
    };
    const obL = l => {
      if (l === oL) return;
      dtL();
      oL = l;
      if (!l) return;
      if (iF(root.ResizeObserver)) lRo = ok(() => {
        const x = new root.ResizeObserver(() => {
          if (dF) return;
          if (iRT()) {
            pD = TR;
            sSy(240);
          } else sPR();
        });
        x.observe(l);
        return x;
      });
      const ign = n => !n || n.nodeType !== 1 || cl(n, `${OWN_S},[${TID}*="overlay-scrollbar"]`);
      lObs = mkObs(l, {
        childList: TR,
        subtree: TR,
        attributes: TR,
        attributeFilter: LIST_ATTRS
      }, ms => {
        let dL = 0,
          dP = 0;
        for (const m of ms) {
          const t = m.target;
          if (ign(t)) continue;
          if (m.type === 'attributes') {
            const a = m.attributeName,
              spC = a === 'class' && (hasC(t, 'animate-spin') || mt(t, `${NAT_SP},.${PP}spinner,.${SB_P}spin,[${REP_SP}="1"],svg`));
            if (a === 'style' && isRepHid(t) && sv(t.style, 'visibility') !== HID && !t.hidden && !hasA(t, HID)) continue;
            if (a === 'class' && !spC && !mt(t, `${ROW_ANY},${PROJ_HDR},${TOGGLE_SEL},button,a`)) continue;
            const selA = a === DSEL || a === DACT,
              grp = !!cl(t, `${PROJ_HDR},.${PP}proj-btn,.${PP}sec-toggle,${TOGGLE_SEL}`);
            if (!selA && !grp) {
              dL = 1;
              const mr = cl(t, ROW_ANY);
              if (mr) rDty.add(mr);else if (t !== l) dAll = TR;
            }
            if (selA || grp || !lRow || dead(lRow) || t === lRow || t === l || a === 'class' && t.contains?.(lRow)) dP = 1;
          } else if (m.type === 'childList') {
            if (m.addedNodes?.length || m.removedNodes?.length) {
              let o = 0;
              for (const n of m.addedNodes || []) if (!ign(n)) {
                o = 1;
                break;
              }
              if (!o) for (const n of m.removedNodes || []) if (!ign(n)) {
                o = 1;
                break;
              }
              if (!o) continue;
            }
            dL = 1;
            const mr = cl(t, ROW_ANY);
            if (mr) rDty.add(mr);
            if (!lRow || dead(lRow) || t !== lRow && !lRow.contains?.(t)) dP = 1;
          }
        }
        if (dL || dP) {
          if (dL) lD = TR;
          if (dP) pD = TR;
          if (!iDR()) {
            const rem = sU - nowMs();
            sSy(rem > 0 ? Math.max(80, Math.ceil(rem) + 16) : 64);
          }
        }
      });
      ok(() => l.addEventListener?.('scroll', onScroll, {
        passive: TR
      }));
    };
    const rPl = (l, c, h, f) => {
      if (!hBr(l) || !f && iDR()) return {
        m: 0
      };
      const r = c || h ? N : qs(l, ACT_ROW);
      if (!hBr(r)) return {
        m: 1,
        clr: 1,
        imm: !!(c || h)
      };
      if (!f && !pD && iNM && lRo && lObs && l === mL && r === lRow && pn(mP) === l && g1(mP, VIS) && pKey) return {
        m: 2
      };
      const lr = brOf(l),
        rr = brOf(r),
        sl = l.scrollLeft || 0,
        st = l.scrollTop || 0;
      if (!rr || !lr || rr.width < 8 || rr.height < 8 || lr.width < 20) return {
        m: 1,
        clr: 0,
        imm: FL
      };
      return {
        m: 3,
        row: r,
        px: Math.round(rr.left - lr.left + sl),
        py: Math.round(rr.top - lr.top + st),
        pw: Math.round(rr.width),
        ph: Math.round(rr.height)
      };
    };
    const cPl = (l, c) => {
      if (mP) sa(mP, VIS, '0');
      if (l) ra(l, M_RDY);
      if (c) lRow = N;
      pKey = '';
      pW = -1;
    };
    const aPl = (l, s, f) => {
      if (dF || !doc || !f && s?.m === 0) return;
      if (!l) {
        caf(hRaf);
        hRaf = 0;
        if (mL) {
          ra(mL, M_RDY);
          mL = N;
        }
        pKey = '';
        pW = -1;
        return dtL();
      }
      obL(l);
      if (!hBr(l)) {
        if (mL) {
          ra(mL, M_RDY);
          mL = N;
        }
        return;
      }
      if (mL !== l) {
        if (mL) ra(mL, M_RDY);
        if (mP && pn(mP) !== l) {
          rm(mP);
          mP = N;
          pW = -1;
        }
        mL = l;
        pKey = '';
      }
      if (!mP || pn(mP) !== l) {
        mP = mk(doc, 'div', 'ag-br-side-pill-indicator', {
          [AHID]: 'true',
          [VIS]: '0'
        }, 1);
        ins0(l, mP);
        pW = -1;
      }
      pD = FL;
      if (!s || s.m === 2) return;
      if (s.m !== 3) {
        if (!s.imm && g1(l, M_RDY) && hR()) {
          if (!hRaf) hRaf = raf(() => {
            hRaf = 0;
            if (dF) return;
            const c0 = gL(),
              rs = rPl(c0, col, isHome(), TR);
            if (rs.m === 3) aPl(c0, rs, FL);else {
              cPl(c0, rs.clr);
              if (mL && mL !== c0) ra(mL, M_RDY);
            }
          });
          return;
        }
        if (hRaf) {
          caf(hRaf);
          hRaf = 0;
        }
        return cPl(l, s.clr);
      }
      if (hRaf) {
        caf(hRaf);
        hRaf = 0;
      }
      const {
          row,
          px,
          py,
          pw,
          ph
        } = s,
        pk = `${pw}:${ph}:${px}:${py}:${row === lRow ? 1 : 0}`;
      if (!f && pk === pKey && g1(mP, VIS)) return;
      pKey = pk;
      const sn = !!(f || !lRow || lRow === row || isRed());
      s1(mP, DINST, sn);
      if (pw !== pW) {
        mP.style.width = `${pw}px`;
        pW = pw;
      }
      mP.style.transform = `translate3d(${px}px,${py}px,0) scaleY(${(ph / 34).toFixed(4)})`;
      sa(mP, VIS, '1');
      sa(l, M_RDY, '1');
      lRow = row;
      if (sn && hR()) {
        caf(mRaf);
        mRaf = raf(() => {
          mRaf = 0;
          if (!dF && mP) ra(mP, DINST);
        });
      }
    };
    const sPl = f => {
      if (!dF && doc) {
        const l = gL();
        aPl(l, rPl(l, col, isHome(), f), f);
      }
    };
    const rPI = () => {
      const t = S(doc?.getElementById?.('ag-prism-part-hide-css')?.textContent);
      if (t === pCss) return;
      pCss = t;
      pI.clear();
      const re = /data-sidebar-section(?:-drop)?-id="([^"]+)"/g;
      let m;
      while (m = re.exec(t)) pI.add(m[1].replace(/\\(.)/g, '$1'));
    };
    const iHH = (h, l) => {
      if (dead(h)) return TR;
      const isP = hasC(h, `${PP}proj-btn`),
        cG = isP ? cl(h, `.${PP}grid[data-collapsed="1"]`) || (cl(h, `.${PP}section[data-collapsed="true"]`) ? cl(h, `.${PP}grid`) : N) : N;
      for (let g = !!cG, c = h; c && c !== l && c !== doc && c !== de(); c = pOf(c)) {
        if (c.hidden === TR || gt(c, AHID) || g1(c, 'data-ch17-hidden') || g1(c, 'data-ag-pp-hidden')) return TR;
        if (!isP && pI.size) {
          const id = ga(c, `${SS}drop-id`) || ga(c, `${SS}id`);
          if (id && pI.has(id)) return TR;
        }
        const s = c.style;
        if (s?.display === 'none' || !g && (s?.visibility === 'hidden' || s?.pointerEvents === 'none')) return TR;
        if (c === cG) g = FL;
      }
      return FL;
    };
    const wsHdrs = l => {
      if (!l?.querySelectorAll) return [];
      rPI();
      return [...qsa(l, `.${PP}proj-btn`), ...qsa(l, PROJ_HDR)].filter(h => !iHH(h, l));
    };
    const cWs = l => {
      const o = [],
        sI = new St(),
        sN = new St();
      for (const h of wsHdrs(l)) {
        if (o.length >= 14) break;
        const n = wsName(h),
          id = wsId(h),
          nm = n.toLowerCase();
        if (!n || (id ? sI.has(id) : sN.has(nm))) continue;
        if (id) sI.add(id);
        sN.add(nm);
        const g = cl(h, `.${PP}project`) || cl(h, `[${SS}drop-id],[${SS}id]`) || cl(h, T('project-header-container'))?.parentElement || h.parentElement?.parentElement;
        let ac = FL,
          tr = 'none';
        for (const r of qsa(g, `${ROW_SB},${ROW_PP}`)) {
          if (isSel(r)) ac = TR;
          const t = toTier(ga(qs(r, SLOT_S), DST) || (qs(r, NAT_SP) ? TH : ID));
          if (TRANK[t] > TRANK[tr]) tr = t;
        }
        o.push({
          id,
          name: n,
          norm: nm,
          active: ac,
          tier: tr
        });
      }
      return o;
    };
    const eWs = (id, nm) => {
      wExp = TR;
      mC = 0;
      const tb = gTb();
      ra(de(), CS_COL);
      if (iAM() && dispSb(TR)) sSy(0);else if (gf(tb, AEXP)) ok(() => tb.click());
      sSy(20);
      setT('exp', () => {
        const hs = wsHdrs(gL()),
          lv = id && hs.find(h => wsId(h) === id) || hs.find(h => wsName(h).toLowerCase() === nm) || N;
        if (dead(lv)) return;
        const sc = cl(lv, `.${PP}section[data-collapsed="true"]`);
        if (sc) ok(() => qs(sc, `.${PP}sec-toggle`)?.click?.());
        if (gf(lv, AEXP)) ok(() => lv.click());
        ok(() => lv.scrollIntoView?.({
          block: 'nearest',
          behavior: isRed() ? 'auto' : 'smooth'
        }));
        if (hE && hE !== lv) ra(hE, WS_HI);
        hE = lv;
        sa(lv, WS_HI, '1');
        if (iF(root.setTimeout)) setT('hi', () => {
          if (hE) ra(hE, WS_HI);
          hE = N;
        }, 700, 1);
      }, 95, 1);
    };
    const sRl = (la, na, kp) => {
      const h = de();
      if (!h) return;
      const k = isB(kp) ? kp : shK();
      setKeep(k);
      const nx = isB(na) ? na : iCN(k);
      if (!rInit) {
        rInit = TR;
        wExp = !nx;
      }
      const ch = nx !== col;
      if (ch && !nx) wExp = TR;
      col = nx;
      s1(h, COL_A, nx);
      sLc(nx, isHome());
      if (ch) {
        pD = TR;
        hideTip();
        const d = {
          expanded: !nx,
          collapsed: nx
        };
        ok(() => {
          if (iF(root.CustomEvent)) root.dispatchEvent?.(new root.CustomEvent('ag-borealis-sidebar-toggle', {
            detail: d
          }));
          root.__agPrismBorealis?.onSidebarToggle?.(d);
        });
      }
      const l = la !== undefined ? la : gL();
      if (!l) return;
      if (!rBox || pn(rBox) !== l) {
        rm(rBox);
        rBox = mk(doc, 'div', `${RL}monograms`, {
          role: 'list'
        }, 1);
        app(l, rBox);
        rSig = '';
      }
      if (!nx) return;
      const wl = cWs(l),
        sg = wl.map(w => `${w.id || w.norm}:${w.name}:${w.active ? 1 : 0}:${w.tier}`).join('|');
      if (sg === rSig) return;
      rSig = sg;
      while (rBox.firstChild) rBox.removeChild(rBox.firstChild);
      if (!wl.length) return;
      app(rBox, mk(doc, 'div', `${RL}divider`, {
        [AHID]: 'true'
      }));
      const kit = kitOf();
      for (const w of wl) {
        const b = mk(doc, 'button', `${RL}mono-btn`, {
          role: 'listitem',
          [R_TIP]: w.name,
          [R_TIER]: w.tier,
          [AL]: w.name
        });
        b.type = 'button';
        if (w.id) sa(b, 'data-project-id', w.id);
        if (w.active) sa(b, DACT, '1');
        const f = ok(() => kit?.iconWorkspaceFolder?.(16));
        if (f) {
          tagKit(f);
          app(b, f);
        } else tx(b, w.name.slice(0, 1).toUpperCase());
        if (w.tier !== 'none') app(b, mk(doc, 'span', `${RL}status-dot`, {
          'data-tier': w.tier,
          [AHID]: 'true'
        }));
        b.addEventListener('click', () => {
          hideTip();
          eWs(w.id, w.norm);
        });
        app(rBox, b);
      }
    };
    const rBt = f => {
      const l = gL(),
        k = shK(),
        nc = iCN(k),
        hm = isHome();
      if (nc !== col || hm !== lHome || k !== kA) pD = TR;
      lHome = hm;
      if (l && l !== oL) obL(l);
      const wr = !!(f || lD || sD);
      if (f) {
        pRf();
        syncSet(gSb() || doc, 1);
        sSt(l, TR);
      } else if (lD || sD) {
        pRf();
        sSt(l, FL);
      }
      sRl(l, nc, k);
      sCS();
      if (!nc && !hm && (pD || wr || l !== mL) && hR()) {
        if (!pRaf) pRaf = raf(() => {
          pRaf = 0;
          sPl(FL);
        });
        return;
      }
      aPl(l, rPl(l, nc, hm, FL), FL);
    };
    const sSy = ms => setT('loc', () => rBt(FL), ms == N ? 16 : ms),
      bSt = () => {
        const st = getSt();
        if (!st || !iF(st.subscribe) || uSt && sS0 === st) return;
        if (uSt) {
          ok(uSt);
          uSt = sS0 = N;
        }
        const i0 = gSt(st);
        lSb = i0?.sideBar || N;
        lSp = i0?.sidePanel || N;
        lS2 = i0?.sidePanelV2 || N;
        lTs = i0?.trajectorySummaries?.indexes || N;
        lSm = i0?.trajectorySummaries?.summaries || N;
        lOp = isB(lSb?.isOpen) ? lSb.isOpen : N;
        sS0 = st;
        uSt = ok(() => st.subscribe(() => {
          if (dF) return;
          const c = gSt(st),
            sb = c?.sideBar || N,
            s0 = c?.sidePanel || N,
            s2 = c?.sidePanelV2 || N,
            ti = c?.trajectorySummaries?.indexes || N,
            su = c?.trajectorySummaries?.summaries || N;
          if (ti !== lTs || su !== lSm) {
            lTs = ti;
            lSm = su;
            evD();
          }
          if (sb === lSb && s0 === lSp && s2 === lS2) return;
          const sc = s0 !== lSp || s2 !== lS2;
          lSb = sb;
          lSp = s0;
          lS2 = s2;
          const op = isB(sb?.isOpen) ? sb.isOpen : N,
            pv = lOp;
          lOp = op;
          if (pv === TR && op === FL && sb?.wasAutoClosed !== TR) {
            const n = nowMs();
            if (n - mC > 600 && vw() >= MIN_KW && n >= fC && iF(st.dispatch)) {
              fC = n + 1200;
              wExp = TR;
              const run = () => {
                if (dF || nowMs() - mC <= 600 || vw() < MIN_KW) return;
                const s = getSb(st);
                if (s?.isOpen === FL && s?.wasAutoClosed !== TR) {
                  dispSb(TR);
                  sSy(0);
                }
              };
              iF(Promise) ? Promise.resolve().then(run) : run();
              return;
            }
          }
          if (pv !== op || sc && vw() >= MIN_KW && vw() < MUTEX_W) {
            pD = TR;
            sSy(0);
          }
        })) || N;
      };
    const iMx = e => {
      if (!iAM()) return FL;
      const st = getSt();
      if (!iF(st?.dispatch)) return FL;
      const wo = g1(de(), CS_COL) ? TR : getSb(st)?.isOpen !== TR;
      ok(() => {
        e.preventDefault?.();
        e.stopPropagation?.();
        e.stopImmediatePropagation?.();
      });
      if (wo) {
        wExp = TR;
        mC = 0;
        ra(de(), CS_COL);
      } else {
        wExp = FL;
        mC = nowMs();
      }
      dispSb(wo);
      setKeep(shK());
      pD = TR;
      sSy(0);
      return TR;
    };
    const sWa = () => {
      bSt();
      if (!lsns.length && doc?.addEventListener) {
        const addL = (t, ev, fn, c) => {
            if (t?.addEventListener) {
              t.addEventListener(ev, fn, c);
              lsns.push([t, ev, fn, c]);
            }
          },
          dL = (ev, fn) => addL(doc, ev, fn, TR),
          rL = (ev, fn) => addL(root, ev, fn, FL),
          cDr = v => () => {
            nDr = v;
            if (tA) hideTip();
          },
          rDr = () => {
            nDr = FL;
          };
        const flM = () => {
          const c = getSb(),
            ex = isB(c?.isOpen) ? c.isOpen && !g1(de(), CS_COL) : !col;
          if (ex) {
            wExp = FL;
            mC = nowMs();
          } else {
            wExp = TR;
            mC = 0;
          }
        };
        dL('pointerover', e => {
          if (nowMs() < sU || iDR()) return;
          if (e.buttons > 0 || nDr) {
            if (tA) hideTip();
            return;
          }
          const tg = e.target;
          if (!tg || tg.nodeType !== 1) return;
          if (!col) {
            const sb = gSb() || (oL && !dead(oL) ? oL : N);
            if (sb && !sb.contains?.(tg) && !extS && !hasC(tg, SLOT_CLS) && !hasC(pOf(tg), SLOT_CLS)) return;
          }
          const s = cl(tg, SLOT_S);
          if (s) {
            if (s !== tA) showTip(s, 'status');
            return;
          }
          if (col) {
            const b = cl(tg, R_TIP_S);
            if (b && b !== tA) showTip(b, 'rail');
          } else if (cl(tg, `${ROW_SB},${ROW_PP}`)) setT('hc2', () => {
            if (qs(doc, HC_SEL)) sSt(gL(), FL);
          }, 340, 1);
        });
        dL('pointerout', e => {
          const rt = e.relatedTarget,
            tg = e.target;
          if (tA && (!rt || !tA.contains?.(rt)) && (tg === tA || tA.contains?.(tg))) hideTip();
        });
        dL('pointerdown', cDr(FL));
        dL('dragstart', cDr(TR));
        dL('dragend', rDr);
        dL('drop', rDr);
        dL('click', e => {
          const tg = e.target,
            tb = cl(tg, TOGGLE_SEL);
          if (tb && !cl(tb, AUX_EXCL) && !iMx(e)) flM();
          const h = cl(tg, CLK_SYNC);
          if (h) {
            if (!cl(h, `${PROJ_HDR},.${PP}proj-btn`)) lD = TR;
            pD = TR;
            sSy(18);
          }
          if (cl(tg, Ts('conversation-view', 'interaction-takeover-card', 'inline-permission-card', 'computer-permissions-card', 'ask-question-entry'))) for (const r of slots.values()) if (r.state === AP || r.state === Q) {
            const ac = () => {
              lD = TR;
              sSy(0);
            };
            lD = TR;
            setT('ac1', ac, 350, 1);
            setT('ac2', ac, 1200, 1);
            break;
          }
        });
        rL('ag-br:drag-end', () => {
          pD = TR;
          sPR();
        });
        rL('ag-prism:conv-state-change', evD);
        const onKd = e => {
          if (!e || e === lKd || e.defaultPrevented || isEdit(e.target)) return;
          const k = S(e.key),
            br = k === '[' && !e.ctrlKey && !e.metaKey && !e.altKey,
            mb = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && k.toLowerCase() === 'b';
          if (!br && !mb) return;
          lKd = e;
          if (mb && iMx(e)) return;
          flM();
        };
        if (root !== doc && iF(root.addEventListener)) addL(root, 'keydown', onKd, TR);
        dL('keydown', onKd);
        rL('blur', () => {
          nDr = FL;
          hideTip();
        });
        rL('resize', () => {
          hideTip();
          const k = shK();
          if (k !== kA) setKeep(k);
          pD = TR;
          sSy(24);
        });
      }
      if (!hObs && de()) hObs = mkObs(de(), {
        attributes: TR,
        attributeFilter: [CS_COL, CS_RES, CS_DRAG, BR_HOME, CS_BLUR, BR_MOT, CS_MOT, CS_PM, CS_IGRM]
      }, ms => {
        let ly = 0,
          mt = 0;
        for (const m of ms || []) {
          const a = m?.attributeName;
          if (!a || a === CS_COL || a === CS_RES || a === CS_DRAG || a === BR_HOME) ly = 1;else mt = 1;
        }
        if (mt) ok(() => eng?.refreshReducedMotion?.());
        if (ly && !iDR()) {
          const k = shK();
          if (k !== kA) setKeep(k);
          pD = TR;
          sSy(0);
        }
      });
      const tb = gTb();
      if (tb !== oT) {
        off(tObs);
        tObs = N;
        oT = tb;
        if (tb) tObs = mkObs(tb, {
          attributes: TR,
          attributeFilter: [AEXP]
        }, () => {
          const k = shK();
          if (k !== kA) {
            setKeep(k);
            rBt(FL);
            return;
          }
          pD = TR;
          sSy(0);
        });
      }
    };
    const sync = (np, ns, ovO = FL, sbL = FL) => {
      if (dF) return;
      const nm = np === 'light' ? 'light' : 'dark',
        ch = nm !== pol;
      pol = nm;
      if (isB(ns)) sus = ns;
      if (ch) lD = TR;
      if ((ovO || sbL) && !ch && !lD && !sD && !pD && oL && oL === gL()) return sbL && nowMs() < sU ? undefined : sSt(oL, FL);
      if (sbL && !ch && nowMs() < sU) {
        sSy(Math.max(80, Math.ceil(sU - nowMs()) + 16));
        return;
      }
      sWa();
      rBt(TR);
      if (eng) {
        if (ch) eng.setTheme(pol);
        eng.refreshReducedMotion();
      }
    };
    const setSuspended = f => {
      const n = !!f;
      if (n === sus) return;
      sus = n;
      if (n) hideTip();
      eng?.refreshReducedMotion?.();
    };
    const destroy = () => {
      if (dF) return;
      dF = TR;
      nDr = FL;
      hideTip();
      for (const k in Tms) if (Tms[k]) {
        cT(Tms[k]);
        Tms[k] = 0;
      }
      caf(mRaf);
      caf(pRaf);
      caf(hRaf);
      mRaf = pRaf = hRaf = 0;
      if (hE) {
        ra(hE, WS_HI);
        hE = N;
      }
      off(hObs);
      off(tObs);
      hObs = tObs = oT = N;
      dtL();
      for (const [t, ev, fn, c] of lsns) ok(() => t.removeEventListener?.(ev, fn, c));
      lsns.length = 0;
      ok(uSt);
      uSt = sS0 = lSb = lSp = lS2 = lTs = lSm = lOp = lKd = N;
      ok(() => eng?.destroy?.());
      eng = N;
      if (kA || g1(de(), KEEP_A)) {
        ra(de(), KEEP_A);
        sp(de(), KEEP_W, N);
      }
      kA = FL;
      ra(de(), COL_A);
      for (const e of qsa(doc, `[${RAIL_A}],[${HM_A}]`)) {
        ra(e, RAIL_A);
        ra(e, HM_A);
      }
      ra(mL, M_RDY);
      rm(mP);
      rm(rBox);
      rm(tE);
      mL = mP = rBox = tE = tX = lRow = lcSb = lcTm = N;
      pKey = '';
      lcK = '';
      sD = extS = FL;
      dAll = TR;
      pI.clear();
      oM.clear();
      const cM = (m, a, fn) => {
        for (const [k, v] of m) {
          if (a) ra(k, a);
          rm(fn ? fn(v) : v);
        }
        m.clear();
      };
      const cS = (s, a, p) => {
        for (const e of s) {
          ra(e, a);
          if (p) sp(e, p, N);
        }
        s.clear();
      };
      cM(mCar, SET_OP);
      cM(mAv, SET_AV, v => v.wrap);
      cM(slots, N, v => v.slot);
      cS(mR, ROW_ACT);
      cS(mT, ROW_TM);
      cS(rS, REP_SP, 'display');
    };
    return {
      sync,
      setSuspended,
      destroy,
      getDebugState: () => ({
        polarity: pol,
        suspended: sus,
        isCollapsed: col,
        userWantedExp: wExp,
        auxKeepActive: kA,
        storeBound: !!uSt,
        mountedCaretCount: mCar.size,
        mountedAvatarCount: mAv.size,
        statusSlotCount: slots.size,
        engineEntryCount: eng?.entries?.size ?? 0,
        mercuryReady: g1(mL, M_RDY),
        rafActive: !!eng?.isRafActive?.()
      })
    };
  }
  mods.createIconsStatusController = createIconsStatusController;
})(typeof window !== 'undefined' ? window : globalThis);

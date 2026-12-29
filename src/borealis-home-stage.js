(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules || (root.__agPrismBorealisModules = {});
  if (mods.homeStage) return;
  const isFn = f => typeof f === 'function',
    F = false,
    Y = true,
    V3 = 'velvet3d',
    BPR = '__agPrismBorealis';
  function createHomeStageController(doc, opts) {
    const {
        onPresetSelected: onPS,
        onSkinSelected: onSS,
        onOrbModeSelected: onOM,
        initialSkin: iSk,
        initialOrbMode: iOM,
        themePrefs: tPf
      } = opts || {},
      hh = mods.homeHelpers || {},
      ht = mods.homeTheater || {},
      u = hh.u || {};
    const P_IDS = hh.PRESET_IDS || ['terracotta', 'lilac_mint', 'porcelain', 'deep_night'],
      P_SP = hh.PRESET_SPECS || {},
      normPr = hh.normalizePresetId || (id => P_SP[id] ? id : 'terracotta'),
      rSt0 = hh.resolveStudio;
    const {
        T,
        qs,
        sa,
        ga,
        ra,
        rect,
        addAll,
        hasHole,
        isMOff,
        bindTpSurge,
        rAF,
        cAF
      } = u,
      mk = (t, c, a, txt) => u.mkNode(doc, t, c, a, txt),
      mkC = (c, a) => mk('canvas', c, a),
      vw = () => Number(root.innerWidth) || 1280,
      nM = () => Date.now(),
      mr = Math.round;
    const DA = 'data-ag-',
      BR = s => DA + 'borealis-' + s,
      CS = s => DA + 'cs-' + s,
      AB = s => DA + 'br-' + s,
      B = 'ag-br-',
      HB = B + 'home-',
      BH = 'borealis-home-',
      DV = 'data-visible',
      DD = 'data-drawer',
      CF = 'data-composer-focused';
    const IB_SEL = T('agent-input-box'),
      CV_SEL = T('conversation-view'),
      TB_SEL = `${T('sidebar-toggle')},${T('toggle-sidebar-button')}`,
      NAV_SEL = `${T('sidebar-split')}>div:first-child,${T('conversation-row-sidebar')},.ag-prism-part-conv-row,.ag-pp-cw,a[href*="/c/"],${T('nav-back-button')},${T('nav-forward-button')}`,
      ACT_A = BR('home-active'),
      PR_A = BR('preset'),
      OM_A = BR('orb-mode'),
      OM_EV = 'ag-br:orb-mode-change',
      PAS = {
        passive: Y
      };
    const nSk = v => /^(classic|aurora|mint_sky|amber_gold)$/.test(v) ? v : '',
      oL = () => mods.homeOrbLite,
      vOm = v => v === 'static' || v === 'liquid2d' ? 'static' : v === V3 ? V3 : '',
      nOm = v => oL()?.normalizeOrbMode ? oL().normalizeOrbMode(v) : vOm(v) || V3;
    const hE = doc?.documentElement,
      iP = ga(hE, BR('polarity')) === 'dark' ? 'dark' : 'light',
      hP = ga(hE, PR_A),
      ui = {},
      st = {
        id: P_SP[hP] ? hP : iP === 'dark' ? 'deep_night' : 'terracotta',
        p: iP
      };
    let fluidHost = null,
      orbHost = null,
      propsHost = null,
      epop = null,
      epi = null,
      ecl = null,
      egl = null,
      eth = null,
      velvetLoader = null,
      eit = null,
      eis = null,
      ejl = null,
      egz = null,
      elv = null;
    const s0 = nSk(iSk) || nSk(tPf?.orbSkin) || nSk(tPf?.borealis?.orbSkin) || nSk(ht.readSavedSkin?.()),
      om0 = vOm(iOM) || vOm(tPf?.orbMode) || vOm(tPf?.borealis?.orbMode) || vOm(ga(hE, OM_A)) || vOm(oL()?.readSavedOrbMode?.());
    let appPr = '',
      appPol = '',
      skI = s0 || 'classic',
      hasSk = !!s0,
      orbModeId = om0 || V3,
      inited = F,
      whipRgb = [.32, .59, 1];
    const isLM = () => orbModeId !== V3;
    if (hE) sa(hE, OM_A, orbModeId);
    let susp = F,
      eSu = F,
      vSu = F,
      vtS = F,
      vtT = 0,
      pTm = 0,
      pEc = F,
      pShk = F,
      red = F,
      eRd = F,
      pHid = !!doc?.hidden,
      dead = F,
      cFoc = F,
      compF = F,
      navOut = F,
      cRdy = F,
      wasAct = F,
      lOrb = null,
      lPd = null,
      oOk = F,
      lConv = F,
      lSC = 0,
      lDr = 0,
      lHA = 0,
      cch = F,
      rCalm = 0,
      rPend = 0,
      rCol = '',
      orbReady = F,
      orbRepairing = F;
    let gen = 0,
      homeW = 0,
      uReqAt = 0,
      sAt = 0,
      uSig = '',
      sId = 0,
      sSw = 0,
      bgT = 0,
      ro = null,
      tx = -999,
      ty = -999,
      layRaf = 0,
      lPr = F,
      lSn = F,
      lPop = F,
      popT = 0,
      wR1 = 0,
      wR2 = 0,
      wR3 = 0,
      pmR = 0,
      pmE = null,
      pmY = 0,
      bR1 = 0,
      bR2 = 0;
    const vReq = {
        pile: F,
        normal: F
      },
      tmrs = new Set(),
      asTmrs = new Set();
    let pBtns = [],
      sBtns = [],
      lsns = [],
      vtL = [];
    const hEl = () => doc?.documentElement,
      dSub = () => elv?.getRestSubtitle?.() || ht.DEFAULT_SUBTITLE,
      yld = () => {
        eth?.yieldActivity?.();
        elv?.noteActivity?.();
      },
      nF = fn => rAF && isFn(root.requestAnimationFrame) ? rAF(fn) : (fn(), 0),
      cTo = id => id && root.clearTimeout?.(id),
      mid = r => ({
        x: r.left + r.width * .5,
        y: r.top + r.height * .5
      });
    const aG = g0 => !dead && gen === g0 && iLv() && !vSu,
      ok = fn => {
        try {
          return fn();
        } catch {}
      },
      addT = (s, fn, ms) => {
        if (!isFn(root.setTimeout)) return 0;
        const id = root.setTimeout(() => {
          s.delete(id);
          if (!dead) fn();
        }, ms);
        s.add(id);
        return id;
      };
    const af = (fn, ms) => addT(tmrs, fn, ms),
      aA = (fn, ms) => addT(asTmrs, fn, ms),
      clrSet = s => {
        for (const id of s) cTo(id);
        s.clear();
      },
      clrT = id => {
        if (id) {
          tmrs.delete(id);
          cTo(id);
        }
      },
      clrAs = id => {
        if (id) {
          asTmrs.delete(id);
          cTo(id);
        }
        return 0;
      },
      cPk = () => {
        pTm = clrAs(pTm);
      };
    const hCv = c => {
        if (c?.style) {
          c.style.transition = red ? '' : 'opacity .16s ease';
          c.style.opacity = '0';
        }
      },
      sCv = c => {
        if (!c?.style || c.style.opacity !== '0') return;
        if (red) {
          c.style.transition = c.style.opacity = '';
          return;
        }
        c.style.opacity = '1';
        af(() => {
          if (c.style?.opacity === '1') c.style.transition = c.style.opacity = '';
        }, 180);
      };
    const lsn = (t, ev, fn, o) => {
        if (t?.addEventListener) {
          t.addEventListener(ev, fn, o);
          lsns.push([t, ev, fn, o]);
        }
      },
      offL = a => {
        for (const [t, e, f, o] of a) ok(() => t?.removeEventListener?.(e, f, o));
        a.length = 0;
      },
      dHd = (el, h) => {
        if (el?.style) el.style.display = h ? 'none' : '';
      },
      cl = (el, s) => el?.closest?.(s),
      gRl = () => qs(doc, `${T('sidebar-split')} > div:first-child`),
      gIB = () => qs(ui.hh, IB_SEL);
    const eRW = () => ui.railW >= 40 ? ui.railW : gCl() === '1' ? 56 : 252,
      rEx = () => gCl() !== '1' && eRW() > 120,
      eP = () => st.id,
      cS = () => rSt0 ? rSt0(eP(), st.p) : null,
      gaH = k => ga(hEl(), k),
      gCl = () => gaH(BR('sidebar-collapsed')) || gaH(CS('sidebar-collapsed')) || '0',
      isBat = () => gaH(AB('battery')) === 'on' || gaH(CS('battery')) === 'on';
    const isRed = () => !!(eRd || isMOff(doc) || gaH(BR('motion')) === 'reduced'),
      isLite = () => gaH(BR('motion')) === 'subtle' || isBat(),
      isEco = () => {
        const pm = gaH(CS('perf-mode'));
        return Boolean(doc?.hidden || isBat() || pm === 'performance' || pm === 'eco');
      };
    const setEngineMotion = (x, v) => x?.setReducedMotion?.(v),
      pRd = () => {
        red = isRed();
        for (const x of [fluidHost, orbHost, propsHost]) setEngineMotion(x, red);
        elv?.syncMotion?.();
      },
      sAn = () => {
        eit?.finish?.();
        ejl?.stop?.();
      };
    const sAt0 = s => {
      if (!s) return;
      const h = hEl();
      if (h && ga(h, PR_A) !== st.id) sa(h, PR_A, st.id);
      if (ui.stage) {
        sa(ui.stage, 'data-env', s.studioId);
        sa(ui.stage, DD, rEx() ? 'open' : 'closed');
      }
    };
    const iLv = () => !!ui.stage?.isConnected,
      tAx = (el, w) => ht.tagHomeAuxDom?.(doc, el, ui, w),
      surg = () => mods.homeSurge,
      destroyEngine = x => ok(() => x?.destroy?.()),
      setEngineSuspended = (x, v) => x?.setSuspended?.(v),
      swp = (a, d) => epi?.triggerSweep?.(a, d),
      lift = a => propsHost?.gentleLiftAll?.(a),
      tBt = a => fluidHost?.pulseTypingBeat?.(a),
      sCp = v => fluidHost?.setComposerActive?.(v),
      sCl = (s, i) => ecl?.syncPresetDefault?.(s.defaultClockShape, i),
      wSk = s => ht.writeSavedSkin?.(s),
      hPld = b => ht.hasComposerPayload?.(b);
    const fireSurge = (cx, cy, p) => surg()?.triggerSendBreakthrough?.(cx, cy, p),
      whip = (n, a) => orbHost?.triggerWhip?.(n, a),
      pulse = (x, y, a) => fluidHost?.triggerRadialPulse?.(x, y, a),
      dis = (ev, d) => ok(() => {
        if (isFn(root.CustomEvent) && isFn(root.dispatchEvent)) root.dispatchEvent(new root.CustomEvent(ev, {
          detail: d
        }));
      });
    const pntO = () => orbHost?.paintNow?.(),
      setM = m => orbHost?.setAiMode?.(m),
      popA = () => epop?.getActive?.() || null,
      popP = () => epop?.syncPosition?.(),
      pLay = () => propsHost?.syncLayout?.(),
      onClk = (el, fn) => el.addEventListener('click', fn),
      sGz = (k, x, y) => egz?.setSource?.(k, x, y),
      isOff = () => red || susp;
    const setSk = (s, i, p, f) => orbHost?.setSkin?.(s, {
        instant: !!i,
        persist: !!p,
        fx: !!f
      }),
      pTy = p => root.__agBrAudio?.play?.('toy', {
        pitch: p
      }),
      cTap = () => root.__agBrAudio?.play?.('tap');
    const P_PITCH = {
        terracotta: .88,
        lilac_mint: 1,
        porcelain: 1.12,
        deep_night: 1.24
      },
      S_PITCH = {
        classic: .92,
        aurora: 1.04,
        mint_sky: 1.16,
        amber_gold: 1.28
      },
      PROP_PITCH = {
        prism_star: 1.22,
        brace_sculpture: .94,
        torus_pair: 1.08,
        glass_keycap: 1.3
      };
    const sWh = () => {
      const pol = cS()?.polarity || st.p;
      whipRgb = ht.resolveWhipTintRgb ? ht.resolveWhipTintRgb(pol, skI) : pol === 'dark' ? [1, 1, 1] : [.32, .59, 1];
      if (ui.wc?.style) ui.wc.style.filter = 'none';
      orbHost?.setWhipTintRgb?.(whipRgb);
    };
    const p1 = h => {
      if (!h || dead || doc?.hidden) return;
      ok(() => {
        if (h.isSuspended?.()) {
          setEngineSuspended(h, F);
          setEngineSuspended(h, Y);
        } else h.paintNow?.();
      });
    };
    const sFr = () => {
      if (dead || doc?.hidden) return;
      const s = cS();
      if (s) fluidHost?.setPalette?.(s.fluid, Y);
      if (fluidHost?.isSuspended?.()) p1(fluidHost);
      p1(orbHost);
      p1(propsHost);
      if (fluidHost) for (const c of [ui.bg, ui.sg]) sCv(c);
      if (orbHost && orbReady) {
        sCv(ui.oc);
        if (!isLM()) sCv(ui.wc);
      }
      if (propsHost) sCv(ui.pr);
    };
    const sSP = (wR, sr = rect(ui.stage), ib = gIB(), br0, bar0) => {
      if (!ui.sw || !sr) return;
      const br = br0 || rect(ib),
        bar = bar0 || (wR && eis ? rect(ui.br) : null);
      let topY = Infinity;
      const probe = el => {
        const r = el === ib ? br : rect(el);
        if (r && r.width > 10 && r.height > 8 && r.top > sr.top + 40 && r.top < topY) topY = r.top;
      };
      probe(ui.wsBar || qs(ui.hh, '[data-ag-br-home-ws-bar="1"]'));
      if (ui.hh) {
        if (ht.WS_TRIG_SEL) for (const el of u.qsa(ui.hh, ht.WS_TRIG_SEL)) probe(el);
        const pv = ib?.previousElementSibling;
        if (pv && pv !== ui.stage && pv !== ui.pop && pv !== ui.greetWrap && pv !== ui.wsBar) probe(pv);
      }
      probe(ib);
      if (wR) eis?.syncPosition(sr, br, bar);
      if (sr.height >= 160 && topY < Infinity) ui.sw.style.setProperty('--ag-br-sub-bottom', `${Math.max(220, Math.min(mr(sr.height - 96), mr(sr.bottom - topY + 16)))}px`);
    };
    const sSb = (text, holdMs = 3400, pos) => {
      if (!ui.sw || !ui.sb || dead) return;
      clrT(sId);
      clrT(sSw);
      sId = sSw = 0;
      if (!text) return sa(ui.sw, 'data-idle', 'true');
      if (!pos) sL();
      sa(ui.sw, 'data-idle', 'false');
      const swC = on => ui.sb?.classList?.toggle?.(B + 'sub-swap', on);
      if (ui.sb.textContent && ui.sb.textContent !== text && !red && !susp) {
        sa(ui.sb, 'data-swapping', 'true');
        swC(Y);
        sSw = af(() => {
          sSw = 0;
          if (ui.sb) {
            sL();
            ui.sb.textContent = text;
            ra(ui.sb, 'data-swapping');
            swC(F);
          }
        }, 120);
      } else {
        ra(ui.sb, 'data-swapping');
        swC(F);
        ui.sb.textContent = text;
      }
      if (holdMs > 0) sId = af(() => {
        sId = 0;
        elv ? rSub() : sa(ui.sw, 'data-idle', 'true');
      }, holdMs);
    };
    const rSub = () => cFoc && ht.FOCUS_SUBTITLE ? sSb(ht.FOCUS_SUBTITLE, 0) : sSb(dSub(), elv ? 0 : 3400);
    const invG = () => {
        oOk = F;
        lPd = null;
      },
      zC = c => {
        if (c) c.width = c.height = 0;
      };
    const mkPd = (sr, o, b) => sr && sr.width >= 10 ? {
      cx: o.cx - sr.left,
      cy: o.cy - sr.top,
      diameter: Math.max(220, Math.min(sr.width < 820 ? 256 : 392, o.r * 5.72)),
      composerX: b ? b.left + b.width * .5 - sr.left : sr.width * .5,
      composerY: b ? b.top + b.height * .5 - sr.top : sr.height * .78
    } : null;
    const orbOf = (r, sr) => {
      if (r && r.width > 10) {
        const m = mid(r);
        oOk = Y;
        return lOrb = {
          cx: m.x,
          cy: m.y,
          r: r.width * .5
        };
      }
      const s = sr ?? rect(ui.stage);
      oOk = F;
      return lOrb = {
        cx: (s?.left || 0) + (s?.width || 1180) * .62,
        cy: (s?.top || 0) + (s?.height || 860) * .34,
        r: 68
      };
    };
    const gOC = () => oOk && lOrb ? lOrb : orbOf(rect(ui.os));
    const sEx = ocR => {
      const r = ocR || (fluidHost?.setExclusionZone && ui.oc ? rect(ui.oc) : null);
      if (r?.width > 0 && r.height > 0) {
        const m = mid(r);
        fluidHost?.setExclusionZone?.({
          cx: m.x,
          cy: m.y,
          halfW: r.width * .5,
          halfH: r.height * .5
        });
      }
    };
    const sB = hp => eis?.syncBloom?.({
      introReady: cRdy,
      islandOpen: !!popA(),
      hasPayload: !!hp,
      focused: cFoc
    });
    const sCpIn = b => {
      const cs = ht.readComposerState?.(b) || {
        has: !!hPld(b),
        len: 0
      };
      if (b) lDr = cs.has ? nM() : 0;
      sB(cs.has);
      return cs;
    };
    const runLay = (wp, ws) => {
      const sg = ui.stage;
      if (!sg || dead || !iLv() || vSu) return;
      const sr = rect(sg),
        ib = gIB(),
        br = rect(ib),
        bar = eis ? rect(ui.br) : null,
        ocR = fluidHost?.setExclusionZone && ui.oc ? rect(ui.oc) : null,
        osR = ui.os ? rect(ui.os) : null,
        o = orbOf(osR, sr);
      lPd = oOk ? mkPd(sr, o, br) : null;
      epi?.invalidateLayout?.();
      if (ocR) sEx(ocR);
      sSP(Y, sr, ib, br, bar);
      eis?.syncContext?.(ui.hh);
      sB(hPld(ib));
      popP();
      if (wp) pLay();
      if (ws && susp) sFr();
    };
    const sL = (wp, ws) => {
        if (wp) lPr = Y;
        if (ws) lSn = Y;
        if (layRaf || dead) return;
        layRaf = nF(() => {
          const p = lPr,
            s = lSn;
          layRaf = 0;
          lPr = lSn = F;
          runLay(p, s);
        });
      },
      sI = () => sL();
    const gPd = () => {
      if (oOk && lPd) return lPd;
      const sr = rect(ui.stage);
      if (!sr || sr.width < 10) return null;
      const p = mkPd(sr, gOC(), rect(gIB()));
      return oOk ? lPd = p : p;
    };
    const tJl = btn => {
      if (!btn || red || susp) return;
      ra(btn, 'data-jelly');
      nF(() => {
        if (!dead && btn.isConnected) {
          sa(btn, 'data-jelly', 'true');
          af(() => ra(btn, 'data-jelly'), 380);
        }
      });
    };
    const nD = b => {
        if (b) lDr = hPld(b) ? nM() : 0;
      },
      hD = b => Boolean(hPld(b) || lDr > 0 && nM() - lDr < 1800);
    const sDk = dl => {
      const eff = eP(),
        curSk = skI || 'classic',
        ap = popA(),
        po = !!ap;
      for (const b of pBtns) sa(b, 'aria-pressed', ga(b, 'data-preset') === eff);
      for (const b of sBtns) sa(b, 'aria-pressed', ga(b, 'data-skin') === curSk);
      sa(ui.qb, 'data-expanded', ap === 'quotas');
      sa(ui.ob, 'data-expanded', ap === 'overview');
      sa(ui.hh, 'data-island-open', po);
      fluidHost?.setForegroundFocus?.(po);
      if (po !== lPop) {
        lPop = po;
        invG();
        clrT(popT);
        popT = af(() => {
          popT = 0;
          invG();
          sL();
        }, 460);
      }
      if (dl !== Y) sI();
      if (ap) {
        yld();
        nF(() => {
          if (dead || popA() !== ap) return;
          const a = epop?.getTopCenterAnchor?.();
          if (a) sGz('popover', a.x, a.y);
        });
      } else sGz('popover', null, null);
    };
    const pRW = exp => {
      const x = !!exp;
      invG();
      if (ui.stage) sa(ui.stage, DD, x ? 'open' : 'closed');
      ejl?.trigger?.(x);
      fluidHost?.triggerRailPushWave?.(x);
      propsHost?.triggerRailTideWave?.(x);
      epi?.invalidateLayout?.();
      if (!red && !susp && !navOut) egz?.triggerRailGlance?.(x, gOC());
    };
    const pRS = () => {
      invG();
      const until = nM() + 220;
      if (until > rCalm) rCalm = until;
      clrT(rPend);
      const g = gen;
      rPend = af(() => {
        rPend = 0;
        if (!aG(g) || !ui.hh) return;
        rCol = gCl();
        tAx(ui.hh, eRW());
        sL(Y, Y);
      }, 220);
    };
    function rSt() {
      if (dead || !ui.qb || !ui.ob) return F;
      const pc = mods.prismCompat,
        sn = pc?.readHomeTelemetry?.() || {
          quotas: {},
          usage: null
        },
        qI = [],
        oI = [];
      if (sn.quotas?.gemini) qI.push({
        dot: 'is-cobalt',
        label: 'Gemini',
        value: `${sn.quotas.gemini.pct}%`
      });
      if (sn.quotas?.partner) qI.push({
        dot: 'is-sage',
        label: 'Claude',
        value: `${sn.quotas.partner.pct}%`,
        sepBefore: qI.length > 0
      });
      const qCh = ht.fillRuler?.(doc, ui.qb, qI, '配额池'),
        lv = sn.usage || pc?.readRealUsageBreakdown?.() || null,
        lS = +lv?.sessions || 0,
        lT = +(lv?.totalTokens ?? lv?.tokens ?? lv?.total) || 0,
        hL = lS > 0 || lT > 0;
      if (lS > 0 && lT > 0 && ht.writeCachedUsage) uSig = ht.writeCachedUsage(lS, lT, uSig);
      const src = hL ? {
          sessions: lS,
          totalTokens: lT
        } : ht.readCachedUsage?.() || null,
        tok = src?.totalTokens > 0 ? pc?.formatCompactTokens?.(src.totalTokens) || '' : '';
      if (src?.sessions > 0) oI.push({
        dot: '',
        value: String(src.sessions),
        label: '会话',
        valFirst: Y
      });
      if (tok) oI.push({
        dot: '',
        value: tok,
        label: '',
        sepBefore: oI.length > 0
      });
      const oCh = ht.fillRuler?.(doc, ui.ob, oI, '本地脉搏');
      if (qCh !== F || oCh !== F || popA()) epop?.refresh?.();
      if (!hL) {
        const b = root.__agPrismUsageBridge;
        if (b?.listSummaries && (!isFn(b.isOnline) || b.isOnline()) && nM() - uReqAt > 1200) {
          uReqAt = nM();
          const g = gen;
          pc?.requestUsageSummary?.(() => {
            if (!dead && gen === g) rSt();
          });
        }
      }
      return hL;
    }
    const bM = (node, maxPx = 6) => ht.attachMagnetic6px?.(node, {
      maxPx,
      isDisabled: isOff
    });
    function bBr() {
      const bar = mk('div', HB + 'bar', {
          'data-testid': BH + 'dock'
        }),
        mkB = (c, a) => mk('button', c, {
          type: 'button',
          ...a
        }),
        mkP = p => {
          const b = mkB(B + 'ruler-btn', {
            'data-panel': p,
            'data-testid': `${BH}${p}-btn`,
            'data-expanded': 'false'
          });
          onClk(b, ev => {
            ev.stopPropagation();
            cTap();
            tJl(b);
            epop?.open?.(p);
          });
          bM(b, 6);
          return b;
        };
      ui.qb = mkP('quotas');
      ui.ob = mkP('overview');
      const ctls = mk('div', B + 'ruler-controls'),
        pGrp = mk('div', HB + 'dock-group');
      for (const pid of P_IDS) {
        const sp = P_SP[pid];
        if (!sp) continue;
        const btn = mkB(B + 'swatch-btn', {
          'data-preset': pid,
          'aria-label': `Studio preset ${sp.label}`,
          title: sp.label
        });
        btn.style.background = sp.swatch;
        bM(btn, 4);
        onClk(btn, () => {
          pTy(P_PITCH[pid] || 1);
          const r = rect(btn),
            m = r && mid(r);
          setPreset(pid);
          if (!elv) sSb(`已切换至「${sp.label}」画室`);
          if (m && !isOff()) pulse(m.x, m.y, .86);
          onPS?.(pid, {
            originX: m ? mr(m.x) : void 0,
            originY: m ? mr(m.y) : void 0,
            syncPolarity: F
          });
        });
        pBtns.push(btn);
        pGrp.appendChild(btn);
      }
      const sGrp = mk('div', HB + 'dock-group'),
        oE = ht.peekOwn ? ht.peekOwn(root, BPR + 'OrbEngine') : null,
        sk = oE?.SKINS || ht.SKIN_META || {},
        swM = ht.SKIN_SW || {};
      for (const sid of oE?.SKIN_IDS || ['classic', 'aurora', 'mint_sky', 'amber_gold']) {
        const ss = sk[sid],
          btn = mkB(B + 'swatch-btn is-pearl', {
            'data-skin': sid,
            'aria-label': `Orb skin ${ss?.en || sid}`,
            title: ss?.name || sid
          });
        btn.style.background = ss?.swatch || swM[sid] || '#c25e28';
        bM(btn, 4);
        onClk(btn, () => {
          pTy(S_PITCH[sid] || 1);
          skI = sid;
          hasSk = Y;
          wSk(sid);
          onSS?.(sid);
          setSk(sid, isOff(), 1, !isOff());
          sWh();
          if (susp) p1(orbHost);
          const o = gOC();
          pulse(o.cx, o.cy, .78);
          sSb(`极光球已换装「${ss?.name || sid}」${orbModeId === 'static' ? '纯色流体配色' : '丝绒皮肤'}`);
          sDk();
        });
        sBtns.push(btn);
        sGrp.appendChild(btn);
      }
      addAll(ctls, [pGrp, mk('span', B + 'group-sep'), sGrp]);
      addAll(bar, [ui.qb, mk('span', B + 'ruler-divider'), ui.ob, mk('span', B + 'ruler-divider'), ctls]);
      ui.br = bar;
      rSt();
      return bar;
    }
    const sWk = () => {
      cAF?.(wR1);
      cAF?.(wR2);
      cAF?.(wR3);
      cAF?.(bR1);
      cAF?.(bR2);
      wR1 = wR2 = wR3 = bR1 = bR2 = 0;
    };
    function detachHome() {
      gen += 1;
      cFoc = compF = navOut = lPop = F;
      invG();
      ra(hEl(), ACT_A);
      clrSet(tmrs);
      sId = sSw = bgT = rPend = popT = 0;
      cAF?.(layRaf);
      layRaf = 0;
      lPr = lSn = F;
      cAF?.(pmR);
      pmR = 0;
      pmE = null;
      sWk();
      offL(lsns);
      ok(() => ro?.disconnect?.());
      ro = null;
      sAn();
      epi?.stop?.();
      ecl?.stopRaf?.();
      epop?.close?.();
      egz?.clearAll?.();
      elv?.disarm?.();
      setEngineSuspended(eth, Y);
      ht.clearHomeAuxDom?.(ui);
      if (ui.hh) for (const a of ht.HOME_ATTRS || []) ra(ui.hh, a);
      ra(ui.stage, CF);
      ui.hh = ui.rr = null;
    }
    const releaseEngines = () => {
      cPk();
      for (const x of [orbHost, propsHost, fluidHost]) destroyEngine(x);
      orbHost = propsHost = fluidHost = null;
      orbReady = orbRepairing = F;
      for (const k of ['oc', 'wc', 'pr']) {
        const c = ui[k];
        if (c) {
          zC(c);
          c.remove?.();
          ui[k] = null;
        }
      }
      for (const c of [ui.bg, ui.sg]) if (c) {
        zC(c);
        hCv(c);
      }
    };
    const sVF = () => {
      cPk();
      if (dead || !orbHost && !propsHost && !fluidHost) return;
      pEc = isEco();
      pTm = aA(() => {
        pTm = 0;
        pEc = F;
        if (!dead && (cch || vSu)) releaseEngines();
      }, pEc ? 5000 : 12000);
    };
    const pStg = () => {
      if (!ui.stage) return;
      detachHome();
      vSu = Y;
      aSu(F);
      ui.stage.remove?.();
      ui.pop?.remove?.();
      cch = Y;
      sVF();
    };
    function unmountHome() {
      detachHome();
      cPk();
      pEc = F;
      clrSet(asTmrs);
      cRdy = cch = orbReady = orbRepairing = pShk = F;
      appPr = appPol = '';
      for (const x of [eit, ejl, eis, eth, ecl, egl, epi, epop, fluidHost, orbHost, propsHost, elv]) destroyEngine(x);
      fluidHost = orbHost = propsHost = epop = epi = ecl = egl = eth = eit = eis = ejl = egz = elv = null;
      ok(() => velvetLoader?.revokeFallbacks?.());
      velvetLoader = null;
      ui.stage?.remove?.();
      ui.pop?.remove?.();
      for (const k of Object.keys(ui)) ui[k] = null;
      pBtns = [];
      sBtns = [];
    }
    const {
      restoreEngines,
      wE,
      mountOrb,
      watchOrb,
      mount
    } = root.__agPrismBorealisModules.createHomeMountUnit({
      doc,
      hh,
      ht,
      u,
      rSt0,
      qs,
      sa,
      ga,
      ra,
      rect,
      addAll,
      bindTpSurge,
      cAF,
      mk,
      mkC,
      vw,
      nM,
      BR,
      AB,
      B,
      HB,
      BH,
      DV,
      DD,
      CF,
      IB_SEL,
      TB_SEL,
      NAV_SEL,
      ACT_A,
      PR_A,
      OM_A,
      PAS,
      oL,
      vOm,
      ui,
      st,
      isLM,
      vReq,
      hEl,
      dSub,
      yld,
      nF,
      mid,
      aG,
      ok,
      af,
      aA,
      clrAs,
      cPk,
      hCv,
      sCv,
      lsn,
      dHd,
      cl,
      gRl,
      gIB,
      eRW,
      rEx,
      eP,
      cS,
      gCl,
      isRed,
      isLite,
      setEngineMotion,
      pRd,
      sAn,
      iLv,
      tAx,
      surg,
      destroyEngine,
      setEngineSuspended,
      swp,
      lift,
      tBt,
      sCp,
      sCl,
      hPld,
      fireSurge,
      whip,
      pulse,
      dis,
      pntO,
      setM,
      popA,
      pLay,
      onClk,
      sGz,
      isOff,
      setSk,
      pTy,
      cTap,
      PROP_PITCH,
      sWh,
      p1,
      sSb,
      rSub,
      invG,
      zC,
      gOC,
      sB,
      sCpIn,
      sL,
      sI,
      gPd,
      nD,
      hD,
      sDk,
      pRW,
      pRS,
      rSt,
      bM,
      bBr,
      sWk,
      unmountHome,
      apS,
      aSu,
      syncVisibility,
      root,
      mods,
      isFn,
      F,
      Y,
      BPR
    }, {
      get fluidHost() {
        return fluidHost;
      },
      set fluidHost(nextValue) {
        fluidHost = nextValue;
      },
      get orbHost() {
        return orbHost;
      },
      set orbHost(nextValue) {
        orbHost = nextValue;
      },
      get propsHost() {
        return propsHost;
      },
      set propsHost(nextValue) {
        propsHost = nextValue;
      },
      get epop() {
        return epop;
      },
      set epop(nextValue) {
        epop = nextValue;
      },
      get epi() {
        return epi;
      },
      set epi(nextValue) {
        epi = nextValue;
      },
      get ecl() {
        return ecl;
      },
      set ecl(nextValue) {
        ecl = nextValue;
      },
      get egl() {
        return egl;
      },
      set egl(nextValue) {
        egl = nextValue;
      },
      get eth() {
        return eth;
      },
      set eth(nextValue) {
        eth = nextValue;
      },
      get velvetLoader() {
        return velvetLoader;
      },
      set velvetLoader(nextValue) {
        velvetLoader = nextValue;
      },
      get eit() {
        return eit;
      },
      set eit(nextValue) {
        eit = nextValue;
      },
      get eis() {
        return eis;
      },
      set eis(nextValue) {
        eis = nextValue;
      },
      get ejl() {
        return ejl;
      },
      set ejl(nextValue) {
        ejl = nextValue;
      },
      get egz() {
        return egz;
      },
      set egz(nextValue) {
        egz = nextValue;
      },
      get elv() {
        return elv;
      },
      set elv(nextValue) {
        elv = nextValue;
      },
      get appPr() {
        return appPr;
      },
      set appPr(nextValue) {
        appPr = nextValue;
      },
      get appPol() {
        return appPol;
      },
      set appPol(nextValue) {
        appPol = nextValue;
      },
      get skI() {
        return skI;
      },
      get orbModeId() {
        return orbModeId;
      },
      set orbModeId(nextValue) {
        orbModeId = nextValue;
      },
      get susp() {
        return susp;
      },
      get vSu() {
        return vSu;
      },
      set vSu(nextValue) {
        vSu = nextValue;
      },
      get red() {
        return red;
      },
      set red(nextValue) {
        red = nextValue;
      },
      get pHid() {
        return pHid;
      },
      set pHid(nextValue) {
        pHid = nextValue;
      },
      get dead() {
        return dead;
      },
      get cFoc() {
        return cFoc;
      },
      set cFoc(nextValue) {
        cFoc = nextValue;
      },
      get compF() {
        return compF;
      },
      set compF(nextValue) {
        compF = nextValue;
      },
      get navOut() {
        return navOut;
      },
      set navOut(nextValue) {
        navOut = nextValue;
      },
      get cRdy() {
        return cRdy;
      },
      set cRdy(nextValue) {
        cRdy = nextValue;
      },
      get lSC() {
        return lSC;
      },
      set lSC(nextValue) {
        lSC = nextValue;
      },
      get lDr() {
        return lDr;
      },
      set lDr(nextValue) {
        lDr = nextValue;
      },
      get cch() {
        return cch;
      },
      set cch(nextValue) {
        cch = nextValue;
      },
      get rCalm() {
        return rCalm;
      },
      get rPend() {
        return rPend;
      },
      get rCol() {
        return rCol;
      },
      set rCol(nextValue) {
        rCol = nextValue;
      },
      get orbReady() {
        return orbReady;
      },
      set orbReady(nextValue) {
        orbReady = nextValue;
      },
      get orbRepairing() {
        return orbRepairing;
      },
      set orbRepairing(nextValue) {
        orbRepairing = nextValue;
      },
      get gen() {
        return gen;
      },
      set gen(nextValue) {
        gen = nextValue;
      },
      get homeW() {
        return homeW;
      },
      set homeW(nextValue) {
        homeW = nextValue;
      },
      get sAt() {
        return sAt;
      },
      set sAt(nextValue) {
        sAt = nextValue;
      },
      get ro() {
        return ro;
      },
      set ro(nextValue) {
        ro = nextValue;
      },
      get tx() {
        return tx;
      },
      set tx(nextValue) {
        tx = nextValue;
      },
      get ty() {
        return ty;
      },
      set ty(nextValue) {
        ty = nextValue;
      },
      get wR1() {
        return wR1;
      },
      set wR1(nextValue) {
        wR1 = nextValue;
      },
      get wR2() {
        return wR2;
      },
      set wR2(nextValue) {
        wR2 = nextValue;
      },
      get wR3() {
        return wR3;
      },
      set wR3(nextValue) {
        wR3 = nextValue;
      },
      get pmR() {
        return pmR;
      },
      set pmR(nextValue) {
        pmR = nextValue;
      },
      get pmE() {
        return pmE;
      },
      set pmE(nextValue) {
        pmE = nextValue;
      },
      get pmY() {
        return pmY;
      },
      set pmY(nextValue) {
        pmY = nextValue;
      },
      get bR1() {
        return bR1;
      },
      set bR1(nextValue) {
        bR1 = nextValue;
      },
      get bR2() {
        return bR2;
      },
      set bR2(nextValue) {
        bR2 = nextValue;
      },
      get warmV() {
        return warmV;
      }
    });
    const shS = () => {
      if (dead || red || susp || !iLv()) return;
      lift(1.45);
      propsHost?.triggerShowcaseSpin?.();
      const o = gOC();
      pulse(o.cx, o.cy, .72);
    };
    function apS(inst, chg) {
      const s = cS();
      if (!s) return;
      appPr = eP();
      appPol = st.p;
      sAt0(s);
      const snap = !!(inst || susp && !vtS || red),
        vtSnap = !!(!snap && vtS),
        hard = snap || vtSnap;
      if (ui.hh?.style) {
        if (chg && !hard) {
          ui.hh.style.transition = 'background-color .42s ease,color .32s ease';
          clrT(bgT);
          bgT = af(() => {
            bgT = 0;
            if (ui.hh?.style) ui.hh.style.transition = '';
          }, 460);
        } else if (bgT) {
          clrT(bgT);
          bgT = 0;
          ui.hh.style.transition = '';
        }
      }
      if (hard) {
        if (chg && vtS && !red) pShk = Y;
        fluidHost?.setPalette?.(s.fluid, Y);
      }
      orbHost?.setBgHex?.(s.baseBg, hard, !hard);
      orbHost?.setStudio?.(s.studioId, s.polarity, hard);
      orbHost?.setRimTint?.(s.rimTint, s.rimStrength, hard);
      sWh();
      (propsHost?.setStudioEnv || propsHost?.setEnv)?.call(propsHost, s.propsEnv, hard);
      if (hard) {
        if (vtSnap) sFr();
        sL(F, susp);
      } else {
        if (chg) shS();
        fluidHost?.transitionToStudio?.(s.fluid, F, sI);
      }
      epi?.snapRest?.();
      if (!hard) swp(.72, .85);
      sDk(inst);
    }
    const sSk = (s, p, sn) => {
      if (!s?.defaultSkin) return;
      skI = s.defaultSkin;
      if (p) {
        hasSk = Y;
        wSk(skI);
        onSS?.(skI);
      }
      setSk(skI, sn || isOff(), p, 0);
    };
    function syncStudio(p, nid, o) {
      const pid = normPr(nid),
        np = p === 'light' ? 'light' : 'dark',
        sk = nSk(o?.orbSkin),
        i = !inited || !!o?.isInit;
      if (!P_SP[pid]) return;
      inited = Y;
      const c = pid !== st.id,
        pc = np !== st.p,
        sc = !!(sk && sk !== skI),
        lv = !!ui.stage && !cch;
      if (sk) {
        skI = sk;
        hasSk = Y;
        wSk(sk);
      }
      if (!c && !pc) {
        if (sc) {
          setSk(skI, !lv || isOff(), 0, 0);
          sWh();
          sDk(Y);
        } else if (i && !hasSk) {
          const s0 = cS();
          if (s0?.defaultSkin && s0.defaultSkin !== skI) sSk(s0, F, !lv);
        }
        return;
      }
      st.id = pid;
      st.p = np;
      const s = cS();
      if (i || o?.preserveSkin) {
        if (sc) setSk(skI, !lv || isOff(), 0, 0);else if (!hasSk) sSk(s, F, !lv);
      } else if (c) sSk(s, Y, !lv);
      sCl(s, !lv);
      if (lv) {
        apS(i, !i);
        if (!i && c) {
          elv?.onStudioSwitch?.();
          if (!cFoc && !susp) rSub();
        }
      }
    }
    const setPreset = id => {
        inited = Y;
        syncStudio(st.p, id);
      },
      setPolarity = p => syncStudio(p, eP());
    function aSu(cs) {
      const next = !!(eSu || vSu || vtS),
        wasH = pHid;
      pHid = !!doc?.hidden;
      if (next && (cch || vSu) && pTm && !pEc && isEco()) sVF();
      if (next === susp) {
        if (next && !vSu && !vtS && !pHid && iLv() && (wasH || orbHost?.getDrawCount?.() === 0 || propsHost?.getDrawCount?.() === 0)) sFr();
        return;
      }
      susp = next;
      if (susp) {
        sWk();
        for (const x of [orbHost, propsHost, fluidHost]) setEngineSuspended(x, Y);
        sAn();
        epi?.stop?.();
        ecl?.stopRaf?.();
        elv?.disarm?.();
        setEngineSuspended(eth, Y);
        if (cs) surg()?.clear?.();
      } else wE();
    }
    function sVt(flag) {
      if (dead) return;
      vtT = clrAs(vtT);
      const nx = !!flag;
      if (nx) vtT = aA(() => {
        vtT = 0;
        sVt(F);
      }, 1200);
      if (vtS === nx) return;
      vtS = nx;
      aSu(F);
      if (!nx && pShk) {
        pShk = F;
        if (!dead && !red && !susp && iLv()) {
          shS();
          swp(.72, .85);
        }
      }
    }
    const onVtP = () => sVt(Y),
      onVtR = () => sVt(F),
      aVt = (t, e, fn) => {
        if (t?.addEventListener) {
          t.addEventListener(e, fn, F);
          vtL.push([t, e, fn, F]);
        }
      };
    for (const t of doc && doc !== root ? [root, doc] : [root]) {
      aVt(t, 'ag-br:vt-pause', onVtP);
      aVt(t, 'ag-br:vt-resume', onVtR);
    }
    aVt(root, OM_EV, ev => {
      const m = vOm(ev?.detail?.orbMode);
      if (m && !dead) setOrbMode(m, {
        persist: F,
        fromEvent: Y
      });
    });
    function fLF() {
      const now = nM(),
        hasCv = !!qs(doc, CV_SEL),
        hasIntent = lDr > 0 && now - lDr < 3500,
        navGuard = now - lSC < 3500;
      if (wasAct) {
        lHA = now;
        wasAct = F;
        if (!hasCv && hasIntent && !navGuard) for (const ms of [120, 450]) aA(() => {
          const h0 = qs(doc, '.agy-home');
          if (lHA > 0 && (!h0 || !ht.isHomeVis?.(h0)) && qs(doc, CV_SEL)) fLF();
        }, ms);
      }
      if (!hasCv || !hasIntent || navGuard || !(lHA > 0 && now - lHA <= 900) || red || eSu || now - sAt < 1800 || surg()?.isActive?.()) return;
      lHA = 0;
      lDr = 0;
      sAt = now;
      root[BPR + 'LastHomeSendAt'] = now;
      const o = lOrb || gOC();
      fireSurge(o.cx, o.cy, eP());
    }
    const mBl = fc => {
      if (fc && !red && !susp) nF(() => {
        if (!dead && iLv() && !susp) {
          setM('wake');
          swp(.68, .72);
        }
      });
    };
    function syncVisibility() {
      if (dead) return;
      bindTpSurge?.(eP);
      const html = hEl(),
        h0 = qs(doc, '.agy-home');
      if (!h0) {
        fLF();
        lConv = !!qs(doc, CV_SEL);
        if (ui.stage && !cch) pStg();
        return;
      }
      if (hasHole(doc)) {
        wasAct = F;
        lHA = 0;
        if (ui.stage && !cch) pStg();
        return;
      }
      if (h0 !== ui.hh && root.location?.pathname === '/' && !h0.hidden && ga(h0, 'aria-hidden') !== 'true' && !qs(doc, CV_SEL)) sa(html, ACT_A, '1');
      if (!(ht.isHomeVis ? ht.isHomeVis(h0) : Y)) {
        fLF();
        lConv = !!qs(doc, CV_SEL);
        if (!vSu || ga(html, ACT_A) === '1') {
          vSu = Y;
          ra(html, ACT_A);
          ht.clearHomeAuxDom?.(ui);
        }
        aSu(F);
        sVF();
        return;
      }
      cPk();
      const wasV = vSu,
        fc = lConv;
      vSu = F;
      lConv = F;
      lHA = 0;
      if (ui.hh !== h0 || !iLv()) {
        if (!cch) aSu(F);
        mount(h0);
        mBl(fc);
      } else {
        if (ga(html, ACT_A) !== '1') sa(html, ACT_A, '1');
        pRd();
        const col = gCl(),
          r = gRl(),
          rCh = r !== ui.rr;
        if (col !== rCol) {
          rCol = col;
          pRS();
        }
        if (rCh) {
          if (ro && ui.rr) ro.unobserve?.(ui.rr);
          ui.rr = r;
          if (ro && r) ro.observe(r);
        }
        if (wasV) {
          invG();
          aSu(F);
          restoreEngines(gen, cS());
          if (appPr !== eP() || appPol !== st.p) apS(Y, F);else {
            epi?.snapRest?.();
            sDk(Y);
          }
          ecl?.sync?.(F);
          rSt();
          egl?.sync?.();
          tAx(h0, eRW());
          sL(Y, susp);
          mBl(fc);
        } else if (!cch && (rCh || (!ui.wsBar ? ht.WS_TRIG_SEL && qs(h0, ht.WS_TRIG_SEL) : !ui.wsBar.isConnected) || ui.railTop && !ui.railTop.isConnected) && nM() >= rCalm) {
          tAx(h0, eRW());
          invG();
          sL();
        }
      }
      wasAct = Y;
      root[BPR + 'LastHomeActiveAt'] = nM();
    }
    function setReducedMotion(f) {
      eRd = !!f;
      pRd();
      if (red) {
        sAn();
        epi?.snapRest?.();
        surg()?.clear?.();
      }
    }
    function setSuspended(f) {
      eSu = !!f;
      aSu(!!f);
    }
    function setOrbMode(m, op) {
      if (dead) return F;
      const nx = nOm(m),
        prev = orbModeId,
        h = hEl();
      orbModeId = nx;
      if (h && ga(h, OM_A) !== nx) sa(h, OM_A, nx);
      if (op?.persist !== F) {
        if (oL()?.writeSavedOrbMode) oL().writeSavedOrbMode(nx);else ok(() => root.localStorage?.setItem?.('borealis:v4:orb-mode', nx));
        onOM?.(nx);
      }
      if (!op?.fromEvent && op?.broadcast !== F) dis(OM_EV, {
        orbMode: nx
      });
      if (nx === prev) return orbModeId;
      if (iLv() && !vSu) {
        mountOrb(cS(), Y);
        if (nx === V3) {
          watchOrb(gen);
          if (!vReq.pile) warmV(0);
        }
      } else if (orbHost) {
        destroyEngine(orbHost);
        orbHost = null;
        orbReady = F;
      }
      return orbModeId;
    }
    const warmV = n => {
      if (isLM() || !iLv() || vSu) return;
      const b = root[BPR + 'AssetBridge'];
      if (!b?.loadAssetObjectUrl) return n < 2 && aA(() => warmV(n + 1), 600);
      for (const f of ['velvet_micro_pile_2k.webp', 'velvet_micro_normal_2k.webp']) ok(() => Promise.resolve(b.loadAssetObjectUrl(f, 'borealis')).catch(() => !n && aA(() => warmV(1), 800)));
    };
    return {
      syncVisibility,
      syncStudio,
      setPreset,
      setPolarity,
      setReducedMotion,
      setSuspended,
      setOrbMode,
      isHomeVisible: () => !!(ui.hh && !vSu),
      setOrbSkin: (s, o) => {
        skI = nSk(s) || 'classic';
        hasSk = Y;
        if (o?.persist !== F) {
          wSk(skI);
          onSS?.(skI);
        }
        const r = orbHost?.setSkin?.(skI, o) || skI;
        sWh();
        if (susp) p1(orbHost);
        sDk();
        return r;
      },
      pokeOrb: () => {
        pTy(1.02);
        return whip('poke_snap');
      },
      triggerOrbAction: n => orbHost?.playAction?.(n) || F,
      triggerPropSpin: i => propsHost?.triggerShowcaseSpin?.(i) || null,
      triggerIdleBeat: i => eth?.triggerIdleBeat?.(i) || null,
      triggerPianoKeyRipple: a => epi?.triggerKey?.(a),
      playIntro: () => eit?.start?.(),
      triggerRailPushWave: pRW,
      playReturnBloom() {
        if (dead || susp || red) return;
        navOut = F;
        egz?.setLocked?.(F);
        sSb(dSub(), elv ? 0 : 4200, Y);
        setM('wake');
        orbHost?.setExpression?.('happy', F);
        fluidHost?.playReturnBloom?.(370);
        propsHost?.playReturnBloom?.();
        swp(.7, .74);
        tBt(.5);
        sI();
      },
      openStatsPopover: k => epop?.open?.(k),
      getDebugState() {
        const os = orbHost?.getSnapshot?.() || null,
          sp = cS(),
          th = eth?.getStats?.() || {
            beatCount: 0,
            lastLabel: null
          },
          cs = ecl?.getState?.() || {
            shape: 'Cookie7Sided',
            analog: F
          },
          gd = x => x?.getDrawCount?.() ?? 0,
          gs = x => x?.getState?.() || null,
          su = x => !!x?.isSuspended?.();
        return {
          mounted: iLv(),
          cached: cch,
          homeVisible: !!(ui.hh && !vSu),
          vramFreed: !orbHost && !propsHost && !fluidHost,
          presetId: eP(),
          studioEnv: sp?.studioId || null,
          polarity: sp?.polarity || st.p,
          orbMode: orbModeId,
          suspended: susp,
          vtSuspended: vtS,
          reducedMotion: red,
          backdropEngine: fluidHost ? 'fluid-1d-verbatim' : 'none',
          backdropDraws: gd(fluidHost),
          wingCharCount: epi?.getCount?.() ?? 0,
          activeStatsPopover: popA(),
          clockShape: cs.shape,
          clockAnalog: cs.analog,
          intro: gs(eit) || {
            done: Y,
            active: F,
            durationMs: 800
          },
          inspireCount: eis?.getCount?.() ?? 0,
          inspireVisible: !!eis?.isVisible?.(),
          inspirePage: eis?.getPage?.() ?? 0,
          glance: gs(egl),
          gazeSource: egz?.getActiveSource?.() || null,
          railJelly: ejl?.getStats?.() || null,
          idleTheater: th,
          living: gs(elv),
          whipTintRgb: whipRgb,
          homeSurge: surg()?.getDebugState?.() || null,
          orb: orbHost ? {
            engine: orbModeId === V3 ? 'v7-verbatim' : 'lite-pure-fluid',
            mode: orbModeId,
            webgl2: orbModeId === V3,
            ready: !!orbHost.isReady?.(),
            skinId: orbHost.getSkin?.() || skI,
            glError: os ? os.glError : 0,
            drawCount: gd(orbHost),
            suspended: su(orbHost),
            velvetAssetsRequested: {
              ...vReq
            },
            snapshot: os
          } : null,
          props: propsHost ? {
            engine: 'r21-three-verbatim',
            webgl2: Y,
            glError: propsHost.getGlError?.() ?? 0,
            drawCount: gd(propsHost),
            suspended: su(propsHost),
            sculptures: propsHost.getSnapshots?.() || []
          } : null
        };
      },
      destroy() {
        if (dead) return;
        dead = Y;
        vtS = F;
        cPk();
        vtT = clrAs(vtT);
        offL(vtL);
        unmountHome();
        surg()?.destroy?.();
        ok(() => {
          delete root[BPR + 'HomeSurge'];
          delete root[BPR + 'LastHomeActiveAt'];
          delete root[BPR + 'LastHomeSendAt'];
          delete root.__agBrTriggerHomeSend;
        });
      }
    };
  }
  mods.homeStage = {
    createHomeStageController,
    PRESET_IDS: mods.homeHelpers?.PRESET_IDS || ['terracotta', 'lilac_mint', 'porcelain', 'deep_night']
  };
})(typeof window !== 'undefined' ? window : globalThis);

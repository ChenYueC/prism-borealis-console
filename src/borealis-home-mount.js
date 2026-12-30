(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createHomeMountUnit = function ({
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
  }, live) {
    const sFc = (box, on) => {
      const c = qs(box, '.surface-composer-card') || qs(ui.hh, '.surface-composer-card'),
        sc = cl(box, '.surface-composer') || qs(ui.hh, '.surface-composer');
      for (const el of [box, c, sc]) if (el) for (const a of [AB('focused'), BR('focused')]) on ? sa(el, a, '1') : ra(el, a);
      for (const el of [ui.hh, ui.stage]) if (el) on ? sa(el, CF, '1') : ra(el, CF);
    };
    function fSnd(b0) {
      const now = nM();
      if (now - live.sAt < 350) return;
      live.sAt = now;
      live.lDr = 0;
      const box = b0 || gIB();
      root[BPR + 'LastHomeSendAt'] = now;
      dis('ag-borealis-home-send', {
        at: now,
        box
      });
      live.popovers?.close?.();
      yld();
      live.navOut = Y;
      live.gaze?.setLocked?.(Y);
      af(() => {
        live.navOut = F;
        live.gaze?.setLocked?.(F);
      }, 900);
      if (live.red || live.susp) return;
      setM('thinking');
      whip('centrifugal_fling', {
        w: [2.2, 4.4, 3.4],
        strength: 2.1
      });
      whip('eye_sweep', 1);
      swp(.92, .72);
      lift(1.6);
      live.fluidHost?.triggerSendMorph?.();
      const orb = gOC();
      if (surg()?.triggerSendBreakthrough) fireSurge(orb.cx, orb.cy, eP());else if (live.fluidHost?.triggerSendBreakthrough) live.fluidHost.triggerSendBreakthrough((cS()?.polarity || st.p) === 'dark' ? '#0e111a' : '#faf9f7', orb.cx, orb.cy, () => {
        live.fluidHost?.clearSurge?.();
      }, 580);
    }
    function bindHomeEvents(h0, g0) {
      const fR = exp => {
          const dup = live.rPend && ga(ui.stage, DD) === (exp ? 'open' : 'closed');
          pRS();
          if (!dup) pRW(exp);
        },
        kU = () => {
          if (!live.dead && live.generation === g0 && !rSt()) mods.prismCompat?.requestUsageSummary?.(() => {
            if (!live.dead && live.generation === g0) rSt();
          });
        };
      kU();
      for (const ms of [220, 620, 1400, 2600, 4200]) af(kU, ms);
      lsn(root, 'ag-prism-usage-updated', kU, F);
      lsn(root, 'storage', ev => {
        if (!ev?.key || String(ev.key).includes('usage')) kU();
      }, F);
      const aL = (ev, fn, op) => lsn(h0, ev, fn, op),
        dL = (ev, fn, op) => lsn(doc, ev, fn, op),
        boxOf = ev => cl(ev?.target, IB_SEL);
      const fPm = () => {
        live.pmR = 0;
        const ev = live.pmE;
        live.pmE = null;
        if (live.dead || live.susp || !ev) return;
        const x = ev.clientX,
          y = ev.clientY;
        live.title?.setPointer?.(x, y);
        live.fluidHost?.setPointer?.(x, y);
        live.living?.onPointerMove?.(ev);
        const dx = x - live.tx,
          dy = y - live.ty;
        if (dx * dx + dy * dy > 36) {
          live.tx = x;
          live.ty = y;
          const now = nM();
          if (now - live.pmY > 250) {
            live.pmY = now;
            yld();
          }
        }
      };
      aL('pointermove', ev => {
        if (live.dead || live.susp) return;
        live.pmE = ev;
        if (!live.pmR) live.pmR = nF(fPm);
      }, PAS);
      aL('pointerdown', () => !live.dead && !live.susp && yld(), PAS);
      aL('pointerleave', () => {
        cAF?.(live.pmR);
        live.pmR = 0;
        live.pmE = null;
        live.title?.setPointer?.(null, null);
        live.fluidHost?.setPointer?.(null, null);
        live.living?.onPointerLeave?.();
      }, PAS);
      live.living?.bindHost?.(h0, lsn);
      aL('input', ev => {
        const b = boxOf(ev);
        if (live.dead || !b) return;
        const cs = sCpIn(b);
        if (live.susp) return;
        yld();
        tBt(.9);
        live.orbHost?.triggerTypingBeat?.();
        live.title?.triggerKey?.(1);
        live.gaze?.guideComposer?.(b, cs.len);
      }, Y);
      aL('compositionend', ev => {
        const b = boxOf(ev);
        if (!live.dead && b) {
          const cs = sCpIn(b);
          if (!live.susp) live.gaze?.guideComposer?.(b, cs.len);
        }
      }, Y);
      aL('focusin', ev => {
        const b = boxOf(ev);
        if (!b) return;
        live.cFoc = Y;
        const cs = sCpIn(b);
        yld();
        sFc(b, Y);
        sCp(Y);
        if (ht.FOCUS_SUBTITLE) sSb(ht.FOCUS_SUBTITLE, 0, Y);
        if (!live.compF && !live.susp && !live.navOut) {
          live.compF = Y;
          if (live.orbHost?.getSnapshot?.()?.aiMode === 'idle') setM('wake');
        }
        if (!live.susp) live.gaze?.guideComposer?.(b, cs.len);
      }, Y);
      aL('focusout', ev => {
        const b = boxOf(ev);
        if (!b || ev.relatedTarget && b.contains?.(ev.relatedTarget)) return;
        live.cFoc = live.compF = F;
        sFc(b, F);
        sCp(F);
        sGz('typing', null, null);
        if (!live.navOut) {
          setM('idle');
          rSub();
        }
        sB(hPld(b));
      }, Y);
      const onEnter = ev => {
        if (live.dead || live.susp || !ui.hh?.isConnected) return;
        const t = ev?.target;
        if (!t || t !== ui.hh && !ui.hh.contains?.(t)) return;
        yld();
        const b = cl(t, IB_SEL) || gIB();
        if (!b) return;
        if (ev?.key !== 'Enter') return nD(b);
        if (!ht.isValidHomeEnter?.(doc, b, ev)) return;
        if (!hD(b)) return void whip('eye_sweep', 1);
        fSnd(b);
      };
      const onHomeClick = ev => {
        if (live.dead || live.susp || !ui.hh?.isConnected) return;
        const t = ev?.target;
        if (!t || !ui.hh.contains?.(t)) return;
        const btn = cl(t, ht.SEND_SEL);
        if (btn) {
          if (btn.disabled || ga(btn, 'aria-disabled') === 'true') return;
          const oSt = ga(cl(btn, '[data-orb-state]'), 'data-orb-state');
          if (oSt === 'running' || oSt === 'waiting' || oSt === 'settling') return;
          const b = cl(btn, IB_SEL) || gIB();
          if (b && hD(b)) fSnd(b);
          return;
        }
        const qk = cl(t, ht.QUICK_SEL);
        if (qk && !cl(qk, '.ag-br-home-stage-layer,.ag-br-home-pop-layer')) fSnd(gIB());
      };
      const addTop = (ev, fn) => {
          lsn(root, ev, fn, Y);
          dL(ev, fn, Y);
        },
        markNav = t => {
          if (cl(t, NAV_SEL) && !cl(t, TB_SEL)) {
            live.lSC = nM();
            live.lDr = 0;
            return Y;
          }
          return F;
        };
      addTop('keydown', ev => {
        if (!ev._agBrHkd) {
          ev._agBrHkd = 1;
          onEnter(ev);
        }
      });
      addTop('click', ev => {
        if (!ev._agBrHcl) {
          ev._agBrHcl = 1;
          onHomeClick(ev);
        }
      });
      dL('click', ev => {
        if (live.dead || live.susp) return;
        const t = ev?.target;
        if (markNav(t)) return;
        const tb = cl(t, TB_SEL);
        if (tb) fR(ga(tb, 'aria-expanded') !== 'true');
      }, Y);
      lsn(root, 'ag-borealis-sidebar-toggle', ev => {
        if (!live.dead && !live.susp) fR(!!ev?.detail?.expanded);
      }, F);
      dL('pointerdown', ev => {
        const t = ev?.target;
        markNav(t);
        if (popA() && ev?.isTrusted !== false && !live.popovers.contains(t) && !ui.qb?.contains(t) && !ui.ob?.contains(t)) live.popovers.close();
      }, Y);
      dL('keydown', ev => {
        if (ev?.key === 'Escape' && popA()) live.popovers.close();
      }, Y);
      const onReveal = () => {
        if (live.dead || live.generation !== g0) return;
        live.pHid = !!doc?.hidden;
        if (live.pHid) {
          live.living?.disarm?.();
          return sAn();
        }
        invG();
        live.living?.syncMotion?.();
        live.clock?.sync?.(F);
        live.glance?.sync?.();
        rSt();
        sL(F, Y);
      };
      dL('visibilitychange', onReveal, F);
      lsn(root, 'focus', onReveal, F);
      lsn(root, 'resize', () => {
        invG();
        sL(Y);
      }, PAS);
      aL('scroll', invG, {
        passive: Y,
        capture: Y
      });
      lsn(root, 'scroll', invG, PAS);
      const rail = gRl();
      ui.rr = rail;
      if (isFn(root.ResizeObserver)) {
        live.homeW = 0;
        live.rCol = gCl();
        live.resizeObserver = new root.ResizeObserver(es => {
          if (live.dead || live.generation !== g0) return;
          invG();
          const col = gCl();
          if (col !== live.rCol) {
            live.rCol = col;
            return pRS();
          }
          if (nM() < live.rCalm) return pRS();
          let vC = F,
            rO = es.length > 0;
          for (const en of es) {
            const cr = en.contentRect;
            if (en.target === ui.rr) {
              if (!live.hidden && cr) ht.syncRailWidth?.(doc, ui, cr.width || 0);
              continue;
            }
            rO = F;
            if (en.target === h0) {
              const w = cr?.width || 0,
                h = cr?.height || 0;
              if (w <= 0 || h <= 0 || live.hidden) {
                vC = Y;
                continue;
              }
              if (!live.susp && w > 20 && live.homeW > 20 && Math.abs(w - live.homeW) >= 28) fR(w < live.homeW);
              if (w > 20) live.homeW = w;
            }
          }
          if (vC) {
            syncVisibility();
            if (live.hidden) return;
          }
          if (live.hidden || rO) return;
          tAx(h0, eRW());
          sL(F, Y);
        });
        ok(() => {
          live.resizeObserver.observe(h0);
          const ib = gIB();
          if (ib) live.resizeObserver.observe(ib);
          if (ui.wsBar) live.resizeObserver.observe(ui.wsBar);
          if (rail) live.resizeObserver.observe(rail);
        });
      }
    }
    function bH(h0) {
      const h = hEl(),
        pa = ga(h, BR('polarity')),
        ha = vOm(ga(h, OM_A));
      if ((pa === 'dark' || pa === 'light') && pa !== st.p) st.p = pa;
      if (ha && ha !== live.orbModeId) live.orbModeId = ha;
      const g0 = ++live.generation,
        spec = cS(),
        rw = eRW(),
        ro0 = gCl() !== '1' && rw > 120;
      live.pHid = !!doc?.hidden;
      live.red = isRed();
      live.rCol = gCl();
      ui.hh = h0;
      bindTpSurge?.(eP);
      root.__agBrTriggerHomeSend = b => fSnd(b);
      sa(h0, AB('home-ready'), '1');
      sa(h, ACT_A, '1');
      sa(h, PR_A, st.id);
      sa(h, OM_A, live.orbModeId);
      return {
        g0,
        spec,
        ro0,
        rw
      };
    }
    const pLy = (h0, g0, snap) => af(() => {
      if (!aG(g0)) return;
      tAx(h0, eRW());
      sL(Y, !!snap);
    }, 160);
    const glLost = () => !isLM() && Boolean(ui.oc?.getContext?.('webgl2')?.isContextLost?.()),
      orbLost = () => Boolean(!live.orbHost || !ui.oc || (isLM() ? !ui.oc._brLite : !ui.wc || ui.oc._brLite || glLost()) || live.orbReady && !live.orbHost.isReady?.());
    const mCv = (hid, lite = isLM()) => {
      ui.oc = mkC(HB + 'orb-canvas', {
        id: 'orb',
        'aria-label': lite ? 'Borealis Ceramic Orb' : 'Borealis 3D Velvet Orb'
      });
      if (lite) ui.oc._brLite = 1;
      ui.oc.addEventListener?.('pointerdown', () => pTy(1.02), PAS);
      ui.wc = mkC(HB + 'whip-canvas');
      dHd(ui.wc, lite);
      if (hid) {
        hCv(ui.oc);
        if (!lite) hCv(ui.wc);
      }
    };
    const restoreEngines = (g, sp) => {
      if (!isLM() && !vReq.pile) live.warmV(0);
      bE(g, sp, Y);
      if (live.orbHost && live.skin && live.orbHost.getSkin?.() !== live.skin) setSk(live.skin, 1, 0, 0);
    };
    const dId = (g0, ms, fn) => af(() => {
      if (!aG(g0)) return;
      const go = () => {
        if (aG(g0)) fn();
      };
      if (isFn(root.requestIdleCallback)) root.requestIdleCallback(go, {
        timeout: 140
      });else go();
    }, ms);
    const bE = (g0, spec, rec) => {
      const rF = () => {
          if (aG(g0) && !live.fluidHost) {
            mountFluid(cS() || spec, rEx());
            sL(F, live.susp);
          }
        },
        rO = () => {
          if (aG(g0) && (rec ? orbLost() : !live.orbHost)) {
            mountOrb(cS() || spec, rec);
            watchOrb(g0);
          }
        },
        rP = () => {
          if (aG(g0) && !live.propsHost) {
            mountProps(cS() || spec);
            sL(Y, live.susp);
          }
        };
      if (rec && !live.orbHost && !live.propsHost && !live.fluidHost) {
        cAF?.(live.bR1);
        cAF?.(live.bR2);
        live.bR2 = 0;
        live.bR1 = nF(() => {
          live.bR1 = 0;
          rF();
          rO();
          live.bR2 = nF(() => {
            live.bR2 = 0;
            rP();
          });
        });
        return;
      }
      if (!live.fluidHost) af(rF, 16);
      if (rec ? orbLost() : !live.orbHost) dId(g0, rec ? 40 : 160, rO);
      if (!live.propsHost) dId(g0, rec ? 80 : 240, rP);
    };
    const wE = () => {
      sWk();
      const okW = () => !live.dead && !live.susp && iLv() && !doc?.hidden;
      if (!okW()) return;
      if (ui.od?.style) ui.od.style.opacity = ui.od.style.transform = '';
      const s3 = () => {
          live.wR3 = 0;
          if (okW() && live.propsHost) {
            setEngineSuspended(live.propsHost, F);
            pLay();
            sCv(ui.pr);
          }
        },
        s2 = () => {
          live.wR2 = 0;
          if (!okW()) return;
          if (live.orbHost) {
            setEngineSuspended(live.orbHost, F);
            setM('idle');
            pntO();
            if (live.orbReady) {
              sCv(ui.oc);
              if (!isLM()) sCv(ui.wc);
            }
          }
          live.wR3 = nF(s3);
        };
      live.wR1 = nF(() => {
        live.wR1 = 0;
        if (!okW()) return;
        if (live.fluidHost) {
          setEngineSuspended(live.fluidHost, F);
          sCv(ui.bg);
          sCv(ui.sg);
        }
        pRd();
        live.clock?.sync?.(F);
        live.living?.syncMotion?.();
        setEngineSuspended(live.theater, F);
        sL();
        live.wR2 = nF(s2);
      });
    };
    const wBg = cv => {
      if (!cv || cv._agBrPodW || !isFn(cv.getContext)) return;
      const og = cv.getContext.bind(cv);
      cv._agBrPodW = 1;
      cv.getContext = function (tp, ...a) {
        const c = og(tp, ...a);
        if (tp !== '2d' || !c || c._agBrPodC) return c;
        c._agBrPodC = 1;
        let fl = 0;
        const oR = isFn(c.fillRect) ? c.fillRect.bind(c) : null,
          oF = isFn(c.fill) ? c.fill.bind(c) : null;
        if (oR) c.fillRect = function (...x) {
          fl = 0;
          return oR(...x);
        };
        if (oF) c.fill = function (...x) {
          fl += 1;
          if (fl === 2 && st.p === 'light' && eP() === 'deep_night') {
            const pc = cS()?.podiumColor;
            if (pc) c.fillStyle = pc;
          }
          return oF(...x);
        };
        return c;
      };
    };
    function mountFluid(spec, ro0) {
      const fE = root[BPR + 'FluidEngine'];
      if (live.fluidHost || !fE?.createFluidBackdrop || !ui.bg || !ui.sg) return;
      try {
        wBg(ui.bg);
        live.fluidHost = fE.createFluidBackdrop(ui.bg, ui.sg, spec.fluid, F, ro0, live.susp);
        live.fluidHost?.setPodiumAnchorProvider?.(gPd);
        live.fluidHost?.setPalette?.(spec.fluid, Y);
        setEngineMotion(live.fluidHost, live.red);
        setEngineSuspended(live.fluidHost, live.susp);
        if (live.susp) p1(live.fluidHost);else live.fluidHost?.paintNow?.();
        sCv(ui.bg);
        sCv(ui.sg);
      } catch {
        destroyEngine(live.fluidHost);
        live.fluidHost = null;
      }
    }
    function mountProps(spec) {
      const pE = root[BPR + 'Props3DEngine'],
        hs = ht.PROP_HINTS || {};
      if (live.propsHost || !pE?.createProps3DStage || !ui.stage) return;
      if (!ui.pr || !ui.pr.parentElement) {
        ui.pr = mkC(HB + 'props-canvas');
        hCv(ui.pr);
        ui.stage.insertBefore(ui.pr, ui.sg?.nextSibling || null);
      } else hCv(ui.pr);
      try {
        const lb = q => q?.label || '陶瓷雕塑';
        live.propsHost = pE.createProps3DStage({
          canvas: ui.pr,
          stageEl: ui.stage,
          initialEnv: spec.propsEnv,
          getOrbCircle: gOC,
          initialSuspended: live.susp,
          interactiveUiSelector: ht.PROPS_UI_SEL,
          onDragLook(cx, cy, q) {
            sGz('drag', cx, cy);
            live.fluidHost?.setSculptureProximity?.(cx, cy);
            if (cx != null && q) sSb(`极光球正盯着手中 360° 翻滚的「${lb(q)}」，松手感受失重流体阻尼！`, 0);else rSub();
          },
          onSculptureHover(q) {
            sa(ui.hh, 'data-prop-hover', !!q);
            if (q) {
              sSb(`${lb(q)} · ${hs[q.id] || q.hint || '轻弹失重自转 · 按住 360° 悬浮翻滚把玩'}`, 0);
              if (u.fin(q.screenX) && u.fin(q.screenY)) sGz('hover', q.screenX, q.screenY);
            } else {
              sGz('hover', null, null);
              live.fluidHost?.setSculptureProximity?.(null, null);
              rSub();
            }
          },
          onSculptureTap(q, x, y) {
            yld();
            pTy(PROP_PITCH[q?.id] || 1.06);
            live.orbHost?.glanceAt?.(x, y, 760);
            pulse(x, y, .55);
            sSb(`「${lb(q)}」在失重空间里轻盈旋身，极光球正好奇地瞥向它`, 3200);
          },
          onOrbGraze(cx, cy, q) {
            pTy(1.32);
            live.orbHost?.triggerPropBump?.(cx, cy);
            sSb(`${lb(q)} 轻掠极光球安全圈，激起一缕清透张力丝带`, 3400);
          }
        });
        setEngineMotion(live.propsHost, live.red);
        live.propsHost?.setSafeLeftInset?.(0, Y);
        if (live.susp) p1(live.propsHost);else live.propsHost?.paintNow?.();
        sCv(ui.pr);
      } catch {
        destroyEngine(live.propsHost);
        live.propsHost = null;
      }
    }
    let orbGeneration = 0;
    function mountOrb(spec, rec) {
      if (!ui.oa) return;
      const lite = isLM();
      const generation = ++orbGeneration;
      destroyEngine(live.orbHost);
      live.orbHost = null;
      live.orbReady = F;
      if (rec || !ui.oc || !ui.wc || (lite ? !ui.oc._brLite : ui.oc._brLite || glLost())) {
        zC(ui.oc);
        zC(ui.wc);
        ui.oc?.remove?.();
        ui.wc?.remove?.();
        mCv(Y, lite);
        addAll(ui.oa, [ui.oc, ui.wc]);
      } else {
        hCv(ui.oc);
        if (!lite) hCv(ui.wc);
      }
      dHd(ui.wc, lite);
      if (ui.or) {
        sa(ui.or, DV, 'false');
        dHd(ui.or, lite);
      }
      // A host can be replaced while its textures are still resolving.
      const canvas = ui.oc;
      const currentOrb = () => !live.dead && generation === orbGeneration && ui.oc === canvas;
      const onR = ins => {
        if (!currentOrb()) return;
        const h = live.orbHost || ins;
        if (live.dead || !h) return;
        live.orbHost = h;
        live.orbReady = Y;
        live.orbRepairing = F;
        const cur = cS();
        live.red = isRed();
        setEngineMotion(h, live.red);
        if (live.skin) setSk(live.skin, 1, 0, 0);
        h.setBgHex?.(cur.baseBg, Y, F);
        h.setRimTint?.(cur.rimTint, cur.rimStrength, Y);
        if (lite) h.setStudio?.(cur.studioId, cur.polarity, Y);
        sWh();
        if (!doc?.hidden && iLv()) {
          if (live.susp) p1(h);else pntO();
          sCv(ui.oc);
          if (!lite) sCv(ui.wc);
        }
        sDk();
      };
      if (lite) {
        const lh = oL();
        if (!lh?.createLiteOrbHost) return;
        try {
          live.orbHost = lh.createLiteOrbHost({
            orbCanvas: ui.oc,
            mode: live.orbModeId,
            initialSkin: live.skin,
            studioId: spec.studioId,
            polarity: spec.polarity,
            initialBgHex: spec.baseBg,
            initialSuspended: live.susp,
            initialReducedMotion: live.red,
            onReady: onR,
            onSkinChange: () => {
              if (!currentOrb()) return;
              sWh();
              sDk();
            }
          });
        } catch {
          orbGeneration++;
          destroyEngine(live.orbHost);
          live.orbHost = null;
        }
        return;
      }
      const oE = root[BPR + 'OrbEngine'];
      if (!oE?.createBorealisOrbHost) return;
      if (!live.velvetLoader) live.velvetLoader = ht.createVelvetAssetLoader?.({
        isAlive: () => !live.dead && !!ui.stage,
        after: aA,
        markReq(rel) {
          const s = String(rel);
          if (s.includes('pile')) vReq.pile = Y;
          if (s.includes('normal')) vReq.normal = Y;
        }
      }) || null;
      function loadUrl(rel) {
        if (!live.velvetLoader) return Promise.reject(new Error('no_asset_loader'));
        const request = live.velvetLoader.loadAssetUrl(rel);
        if (!rec) return request;
        return new Promise((resolve, reject) => {
          let settled = false;
          const timer = aA(() => {
            if (settled) return;
            const fallback = ht.velvetFallbackUrl?.(rel);
            if (fallback) {
              settled = true;
              resolve(fallback);
            }
          }, 900);
          Promise.resolve(request).then(url => {
            if (settled) return;
            settled = true;
            clrAs(timer);
            resolve(url);
          }, err => {
            if (settled) return;
            settled = true;
            clrAs(timer);
            const fallback = currentOrb() && ht.velvetFallbackUrl?.(rel);
            if (fallback) resolve(fallback);
            else reject(err);
          });
        });
      }
      try {
        live.orbHost = oE.createBorealisOrbHost({
          orbCanvas: ui.oc,
          whipCanvas: ui.wc,
          initialSkin: live.skin,
          initialBgHex: spec.baseBg,
          initialRimTint: spec.rimTint,
          initialRimStrength: spec.rimStrength,
          initialSuspended: live.susp,
          loadAssetUrl: loadUrl,
          onReady: onR,
          onSkinChange: () => {
              if (!currentOrb()) return;
            sWh();
            sDk();
          },
          onTiltChange: v => currentOrb() && sa(ui.or, DV, !!v)
        });
        setEngineMotion(live.orbHost, live.red);
      } catch {
        orbGeneration++;
        destroyEngine(live.orbHost);
        live.orbHost = null;
      }
    }
    const watchOrb = g0 => af(() => {
      if (!aG(g0) || doc?.hidden) return;
      if (live.orbHost?.isReady?.()) {
        if (!live.susp && live.orbHost.getDrawCount?.() === 0) wE();
      } else if (!live.orbRepairing) {
        live.orbRepairing = Y;
        mountOrb(cS(), Y);
      }
    }, 1400);
    function mount(h0) {
      if (live.dead || !h0 || !rSt0 || ui.hh === h0 && iLv()) return;
      cPk();
      invG();
      if (live.cch && ui.stage) {
        const {
          g0,
          spec,
          ro0,
          rw
        } = bH(h0);
        live.cch = F;
        live.cRdy = Y;
        sa(ui.stage, 'data-env', spec.studioId);
        sa(ui.stage, DD, ro0 ? 'open' : 'closed');
        h0.insertBefore(ui.stage, h0.firstChild || null);
        if (ui.pop) h0.appendChild(ui.pop);
        tAx(h0, rw);
        bindHomeEvents(h0, g0);
        live.hidden = F;
        aSu(F);
        restoreEngines(g0, spec);
        if (live.appPr !== eP() || live.appPol !== st.p) {
          sCl(spec, Y);
          apS(Y, F);
        } else {
          pRd();
          sWh();
          sDk(Y);
          live.title?.snapRest?.();
        }
        live.clock?.sync?.(F);
        live.glance?.sync?.();
        sL(Y, live.susp);
        if (!live.susp) {
          setEngineSuspended(live.theater, F);
          live.living?.onHomeEnter?.(Y);
          sSb(dSub(), live.living ? 0 : 4200, Y);
        }
        watchOrb(g0);
        return pLy(h0, g0, 0);
      }
      if (ui.stage) unmountHome();
      const {
        g0,
        spec,
        ro0,
        rw
      } = bH(h0);
      live.appPr = eP();
      live.appPol = st.p;
      ui.stage = mk('section', HB + 'stage-layer', {
        'data-testid': BH + 'stage',
        'data-env': spec.studioId,
        [DD]: ro0 ? 'open' : 'closed'
      });
      ui.pop = mk('section', HB + 'pop-layer', {
        'data-testid': BH + 'pop-layer'
      });
      ui.bg = mkC(HB + 'bg-canvas', {
        id: 'fluidBgCanvas'
      });
      ui.sg = mkC(HB + 'surge-canvas');
      ui.pr = mkC(HB + 'props-canvas');
      hCv(ui.pr);
      addAll(ui.stage, [ui.bg, ui.sg, ui.pr]);
      const rd = () => live.red,
        sp = () => live.susp;
      live.rail = ht.createHomeRailJellyController?.(doc, {
        getStage: () => ui.stage,
        isReduced: rd,
        isSuspended: sp,
        onSettled() {
          invG();
          sL();
        }
      }) || null;
      if (live.rail?.el) ui.stage.appendChild(live.rail.el);
      live.gaze = ht.createOrbGazeController?.({
        applyTarget: (x, y) => live.orbHost?.setExternalLookTarget?.(x, y)
      }) || null;
      const tEl = mk('h1', HB + 'title', {
          'aria-label': 'Make it real'
        }),
        hLv = mods.homeLiving,
        tOpt = {
          getSpec: cS,
          isSuspended: sp,
          isReduced: rd,
          onFlip(t, i, m) {
            yld();
            invG();
            sL();
            if (m) live.living?.onTitleFlip?.();
          }
        };
      live.title = hLv?.createLivingTitleController?.(doc, tEl, tOpt) || hh.createWingPianoController?.(doc, tEl, tOpt) || null;
      live.living = hLv?.createHomeLivingController?.(doc, {
        getPreset: eP,
        getOrbC: gOC,
        isBusy: () => !!(live.cFoc || popA() || live.navOut),
        isFocused: () => live.cFoc,
        isSuspended: sp,
        isReduced: rd,
        setGaze: sGz,
        getOrb: () => live.orbHost,
        setSub: sSb,
        getTitleCtrl: () => live.title,
        sendSel: ht.SEND_SEL
      }) || null;
      ui.os = mk('span', HB + 'orb-slot', {
        'data-testid': BH + 'orb'
      });
      mCv(Y, isLM());
      ui.or = mk('button', B + 'orb-reset-btn', {
        type: 'button',
        [DV]: 'false',
        'aria-label': 'Reset orb orientation'
      }, '↺ 回正');
      dHd(ui.or, isLM());
      bM(ui.or, 5);
      onClk(ui.or, ev => {
        ev.stopPropagation();
        pTy(.86);
        live.orbHost?.resetOrientation?.();
        if (live.susp) p1(live.orbHost);
        sa(ui.or, DV, 'false');
        sSb('3D 丝绒极光球已轻盈回正');
      });
      ui.oa = addAll(mk('span', B + 'orb-anchor'), [ui.oc, ui.wc]);
      ui.od = addAll(mk('span', B + 'orb-drop'), [ui.oa, ui.or]);
      ui.os.appendChild(ui.od);
      const hR = addAll(mk('div', HB + 'hero'), [tEl, ui.os]);
      ui.sb = mk('p', HB + 'subtitle');
      ui.sw = addAll(mk('div', HB + 'subtitle-wrap', {
        'data-idle': 'true'
      }), [ui.sb]);
      live.clock = ht.createClockController?.(doc, {
        isReduced: rd,
        isSuspended: sp,
        after: af,
        onInteract(r, m, msg) {
          yld();
          pTy(m ? 1.16 : .84);
          if (r) {
            const c = mid(r);
            pulse(c.x, c.y, m ? .85 : .65);
            if (m) tBt(.5);
          }
          if (m) lift(.7);
          sSb(msg);
        }
      }) || null;
      sCl(spec, Y);
      live.glance = ht.createGlanceRowController?.(doc, {
        isReduced: rd,
        isSuspended: sp,
        onJump() {
          live.lSC = nM();
          live.lDr = 0;
        }
      }) || null;
      live.inspiration = ht.createInspirationRowController?.(doc, {
        isDisabled: isOff,
        onSelect(d) {
          const b = gIB();
          yld();
          cTap();
          if (b && ht.writeComposerDraft?.(doc, b, d.promptSeed)) {
            live.cFoc = Y;
            nD(b);
            sFc(b, Y);
            sCp(Y);
            live.gaze?.guideComposer?.(b);
          }
          lift(1.4);
          whip('poke_snap', {
            p: [.15, -.25, .94],
            strength: 1.05
          });
          tBt(.85);
          live.title?.triggerKey?.(1);
          sSb('已填入起步灵感，可直接补充细节或回车发送', 3600);
          sI();
        },
        onRefresh() {
          pTy(1.18);
          yld();
          sSb('已换一批工作区起手灵感', 2600);
        }
      }) || null;
      addAll(ui.stage, [hR, ui.sw, live.clock?.el, live.glance?.el, live.inspiration?.el, bBr()].filter(Boolean));
      h0.insertBefore(ui.stage, h0.firstChild || null);
      h0.appendChild(ui.pop);
      tAx(h0, rw);
      const popC = mods.createHomeStatsPopoversController;
      if (isFn(popC)) live.popovers = ok(() => popC(doc, {
        hostEl: ui.pop,
        getStageCenterX: () => {
          const sr = rect(ui.stage);
          return sr && sr.width > 10 ? sr.left + sr.width * .5 : vw() * .5;
        },
        isReducedMotion: isOff,
        onStateChange: () => sDk()
      })) || null;
      if (!isLM() && !vReq.pile) live.warmV(0);
      bE(g0, spec, F);
      live.theater = ht.createIdleTheaterController?.(doc, {
        isSuspended: sp,
        isReduced: () => live.red || isLite(),
        isBusy: () => !!(live.cFoc || popA() || live.navOut),
        spinSculpture: i => live.propsHost?.triggerShowcaseSpin?.(i) || null,
        orbLookAt: (x, y) => sGz('idle', x, y),
        orbHappy: () => live.orbHost?.setExpression?.('happy', F),
        sweepTitle: swp,
        orbRibbonFlourish: () => {
          whip('pet_ribbon', F);
          whip('eye_sweep', 1);
        }
      }) || null;
      bindHomeEvents(h0, g0);
      pRd();
      live.title?.snapRest?.();
      sDk();
      live.intro = ht.createHomeIntroController?.(doc, {
        getStage: () => ui.stage,
        getOrbDrop: () => ui.od,
        setFluidIntro: s => live.fluidHost?.setIntroState?.(s),
        setPianoIntro: (t, ez) => live.title?.setIntroAt?.(t, ez),
        clearPianoIntro: () => live.title?.clearIntro?.(),
        getComposerEls: () => [gIB(), ui.wsBar, ui.sw].filter(Boolean),
        getChromeEls: () => [ui.br, live.clock?.el, live.glance?.el].filter(Boolean),
        isReduced: rd,
        isSuspended: sp,
        onComposerReady: () => {
          live.cRdy = Y;
          sI();
        },
        onDone: () => {
          live.cRdy = Y;
          sI();
        }
      }) || null;
      if (live.intro) live.intro.start();else {
        live.cRdy = Y;
        sI();
      }
      if (!live.susp) {
        live.living?.onHomeEnter?.(F);
        sSb(dSub(), live.living ? 0 : 5200);
      }
      pLy(h0, g0, 1);
    }
    return {
      restoreEngines,
      wE,
      mountOrb,
      watchOrb,
      mount
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createClientBindingsUnit = function ({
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
  }, live) {
    function iSb(doc) {
      const m = gM();
      if (!m || !doc?.body) return;
      m.patchBorealisPrefs = pBP;
      const gp = () => live.pl,
        sO = {
          isSuspended: isRed
        },
        dO = {
          isSuspended: isDocRed
        },
        mkF = (c, fn, ...a) => c || (isF(fn) ? fn(...a) : null),
        mkC = (c, k, ...a) => mkF(c, m[`create${k}Controller`], ...a);
      live.pCmp = mkC(live.pCmp, 'PrismCompat', doc);
      live.ikC = mkC(live.ikC, 'IconKit', doc);
      live.iSt = mkC(live.iSt, 'IconsStatus', doc, dO);
      live.aHr = mkC(live.aHr, 'AccountHero', doc, {
        getPolarity: gp,
        ...sO
      });
      live.wFx = mkC(live.wFx, 'WorkspaceFx', {
        ...sO,
        onHomeReturn: () => live.hStg?.playReturnBloom?.()
      });
      live.cAtt = mkC(live.cAtt, 'ComposerAttachments', doc, sO);
      live.cFx = mkC(live.cFx, 'ConversationFx', doc, sO);
      live.aOrb = mkC(live.aOrb, 'ActionOrb', {
        isReducedMotion: () => live.mOff,
        isSuspended: () => live.susp,
        getPreset: () => live.preset,
        getPolarity: gp,
        triggerSendRipple: b => live.wFx?.triggerSendRipple?.(b)
      });
      live.mPk = mkC(live.mPk, 'ModelPicker');
      live.hStg = mkF(live.hStg, m.homeStage?.createHomeStageController, doc, {
        onPresetSelected: (np, mt) => aPr(doc, np, mt),
        onSkinSelected: sk => pBP({
          orbSkin: sk
        }),
        onOrbModeSelected: om => pBP({
          orbMode: om
        }),
        initialSkin: live.c0?.themePrefs?.borealis?.orbSkin,
        initialOrbMode: nOm(rdBp(live.c0)),
        themePrefs: live.c0?.themePrefs
      });
      live.qSet = mkC(live.qSet, 'QuickSettings', doc, {
        persistSettingBatch: patchSet,
        toggleTheme: (p, x, y) => {
          live.sUn = now() + 360;
          if (isF(root.__agPrismToggleTheme)) try {
            root.__agPrismToggleTheme(p, x, y);
          } catch {}
        },
        getPolarity: gp
      });
      live.sMh = mkC(live.sMh, 'SessionMasthead', doc, {
        ...dO,
        getPolarity: gp,
        onSwarmCountChange: syncSw
      });
      live.cAud = mkC(live.cAud, 'CeramicAudio', {
        isSuspended: () => live.susp,
        isReducedMotion: () => live.mOff || iMAO(doc),
        config: live.c0
      });
      const lctx = {
        doc,
        root,
        mods: m,
        getMotionLevel: () => live.mT,
        getPreset: () => live.preset,
        getPolarity: gp,
        isReduced: () => isHardRed(doc)
      };
      live.aStg = mkF(live.aStg, m.ambientStage?.create, lctx);
      live.cEl = mkF(live.cEl, m.celebrateFx?.create, lctx);
      root.__agBrLiving = {
        getAmbientState: () => live.aStg?.getState?.() || null,
        getCelebrateState: () => live.cEl?.getState?.() || null,
        triggerMoment: (k, el) => live.cEl?.triggerMoment?.(k, el) ?? false,
        setDebugRunning: v => {
          live.dbgRun = v == null ? null : !!v;
          return sLR(doc, true);
        }
      };
      if (obs.size === 0 && isF(root.MutationObserver)) {
        const hit = (n, s) => mtOf(n, s) || qsOf(n, s),
          isIgn = n => !n || n.nodeType !== 1 || mtOf(n, IG),
          isPopA = (n, pa) => !!(n && n.nodeType === 1 && pa && mtOf(n, pa)),
          needIk = n => !isIgn(n) && hit(n, IK_SEL),
          isMenuN = n => !!(n && !hit(n, S_ST) && hit(n, S_MENU)),
          pageZone = n => mtOf(n, HM) ? Z_HOME | Z_CV | Z_CP | Z_SB : mtOf(n, CV_ROOT) ? Z_CV | Z_CP | Z_OV : 0;
        const rNd = (an, scoped) => {
          if (isIgn(an)) return 0;
          const page = pageZone(an) || ((!scoped || scoped === Z_OV) && an.firstElementChild ? pageZone(qsOf(an, PS)) : 0);
          if (page || scoped) return page;
          if (hit(an, S_ST)) return Z_ST;
          if (hit(an, S_OV)) return Z_OV | (mtOf(an, S_CP) || qsOf(an, CP_IN) ? Z_CP : 0) | (hit(an, S_CV) ? Z_CV : 0);
          if (hit(an, S_SB)) return Z_SB;
          return zoneOf(an, doc);
        };
        let hQ = false;
        const mHN = () => {
          if (hQ) return;
          sRC(doc);
          if (!isF(root.queueMicrotask)) return;
          hQ = true;
          root.queueMicrotask(() => {
            hQ = false;
            if (!live.dead) {
              live.hStg?.syncVisibility?.();
              sRC(doc);
            }
          });
        };
        const lHN = nodes => {
          if (!live.hStg || !is1(de(doc), AH) && !live.hStg.isHomeVisible?.()) return false;
          for (let j = 0; j < nodes.length; j++) {
            const rn = nodes[j];
            if (!isIgn(rn) && hit(rn, HM)) {
              try {
                live.hStg.syncVisibility?.();
              } catch {}
              if (!qsOf(doc, HM)) sRC(doc, false);
              return true;
            }
          }
          return false;
        };
        const o = new root.MutationObserver(muts => {
          let mk = 0,
            scNull = false,
            rD0 = false,
            tD0 = false,
            ikHit = false;
          const scs = new Set(),
            hEl = de(doc);
          const addSc = n => {
            if (scNull) return;
            const r = clOf(n, SC_SEL) || null;
            if (scs.has(r)) return;
            if (!r || scs.size >= 12) {
              scNull = true;
              scs.clear();
              return;
            }
            scs.add(r);
          };
          const pa = gM()?.OWN_POP_ALLOW,
            pPop = (ls, lim, fn) => {
              for (let j = 0; j < ls.length && j < lim; j++) {
                const x = ls[j];
                if (isPopA(x, pa) || !isIgn(x) && isMenuN(x)) fn?.(x);
              }
            };
          for (let i = 0; i < muts.length; i++) {
            const mt = muts[i],
              t = mt.target,
              adds = mt.addedNodes,
              rems = mt.removedNodes,
              aL = adds?.length | 0,
              rL = rems?.length | 0,
              isAt = mt.type === 'attributes',
              isCL = mt.type === 'childList',
              an = isAt ? mt.attributeName : '';
            if (!t || t.nodeType !== 1) continue;
            if (clOf(t, IG)) {
              if (isCL && t.id === 'ag-prism-overlay-portal') {
                if (aL) pPop(adds, 16, x => live.bRt?.syncOnAdded?.(x));
                if (rL) pPop(rems, 6, x => live.bRt?.syncOnRemoved?.(x));
              } else if (isAt && an === 'hidden' && isPopA(t, pa)) sRC(doc);
              continue;
            }
            if (isAt && t !== hEl && t !== doc.body) {
              if (an === 'disabled' && !clOf(t, S_CP)) continue;
              if ((an === 'data-state' || an === 'aria-expanded') && !mtOf(t, PS) && clOf(t, S_POP) && !clOf(t, S_ST)) continue;
            }
            if (t === hEl) {
              if (an === ABl || an === AM || an === ACm || an === APm || an === AFp || an === AB || an === ACf || an === ATf || an === ACb) {
                if (an === AFp || an === ACf || an === ATf) {
                  const nf = normFps(ga(hEl, an), doc);
                  live.tFps = nf;
                  if (ga(hEl, AFp) !== nf) sa(hEl, AFp, nf);
                  if (isO(live.c0)) live.c0.targetFps = nf;
                  live.aOrb?.syncDom?.();
                  sLv(doc);
                  continue;
                }
                if (an === AB || an === ACb) {
                  const nb = normBat(ga(hEl, an), doc);
                  live.bSav = nb;
                  if (ga(hEl, AB) !== nb) sa(hEl, AB, nb);
                  if (isO(live.c0)) live.c0.batterySaver = nb;
                  live.aOrb?.syncDom?.();
                  sLv(doc);
                  continue;
                }
                if (an !== ABl) {
                  const pT0 = live.mT;
                  if (an === AM) {
                    const bm = lc(ga(hEl, AM));
                    live.mT = normMotion(bm, ga(hEl, APm), doc);
                    if (bm === 'full') sa(hEl, AM, live.mT);
                  } else {
                    const pm = ga(hEl, APm),
                      cm = lc(ga(hEl, ACm));
                    live.mT = pm === 'performance' ? 'off' : MOTIONS.has(cm) ? cm : normMotion(live.c0?.motionLevel, live.c0?.performanceMode, doc);
                    if (ga(hEl, AM) !== live.mT) sa(hEl, AM, live.mT);
                  }
                  live.mOff = live.mT === 'off' || iMAO(doc);
                  if (isO(live.c0)) live.c0.motionLevel = live.mT;
                  if (live.mT !== pT0) {
                    eME(doc, live.mT);
                    live.aOrb?.syncDom?.();
                    sLv(doc);
                  }
                }
                setPause(doc);
                continue;
              }
              if (an === BH) {
                mk |= Z_HOME;
                continue;
              }
              if (an === 'class' && getPol(doc, live.c0) === live.pl) continue;
              if ((an === AVo || an === AT) && live.pLk && now() >= live.sUn) {
                const hv = ga(hEl, an);
                if ((hv === LD || hv === DK) && hv !== live.pLk.pol) live.pLk = null;
              }
              mk |= Z_PL;
              scNull = true;
              ikHit = true;
              continue;
            }
            if (isAt) {
              if (an === DTC) {
                tD0 = true;
                mk |= Z_CV;
                addSc(t);
                continue;
              }
              if (an === 'data-cascade-id' || an === 'hidden' || an === 'aria-hidden') {
                if (an === 'aria-hidden' && !mtOf(t, PS) && (mtOf(t, S_POP) || clOf(t, S_POP))) continue;
                const page = pageZone(t) || (t.firstElementChild ? pageZone(qsOf(t, an === 'data-cascade-id' ? CV_ROOT : PS)) : 0);
                if (page) {
                  rD0 = true;
                  mk |= page;
                  ikHit = true;
                  addSc(t);
                  continue;
                }
                if (an === 'hidden') {
                  const pSel = gM()?.POP_LIVE_SEL;
                  if (mtOf(t, '.ag-cs-nav-outline-popover,[data-base-ui-popup]') || mtOf(t, S_POP) || pSel && mtOf(t, pSel)) {
                    sRC(doc);
                    continue;
                  }
                }
                if (an === 'data-cascade-id' || an === 'aria-hidden') continue;
              }
            }
            if (t === doc.body) {
              if (isAt) {
                if (an === BH || an === DBH) mk |= Z_HOME;else if (an === AGY_T && getPol(doc, live.c0) !== live.pl) {
                  mk |= Z_PL;
                  scNull = true;
                  ikHit = true;
                }
                continue;
              }
              const ns = aL ? adds : rems,
                nL = ns?.length | 0;
              let bz = 0;
              for (let j = 0; j < nL && j < 4; j++) {
                const nd = ns[j],
                  nz = rNd(nd);
                if (aL && !(nz & (Z_CV | Z_HOME)) && !isIgn(nd) && isMenuN(nd)) {
                  sFa(doc, nd);
                  continue;
                }
                if (nz) {
                  if (nz & (Z_HOME | Z_CV)) rD0 = true;
                  bz |= nz;
                  ikHit = true;
                  addSc(nd);
                  if (aL && nz & Z_HOME) mHN();
                  if (aL && nz & Z_ST) sRC(doc, U, true);
                  if (aL && nz & (Z_OV | Z_SB)) sFa(doc, nd);
                }
              }
              if (aL) pPop(adds, 16, x => live.bRt?.syncOnAdded?.(x));
              if (rL) pPop(rems, 6, x => live.bRt?.syncOnRemoved?.(x));
              if (rL && lHN(rems)) {
                rD0 = true;
                bz |= Z_HOME | Z_CV;
                ikHit = true;
              }
              if (bz) mk |= bz;
              continue;
            }
            if (isAt && (an === 'class' || an === 'style') && clOf(t, SCL) && !mtOf(t, 'button,a,[role="button"],[data-testid*="conversation-row"],[data-testid*="project-header"],.ag-prism-part-conv-row')) continue;
            if (isCL && (aL || rL)) {
              if (aL && aL <= 16) for (let j = 0; j < aL; j++) if (isIgn(adds[j]) && isPopA(adds[j], pa)) live.bRt?.syncOnAdded?.(adds[j]);
              if (rL) for (let j = 0; j < rL && j < 6; j++) if (isIgn(rems[j]) && isPopA(rems[j], pa)) live.bRt?.syncOnRemoved?.(rems[j]);
              let real = false;
              for (const lst of [adds, rems]) if (!real && lst?.length) for (let j = 0; j < lst.length && j < 16; j++) if (!isIgn(lst[j])) {
                real = true;
                break;
              }
              if (!real) continue;
              if (aL) {
                if (aL > 16) live.bRt?.tagHotHost?.(t);else for (let j = 0; j < aL; j++) if (!isIgn(adds[j])) live.bRt?.syncOnAdded?.(adds[j]);
              }
              if (rL) for (let j = 0; j < rL && j < 6; j++) if (!isIgn(rems[j])) live.bRt?.syncOnRemoved?.(rems[j]);
            }
            if (aL && uTF(live.c0)) for (let j = 0; j < aL && j < 6; j++) if (!isIgn(adds[j]) && hit(adds[j], '.xterm')) {
              schedTf(doc);
              break;
            }
            if (clOf(t, S_MENU) && !clOf(t, S_ST)) {
              if (isCL && aL) sFa(doc, t);
              continue;
            }
            let z = zoneOf(t, doc);
            if (z === Z_CV && aL) {
              live.bRt?.noteStreamActivity?.();
              if (mtOf(t, CV_ROOT) || !live.lVp) {
                for (let j = 0; j < aL && j < 4; j++) if (mtOf(adds[j], VP_S) || mtOf(t, CV_ROOT) && qsOf(adds[j], VP_S)) {
                  rD0 = true;
                  live.lCv = live.lVp = null;
                  break;
                }
              }
            }
            if (aL && (!z || z === Z_OV || z === Z_SB)) {
              const scoped = z;
              for (let j = 0; j < aL && j < 4; j++) {
                const nd = adds[j],
                  rz = rNd(nd, scoped);
                if (!scoped && !(rz & (Z_CV | Z_HOME)) && !isIgn(nd) && isMenuN(nd)) {
                  sFa(doc, nd);
                  continue;
                }
                if (rz & (Z_HOME | Z_CV)) rD0 = true;
                z |= rz;
                if (rz & Z_HOME) mHN();
              }
            }
            if (rL && lHN(rems)) {
              rD0 = true;
              z |= Z_HOME | Z_CV;
            }
            if (!tD0 && isCL && z & (Z_CV | Z_CP)) {
              if (mtOf(t, Q_LAY) || clOf(t, Q_LAY)) tD0 = true;else for (const lst of [adds, rems]) if (!tD0 && lst?.length) for (let j = 0; j < lst.length && j < 6; j++) {
                const n = lst[j];
                if (n?.nodeType === 1 && (hit(n, Q_LAY) || ga(n, DTC) != null || qsOf(n, `[${DTC}]`))) {
                  tD0 = true;
                  break;
                }
              }
            }
            if (!z) {
              if (an === 'disabled' && clOf(t, S_CP)) z = Z_CP;else continue;
            }
            if (isCL) {
              if (z === Z_SB && clOf(t, SCL)) {
                let sent = false;
                if (aL) {
                  if (aL > 16) {
                    sFa(doc, t);
                    sent = true;
                  } else for (let j = 0; j < aL; j++) if (!isIgn(adds[j])) {
                    sFa(doc, adds[j]);
                    sent = true;
                  }
                }
                if (!sent && rL) for (let j = 0; j < rL && j < 16; j++) if (!isIgn(rems[j])) {
                  sFa(doc, t);
                  sent = true;
                  break;
                }
                if (!sent) sFa(doc, t);
                continue;
              }
              if (aL && z & Z_ST) sRC(doc, U, true);
              if (aL && z & (Z_OV | Z_SB)) sFa(doc, t);
            }
            if (!ikHit) {
              if (z !== Z_CV) ikHit = true;else if (isCL && aL) {
                if (aL > 8) ikHit = true;else for (let j = 0; j < aL; j++) if (needIk(adds[j])) {
                  ikHit = true;
                  break;
                }
              } else if (isAt && mtOf(t, 'button,svg')) ikHit = true;
            }
            addSc(t);
            mk |= z;
          }
          if (tD0 && !isGuard()) live.sMh?.syncTurns?.();
          if (!isGuard() && (rD0 || mk & (Z_CV | Z_HOME) && now() < live.aUnt)) {
            const view = live.wFx?.syncRoute?.();
            if (view) {
              live.bRt?.syncRouteSheets?.(view.h, view.cv, view.vp);
              setHomeSh(doc, !!view.h);
              if (view.h || view.vp) syncMh(ROUTE_HEADER);
            }
            if (rD0 && !live.lCv) run(() => live.aStg?.reconcile?.());
          }
          if (mk) {
            if (!live.vtF && mk & Z_PL && getPol(doc, live.c0) !== live.pl) {
              ct(live.rT);
              live.rT = live.rTA = 0;
              live.pMask = 0;
              live.pFull = false;
              live.pIk = false;
              pSc.clear();
              scan(doc);
              return;
            }
            sSc(doc, mk, scNull ? null : scs.size === 1 ? [...scs][0] : scs.size ? [...scs] : null, ikHit);
          }
        });
        try {
          o.observe(de(doc), {
            attributes: true,
            attributeFilter: [AT, AVo, ABl, AM, ACm, APm, AFp, AB, ACf, ATf, ACb, AGY_T, BH, 'class']
          });
          o.observe(doc.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [AGY_T, BH, DBH, 'disabled', 'data-selected', CS('row-running'), 'data-ag-sub-running', B('thinking-live'), 'data-streaming', 'data-state', 'data-status', 'aria-busy', 'data-running', 'aria-expanded', 'hidden', 'aria-hidden', 'data-cascade-id', DTC]
          });
          obs.add(o);
        } catch {}
      }
      if (lsns.length === 0) {
        const onP = () => setPause(doc),
          onVtP = () => {
            if (live.dead || live.vtF) return;
            live.vtF = true;
            ct(live.vT);
            live.vT = sT(() => resumeVt(doc), 2200);
          },
          onVtR = () => resumeVt(doc),
          onSw = ev => {
            if (live.dead) return;
            const rt0 = ev?.detail?.resolvedTheme || ev?.detail?.theme,
              np = rt0 === LD || rt0 === DK ? rt0 : getPol(doc, live.c0),
              df = !!(live.vtF || ev?.detail?.deferHeavy || is1(de(doc), AF));
            live.pLk = {
              pol: np,
              preset: '',
              until: now() + 1400
            };
            if (live.pPr) {
              const pp = live.pPr;
              live.pPr = null;
              ct(live.pTm);
              live.pTm = 0;
              live.pLk.preset = pp.np;
              cPV(doc, pp.np, pp.tp, true, df);
              return;
            }
            if (now() < live.sUn) {
              live.pl = np;
              sa(de(doc), AP, np);
              return;
            }
            const tp = live.preset || readPr() || (np === DK ? 'deep_night' : 'terracotta');
            live.pLk.preset = tp;
            cPV(doc, tp, np, true, df);
          },
          addL = (tg, nm, fn, cap) => {
            if (isF(tg?.addEventListener)) {
              tg.addEventListener(nm, fn, cap);
              lsns.push([tg, nm, fn, cap]);
            }
          };
        addL(doc, 'visibilitychange', onP);
        addL(root, 'blur', onP);
        addL(root, 'focus', onP);
        addL(root, 'ag-prism-theme-switch', onSw);
        addL(root, 'ag-br:vt-pause', onVtP);
        addL(root, 'ag-br:vt-resume', onVtR);
        addL(root, 'ag-br:drag-end', () => fixHV(doc));
      }
      const hasBind = () => isF(root.__agPrismThemeAssetCall) || isF(root.__agPrismSetting);
      if (hasBind()) live.hadB = true;
      if (live.hadB && !live.wT && isF(root.setInterval)) {
        live.mB = 0;
        live.wT = root.setInterval(() => {
          if (live.dead) {
            root.clearInterval?.(live.wT);
            live.wT = 0;
            return;
          }
          if (hasBind()) {
            live.mB = 0;
            return;
          }
          if (++live.mB >= 2) {
            root.clearInterval?.(live.wT);
            live.wT = 0;
            try {
              root.__agPrismThemePack?.destroy?.();
            } catch {}
          }
        }, 2500);
        live.wT?.unref?.();
      }
    }
    return {
      iSb
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

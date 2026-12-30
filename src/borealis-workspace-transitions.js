(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createWorkspaceTransitionsUnit = function ({
    doc,
    isSusp,
    isHomeVis,
    onRet,
    tms,
    ripSc,
    routeAnimations,
    nowMs,
    isStreamBurst,
    clrT,
    root,
    mods,
    OW,
    SPR,
    FB_SPIN,
    BG_EXCL,
    SH_SEL,
    CV_SEL,
    BOX_SEL,
    qs,
    qa,
    ga,
    sa1,
    ra,
    clOf,
    isDead,
    ap,
    rm,
    sn,
    mk,
    waveSvg
  }, live) {
    const dropSvg = () => ap(sn(doc, 'svg', {
      width: 15,
      height: 15,
      viewBox: '0 0 16 16',
      fill: 'none',
      'aria-hidden': 'true'
    }), sn(doc, 'path', {
      d: 'M8 10.5V3M8 3L5.2 5.8M8 3L10.8 5.8',
      stroke: 'currentColor',
      'stroke-width': 1.45,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    }), sn(doc, 'path', {
      d: 'M3 10.5V12a1.2 1.2 0 0 0 1.2 1.2h7.6A1.2 1.2 0 0 0 13 12v-1.5',
      stroke: 'currentColor',
      'stroke-width': 1.45,
      'stroke-linecap': 'round'
    }));
    function ensureRip() {
      if (live.dead || !doc?.querySelectorAll) return;
      const scs = qa(doc, `${BOX_SEL} .surface-composer`),
        need = [];
      for (let i = 0; i < scs.length; i += 1) {
        const sc = scs[i];
        if (ripSc.has(sc) && sc.firstChild?.classList?.contains?.('ag-br-composer-ripple')) continue;
        need.push([sc, !qs(sc, '.ag-br-composer-ripple'), !qs(sc, '.ag-br-drop-overlay')]);
      }
      for (let i = 0; i < need.length; i += 1) {
        const [sc, aR, aO] = need[i];
        if (aR) sc.insertBefore(mk(doc, 'span', 'ag-br-composer-ripple', {
          [OW]: '1',
          'aria-hidden': 'true'
        }), sc.firstChild);
        if (aO) ap(sc, ap(mk(doc, 'div', 'ag-br-drop-overlay', {
          [OW]: '1',
          'data-testid': 'borealis-drop-hint',
          'aria-hidden': 'true'
        }), ap(mk(doc, 'span', 'ag-br-drop-pill'), dropSvg(), mk(doc, 'span', '', null, '\u677e\u624b\u6302\u8f7d\u4e3a\u4e0a\u4e0b\u6587\u82af\u7247'))));
        ripSc.add(sc);
      }
    }
    function veil(kind, ms) {
      if (live.dead || isSusp() || !doc?.body) return;
      rm(live.aVeil);
      const v = mk(doc, 'div', 'ag-br-trans-veil', {
        [OW]: '1',
        'data-kind': kind,
        'aria-hidden': 'true'
      });
      ap(doc.body, v);
      live.aVeil = v;
      const tid = setTimeout(() => {
        tms.delete(tid);
        if (live.aVeil === v) live.aVeil = null;
        rm(v);
      }, ms);
      tms.add(tid);
    }
    function showBorealisToast(opts = {}) {
      if (live.dead || !doc?.body) return;
      const tone = opts.tone === 'success' || opts.tone === 'warn' ? opts.tone : 'info',
        msg = String(opts.message || '').trim();
      if (!msg) return;
      if (live.hideTimer) live.hideTimer = clrT(live.hideTimer);
      if (live.morphTimer) live.morphTimer = clrT(live.morphTimer);
      mods.warmSheet?.('pop', 560, 1);
      const shown = Boolean(live.toast && live.toast.isConnected);
      if (!live.toast) {
        live.toast = ap(mk(doc, 'div', 'ag-br-toast ag-br-toast-split', {
          [OW]: '1',
          'data-testid': 'borealis-toast',
          role: 'status',
          'aria-live': 'polite'
        }), mk(doc, 'span', 'ag-br-toast-stamp ag-br-toast-seal', {
          'aria-hidden': 'true'
        }), mk(doc, 'span', 'ag-br-toast-bridge', {
          'aria-hidden': 'true'
        }), mk(doc, 'span', 'ag-br-toast-msg'));
        ap(doc.body, live.toast);
      }
      sa1(live.toast, 'data-tone', tone);
      const te = qs(live.toast, '.ag-br-toast-msg');
      if (te) te.textContent = msg;
      sa1(live.toast, 'data-phase', shown ? 'morphing' : 'entering');
      if (!isSusp()) {
        live.morphTimer = setTimeout(() => {
          tms.delete(live.morphTimer);
          live.morphTimer = 0;
          if (live.toast && !live.dead) sa1(live.toast, 'data-phase', 'shown');
        }, shown ? 180 : 220);
        tms.add(live.morphTimer);
      } else sa1(live.toast, 'data-phase', 'shown');
      live.hideTimer = setTimeout(() => {
        tms.delete(live.hideTimer);
        live.hideTimer = 0;
        if (!live.toast || live.dead) return;
        sa1(live.toast, 'data-phase', 'exiting');
        const oid = setTimeout(() => {
          tms.delete(oid);
          if (live.toast && ga(live.toast, 'data-phase') === 'exiting') {
            rm(live.toast);
            live.toast = null;
            mods.reclaimSheet?.('pop', 220, 1);
          }
        }, isSusp() ? 0 : 180);
        tms.add(oid);
      }, Math.max(1200, Number(opts.durationMs) || 2400));
      tms.add(live.hideTimer);
    }
    mods.showBorealisToast = showBorealisToast;
    function fireBloom() {
      if (live.dead || isSusp()) return;
      const now = Date.now();
      if (now - live.lBloom < 350 || mods.homeSurge?.isActive?.()) return;
      live.lBloom = now;
      try {
        mods.homeSurge?.playReturnBloom?.(ga(doc?.documentElement, 'data-ag-borealis-preset') || 'terracotta', {
          durationMs: 220
        });
      } catch {}
    }
    function isSubRun(n) {
      if (!n || n.isConnected === false || String(n.tagName || '').toLowerCase() === 'svg') return false;
      if (ga(n, 'data-testid') === 'conversation-pill-icon-subagent' || n.matches?.(`${BG_EXCL},[data-testid="running-row"]`) || clOf(n, BG_EXCL)) return false;
      if (ga(n, 'data-ag-sub-running') === '1' || ga(n, 'aria-busy') === 'true' || ga(n, 'data-running') === 'true' || ga(n, 'data-state') === 'running') return true;
      if (Array.from(qa(n, '.ag-br-status-slot[data-state="thinking"],.ag-br-status-slot[data-state="tool"],[data-ag-br-status="thinking"],[data-ag-br-status="tool"]')).some(el => !clOf(el, BG_EXCL))) return true;
      if (mods.swarmGlyphs?.hasLiveNativeSpinner && (!n.matches?.('[data-testid="subagent-tab-content"]') || !qs(n, BG_EXCL))) return mods.swarmGlyphs.hasLiveNativeSpinner(n);
      if (typeof n.querySelector === 'function' && !qs(n, FB_SPIN)) return false;
      return Array.from(qa(n, FB_SPIN)).some(sp => !isDead(sp) && !sp.hidden && !clOf(sp, `[${OW}="1"],${BG_EXCL}`) && (sp.style?.display !== 'none' || sp.matches?.(SH_SEL) || clOf(sp, SH_SEL)));
    }
    function swarmStats(cEl, force) {
      if (!doc?.querySelectorAll) return {
        v: false,
        a: 0,
        t: 0
      };
      const now = nowMs();
      if (!force && live.swarmCache && isStreamBurst() && now - live.swarmCacheAt < 500) return live.swarmCache;
      const ns = qa(doc, '[data-testid="subagent-node"],[data-ag-br-swarm-glyph="1"],[data-side-panel-body] [data-testid="subagent-row"],[data-testid="aux-pane-split"] [data-testid="subagent-row"],[data-testid="subagent-tab-content"]'),
        seen = new Set();
      let a = 0;
      for (let i = 0; i < ns.length; i += 1) {
        const n = ns[i];
        if (!n || seen.has(n) || String(n.tagName || '').toLowerCase() === 'svg') continue;
        if (ga(n, 'data-testid') === 'conversation-pill-icon-subagent' || n.matches?.(`${BG_EXCL},[data-testid="running-row"]`) || clOf(n, BG_EXCL)) continue;
        seen.add(n);
        if (isSubRun(n)) a += 1;
      }
      const sc = cEl || qs(doc, CV_SEL),
        idle = qs(sc, '[data-testid="idle-status-text"]');
      const m = idle ? String(idle.textContent || '').match(/(\d+)\s+subagents?\s+running|(\d+)\s*\u4e2a\u5b50(?:\u4ee3\u7406|\u667a\u80fd\u4f53)/i) : null;
      const fa = m ? Number(m[1] || m[2]) || 0 : 0;
      if (fa > a) a = fa;
      let rdxA = 0,
        rdxT = 0,
        hasRdx = false;
      try {
        const rdx = mods.userProfile?.getSwarmLiveStats?.(doc);
        if (rdx && typeof rdx === 'object') {
          hasRdx = Boolean(rdx.hasStore);
          rdxA = Number(rdx.activeCount) || (rdx.hasRunning ? 1 : 0);
          rdxT = Math.max(Number(rdx.totalCount) || 0, rdxA);
        }
      } catch {}
      let fbCnt = 0;
      if (!hasRdx) {
        try {
          const fb = root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc) || root.__agPrismHostEnhancer?._activeFiberSubagents;
          if (fb && typeof fb.activeCount === 'number' && fb.activeCount > 0) fbCnt = fb.activeCount;
        } catch {}
      }
      if (fbCnt > a) a = fbCnt;
      if (rdxA > a) a = rdxA;
      const hasTrig = Boolean(qs(sc, 'button[aria-label*="Swarm" i], a[href*="swarm"], button[title="Swarm"]') || qs(doc, 'button[title="Swarm"]'));
      const t = Math.max(seen.size, fbCnt, rdxT);
      live.swarmCache = {
        v: t > 0 || a > 0 || hasTrig,
        a,
        t
      };
      live.swarmCacheAt = now;
      return live.swarmCache;
    }
    function syncTopbarSwarmPill(hEl, cEl) {
      if (live.dead || !doc?.querySelector) return;
      const h = hEl === undefined ? qs(doc, '.agy-home') : hEl;
      const c = cEl === undefined ? h ? null : qs(doc, CV_SEL) : cEl;
      const tb = !h && c ? qs(doc, '[data-testid="pane-titlebar-toolbar"]') : null;
      const st = tb ? swarmStats(c) : {
        v: false,
        a: 0,
        t: 0
      };
      if (!tb || !st.v) {
        if (live.sPill?.parentNode) live.sPill.remove();
        return;
      }
      if (!live.sPill) {
        live.sLbl = mk(doc, 'span', 'ag-br-swarm-label');
        const b = ap(mk(doc, 'button', 'ag-br-swarm-pill is-boot', {
          type: 'button',
          [OW]: '1',
          'data-testid': 'borealis-topbar-swarm-pill',
          'aria-label': 'Swarm live status',
          title: 'Swarm live status'
        }), mk(doc, 'span', 'ag-br-swarm-dot', {
          'aria-hidden': 'true'
        }), live.sLbl, ap(mk(doc, 'span', 'ag-br-swarm-wave-wrap', {
          'aria-hidden': 'true'
        }), waveSvg(doc)));
        try {
          b.style.webkitAppRegion = 'no-drag';
          b.style.appRegion = 'no-drag';
        } catch {}
        b.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          const ds = qs(doc, `${CV_SEL} button[aria-label*="Swarm" i], ${CV_SEL} a[href*="swarm"], button[title="Swarm"]`);
          if (ds) {
            ds.click();
            return;
          }
          const foc = () => {
            if (live.dead) return false;
            const tg = qs(doc, '[data-testid="overview-panel"] [data-testid="subagent-node"][data-ag-sub-running="1"]') || qs(doc, '[data-testid="overview-panel"] [data-testid="subagent-node"]') || qs(doc, '[data-testid="subagent-node"], [data-testid="subagent-row"]');
            tg?.scrollIntoView?.({
              behavior: 'smooth',
              block: 'nearest'
            });
            return Boolean(tg);
          };
          if (qs(doc, '[data-testid="overview-panel"]') && foc()) return;
          const ax = qs(doc, '[data-testid="toggle-aux-sidebar"]');
          if (ax) {
            ax.click();
            const tid = setTimeout(() => {
              tms.delete(tid);
              foc();
            }, 120);
            tms.add(tid);
          }
        });
        live.sPill = b;
        const bt = setTimeout(() => {
          tms.delete(bt);
          b.classList?.remove?.('is-boot');
        }, 320);
        tms.add(bt);
      }
      const sb = st.a === 0,
        sv = sb ? 'true' : 'false';
      if (ga(live.sPill, 'data-standby') !== sv) sa1(live.sPill, 'data-standby', sv);
      const cnt = sb ? st.t : st.a,
        nl = cnt > 0 ? `Swarm \u00b7 ${cnt}` : 'Swarm';
      if (live.sLbl.textContent !== nl) live.sLbl.textContent = nl;
      const row = Array.from(tb.children || []).find(ch => ch && ch.nodeType === 1 && ch.tagName === 'DIV' && ch.classList?.contains?.('flex') && ch.getAttribute?.('role') !== 'button' && !ch.matches?.('[data-testid="app-update-button"],[data-testid="manual-update-button"]') && ch !== live.sPill) || tb;
      const isUpdEl = n => {
        if (!n?.getAttribute) return false;
        const tid = String(ga(n, 'data-testid') || '').toLowerCase(),
          al = String(ga(n, 'aria-label') || '').toLowerCase();
        return tid === 'app-update-button' || tid === 'manual-update-button' || tid.includes('update') || al.includes('update') || al.includes('restart') || al.includes('\u66f4\u65b0') || al.includes('\u91cd\u542f');
      };
      const rowCh = Array.from(row.children || []);
      let updIdx = -1;
      for (let i = 0; i < rowCh.length; i += 1) {
        const ch = rowCh[i];
        if (!ch || ch === live.sPill) continue;
        if (isUpdEl(ch)) {
          updIdx = i;
          continue;
        }
        const sub = qa(ch, '[data-testid],[aria-label]');
        for (let j = 0; j < sub.length; j += 1) if (isUpdEl(sub[j])) {
          updIdx = i;
          break;
        }
      }
      const lastUpd = updIdx >= 0 ? rowCh[updIdx] : null;
      let anchor = updIdx >= 0 ? rowCh[updIdx + 1] || null : row.firstElementChild || row.firstChild || null;
      if (anchor === live.sPill) anchor = rowCh[rowCh.indexOf(live.sPill) + 1] || null;
      const sIdx = rowCh.indexOf(live.sPill);
      const needsMove = live.sPill.parentNode !== row || (lastUpd ? sIdx !== updIdx + 1 : sIdx !== 0);
      if (needsMove) {
        if (anchor && typeof row.insertBefore === 'function') row.insertBefore(live.sPill, anchor);else if (live.sPill.parentNode !== row) ap(row, live.sPill);
      }
    }
    mods.syncTopbarSwarmPill = syncTopbarSwarmPill;
    function activeView(hEl, cEl, early) {
      if (!doc?.querySelector) return {
        k: '',
        el: null,
        vp: null,
        h: false
      };
      const hRaw = hEl === undefined ? qs(doc, '.agy-home') : hEl;
      const h = isHomeVis(hRaw) ? hRaw : null;
      if (h) return {
        k: 'home',
        el: h,
        vp: null,
        h: true
      };
      const c = cEl === undefined ? qs(doc, CV_SEL) : cEl;
      if (!c) return {
        k: '',
        el: null,
        vp: null,
        h: false
      };
      const cid = ga(c, 'data-cascade-id') || ga(clOf(c, '[data-cascade-id]'), 'data-cascade-id') || !early && ga(qs(doc, '[data-testid="conversation-row-sidebar"][data-selected="true"]'), 'data-cascade-id') || '';
      return {
        k: `conv:${cid || 'active'}`,
        cid,
        el: clOf(c, 'div.agy-sheet[data-sheet-inset]') || c,
        cv: c,
        vp: qs(c, '[data-testid="autoscroll-viewport"]'),
        h: false
      };
    }
    const cancelTrRaf = () => {
      live.generation += 1;
      if (live.transitionFrame) {
        root.cancelAnimationFrame?.(live.transitionFrame);
        live.transitionFrame = 0;
      }
      for (const a of routeAnimations.splice(0)) a.cancel?.();
    };
    const dblRaf = fn => {
      cancelTrRaf();
      const gen = live.generation;
      if (typeof root.requestAnimationFrame !== 'function') {
        fn();
        return;
      }
      live.transitionFrame = root.requestAnimationFrame(() => {
        if (live.dead || gen !== live.generation) return;
        live.transitionFrame = root.requestAnimationFrame(() => {
          live.transitionFrame = 0;
          if (live.dead || gen !== live.generation) return;
          fn();
        });
      });
    };
    const anim = (el, tf, opt, cnt, op0 = 0.92) => {
      if (isDead(el) || isSusp() || typeof el.animate !== 'function') return;
      try {
        const a = el.animate([{
          opacity: op0,
          transform: tf
        }, {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1)'
        }], opt);
        if (a) routeAnimations.push(a);
        if (cnt) live.tCnt += 1;
      } catch {}
    };
    const spO = (duration, delay = 0) => ({
      duration,
      ...(delay ? {
        delay
      } : {}),
      easing: SPR,
      fill: 'backwards'
    });
    function syncTrans(hEl, cEl, early = false) {
      if (live.dead) return;
      const v = activeView(hEl, cEl, early),
        ht = doc?.documentElement;
      if (ht) {
        const nx = v.h ? 'home' : v.k ? 'workspace' : '';
        if (nx) {
          if (ga(ht, 'data-ag-br-view') !== nx) sa1(ht, 'data-ag-br-view', nx);
        } else if (ht.hasAttribute?.('data-ag-br-view')) ra(ht, 'data-ag-br-view');
      }
      if (!v.k || !v.el) {
        if (live.transitionFrame) cancelTrRaf();
        return;
      }
      if (v.h) root.__agPrismBorealisLastHomeActiveAt = Date.now();
      if (!live.route) {
        const recentH = !v.h && (Date.now() - (Number(root.__agPrismBorealisLastHomeActiveAt) || 0) < 2200 || Date.now() - (Number(root.__agPrismBorealisLastHomeSendAt) || 0) < 2200);
        if (!recentH) {
          live.route = v.k;
          live.wasHome = v.h;
          return v;
        }
        live.wasHome = true;
      }
      if (v.k === live.route || early && !v.h && !v.cid && !live.wasHome && live.route.startsWith('conv:')) return;
      const fromH = live.wasHome,
        prevKey = live.route;
      const lastSend = Math.max(live.lSend, Number(root.__agPrismBorealisLastHomeSendAt) || 0);
      const surge = fromH && !v.h ? mods.homeSurge?.getDebugState?.() : null;
      const surgeLive = surge?.active && surge.mode === 'send';
      const sent = fromH && !v.h && (surgeLive || Date.now() - lastSend < 2200);
      if (early && sent) return v;
      if (fromH && surge?.mode === 'return') mods.homeSurge.clear?.();
      if (early && !v.h && !v.vp) {
        cancelTrRaf();
        return v;
      }
      live.route = v.k;
      live.wasHome = v.h;
      cancelTrRaf();
      if (isSusp() || ga(ht, 'data-ag-cs-perf-mode') === 'performance') return v;
      const preset = ga(ht, 'data-ag-borealis-preset') || 'terracotta';
      if (v.h) {
        live.lMode = 'return-home';
        dblRaf(() => {
          if (isDead(v.el) || !isHomeVis(v.el) || isSusp()) return;
          fireBloom();
          try {
            onRet?.();
          } catch {}
          anim(v.el, 'translate3d(0, 10px, 0)', spO(220), true, 0.92);
        });
        return v;
      }
      const mRaw = String(ga(ht, 'data-ag-cs-motion') || ga(ht, 'data-ag-borealis-motion') || '').trim().toLowerCase();
      const isStd = mRaw === 'standard' || mRaw === 'subtle';
      if (sent) {
        live.lMode = 'breakthrough';
        if (!surgeLive) {
          try {
            mods.homeSurge?.triggerSendBreakthrough?.(undefined, undefined, preset, {
              durationMs: isStd ? 220 : 340
            });
          } catch {}
        }
        if (isStd) {
          dblRaf(() => anim(v.el, 'translate3d(0, 10px, 0)', spO(220), true, 0.92));
        } else {
          dblRaf(() => {
            anim(v.el, 'translate3d(0, 12px, 0) scale(0.975)', spO(340), true, 0.92);
            anim(qs(v.el, '[data-testid="borealis-session-masthead"]'), 'translate3d(0, 8px, 0)', spO(220, 40), false, 0.92);
          });
        }
        return v;
      }
      if (fromH) {
        live.lMode = 'thread-enter';
        try {
          mods.homeSurge?.playNavSlide?.(preset);
        } catch {}
        dblRaf(() => anim(v.el, 'translate3d(14px, 0, 0)', spO(220), true, 0.92));
        return v;
      }
      const prevCid = prevKey.startsWith('conv:') ? prevKey.slice(5) : '';
      if (prevCid && prevCid !== 'active' && v.cid) {
        live.lMode = 'thread-swap';
        dblRaf(() => anim(v.vp || v.el, 'translate3d(0, 6px, 0)', spO(160), true, 0.94));
      }
      return v;
    }
    return {
      ensureRip,
      showBorealisToast,
      syncTopbarSwarmPill,
      cancelTrRaf,
      syncTrans
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

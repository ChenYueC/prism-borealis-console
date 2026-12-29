(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const SVG_NS = 'http://www.w3.org/2000/svg',
    OW = 'data-ag-prism-theme-pack-owned';
  const SPR = 'cubic-bezier(0.16, 1, 0.3, 1)',
    FST = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const FB_SPIN = '[data-testid="status-loading-spinner"],.animate-spin';
  const BG_EXCL = '[data-testid="background-task-row"],[data-testid="running-items-tasks"]';
  const SH_SEL = '[data-ag-br-status-replaced="1"],[data-ag-br-swarm-hidden-native="1"],[data-ag-br-orig-icon-hidden="1"]';
  const CV_SEL = '[data-testid="conversation-view"]',
    BOX_SEL = '[data-testid="agent-input-box"],[data-testid="subagent-tab-composer"],#antigravity\\.agentSidePanelInputBox';
  const OVERLAY_IGN_SEL = '#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],#ag-prism-pe-root,.ag-br-mp-pop,.ag-br-mp-portal,.ag-br-qs-popover,[data-ag-prism-owned="1"],[data-ag-prism-theme-pack-owned="1"],[data-testid="model-selector-trigger"],[role="menu"],[role="listbox"]';
  const EXIT_SEL = '[data-testid="queued-messages-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[data-testid="ask-question-card"],[data-testid="side-question-panel"],[data-testid="inline-permission-card"],[data-testid="computer-confirmation-card"],[data-testid="computer-permissions-card"]';
  const POP_SEL = '[data-base-ui-portal],[data-radix-portal],[data-radix-popper-content-wrapper]';
  const GHOST_SEL = `${EXIT_SEL},[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-ag-attachment-chip="1"]`;
  const FLEX_GRP = '.v4-masthead-beans,.v4-starter-list';
  const UPD_SEL = '[data-testid="app-update-button"],[data-testid="manual-update-button"],[data-testid*="update" i],[aria-label*="update" i],[aria-label*="restart" i],[aria-label*="\u66f4\u65b0"],[aria-label*="\u91cd\u542f"]';
  const ED_FOCUS_SEL = 'textarea,[contenteditable="true"],input[type="text"],[role="textbox"]';
  const qs = (r, s) => r?.querySelector?.(s) || null,
    qa = (r, s) => r?.querySelectorAll?.(s) || [];
  const ga = (e, k) => e?.getAttribute?.(k),
    sa1 = (e, k, v) => e?.setAttribute?.(k, String(v)),
    ra = (e, k) => e?.removeAttribute?.(k);
  const clOf = (e, s) => e?.closest?.(s),
    isDead = e => !e || e.isConnected === false,
    rnd = v => Math.round(v * 10) / 10;
  const ap = (p, ...cs) => {
    for (const c of cs) if (c) p.appendChild(c);
    return p;
  };
  const rm = e => {
      try {
        e?.remove?.();
      } catch {}
    },
    sa = (e, a) => {
      for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
  const sn = (d, t, a) => sa(d.createElementNS(SVG_NS, t), a);
  const mk = (d, t, c, a, x) => {
    const e = d.createElement(t);
    if (c) e.className = c;
    if (a) sa(e, a);
    if (x != null) e.textContent = x;
    return e;
  };
  const waveSvg = d => ap(sn(d, 'svg', {
    class: 'ag-br-swarm-wave-svg',
    viewBox: '0 0 44 9',
    fill: 'none',
    'aria-hidden': 'true'
  }), sn(d, 'path', {
    d: 'M0 4.5 Q2.75 1.1 5.5 4.5 T11 4.5 T16.5 4.5 T22 4.5 T27.5 4.5 T33 4.5 T38.5 4.5 T44 4.5',
    stroke: 'currentColor',
    'stroke-width': '1.6',
    'stroke-linecap': 'round'
  }));
  function createWorkspaceFxController(hooks = {}) {
    const doc = root.document;
    const isSusp = typeof hooks.isSuspended === 'function' ? hooks.isSuspended : () => false;
    const onRet = typeof hooks.onHomeReturn === 'function' ? hooks.onHomeReturn : null;
    function isHomeVis(h) {
      return mods.homeTheater?.isHomeVis?.(h) ?? Boolean(h && !h.hidden && ga(h, 'aria-hidden') !== 'true' && h.style?.display !== 'none');
    }
    const tms = new Set(),
      ripSc = new WeakSet(),
      routeAnimations = [];
    let dead = false,
      lKey = isHomeVis(qs(doc, '.agy-home')) ? 'home' : '',
      lHome = lKey === 'home',
      lSend = 0,
      lBloom = 0;
    if (lHome) root.__agPrismBorealisLastHomeActiveAt = Date.now();
    let tCnt = 0,
      lMode = 'none',
      sPill = null,
      sLbl = null,
      exitCnt = 0,
      trRaf = 0,
      trGen = 0;
    let dDep = 0,
      aVeil = null,
      toast = null,
      tHide = 0,
      tMorph = 0,
      bodyObs = null,
      portalObs = null;
    let aiBeat = 'idle',
      beatTimer = 0,
      typeTimer = 0,
      magEl = null,
      magRect = null,
      magRaf = 0,
      magX = 0,
      magY = 0;
    let swarmCache = null,
      swarmCacheAt = 0;
    const nowMs = () => typeof root.performance?.now === 'function' ? root.performance.now() : Date.now();
    const isStreamBurst = () => {
      const h = doc?.documentElement;
      if (h?.getAttribute?.('data-ag-cs-stream-active') === '1') return true;
      const b = root.__agPrismDomBus || root.__agDomBus;
      if (b?.isStreaming?.()) return true;
      return Boolean(qs(doc, '[data-testid="input-cancel-button"],[data-testid="stop-button"]'));
    };
    const rcMap = new WeakMap(),
      trackedCards = new Set(),
      activeGhosts = new Set(),
      obsPortals = new WeakSet(),
      tkHosts = new Set(),
      tkFooters = new Set();
    let obsCards = new WeakSet(),
      cardGeoDirty = false,
      cardGeoScOn = false;
    const onCardScroll = () => {
      if (trackedCards.size) cardGeoDirty = true;
    };
    const syncCardScroll = () => {
      const need = !dead && trackedCards.size > 0;
      if (need === cardGeoScOn) return;
      cardGeoScOn = need;
      doc?.[need ? 'addEventListener' : 'removeEventListener']?.('scroll', onCardScroll, need ? {
        passive: true,
        capture: true
      } : true);
    };
    const refreshTrackedGeo = () => {
      if (dead || !trackedCards.size) return;
      cardGeoDirty = true;
      for (const el of trackedCards) {
        const rec = rcMap.get(el);
        if (rec) rec.at = 0;
        if (obsCards.has(el)) {
          cardObserver?.unobserve(el);
          obsCards.delete(el);
          if (cardObserver && !isDead(el) && !inClosedPane(el)) {
            obsCards.add(el);
            cardObserver.observe(el);
          }
        }
      }
    };
    const TK_CARD_SEL = '[data-testid="interaction-takeover-card"],.agy-takeover-frame';
    const TK_BTN_SEL = 'button[data-diff-action="accept"],button[data-diff-action="reject"],button[aria-label*="Accept" i],button[aria-label*="Allow" i],button[aria-label*="Reject" i],button[aria-label*="Deny" i]';
    const hasLiveApprovalBtn = (card, skipBtn) => {
      for (const b of qa(card, TK_BTN_SEL)) {
        if (b === skipBtn || b.disabled || ga(b, 'aria-disabled') === 'true') continue;
        return true;
      }
      return false;
    };
    const markTkFooter = (card, nextF) => {
      if (!card?.children?.length) return;
      const f0 = qs(card, 'footer,[data-testid$="-actions"]');
      if (f0) return;
      const chs = Array.from(card.children).filter(c => c && c.nodeType === 1);
      if (chs.length < 2) return;
      const last = chs[chs.length - 1];
      if (last && !last.matches?.('header') && qs(last, TK_BTN_SEL) && qa(last, '*').length <= 16) {
        sa1(last, 'data-ag-br-takeover-footer', '1');
        nextF.add(last);
      }
    };
    const syncTakeoverHosts = () => {
      if (dead || !doc?.querySelectorAll) return;
      const nextH = new Set(),
        nextF = new Set();
      for (const card of qa(doc, TK_CARD_SEL)) {
        if (inClosedPane(card)) continue;
        if (card.classList?.contains?.('ag-br-approval-collapsed') && hasLiveApprovalBtn(card, null)) {
          card.classList.remove('ag-br-approval-collapsed');
        }
        let cur = card;
        while (cur && cur.nodeType === 1) {
          if (cur.matches?.('[data-ag-cs-comp-overflow="1"]')) {
            if (ga(cur, 'data-ag-br-takeover-host') !== '1') sa1(cur, 'data-ag-br-takeover-host', '1');
            nextH.add(cur);
          }
          cur = cur.parentElement || cur.parentNode;
        }
        markTkFooter(card, nextF);
        const inner = qs(card, '.agy-takeover-card,[data-testid="ask-question-card"]');
        if (inner) markTkFooter(inner, nextF);
      }
      for (const h of tkHosts) if (!nextH.has(h)) ra(h, 'data-ag-br-takeover-host');
      for (const f of tkFooters) if (!nextF.has(f)) ra(f, 'data-ag-br-takeover-footer');
      tkHosts.clear();
      for (const h of nextH) tkHosts.add(h);
      tkFooters.clear();
      for (const f of nextF) tkFooters.add(f);
    };
    const clrT = t => {
      if (t) {
        clearTimeout(t);
        tms.delete(t);
      }
      return 0;
    };
    const ghostKindOf = el => {
      if (!el?.matches) return 'popover';
      if (el.matches('[role="menu"],[data-radix-menu-content],[data-testid*="menu"],[data-testid="fastpick"],.agy-fastpick')) return 'menu';
      if (el.matches('[role="dialog"],[role="alertdialog"],.agy-dialog,[data-testid="interaction-takeover-card"],.agy-takeover-frame')) return 'dialog';
      if (el.matches('[role="tooltip"],.compact-tooltip,.reactTooltipComponenttooltip')) return 'tooltip';
      if (el.matches('[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-ag-attachment-chip="1"]')) return 'chip';
      return 'popover';
    };
    const hasNativeExit = el => Boolean(el && (el.hasAttribute?.('data-ending-style') || ga(el, 'data-state') === 'closed' || qs(el, '[data-ending-style],[data-state="closed"]')));
    const snapCard = (el, kindOverride, bounds) => {
      if (isDead(el) || typeof el.getBoundingClientRect !== 'function' || ga(el, OW) === '1') return;
      const now = nowMs();
      const prev = rcMap.get(el);
      if (!bounds && !cardGeoDirty && prev && prev.at && now - prev.at < 1200) {
        if (kindOverride && prev.kind !== kindOverride) prev.kind = kindOverride;
        trackedCards.add(el);
        syncCardScroll();
        return;
      }
      const r = bounds || el.getBoundingClientRect();
      if (!r || r.width <= 12 || r.height <= 12) return;
      if (bounds && prev && prev.at && now - prev.at < 1200 && prev.l === r.left && prev.t === r.top && prev.w === r.width && prev.h === r.height) {
        if (kindOverride && prev.kind !== kindOverride) prev.kind = kindOverride;
        trackedCards.add(el);
        syncCardScroll();
        return;
      }
      const cs = prev?.style ? null : typeof root.getComputedStyle === 'function' ? root.getComputedStyle(el) : null;
      const st = prev?.style ? {
        ...prev.style,
        left: `${rnd(r.left)}px`,
        top: `${rnd(r.top)}px`,
        width: `${rnd(r.width)}px`,
        height: `${rnd(r.height)}px`
      } : {
        left: `${rnd(r.left)}px`,
        top: `${rnd(r.top)}px`,
        width: `${rnd(r.width)}px`,
        height: `${rnd(r.height)}px`
      };
      if (cs) {
        if (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') st.background = cs.backgroundColor;
        if (cs.color) st.color = cs.color;
        if (cs.borderRadius) st.borderRadius = cs.borderRadius;
        if (cs.boxShadow && cs.boxShadow !== 'none') st.boxShadow = cs.boxShadow;
        if (cs.padding) st.padding = cs.padding;
        if (cs.fontFamily) st.fontFamily = cs.fontFamily;
      }
      rcMap.set(el, {
        style: st,
        l: r.left,
        t: r.top,
        w: r.width,
        h: r.height,
        kind: kindOverride || ghostKindOf(el),
        at: now
      });
      trackedCards.add(el);
      syncCardScroll();
    };
    let cardObserver;
    const inClosedPane = el => clOf(el, '[data-testid="aux-pane-split"] > div:last-child[style*="visibility: hidden"]');
    const forgetCard = el => {
      cardObserver?.unobserve(el);
      obsCards.delete(el);
      rcMap.delete(el);
      trackedCards.delete(el);
      syncCardScroll();
    };
    const scanExitCards = () => {
      if (dead || !doc?.querySelectorAll) return;
      syncTakeoverHosts();
      for (const el of Array.from(trackedCards)) {
        if (isDead(el)) spawnExitGhost(el);
      }
      const dirty = cardGeoDirty;
      if (dirty) cardGeoDirty = false;
      for (const el of qa(doc, EXIT_SEL)) {
        if (inClosedPane(el)) {
          forgetCard(el);
          continue;
        }
        if (!root.IntersectionObserver || el.nodeType !== 1) {
          if (dirty) {
            const rec = rcMap.get(el);
            if (rec) rec.at = 0;
          }
          snapCard(el);
          continue;
        }
        if (!cardObserver) cardObserver = new root.IntersectionObserver(entries => {
          if (dead) return;
          for (const {
            target,
            boundingClientRect
          } of entries) {
            if (isDead(target) || inClosedPane(target)) forgetCard(target);else snapCard(target, undefined, boundingClientRect);
          }
        });
        if (dirty && obsCards.has(el)) {
          const rec = rcMap.get(el);
          if (rec) rec.at = 0;
          cardObserver.unobserve(el);
          obsCards.delete(el);
        }
        if (!obsCards.has(el)) {
          obsCards.add(el);
          cardObserver.observe(el);
        }
      }
    };
    const spawnExitGhost = card => {
      const rec = rcMap.get(card);
      forgetCard(card);
      if (!rec || dead || isSusp() || !doc?.body || typeof card.cloneNode !== 'function' || inClosedPane(card) || hasNativeExit(card)) return;
      if (typeof card.querySelectorAll === 'function' && qa(card, '*').length > 40) return;
      for (const og of Array.from(activeGhosts)) {
        if (og._kind === rec.kind && Math.abs((og._l ?? 0) - rec.l) < 40 && Math.abs((og._t ?? 0) - rec.t) < 40) {
          activeGhosts.delete(og);
          rm(og);
        }
      }
      let g;
      try {
        g = card.cloneNode(true);
      } catch {
        return;
      }
      if (!g) return;
      ra(g, 'id');
      for (const n of qa(g, '[id]')) ra(n, 'id');
      sa(g, {
        [OW]: '1',
        'aria-hidden': 'true',
        'data-ghost-kind': rec.kind
      });
      try {
        g.inert = true;
      } catch {}
      if (g.classList?.add) g.classList.add('ag-br-ghost-exit');else g.className = `${g.className ? g.className + ' ' : ''}ag-br-ghost-exit`;
      if (g.style) Object.assign(g.style, {
        position: 'fixed',
        margin: '0',
        pointerEvents: 'none',
        zIndex: '2147482890'
      }, rec.style);
      g._kind = rec.kind;
      g._l = rec.l;
      g._t = rec.t;
      ap(doc.body, g);
      activeGhosts.add(g);
      exitCnt += 1;
      const tid = setTimeout(() => {
        tms.delete(tid);
        activeGhosts.delete(g);
        rm(g);
      }, 140);
      tms.add(tid);
    };
    const {
      ensureRip,
      showBorealisToast,
      syncTopbarSwarmPill,
      cancelTrRaf,
      syncTrans
    } = root.__agPrismBorealisModules.createWorkspaceTransitionsUnit({
      isHomeVis,
      doc,
      isSusp,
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
    }, {
      get dead() {
        return dead;
      },
      get lKey() {
        return lKey;
      },
      set lKey(nextValue) {
        lKey = nextValue;
      },
      get lHome() {
        return lHome;
      },
      set lHome(nextValue) {
        lHome = nextValue;
      },
      get lSend() {
        return lSend;
      },
      get lBloom() {
        return lBloom;
      },
      set lBloom(nextValue) {
        lBloom = nextValue;
      },
      get tCnt() {
        return tCnt;
      },
      set tCnt(nextValue) {
        tCnt = nextValue;
      },
      get lMode() {
        return lMode;
      },
      set lMode(nextValue) {
        lMode = nextValue;
      },
      get sPill() {
        return sPill;
      },
      set sPill(nextValue) {
        sPill = nextValue;
      },
      get sLbl() {
        return sLbl;
      },
      set sLbl(nextValue) {
        sLbl = nextValue;
      },
      get trRaf() {
        return trRaf;
      },
      set trRaf(nextValue) {
        trRaf = nextValue;
      },
      get trGen() {
        return trGen;
      },
      set trGen(nextValue) {
        trGen = nextValue;
      },
      get aVeil() {
        return aVeil;
      },
      set aVeil(nextValue) {
        aVeil = nextValue;
      },
      get toast() {
        return toast;
      },
      set toast(nextValue) {
        toast = nextValue;
      },
      get tHide() {
        return tHide;
      },
      set tHide(nextValue) {
        tHide = nextValue;
      },
      get tMorph() {
        return tMorph;
      },
      set tMorph(nextValue) {
        tMorph = nextValue;
      },
      get swarmCache() {
        return swarmCache;
      },
      set swarmCache(nextValue) {
        swarmCache = nextValue;
      },
      get swarmCacheAt() {
        return swarmCacheAt;
      },
      set swarmCacheAt(nextValue) {
        swarmCacheAt = nextValue;
      }
    });
    function triggerSendRipple(box) {
      if (dead || !box) return;
      if (clOf(box, '.agy-home')) lSend = Date.now();
      const sc = qs(box, '.surface-composer');
      if (!sc) return;
      ensureRip();
      const had = sc.classList?.contains?.('is-br-send-ripple');
      sc.classList.remove('is-br-send-ripple');
      const addRip = () => {
        if (!dead && sc.isConnected !== false) sc.classList.add('is-br-send-ripple');
      };
      if (had && typeof root.requestAnimationFrame === 'function') root.requestAnimationFrame(addRip);else addRip();
      const tid = setTimeout(() => {
        tms.delete(tid);
        sc.classList.remove('is-br-send-ripple');
      }, 460);
      tms.add(tid);
    }
    const boxOf = ev => clOf(ev?.target, BOX_SEL) || null;
    const isComposerTextTarget = (t, b) => {
      if (!t || !b || clOf(t, OVERLAY_IGN_SEL)) return false;
      const ed = t.matches?.(ED_FOCUS_SEL) ? t : clOf(t, ED_FOCUS_SEL);
      return Boolean(ed && b.contains?.(ed) && !clOf(ed, OVERLAY_IGN_SEL));
    };
    const setBoxFocus = (b, on) => {
      if (!b) return;
      const sc = qs(b, '.surface-composer');
      for (const el of [b, sc]) {
        if (!el) continue;
        if (on) {
          sa1(el, 'data-ag-borealis-focused', '1');
          sa1(el, 'data-ag-br-focused', '1');
        } else {
          ra(el, 'data-ag-borealis-focused');
          ra(el, 'data-ag-br-focused');
        }
      }
    };
    const applyBeat = next => {
      if (dead || !doc?.querySelectorAll) return;
      aiBeat = next;
      for (const bx of qa(doc, BOX_SEL)) {
        const sc = qs(bx, '.surface-composer');
        for (const el of [bx, sc]) if (el && ga(el, 'data-ag-br-ai-beat') !== next) sa1(el, 'data-ag-br-ai-beat', next);
      }
    };
    const syncAiBeat = cEl => {
      if (dead || !doc?.querySelector) return;
      const sc = cEl || qs(doc, CV_SEL);
      const orb = qs(doc, '.ag-br-orb-slot');
      const orbSt = ga(orb, 'data-orb-state');
      const streaming = Boolean(qs(doc, '[data-testid="input-cancel-button"]') || sc && qs(sc, '[data-ag-br-thinking-live="1"],[data-streaming="true"]') || orbSt === 'running' || orbSt === 'settling');
      if (streaming) {
        beatTimer = clrT(beatTimer);
        applyBeat('thinking');
        return;
      }
      if (aiBeat === 'thinking') {
        beatTimer = clrT(beatTimer);
        applyBeat('receding');
        beatTimer = setTimeout(() => {
          tms.delete(beatTimer);
          beatTimer = 0;
          if (!dead && aiBeat === 'receding') applyBeat('idle');
        }, 280);
        tms.add(beatTimer);
        return;
      }
      if (aiBeat !== 'receding' && aiBeat !== 'typing') applyBeat('idle');
    };
    const isMagNode = el => {
      if (!el || el.nodeType !== 1) return false;
      const cl = el.classList;
      if (cl?.contains?.('ag-br-orb-slot') || cl?.contains?.('agy-scroll-bottom')) return true;
      if (ga(el, 'data-testid') === 'home-send-button') return true;
      return el.tagName === 'BUTTON' && ga(el, 'type') === 'submit' && Boolean(clOf(el, '.agy-home'));
    };
    const findMag = t => {
      for (let d = 0, c = t; c && d < 5; d += 1, c = c.parentElement) if (isMagNode(c)) return c;
      return null;
    };
    const clearMag = () => {
      if (magRaf) {
        root.cancelAnimationFrame?.(magRaf);
        magRaf = 0;
      }
      if (magEl?.style) {
        magEl.style.removeProperty('--ag-br-mag-x');
        magEl.style.removeProperty('--ag-br-mag-y');
      }
      magEl = null;
      magRect = null;
    };
    const paintMag = () => {
      magRaf = 0;
      if (dead || !magEl || !magRect || isSusp()) return;
      const dx = Math.max(-1, Math.min(1, (magX - (magRect.left + magRect.width * 0.5)) / (magRect.width * 0.5)));
      const dy = Math.max(-1, Math.min(1, (magY - (magRect.top + magRect.height * 0.5)) / (magRect.height * 0.5)));
      magEl.style?.setProperty?.('--ag-br-mag-x', `${(dx * 3.5).toFixed(2)}px`);
      magEl.style?.setProperty?.('--ag-br-mag-y', `${(dy * 3.5).toFixed(2)}px`);
    };
    const onPe = ev => {
      if (dead || isSusp()) return;
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentNode;
      if (!t || magEl && (t === magEl || magEl.contains?.(t))) return;
      const btn = findMag(t);
      if (!btn || btn === magEl || btn.matches?.(':focus-visible') || typeof btn.getBoundingClientRect !== 'function') return;
      const r = btn.getBoundingClientRect();
      if (!r || r.width < 12 || r.height < 12) return;
      if (magEl && magEl !== btn) clearMag();
      magEl = btn;
      magRect = r;
    };
    const onPm = ev => {
      if (!magEl) return;
      if (dead || isSusp() || isDead(magEl)) {
        clearMag();
        return;
      }
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentNode;
      if (!t || t !== magEl && !magEl.contains?.(t) || magEl.matches?.(':focus-visible')) {
        clearMag();
        return;
      }
      if (!magRect) {
        if (typeof magEl.getBoundingClientRect !== 'function') {
          clearMag();
          return;
        }
        const r = magEl.getBoundingClientRect();
        if (!r || r.width < 12 || r.height < 12) {
          clearMag();
          return;
        }
        magRect = r;
      }
      magX = ev.clientX;
      magY = ev.clientY;
      if (typeof root.requestAnimationFrame === 'function') {
        if (!magRaf) magRaf = root.requestAnimationFrame(paintMag);
      } else paintMag();
    };
    const onPl = ev => {
      if (!magEl) return;
      const t = ev?.target;
      if (!t || t === magEl || t === doc || t === doc?.documentElement || t === doc?.body) clearMag();
    };
    const pulseCls = (el, cls, ms) => {
      if (!el?.classList) return;
      el.classList.remove(cls);
      el.classList.add(cls);
      const tid = setTimeout(() => {
        tms.delete(tid);
        el.classList?.remove?.(cls);
      }, ms);
      tms.add(tid);
    };
    const triggerFlexPush = el => {
      if (!el || isSusp()) return;
      const grp = clOf(el, FLEX_GRP);
      if (!grp) return;
      let item = el;
      while (item && item.parentElement && item.parentElement !== grp) item = item.parentElement;
      if (!item) return;
      const prev = item.previousElementSibling,
        next = item.nextElementSibling;
      sa1(item, 'data-flex', 'wide');
      if (prev) {
        sa1(prev, 'data-push', 'left');
        sa1(prev, 'data-flex', 'narrow');
      }
      if (next) {
        sa1(next, 'data-push', 'right');
        sa1(next, 'data-flex', 'narrow');
      }
      const tid = setTimeout(() => {
        tms.delete(tid);
        ra(item, 'data-flex');
        if (prev) {
          ra(prev, 'data-push');
          ra(prev, 'data-flex');
        }
        if (next) {
          ra(next, 'data-push');
          ra(next, 'data-flex');
        }
      }, 260);
      tms.add(tid);
    };
    const onInp = ev => {
      const b = boxOf(ev);
      if (!b || !isComposerTextTarget(ev.target, b) || aiBeat === 'thinking') return;
      typeTimer = clrT(typeTimer);
      applyBeat('typing');
      typeTimer = setTimeout(() => {
        tms.delete(typeTimer);
        typeTimer = 0;
        if (!dead && aiBeat === 'typing' && !qs(doc, `${BOX_SEL}[data-ag-br-focused="1"],${BOX_SEL}[data-ag-borealis-focused="1"]`)) applyBeat('idle');
      }, 1600);
      tms.add(typeTimer);
    };
    const onFi = ev => {
      const b = boxOf(ev);
      if (!b) return;
      if (isComposerTextTarget(ev.target, b)) {
        clearMag();
        const tgt = ev.target;
        const commit = () => {
          if (dead || isDead(b)) return;
          const ae = doc?.activeElement;
          if (ae && ae !== tgt && !isComposerTextTarget(ae, b)) {
            setBoxFocus(b, false);
            return;
          }
          setBoxFocus(b, true);
        };
        if (typeof root.queueMicrotask === 'function' && doc?.activeElement) root.queueMicrotask(commit);else commit();
      } else if (clOf(ev?.target, OVERLAY_IGN_SEL)) setBoxFocus(b, false);
    };
    const onFo = ev => {
      const b = boxOf(ev);
      if (b && !isComposerTextTarget(ev.relatedTarget, b)) {
        setBoxFocus(b, false);
        if (aiBeat === 'typing') applyBeat('idle');
      }
    };
    const hasFiles = ev => {
      const ts = ev?.dataTransfer?.types;
      if (!ts) return false;
      if (typeof ts.includes === 'function') return ts.includes('Files');
      for (let i = 0; i < ts.length; i += 1) if (ts[i] === 'Files') return true;
      return false;
    };
    const clrDrag = () => {
      dDep = 0;
      for (const n of qa(doc, '[data-ag-br-drag-over]')) ra(n, 'data-ag-br-drag-over');
    };
    const onDe = ev => {
      if (!hasFiles(ev)) return;
      const b = boxOf(ev);
      if (b) {
        ensureRip();
        dDep += 1;
        sa1(b, 'data-ag-br-drag-over', '1');
      }
    };
    const onDo = ev => {
      if (!hasFiles(ev)) return;
      const b = boxOf(ev);
      if (b && ga(b, 'data-ag-br-drag-over') !== '1') {
        ensureRip();
        sa1(b, 'data-ag-br-drag-over', '1');
      }
    };
    const onDl = ev => {
      if (!dDep) return;
      const b = boxOf(ev);
      if (!b) return;
      dDep = Math.max(0, dDep - 1);
      if (!dDep) ra(b, 'data-ag-br-drag-over');
    };
    const onHs = ev => {
      if (dead) return;
      lSend = Math.max(lSend, Number(ev?.detail?.at) || Date.now());
      if (ev?.detail?.box) triggerSendRipple(ev.detail.box);
    };
    const CHIP_BTN_SEL = '[data-testid="attached-context-pill"] button,[data-testid="input-attachment"] button,[data-ag-attachment-chip="1"] button';
    const PREVIEW_BTN_RE = /preview|open|view|expand|zoom|\u9884\u89c8|\u67e5\u770b|\u653e\u5927/i;
    const REMOVE_BTN_RE = /remove|delete|dismiss|clear|close|\u79fb\u9664|\u5220\u9664|\u53d6\u6d88|\u5173\u95ed/i;
    const isAttachRemoveBtn = btn => {
      if (!btn || btn.nodeType !== 1) return false;
      if (qs(btn, 'img,video,canvas')) return false;
      const meta = `${ga(btn, 'aria-label') || ''} ${ga(btn, 'title') || ''} ${ga(btn, 'data-testid') || ''} ${ga(btn, 'data-tooltip-id') || ''}`;
      if (PREVIEW_BTN_RE.test(meta)) return false;
      if (REMOVE_BTN_RE.test(meta)) return true;
      return Boolean(qs(btn, 'svg.lucide-x,svg[data-lucide="x"]'));
    };
    const onNav = ev => {
      if (dead) return;
      const t = typeof ev?.target?.closest === 'function' ? ev.target : ev?.target?.parentNode;
      const ec = clOf(t, GHOST_SEL);
      if (ec) snapCard(ec);
      const apBtn = clOf(t, TK_BTN_SEL);
      if (apBtn) {
        const card = clOf(apBtn, '[data-testid="changed-files-card"],[data-testid="interaction-takeover-card"],[data-testid="inline-permission-card"],[data-testid="computer-permissions-card"]');
        if (card) {
          pulseCls(card, 'ag-br-approval-stamped', 420);
          const isAcc = apBtn.matches?.('[data-diff-action="accept"],[aria-label*="Accept" i],[aria-label*="Allow" i]');
          if (isAcc) {
            root.__agBrAudio?.play?.('complete');
            const isTakeover = Boolean(card.matches?.('[data-testid="interaction-takeover-card"],.agy-takeover-frame') || qs(card, '[data-testid="ask-question-card"],.agy-takeover-frame'));
            if (!isTakeover) {
              const tid = setTimeout(() => {
                tms.delete(tid);
                if (dead || isDead(card) || hasLiveApprovalBtn(card, apBtn)) return;
                card?.classList?.add?.('ag-br-approval-collapsed');
              }, 220);
              tms.add(tid);
            }
          }
        }
      }
      const permBtn = clOf(t, '[data-testid="permissions-selector-trigger"],[data-testid^="permissions-preset-option-"]');
      if (permBtn) pulseCls(permBtn, 'ag-br-perm-pop', 280);
      const regenBtn = clOf(t, '[data-testid*="regenerate" i],[aria-label*="Regenerate" i],[aria-label*="\u91cd\u8bd5"],[aria-label*="\u91cd\u65b0\u751f\u6210"]');
      if (regenBtn) pulseCls(regenBtn, 'ag-br-regen-spin', 420);
      const chipRm = clOf(t, CHIP_BTN_SEL);
      if (chipRm && isAttachRemoveBtn(chipRm)) {
        const ch = clOf(chipRm, '[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-ag-attachment-chip="1"]');
        if (ch) {
          ch.classList?.add?.('ag-br-chip-exiting');
          snapCard(ch, 'chip');
          const tid = setTimeout(() => {
            tms.delete(tid);
            if (!dead && ch.isConnected !== false) ch.classList?.remove?.('ag-br-chip-exiting');
          }, 320);
          tms.add(tid);
        }
      }
      const fxBtn = clOf(t, `${FLEX_GRP} button, ${FLEX_GRP} a`);
      if (fxBtn) triggerFlexPush(fxBtn);
    };
    const onPd = ev => {
      if (dead) return;
      clearMag();
      const t = typeof ev?.target?.closest === 'function' ? ev.target : ev?.target?.parentNode;
      const ec = clOf(t, GHOST_SEL);
      if (ec) snapCard(ec);
    };
    const attachPortal = n => {
      if (!portalObs || !n || n.nodeType !== 1 || ga(n, OW) === '1') return;
      const targets = n.matches?.(POP_SEL) ? [n] : Array.from(qa(n, POP_SEL));
      for (const p of targets) {
        if (obsPortals.has(p)) continue;
        obsPortals.add(p);
        try {
          portalObs.observe(p, {
            childList: true,
            subtree: false
          });
        } catch {}
        for (const ch of Array.from(p.children || [])) if (ch.matches?.(GHOST_SEL)) snapCard(ch);
      }
      if (n.matches?.(GHOST_SEL)) snapCard(n);
    };
    const handleGhostRems = ns => {
      if (!trackedCards.size || !ns?.length || isSusp()) return;
      for (const n of ns) {
        if (!n || n.nodeType !== 1 || ga(n, OW) === '1' || n.classList?.contains?.('ag-br-ghost-exit')) continue;
        if (rcMap.has(n)) spawnExitGhost(n);else if (typeof n.querySelectorAll === 'function') for (const x of qa(n, GHOST_SEL)) if (rcMap.has(x)) spawnExitGhost(x);
      }
    };
    const isTkNode = n => Boolean(n && n.nodeType === 1 && ga(n, OW) !== '1' && (n.matches?.(TK_CARD_SEL) || qs(n, TK_CARD_SEL)));
    const hasDeadTk = () => {
      for (const h of tkHosts) if (isDead(h)) return true;
      for (const f of tkFooters) if (isDead(f)) return true;
      return false;
    };
    const evs = [['focusin', onFi], ['focusout', onFo], ['input', onInp], ['pointerenter', onPe], ['pointermove', onPm], ['pointerleave', onPl], ['dragenter', onDe], ['dragover', onDo], ['dragleave', onDl], ['drop', clrDrag], ['dragend', clrDrag], ['pointerdown', onPd], ['click', onNav]];
    const bind = add => {
      const fn = add ? 'addEventListener' : 'removeEventListener';
      for (const [e, h] of evs) doc?.[fn]?.(e, h, e === 'pointermove' || e === 'pointerenter' ? {
        passive: true,
        capture: true
      } : true);
      root[fn]?.('dragend', clrDrag, true);
      root[fn]?.('blur', clrDrag);
      root[fn]?.('blur', clearMag);
      root[fn]?.('resize', refreshTrackedGeo, add ? {
        passive: true
      } : undefined);
      root[fn]?.('ag-borealis-home-send', onHs);
      if (add && !bodyObs && doc?.body && typeof root.MutationObserver === 'function') {
        portalObs = new root.MutationObserver(muts => {
          if (dead) return;
          let needTk = false;
          for (const mt of muts) {
            if (mt.addedNodes?.length) for (const n of mt.addedNodes) if (n?.nodeType === 1) {
              if (n.matches?.(GHOST_SEL)) snapCard(n);
              if (!needTk && isTkNode(n)) needTk = true;
            }
            if (mt.removedNodes?.length) {
              handleGhostRems(mt.removedNodes);
              if (!needTk && (tkHosts.size || tkFooters.size)) {
                for (const n of mt.removedNodes) if (isTkNode(n)) {
                  needTk = true;
                  break;
                }
              }
            }
          }
          if (!needTk && (tkHosts.size || tkFooters.size) && hasDeadTk()) needTk = true;
          if (needTk) syncTakeoverHosts();
        });
        bodyObs = new root.MutationObserver(muts => {
          if (dead) return;
          let needTk = false;
          for (const mt of muts) {
            if (mt.addedNodes?.length) for (const n of mt.addedNodes) {
              attachPortal(n);
              if (!needTk && isTkNode(n)) needTk = true;
            }
            if (mt.removedNodes?.length) {
              handleGhostRems(mt.removedNodes);
              if (!needTk && (tkHosts.size || tkFooters.size)) {
                for (const n of mt.removedNodes) if (isTkNode(n)) {
                  needTk = true;
                  break;
                }
              }
            }
          }
          if (!needTk && (tkHosts.size || tkFooters.size) && hasDeadTk()) needTk = true;
          if (needTk) syncTakeoverHosts();
        });
        try {
          bodyObs.observe(doc.body, {
            childList: true,
            subtree: false
          });
        } catch {}
        for (const p of qa(doc.body, POP_SEL)) attachPortal(p);
      } else if (!add) {
        try {
          bodyObs?.disconnect?.();
        } catch {}
        bodyObs = null;
        try {
          portalObs?.disconnect?.();
        } catch {}
        portalObs = null;
      }
    };
    bind(true);
    return {
      syncRoute() {
        return syncTrans(undefined, undefined, true);
      },
      sync() {
        const raw = qs(doc, '.agy-home'),
          h = isHomeVis(raw) ? raw : null,
          c = h ? null : qs(doc, CV_SEL);
        ensureRip();
        scanExitCards();
        syncTopbarSwarmPill(h, c);
        syncAiBeat(c);
        syncTrans(h, c);
      },
      triggerSendRipple,
      showToast: showBorealisToast,
      getDebugState: () => ({
        lastViewKey: lKey,
        lastTransitionMode: lMode,
        transitionCount: tCnt,
        swarmPillMounted: Boolean(sPill && sPill.isConnected),
        exitGhostCount: exitCnt,
        aiBeat
      }),
      destroy() {
        dead = true;
        cancelTrRaf();
        bind(false);
        clearMag();
        cardObserver?.disconnect();
        cardObserver = null;
        obsCards = new WeakSet();
        cardGeoDirty = false;
        for (const tid of tms) clearTimeout(tid);
        tms.clear();
        for (const g of activeGhosts) rm(g);
        activeGhosts.clear();
        trackedCards.clear();
        syncCardScroll();
        rm(aVeil);
        rm(toast);
        rm(sPill);
        aVeil = toast = sPill = sLbl = null;
        if (mods.showBorealisToast === showBorealisToast) delete mods.showBorealisToast;
        if (mods.syncTopbarSwarmPill === syncTopbarSwarmPill) delete mods.syncTopbarSwarmPill;
        for (const h of tkHosts) ra(h, 'data-ag-br-takeover-host');
        tkHosts.clear();
        for (const f of tkFooters) ra(f, 'data-ag-br-takeover-footer');
        tkFooters.clear();
        for (const n of qa(doc, '[data-ag-br-takeover-host],[data-ag-br-takeover-footer]')) {
          ra(n, 'data-ag-br-takeover-host');
          ra(n, 'data-ag-br-takeover-footer');
        }
        for (const n of qa(doc, '.ag-br-drop-overlay')) rm(n);
        ra(doc?.documentElement, 'data-ag-br-view');
        for (const n of qa(doc, '[data-ag-borealis-focused],[data-ag-br-focused]')) {
          ra(n, 'data-ag-borealis-focused');
          ra(n, 'data-ag-br-focused');
        }
        for (const n of qa(doc, '[data-ag-br-drag-over]')) ra(n, 'data-ag-br-drag-over');
        for (const n of qa(doc, '[data-ag-br-ai-beat]')) ra(n, 'data-ag-br-ai-beat');
        ra(doc?.documentElement, 'data-ag-br-ai-beat');
        ra(doc?.documentElement, 'data-ag-br-focused');
        for (const n of qa(doc, '[data-flex],[data-push]')) {
          ra(n, 'data-flex');
          ra(n, 'data-push');
        }
        for (const n of qa(doc, '.ag-br-chip-exiting')) n.classList?.remove?.('ag-br-chip-exiting');
        for (const n of qa(doc, '.surface-composer')) n.classList?.remove?.('is-br-send-ripple', 'is-fluid-send');
      }
    };
  }
  mods.createWorkspaceFxController = createWorkspaceFxController;
})(typeof window !== 'undefined' ? window : globalThis);

(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createOrbGesturesUnit = function ({
    root,
    mods,
    HIDE_ATTR,
    qs,
    qa,
    ga,
    sa1,
    ra,
    ha,
    ap,
    ce,
    sv
  }) {
    const GLYPH_SPECS = JSON.parse('[["arrow",16,0,[["path",{"d":"M9 13.75V4.45","stroke":"#fff","stroke-width":2.15,"stroke-linecap":"round"}],["path",{"d":"M5.15 8.15L9 4.2L12.85 8.15","stroke":"#fff","stroke-width":2.15,"stroke-linecap":"round","stroke-linejoin":"round"}]]],["voice",16,0,[["rect",{"class":"ag-br-voice-bar ag-br-vb1","x":3.35,"y":6.1,"width":2.35,"height":5.8,"rx":1.18,"fill":"#fff"}],["rect",{"class":"ag-br-voice-bar ag-br-vb2","x":7.82,"y":3.6,"width":2.35,"height":10.8,"rx":1.18,"fill":"#fff"}],["rect",{"class":"ag-br-voice-bar ag-br-vb3","x":12.3,"y":6.1,"width":2.35,"height":5.8,"rx":1.18,"fill":"#fff"}]]],["stop",16,0,[["rect",{"x":5,"y":5,"width":8,"height":8,"rx":2.15,"fill":"#fff"}]]],["steer",21,"0 0 22 18",[["path",{"d":"M3.2 6.8H8.4","stroke":"#fff","stroke-width":2.05,"stroke-linecap":"round"}],["path",{"d":"M3.2 11.2H6.9","stroke":"#fff","stroke-width":2.05,"stroke-linecap":"round"}],["path",{"d":"M14.7 13.4V4.75","stroke":"#fff","stroke-width":2.05,"stroke-linecap":"round"}],["path",{"d":"M11.6 7.85L14.7 4.55L17.8 7.85","stroke":"#fff","stroke-width":2.05,"stroke-linecap":"round","stroke-linejoin":"round"}]]],["waiting",16,0,[["circle",{"class":"ag-br-wait-dot ag-br-wait-d1","cx":4.5,"cy":9,"r":1.5,"fill":"#fff"}],["circle",{"class":"ag-br-wait-dot ag-br-wait-d2","cx":9,"cy":9,"r":1.5,"fill":"#fff"}],["circle",{"class":"ag-br-wait-dot ag-br-wait-d3","cx":13.5,"cy":9,"r":1.5,"fill":"#fff"}]]],["check",16,0,[["path",{"d":"M4.5 9.35L7.6 12.4L13.65 6.05","stroke":"#fff","stroke-width":2.2,"stroke-linecap":"round","stroke-linejoin":"round"}]]]]');
    function buildGlyphLayer(doc) {
      const layer = ap(ce(doc, 'span', {
        class: 'ag-br-orb-glyph-layer',
        'aria-hidden': 'true'
      }), ce(doc, 'span', {
        class: 'ag-br-orb-scrim'
      }));
      for (const [cls, w, vb, nodes] of GLYPH_SPECS) {
        const g = sv(doc, 'svg', {
          class: `ag-br-orb-glyph ag-br-orb-g-${cls}`,
          width: w,
          height: 16,
          viewBox: vb || '0 0 18 18',
          fill: 'none'
        });
        for (let i = 0; i < nodes.length; i += 1) ap(g, sv(doc, nodes[i][0], nodes[i][1]));
        ap(layer, g);
      }
      return layer;
    }
    const ORB_TRANSIENT_MS = {
      wake: 360,
      press: 400,
      steer: 380,
      unsteer: 340,
      settle: 380
    };
    const easeOutCubic = u => 1 - (1 - u) ** 3;
    const smoothTail = u => {
      const t = Math.min(1, Math.max(0, (u - 0.84) / 0.16));
      return 1 - t * t * (3 - 2 * t);
    };
    function transKindFor(p, n) {
      if ((p === 'idle' || p === 'waiting') && (n === 'ready' || n === 'voice')) return 'wake';
      if ((p === 'ready' || p === 'voice') && n === 'running') return 'press';
      if (p === 'running' && n === 'steer') return 'steer';
      if (p === 'steer' && n !== 'steer' && n !== 'settling') return 'unsteer';
      if ((p === 'running' || p === 'steer' || p === 'voice') && n === 'settling') return 'settle';
      return null;
    }
    const mkTr = (so = 0, ao = 0, sq = 1, rx = 0, ry = 0, rr = 0, ra0 = 0, on = true, fl = 0) => ({
      so,
      ao,
      sq,
      rx,
      ry,
      rr,
      ra: ra0,
      on,
      fl
    });
    function sampleTransient(kind, tMs, clickRipple, isDone) {
      const dur = kind ? ORB_TRANSIENT_MS[kind] : 0;
      if (!dur || !(tMs >= 0) || tMs >= dur) return mkTr(0, 0, 1, 0, 0, 0, 0, false, 0);
      const u = tMs / dur;
      if (kind === 'wake') {
        if (tMs < 90) {
          const s = Math.sin(tMs / 90 * Math.PI);
          return mkTr(-0.09 * s, 0, 1 - 0.08 * s);
        }
        const u2 = (tMs - 90) / (dur - 90),
          rM = 0.19 * Math.sin(u2 * Math.PI) * (1 - u2 * 0.25);
        return mkTr(0.1 * Math.sin(u2 * Math.PI) * Math.exp(-2.2 * u2), 0, 1, 0.7071 * rM, -0.7071 * rM);
      }
      if (kind === 'press') {
        if (tMs < 110) {
          const s = Math.sin(tMs / 110 * Math.PI);
          return mkTr(-0.18 * s, 0, 1 - 0.12 * s);
        }
        const u2 = (tMs - 110) / (dur - 110),
          tl = smoothTail(u);
        return mkTr(0.13 * Math.sin(u2 * Math.PI * 1.4) * Math.exp(-2.5 * u2) * tl, 0, 1 + 0.1 * Math.sin(u2 * Math.PI * 1.5) * Math.exp(-2.8 * u2) * tl, 0, 0, 1.02 + 0.44 * easeOutCubic(u2), 0.38 * Math.sin(u2 * Math.PI) * (1 - u2 * 0.3));
      }
      if (kind === 'steer') {
        const s = Math.sin(u * Math.PI),
          tl = smoothTail(u),
          rM = 0.14 * s * Math.exp(-1.5 * u);
        return mkTr(0, 0.2 * Math.sin(u * Math.PI * 1.25) * Math.exp(-2.2 * u) * tl, 1 - 0.14 * s * Math.exp(-1.8 * u), -rM, 0);
      }
      if (kind === 'unsteer') {
        const s = Math.sin(u * Math.PI),
          tl = smoothTail(u),
          rM = 0.1 * s * Math.exp(-1.9 * u);
        return mkTr(0, -0.065 * Math.sin(u * Math.PI * 1.25) * Math.exp(-2.4 * u) * tl, 1 + 0.06 * s * Math.exp(-2.0 * u), rM, 0);
      }
      const s = Math.sin(u * Math.PI),
        k = 1 - u * 0.3,
        showRing = Boolean(clickRipple || isDone);
      const fl = isDone && tMs < 150 ? Math.sin(tMs / 150 * Math.PI) * 0.92 : isDone ? Math.max(0, 1 - (tMs - 150) / 140) * 0.24 : 0;
      const so = isDone && tMs < 110 ? 0.085 * Math.sin(tMs / 110 * Math.PI) : -0.095 * s * k;
      return mkTr(so, 0, 1, 0, 0, showRing ? 0.92 + 0.48 * easeOutCubic(u) : 0, showRing ? (isDone ? 0.3 : 0.24) * s * k : 0, true, fl);
    }
    const BA_SEL = '[data-testid="interaction-takeover-card"],[data-testid="side-question-panel"],[data-testid="ask-question-option"]';
    const APPROVAL_SEL = `${BA_SEL},[data-testid="changed-files-card"] button[data-diff-action="accept"]`;
    const ATTACHMENT_SEL = '[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-testid="user-message-document-chip"],[data-testid="quote-scope-pill"],[data-ag-attachment-chip="1"]';
    const CANCEL_BTN_SEL = '[data-testid="input-cancel-button"],[data-testid="stop-button"],button[aria-label*="Stop generating" i]:not([data-testid="borealis-action-orb"]),button[aria-label*="Stop generation" i]:not([data-testid="borealis-action-orb"])';
    const LIVE_STREAM_SEL = '[data-ag-br-thinking-live="1"],[data-ag-cs-thought-streaming="1"],[data-op-thought-state="streaming"],[data-ag-cs-spark-streaming="1"],[data-testid="running-row"],[data-testid="step-plan"][data-ag-sp-running="1"],[data-testid="step-plan-card"][data-ag-sp-running="1"],[data-testid="tool-call-row"][aria-busy="true"]';
    const NATIVE_SPIN_SEL = '[data-testid="status-loading-spinner"],[data-testid="status-task-running"],[data-testid="task-running-spinner"],.animate-spin';
    const SELF_HIDE_SEL = '[data-ag-br-status-replaced="1"],[data-ag-br-swarm-hidden-native="1"],[data-ag-br-orig-icon-hidden="1"]';
    const SCOPE_SEL = '[data-tiling-pane],[data-pane-id],[data-testid="conversation-view"],[data-testid="subagent-tab-conversation"]';
    const COMP_SEL = '[data-testid="agent-input-box"],[data-testid="subagent-tab-composer"],#antigravity\\.agentSidePanelInputBox';
    const SEND_SEL = '[data-testid="send-button"],button[type="submit"]',
      ED_SEL = '[data-lexical-editor="true"],[contenteditable="true"],textarea';
    const VOICE_PILL_SEL = '[data-testid="voice-live-pill"]',
      VOICE_START_SEL = '[data-testid="voice-start-button"]';
    const HID_ANC_TAIL = '[hidden],[aria-expanded="false"],[data-ag-prism-theme-pack-owned="1"],[data-testid="borealis-action-orb"]';
    const HID_ANC_OFF = `[data-ag-offscreen="1"],${HID_ANC_TAIL}`,
      HID_ANC_AR = `[aria-hidden="true"],${HID_ANC_TAIL}`;
    const isDead = e => !e || e.isConnected === false,
      isFn = v => typeof v === 'function',
      clOf = (e, s) => e?.closest?.(s),
      hasRaf = () => isFn(root.requestAnimationFrame),
      raf = fn => root.requestAnimationFrame?.(fn) || 0,
      caf = id => id && root.cancelAnimationFrame?.(id),
      ct = t => t && root.clearTimeout?.(t);
    const chkVis = el => typeof el.checkVisibility !== 'function' || el.checkVisibility({
      checkOpacity: false,
      checkVisibilityCSS: true
    });
    const isVisBase = el => Boolean(!isDead(el) && !el.hidden && !ha(el, 'hidden') && el.style?.display !== 'none');
    const isNodeVis = el => Boolean(isVisBase(el) && ga(el, 'aria-hidden') !== 'true' && !clOf(el, HID_ANC_OFF) && chkVis(el));
    const isCancelLive = el => Boolean(isVisBase(el) && !clOf(el, HID_ANC_AR) && (ga(el, HIDE_ATTR) === '1' || chkVis(el)));
    const isRunSt = s => s.st === 'running' || s.st === 'steer';
    const HTML_ATTRS = 'borealis-motion,cs-motion,cs-perf-mode,br-fps,cs-target-fps,cs-fps,cs-fps-cap,br-battery,cs-battery,cs-stream-active,cs-ignore-rm'.split(',').map(k => `data-ag-${k}`);
    const ORB_TITLES = {
      idle: 'Type a message to send',
      ready: 'Send message (Enter)',
      running: 'Stop generation',
      steer: 'Steer / queue follow-up (Enter)',
      waiting: 'Pending approval card'
    };
    const isSpin = sp => Boolean(isNodeVis(sp) && !sp.matches?.('[data-ag-offscreen="1"]') && !sp.matches?.(SELF_HIDE_SEL) && !sp.closest?.(SELF_HIDE_SEL) && (!mods.swarmGlyphs?.isNativeSpinnerAlive || mods.swarmGlyphs.isNativeSpinnerAlive(sp)));
    function isStreaming(box, doc) {
      const sc = clOf(box, SCOPE_SEL);
      if (sc) {
        for (const lv of qa(sc, LIVE_STREAM_SEL)) if (!clOf(lv, '[data-testid="overview-panel"]') && isNodeVis(lv)) return true;
        for (const sp of qa(sc, NATIVE_SPIN_SEL)) if (isSpin(sp) && !clOf(sp, '[data-testid="overview-panel"]')) return true;
      }
      return false;
    }
    function findApproval(box, doc) {
      const cd = qs(clOf(box, SCOPE_SEL) || doc, APPROVAL_SEL);
      return cd && !cd.hidden ? cd : null;
    }
    function hasAttach(box) {
      if (!box) return false;
      if (typeof mods.countComposerAttachments === 'function') return mods.countComposerAttachments(box).length > 0;
      const ns = qa(box, ATTACHMENT_SEL);
      for (let i = 0; i < ns.length; i += 1) if (!ns[i].hidden && ga(ns[i], 'aria-hidden') !== 'true') return true;
      return false;
    }
    const canClick = b => Boolean(b && b.disabled !== true && ga(b, 'aria-disabled') !== 'true' && !ha(b, 'disabled'));
    function detectVoice(box) {
      const pl = qs(box, VOICE_PILL_SEL);
      if (!pl) return 'idle';
      const raw = String(ga(pl, 'data-phase') || '').toLowerCase(),
        txt = String(pl.textContent || '').toLowerCase();
      let ph = 'idle';
      if (raw === 'paused' || ga(pl, 'data-paused') === 'true' || /\bpaused\b|\u5df2\u6682\u505c/.test(txt)) ph = 'paused';else if (raw === 'transcribing' || ga(pl, 'data-transcribing') === 'true' || /transcrib|\u8f6c\u5199|\u8bc6\u522b\u4e2d/.test(txt)) ph = 'transcribing';else if (raw === 'recording' || ga(pl, 'data-recording') === 'true' || pl.classList?.contains('bg-red-600')) ph = 'recording';
      if (ph !== 'idle') {
        if (ga(pl, 'data-ag-br-voice-phase') !== ph) sa1(pl, 'data-ag-br-voice-phase', ph);
      } else if (ha(pl, 'data-ag-br-voice-phase')) ra(pl, 'data-ag-br-voice-phase');
      return ph;
    }
    function getDraft(box) {
      const ed = qs(box, ED_SEL);
      return ed ? String(ed.value !== undefined ? ed.value : ed.textContent || '').trim() : '';
    }
    return {
      buildGlyphLayer,
      ORB_TRANSIENT_MS,
      transKindFor,
      sampleTransient,
      BA_SEL,
      CANCEL_BTN_SEL,
      LIVE_STREAM_SEL,
      NATIVE_SPIN_SEL,
      SCOPE_SEL,
      COMP_SEL,
      SEND_SEL,
      ED_SEL,
      VOICE_PILL_SEL,
      VOICE_START_SEL,
      isFn,
      clOf,
      hasRaf,
      raf,
      caf,
      ct,
      isCancelLive,
      isRunSt,
      HTML_ATTRS,
      ORB_TITLES,
      isStreaming,
      findApproval,
      hasAttach,
      canClick,
      detectVoice,
      getDraft
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

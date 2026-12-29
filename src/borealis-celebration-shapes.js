(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createCelebrationShapesUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const SVG_NS = 'http://www.w3.org/2000/svg',
      OW = 'data-ag-prism-theme-pack-owned';
    const CV_SEL = '[data-testid="conversation-view"], [data-testid="subagent-tab-conversation"]';
    const STR_SEL = '[data-testid="input-cancel-button"], [data-testid="stop-button"], [data-ag-cs-thought-streaming="1"], [data-op-thought-state="streaming"]';
    const SPIN_SEL = '[data-testid="status-loading-spinner"], [data-testid="status-task-running"], [data-testid="task-running-spinner"], .animate-spin';
    const BUB_SEL = '[data-testid="user-message-bubble"], .agy-user-bubble';
    const LV0 = 'data-ag-br-tree-lvl',
      LVH = 'data-ag-br-tree-head',
      LVL = 'data-ag-br-tree-live',
      LVB = 'data-ag-br-branch-hot';
    const L2_SEL = ['[data-testid="tool-call-row"]', '[data-testid="running-row"]', '[data-testid="background-task-row"]', '[data-ag-br-tool-capsule="1"]', '[data-testid="tool-group-collapsible"] + div > button:not([data-testid="tool-group-collapsible"],[data-testid="thinking-collapsible-trigger"])', '[data-testid="tool-group-collapsible"] + div > div[aria-expanded]:not([data-testid="tool-group-collapsible"])', '[data-testid="worked-for-collapsible"] + div > button[aria-expanded]:not([data-testid="tool-group-collapsible"],[data-testid="thinking-collapsible-trigger"])'].join(', ');
    const ART_SEL = '[data-testid="artifact-card"], [data-testid="bubble-artifact-card"], .artifact-card, .ag-cf-gallery';
    const APPROVE_SEL = 'button[data-diff-action="accept"], button[aria-label*="Accept" i], button[aria-label*="Allow" i]';
    const SEND_BTN_SEL = '[data-testid="input-send-button"], [data-testid="send-button"], .ag-br-orb-btn[data-mode="ready"], .ag-br-orb-btn[data-mode="steer"]';
    const COMP_SEL = '[data-testid="agent-input-box"], [data-testid="subagent-tab-composer"], #antigravity\\.agentSidePanelInputBox';
    const ED_SEL = '[data-lexical-editor="true"], [contenteditable="true"], textarea';
    const ATT_SEL = '[data-testid="attached-context-pill"], [data-testid="input-attachment"], [data-testid="user-message-document-chip"], [data-testid="quote-scope-pill"], [data-ag-attachment-chip="1"]';
    const POPUP_SEL = '[role="menu"], [data-radix-menu-content], [data-testid="fastpick"], .agy-fastpick, [data-testid="model-selector-panel"], .ag-br-mp-sheet-top';
    const SWARM_LBL_SEL = '[data-testid="borealis-topbar-swarm-pill"] .ag-br-swarm-label';
    const SWARM_TXT_RE = /^(Swarm\s*\u00b7\s*)(\d+)$/;
    const COPY_RE = /\bcopy\b|\u590d\u5236/i;
    const LIKE_RE = /thumb.?up|thumbs.?up|\bgood\b|\blike\b|\bupvote\b|\u70b9\u8d5e|\u597d\u8bc4/i;
    const DISLIKE_RE = /thumb.?down|thumbs.?down|\bbad\b|\bdislike\b|\bdownvote\b|\u70b9\u8e29|\u5dee\u8bc4/i;
    const CLOCK_STARS = [[-24, -22, -95, 'var(--b-ac)', 'star'], [26, -20, 105, 'var(--b-ai,#9ee0f8)', 'star'], [-20, 18, -120, 'var(--lv-part-a,var(--b-ac))', 'star'], [22, 16, 115, 'var(--lv-cobalt,#5b9bff)', 'star']];
    const DEEP_LABEL = '\u6df1\u5ea6\u63a8\u6f14';
    const ga = (e, k) => e?.getAttribute?.(k) ?? null;
    const sa = (e, k, v) => {
      if (!e?.setAttribute) return;
      if (v == null) {
        if (e.hasAttribute?.(k)) e.removeAttribute(k);
      } else if (ga(e, k) !== String(v)) e.setAttribute(k, String(v));
    };
    const ra = (e, k) => {
      try {
        e?.removeAttribute?.(k);
      } catch {}
    };
    const rm = n => {
      try {
        n?.remove?.();
      } catch {}
    };
    const qs = (r, s) => r?.querySelector?.(s) || null;
    const qa = (r, s) => Array.from(r?.querySelectorAll?.(s) || []);
    const cl = (e, s) => e?.closest?.(s) || null;
    const mk = (d, t, c, a) => {
      const e = d.createElement(t);
      if (c) e.className = c;
      if (a) for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
    const sn = (d, t, a) => {
      const e = d.createElementNS(SVG_NS, t);
      if (a) for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
    const visEl = e => Boolean(e && e.isConnected !== false && !e.hidden && e.style?.display !== 'none' && ga(e, 'data-state') !== 'closed' && ga(e, 'aria-hidden') !== 'true');
    function isRowLive(el) {
      if (!el) return false;
      if (ga(el, 'data-ag-br-thinking-live') === '1' || ga(el, 'data-streaming') === 'true') return true;
      if (ga(el, 'aria-busy') === 'true' || ga(el, 'data-running') === 'true' || ga(el, 'data-ag-br-step-state') === 'active') return true;
      return Boolean(qs(el, `${SPIN_SEL}, [data-ag-br-thinking-live="1"], [data-ag-br-step-state="active"]`));
    }
    const CONFETTI_SPECS = [[-26, -22, -110, 'var(--b-ac)', 'star'], [25, -24, 120, 'var(--lv-cobalt,#5b9bff)', 'diamond'], [-16, -32, -75, 'var(--b-sg,#52c48a)', 'pill'], [14, -30, 95, 'var(--b-ai,#9ee0f8)', 'dot'], [-30, -8, -140, 'var(--b-ai,#9ee0f8)', 'square'], [29, -10, 135, 'var(--b-ac)', 'petal']];
    function mkConfettiSvg(doc, sp) {
      const [dx, dy, rot, tone, sh] = sp;
      const s = sn(doc, 'svg', {
        class: 'ag-br-lv-confetti-bit',
        viewBox: '0 0 12 12',
        width: 8,
        height: 8,
        'aria-hidden': 'true'
      });
      try {
        s.style.setProperty('--dx', `${dx}px`);
        s.style.setProperty('--dy', `${dy}px`);
        s.style.setProperty('--rot', `${rot}deg`);
      } catch {}
      let n;
      if (sh === 'star') n = sn(doc, 'path', {
        d: 'M6 .8C6 4.1 7.9 6 11.2 6 7.9 6 6 7.9 6 11.2 6 7.9 4.1 6 .8 6 4.1 6 6 4.1 6 .8Z',
        fill: tone
      });else if (sh === 'diamond') n = sn(doc, 'path', {
        d: 'M6 1L10.6 6L6 11L1.4 6Z',
        fill: tone
      });else if (sh === 'pill') n = sn(doc, 'rect', {
        x: 1.5,
        y: 3.5,
        width: 9,
        height: 5,
        rx: 2.5,
        fill: tone
      });else if (sh === 'square') n = sn(doc, 'rect', {
        x: 2.2,
        y: 2.2,
        width: 7.6,
        height: 7.6,
        rx: 2,
        fill: tone
      });else if (sh === 'petal') n = sn(doc, 'path', {
        d: 'M6 1.2C8.8 1.2 10.6 3.8 10.6 6 10.6 8.6 8.4 10.8 6 10.8 3.6 10.8 1.4 8.6 1.4 6 1.4 3.8 3.2 1.2 6 1.2Z',
        fill: tone
      });else n = sn(doc, 'circle', {
        cx: 6,
        cy: 6,
        r: 3.8,
        fill: tone
      });
      s.appendChild(n);
      return s;
    }
    function parseThinkSec(el, trackedMs) {
      const txt = String(el?.textContent || '').replace(/\s+/g, ' ');
      const hm = txt.match(/(\d+(?:\.\d+)?)\s*(?:min(?:utes?)?|m(?!s|[a-z])|\u5206\u949f?)\s*(?:(\d+(?:\.\d+)?)\s*(?:s(?:ec(?:onds?)?)?|\u79d2))?/i);
      if (hm) return Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0);
      const sm = txt.match(/(?:for|\u4e86|\u601d\u8003|\u5de5\u4f5c)\s*(\d+(?:\.\d+)?)\s*(?:s(?:ec)?|\u79d2)/i) || txt.match(/(\d+(?:\.\d+)?)\s*(?:s(?![a-z])|\u79d2)/i);
      if (sm) return Number(sm[1]);
      return trackedMs > 0 ? trackedMs / 1000 : 0;
    }
    function getDraftText(box) {
      const ed = qs(box, ED_SEL);
      if (!ed) return '';
      const raw = ed.value !== undefined ? ed.value : ed.textContent || '';
      return String(raw).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    }
    function hasAttachments(box) {
      if (!box) return false;
      if (typeof mods.countComposerAttachments === 'function') {
        try {
          if (mods.countComposerAttachments(box).length > 0) return true;
        } catch {}
      }
      const list = qa(box, ATT_SEL);
      for (let i = 0; i < list.length; i += 1) if (visEl(list[i])) return true;
      return false;
    }
    function hasOpenPopup(doc, box) {
      if (box && qs(box, '[aria-expanded="true"][aria-haspopup]')) return true;
      const pops = qa(doc, POPUP_SEL);
      for (let i = 0; i < pops.length; i += 1) {
        const p = pops[i];
        if (!visEl(p)) continue;
        const r = p.getBoundingClientRect?.();
        if (!r || r.width > 4 && r.height > 4) return true;
      }
      const lbs = qa(doc, '[role="listbox"]');
      for (let i = 0; i < lbs.length; i += 1) {
        const lb = lbs[i];
        if (!visEl(lb)) continue;
        const opts = qa(lb, '[role="option"]');
        if (opts.some(o => visEl(o))) return true;
        const txt = String(lb.textContent || '').trim();
        const r = lb.getBoundingClientRect?.();
        if (txt.length > 0 && (!r || r.width > 4 && r.height > 4)) return true;
      }
      return false;
    }
    return {
      mods,
      OW,
      CV_SEL,
      STR_SEL,
      BUB_SEL,
      LV0,
      LVH,
      LVL,
      LVB,
      L2_SEL,
      ART_SEL,
      APPROVE_SEL,
      SEND_BTN_SEL,
      COMP_SEL,
      SWARM_LBL_SEL,
      SWARM_TXT_RE,
      COPY_RE,
      LIKE_RE,
      DISLIKE_RE,
      CLOCK_STARS,
      DEEP_LABEL,
      ga,
      sa,
      ra,
      rm,
      qs,
      qa,
      cl,
      mk,
      sn,
      visEl,
      isRowLive,
      CONFETTI_SPECS,
      mkConfettiSvg,
      parseThinkSec,
      getDraftText,
      hasAttachments,
      hasOpenPopup
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

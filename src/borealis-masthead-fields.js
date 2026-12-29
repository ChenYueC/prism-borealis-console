(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createMastheadFieldsUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const N = null,
      TR = true,
      FL = false,
      AH = 'aria-hidden',
      S = v => String(v || ''),
      lo = v => S(v).toLowerCase(),
      mX = Math.max,
      mN = Math.min,
      mR = Math.round,
      SVG_NS = 'http://www.w3.org/2000/svg',
      OW = 'data-ag-prism-theme-pack-owned',
      OW_S = `[${OW}="1"]`,
      TID = 'data-testid',
      HIA = 'data-ag-br-swarm-hidden-native',
      GCA = 'data-ag-br-swarm-glyph',
      AN_A = 'data-ag-br-anneal',
      MK_A = 'data-ag-br-member-kind',
      SR_A = 'data-ag-br-subagent-role',
      MH = 'v4-masthead-',
      CV_C = 'ag-br-turn-cv',
      BC_S = 'nav[aria-label="Breadcrumb"]';
    const T = s => `[${TID}="${s}"]`,
      isF = v => typeof v === 'function',
      qs = (n, s) => n?.querySelector?.(s),
      qa = (n, s) => n?.querySelectorAll?.(s) || [],
      ap = (p, ...cs) => {
        for (const c of cs) p.appendChild(c);
        return p;
      },
      ct = t => {
        if (t) root.clearTimeout?.(t);
        return 0;
      },
      st = (f, m) => isF(root.setTimeout) ? root.setTimeout(f, m) || 0 : 0,
      raf = f => isF(root.requestAnimationFrame) ? root.requestAnimationFrame(f) : 0,
      stp = e => {
        e.preventDefault();
        e.stopPropagation();
      },
      ev = (o, a, t, h, p) => o?.[(a ? 'add' : 'remove') + 'EventListener']?.(t, h, p),
      sTx = (e, v) => {
        if (e.textContent !== v) e.textContent = v;
      };
    const SKIP_TIDS = new Set(['subagent-stop', 'subagent-group-collapsible', 'worked-for-collapsible', 'thinking-collapsible-trigger', 'step-plan-item', 'background-task-row', 'running-row', 'running-items-tasks', 'conversation-pill-icon-subagent']);
    const SKIP_TXT = `kbd,.agy-row-shortcut-badge,.ag-br-status-slot,${OW_S},[aria-hidden="true"],[class*="shortcut"],[class*="keycap"]`;
    const CKEY = 'ag_br_masthead_clock_mode_v1',
      WKS = ['\u65e5', '\u4e00', '\u4e8c', '\u4e09', '\u56db', '\u4e94', '\u516d'],
      TAU = Math.PI * 2;
    const CHV_RE = /chevron|caret|arrow-down|arrow-right/i;
    const SP_S = T('status-loading-spinner'),
      FB_SPIN = `${SP_S},.animate-spin`,
      BG_EXCL = `${T('background-task-row')},${T('running-items-tasks')}`;
    const SH_SEL = `[data-ag-br-status-replaced="1"],[${HIA}="1"],[data-ag-br-orig-icon-hidden="1"]`;
    const HIDE_NAT = `.ag-br-status-slot,.ag-br-tool-icon,${SP_S},.animate-spin`;
    const SN = T('subagent-node'),
      SR = T('subagent-row'),
      SC = T('subagent-call-row'),
      SPB = '[data-side-panel-body]';
    const PN_SEL = '[data-tiling-pane],[data-pane-id]',
      PILL_SEL = T('borealis-topbar-swarm-pill'),
      CV_SEL = T('conversation-view');
    const TT_SEL = `${BC_S},${T('pane-titlebar')},${T('title-menu-bar')},[data-main-content-header="true"],${T('conversation-row-sidebar')}[data-selected="true"]`;
    const WS_SEL = `${T('breadcrumb-workspace')},${T('workspace-title')}`;
    const DF_SEL = `${T('changed-files-card')} button[data-diff-action="accept"],${T('changed-files-card')} ${T('changed-file-row')}`;
    const FRESH_SUB = [SN, SR, SC, '.group\\/agent-ref', '[data-ag-sub-running="1"]'].map(s => `${s}:not([${GCA}="1"])`).join(',');
    const AUX_RE = /\b(swarm|worker|coordinator|orchestrator|subagent|explore|research|browser|coder|review|agent|eng-|ws-|home-|sidebar-|native-|craft)\b|\u5b50\u4ee3\u7406|\u5b50\u667a\u80fd\u4f53|\u5e2d\u4f4d/i;
    const CONV_IN = [SN, SR, SC, '.group\\/agent-ref', T('tool-call-row'), 'button[aria-expanded]', 'div[aria-expanded]', `${T('tool-group-collapsible')} + div button`, `${T('tool-group-collapsible')} + div div[role="button"]`, `${T('worked-for-collapsible')} + div button`, `${T('worked-for-collapsible')} + div div[role="button"]`].join(',');
    const STARTERS = [{
      id: 'review-diff',
      sh: 'Clover4Leaf',
      lb: '\u5ba1\u67e5\u5f53\u524d\u53d8\u66f4',
      pr: '\u8bf7\u5ba1\u67e5\u5f53\u524d\u5de5\u4f5c\u533a\u5c1a\u672a\u63d0\u4ea4\u7684 Diff \u53d8\u66f4\uff0c\u6309\u98ce\u9669\u7ea7\u522b\u5217\u51fa\u6f5c\u5728\u56de\u5f52\u4e0e\u4f18\u5316\u5efa\u8bae\u3002'
    }, {
      id: 'module-arch',
      sh: 'Cookie7Sided',
      lb: '\u62c6\u89e3\u6a21\u5757\u67b6\u6784',
      pr: '\u8bf7\u68b3\u7406\u5f53\u524d\u4ed3\u5e93\u7684\u6838\u5fc3\u6a21\u5757\u5206\u5c42\u4e0e\u6570\u636e\u6d41\u8c03\u7528\u94fe\uff0c\u6807\u51fa\u9ad8\u8026\u5408\u70b9\u3002'
    }, {
      id: 'launch-swarm',
      sh: 'SoftBurst',
      lb: '\u62c9\u8d77 Swarm \u534f\u540c',
      pr: '\u8bf7\u6309\u53ea\u8bfb\u8c03\u7814 + \u5e76\u884c\u65bd\u5de5 + \u72ec\u7acb\u89c6\u89c9\u590d\u5ba1\u62c6\u89e3\u4efb\u52a1\uff0c\u5e76\u89c4\u5212\u591a\u4ee3\u7406\u5206\u5de5\u8fb9\u754c\u3002'
    }];
    const kl = e => e?.children ? e.children.length : e?.childNodes ? e.childNodes.length : 0;
    const ga = (e, k) => e?.getAttribute?.(k);
    const sa = (e, k, v) => {
      if (v == null) {
        if (e?.hasAttribute?.(k)) e.removeAttribute(k);
      } else if (ga(e, k) !== v) e.setAttribute(k, v);
    };
    const rm = n => {
        try {
          n?.remove?.();
        } catch {}
      },
      ra = (n, k) => {
        try {
          n?.removeAttribute?.(k);
        } catch {}
      };
    const hasC = (e, c) => !!e?.classList?.contains?.(c),
      rmC = (e, c) => e?.classList?.remove?.(c),
      isDead = n => !n || n.isConnected === FL,
      isSvg = n => lo(n?.tagName) === 'svg';
    const setSw = (mh, n) => {
      sa(mh.swB, 'data-active', n > 0 ? 'true' : 'false');
      sTx(mh.swT, n > 0 ? `Swarm \u00b7 ${n} \u6d3b\u8dc3` : 'Swarm \u5f85\u547d');
    };
    const mk = (d, t, c, x, a) => {
      const e = d.createElement(t);
      if (c) e.className = c;
      if (x != null) e.textContent = x;
      if (a) for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
    const sn = (d, t, a) => {
      const e = d.createElementNS(SVG_NS, t);
      if (a) for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
    function cleanLbl(el) {
      if (!el) return '';
      let out = '';
      const w = n => {
        if (!n) return;
        if (n.nodeType === 3) {
          out += String(n.nodeValue || '');
          return;
        }
        if (n !== el && isF(n.matches) && n.matches(SKIP_TXT)) return;
        const ks = n.childNodes?.length ? n.childNodes : n.children;
        if (ks && ks.length) for (let i = 0; i < ks.length; i += 1) w(ks[i]);else if (typeof n._text === 'string' && n._text) out += n._text;else if (n === el && typeof n.textContent === 'string') out += n.textContent;
      };
      w(el);
      return out.replace(/(?:\s*(?:Ctrl|Cmd|Alt|Shift|\u2318|\u2325|\u21e7)\s*\+\s*[A-Z0-9]+)+\s*$/i, '').replace(/\s+/g, ' ').trim();
    }
    function scallopFb(p, ro, ri) {
      const pts = [],
        st = p * 2;
      for (let i = 0; i < st; i += 1) {
        const a = -Math.PI / 2 + i * TAU / st,
          r = i % 2 === 0 ? ro : ri;
        pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
      }
      let d = '';
      for (let i = 0; i < st; i += 1) {
        const p0 = pts[(i - 1 + st) % st],
          p1 = pts[i],
          p2 = pts[(i + 1) % st];
        const m1x = (p0[0] + p1[0]) * 0.5,
          m1y = (p0[1] + p1[1]) * 0.5,
          m2x = (p1[0] + p2[0]) * 0.5,
          m2y = (p1[1] + p2[1]) * 0.5;
        if (i === 0) d += `M${m1x.toFixed(2)},${m1y.toFixed(2)}`;
        d += ` Q${p1[0].toFixed(2)},${p1[1].toFixed(2)} ${m2x.toFixed(2)},${m2y.toFixed(2)}`;
      }
      return `${d} Z`;
    }
    const shCache = new Map();
    function shapeD(name, ins) {
      const k = `${name}:${ins}`;
      if (shCache.has(k)) return shCache.get(k);
      let d = '';
      const ke = root.__agPrismBorealisKitEngine;
      if (ke && isF(ke.getStaticShapePathD)) {
        try {
          const raw = ke.getStaticShapePathD(name, 100 * (1 - 2 * ins));
          if (typeof raw === 'string' && raw.length > 8) {
            const off = 100 * ins;
            d = raw.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_m, x, y) => `${(Number(x) + off).toFixed(2)},${(Number(y) + off).toFixed(2)}`);
          }
        } catch {}
      }
      if (!d) d = name === 'Cookie12Sided' ? scallopFb(12, 47.5, 42.5) : name === 'Clover4Leaf' ? scallopFb(4, 46, 31) : name === 'Cookie7Sided' ? scallopFb(7, 46, 38) : scallopFb(10, 46, 36);
      shCache.set(k, d);
      return d;
    }
    const dotDeg = (h, m) => {
      const a = mN(h, m),
        b = mX(h, m),
        s1 = b - a,
        s2 = 360 - s1;
      return Number((s1 >= s2 ? a + s1 * 0.5 : (b + s2 * 0.5) % 360).toFixed(2));
    };
    const dateZh = d => `${d.getMonth() + 1}\u6708${d.getDate()}\u65e5 \u5468${WKS[d.getDay()]}`;
    const hasSpin = n => {
      if (mods.swarmGlyphs?.hasLiveNativeSpinner) return mods.swarmGlyphs.hasLiveNativeSpinner(n);
      if (isF(n.querySelector) && !qs(n, FB_SPIN)) return FL;
      return [...qa(n, FB_SPIN)].some(sp => !isDead(sp) && !sp.hidden && !sp.closest?.(`${OW_S},${BG_EXCL}`) && (sp.style?.display !== 'none' || sp.matches?.(SH_SEL) || sp.closest?.(SH_SEL)));
    };
    function isSubRun(n) {
      if (isDead(n) || isSvg(n)) return FL;
      if (ga(n, TID) === 'conversation-pill-icon-subagent' || n.matches?.(`${BG_EXCL},${T('running-row')}`) || n.closest?.(BG_EXCL)) return FL;
      if (ga(n, 'data-ag-sub-running') === '1' || ga(n, 'aria-busy') === 'true' || ga(n, 'data-running') === 'true' || ga(n, 'data-state') === 'running') return TR;
      if ([...qa(n, '.ag-br-status-slot[data-state="thinking"],.ag-br-status-slot[data-state="tool"],[data-ag-br-status="thinking"],[data-ag-br-status="tool"]')].some(el => !el.closest?.(BG_EXCL))) return TR;
      return hasSpin(n);
    }
    const isTrail = (s, c) => !!(s && (CHV_RE.test(S(ga(s, 'class'))) || c && S(c.textContent).trim() && s === c.lastElementChild));
    function insPrompt(doc, pr, sc) {
      const b = qs(sc, T('agent-input-box')) || qs(doc, T('agent-input-box'));
      const ed = qs(b, '[contenteditable="true"],textarea');
      if (!ed) return FL;
      try {
        ed.focus?.();
      } catch {}
      if (ed.tagName === 'TEXTAREA') {
        try {
          const ds = Object.getOwnPropertyDescriptor(root.HTMLTextAreaElement?.prototype || {}, 'value');
          if (ds?.set) ds.set.call(ed, pr);else ed.value = pr;
          ed.dispatchEvent?.(new (root.InputEvent || root.Event)('input', {
            bubbles: TR
          }));
          return TR;
        } catch {}
      }
      try {
        if (isF(doc.execCommand) && doc.execCommand('insertText', FL, pr)) return TR;
      } catch {}
      try {
        ed.textContent = pr;
        ed.dispatchEvent?.(new (root.InputEvent || root.Event)('input', {
          bubbles: TR,
          inputType: 'insertText',
          data: pr
        }));
        return TR;
      } catch {}
      return FL;
    }
    return {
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
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

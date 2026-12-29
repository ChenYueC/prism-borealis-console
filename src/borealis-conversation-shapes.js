(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createConversationShapesUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const SVG_NS = 'http://www.w3.org/2000/svg',
      OW = 'data-ag-prism-theme-pack-owned',
      HIA = 'data-ag-br-orig-icon-hidden',
      DT = 'data-testid',
      AH = 'aria-hidden';
    const KSA = 'data-ag-br-kit-svg',
      TCA = 'data-ag-br-tool-capsule',
      MFA = 'data-ag-br-msg-footer',
      TLA = 'data-ag-br-thinking-live',
      AN_A = 'data-ag-br-anneal',
      SRA = 'data-ag-br-same-run',
      SRT = 'data-ag-br-same-run-tight',
      RFA = 'data-ag-br-run-fade',
      SSA = 'data-ag-br-step-state',
      SPA = 'data-ag-br-step-pos',
      SBA = 'data-ag-br-subagent-bar';
    const td = (...a) => a.map(x => `[${DT}="${x}"]`).join(',');
    const WFC = td('worked-for-collapsible'),
      TGC = td('tool-group-collapsible'),
      TCT = td('thinking-collapsible-trigger'),
      SGC = td('subagent-group-collapsible'),
      AVP = td('autoscroll-viewport');
    const SP_S = td('status-loading-spinner', 'status-task-running', 'task-running-spinner');
    const TN_S = td('assistant-message', 'turn-container'),
      DC_S = td('changed-files-card'),
      UIS = td('user-input-step');
    const AP_CARD_S = `${DC_S},${td('interaction-takeover-card', 'inline-permission-card', 'computer-permissions-card')}`;
    const AP_BTN_S = 'button[data-diff-action="accept"],button[data-diff-action="reject"],button[aria-label*="Accept" i],button[aria-label*="Allow" i],button[aria-label*="Reject" i],button[aria-label*="Deny" i]';
    const ga = (e, k) => e?.getAttribute?.(k),
      cl = (e, s) => e?.closest?.(s),
      ow = e => cl(e, `[${OW}="1"]`);
    const sa = (e, k, v) => {
      if (v == null) {
        if (e?.hasAttribute?.(k)) e.removeAttribute(k);
      } else if (ga(e, k) !== v) e.setAttribute(k, v);
    };
    const qs = (r, s) => r?.querySelector?.(s) || null,
      qa = (r, s) => Array.from(r?.querySelectorAll?.(s) || []);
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
    const isBusy = r => ga(r, 'aria-busy') === 'true' || ga(r, 'data-running') === 'true';
    const pre = (p, c) => {
      if (p.firstChild) p.insertBefore(c, p.firstChild);else p.appendChild(c);
    };
    const top1 = (p, c) => {
      if (c && c.parentNode === p && p.firstChild !== c) p.insertBefore(c, p.firstChild);
    };
    const ap = (p, ...cs) => {
      for (const c of cs) if (c) p.appendChild(c);
      return p;
    };
    const clr = p => {
      while (p.firstChild) p.firstChild.remove();
    };
    const kl = e => e?.children ? e.children.length : e?.childNodes ? e.childNodes.length : 0;
    const mk = (d, t, c, a, x) => {
      const e = d.createElement(t);
      if (c) e.className = c;
      if (a) for (const k in a) e.setAttribute(k, String(a[k]));
      if (x != null) e.textContent = x;
      return e;
    };
    const sn = (d, t, a) => {
      const e = d.createElementNS(SVG_NS, t);
      for (const k in a) e.setAttribute(k, String(a[k]));
      return e;
    };
    const CLOVER4_24 = 'M12,4C15,2 19,3 20,7C22,10 21,14 20,17C19,21 15,22 12,20C9,22 5,21 4,17C2,14 3,10 4,7C5,3 9,2 12,4Z';
    function flowerSvg(d) {
      if (typeof mods.stepMorph?.createDonePetalSvg === 'function') return mods.stepMorph.createDonePetalSvg(d,15);
      const ke = root.__agPrismBorealisKitEngine;
      let pd = '';
      if (typeof ke?.getStaticShapePathD === 'function') try {
        pd = ke.getStaticShapePathD('Clover4Leaf', 24);
      } catch {}
      return ap(sn(d, 'svg', {
        class: 'v4-done-flower-svg',
        viewBox: '0 0 24 24',
        width: 15,
        height: 15,
        fill: 'none',
        'data-done-flower': '4',
        [AH]: 'true'
      }), sn(d, 'path', {
        class: 'v4-done-flower-petal',
        d: pd || CLOVER4_24,
        fill: CC,
        stroke: 'none'
      }));
    }
    let scSeq = 1;
    const SC_FB = {
      read: {
        a: 'M18,7H36L52,23V51C52,54 49,57 45,57H18C15,57 12,54 12,51V13C12,10 15,7 18,7Z',
        cut: 'M35,4V24H55M20,35H44M20,46H36',
        cw: 4.8
      },
      'approval-confirmed': {
        a: 'M32,7C42,7 52,12 52,16V31C52,44 42,53 32,57C22,53 12,44 12,31V16C12,12 22,7 32,7Z',
        cut: 'M21.5,32.5L28.8,39.8L43,24.8',
        cw: 5.4
      }
    };
    const CC = 'currentColor',
      SW = 'stroke-width',
      SL = 'stroke-linecap',
      SJ = 'stroke-linejoin';
    const TODO_FB = {
      pending: [['r', 3, 3, 18, 18, 6, {
        stroke: CC,
        [SW]: 1.8,
        fill: 'none'
      }]],
      done: [['c', 12, 12, 9, {
        fill: CC
      }], ['p', 'M8 12L11 15 16 9', {
        stroke: '#fff',
        [SW]: 2.3,
        [SL]: 'round',
        [SJ]: 'round'
      }]]
    };
    function sculptSvg(d, kind) {
      const sp = mods.sculptSpecs || SC_FB,
        k = sp[kind] ? kind : 'read',
        base = sp[k] || SC_FB.read;
      const s = sn(d, 'svg', {
        class: 'v4-tool-icon-svg ag-br-sculpt-svg',
        viewBox:'0 0 64 64',width:15,height:15,
        fill: 'none',
        'data-sculpt': 'ceramic',
        'data-sculpt-kind': k,
        [AH]: 'true'
      });
      let mAttr = null;
      if (base.cut || base.cf || base.mp || base.md) {
        const mid = `agsc-${scSeq++}-m`,
          m = ap(sn(d, 'mask', {
            id: mid,
            maskUnits: 'userSpaceOnUse',
            x: 0,
            y: 0,
            width: 64,
            height: 64
          }), sn(d, 'rect', {
            width: 64,
            height: 64,
            fill: '#fff'
          }));
        if (base.cut) ap(m, sn(d, 'path', {
          d: base.cut,
          fill: 'none',
          stroke: '#000',
          [SW]: base.cw || 4.8,
          [SL]: 'round',
          [SJ]: 'round'
        }));
        if (base.cf) for (const c of base.cf) ap(m, sn(d, 'circle', {
          cx: c[0],
          cy: c[1],
          r: c[2],
          fill: '#000'
        }));
        if (base.mp) ap(m, sn(d, 'path', {
          class: 'sc-m',
          d: base.mp,
          fill: 'none',
          stroke: '#000',
          [SW]: base.mw || base.cw || 4.8,
          [SL]: 'round',
          [SJ]: 'round'
        }));
        if (base.md) for (let i = 0; i < base.md.length; i += 1) {
          const c = base.md[i];
          ap(m, sn(d, 'circle', {
            class: `sc-d sc-d${i + 1}`,
            cx: c[0],
            cy: c[1],
            r: c[2],
            fill: '#000'
          }));
        }
        ap(s, ap(sn(d, 'defs', {}), m));
        mAttr = `url(#${mid})`;
      }
      ap(s, ap(sn(d, 'g', mAttr ? {
        class: 'sc-a',
        fill: 'var(--sc-a)',
        mask: mAttr
      } : {
        class: 'sc-a',
        fill: 'var(--sc-a)'
      }), sn(d, 'path', {
        d: base.a
      })));
      if (base.p) ap(s, ap(sn(d, 'g', {
        class: 'sc-p',
        fill: 'var(--sc-a)'
      }), sn(d, 'path', {
        d: base.p
      })));
      return s;
    }
    const CV_SEL = '[data-testid="conversation-view"],[data-testid="subagent-tab-conversation"],[data-testid="side-question-tab-conversation"]';
    const TH_IN = `${WFC},${TCT}`,
      RP_IN = td('planner-response-text', 'agent-response'),
      TB_IN = td('cascade-system-message-toolbar');
    const NS_SEL = `${SP_S},.ag-cs-thinking-spark`,
      FB_SPIN = `${SP_S},.animate-spin`,
      SH_SEL = '[data-ag-br-status-replaced="1"],[data-ag-br-swarm-hidden-native="1"],[data-ag-br-orig-icon-hidden="1"]';
    const STR_SEL = `${td('input-cancel-button', 'stop-button')},[data-ag-cs-thought-streaming="1"],[data-op-thought-state="streaming"]`;
    const RUN_EXCL_S = `${WFC},${TGC},${SGC}`,
      RUN_STOP_S = `${TN_S},${CV_SEL},${AVP}`;
    const RUN_BARR_S = `${TH_IN},${RP_IN},${UIS},${AP_CARD_S},${TGC},${SGC},${td('user-message', 'step-plan', 'step-plan-card', 'subagent-node', 'subagent-row', 'subagent-call-row')},[data-ag-br-swarm-glyph="1"],.ag-br-swarm-glyph-slot`;
    const isRunHid = el => Boolean(!el || el.hidden || el.style?.display === 'none' || ga(el, AH) === 'true' || ga(el, OW) === '1');
    const hasVisContent = el => Boolean(el && !isRunHid(el) && (el.matches?.(RUN_BARR_S) || qs(el, RUN_BARR_S) || String(el.textContent || '').trim().length > 0 || qs(el, 'svg,img,canvas,button,pre,code')));
    const isCollBody = el => Boolean(el?.previousElementSibling?.matches?.(RUN_EXCL_S));
    function ancChain(el) {
      const l = [];
      for (let d = 0, c = el; d < 7 && c; d += 1, c = c.parentElement) {
        l.push(c);
        if (c.matches?.(RUN_STOP_S) || isCollBody(c)) break;
      }
      return l;
    }
    function contiguousPair(rA, rB) {
      if (!rA || !rB || rA === rB) return null;
      const aL = ancChain(rA),
        aM = new Map();
      for (let i = 1; i < aL.length; i += 1) aM.set(aL[i], aL[i - 1]);
      let lca = null,
        aN = null,
        bN = null;
      for (let d = 0, c = rB, p = null; d < 7 && c; d += 1, p = c, c = c.parentElement) {
        if (p && aM.has(c)) {
          lca = c;
          aN = aM.get(c);
          bN = p;
          break;
        }
        if (c.matches?.(RUN_STOP_S) || isCollBody(c)) break;
      }
      if (!lca || !aN || !bN || aN === bN) return null;
      let hit = false;
      for (let s = aN.nextElementSibling; s; s = s.nextElementSibling) {
        if (s === bN) {
          hit = true;
          break;
        }
        if (hasVisContent(s)) return null;
      }
      if (!hit) return null;
      for (let c = rA; c && c !== aN; c = c.parentElement) for (let s = c.nextElementSibling; s; s = s.nextElementSibling) if (hasVisContent(s)) return null;
      for (let c = rB; c && c !== bN; c = c.parentElement) for (let s = c.previousElementSibling; s; s = s.previousElementSibling) if (hasVisContent(s)) return null;
      return {
        lca,
        aNode: aN,
        bNode: bN
      };
    }
    const CHEV_RE = /chevron|caret|arrow-down|arrow-right/i;
    const MAT_CHEV_RE = /M(?:517\.85-480|480-344|504-480|480-528|384-96|480-360|480-544|530-481|560-240|480-345)/;
    const SUB_RE = /\b\d+\s+subagents?\s+running\b|\d+\s*\u4e2a\u5b50(?:\u4ee3\u7406|\u667a\u80fd\u4f53)/i;
    function qCvs(cvs, sel) {
      const out = [],
        seen = new Set();
      for (let i = 0; i < cvs.length; i += 1) {
        const ls = cvs[i]?.querySelectorAll?.(sel);
        if (ls) for (let j = 0; j < ls.length; j += 1) if (ls[j] && !seen.has(ls[j])) {
          seen.add(ls[j]);
          out.push(ls[j]);
        }
      }
      return out;
    }
    function tagKit(n) {
      if (!n) return;
      if (String(n.tagName || '').toLowerCase() === 'svg') sa(n, KSA, '1');
      for (const s of qa(n, 'svg')) sa(s, KSA, '1');
    }
    function isChev(svg, c) {
      if (!svg) return false;
      const cls = String(ga(svg, 'class') || ''),
        vb = String(ga(svg, 'viewBox') || '');
      if (CHEV_RE.test(cls)) return true;
      if (c && c.firstChild && String(c.textContent || '').trim().length > 0) {
        const ks = c.children || [];
        for (let k = ks.length - 1; k >= 0; k -= 1) if (ga(ks[k], OW) !== '1') {
          if (svg === ks[k] || ks[k].contains?.(svg) && (/\bml-1\b|\bh-3\.5\b/.test(cls) || vb === '0 -960 960 960')) return true;
          break;
        }
      }
      const ps = svg.querySelectorAll?.('path, polyline');
      if (ps && ps.length === 1) {
        const d = String(ga(ps[0], 'd') || ga(ps[0], 'points') || '');
        if (vb === '0 -960 960 960' && (MAT_CHEV_RE.test(d) || /\bml-1\b/.test(cls))) return true;
        if (/[mM]\s*[0-9.\s,-]+(?:[lL]|(?:\s+[0-9.-]+){3,})/.test(d) && d.length < 36 && /6\s*9|9\s*18|6\s*15|15\s*18|8\s*6/.test(d)) return true;
      }
      return false;
    }
    const hasShimmer = el => mods.userProfile?.hasShimmer ? mods.userProfile.hasShimmer(el) : Boolean(el && (el.classList?.contains?.('animate-shimmer-text') || qs(el, '.animate-shimmer-text')));
    function workedBodyOf(w) {
      const s = w?.nextElementSibling;
      if (!s || s.hasAttribute?.('data-step-index') || s.matches?.(`${RP_IN},${UIS}`)) return null;
      const ac = ga(w, 'aria-controls');
      if (ac && ga(s, 'id') === ac) return s;
      if (s.hasAttribute?.('data-state') || ga(s, 'role') === 'region' || qs(s, `${TH_IN},[data-step-index],${TGC},${td('tool-call-card')},.ag-br-swarm-glyph-slot`)) return s;
      return !qs(s, RP_IN) && qs(s, `.animate-shimmer-text,${FB_SPIN}`) ? s : null;
    }
    function hasAfterSel(el, sel, skip) {
      for (let d = 0, cur = el; d < 4 && cur; d += 1, cur = cur.parentElement) for (let s = cur.nextElementSibling; s; s = s.nextElementSibling) {
        if (skip && s === skip) continue;
        if (s.matches?.(sel) || qs(s, sel)) return true;
      }
      return false;
    }
    const hasProseAfter = (el, skip) => hasAfterSel(el, RP_IN, skip),
      hasUserAfter = (el, skip) => hasAfterSel(el, UIS, skip);
    function inCollapsedWorked(el) {
      for (let d = 0, c = el?.parentElement; d < 4 && c; d += 1, c = c.parentElement) {
        if (c.hidden || c.style?.display === 'none') return true;
        const p = c.previousElementSibling;
        if (p && ga(p, DT) === 'worked-for-collapsible' && ga(p, 'aria-expanded') === 'false') return true;
      }
      return false;
    }
    const isLiveAttr = el => Boolean(ga(el, 'data-op-thought-state') === 'streaming' || ga(el, 'data-ag-cs-spark-streaming') === '1' || ga(el, 'data-ag-cs-thought-streaming') === '1' || ga(el, 'data-streaming') === 'true' || hasShimmer(el));
    function isInnerThinkLive(el, isLast, strSc, hasSpinFn) {
      if (isLiveAttr(el)) return true;
      const fb = mods.readStepFiber?.(el);
      if (fb && fb.statusCode > 0) return fb.isActive && !fb.isWaiting;
      return Boolean(strSc && isLast && !hasProseAfter(el) && !hasUserAfter(el) && (qs(el, SP_S) || hasSpinFn?.(el)));
    }
    function workedBodyAct(w, hasSpinFn, wb0) {
      if (!w || ga(w, 'aria-expanded') === 'false') return false;
      const b = wb0 !== undefined ? wb0 : workedBodyOf(w);
      return Boolean(b && !b.hidden && b.style?.display !== 'none' && (qs(b, `[${SSA}="active"],.animate-shimmer-text,.ag-br-swarm-glyph-cv`) || hasSpinFn?.(b)));
    }
    function isWorkedLive(w, isLast, strSc, hasSpinFn) {
      const wb = workedBodyOf(w);
      if (!isLast || hasProseAfter(w, wb) || hasUserAfter(w, wb)) return false;
      const fb = mods.readStepFiber?.(w),
        bdAct = workedBodyAct(w, hasSpinFn, wb);
      if (fb?.isWaiting && !bdAct) return false;
      return Boolean(isLiveAttr(w) || hasSpinFn?.(w) || fb?.isActive || bdAct || strSc);
    }
    const isStreamBurst = doc => Boolean(ga(doc?.documentElement, 'data-ag-cs-stream-active') === '1' || (root.__agPrismDomBus || root.__agDomBus)?.isStreaming?.() || qs(doc, STR_SEL));
    function recentScopes(cvs) {
      const out = [];
      for (let i = 0; i < cvs.length; i += 1) {
        const cv = cvs[i];
        if (!cv?.querySelectorAll) continue;
        const tns = qa(cv, TN_S);
        if (tns.length > 3) {
          out.push(tns[tns.length - 2], tns[tns.length - 1]);
          continue;
        }
        const vp = qs(cv, AVP),
          kids = vp?.firstElementChild?.children?.length > 4 ? vp.firstElementChild.children : vp?.children?.length > 4 ? vp.children : null;
        if (kids && kids.length > 4 && !kids[kids.length - 1]?.hasAttribute?.('data-step-index')) out.push(kids[kids.length - 2], kids[kids.length - 1]);else out.push(cv);
      }
      return out.length ? out : cvs;
    }
    return {
      mods,
      OW,
      HIA,
      DT,
      AH,
      KSA,
      TCA,
      MFA,
      TLA,
      AN_A,
      SRA,
      SRT,
      RFA,
      SSA,
      SPA,
      SBA,
      td,
      TGC,
      TCT,
      TN_S,
      DC_S,
      UIS,
      AP_CARD_S,
      AP_BTN_S,
      ga,
      cl,
      ow,
      sa,
      qs,
      qa,
      rm,
      ra,
      isBusy,
      pre,
      top1,
      ap,
      clr,
      kl,
      mk,
      sn,
      flowerSvg,
      CC,
      SW,
      SL,
      SJ,
      TODO_FB,
      sculptSvg,
      CV_SEL,
      TH_IN,
      RP_IN,
      TB_IN,
      NS_SEL,
      FB_SPIN,
      SH_SEL,
      STR_SEL,
      RUN_EXCL_S,
      RUN_STOP_S,
      isRunHid,
      hasVisContent,
      isCollBody,
      contiguousPair,
      SUB_RE,
      qCvs,
      tagKit,
      isChev,
      hasShimmer,
      workedBodyOf,
      inCollapsedWorked,
      isInnerThinkLive,
      isWorkedLive,
      isStreamBurst,
      recentScopes
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

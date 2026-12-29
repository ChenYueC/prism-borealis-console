(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createStatusRowsUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {},
      SVG_NS = 'http://www.w3.org/2000/svg',
      A = s => 'data-ag-br-' + s,
      T = s => `[data-testid="${s}"]`,
      Ts = (...a) => a.map(T).join(','),
      BR = s => 'data-ag-borealis-' + s,
      CS = s => 'data-ag-cs-' + s,
      OWNED = 'data-ag-prism-theme-pack-owned',
      HOST_OWN = 'data-ag-owned',
      OWN_S = `[${OWNED}="1"],[${HOST_OWN}="1"]`,
      KIT_SVG = A('kit-svg'),
      SWG = A('swarm-glyph'),
      REP_SP = A('status-replaced'),
      ROW_ACT = A('row-active-status'),
      ROW_TM = A('row-time'),
      M_RDY = A('mercury-ready'),
      WS_HI = A('ws-highlight'),
      SET_OP = A('settings-open'),
      SET_AV = A('settings-avatar'),
      R_TIP = A('rail-tip'),
      R_TIER = A('rail-tier'),
      RAIL_A = A('rail'),
      HM_A = A('home'),
      COL_A = BR('sidebar-collapsed'),
      BR_HOME = BR('home-active'),
      BR_MOT = BR('motion'),
      RAIL_HDR = `[data-main-content-header="true"],[data-tiling-pane="top"][data-edge-left],.agy-portaled-layout-vars,[${A('home-rail-top')}="1"]`,
      CS_COL = CS('sidebar-collapsed'),
      CS_RES = CS('resizing'),
      CS_DRAG = CS('drag-sorting'),
      CS_BLUR = CS('win-blur'),
      CS_MOT = CS('motion'),
      CS_PM = CS('perf-mode'),
      CS_IGRM = CS('ignore-rm'),
      ROW_ERR = CS('row-error'),
      ROW_RUN = CS('row-running'),
      KEEP_A = 'data-ag-sb-aux-keep',
      KEEP_W = '--ag-sb-keep-w',
      KEEP_WV = 'clamp(216px, 24vw, 256px)',
      SB_ACT = 'sideBar/setIsOpenInternal',
      AUX_DUAL = CS('aux-dual'),
      MIN_KW = 768,
      MUTEX_W = 1024,
      SP_BODY = '[data-side-panel-body]',
      AG_ST = 'data-agent-state',
      DSEL = 'data-selected',
      DACT = 'data-active',
      SUB_RUN = 'data-ag-sub-running',
      DST_A = 'data-status',
      AL = 'aria-label',
      PP_W = 'data-ag-pp-waiting',
      PP_Q = 'data-ag-pp-question',
      PP_A = 'data-ag-pp-approval',
      VIS = 'data-visible',
      DST = 'data-state',
      AEXP = 'aria-expanded',
      AHID = 'aria-hidden',
      TID = 'data-testid',
      DINST = 'data-instant',
      DC = 'data-cascade-id',
      HID = 'hidden',
      DTN = 'data-tone',
      HIM = 'data-has-img',
      SLOT_CLS = 'ag-br-status-slot',
      SLOT_S = '.' + SLOT_CLS,
      EX_S = `${SLOT_S},${OWN_S}`,
      PP = 'ag-prism-part-',
      RL = 'ag-br-rail-',
      SS = 'data-sidebar-section-',
      ROW_SB = T('conversation-row-sidebar'),
      ROW_PP = `.${PP}conv-row`,
      PROJ_HDR = T('project-header'),
      TOGGLE_SEL = Ts('sidebar-toggle', 'toggle-sidebar-button'),
      SET_SEL = Ts('settings-button', 'open-settings-button'),
      LIST_SEL = T('conversation-list-sidebar'),
      SB_ROOT = `${T('sidebar-split')}>div:first-child`,
      ACT_ROW = `${ROW_SB}[${DSEL}="true"],.agy-sidebar-row[${DSEL}="true"],${ROW_PP}[${DSEL}="true"],${ROW_PP}.is-active`,
      STR = 'status-task-running',
      SP_TASK = T(STR),
      NAT_SP = Ts('status-loading-spinner', STR, 'task-running-spinner'),
      AD = 'attention-dot',
      AC = 'attention-count',
      ATT_DOT = T(AD),
      ATT_CNT = T(AC),
      UNR_DOT = T('status-unread-dot'),
      SUB_TERM = Ts('agent-status-done', 'agent-status-killed', 'agent-status-canceled'),
      ATT_SEL = `${ATT_DOT},${ATT_CNT},${UNR_DOT}[${DTN}="amber"]`,
      SB_P = 'ag-prism-sb-',
      CV_ST = 'data-ag-conv-state',
      CV_WK = 'data-ag-conv-waiting-kind',
      BG_T = 'background-task-row',
      OV_BG = T(BG_T),
      SN_T = 'subagent-node',
      OV_P = T('overview-panel'),
      SUB_H = Ts(SN_T, 'running-row', BG_T, 'browser-subagent-row', 'computer-subagent-row'),
      OV_ROOT = `${OV_P},${SP_BODY}`,
      OV_SP = `${NAT_SP},${ATT_DOT},${OV_BG} .animate-spin`,
      OV_BGR = `${OV_BG}[${SUB_RUN}="1"]`,
      HC_SEL = '[data-hover-card-popup],[data-radix-popper-content-wrapper]',
      HC_SP = `${NAT_SP},${ATT_DOT},[${AG_ST}-dot],.animate-spin`,
      NAT_DOT = `.ag-pp-ud,.${SB_P}amber,[${AG_ST}-dot],${UNR_DOT},${ATT_DOT},${ATT_CNT},[${TID}*="unread" i],[${TID}*="status-dot" i]`,
      WAIT_Q = `${ATT_DOT},${ATT_CNT},[${AG_ST}],[${DST_A}],.${SB_P}amber,mj,svg:not([${KIT_SVG}="1"]),span[${AL}]:not([${TID}])`,
      LIST_ATTRS = [DSEL, DACT, 'class', ROW_RUN, SUB_RUN, ROW_ERR, AG_ST, DST_A, CV_ST, CV_WK, DC, DTN, 'aria-busy', 'data-running', PP_W, PP_Q, PP_A, AL, HID, 'style', TID],
      LEG_APPR_SVG = /lucide-(?:shield-alert|alert-circle|lock|bell|terminal)\b/i,
      LEG_QUES_SVG = /lucide-(?:circle-help|help-circle)\b/i,
      R_TIP_S = `.${RL}mono-btn,${Ts('new-conversation-button', 'automations-button', 'plugins-button')},${SET_SEL},.ag-cs-sb-more-btn`,
      SET_DLG = '#ag-br-qs-popover[data-open="true"],[data-ag-cs-settings-dlg="1"],div[role="dialog"][aria-label*="Settings" i],div[role="dialog"][aria-label*="设置"]',
      CLK_SYNC = `${TOGGLE_SEL},${ROW_SB},${ROW_PP},${PROJ_HDR},.${PP}proj-btn,${SET_SEL}`,
      AUX_BTN = T('toggle-aux-sidebar'),
      AUX_SP = T('aux-pane-split'),
      AUX_EXCL = `${SP_BODY},${AUX_SP},${OV_P}`,
      WS_ATTRS = ['data-project-id', `${SS}drop-id`, `${SS}id`, 'data-workspace-id', 'data-path'],
      TIME_RE = /^(?:刚刚|今天|昨天|now|just\s*now|today|yesterday|\d+\s*(?:s(?:ec(?:ond)?s?)?|m(?:in(?:ute)?s?|os?)?|h(?:rs?|ours?)?|d(?:ays?)?|w(?:ks?|eeks?)?|y(?:rs?|ears?)?|months?|秒|分钟?|小时|天|周|星期|个月|月|年)(?:\s*(?:ago|前))?)$/i,
      RM_RE = /^(?:standard|ultra)$/,
      TRANK = {
        none: 0,
        unread: 1,
        waiting: 2,
        running: 3,
        error: 4
      };
    const {
      S: ST_LBL,
      T: TIER_LBL,
      R: RAIL_LBL
    } = JSON.parse('{"S":{"thinking":["正在思考","Thinking"],"task":["后台任务运行中","Running task"],"approval":["等待你的批准","Waiting for approval"],"question":["等待你的回复","Waiting for reply"],"error":["执行异常 · 点击查看","Needs attention"],"done-unread":["已完成 · 未读","Completed · Unread"],"settling":["正在收尾","Finishing up"]},"T":{"running":["运行中","Running"],"waiting":["待处理","Waiting"],"error":["异常","Error"],"unread":["未读","Unread"]},"R":{"new-conversation-button":["新建会话","New conversation"],"automations-button":["自动化","Automations"],"plugins-button":["插件","Plugins"],"settings-button":["设置","Settings"],"open-settings-button":["设置","Settings"]}}');
    const N = null,
      TR = true,
      FL = false,
      Q = 'question',
      AP = 'approval',
      ER = 'error',
      TK = 'task',
      TH = 'thinking',
      ID = 'idle',
      DU = 'done-unread',
      SET = 'settling',
      DSP = 'display',
      IMP = 'important',
      SA_P = 'ag-br-settings-',
      TT_C = 'ag-br-status-tooltip',
      WM = WeakMap,
      WS = WeakSet,
      Mp = Map,
      St = Set,
      S = v => String(v || ''),
      tc = n => S(n?.textContent).trim(),
      iF = v => typeof v === 'function',
      nowMs = () => Date.now(),
      ga = (n, k) => n?.getAttribute?.(k) ?? N,
      g1 = (n, k) => ga(n, k) === '1',
      gt = (n, k) => ga(n, k) === 'true',
      gf = (n, k) => ga(n, k) === 'false',
      hasA = (n, k) => !!n?.hasAttribute?.(k),
      hasC = (n, c) => !!n?.classList?.contains?.(c),
      chN = n => n?.children ? n.children.length : -1,
      pOf = n => n?.parentElement || n?.parentNode || N,
      sa = (n, k, v) => {
        try {
          n?.setAttribute?.(k, String(v));
        } catch {}
      },
      ra = (n, k) => {
        try {
          n?.removeAttribute?.(k);
        } catch {}
      };
    const s1 = (n, k, on) => {
      if (on) {
        if (!g1(n, k)) sa(n, k, '1');
      } else if (hasA(n, k)) ra(n, k);
    };
    const ok = fn => {
        try {
          return fn();
        } catch {
          return N;
        }
      },
      qs = (n, s) => ok(() => n?.querySelector?.(s)) || N,
      qsa = (n, s) => ok(() => n?.querySelectorAll?.(s)) || [],
      cl = (n, s) => ok(() => n?.closest?.(s)) || N,
      rm = n => ok(() => n?.remove?.()),
      mt = (n, s) => !!ok(() => n?.matches?.(s)),
      cT = id => id && root.clearTimeout?.(id),
      cI = id => id && root.clearInterval?.(id);
    const sp = (n, k, v, p) => ok(() => v == N ? n?.style?.removeProperty?.(k) : n?.style?.setProperty?.(k, v, p)),
      off = o => ok(() => o?.disconnect?.()),
      dead = n => !n || n.isConnected === FL,
      app = (p, ...cs) => {
        for (const c of cs) if (c) p?.appendChild?.(c);
        return p;
      };
    const ins0 = (p, c) => p.firstChild ? p.insertBefore(c, p.firstChild) : p.appendChild(c),
      isSel = el => gt(el, DSEL) || g1(el, DACT) || hasC(el, 'is-active'),
      toTier = st => st === ER ? ER : st === TH || st === TK || st === SET ? 'running' : st === AP || st === Q ? 'waiting' : st === DU ? 'unread' : 'none',
      isZh = doc => S(doc?.documentElement?.lang).toLowerCase().startsWith('zh') || /[\u4e00-\u9fff]/.test(S(qs(doc, T('new-conversation-button'))?.textContent)),
      fmtLbl = (st, ms, zh) => {
        const p = ST_LBL[st];
        return !p ? '' : st === TH || st === TK ? `${p[zh ? 0 : 1]} · ${Math.max(0.1, ms / 1000).toFixed(1)}s` : p[zh ? 0 : 1];
      };
    const ea = (e, a) => {
        for (const k in a) sa(e, k, a[k]);
      },
      mk = (doc, tag, cls, attrs, own) => {
        const el = doc.createElement(tag);
        if (cls) el.className = cls;
        if (own) sa(el, OWNED, '1');
        if (attrs) ea(el, attrs);
        return el;
      };
    const tagKit = n => {
      if (!n) return;
      if (S(n.tagName).toLowerCase() === 'svg') sa(n, KIT_SVG, '1');
      for (const s of qsa(n, 'svg')) sa(s, KIT_SVG, '1');
    };
    const isEdit = el => !!(el && (/^(?:INPUT|TEXTAREA|SELECT)$/i.test(S(el.tagName)) || gt(el, 'contenteditable') || cl(el, '[contenteditable="true"],[data-lexical-editor="true"]'))),
      cleanId = v => {
        const s = S(v).trim();
        return !s || s === 'main-section-header' || s === 'standalone' ? '' : s;
      };
    const wsName = h => tc(qs(h, `${T('project-header-label')},.${PP}proj-name`) || h).replace(/\s+/g, ' '),
      iRD = (h, d, s, f) => d || s || f() || ga(h, BR_MOT) === 'off' || ga(h, BR_MOT) === 'reduced' || ga(h, CS_MOT) === 'off' || ga(h, CS_PM) === 'performance' || ga(h, CS_PM) === 'eco' || !g1(h, CS_IGRM) && ga(h, BR_MOT) !== 'full' && !RM_RE.test(S(ga(h, CS_MOT))) && !!ok(() => iF(root.matchMedia) && root.matchMedia('(prefers-reduced-motion: reduce)').matches),
      wsId = h => {
        for (let c = h, d = 0; d < 7 && c; d += 1, c = pOf(c)) {
          for (const k of WS_ATTRS) {
            const v = cleanId(ga(c, k));
            if (v) return v;
          }
          if (ga(c, TID) === 'conversation-list-sidebar') break;
        }
        return '';
      };
    const inEx = (el, stop) => {
      for (let c = el; c && c !== stop; c = pOf(c)) if (g1(c, OWNED) || g1(c, HOST_OWN) || hasC(c, SLOT_CLS) || hasC(c, 'agy-row-actions') || hasC(c, 'ag-br-kit-icon')) return TR;
      return FL;
    };
    const sv = (s, k) => s ? s[k] || s.getPropertyValue?.(k) || '' : '',
      pp = (s, k) => s?.getPropertyPriority?.(k),
      isRepHid = c => {
        const s = c.style;
        return g1(c, REP_SP) && sv(s, DSP) === 'none' && (!s?.getPropertyPriority || pp(s, DSP) === IMP);
      },
      isHid = (n, st, igR) => {
        for (let c = n; c && c !== st; c = pOf(c)) {
          if (c.nodeType !== 1) break;
          if (c.hidden === TR || hasA(c, HID)) return TR;
          const s = c.style;
          if (s && (sv(s, 'visibility') === HID || sv(s, DSP) === 'none' && !(igR && isRepHid(c)))) return TR;
        }
        return FL;
      };
    const qVis = (r, sel, igR = TR) => {
      for (const e of qsa(r, sel)) if (e && !inEx(e, r) && !isHid(e, r, igR)) return e;
      return N;
    };
    const isNav = el => !!el && (S(el.tagName).toLowerCase() === 'a' || ga(el, 'href') !== N || S(ga(el, 'role')).toLowerCase() === 'link'),
      isProt = el => isNav(el) || !!qs(el, 'a[href]'),
      wkMap = k => k === Q ? Q : AP;
    function dWt(r) {
      let k = '';
      const ns = [],
        up = mods.userProfile,
        isWL = lb => up?.isWaitLabel ? up.isWaitLabel(lb) : /^waiting\s+for\s+approval$/i.test(lb);
      if (g1(r, PP_Q) || ga(r, DST_A) === Q) k = Q;
      if (g1(r, PP_W) || g1(r, PP_A) || ga(r, DST_A) === AP || ga(r, AG_ST) === 'waiting') k = AP;
      for (const e of qsa(r, WAIT_Q)) {
        if (!e || g1(e, KIT_SVG) || g1(e, OWNED) || g1(e, HOST_OWN) || isNav(e) || inEx(e, r) || isHid(e, r, TR)) continue;
        const t = S(e.tagName).toLowerCase(),
          id = ga(e, TID),
          ag = ga(e, AG_ST),
          ds = ga(e, DST_A),
          p = e.parentElement,
          lb = S(ga(e, AL)).trim();
        let h = id === AD || id === AC ? wkMap(k) : ds === Q ? Q : hasC(e, `${SB_P}amber`) || ds === AP || ag === 'waiting' ? AP : '';
        if (!h && t === 'mj') h = ga(e, DTN) === 'amber' || isWL(lb) ? wkMap(up?.waitLabelKind?.(lb)) : '';
        if (!h && t === 'svg') {
          const c = S(ga(e, 'class') || e.className) + ' ' + S(ga(e, 'data-lucide'));
          h = LEG_QUES_SVG.test(c) ? Q : LEG_APPR_SVG.test(c) ? AP : '';
        } else if (!h && t === 'span' && !e.children?.length && !tc(e) && !ga(e, 'role') && !ga(e, 'href') && isWL(lb)) h = wkMap(up?.waitLabelKind?.(lb));
        if (!h || qs(e, 'a[href]')) continue;
        if (h === AP || !k) k = h;
        ns.push((t === 'svg' || id === AD || id === AC) && p && p !== r && !isProt(p) && !tc(p) && !inEx(p, r) ? p : e);
      }
      return {
        kind: k,
        nodes: ns
      };
    }
    function pRow(r, ss, fn) {
      const spE = qVis(r, ss),
        fl = fn(r),
        w = dWt(r),
        erD = fl === 3 || !!qVis(r, `[${AG_ST}="error"],[${DST_A}="error"],${UNR_DOT}[${DTN}="error"]`),
        atD = fl === 2 || !w.kind && !!qVis(r, ATT_SEL);
      const r0 = !!(spE || g1(r, SUB_RUN) || gt(r, 'aria-busy') || gt(r, 'data-running')),
        runS = r0 && !qs(r, SUB_TERM),
        tkD = runS && !!qs(r, `[${SUB_RUN}="1"],${OV_BG},${SP_TASK}`);
      return {
        spE,
        fl,
        w,
        erD,
        atD,
        runS,
        tkD
      };
    }
    function iSt(r, pr, pv, rs) {
      const fin = u => pv === TH || pv === TK ? 'begin-settle' : pv === SET ? 'keep-settling' : !isSel(r) && (u || pr.fl === 1 || pv === DU) ? DU : ID;
      if (rs?.killed) return pv === TH || pv === TK ? 'begin-settle' : ID;
      const ov = rs?.source === 'fallback-override',
        a0 = ga(r, CV_ST),
        a = ov && /^(?:approval|takeover|question)$/.test(a0) ? '' : a0,
        wk = ov ? '' : ga(r, CV_WK);
      if (a === ER || rs?.hasError || g1(r, ROW_ERR) || pr.erD) return ER;
      if (rs?.source === 'bridge' && rs.waiting) return wkMap(rs.waitingKind);
      if (a === Q) return Q;
      if (a === AP || a === 'takeover') return AP;
      if (rs?.waiting) return wkMap(rs.waitingKind);
      if (!ov && (pr.w?.kind === Q || pr.w?.kind === AP || pr.w?.kind === 'takeover' || pr.atD)) return pr.w?.kind === Q || wk === Q ? Q : AP;
      if (a === 'running') return TH;
      if (a === TK) return TK;
      if (rs?.isWorking) return TH;
      if (rs?.background) return TK;
      if (a === 'unread') return isSel(r) ? ID : DU;
      if (rs) return fin(rs.unread);
      if (pr.runS) return ga(pr.spE, TID) === STR || g1(r, SUB_RUN) || pr.tkD ? TK : TH;
      return fin(0);
    }
    return {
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
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

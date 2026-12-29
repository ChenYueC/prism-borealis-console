(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const hh = mods.homeHelpers || {},
    u = hh.u || {};
  const SVG_NS = 'http://www.w3.org/2000/svg',
    OWNED = u.OWNED || 'data-ag-prism-theme-pack-owned',
    fin = u.fin || Number.isFinite;
  const T = u.T || (s => `[data-testid="${s}"]`),
    Ts = (...ks) => ks.map(T).join(','),
    isFn = x => typeof x === 'function',
    qs = u.qs,
    qsa = u.qsa,
    sa = u.sa,
    ga = u.ga,
    ra = u.ra,
    sp = u.sp,
    rect = u.rect,
    clamp = u.clamp,
    pnow = u.pnow,
    rAF = u.rAF,
    cAF = u.cAF,
    fx = u.fx,
    addAll = u.addAll,
    mkNode = u.mkNode;
  const isOff = h => Boolean(h?.isReduced?.() || h?.isSuspended?.()),
    clearT = id => {
      if (id) root.clearTimeout?.(id);
      return 0;
    },
    setT = (fn, ms) => isFn(root.setTimeout) ? root.setTimeout(fn, ms) : 0;
  const hasR = () => isFn(root.requestAnimationFrame),
    par = n => n?.parentElement || null,
    has = (a, b) => Boolean(a?.contains?.(b)),
    ap = (p, c) => p.appendChild(c),
    isHidS = s => Boolean(s && (s.display === 'none' || s.visibility === 'hidden'));
  const DEFAULT_SUBTITLE = '把想法丢给我，一起造出来',
    FOCUS_SUBTITLE = '键入 / 唤起技能、@ 引用文件，或直接回车跃入工作台';
  const CLOCK_SHAPE_KEY = 'borealis:v4:home-clock-shape',
    CLOCK_MODE_KEY = 'borealis:v4:home-clock-mode',
    SKIN_STORAGE_KEY = 'borealis:v4:skin',
    USAGE_CACHE_KEY = 'ag_br_last_real_usage_v1';
  const ORB_RETRY_MS = [160, 420, 950];
  const VELVET_FALLBACK_B64 = {
    pile: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNoaGj4DwAFhAKAjM1mJgAAAABJRU5ErkJggg==',
    normal: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNoaPj/HwAGggL/s75RMwAAAABJRU5ErkJggg=='
  };
  const PROP_HINTS = {
    prism_star: '缎面陶瓷四芒星 · 轻弹失重自转 · 按住 360° 悬浮翻滚把玩',
    brace_sculpture: '陶瓷花括号 · 轻弹失重自转 · 按住 360° 悬浮翻滚把玩',
    torus_pair: '双色陶瓷双环 · 轻掠极光球安全圈可激起张力丝带',
    glass_keycap: '陶瓷指令键帽 · 轻点让极光球转眸致意'
  };
  const BEADS = ['#cc8a64', '#6a8f85', '#6aa89a', '#957fd4'],
    WS_SKIP = /^(?:select|choose|no\s+|default|main\s+branch|this\s+(?:computer|pc|mac|device|machine)|local(?:\s+(?:machine|host|device))?|localhost|remote|ssh|wsl|此电脑|本机|本地(?:电脑|机器)?|当前设备|选择|新建|切换|工作区|分支|项目)/i,
    MACH_RE = /machine|computer|remote|host|device|target|env/i;
  const chW = c => c.charCodeAt(0) > 127 ? 1 : 0.56,
    cjkU = s => {
      let w = 0;
      for (const ch of String(s || '')) w += chW(ch);
      return w;
    };
  const fitU = (s, mx) => {
    let out = '',
      w = 0;
    const arr = Array.from(String(s || ''));
    for (let i = 0; i < arr.length; i += 1) {
      const cw = chW(arr[i]);
      if (w + cw > mx) {
        while (out && w + 1 > mx) {
          const ch = Array.from(out).pop();
          out = out.slice(0, -ch.length);
          w -= chW(ch);
        }
        return `${out.replace(/[\s·\-_/…]+$/, '')}…`;
      }
      out += arr[i];
      w += cw;
    }
    return out;
  };
  const cleanLbl = (s, mx = 24) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return !t || WS_SKIP.test(t) ? '' : t.slice(0, mx);
  };
  const cleanBr = s => {
    const p = String(s || '').split(/\s*[·•|]\s*/).map(x => x.trim()).filter(Boolean),
      t = cleanLbl(p[p.length - 1] || '', 28).replace(/^(?:feat|fix|chore|refactor|release|hotfix)\//i, '').replace(/(?:\.\.\.|…)+$/, '').trim();
    return t && !WS_SKIP.test(t) ? t : '';
  };
  function readWsCtx(doc, hEl) {
    const sc = hEl || doc;
    let proj = '',
      br = '';
    const qks = [];
    if (!sc?.querySelector) return {
      proj,
      br,
      qks,
      sig: ''
    };
    proj = cleanLbl(qs(sc, '[data-testid*="project-selector"],[data-testid*="workspace-selector"]')?.textContent, 24);
    br = cleanBr(qs(sc, '[data-testid*="branch-selector"]')?.textContent);
    if (!proj || !br) for (const b of qsa(qs(sc, '[data-ag-br-home-ws-bar="1"]'), 'button,[role="combobox"],[role="button"]')) {
      if (MACH_RE.test(`${ga(b, 'data-testid')} ${ga(b, 'aria-label')}`)) continue;
      const raw = String(b.textContent || '').replace(/\s+/g, ' ').trim(),
        tx = cleanLbl(raw, 24);
      if (!tx) continue;
      if (!proj) proj = tx;else if (!br && tx !== proj) {
        const cb = cleanBr(raw);
        if (cb && cb !== proj) {
          br = cb;
          break;
        }
      }
    }
    for (const n of qsa(sc, QUICK_SEL)) {
      if (n.closest?.('.ag-br-home-stage-layer')) continue;
      const tx = String(n.textContent || '').replace(/\s+/g, ' ').trim();
      if (tx.length >= 4 && tx.length <= 80 && !qks.includes(tx)) {
        qks.push(tx);
        if (qks.length >= 4) break;
      }
    }
    return {
      proj,
      br,
      qks,
      sig: `${proj}|${br}|${qks.join('~')}`
    };
  }
  function buildSparks(ctx) {
    const p = ctx?.proj || '',
      b = ctx?.br || '',
      pShort = p && p.length <= 7 && cjkU(p) <= 4 ? p : '',
      bShort = b && b.length <= 7 && cjkU(b) <= 4 ? b : '',
      pAbr = p ? fitU(p, 4.4) : '',
      pN = p || '当前仓库',
      bP = b ? `（${b} 分支）` : '';
    const base = [['ws-diff', pShort ? `梳理 ${pShort} 改动` : p ? `${pAbr} 改动` : '梳理近期改动', `梳理 ${pN}${bP} 近期核心改动与回归风险，列出验收清单`], ['ws-perf', pShort ? `体检 ${pShort} 性能` : '体检本仓性能', `对 ${pN} 进行模块依赖与渲染性能体检，给出优化清单`], ['ws-edge', bShort ? `审 ${bShort} 边界` : b ? '审查当前分支' : '审查边界用例', `针对 ${pN}${bP} 补充边界条件与异常恢复测试`], ['ws-rel', pShort ? `${pShort} 发版核对` : '生成发版核对', `汇总 ${pN}${bP} 本轮改动，生成变更日志与发版核对单`], ['craft-plan', '拆解需求方案', `结合 ${pN} 架构，将接下来的目标拆解为最小风险分步方案`], ['craft-bug', '定位 Bug 根因', `排查 ${pN}${bP} 中的异常现象，先溯源根因再给最小修复`], ['craft-ui', '精修界面动效', `审视 ${pN} 的交互层级、配色耐看度与弹簧微动效，给精修建议`], ['craft-ref', '重构高耦合模块', `找出 ${pN} 中高耦合模块，设计零破坏性的拆分重构路径`], ['auto-test', '编写冒烟验证', `为 ${pN}${bP} 核心链路编写可重复运行的端到端冒烟验证`], ['auto-arch', '调研竞品选型', `调研同类项目交互与工程实践，结合 ${pN} 给出主推方案`], ['auto-debt', '清理技术债', `扫描 ${pN} 的冗余代码、重复样式与安全隐患，输出清理清单`], ['auto-doc', '整理模块导览', `基于 ${pN} 真实代码结构，整理直白清晰的架构导览与排错手册`]].map(([id, label, promptSeed], i) => ({
      id,
      label: fitU(label, 9),
      bead: BEADS[i % 4],
      promptSeed
    }));
    const host = (ctx?.qks || []).map((t, i) => ({
      id: `host-qk-${i}`,
      label: fitU(t, 8),
      bead: BEADS[i % 4],
      promptSeed: t
    }));
    return host.length ? [...host, ...base] : base;
  }
  const INSPIRATION_BUBBLES = buildSparks(null).slice(0, 4);
  const CHIP_SEL = `${Ts('attached-context-pill', 'input-attachment', 'user-message-document-chip', 'quote-scope-pill')},[data-ag-attachment-chip="1"]`;
  const MENU_SEL = `${Ts('slash-command-menu', 'mention-menu', 'at-mention-menu')},${T('borealis-model-picker-popover')}[data-open="true"],[role="listbox"]:not([hidden])`;
  const ED_SEL = '[data-lexical-editor="true"],[contenteditable="true"],textarea,input:not([type="file"]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"])';
  const SKIN_SW = {
    classic: 'linear-gradient(135deg,#c25e28 0%,#e8c29b 54%,#9ad6c4 100%)',
    aurora: 'linear-gradient(135deg,#6254df 0%,#ca89ff 54%,#a8b4ff 100%)',
    mint_sky: 'linear-gradient(135deg,#15aab7 0%,#94dce5 54%,#fff9e9 100%)',
    amber_gold: '#f7e86d'
  };
  const SKIN_META = {
    classic: {
      name: '极光经典',
      en: 'Borealis Classic',
      swatch: 'linear-gradient(135deg,#456bd1 0%,#bba9f6 54%,#a0edf2 100%)'
    },
    aurora: {
      name: '星夜极光',
      en: 'Gemini Aurora',
      swatch: 'linear-gradient(135deg,#6254df 0%,#ca89ff 54%,#a8b4ff 100%)'
    },
    mint_sky: {
      name: '翡翠晴空',
      en: 'Pixel Mint & Sky',
      swatch: 'linear-gradient(135deg,#15aab7 0%,#94dce5 54%,#fff9e9 100%)'
    },
    amber_gold: {
      name: '晨曦琥珀金',
      en: 'Solar Amber & Honey Gold',
      swatch: 'linear-gradient(135deg,#d88123 0%,#f6cc84 56%,#fff6dc 100%)'
    }
  };
  const peekOwn = (o, k) => {
    try {
      const d = o && Object.getOwnPropertyDescriptor(o, k);
      return d && 'value' in d ? d.value : null;
    } catch {
      return null;
    }
  };
  const velvetFallbackUrl = rel => `data:image/png;base64,${String(rel).includes('normal') ? VELVET_FALLBACK_B64.normal : VELVET_FALLBACK_B64.pile}`;
  const resolveWhipTintRgb = (pol, sid) => {
    const m = hh.SKIN_LIGHT_WHIP_RGB || {};
    return pol === 'dark' ? [1, 1, 1] : m[sid] || m.classic || [0.32, 0.59, 1];
  };
  const readSt = k => {
    try {
      return root.localStorage?.getItem?.(k) || null;
    } catch {
      return null;
    }
  };
  const writeSt = (k, v) => {
    try {
      root.localStorage?.setItem?.(k, String(v));
    } catch {}
  };
  const readClockPrefs = sh => {
    const ls = Array.isArray(sh) && sh.length ? sh : ['Cookie7Sided', 'Clover4Leaf', 'Square'],
      raw = readSt(CLOCK_SHAPE_KEY),
      idx = raw ? ls.indexOf(hh.normalizeClockShape ? hh.normalizeClockShape(raw) : raw) : -1;
    return {
      shapeIdx: idx >= 0 ? idx : null,
      analog: readSt(CLOCK_MODE_KEY) === 'analog'
    };
  };
  const writeClockShape = s => {
      if (s) {
        writeSt(CLOCK_SHAPE_KEY, s);
        mods.patchBorealisPrefs?.({
          homeClockShape: s
        });
      }
    },
    writeClockMode = a => {
      const m = a ? 'analog' : 'digital';
      writeSt(CLOCK_MODE_KEY, m);
      mods.patchBorealisPrefs?.({
        homeClockMode: m
      });
    };
  const readSavedSkin = () => {
      const v = readSt(SKIN_STORAGE_KEY);
      return v && Object.prototype.hasOwnProperty.call(SKIN_SW, v) ? v : null;
    },
    writeSavedSkin = s => {
      if (s) writeSt(SKIN_STORAGE_KEY, s);
    };
  function readCachedUsage() {
    try {
      const d = JSON.parse(readSt(USAGE_CACHE_KEY) || 'null'),
        s = +d?.sessions,
        t = +d?.totalTokens,
        ts = +d?.ts;
      return fin(s) && s > 0 && fin(t) && t > 0 && fin(ts) && ts > 0 ? {
        sessions: Math.round(s),
        totalTokens: Math.round(t),
        ts
      } : null;
    } catch {
      return null;
    }
  }
  function writeCachedUsage(ses, tok, prev) {
    const s = Math.round(+ses),
      t = Math.round(+tok);
    if (!fin(s) || s <= 0 || !fin(t) || t <= 0) return prev || '';
    const sig = `${s}:${t}`;
    if (prev !== sig) writeSt(USAGE_CACHE_KEY, JSON.stringify({
      sessions: s,
      totalTokens: t,
      ts: Date.now()
    }));
    return sig;
  }
  const findComposerEditor = box => qs(box, '[data-lexical-editor="true"]') || qs(box, '[contenteditable="true"]') || qs(box, ED_SEL),
    ZW_RE = /[\u200B-\u200D\u2060\uFEFF]/g;
  function readComposerText(box) {
    const ed = findComposerEditor(box);
    if (!ed) return '';
    let raw = '';
    try {
      const h = root.__agPrismComposerDraftsDom;
      raw = isFn(h?.readEditorPlainText) ? h.readEditorPlainText(ed) : typeof ed.value === 'string' ? ed.value : String(ed.innerText ?? ed.textContent ?? '');
    } catch {
      raw = String(ed.textContent || '');
    }
    return String(raw || '').replace(ZW_RE, '').trim();
  }
  const hasComposerPayload = box => Boolean(box && (readComposerText(box).length > 0 || qs(box, CHIP_SEL)));
  const readComposerState = box => {
    if (!box) return {
      has: false,
      len: 0
    };
    const len = readComposerText(box).length;
    return {
      has: len > 0 || Boolean(qs(box, CHIP_SEL)),
      len
    };
  };
  function isCandidateMenuOpen(doc) {
    const cs = isFn(root.getComputedStyle) ? n => {
      try {
        return root.getComputedStyle(n);
      } catch {
        return null;
      }
    } : null;
    for (const m of qsa(doc, MENU_SEL)) {
      if (!m || m.hidden || m.isConnected === false || ga(m, 'aria-hidden') === 'true' || isHidS(m.style)) continue;
      const st = cs ? cs(m) : null;
      if (isHidS(st) || st?.opacity === '0' || 'offsetParent' in m && m.offsetParent === null && st?.position !== 'fixed') continue;
      const rs = m.getClientRects?.(),
        r = rect(m);
      if (rs && !rs.length || r && (r.width <= 4 || r.height <= 4)) continue;
      const rl = ga(m, 'role');
      if (rl === 'listbox' || rl === 'menu') {
        const opt = qs(m, '[role="option"]:not([hidden]),[role="menuitem"]:not([hidden])'),
          oSt = opt && cs ? cs(opt) : null,
          oR = opt ? rect(opt) : null;
        const hasOpt = Boolean(opt && ga(opt, 'aria-hidden') !== 'true' && !isHidS(opt.style) && !isHidS(oSt) && (!oR || oR.width > 0 && oR.height > 0));
        if (!hasOpt && !String(m.textContent || '').replace(ZW_RE, '').trim()) continue;
      }
      return true;
    }
    return false;
  }
  const isValidHomeEnter = (doc, box, ev) => Boolean(ev && box && ev.key === 'Enter' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey && !ev.isComposing && ev.keyCode !== 229 && !isCandidateMenuOpen(doc) && (ev.target?.closest?.(ED_SEL) || box.contains?.(ev.target)));
  function writeComposerDraft(doc, box, text) {
    const ed = findComposerEditor(box);
    if (!ed || typeof text !== 'string' || !text) return false;
    const foc = () => {
      try {
        ed.focus?.({
          preventScroll: true
        });
      } catch {
        try {
          ed.focus?.();
        } catch {}
      }
    };
    const sel = end => {
      if (!doc?.createRange || !doc?.getSelection) return;
      try {
        const s = doc.getSelection(),
          r = doc.createRange();
        r.selectNodeContents(ed);
        if (end) r.collapse(false);
        s.removeAllRanges();
        s.addRange(r);
      } catch {}
    };
    foc();
    try {
      const h = root.__agPrismComposerDraftsDom;
      if (isFn(h?.writeEditorPlainText) && h.writeEditorPlainText(root, doc, ed, text)) {
        foc();
        sel(true);
        return true;
      }
    } catch {}
    try {
      const Ev = root.InputEvent || root.Event;
      if (typeof ed.value === 'string') {
        const pr = ed.tagName === 'TEXTAREA' ? root.HTMLTextAreaElement?.prototype : root.HTMLInputElement?.prototype,
          sv = pr ? Object.getOwnPropertyDescriptor(pr, 'value')?.set : null;
        if (sv) sv.call(ed, text);else ed.value = text;
        if (Ev) ed.dispatchEvent?.(new Ev('input', {
          bubbles: true,
          data: text,
          inputType: 'insertText'
        }));
        return true;
      }
      let ok = false;
      sel(false);
      try {
        const DT = root.DataTransfer,
          CEv = root.ClipboardEvent;
        if (DT && CEv && isFn(ed.dispatchEvent)) {
          const dt = new DT();
          dt.setData?.('text/plain', text);
          const ev = new CEv('paste', {
            bubbles: true,
            cancelable: true,
            clipboardData: dt
          });
          ed.dispatchEvent(ev);
          if (readComposerText(box).includes(text.trim()) || ev.defaultPrevented) ok = true;
        }
      } catch {}
      if (!ok && isFn(doc?.execCommand)) {
        try {
          sel(false);
          ok = Boolean(doc.execCommand('insertText', false, text));
        } catch {}
      }
      if (!ok) {
        ed.textContent = text;
        if (Ev) ed.dispatchEvent?.(new Ev('input', {
          bubbles: true,
          data: text,
          inputType: 'insertReplacementText'
        }));
      }
      sel(true);
      return true;
    } catch {
      return false;
    }
  }
  const {
    attachMagnetic6px,
    createInspirationRowController,
    createGlanceRowController,
    createHomeIntroController,
    createHomeRailJellyController,
    createOrbGazeController,
    createVelvetAssetLoader,
    createIdleTheaterController,
    fillRuler,
    createClockController
  } = root.__agPrismBorealisModules.createHomeInteractionsUnit({
    root,
    mods,
    hh,
    SVG_NS,
    OWNED,
    fin,
    isFn,
    sa,
    ga,
    ra,
    sp,
    rect,
    clamp,
    pnow,
    rAF,
    cAF,
    fx,
    addAll,
    mkNode,
    isOff,
    clearT,
    setT,
    hasR,
    ap,
    ORB_RETRY_MS,
    VELVET_FALLBACK_B64,
    readWsCtx,
    buildSparks,
    INSPIRATION_BUBBLES,
    readClockPrefs,
    writeClockShape,
    writeClockMode,
    findComposerEditor,
    readComposerText
  });
  const WS_TRIG_SEL = '[data-testid*="project-selector"],[data-testid*="workspace-selector"],[data-testid*="branch-selector"]';
  const WS_ITEM_SEL = 'button,[role="combobox"],select,[data-testid*="project-selector"],[data-testid*="workspace"],[data-testid*="branch"]';
  const HOL_SEL = '[data-testid^="holiday-"],[data-testid^="banked-reset"]';
  const RAIL_KEEP_SEL = Ts('app-logo-menu-trigger', 'app-icon-new-conversation-button', 'sidebar-toggle', 'toggle-sidebar-button');
  const RAIL_HIDE_SEL = `[data-ag-br-nav-btn="1"],${Ts('nav-back-button', 'nav-forward-button', 'sidebar-search-button', 'conversation-filter-button')}`;
  const RIGHT_GUARD_SEL = `${Ts('toggle-aux-sidebar', 'ag-prism-dock-trigger', 'titlebar-more-actions', 'toggle-overview-panel', 'toggle-maximize-pane', 'side-question-toolbar-button')},#ag-prism-theme-toggle,${Ts('conversation-list-sidebar', 'new-conversation-button')},${T('settings-button')},${T('open-settings-button')},${T('borealis-settings-trigger')}`;
  const TOP_CHROME_SEL = `${Ts('title-menu-bar', 'pane-titlebar-toolbar')},.agy-titlebar,div.shrink-0[style*="height: 46px"],${T('sidebar-split')} > div:first-child`;
  const RAIL_HIDE_LBL = /^(?:后退|前进|返回|back|forward|search|搜索|查找|筛选)/i,
    B_SEL = 'button,a,[role="button"]',
    A_GR = 'data-ag-br-home-greeting-wrap',
    A_WS = 'data-ag-br-home-ws-bar',
    A_RT = 'data-ag-br-home-rail-top',
    A_SH = 'data-ag-br-home-composer-shell',
    A_HD = 'data-ag-br-home-hide';
  const setIf = (el, a, v = '1') => {
      if (el && ga(el, a) !== v) sa(el, a, v);
    },
    isBtnHide = b => b.matches?.(RAIL_HIDE_SEL) || RAIL_HIDE_LBL.test(`${ga(b, 'aria-label')} ${ga(b, 'title')}`.trim()),
    isHol = n => Boolean(n?.matches?.(HOL_SEL) || qs(n, HOL_SEL)),
    isWS = n => !isHol(n) && (n.matches?.(WS_ITEM_SEL) || qs(n, WS_ITEM_SEL));
  function syncRailWidth(doc, ui, rw) {
    const h = doc?.documentElement;
    if (!h || !ui) return;
    const col = ga(h, 'data-ag-borealis-sidebar-collapsed') === '1' || ga(h, 'data-ag-cs-sidebar-collapsed') === '1',
      nw = rw >= 40 ? Math.round(rw) : col ? 56 : 0;
    if (ui.railTop) {
      if (ui.railW !== nw) {
        sp(ui.railTop, '--ag-br-home-rail-w', `${nw}px`);
        ui.railW = nw;
      }
      if (nw >= 40) setIf(ui.railTop, A_RT);else ra(ui.railTop, A_RT);
    }
  }
  function syncAttrSet(prev, nextSet, attr) {
    for (const n of prev || []) if (!nextSet.has(n)) ra(n, attr);
    for (const n of nextSet) setIf(n, attr);
    return Array.from(nextSet);
  }
  function clearHomeAuxDom(ui) {
    if (!ui) return;
    ra(ui.greetWrap, A_GR);
    ra(ui.wsBar, A_WS);
    ra(ui.railTop, A_RT);
    const rs = ui.railTop?.style;
    if (ui.railW != null && isFn(rs?.removeProperty)) rs.removeProperty('--ag-br-home-rail-w');
    for (const n of ui.shells || []) ra(n, A_SH);
    for (const n of ui.homeHidden || []) ra(n, A_HD);
    ui.shells = [];
    ui.homeHidden = [];
    ui.railTop = null;
    ui.railW = null;
  }
  function tagHomeAuxDom(doc, homeEl, ui, railWidth) {
    if (!homeEl || !ui) return;
    ui.doc = doc;
    const rail = qs(doc, `${T('sidebar-split')} > div:first-child`),
      rw = railWidth ?? rect(rail)?.width ?? 0,
      nSh = new Set(),
      nHd = new Set(),
      ib = qs(homeEl, T('agent-input-box'));
    const card = qs(homeEl, '.surface-composer-card') || qs(ib, '.surface-composer-card'),
      anc = card || ib,
      gr = qs(homeEl, T('home-greeting'));
    if (gr && anc) {
      let w = gr,
        p;
      while ((p = par(w)) && p !== homeEl && !has(p, anc)) w = p;
      if (ui.greetWrap && ui.greetWrap !== w) ra(ui.greetWrap, A_GR);
      setIf(w, A_GR);
      ui.greetWrap = w;
    }
    let wsBar = null,
      cur = anc;
    for (let d = 0; cur && cur !== homeEl && d < 8; d += 1) {
      if (cur !== card && cur !== ui.stage && par(cur) !== homeEl) nSh.add(cur);
      if (!wsBar) for (let s = cur.previousElementSibling; s; s = s.previousElementSibling) {
        if (s === ui.stage || s === ui.greetWrap || s.classList?.contains?.('ag-cs-home-panel-seat') || qs(s, `${Ts('home-greeting', 'agent-input-box')},.surface-composer-card`)) continue;
        if (isWS(s)) {
          wsBar = s;
          break;
        }
      }
      cur = par(cur);
    }
    if (!wsBar) {
      const tr = qs(homeEl, WS_TRIG_SEL);
      if (tr && !tr.closest?.(`.agy-composer-footer,${T('input-box-bottom-toolbar')}`)) {
        let row = par(tr) || tr;
        for (let h = 0, p; h < 3 && (p = par(row)) && p !== homeEl && p !== card && p !== ib && par(p) !== homeEl && !qs(p, ED_SEL); h += 1) row = p;
        if (row && row !== homeEl && row !== card && !qs(row, ED_SEL)) wsBar = row;
      }
    }
    if (!wsBar) for (const host of [card, ib]) {
      for (const k of host?.children || []) {
        if (k === card || qs(k, ED_SEL)) break;
        if (!k.classList?.contains?.('agy-composer-footer') && ga(k, 'data-testid') !== 'input-box-bottom-toolbar' && isWS(k)) {
          wsBar = k;
          break;
        }
      }
      if (wsBar) break;
    }
    if (ui.wsBar && ui.wsBar !== wsBar) ra(ui.wsBar, A_WS);
    if (wsBar) {
      nSh.delete(wsBar);
      setIf(wsBar, A_WS);
      ui.wsBar = wsBar;
    } else ui.wsBar = null;
    ui.shells = syncAttrSet(ui.shells, nSh, A_SH);
    const list = qs(doc, T('conversation-list-sidebar')),
      nav = qs(doc, T('sidebar-navigation-items')),
      m = (el, s) => Boolean(el?.matches?.(s)),
      g = (el, s) => Boolean(m(el, s) || el?.closest?.(s)),
      skip = el => !el || g(el, RAIL_KEEP_SEL) || g(el, RIGHT_GUARD_SEL) || has(list, el) || has(nav, el) || has(homeEl, el),
      addH = el => {
        if (el && !g(el, RAIL_KEEP_SEL) && !g(el, RIGHT_GUARD_SEL)) nHd.add(el);
      };
    const brand = qs(doc, Ts('app-logo-menu-trigger', 'app-icon-new-conversation-button')),
      toggle = Array.from(qsa(doc, Ts('sidebar-toggle', 'toggle-sidebar-button'))).find(b => !b.closest?.('[data-side-panel-body],[data-testid="aux-pane-split"],[data-testid="overview-panel"]')) || null;
    let topRow = null,
      lca = par(toggle || brand);
    if (brand && toggle) while (lca && lca !== doc.body && lca !== doc.documentElement && !has(lca, brand)) lca = par(lca);
    if (lca && lca !== doc.body && lca !== doc.documentElement) {
      if (!qs(lca, RIGHT_GUARD_SEL) && !m(lca, `${T('sidebar-split')},.agy-home`)) {
        let cl = lca;
        for (let h = 0, p; h < 3 && (p = par(cl)) && p !== doc.body && p !== rail; h += 1) {
          if (qs(p, RIGHT_GUARD_SEL) || m(p, `${T('sidebar-split')},.agy-home`) || qsa(p, 'button').length > 8) break;
          cl = p;
        }
        for (const b of qsa(cl, B_SEL)) if (b !== brand && b !== toggle && !skip(b) && !has(b, brand) && !has(b, toggle) && !has(brand, b) && !has(toggle, b)) addH(b);
        for (const h of cl === lca ? [lca] : [lca, cl]) for (const ch of h.children || []) {
          if (ch === brand || ch === toggle || ch === lca || has(ch, brand) || has(ch, toggle)) continue;
          const bs = Array.from(qsa(ch, B_SEL));
          if (bs.length && bs.every(x => nHd.has(x))) addH(ch);
        }
        topRow = lca;
      } else {
        const maxL = Math.max(320, rw > 140 ? rw + 64 : 320);
        for (const b of qsa(lca, 'button')) if (b !== brand && b !== toggle && !skip(b)) {
          if (isBtnHide(b)) {
            addH(b);
            continue;
          }
          const r = rect(b);
          if (r && r.width > 0 && r.left < maxL) addH(b);
        }
      }
    }
    for (const el of qsa(doc, RAIL_HIDE_SEL)) if (!skip(el)) addH(el);
    for (const bar of qsa(doc, TOP_CHROME_SEL)) for (const b of qsa(bar, 'button')) if (b !== brand && b !== toggle && !skip(b) && isBtnHide(b)) addH(b);
    ui.homeHidden = syncAttrSet(ui.homeHidden, nHd, A_HD);
    if (ui.railTop !== topRow) {
      if (ui.railTop) ra(ui.railTop, A_RT);
      ui.railTop?.style?.removeProperty?.('--ag-br-home-rail-w');
      ui.railW = null;
      ui.railTop = topRow;
    }
    syncRailWidth(doc, ui, rw);
  }
  const SEND_SEL = `${Ts('send-button', 'input-send-button', 'borealis-action-orb')},.ag-br-orb-btn,.ag-br-action-orb-btn,button[type="submit"]`;
  const QUICK_SEL = 'prompt-card starter quick-start suggestion-card example-prompt template-card'.split(' ').map(k => `[data-testid*="${k}"]`).join(',');
  const PROPS_UI_SEL = `button,a,input,select,[role="combobox"],[contenteditable="true"],.ag-br-home-bar,.ag-br-clock,.ag-br-glance-row,.ag-br-home-orb-slot,.ag-br-inspire-row,.hv4-island-stack,.surface-composer,${T('agent-input-box')},[${A_WS}="1"]`;
  const HOME_ATTRS = ['data-ag-br-home-ready', 'data-island-open', 'data-retreating', 'data-prop-hover', 'data-prop-dragging', 'data-composer-focused'];
  function isHomeVis(el) {
    if (!el || el.isConnected === false || el.hidden || isHidS(el.style) || ga(el, 'aria-hidden') === 'true') return false;
    for (let p = el.parentElement, d = 0; p && d < 6; p = p.parentElement, d += 1) if (p.hidden || isHidS(p.style) || ga(p, 'aria-hidden') === 'true' || ga(p, 'data-state') === 'closed') return false;
    return true;
  }
  mods.homeTheater = {
    DEFAULT_SUBTITLE,
    FOCUS_SUBTITLE,
    USAGE_CACHE_KEY,
    ORB_RETRY_MS,
    PROP_HINTS,
    INSPIRATION_BUBBLES,
    SKIN_SW,
    SKIN_META,
    WS_TRIG_SEL,
    SEND_SEL,
    QUICK_SEL,
    PROPS_UI_SEL,
    HOME_ATTRS,
    isHomeVis,
    peekOwn,
    velvetFallbackUrl,
    resolveWhipTintRgb,
    readClockPrefs,
    writeClockShape,
    writeClockMode,
    readSavedSkin,
    writeSavedSkin,
    readCachedUsage,
    writeCachedUsage,
    findComposerEditor,
    readComposerText,
    hasComposerPayload,
    readComposerState,
    isCandidateMenuOpen,
    isValidHomeEnter,
    writeComposerDraft,
    attachMagnetic6px,
    fillRuler,
    syncRailWidth,
    tagHomeAuxDom,
    clearHomeAuxDom,
    createInspirationRowController,
    createGlanceRowController,
    createHomeIntroController,
    createHomeRailJellyController,
    createOrbGazeController,
    createClockController,
    createVelvetAssetLoader,
    createIdleTheaterController
  };
})(typeof window !== 'undefined' ? window : globalThis);

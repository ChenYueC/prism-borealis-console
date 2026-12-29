(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const SVG_NS = 'http://www.w3.org/2000/svg',
    OW = 'data-ag-prism-theme-pack-owned',
    HO = 'data-ag-owned',
    HS = 'data-ag-br-orig-icon-hidden';
  const OEX = `[${HO}="1"]:not(#ag-prism-theme-toggle)`,
    OA = `[${OW}="1"],${OEX}`;
  const PRE = 'button,svg,a,[role="button"],[role="menuitem"],[role="tab"],[data-testid]';
  const SWAPPED = 'data-ag-br-icon-swapped',
    LEAD_SWAPPED = 'data-ag-br-icon-lead',
    BRAND_SWAPPED = 'data-ag-br-brand-swapped',
    NAV_BTN = 'data-ag-br-nav-btn';
  const KS = 'data-ag-br-kit-svg',
    ICON_WRAP = 'data-ag-br-icon-wrap',
    AL = 'aria-label',
    TTL = 'title',
    TID = 'data-testid';
  const NSH = 'data-ag-br-native-send-hidden',
    SAV = 'data-ag-br-settings-avatar';
  const T = s => `[data-testid="${s}"]`,
    Ts = (...a) => a.map(T).join(',');
  const BRAND_SEL = Ts('app-logo-menu-trigger', 'app-icon-new-conversation-button'),
    AUX_SB_EXCL = '[data-side-panel-body],[data-testid="aux-pane-split"],[data-testid="overview-panel"]';
  const MAT_VB = '0 -960 960 960',
    CV_SC = Ts('conversation-view', 'subagent-tab-conversation', 'side-question-tab-conversation'),
    TN_S = Ts('assistant-message', 'turn-container'),
    AVP = T('autoscroll-viewport'),
    SK_SVG = `.ag-br-kit-icon,.ag-br-settings-caret,.ag-br-mp-trig-icon,${OA}`;
  const DOC_EX = `[data-ag-br-tool-capsule="1"],.ag-br-tool-icon,.ag-br-swarm-glyph,${Ts('thinking-collapsible-trigger', 'worked-for-collapsible', 'tool-group-collapsible')}`;
  const EX_SEL = `${Ts('app-logo-menu-trigger', 'borealis-action-orb', 'send-button', 'input-cancel-button', 'stop-button')},.ag-br-orb-btn,.ag-br-orb-slot,.ag-br-action-orb-slot,.ag-br-orb-wrap,[${NSH}="1"],[${SAV}="1"],[data-ag-br-settings-profile="1"],.ag-br-acc-hero,.ag-pe-ear,.ag-br-qs-popover,${OA}`;
  const p = 'p',
    c = 'c',
    r = 'r',
    l = 'l',
    CC = 'currentColor',
    D_FLD = 'M3.6 7.4C3.6 5.9 4.8 4.8 6.2 4.8H9.4C10.1 4.8 10.7 5.1 11.1 5.6L12.1 6.8H17.8C19.2 6.8 20.4 7.9 20.4 9.4V16.6C20.4 18.1 19.2 19.2 17.8 19.2H6.2C4.8 19.2 3.6 18.1 3.6 16.6V7.4Z',
    D_MSG = 'M4.2 6.8C4.2 5.2 5.4 4 7 4H17C18.6 4 19.8 5.2 19.8 6.8V14.4C19.8 16 18.6 17.2 17 17.2H9.4L5.2 20.2V17.2H7C5.4 17.2 4.2 16 4.2 14.4V6.8Z',
    D_CLD = 'M7 15.4H17.1C19.3 15.4 21 13.7 21 11.7C21 9.8 19.6 8.2 17.7 8C17.1 5.2 14.6 3.3 11.6 3.3C8.6 3.3 6.2 5.3 5.6 8C4 8.6 3 10 3 11.7C3 13.8 4.8 15.4 7 15.4Z';
  const REST_PLATE_OV = {
    sidebar: [['r', 4.2, 5.2, 5, 13.6, 2.2]],
    'folder-arrow': [0],
    'cloud-proj': [0],
    'remote-proj': [0],
    'ssh-proj': [0],
    filter: [0],
    bolt: [0],
    sparkle: [0],
    'prism-gem': [0],
    'ask-bubble': [0],
    copy: [0],
    mic: [0],
    'git-branch': [0, 1, 2],
    sliders: [1, 2],
    share: [0, 1, 2],
    settings: [['c', 12, 12, 6]]
  };
  const plTf = (x, y, s) => `translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`;
  const ENGINE_PLATE_TF = {
    sidebar: plTf(12, 12, 0.84),
    'prism-dock': plTf(12, 12, 0.84),
    'new-chat': plTf(10.5, 11.4, 0.76),
    'theme-polarity': plTf(12, 12, 0.76),
    copy: plTf(9.5, 9.5, 0.82)
  };
  const {
    DUAL_GLYPHS,
    STATIC_SPECS
  } = root.__agPrismBorealisModules.createIconPathsUnit({
    T,
    p,
    c,
    r,
    l,
    D_FLD,
    D_MSG,
    D_CLD
  });
  const ST_SEL = STATIC_SPECS.map(s => s[0]).join(',');
  const isFn = v => typeof v === 'function',
    ok = fn => {
      try {
        return fn();
      } catch {
        return null;
      }
    };
  const ga = (n, k) => n?.getAttribute?.(k) ?? null,
    g1 = (n, k) => ga(n, k) === '1',
    chN = n => n?.children ? n.children.length : -1,
    pe = n => n?.parentElement,
    pn = n => n?.parentNode,
    ap = (x, y) => x.appendChild(y),
    ins = (x, y, z) => x.insertBefore(y, z);
  const sa = (n, k, v) => ok(() => n?.setAttribute?.(k, String(v))),
    ra = (n, k) => ok(() => n?.removeAttribute?.(k));
  const qs = (n, s) => ok(() => n?.querySelector?.(s)) || null,
    qsa = (n, s) => ok(() => n?.querySelectorAll?.(s)) || [],
    mt = (n, s) => Boolean(ok(() => n?.matches?.(s)));
  const cl = (n, s) => ok(() => n?.closest?.(s)) || null,
    rm = n => ok(() => n?.remove?.()),
    dead = n => !n || n.isConnected === false;
  const sp = (n, k, v, pr) => ok(() => v == null ? n?.style?.removeProperty?.(k) : n?.style?.setProperty?.(k, v, pr));
  const qSc = (sc, sel) => {
    if (!sc || !sel) return [];
    const o = [...qsa(sc, sel)];
    if (sc.nodeType === 1 && mt(sc, sel)) o.unshift(sc);
    return o;
  };
  const mkSvg = (doc, tag, a) => {
    const n = isFn(doc.createElementNS) ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
    for (const [k, v] of Object.entries(a)) if (v !== undefined) sa(n, k, v);
    return n;
  };
  const ST_CAP = {
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  };
  function addP(doc, svg, list, isF, isS, ref) {
    for (const raw of list) {
      const it = typeof raw === 'number' ? ref[raw] : typeof raw[0] === 'number' ? [ref[raw[0]][0], ref[raw[0]][1], raw[1]] : raw;
      if (!it) continue;
      const t = it[0],
        sw = t === p ? it[2] : t === c ? it[5] : 0;
      const b = isF ? sw && (t === p || t === c) ? {
        fill: 'none',
        stroke: CC,
        'stroke-width': sw,
        ...ST_CAP
      } : t === l ? {
        stroke: CC,
        'stroke-width': 2.1,
        'stroke-linecap': 'round'
      } : {
        fill: CC,
        stroke: 'none'
      } : t === c && it[4] ? {
        fill: CC,
        stroke: 'none'
      } : {
        class: 'micro-stroke'
      };
      if (isS) {
        b.opacity = '0.28';
        b.class = 'micro-soft';
      }
      const a = t === p ? {
        ...b,
        d: it[1]
      } : t === c ? {
        ...b,
        cx: it[1],
        cy: it[2],
        r: it[3]
      } : t === r ? {
        ...b,
        x: it[1],
        y: it[2],
        width: it[3],
        height: it[4],
        rx: it[5],
        ...(it[6] ? {
          transform: it[6]
        } : {})
      } : {
        ...b,
        x1: it[1],
        y1: it[2],
        x2: it[3],
        y2: it[4]
      };
      ap(svg, mkSvg(doc, t === p ? 'path' : t === c ? 'circle' : t === r ? 'rect' : 'line', a));
    }
  }
  function addRP(doc, oSvg, key, spec) {
    const list = REST_PLATE_OV[key] || spec[1];
    if (!list || !list.length) return;
    const g = mkSvg(doc, 'g', {
      class: 'v4-micro-plate',
      opacity: '0.22'
    });
    let cnt = 0;
    for (const raw of list) {
      const it = typeof raw === 'number' ? spec[0][raw] : typeof raw[0] === 'number' ? null : raw;
      if (!it) continue;
      const t = it[0],
        sw = t === p ? it[2] : t === c ? it[5] : 0;
      if (sw || t === l) continue;
      let a = null;
      if (t === p) a = {
        fill: CC,
        stroke: 'none',
        d: it[1]
      };else if (t === c) {
        const rad = it[3] > 5 ? +(it[3] - 1.45).toFixed(2) : it[3] > 2.6 ? +(it[3] - 0.35).toFixed(2) : +Math.max(1.15, it[3] - 0.5).toFixed(2);
        a = {
          fill: CC,
          stroke: 'none',
          cx: it[1],
          cy: it[2],
          r: rad
        };
      } else if (t === r) {
        const d = Math.min(1.2, it[3] * 0.16, it[4] * 0.16);
        a = {
          fill: CC,
          stroke: 'none',
          x: +(it[1] + d).toFixed(2),
          y: +(it[2] + d).toFixed(2),
          width: +(it[3] - 2 * d).toFixed(2),
          height: +(it[4] - 2 * d).toFixed(2),
          rx: +Math.max(0.8, (it[5] || 0) - d * 0.65).toFixed(2),
          ...(it[6] ? {
            transform: it[6]
          } : {})
        };
      }
      if (a) {
        ap(g, mkSvg(doc, t === p ? 'path' : t === c ? 'circle' : 'rect', a));
        cnt += 1;
      }
    }
    if (cnt) ap(oSvg, g);
  }
  function mkDual(doc, key, size) {
    const spec = DUAL_GLYPHS[key];
    if (!spec) return null;
    const sz = size || 15,
      w = doc.createElement('span');
    w.className = 'v4-micro-dual';
    sa(w, 'data-micro-dual', key);
    sa(w, 'aria-hidden', 'true');
    if (w.style) {
      w.style.width = `${sz}px`;
      w.style.height = `${sz}px`;
    }
    const mkL = (cls, st, sw) => mkSvg(doc, 'svg', {
      width: sz,
      height: sz,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: st,
      ...(sw ? {
        'stroke-width': sw
      } : {}),
      ...ST_CAP,
      'aria-hidden': 'true',
      class: `v4-micro-layer ${cls}`,
      [KS]: '1'
    });
    const o = mkL('is-outline', CC, 1.75),
      f = mkL('is-filled', 'none');
    addRP(doc, o, key, spec);
    addP(doc, o, spec[0], false, false, spec[0]);
    addP(doc, f, spec[1], true, true, spec[0]);
    addP(doc, f, spec[2], true, false, spec[0]);
    ap(w, o);
    ap(w, f);
    return w;
  }
  const tagK = n => {
    if (!n) return;
    if (String(n.tagName || '').toLowerCase() === 'svg') sa(n, KS, '1');
    for (const s of qsa(n, 'svg')) sa(s, KS, '1');
  };
  const btnSig = el => {
    const ps = [ga(el, TID), ga(el, AL), ga(el, TTL), el?.textContent?.slice?.(0, 48)];
    for (const s of qsa(el, 'svg')) if (!g1(s, KS)) ps.push(ga(s, 'class') || String(s.className || ''));
    return ps.filter(Boolean).join(' ').toLowerCase();
  };
  const mTab = (el, tab) => {
    const s = btnSig(el);
    for (const x of tab) if (x[0].test(s)) return x[1];
    return null;
  };
  const mkRx = (str, tup) => str.split(';').map(s => {
    const i = s.lastIndexOf('|'),
      k = s.slice(i + 1);
    return [new RegExp(s.slice(0, i), 'i'), tup ? [Number(k[0]), k.slice(2)] : k];
  });
  const ACT_TAB = mkRx('copied|已复制|lucide-check\\b|0:check;copy|复制|lucide-copy|lucide-clipboard|1:copy;fork|branch|分支|派生|lucide-git-branch|lucide-git-fork|0:git-branch;split|分屏|拆分|lucide-columns|lucide-panel-left|0:split-pane;unpin|取消置顶|lucide-pin-off|0:pin-off;pin.*(?:project|workspace|folder)|置顶.*(?:项目|工作区)|0:folder-pin;\\bpin\\b|置顶|lucide-pin|0:pin;mark.*(?:unread|read)|unread|\\b已读\\b|\\b未读\\b|0:mail-unread;unarchive|取消归档|restore|还原|0:history;archive|归档|封存|lucide-archive|0:archive;\\bstop\\b|interrupt|abort|停止|终止|取消运行|lucide-square|lucide-octagon|0:stop-circle;download|export|下载|导出|lucide-download|0:download;share|分享|lucide-share|0:share;thumbs?-?up|good|upvote|\\blike\\b|好评|点赞|赞|0:thumb-up;thumbs?-?down|bad|downvote|dislike|差评|点踩|踩|0:thumb-down;retry|regenerate|重试|重新生成|lucide-refresh|lucide-rotate|0:refresh;revert|undo|回退|撤回|lucide-undo|lucide-history|1:history;rename|edit|重命名|编辑|lucide-pencil|lucide-pen|0:pencil;delete|remove|trash|删除|移除|lucide-trash|0:trash;more|menu|更多|lucide-ellipsis|lucide-more|0:more-h', 1);
  const MENU_TAB = [...ACT_TAB, ...mkRx('reveal|explorer|finder|file.?manager|文件资源管理器|资源管理器|访达|在.*中显示|打开.*文件夹|0:folder;btw|追问|旁路|0:ask-bubble;new.*(?:partition|group|section|folder)|新建分区|创建分区|0:folder-plus;move.*up|上移|0:arrow-up;move.*down|下移|0:arrow-down;move.*to|移至|移动到|0:folder;open.*(?:new|window|tab)|新窗口|新标签|0:expand;setting|pref|设置|配置|偏好|0:settings;close|关闭|0:close-x', 1)];
  const OV_TAB = mkRx('review|diff|change|审查|变更|diff;file|explorer|文件|folder;term|shell|终端|terminal;browser|web|浏览器|globe;question|ask|旁路提问|提问|ask-bubble;plugin|mcp|插件|plugins;artifact|产物|工件|layers;goal|task|目标|target');
  const NAV_TAB = mkRx('account|profile|账户|帳戶|账号|帳號|user;appearance|theme|外观|外觀|主题|palette;general|常规|常規|通用|sliders;application|\\bapp\\b|应用|應用|app-grid;shortcut|keybind|hotkey|快捷键|快捷鍵|keyboard;notif|通知|bell;model|模型|cpu;env|environment|runtime|环境|環境|env-box;browser|浏览器|瀏覽器|globe;project|workspace|项目|項目|工作区|workspace-box;conversation|chat|session|会话|會話|对话|message-square;feedback|反馈|反饋|bug|report|feedback;editor|编辑器|編輯器|code;privacy|security|perm|隐私|安全|权限|shield;plugin|mcp|ext|插件|plugins;agent|swarm|代理|sparkle;voice|audio|语音|語音|mic;billing|plan|usage|quota|配额|账单|订阅|bolt;import|导入|匯入|download;help|about|support|帮助|关于|help-circle');
  const NAV_SCREENS = Object.freeze({
    general: 'sliders',
    projects: 'workspace-box',
    agents: 'sparkle',
    environments: 'env-box',
    agentaccess: 'shield',
    app: 'app-grid',
    appearance: 'palette',
    shortcuts: 'keyboard',
    notifications: 'bell',
    models: 'cpu',
    usage: 'bolt',
    credentials: 'shield',
    customizations: 'sliders',
    browser: 'globe',
    developer: 'code',
    running: 'bolt',
    'jetski chat': 'message-square',
    'provide feedback': 'feedback',
    conversations: 'message-square',
    account: 'user',
    permissions: 'shield',
    'project general': 'sliders',
    'project folders': 'folder',
    'project agent': 'sparkle',
    plugins: 'plugins',
    voice: 'mic',
    billing: 'bolt',
    import: 'download',
    about: 'help-circle'
  });
  function createIconKitController(doc) {
    let destroyed = false,
      pol = 'dark',
      brandSeq = 1,
      hydratedDoc = false;
    const mBrands = new Map(),
      mIcons = new Map(),
      mNavs = new Set(),
      hidSvgs = new Set(),
      doneEls = new WeakSet(),
      hydratedCvs = new WeakMap();
    const recentScopes = cv => {
      if (!cv?.querySelectorAll) return [cv];
      const tns = qsa(cv, TN_S);
      if (tns.length > 3) return [tns[tns.length - 2], tns[tns.length - 1]];
      const vp = mt(cv, AVP) ? cv : qs(cv, AVP),
        k0 = vp?.firstElementChild?.children,
        kids = k0?.length > 4 ? k0 : vp?.children?.length > 4 ? vp.children : null;
      return kids && !kids[kids.length - 1]?.hasAttribute?.('data-step-index') ? [kids[kids.length - 2], kids[kids.length - 1]] : [cv];
    };
    const isStr = () => ga(doc?.documentElement, 'data-ag-cs-stream-active') === '1' || Boolean((root.__agPrismDomBus || root.__agDomBus)?.isStreaming?.());
    const getKit = () => root.__agPrismBorealisKitEngine || null,
      canM = () => isFn(root.DOMParser) && isFn(doc?.importNode);
    const isEx = h => !h || !!h.hidden || !!cl(h, EX_SEL);
    const mkW = (h, w) => {
      for (let x = pe(w); x && x !== h; x = pe(x)) if (!String(x.textContent || '').trim()) sa(x, ICON_WRAP, '1');
    };
    const mkWrap = (cls, sz, kid) => {
      const w = doc.createElement('span');
      w.className = cls;
      sa(w, OW, '1');
      sa(w, 'aria-hidden', 'true');
      if (sz && w.style) {
        w.style.width = `${sz}px`;
        w.style.height = `${sz}px`;
      }
      ap(w, kid);
      return w;
    };
    const hideS = s => {
      if (!s) return;
      if (!g1(s, HS)) sa(s, HS, '1');
      sp(s, 'display', 'none', 'important');
      sp(s, 'visibility', 'hidden', 'important');
      hidSvgs.add(s);
    };
    const showS = s => {
      ra(s, HS);
      sp(s, 'display', null);
      sp(s, 'visibility', null);
      hidSvgs.delete(s);
    };
    const hideO = (h, one) => {
      if (!isFn(h?.querySelectorAll)) return null;
      for (const n of qsa(h, '.ag-anim-icon')) rm(n);
      if (h.hasAttribute?.('data-ag-cs-icon-injected')) ra(h, 'data-ag-cs-icon-injected');
      let f = null;
      for (const s of qsa(h, 'svg')) {
        if (g1(s, KS) || cl(s, SK_SVG)) continue;
        hideS(s);
        if (!f) f = s;
        if (one) break;
      }
      return f;
    };
    const keepV = w => {
      if (!w) return;
      for (const n of qsa(w, '.ag-anim-icon')) rm(n);
      for (const s of qsa(w, `[${KS}="1"]`)) {
        ra(s, 'data-ag-cs-orig-svg');
        ra(s, 'hidden');
        ok(() => {
          s.hidden = false;
          sp(s, 'display', null);
        });
      }
    };
    const hydPl = (n, k) => {
      const o = qs(n, '.v4-micro-layer.is-outline'),
        f = qs(n, '.v4-micro-layer.is-filled .micro-soft');
      if (!o || !f || qs(o, '.v4-micro-plate') || !isFn(f.cloneNode)) return n;
      const g = ok(() => f.cloneNode(true));
      if (!g) return n;
      sa(g, 'class', 'v4-micro-plate');
      sa(g, 'opacity', '0.22');
      if (ENGINE_PLATE_TF[k]) sa(g, 'transform', ENGINE_PLATE_TF[k]);
      if (k === 'attach') for (const st of qsa(g, '[stroke-width]')) sa(st, 'stroke-width', '3.5');
      if (o.firstChild) ins(o, g, o.firstChild);else ap(o, g);
      return n;
    };
    const mkIc = (isM, k, sz) => {
      const kit = getKit();
      if (isM && canM() && isFn(kit?.createMicroIconDual)) {
        const m = ok(() => kit.createMicroIconDual(k, sz || 16));
        if (m) return hydPl(m, k);
      }
      return DUAL_GLYPHS[k] ? mkDual(doc, k, sz) : isFn(kit?.[k]) ? ok(() => kit[k](sz || 15)) : null;
    };
    const unm = h => {
      const cur = mIcons.get(h);
      if (!cur) return;
      doneEls.delete(h);
      rm(cur.wrap);
      ra(h, cur.mode < 2 ? SWAPPED : LEAD_SWAPPED);
      mIcons.delete(h);
      for (const w of qsa(h, `[${ICON_WRAP}="1"]`)) ra(w, ICON_WRAP);
      for (const s of qsa(h, `[${HS}="1"]`)) showS(s);
    };
    const PROJ_KEYS = new Set(['folder-arrow', 'cloud-proj', 'remote-proj', 'ssh-proj']),
      PROJ_HDR = `${T('project-header')},.ag-prism-part-proj-btn`;
    const pBtn = h => cl(h, PROJ_HDR),
      pAt = n => ga(n, 'data-project-icon') || ga(n, 'data-ag-remote-kind'),
      normNm = v => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const rProj = h => {
      const b = pBtn(h),
        row = b ? cl(b, '.ag-prism-part-project') : null,
        k = String(pAt(b) || pAt(row) || pAt(h) || '').trim().toLowerCase();
      return k === 'cloud' ? 'cloud-proj' : k === 'remote_control' || k === 'remote-control' ? 'remote-proj' : k === 'ssh' ? 'ssh-proj' : 'folder-arrow';
    };
    const sProj = h => {
      const b = pBtn(h);
      if (!b) return;
      const row = cl(b, '.ag-prism-part-project'),
        v = ga(b, 'aria-expanded') === 'true' || ga(b, 'data-state') === 'open' || ga(b, 'data-expanded') === '1' || ga(row, 'data-expanded') === '1' ? '1' : '0';
      if (ga(h, 'data-ag-br-proj-open') !== v) sa(h, 'data-ag-br-proj-open', v);
    };
    const sRail = () => {
      const bs = qsa(doc, '.ag-br-rail-mono-btn');
      if (!bs.length) return;
      const mp = new Map();
      for (const h of qsa(doc, PROJ_HDR)) {
        const k = rProj(h);
        if (k === 'folder-arrow') continue;
        const id = ga(h, 'data-project-id') || ga(cl(h, '[data-project-id]'), 'data-project-id') || ga(cl(h, '[data-sidebar-section-drop-id]'), 'data-sidebar-section-drop-id') || '';
        const nm = normNm((qs(h, `${T('project-header-label')},.ag-prism-part-proj-name`) || h)?.textContent);
        if (id) mp.set(`i:${id}`, k);
        if (nm) mp.set(`n:${nm}`, k);
      }
      for (const b of bs) {
        const id = ga(b, 'data-project-id') || '',
          nm = normNm(ga(b, AL));
        const rk = id && mp.get(`i:${id}`) || nm && mp.get(`n:${nm}`) || '',
          cur = ga(b, 'data-ag-br-rail-proj') || '';
        if (rk === cur) continue;
        rm(qs(b, '.ag-br-rail-proj-wrap'));
        const orig = qs(b, `[${HS}="1"]`);
        if (!rk) {
          ra(b, 'data-ag-br-rail-proj');
          if (orig) showS(orig);
          continue;
        }
        const svg = orig || qs(b, 'svg'),
          ic = mkDual(doc, rk, 16);
        if (!ic) continue;
        tagK(ic);
        if (svg) hideS(svg);
        const w = mkWrap('ag-br-kit-icon ag-br-rail-proj-wrap', 16, ic);
        if (pn(svg) === b) ins(b, w, svg);else if (b.firstChild) ins(b, w, b.firstChild);else ap(b, w);
        sa(b, 'data-ag-br-rail-proj', rk);
      }
    };
    const isMatDoc = s => {
      if (!s || g1(s, KS) || g1(s, HS) || cl(s, SK_SVG)) return false;
      if (String(ga(s, 'viewBox') || '').trim() !== MAT_VB) return false;
      for (const pt of qsa(s, 'path')) if (/^M330-250H630/.test(String(ga(pt, 'd') || '').trim())) return true;
      return false;
    };
    const leadDocSvg = (row, strictMat) => {
      const sv = [...qsa(row, 'svg')].filter(s => !g1(s, KS) && !g1(s, HS) && !cl(s, SK_SVG));
      const md = sv.find(isMatDoc);
      if (md || strictMat) return md || null;
      for (const s of sv) {
        const sc = String(ga(s, 'class') || s.className || '');
        if (/chevron|arrow/i.test(sc) || row.lastElementChild === s && sv.length > 1) continue;
        return s;
      }
      return null;
    };
    const mnt = (h, isM, key, sz, mode, lbl, tSvg) => {
      mode = mode || 0;
      if (isEx(h)) {
        if (h && mIcons.has(h)) unm(h);
        return;
      }
      if (mode === 1 && !g1(h, NAV_BTN)) {
        sa(h, NAV_BTN, '1');
        mNavs.add(h);
      }
      const isP = PROJ_KEYS.has(key),
        sk = `${isM}:${key}:${sz}`,
        cur = mIcons.get(h),
        cL = chN(h);
      if (cur && pn(cur.wrap) && cur.specKey === sk) {
        if (isP) sProj(h);
        if (pe(cur.wrap) && pe(cur.wrap) !== h && !g1(pe(cur.wrap), ICON_WRAP)) mkW(h, cur.wrap);
        if (cL >= 0 && cur.cL === cL && (!cur.oS || cur.oS.isConnected !== false) && (!tSvg || cur.oS === tSvg)) {
          cur.lbl = lbl;
          cur.par = pe(h);
          return;
        }
        if (mode < 2) sa(h, SWAPPED, '1');
        keepV(cur.wrap);
        const hO = tSvg ? (hideS(tSvg), tSvg) : hideO(h, mode >= 2);
        if (hO) {
          cur.oS = hO;
          if (tSvg && pn(hO) && pn(cur.wrap) !== pn(hO)) ins(pn(hO), cur.wrap, hO);
        }
        mkW(h, cur.wrap);
        cur.cL = chN(h);
        cur.lbl = lbl;
        cur.par = pe(h);
        return;
      }
      if (!cur && mode < 2 && (cl(pe(h), `[${SWAPPED}="1"]`) || qs(h, `[${SWAPPED}="1"]`))) return;
      const first = tSvg ? (hideS(tSvg), tSvg) : hideO(h, mode >= 2) || cur?.oS || null;
      if (mode === 2 && !first) {
        if (cur) unm(h);
        return;
      }
      const ic = mkIc(isM, key, sz);
      if (!ic) {
        if (tSvg) showS(tSvg);
        if (cur) unm(h);
        return;
      }
      tagK(ic);
      if (cur && cur.mode < 2 !== mode < 2) ra(h, cur.mode < 2 ? SWAPPED : LEAD_SWAPPED);
      sa(h, mode < 2 ? SWAPPED : LEAD_SWAPPED, '1');
      if (isP) sProj(h);
      const w = mkWrap(mode === 3 ? 'ag-br-kit-icon ag-br-kit-lead' : 'ag-br-kit-icon', sz, ic);
      if (tSvg && sz === 14 && w.style) w.style.verticalAlign = '-2px';
      if (pn(cur?.wrap)) {
        ins(pn(cur.wrap), w, cur.wrap);
        rm(cur.wrap);
      } else {
        if (cur) rm(cur.wrap);
        if (pn(first)) ins(pn(first), w, first);else if (h.firstChild) ins(h, w, h.firstChild);else ap(h, w);
      }
      mkW(h, w);
      mIcons.set(h, {
        wrap: w,
        specKey: sk,
        mode,
        cL: chN(h),
        oS: first,
        par: pe(h),
        isProj: isP,
        lbl
      });
      if (!isP && key !== 'collapse' && key !== 'expand') doneEls.add(h);
    };
    const sMod = sc => {
      const trs = qSc(sc, T('model-selector-trigger'));
      if (sc === doc || trs.length || qs(sc, 'img[data-testid="model-selector-icon"]')) ok(() => mods.syncModelTriggerIcons?.());
      for (const tr of trs) {
        if (!tr) continue;
        const cur = mIcons.get(tr),
          cL = chN(tr);
        if (cur && pn(cur.wrap) === tr) {
          if (cL >= 0 && cur.cL === cL) continue;
          keepV(cur.wrap);
          cur.cL = cL;
          continue;
        }
        const sv = [...qsa(tr, 'svg')].filter(s => !g1(s, KS) && !cl(s, `.ag-br-mp-trig-icon,.ag-br-kit-icon,${OA}`) && !g1(s, 'data-ag-br-orig-trig-icon'));
        const ch = sv.find(s => /chevron/i.test(String(ga(s, 'class') || s.className || ''))) || sv[sv.length - 1];
        if (!pn(ch)) {
          if (cur) unm(tr);
          continue;
        }
        const ic = mkDual(doc, 'chevron-down', 13);
        if (!ic) continue;
        hideS(ch);
        tagK(ic);
        const w = mkWrap('ag-br-kit-icon ag-br-mp-chev', 13, ic);
        ins(pn(ch), w, ch);
        if (cur) rm(cur.wrap);
        mIcons.set(tr, {
          wrap: w,
          specKey: '0:chevron-down:13',
          mode: 2,
          cL: chN(tr)
        });
      }
    };
    const sBr = sc => {
      const kit = getKit();
      if (!isFn(kit?.createBorealisBrandMark)) return;
      for (const [k, v] of mBrands) if (dead(k) || dead(v.wrap)) {
        rm(v.wrap);
        mBrands.delete(k);
      }
      for (const b of qSc(sc, BRAND_SEL)) {
        if (!b) continue;
        const cur = mBrands.get(b);
        if (cur && pn(cur.wrap) === b && cur.pol === pol) {
          sa(b, BRAND_SWAPPED, '1');
          continue;
        }
        let o = null;
        for (const s of qsa(b, 'svg')) if (!g1(s, KS) && !cl(s, '.ag-br-brand-icon')) {
          o = s;
          break;
        }
        const mk = ok(() => kit.createBorealisBrandMark(pol, 20, `br-sb-${brandSeq++}`));
        if (!mk) continue;
        tagK(mk);
        if (o) hideS(o);
        sa(b, BRAND_SWAPPED, '1');
        const w = mkWrap('ag-br-kit-icon ag-br-brand-icon', 0, mk);
        if (pn(cur?.wrap) === b) {
          ins(b, w, cur.wrap);
          rm(cur.wrap);
        } else {
          if (cur) rm(cur.wrap);
          if (pn(o) === b) ins(b, w, o);else if (b.firstChild) ins(b, w, b.firstChild);else ap(b, w);
        }
        mBrands.set(b, {
          wrap: w,
          pol
        });
      }
    };
    const isF = (h, lbl) => {
      const cur = mIcons.get(h);
      if (!cur || !pn(cur.wrap)) return false;
      const cL = chN(h);
      if (cL < 0 || cur.cL !== cL || lbl !== undefined && cur.lbl !== lbl || h.hidden || cur.par !== pe(h)) return false;
      if (doneEls.has(h)) return true;
      return (!cur.oS || cur.oS.isConnected !== false) && !g1(h, NSH) && !g1(h, SAV);
    };
    const isOwn = n => g1(n, OW) || g1(n, HO) && n.id !== 'ag-prism-theme-toggle';
    const sync = (np, scR) => {
      if (destroyed || !doc?.querySelectorAll) return;
      const prevP = pol;
      pol = np === 'light' ? 'light' : 'dark';
      const sc = isFn(scR?.querySelectorAll) ? scR : doc;
      if (sc !== doc && sc.nodeType === 1 && (isOwn(sc) || cl(sc, OA))) return;
      let hasBtn = true,
        hasSvg = true,
        inCv = false;
      if (sc !== doc && sc.nodeType === 1) {
        const tg = String(sc.tagName || '').toUpperCase();
        hasSvg = tg === 'SVG' || Boolean(qs(sc, 'svg'));
        hasBtn = tg === 'BUTTON' || tg === 'A' || mt(sc, PRE) || Boolean(qs(sc, PRE));
        if (!hasBtn && !hasSvg) return;
        inCv = Boolean(cl(sc, CV_SC));
      }
      if (sc === doc && hydratedDoc && pol === prevP && isStr()) return;
      if (sc === doc) hydratedDoc = true;
      const inSc = sel => sc === doc ? qsa(doc, sel) : sc.nodeType === 1 && (mt(sc, sel) || cl(sc, sel)) ? [sc] : qsa(sc, sel);
      if (sc === doc) {
        for (const [k, v] of mIcons) {
          if (dead(k) || dead(v.wrap)) {
            rm(v.wrap);
            mIcons.delete(k);
          } else if ((k.hidden || pe(k) !== v.par || g1(k, NSH) || g1(k, SAV)) && isEx(k)) unm(k);
        }
        for (const s of [mNavs, hidSvgs]) for (const el of s) if (dead(el)) s.delete(el);
      }
      if (sc === doc || !inCv) sBr(sc);
      for (const raw of qSc(sc, ST_SEL)) {
        if (!raw || isOwn(raw)) continue;
        const cur = mIcons.get(raw);
        if (isF(raw)) {
          if (!cur.isProj) continue;
          const rk = rProj(raw);
          if (cur.specKey === `0:${rk}:17`) {
            sProj(raw);
            continue;
          }
        }
        for (const spc of STATIC_SPECS) {
          if (!mt(raw, spc[0])) continue;
          const tg = String(raw.tagName || '').toUpperCase(),
            h = !(spc[4] || 0) && tg !== 'BUTTON' && tg !== 'A' && tg !== 'SPAN' && qs(raw, 'button') ? qs(raw, 'button') : raw;
          if (spc[2] === 'sidebar' && cl(h, AUX_SB_EXCL)) {
            if (mIcons.has(h)) unm(h);
            break;
          }
          const k = spc[2] === 'folder-arrow' ? rProj(h) : spc[2];
          if (h !== raw && isF(h) && (!mIcons.get(h)?.isProj || mIcons.get(h).specKey === `${spc[1]}:${k}:${spc[3]}`)) break;
          mnt(h, spc[1], k, spc[3], spc[4]);
          break;
        }
      }
      if (!inCv && (sc === doc || qs(sc, '.ag-br-rail-mono-btn') || cl(sc, '.ag-br-rail-monograms') || qs(sc, PROJ_HDR))) sRail();
      const bLbl = (b, ex) => `${ga(b, AL) || ''}|${ga(b, TTL) || ''}|${ga(b, ex) || ''}`;
      for (const b of qSc(sc, T('toggle-maximize-pane'))) {
        const lb = bLbl(b, 'aria-pressed');
        if (isF(b, lb)) continue;
        const mx = /restore|unmax|exit|minimize|还原|退出/.test(btnSig(b)) || ga(b, 'aria-pressed') === 'true';
        mnt(b, mx ? 1 : 0, mx ? 'collapse' : 'expand', 18, 0, lb);
      }
      for (const b of qSc(sc, `.agy-row-actions button,.ag-prism-part-icon-btn,${T('conversation-kebab')},${T('project-header-actions')} button,${T('conversation-row-sidebar')} button,.ag-prism-part-conv-row button,${T('cascade-system-message-toolbar')} button,[data-ag-br-msg-footer="1"] button,${T('user-message-actions')} button`)) {
        if (!b || g1(b, OW) || cl(b, OA)) continue;
        const lb = bLbl(b, TID);
        if (isF(b, lb)) continue;
        const inR = cl(b, `${T('conversation-row-sidebar')},.ag-prism-part-conv-row,${T('project-header-container')}`) && !cl(b, `.agy-row-actions,.ag-prism-part-icon-btn,${T('project-header-actions')},${T('conversation-kebab')}`);
        if (inR && (String(b.textContent || '').trim() || /project-header-icon|collapse|expand|chevron/i.test(lb))) continue;
        const hit = mTab(b, ACT_TAB);
        if (hit) mnt(b, hit[0], hit[1], 16, 0, lb);
      }
      if (hasSvg) for (const os of qSc(sc, 'button svg[viewBox="0 0 252 252"],button svg[viewBox="0 0 512 512"]')) {
        if (!os || g1(os, KS) || g1(os, HS) || cl(os, OA)) continue;
        const b = cl(os, 'button');
        if (!b || isF(b) || !qs(os, '[id*="explorer"],[id*="finder"]')) continue;
        mnt(b, 0, 'folder', 16, 2);
      }
      if (!inCv || qs(sc, '[role="menu"],[role="menuitem"]')) for (const it of qSc(sc, '[role="menu"] [role="menuitem"],[data-base-ui-portal] [role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[data-testid*="context-menu"] [role="menuitem"],.ag-cs-ctx-menu>button,.ag-prism-part-popup-item')) {
        if (!it || cl(it, `${OA},[data-ag-ext-plugin="1"],[data-ag-part-submenu="1"],.ag-prism-part-menu-item`)) continue;
        const lb = `${bLbl(it, TID)}|${String(it.textContent || '').trim().slice(0, 48)}`;
        if (isF(it, lb)) continue;
        const sv = [...qsa(it, 'svg')].filter(s => !g1(s, KS) && !cl(s, SK_SVG));
        const isC = mt(it, '.ag-cs-ctx-menu>button,.ag-prism-part-popup-item');
        if (!sv.length && !isC) continue;
        if (sv.length === 1) {
          const c0 = String(ga(sv[0], 'class') || sv[0].className || '');
          if (/chevron/i.test(c0) || ga(sv[0], 'width') === '14' && it.lastElementChild === sv[0]) continue;
        }
        const hit = mTab(it, MENU_TAB);
        if (hit) mnt(it, hit[0], hit[1], 18, sv.length ? 2 : 3, lb);
      }
      const strNow = isStr();
      for (const cv of inSc(CV_SC)) {
        const rootCv = cl(cv, CV_SC) || cv,
          cvSig = ga(rootCv, 'data-cascade-id') || '',
          isWide = mt(cv, CV_SC) || mt(cv, AVP);
        const narrow = strNow && pol === prevP && isWide && hydratedCvs.get(rootCv) === cvSig;
        if (isWide && !narrow) hydratedCvs.set(rootCv, cvSig);
        for (const curCv of narrow ? recentScopes(cv) : [cv]) {
          for (const b of qSc(curCv, 'pre button,.code-block button,.agy-code-block button,button[data-testid*="copy" i]')) {
            if (!b) continue;
            const lb = bLbl(b, TID);
            if (isF(b, lb) || cl(b, OA)) continue;
            const hit = mTab(b, ACT_TAB);
            if (hit && (hit[1] === 'copy' || hit[1] === 'check')) mnt(b, hit[0], hit[1], 16, 0, lb);
          }
          if (hasSvg) for (const s of qSc(curCv, `svg[viewBox="${MAT_VB}"]`)) {
            if (!isMatDoc(s)) continue;
            const b = cl(s, 'button');
            if (!b || !cl(b, CV_SC) || isEx(b) || cl(b, DOC_EX) || qs(b, DOC_EX)) continue;
            const cur = mIcons.get(b);
            if (cur && cur.oS === s && isF(b)) continue;
            mnt(b, 0, 'file-text', 14, 2, undefined, s);
          }
        }
      }
      sMod(sc);
      if (!inCv) for (const ov of inSc(`${T('overview-panel')},[data-side-panel-body]`)) {
        for (const row of qSc(ov, '[data-testid^="overview-panel-row-"]')) {
          if (!row || isF(row) || cl(row, OA)) continue;
          const k = mTab(row, OV_TAB);
          if (k) mnt(row, 0, k, 17, 2);
        }
        for (const row of qSc(ov, Ts('artifact-row', 'accumulated-item-skill_used'))) {
          if (!row || cl(row, OA)) continue;
          const cur = mIcons.get(row),
            alive = cur && pn(cur.wrap) && (!cur.oS || cur.oS.isConnected !== false);
          if (alive && isF(row) && !leadDocSvg(row, true)) continue;
          const svg = leadDocSvg(row, Boolean(alive));
          if (!svg) continue;
          mnt(row, 0, ga(row, TID) === 'artifact-row' ? 'file-text' : 'sparkle', 15, 2, undefined, svg);
        }
      }
      const sNav = 'div[role="dialog"][data-ag-cs-settings-dlg="1"] [data-ag-cs-settings-nav="1"]',
        sSide = T('settings-sidebar');
      if (!inCv && qs(sc, `div[role="dialog"][data-ag-cs-settings-dlg="1"],${sSide},[data-testid^="settings-nav-item-"]`)) {
        for (const it of qSc(sc, `[data-testid^="settings-nav-item-"],${sNav} button,${sNav} a,${sNav} [role="tab"],${sSide} button`)) {
          if (!it || qs(it, 'img,[data-ag-br-settings-profile="1"]')) {
            if (it && mIcons.has(it)) unm(it);
            continue;
          }
          const tid = String(ga(it, TID) || ''),
            inP = Boolean(cl(it, sNav));
          let key = null;
          if (tid.startsWith('settings-nav-item-')) {
            const rw = tid.slice(18).trim().toLowerCase(),
              hit = NAV_SCREENS[rw] || null,
              grp = pe(pe(it));
            const h2 = cl(it, sSide) && grp?.previousElementSibling ? qs(grp.previousElementSibling, 'h2') : null;
            const uH = Boolean(h2 && /\b(?:projects?|workspaces?|projekte?|projets?|proyectos?|projeler|projetos?)\b|dự án|项目|項目|工作区|工作區|プロジェクト|ワークスペース|프로젝트|작업 공간/i.test(String(h2.textContent || '')));
            key = hit && (!uH || rw === 'conversations') ? hit : null;
          } else if (inP) key = mTab(it, NAV_TAB);else if (mt(it, ST_SEL)) continue;
          if (!key) {
            if (mIcons.has(it)) unm(it);
            continue;
          }
          if (!isF(it)) mnt(it, 0, key, 19, 3);
        }
      }
    };
    const destroy = () => {
      if (destroyed) return;
      destroyed = true;
      for (const [k, v] of mBrands) {
        ra(k, BRAND_SWAPPED);
        rm(v.wrap);
      }
      mBrands.clear();
      for (const k of mIcons.keys()) unm(k);
      for (const el of mNavs) ra(el, NAV_BTN);
      mNavs.clear();
      for (const w of qsa(doc, '.ag-br-rail-proj-wrap')) rm(w);
      for (const b of qsa(doc, '[data-ag-br-rail-proj]')) ra(b, 'data-ag-br-rail-proj');
      for (const s of hidSvgs) showS(s);
      hidSvgs.clear();
    };
    return {
      sync,
      setSuspended() {},
      destroy,
      getDebugState: () => ({
        polarity: pol,
        sculpturalDual: true,
        glyphCount: Object.keys(DUAL_GLYPHS).length,
        mountedBrandCount: mBrands.size,
        mountedIconCount: mIcons.size,
        hiddenNativeSvgCount: hidSvgs.size
      })
    };
  }
  mods.createIconKitController = createIconKitController;
})(typeof window !== 'undefined' ? window : globalThis);

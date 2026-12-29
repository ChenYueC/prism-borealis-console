(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createAccountDataUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const SVG_NS = 'http://www.w3.org/2000/svg',
      OWNED = 'data-ag-prism-theme-pack-owned',
      AH = 'ag-br-ah-';
    const STYLE_ID = 'ag-br-account-hero-css',
      HERO_ID = 'ag-br-account-hero',
      QUOTA_ID = 'ag-br-account-quota';
    const SO_A = 'data-ag-br-signout',
      CD_A = 'data-ag-br-account-card',
      PR_A = 'data-ag-br-settings-profile',
      SP_A = 'data-ag-br-sp-orig',
      HD_A = 'data-ag-br-ah-hide-hd',
      HS_A = 'data-ag-br-ah-host';
    const TW_A = 'data-ag-br-tile-wrap',
      TG_A = 'data-ag-br-tile-group',
      NM_A = 'data-ag-br-nav-mercury',
      PA_A = 'data-ag-br-pane-anim';
    const SHORTCUT_RE = /(?:shortcut|keybind|hotkey|快捷键|快捷鍵)/i;
    const NAV_ACT_SEL = 'button:not([data-ag-br-settings-profile="1"]):is(.bg-sidebar-secondary,.bg-secondary,.bg-accent,[aria-current="page"],[aria-current="true"],[aria-selected="true"],[data-state="active"],[data-active="true"],[data-selected="true"],.is-active,.active,[data-ag-cs-nav-active="1"]),a:is([aria-current="page"],[aria-selected="true"],[data-ag-cs-nav-active="1"]),[role="tab"]:is([aria-selected="true"],[data-state="active"],[data-ag-cs-nav-active="1"])';
    const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    const ACC_RE = /^\s*(?:account|账户|账号|帳戶|帳號|帐户|アカウント|계정|cuenta|compte|konto|hesap|tài\s+khoản|conta)\s*$/i;
    const PAD_CLS_RE = /\b(?:p-[5-8]|pt-[5-8]|py-[5-8])\b/;
    const DOC_TRIG_SEL = '[data-testid="settings-button"],[data-testid="open-settings-button"],[data-testid="borealis-qs-account-card"],[data-testid="borealis-open-full-settings"],[data-testid^="settings-nav-item-"],[data-ag-br-settings-profile="1"],[data-testid="settings-sidebar"] button';
    const SO_RE = /^\s*(sign\s*out|log\s*out|退出登录|退出账号|登出|注销)\s*$/i;
    const PRIV_RE = /(hide\s+name|hide\s+email|name\s+and\s+email|隐藏姓名|隐藏名称|隐藏邮箱|隐私模式)/i;
    const PLAN_RE = /(google\s+ai\s+(?:ultra|pro|standard|enterprise)|google\s+one\s+ai\s+premium|ai\s+ultra|ai\s+pro|team\s+(?:standard|premium)|enterprise|free\s+plan)/i;
    const PLINE_RE = /(?:your\s+plan|current\s+plan|当前方案|订阅方案|我的方案)\s*[:：]\s*([^\n\r]+)/i;
    const PROW_RE = /(your\s+plan|current\s+plan|subscription|当前方案|订阅方案|我的方案|套餐|email|电子邮箱|邮箱)/i;
    const IMG_RE = /^(?:https?:|data:image\/|blob:)/i;
    const TONES = Object.freeze(['#1a73e8', '#0b8043', '#d93025', '#f29900', '#8e24aa', '#00897b']);
    const ID = `#${HERO_ID}`;
    const safe = f => {
      try {
        return f();
      } catch {}
    };
    const ga = (n, k) => safe(() => n?.getAttribute?.(k)) ?? '';
    const sa = (n, k, v) => safe(() => n?.setAttribute?.(k, String(v)));
    const ra = (n, k) => safe(() => n?.removeAttribute?.(k));
    const qs = (n, s) => safe(() => n?.querySelector?.(s)) || null;
    const qsa = (n, s) => {
      const r = safe(() => n?.querySelectorAll?.(s));
      return r ? Array.from(r) : [];
    };
    const mk = (d, t, c, x) => {
      const e = d.createElement(t);
      if (c) e.className = c;
      if (x !== undefined) e.textContent = x;
      return e;
    };
    const mkS = (d, t, a) => {
      const n = typeof d.createElementNS === 'function' ? d.createElementNS(SVG_NS, t) : d.createElement(t);
      if (a) for (const [k, v] of Object.entries(a)) sa(n, k, v);
      return n;
    };
    const isZh = d => {
      const l = String(ga(d?.documentElement, 'data-ag-cs-lang') || d?.documentElement?.lang || '').toLowerCase();
      return l.startsWith('zh') || /[\u4e00-\u9fff]/.test(String(qs(d, '[data-testid="settings-sidebar"], [data-ag-cs-settings-nav="1"]')?.textContent || ''));
    };
    const toneOf = seed => {
      let h = 0;
      const s = String(seed || 'U').toLowerCase();
      for (let i = 0; i < s.length; i += 1) h = h * 31 + s.charCodeAt(i) >>> 0;
      return TONES[h % TONES.length];
    };
    const initOf = (nm, em) => {
      const c = Array.from(String(nm || em || 'U').trim())[0] || 'U';
      return /[a-z]/i.test(c) ? c.toUpperCase() : c;
    };
    const planScore = p => {
      const s = String(p || '').trim();
      if (!s) return 0;
      if (/google\s+ai\s+ultra/i.test(s)) return 100;
      if (/google\s+(?:ai|one)\s+(?:pro|premium|standard|enterprise)/i.test(s)) return 90;
      if (/(?:ai\s+ultra|team\s+premium|enterprise)/i.test(s)) return 80;
      if (/(?:ai\s+pro|team\s+standard)/i.test(s)) return 70;
      if (/ultra/i.test(s)) return 65;
      return /^(?:pro|standard|free|plus|basic)$/i.test(s) ? 25 : 45;
    };
    const bestPlan = (dp, rp) => {
      const c = dp ? [{
        t: dp,
        s: planScore(dp) + 15
      }] : [];
      for (const p of rp || []) c.push({
        t: p,
        s: planScore(p)
      });
      c.sort((a, b) => b.s - a.s);
      return c[0]?.t || '';
    };
    const isOn = e => Boolean(e && (e.checked === true || ga(e, 'aria-checked') === 'true' || ga(e, 'data-state') === 'checked' || typeof e.hasAttribute === 'function' && e.hasAttribute('data-checked') && ga(e, 'data-checked') !== 'false'));
    const findPriv = sc => {
      if (!sc) return {
        found: false,
        checked: false,
        el: null
      };
      for (const sw of qsa(sc, '[role="switch"], input[type="checkbox"]')) {
        const t = [ga(sw, 'aria-label'), ga(sw, 'title'), sw.parentElement?.textContent, sw.parentElement?.parentElement?.textContent].filter(Boolean).join(' ');
        if (PRIV_RE.test(t)) return {
          found: true,
          checked: isOn(sw),
          el: sw
        };
      }
      return {
        found: false,
        checked: false,
        el: null
      };
    };
    const findHost = d => {
      const sc = qs(d, '[data-testid="settings-main-scroller"]');
      const sb = qs(d, '[data-testid="settings-sidebar"], div[role="dialog"][data-ag-cs-settings-dlg="1"] [data-ag-cs-settings-nav="1"]');
      const dl = sc?.closest?.('[role="dialog"]') || sb?.closest?.('[role="dialog"]') || qs(d, 'div[role="dialog"][data-ag-cs-settings-dlg="1"]');
      return {
        dl,
        sb,
        mn: sc || (dl ? qs(dl, '[data-testid="settings-main-scroller"]') || qs(dl, 'main') || qs(dl, 'div.p-6') || (sb ? null : dl) : null)
      };
    };
    const isVis = el => {
      if (!el || el.nodeType !== 1 || el.isConnected === false) return false;
      if (el.closest?.(`[${HD_A}="1"]`)) return true;
      if (el.hidden || el.closest?.('[hidden], [aria-hidden="true"]')) return false;
      if (typeof root.getComputedStyle === 'function') {
        const cs = safe(() => root.getComputedStyle(el));
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
      }
      return true;
    };
    const findSo = sc => sc ? qsa(sc, 'button').find(b => !b.closest?.(ID) && isVis(b) && SO_RE.test(String(b.textContent || ga(b, 'aria-label') || '').trim())) || null : null;
    const headText = el => {
      if (!el) return '';
      let t = '';
      for (const n of Array.from(el.childNodes || [])) {
        if (n.nodeType === 3) t += n.nodeValue || '';else if (n.nodeType === 1 && n.tagName !== 'BUTTON' && n.tagName !== 'SVG') t += n.textContent || '';
      }
      return (t || String(el.textContent || '')).replace(/\s+/g, ' ').trim();
    };
    const findPageHead = mn => {
      if (!mn) return null;
      const ok = h => !h.closest?.(ID) && !h.closest?.('.agy-card') && isVis(h);
      const h1 = qsa(mn, 'h1').find(ok);
      if (h1) return h1;
      return qsa(mn, 'h2, [role="heading"]').find(ok) || null;
    };
    function isAccTab(_sb, mn) {
      if (!mn) return false;
      const ph = findPageHead(mn),
        pt = headText(ph);
      const hasBody = Boolean(findSo(mn) && (findPriv(mn).found || PROW_RE.test(String(mn.textContent || ''))));
      if (ph && pt) {
        if (ACC_RE.test(pt)) return hasBody || Boolean(findSo(mn) || findPriv(mn).found || PROW_RE.test(String(mn.textContent || '')));
        return false;
      }
      return hasBody;
    }
    function domPlan(mn) {
      if (!mn) return '';
      for (const el of qsa(mn, 'div, span, p, h3, h4')) {
        if (el.closest?.(ID) || el.children?.length > 2) continue;
        const t = String(el.textContent || '').trim();
        if (!t || t.length > 96) continue;
        const lm = PLINE_RE.exec(t);
        if (lm) {
          const cl = lm[1].replace(/\s*(?:manage|upgrade|管理|升级).*$/i, '').replace(/\s+/g, ' ').trim();
          if (cl) {
            const ex = PLAN_RE.exec(cl);
            return ex ? ex[0].replace(/\s+/g, ' ').trim() : cl.slice(0, 40);
          }
        }
      }
      const pm = PLAN_RE.exec(String(mn.textContent || ''));
      return pm ? pm[0].replace(/\s+/g, ' ').trim() : '';
    }
    function readDom(mn, sb) {
      let email = '',
        name = '',
        av = '',
        plan = domPlan(mn);
      for (const sc of [mn, sb].filter(Boolean)) {
        if (!av) {
          const im = qsa(sc, 'img').find(n => !n.closest?.(ID) && !n.closest?.('.ag-br-sp-av') && IMG_RE.test(String(n.getAttribute?.('src') || n.src || '')));
          if (im) av = String(im.getAttribute?.('src') || im.src || '').trim();
        }
        const raw = String(sc.textContent || '');
        if (!email) {
          const em = EMAIL_RE.exec(raw);
          if (em) email = em[0];
        }
        if (!plan) {
          const pm = PLAN_RE.exec(raw);
          if (pm) plan = pm[0].replace(/\s+/g, ' ').trim();
        }
      }
      if (!name && email) {
        for (const el of sb ? qsa(sb, 'span, div, p') : []) {
          if (el.children?.length) continue;
          const t = String(el.textContent || '').trim();
          if (t && t !== email && !EMAIL_RE.test(t) && t.length <= 40 && el.parentElement?.textContent?.includes(email)) {
            name = t;
            break;
          }
        }
        if (!name) name = email.split('@')[0];
      }
      return {
        name,
        email,
        av,
        plan
      };
    }
    const mkIcon = (d, cls, vb, items) => {
      const s = mkS(d, 'svg', {
        class: cls,
        viewBox: vb,
        'aria-hidden': 'true'
      });
      for (const [t, a] of items) s.appendChild(mkS(d, t, a));
      return s;
    };
    const geoSvg = d => {
      const s = mkS(d, 'svg', {
        class: `${AH}geo`,
        viewBox: '0 0 320 112',
        'aria-hidden': 'true'
      });
      const sh = [['g1', 'rect', {
        class: `${AH}s1`,
        x: 32,
        y: 26,
        width: 26,
        height: 11,
        rx: 5.5
      }], ['g2', 'path', {
        class: `${AH}s2`,
        d: 'M74 62 C75.5 67.2 78.3 70 83.5 71.5 C78.3 73 75.5 75.8 74 81 C72.5 75.8 69.7 73 64.5 71.5 C69.7 70 72.5 67.2 74 62 Z'
      }], ['g3', 'circle', {
        class: `${AH}s3`,
        cx: 92,
        cy: 25,
        r: 5.5
      }], ['g4', 'path', {
        class: `${AH}s4`,
        d: 'M242 18 C245.5 18 247.2 21.4 250 22.6 C252.8 23.8 256.2 23.2 257.4 26.6 C258.6 30 255.8 32.2 255.8 35.6 C255.8 39 258.6 41.2 257.4 44.6 C256.2 48 252.8 47.4 250 48.6 C247.2 49.8 245.5 53.2 242 53.2 C238.5 53.2 236.8 49.8 234 48.6 C231.2 47.4 227.8 48 226.6 44.6 C225.4 41.2 228.2 39 228.2 35.6 C228.2 32.2 225.4 30 226.6 26.6 C227.8 23.2 231.2 23.8 234 22.6 C236.8 21.4 238.5 18 242 18 Z'
      }], ['g5', 'rect', {
        class: `${AH}s5`,
        x: 262,
        y: 66,
        width: 22,
        height: 9.5,
        rx: 4.75
      }], ['g6', 'path', {
        class: `${AH}s6`,
        d: 'M224 72 C225 75.6 226.9 77.5 230.5 78.5 C226.9 79.5 225 81.4 224 85 C223 81.4 221.1 79.5 217.5 78.5 C221.1 77.5 223 75.6 224 72 Z'
      }]];
      for (const [gc, t, a] of sh) {
        const g = mkS(d, 'g', {
          class: `${AH}g ${AH}${gc}`
        });
        g.appendChild(mkS(d, t, a));
        s.appendChild(g);
      }
      return s;
    };
    const maskSvg = (d, c) => mkIcon(d, c || `${AH}mask-ic`, '0 0 24 24', [['path', {
      d: 'M12 3.5L5.5 6.2V11.4C5.5 15.6 8.3 19.2 12 20.5C15.7 19.2 18.5 15.6 18.5 11.4V6.2L12 3.5Z'
    }], ['circle', {
      cx: 12,
      cy: 10.2,
      r: 2.1
    }], ['path', {
      d: 'M8.8 15.4C9.5 14 10.7 13.3 12 13.3C13.3 13.3 14.5 14 15.2 15.4'
    }]]);
    const starSvg = d => mkIcon(d, `${AH}pstar`, '0 0 16 16', [['path', {
      d: 'M8 1.5C8.7 5.2 10.8 7.3 14.5 8C10.8 8.7 8.7 10.8 8 14.5C7.3 10.8 5.2 8.7 1.5 8C5.2 7.3 7.3 5.2 8 1.5Z'
    }]]);
    const boxOf = mn => {
      if (!mn) return mn;
      const hA = findPageHead(mn),
        bA = qs(mn, '.agy-card') || findSo(mn);
      if (hA && bA) {
        let cur = mn;
        for (let d = 0; d < 8 && cur; d += 1) {
          const nxt = Array.from(cur.children || []).find(c => c && c.nodeType === 1 && c.id !== HERO_ID && c.id !== QUOTA_ID && c.tagName === 'DIV' && !/\b(?:agy-card|bg-card)\b/.test(String(c.className || '')) && typeof c.contains === 'function' && c.contains(hA) && c.contains(bA));
          if (!nxt) break;
          cur = nxt;
        }
        if (cur && cur !== mn) return cur;
      }
      let cur = mn;
      for (let d = 0; d < 6 && cur; d += 1) {
        const kids = Array.from(cur.children || []).filter(c => c && c.id !== HERO_ID && c.id !== QUOTA_ID && c.nodeType === 1 && c.tagName !== 'BUTTON');
        if (kids.length === 1 && kids[0].tagName === 'DIV' && kids[0].children?.length > 0 && !/\b(?:agy-card|bg-card)\b/.test(String(kids[0].className || ''))) {
          cur = kids[0];
          continue;
        }
        break;
      }
      return cur || mn;
    };
    const fmtEta = (ms, zh) => {
      const n = Number(ms);
      if (!Number.isFinite(n) || n <= 0) return '';
      const mins = Math.max(1, Math.round(n / 60000));
      if (mins < 60) return zh ? `${mins} 分钟后刷新` : `Resets in ${mins}m`;
      const hrs = Math.floor(mins / 60),
        rm = mins % 60;
      if (hrs < 24) return zh ? `${hrs}h ${rm}m 后刷新` : `Resets in ${hrs}h ${rm}m`;
      const days = Math.floor(hrs / 24),
        rh = hrs % 24;
      return zh ? `${days}d ${rh}h 后刷新` : `Resets in ${days}d ${rh}h`;
    };
    const clampPct = v => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
    };
    const nPos = v => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const nFin = v => {
      const n = v == null || v === '' ? NaN : Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const nPt = v => {
      const s = String(v || '');
      return s === 'steady' ? 'on_track' : s;
    };
    const normPool = (p, zh) => {
      if (!p || typeof p !== 'object') return null;
      const p5 = clampPct(p.pct5h ?? p.fiveHourPct ?? p.pct ?? p.remainingPct);
      const pW = clampPct(p.pctWeek ?? p.weeklyPct);
      if (p5 === null && pW === null) return null;
      const e5 = String(p.eta5h || p.fiveHourReset || '').trim() || fmtEta(p.resetMs5h ?? p.resetMs, zh);
      const eW = String(p.etaWeek || p.weeklyReset || '').trim() || fmtEta(p.resetMsWeek, zh);
      return {
        pct5h: p5 ?? pW,
        eta5h: e5,
        pctWeek: pW,
        etaWeek: eW,
        etaMs: nPos(p.etaMs ?? p.etaMs5h),
        expPct: nFin(p.expPct ?? p.expPct5h),
        paceTrend: nPt(p.paceTrend ?? p.paceTrend5h),
        pace: String((p.pace ?? p.pace5h) || '')
      };
    };
    function readStoreQuotas(doc, zh) {
      const st = safe(() => mods.userProfile?.getCachedStore?.(doc)?.getState?.());
      const us = st?.userStatus;
      if (!us || typeof us !== 'object') return {
        gemini: null,
        partner: null,
        creditsText: ''
      };
      const cfgs = us.cascadeModelConfigData?.clientModelConfigs || us.clientModelConfigs || [];
      const buckets = {
        gemini: [],
        partner: []
      };
      const now = Date.now();
      for (const c of Array.isArray(cfgs) ? cfgs : []) {
        const qi = c?.quotaInfo;
        if (!qi || !Number.isFinite(Number(qi.remainingFraction))) continue;
        const nm = String(c.label || c.modelOrAlias?.model || c.model || '');
        const frac = Math.max(0, Math.min(1, Number(qi.remainingFraction)));
        const ms = qi.resetTime ? Date.parse(qi.resetTime) - now : 0;
        const mp = mods.modelFiber?.classifyModelMeta?.(nm, false)?.pool;
        if (mp === 'gemini' || /gemini|neon|hydrogen|argon|helium|flash|carbon/i.test(nm)) buckets.gemini.push({
          pct: Math.round(frac * 100),
          ms
        });else if (/(?:claude|sonnet|opus|haiku|gpt|oss)/i.test(nm)) buckets.partner.push({
          pct: Math.round(frac * 100),
          ms
        });
      }
      const pick = arr => {
        if (!arr.length) return null;
        arr.sort((a, b) => a.pct - b.pct);
        const best = arr[0];
        return {
          pct5h: best.pct,
          eta5h: fmtEta(best.ms, zh),
          pctWeek: null,
          etaWeek: ''
        };
      };
      const ps = us.planStatus;
      const avail = Number(ps?.availablePromptCredits),
        total = Number(ps?.planInfo?.monthlyPromptCredits);
      const creditsText = Number.isFinite(avail) && Number.isFinite(total) && total > 0 ? zh ? `可用额度 ${Math.round(avail)} / ${Math.round(total)}` : `Credits ${Math.round(avail)} / ${Math.round(total)}` : '';
      return {
        gemini: pick(buckets.gemini),
        partner: pick(buckets.partner),
        creditsText
      };
    }
    function readQuotaData(doc, zh) {
      const snap = root.__agBrQuotaSnapshot;
      const sObj = snap && typeof snap === 'object' ? snap.quotas || snap : null;
      const pc = safe(() => mods.prismCompat?.readHomeTelemetry?.()?.quotas) || null;
      const stQ = readStoreQuotas(doc, zh);
      const gemini = normPool(sObj?.gemini, zh) || normPool(pc?.gemini, zh) || stQ.gemini;
      const partner = normPool(sObj?.partner || sObj?.claude, zh) || normPool(pc?.partner, zh) || stQ.partner;
      return {
        gemini,
        partner,
        creditsText: stQ.creditsText
      };
    }
    const isShortcutZone = el => {
      if (!el || el.nodeType !== 1) return false;
      for (let c = el, hop = 0; c && hop < 4; c = c.parentElement, hop += 1) {
        if (SHORTCUT_RE.test(`${ga(c, 'data-testid')} ${ga(c, 'aria-label')}`)) return true;
      }
      const h = el.previousElementSibling;
      if (h && /^H[1-4]$/.test(h.tagName) && SHORTCUT_RE.test(String(h.textContent || ''))) return true;
      return false;
    };
    const padHostOf = (mn, bx) => {
      for (let cur = bx; cur && cur !== mn; cur = cur.parentElement) {
        if (PAD_CLS_RE.test(String(cur.className || ''))) return cur;
      }
      return null;
    };
    return {
      mods,
      OWNED,
      AH,
      STYLE_ID,
      HERO_ID,
      QUOTA_ID,
      SO_A,
      CD_A,
      PR_A,
      SP_A,
      HD_A,
      HS_A,
      TW_A,
      TG_A,
      NM_A,
      PA_A,
      NAV_ACT_SEL,
      EMAIL_RE,
      ACC_RE,
      DOC_TRIG_SEL,
      PROW_RE,
      ID,
      safe,
      ga,
      sa,
      ra,
      qs,
      qsa,
      mk,
      isZh,
      toneOf,
      initOf,
      bestPlan,
      findPriv,
      findHost,
      isVis,
      findSo,
      headText,
      findPageHead,
      isAccTab,
      readDom,
      geoSvg,
      maskSvg,
      starSvg,
      boxOf,
      readQuotaData,
      isShortcutZone,
      padHostOf
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

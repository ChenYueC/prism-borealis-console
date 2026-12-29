(function (root) {
  'use strict';

  if (!root) return;
  const {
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
  } = root.__agPrismBorealisModules.createAccountDataUnit({
    root
  });
  function createAccountHeroController(doc, opts = {}) {
    let dead = false,
      hEl = null,
      qEl = null,
      qTitle = null,
      qBadge = null,
      qSub = null,
      qBody = null;
    let avBox = null,
      nmEl = null,
      emEl = null,
      mtEl = null,
      plEl = null,
      plTxt = null;
    let badUrl = '',
      lKey = '',
      lQKey = '',
      lSp = '',
      lPol = 'dark',
      susp = false,
      obs = null,
      oRoot = null,
      moT = 0,
      dfT = 0,
      dfT2 = 0,
      dfT3 = 0,
      paT = 0,
      spAv = null,
      spOg = null;
    let navPill = null,
      navHost = null,
      pillVis = false,
      lastNavKey = '',
      lastNavTop = 0,
      paEl = null,
      paRaf = 0,
      npRaf = 0;
    const tSo = new Set(),
      tCd = new Set(),
      tPr = new Set(),
      tHd = new Set(),
      tHs = new Set(),
      tTw = new Set(),
      tTg = new Set(),
      lsns = [],
      gLsns = [],
      gTs = new Set();
    const dbg = {
      active: false,
      mounted: false,
      quotaMounted: false,
      mercuryActive: false,
      tileGroups: 0,
      lastPaneDir: '',
      hiddenPrivacy: false,
      hasAvatarImg: false,
      nameMasked: false,
      planLabel: '',
      signOutTagged: false,
      profileCardTagged: false,
      observerActive: false
    };
    const AQ = 'ag-br-aq-';
    const mkA = (t, c) => mk(doc, t, AH + c);
    const mkQ = (t, c, x) => mk(doc, t, c ? AQ + c : '', x);
    const add = (p, ...ks) => {
      for (const k of ks) if (k) p.appendChild(k);
      return p;
    };
    const r1 = v => Math.round(v * 10) / 10;
    const rectOf = el => safe(() => el?.getBoundingClientRect?.()) || null;
    const clearCh = el => {
      while (el?.firstChild) safe(() => el.firstChild.remove ? el.firstChild.remove() : el.removeChild(el.firstChild));
    };
    const on = (list, t, ev, fn, c) => {
      if (typeof t?.addEventListener === 'function') {
        t.addEventListener(ev, fn, c);
        list.push([t, ev, fn, c]);
      }
    };
    const off = list => {
      while (list.length) {
        const [t, ev, fn, c] = list.pop();
        safe(() => t.removeEventListener(ev, fn, c));
      }
    };
    const syncT = (set, attr, nodes) => {
      const nx = new Set(nodes);
      for (const o of Array.from(set)) if (!nx.has(o) || o.isConnected === false) {
        ra(o, attr);
        set.delete(o);
      }
      for (const n of nx) {
        if (ga(n, attr) !== '1') sa(n, attr, '1');
        set.add(n);
      }
    };
    const clrAccT = () => {
      for (const [s, a] of [[tSo, SO_A], [tCd, CD_A], [tHd, HD_A], [tHs, HS_A]]) syncT(s, a, []);
      dbg.signOutTagged = false;
    };
    const clrAllT = () => {
      clrAccT();
      for (const [s, a] of [[tPr, PR_A], [tTw, TW_A], [tTg, TG_A]]) syncT(s, a, []);
      dbg.profileCardTagged = false;
      dbg.tileGroups = 0;
    };
    const resetAlign = h => {
      h.style.maxWidth = h.style.marginLeft = h.style.marginRight = '';
    };
    const hid = (e, h) => {
      if (!e) return;
      e.hidden = Boolean(h);
      if (h) sa(e, 'hidden', '');else ra(e, 'hidden');
    };
    const paused = () => {
      if (susp || doc?.hidden || opts.isSuspended?.() === true) return true;
      const h = doc?.documentElement;
      const m = ga(h, 'data-ag-borealis-motion');
      return ga(h, 'data-ag-cs-win-blur') === '1' || m === 'off' || m === 'reduced' || ga(h, 'data-ag-cs-motion') === 'off' || ga(h, 'data-ag-cs-perf-mode') === 'performance';
    };
    function ensStyle() {
      const old = doc?.getElementById?.(STYLE_ID);
      if (old) safe(() => old.remove());
    }
    function ensHero() {
      if (hEl) return hEl;
      hEl = mk(doc, 'section', 'ag-br-account-hero');
      hEl.id = HERO_ID;
      sa(hEl, OWNED, '1');
      sa(hEl, 'data-testid', 'borealis-account-hero');
      avBox = mkA('div', 'av');
      const st = add(mkA('div', 'stage'), geoSvg(doc), add(mkA('div', 'ring'), avBox));
      nmEl = mkA('div', 'name');
      emEl = mkA('div', 'email');
      mtEl = mkA('div', 'meta');
      plTxt = mkA('span', 'plan-txt');
      plEl = add(mkA('div', 'plan'), starSvg(doc), plTxt);
      hid(plEl, true);
      add(mtEl, plEl);
      hid(mtEl, true);
      return add(hEl, st, nmEl, emEl, mtEl);
    }
    const clrGT = () => {
      for (const id of gTs) safe(() => root.clearTimeout?.(id));
      gTs.clear();
    };
    const schedG = ms => {
      if (dead || typeof root.setTimeout !== 'function') return;
      const id = root.setTimeout(() => {
        gTs.delete(id);
        if (!dead) sync(lPol, susp);
      }, ms);
      safe(() => id?.unref?.());
      gTs.add(id);
    };
    function ensGlobal() {
      if (dead || gLsns.length || typeof doc?.addEventListener !== 'function') return;
      const onClk = ev => {
        if (dead) return;
        const t = ev?.target;
        if (!t || typeof t.closest !== 'function') return;
        if (t.closest(DOC_TRIG_SEL) || oRoot && t.closest('[role="dialog"]') === oRoot) {
          schedG(24);
          schedG(120);
          schedG(320);
        }
      };
      const onKey = ev => {
        if (dead) return;
        if ((ev?.ctrlKey || ev?.metaKey) && ev?.key === ',') {
          schedG(80);
          schedG(260);
        } else if (oRoot && ev?.key === 'Escape') {
          schedG(60);
          schedG(220);
        }
      };
      on(gLsns, doc, 'click', onClk, true);
      on(gLsns, doc, 'keydown', onKey, true);
    }
    function ensQuota() {
      if (qEl) return qEl;
      qEl = mk(doc, 'section', 'ag-br-account-quota');
      qEl.id = QUOTA_ID;
      sa(qEl, OWNED, '1');
      sa(qEl, 'data-testid', 'borealis-account-quota');
      qTitle = mkQ('span', 'title');
      qBadge = mkQ('span', 'badge');
      qSub = mkQ('p', 'sub');
      qBody = mkQ('div', 'grid');
      const hd = add(mkQ('div', 'head'), add(mkQ('div', 'title-wrap'), mkQ('span', 'dot'), qTitle), qBadge);
      return add(qEl, hd, qSub, qBody);
    }
    function mkQBar(lbl, pct, eta, win) {
      const row = mkQ('div', 'row');
      if (win) sa(row, 'data-win', win);
      const lw = add(mkQ('span', 'rlbl'), mk(doc, 'span', '', lbl), mkQ('span', 'rpct', `${pct}%`));
      const top = add(mkQ('div', 'rtop'), lw, eta ? mkQ('span', 'reta', eta) : null);
      const fl = mkQ('span', 'fill');
      fl.style.width = `${pct}%`;
      return add(row, top, add(mkQ('div', 'track'), fl));
    }
    function drawQuota(pf, qd) {
      if (!qEl) return;
      const zh = isZh(doc),
        g = qd.gemini,
        p = qd.partner,
        hasPools = Boolean(g || p);
      const title = zh ? '共享配额实况' : 'Shared Quota Live';
      const badge = pf.plan || (hasPools ? zh ? '实时同步' : 'Live Sync' : zh ? '账户概览' : 'Plan Status');
      const sub = qd.creditsText || (zh ? '与 Home 配额浮岛同源的 5h 滑动窗口与周期余量' : 'Live 5h rolling window & weekly allowance synced with Home');
      const sig = `${zh ? 1 : 0}|${badge}|${sub}|${g ? `${g.pct5h},${g.eta5h},${g.pctWeek ?? ''},${g.etaWeek}` : ''}|${p ? `${p.pct5h},${p.eta5h},${p.pctWeek ?? ''},${p.etaWeek}` : ''}`;
      if (sig === lQKey) return;
      lQKey = sig;
      qTitle.textContent = title;
      qBadge.textContent = badge;
      qSub.textContent = sub;
      clearCh(qBody);
      if (!hasPools) {
        qBody.className = `${AQ}empty`;
        add(qBody, mk(doc, 'span', '', zh ? '已接入宿主配额通道，等待实时额度回包…' : 'Host quota channel connected, waiting for live snapshot…'));
        return;
      }
      qBody.className = `${AQ}grid`;
      const list = [g && {
        name: zh ? 'Gemini 共享池' : 'Gemini Pool',
        tone: 'accent',
        d: g
      }, p && {
        name: zh ? 'Claude / 合作模型' : 'Claude / Partner',
        tone: 'sage',
        d: p
      }].filter(Boolean);
      for (const item of list) {
        const bx = mkQ('div', 'pool');
        sa(bx, 'data-tone', item.tone);
        const sum = item.d.pctWeek !== null ? `5h ${item.d.pct5h}% · ${zh ? '周' : 'Wk'} ${item.d.pctWeek}%` : `5h ${item.d.pct5h}%`;
        const ph = add(mkQ('div', 'phead'), add(mkQ('span', 'pname-wrap'), mkQ('span', 'pdot'), mkQ('span', 'pname', item.name)), mkQ('span', 'psum', sum));
        add(bx, ph, mkQBar(zh ? '5h 窗口' : '5h window', item.d.pct5h, item.d.eta5h, '5h'), item.d.pctWeek !== null ? mkQBar(zh ? '周配额' : 'Weekly', item.d.pctWeek, item.d.etaWeek, 'week') : null);
        add(qBody, bx);
      }
    }
    const clrPaneAnim = () => {
      if (paRaf) {
        safe(() => root.cancelAnimationFrame?.(paRaf));
        paRaf = 0;
      }
      if (paT) {
        safe(() => root.clearTimeout?.(paT));
        paT = 0;
      }
      if (paEl) {
        ra(paEl, PA_A);
        paEl = null;
      }
    };
    function triggerPaneSlide(mn, dir) {
      const tg = boxOf(mn) || mn;
      if (!tg) return;
      const had = Boolean(ga(tg, PA_A));
      clrPaneAnim();
      if (paused()) return;
      paEl = tg;
      dbg.lastPaneDir = dir;
      const go = () => {
        if (dead || paEl !== tg) return;
        sa(tg, PA_A, dir);
        if (typeof root.setTimeout === 'function') {
          paT = root.setTimeout(() => {
            paT = 0;
            if (paEl === tg) {
              ra(tg, PA_A);
              paEl = null;
            }
          }, 280);
          safe(() => paT?.unref?.());
        }
      };
      if (had && typeof root.requestAnimationFrame === 'function') paRaf = root.requestAnimationFrame(() => {
        paRaf = 0;
        go();
      });else go();
    }
    const clrNavPill = full => {
      if (npRaf) {
        safe(() => root.cancelAnimationFrame?.(npRaf));
        npRaf = 0;
      }
      if (navHost) ra(navHost, NM_A);
      if (navPill) {
        sa(navPill, 'data-visible', 'false');
        if (full) {
          safe(() => navPill.remove());
          navPill = null;
        }
      }
      if (full) {
        navHost = null;
        lastNavKey = '';
        lastNavTop = 0;
      }
      pillVis = false;
      dbg.mercuryActive = false;
    };
    function syncMercuryNav(sb, mn) {
      if (!sb) {
        clrNavPill(true);
        return;
      }
      const srch = qs(sb, 'input[type="search"], input[type="text"], [role="searchbox"]');
      if (srch && String(srch.value || '').trim()) {
        clrNavPill(false);
        return;
      }
      const act = qsa(sb, NAV_ACT_SEL).find(el => isVis(el)) || null;
      if (!act || typeof act.getBoundingClientRect !== 'function') {
        clrNavPill(false);
        if (mn && isAccTab(sb, mn)) {
          const pr = qs(sb, `[${PR_A}="1"]`);
          const sbR = rectOf(sb),
            prR = rectOf(pr);
          const pTop = prR && sbR ? r1(prR.top - sbR.top + (sb.scrollTop || 0)) : 9999;
          if (lastNavKey && lastNavKey !== '__account__') triggerPaneSlide(mn, pTop >= lastNavTop ? 'down' : 'up');
          lastNavKey = '__account__';
          lastNavTop = pTop;
        }
        return;
      }
      let host = sb;
      if (typeof root.getComputedStyle === 'function') {
        for (let c = act.parentElement; c && c !== sb; c = c.parentElement) {
          const oy = safe(() => root.getComputedStyle(c)?.overflowY);
          if (oy === 'auto' || oy === 'scroll') {
            host = c;
            break;
          }
        }
      }
      if (typeof host.getBoundingClientRect !== 'function') {
        clrNavPill(false);
        return;
      }
      const ar = rectOf(act),
        hr = rectOf(host);
      if (!ar || !hr || ar.height < 4 || ar.width < 16 || hr.height < 4) {
        clrNavPill(false);
        return;
      }
      if (navHost && navHost !== host) {
        ra(navHost, NM_A);
        pillVis = false;
      }
      navHost = host;
      if (ga(host, NM_A) !== '1') sa(host, NM_A, '1');
      if (!navPill) {
        navPill = mk(doc, 'span', 'ag-br-sm-nav-pill');
        sa(navPill, OWNED, '1');
        sa(navPill, 'aria-hidden', 'true');
        sa(navPill, 'data-testid', 'borealis-settings-nav-pill');
      }
      if (navPill.parentNode !== host) safe(() => host.appendChild(navPill));
      const sx = host.offsetWidth > 0 && hr.width > 0 && hr.width / host.offsetWidth > 0.25 ? hr.width / host.offsetWidth : 1;
      const sy = host.offsetHeight > 0 && hr.height > 0 && hr.height / host.offsetHeight > 0.25 ? hr.height / host.offsetHeight : 1;
      const top = r1((ar.top - hr.top) / sy + (host.scrollTop || 0));
      const left = r1((ar.left - hr.left) / sx + (host.scrollLeft || 0));
      const w = r1(act.offsetWidth > 0 ? act.offsetWidth : ar.width / sx);
      const h = r1(act.offsetHeight > 0 ? act.offsetHeight : ar.height / sy);
      const key = `${ga(act, 'data-testid') || ''}|${headText(act)}`;
      const changed = Boolean(lastNavKey && key && key !== lastNavKey);
      const useInst = !pillVis || paused();
      if (useInst) sa(navPill, 'data-instant', 'true');else ra(navPill, 'data-instant');
      navPill.style.transform = `translate3d(${left}px,${top}px,0)`;
      navPill.style.width = `${w}px`;
      navPill.style.height = `${h}px`;
      sa(navPill, 'data-visible', 'true');
      if (useInst) {
        if (npRaf) {
          safe(() => root.cancelAnimationFrame?.(npRaf));
          npRaf = 0;
        }
        if (typeof root.requestAnimationFrame === 'function') npRaf = root.requestAnimationFrame(() => {
          npRaf = 0;
          if (!dead && navPill) ra(navPill, 'data-instant');
        });else ra(navPill, 'data-instant');
      }
      if (changed && mn) triggerPaneSlide(mn, top >= lastNavTop ? 'down' : 'up');
      lastNavKey = key;
      lastNavTop = top;
      pillVis = true;
      dbg.mercuryActive = true;
    }
    function syncTileGroups(mn) {
      if (!mn) {
        syncT(tTw, TW_A, []);
        syncT(tTg, TG_A, []);
        dbg.tileGroups = 0;
        return;
      }
      const wraps = [],
        groups = [];
      const isVert = el => {
        if (typeof root.getComputedStyle !== 'function') return true;
        const cs = safe(() => root.getComputedStyle(el));
        if (!cs) return true;
        if (cs.display === 'grid' && /\s/.test(String(cs.gridTemplateColumns || '').trim())) return false;
        if (cs.display === 'flex' && cs.flexDirection !== 'column') return false;
        return true;
      };
      for (const dv of qsa(mn, '.divide-y')) {
        if (dv.closest?.(ID) || dv.closest?.(`#${QUOTA_ID}`) || isShortcutZone(dv) || !isVert(dv)) continue;
        const p = dv.parentElement;
        if (p && p !== mn && /\b(?:rounded-xl|rounded-lg|bg-card|agy-card)\b/.test(String(p.className || ''))) {
          const visKids = Array.from(p.children || []).filter(c => c.nodeType === 1 && !c.hidden);
          if (visKids.length === 1 && visKids[0] === dv) wraps.push(p);
        }
      }
      for (const cd of qsa(mn, '.agy-card, [data-testid^="settings-"][data-testid$="-card"]')) {
        if (cd.closest?.(ID) || cd.closest?.(`#${QUOTA_ID}`) || cd.classList?.contains?.('divide-y') || qs(cd, '.divide-y') || isShortcutZone(cd) || !isVert(cd)) continue;
        const rows = Array.from(cd.children || []).filter(c => c && c.nodeType === 1 && c.tagName === 'DIV' && !c.hidden && c.id !== HERO_ID && c.id !== QUOTA_ID);
        if (rows.length >= 2 && rows.every(r => qs(r, '[role="switch"], select, [role="combobox"], input, button') && !isShortcutZone(r))) groups.push(cd);
      }
      syncT(tTw, TW_A, wraps);
      syncT(tTg, TG_A, groups);
      dbg.tileGroups = qsa(mn, '.divide-y').filter(d => !isShortcutZone(d)).length + groups.length;
    }
    const unmount = () => {
      if (hEl?.parentNode) safe(() => hEl.remove());
      if (qEl?.parentNode) safe(() => qEl.remove());
      dbg.active = false;
      dbg.mounted = false;
      dbg.quotaMounted = false;
    };
    const unbind = () => {
      if (moT) {
        safe(() => root.clearTimeout?.(moT));
        moT = 0;
      }
      if (dfT) {
        safe(() => root.clearTimeout?.(dfT));
        dfT = 0;
      }
      if (dfT2) {
        safe(() => root.clearTimeout?.(dfT2));
        dfT2 = 0;
      }
      if (dfT3) {
        safe(() => root.clearTimeout?.(dfT3));
        dfT3 = 0;
      }
      if (obs) {
        safe(() => obs.disconnect());
        obs = null;
      }
      oRoot = null;
      off(lsns);
      dbg.observerActive = false;
    };
    const clrSp = () => {
      if (spAv?.parentNode) safe(() => spAv.remove());
      if (spOg) ra(spOg, SP_A);
      spAv = null;
      spOg = null;
      lSp = '';
    };
    function putAv(bx, pf, priv, iCls, mCls) {
      bx.textContent = '';
      clearCh(bx);
      if (priv) {
        sa(bx, 'data-privacy', '1');
        bx.style.background = '';
        add(bx, maskSvg(doc, mCls));
        return false;
      }
      ra(bx, 'data-privacy');
      const u = pf.eff;
      if (u && u !== badUrl) {
        bx.style.background = 'var(--ag-borealis-well)';
        const im = mk(doc, 'img', iCls);
        im.alt = pf.name || 'Avatar';
        im.referrerPolicy = 'no-referrer';
        im.src = u;
        im.addEventListener?.('error', () => {
          badUrl = u;
          lKey = '';
          lSp = '';
          if (!dead) sync(lPol, susp);
        });
        add(bx, im);
        return true;
      }
      bx.style.background = pf.tone;
      bx.textContent = pf.ini;
      return false;
    }
    function safeLeaf(el, sb) {
      if (!el || el === sb || el.nodeType !== 1 || el.tagName === 'NAV') return false;
      if (qsa(el, 'nav, input, [role="searchbox"], [data-testid^="settings-nav-item-"]').length > 0) return false;
      if (qsa(el, 'button, a, [role="tab"]').length > 1) return false;
      if (typeof el.getBoundingClientRect === 'function') {
        const r = safe(() => el.getBoundingClientRect());
        if (r && Number.isFinite(r.height) && r.height > 76) return false;
      }
      return true;
    }
    function findLeaf(sb) {
      if (!sb) return null;
      const dir = qs(sb, '[data-testid="settings-nav-item-Account"], [data-testid="settings-account-button"], [data-testid="settings-profile-card"]');
      if (dir && safeLeaf(dir, sb)) return dir;
      const all = qsa(sb, 'button, a, div');
      const pk = fn => {
        for (let i = all.length - 1; i >= 0; i -= 1) if (safeLeaf(all[i], sb) && fn(all[i])) return all[i];
        return null;
      };
      return pk(e => EMAIL_RE.test(String(e.textContent || '')) && qs(e, 'img, [class*="rounded-full"]')) || pk(e => EMAIL_RE.test(String(e.textContent || ''))) || pk(e => String(e.textContent || '').trim() && qs(e, 'img, [class*="rounded-full"]'));
    }
    function syncSp(sb, pf, priv) {
      const bot = findLeaf(sb);
      if (sb) {
        if (ga(sb, PR_A)) ra(sb, PR_A);
        for (const s of qsa(sb, `[${PR_A}]`)) if (s !== bot) ra(s, PR_A);
      }
      syncT(tPr, PR_A, bot ? [bot] : []);
      dbg.profileCardTagged = Boolean(bot);
      if (!bot) {
        clrSp();
        return;
      }
      const og = qsa(bot, 'img, [class*="rounded-full"]').find(n => !n.closest?.('.ag-br-sp-av') && n !== bot) || null;
      if (spOg && spOg !== og) {
        ra(spOg, SP_A);
        spOg = null;
      }
      if (!og) {
        clrSp();
        return;
      }
      spOg = og;
      if (ga(og, SP_A) !== '1') sa(og, SP_A, '1');
      if (!spAv) {
        spAv = mk(doc, 'span', 'ag-br-sp-av');
        sa(spAv, OWNED, '1');
        sa(spAv, 'aria-hidden', 'true');
        sa(spAv, 'data-testid', 'borealis-settings-profile-avatar');
      }
      const pr = og.parentNode;
      if (pr && spAv.parentNode !== pr) safe(() => pr.insertBefore(spAv, og));
      const u = !priv && pf.eff && pf.eff !== badUrl ? pf.eff : '';
      const k = `${priv ? 1 : 0}|${pf.tone}|${pf.ini}|${u}`;
      if (k !== lSp) {
        lSp = k;
        putAv(spAv, pf, priv, '', '');
      }
    }
    function findNativeHeaders(mn, bx) {
      const nh = [],
        ph = findPageHead(mn);
      if (ph && ACC_RE.test(headText(ph))) {
        const isH2Sec = ph.tagName !== 'H1' && Boolean(ph.nextElementSibling && (/\bagy-card\b/.test(String(ph.nextElementSibling.className || '')) || qs(ph.nextElementSibling, '.agy-card')));
        if (!isH2Sec) {
          let hd = ph;
          for (let hop = 0; hop < 4; hop += 1) {
            const p = hd.parentElement;
            if (!p || p === mn || p === bx || p.tagName === 'MAIN' || p.tagName === 'SECTION') break;
            if (hEl && typeof p.contains === 'function' && p.contains(hEl)) break;
            if (qsa(p, 'h1, h2, h3').some(x => x !== ph)) break;
            if (qs(p, '.agy-card, .bg-card, [role="switch"], input, textarea, select, [data-testid*="close" i], [aria-label*="close" i], [aria-label*="关闭"], [aria-label*="關閉"]') || findSo(p)) break;
            if (qsa(p, 'button').length > 1) break;
            if (String(p.textContent || '').trim().length > 160) break;
            hd = p;
          }
          nh.push(hd);
          const nx = hd.nextElementSibling;
          if (nx && nx.nodeType === 1 && nx.id !== HERO_ID && (nx.tagName === 'P' || nx.tagName === 'DIV') && !/\b(?:agy-card|bg-card)\b/.test(String(nx.className || '')) && !qs(nx, 'h1, h2, h3, .agy-card, .bg-card, button, [role="switch"], input, a') && String(nx.textContent || '').trim().length > 0 && String(nx.textContent || '').trim().length <= 140) {
            nh.push(nx);
          }
        }
      }
      return nh;
    }
    function alignHero(h, mn, bx) {
      if (!h || !mn || !bx) return;
      const card = qs(mn, '.agy-card'),
        cr = rectOf(card),
        br = rectOf(bx);
      if (!cr || !br) {
        resetAlign(h);
        return;
      }
      const cs = typeof root.getComputedStyle === 'function' ? safe(() => root.getComputedStyle(bx)) : null;
      const pl = parseFloat(cs?.paddingLeft || '0') || 0,
        pr = parseFloat(cs?.paddingRight || '0') || 0;
      const bw = br.width - pl - pr;
      if (cr.width >= 300 && bw - cr.width > 4) {
        const lOff = Math.round(cr.left - (br.left + pl)),
          rOff = Math.round(br.right - pr - cr.right);
        h.style.maxWidth = `${Math.round(cr.width)}px`;
        if (Math.abs(lOff - rOff) <= 8) {
          h.style.marginLeft = 'auto';
          h.style.marginRight = 'auto';
        } else {
          h.style.marginLeft = `${Math.max(0, lOff)}px`;
          h.style.marginRight = '';
        }
      } else {
        resetAlign(h);
      }
    }
    function tagCtrl(mn, bx) {
      const so = findSo(mn);
      syncT(tSo, SO_A, so ? [so] : []);
      dbg.signOutTagged = Boolean(so);
      const nh = findNativeHeaders(mn, bx),
        nhSet = new Set(nh),
        nc = [];
      if (bx) {
        for (const ch of Array.from(bx.children || [])) {
          if (!ch || ch.id === HERO_ID || ch.id === QUOTA_ID || ch.nodeType !== 1 || nhSet.has(ch)) continue;
          if (['H1', 'H2', 'H3', 'HEADER'].includes(ch.tagName)) continue;
          if (/\b(?:agy-card|bg-card|border)\b/.test(String(ch.className || ''))) continue;
          if (qs(ch, '.agy-card, .bg-card, h1, h2, h3')) continue;
          const txt = String(ch.textContent || '').trim();
          if (txt.length <= 260 && (PROW_RE.test(txt) || findSo(ch) || findPriv(ch).found)) nc.push(ch);
        }
      }
      syncT(tHd, HD_A, nh);
      syncT(tCd, CD_A, nc);
      const phost = padHostOf(mn, bx);
      syncT(tHs, HS_A, phost ? [phost] : []);
    }
    function unify(mn, sb) {
      const up = safe(() => mods.userProfile?.getProfile?.(doc)) || null,
        dm = readDom(mn, sb),
        dp = findPriv(mn);
      const priv = Boolean(up?.privacyHidden || dp.found && dp.checked);
      const name = up?.name || dm.name || '',
        email = up?.email || dm.email || '';
      const eff = priv ? '' : up?.effectiveAvatarUrl || up?.avatarUrl || dm.av || '';
      const ini = up && (up.name || up.email) ? up.initial1 : initOf(name, email);
      const tone = up && (up.name || up.email) ? up.tone : toneOf(email || name || ini);
      return {
        name,
        email,
        ini,
        tone,
        eff,
        plan: bestPlan(dm.plan, up?.plans),
        priv
      };
    }
    function drawHero(pf) {
      const zh = isZh(doc),
        priv = pf.priv;
      const dn = priv ? zh ? '已隐藏姓名' : 'Name hidden' : pf.name || (zh ? 'Google 账户' : 'Google Account');
      const de = priv ? '••••••@••••' : pf.email || '',
        pl = pf.plan || '';
      const useI = !priv && Boolean(pf.eff) && pf.eff !== badUrl;
      const k = `${zh ? 1 : 0}|${priv ? 1 : 0}|${dn}|${de}|${pl}|${pf.tone}|${pf.ini}|${useI ? pf.eff : ''}`;
      sa(hEl, 'data-suspended', paused() ? '1' : '0');
      dbg.hiddenPrivacy = priv;
      dbg.nameMasked = priv;
      dbg.hasAvatarImg = useI;
      dbg.planLabel = pl;
      if (k === lKey) return;
      lKey = k;
      putAv(avBox, pf, priv, `${AH}img`, `${AH}mask-ic`);
      nmEl.textContent = dn;
      emEl.textContent = de;
      hid(emEl, !de);
      plTxt.textContent = pl;
      hid(plEl, !pl);
      hid(mtEl, !pl);
    }
    function watch(tg) {
      if (!tg || oRoot === tg) return;
      unbind();
      oRoot = tg;
      const imm = () => {
        if (dead) return;
        sync(lPol, susp);
        if (typeof root.setTimeout === 'function') {
          if (!dfT) {
            dfT = root.setTimeout(() => {
              dfT = 0;
              if (!dead) sync(lPol, susp);
            }, 24);
            safe(() => dfT?.unref?.());
          }
          if (!dfT2) {
            dfT2 = root.setTimeout(() => {
              dfT2 = 0;
              if (!dead) sync(lPol, susp);
            }, 140);
            safe(() => dfT2?.unref?.());
          }
        }
      };
      on(lsns, tg, 'click', imm, true);
      on(lsns, tg, 'change', imm, false);
      on(lsns, tg, 'animationend', e => {
        if (!dead && (!e || e.target === tg)) sync(lPol, susp);
      }, false);
      if (typeof root.setTimeout === 'function') {
        dfT3 = root.setTimeout(() => {
          dfT3 = 0;
          if (!dead) sync(lPol, susp);
        }, 380);
        safe(() => dfT3?.unref?.());
      }
      const onQ = () => {
        if (!dead && dbg.mounted) sync(lPol, susp);
      };
      for (const ev of ['ag-prism-usage-updated', 'ag-br:quota-snapshot', 'ag-br-quota-updated']) on(lsns, root, ev, onQ, false);
      if (typeof root.MutationObserver === 'function') {
        let busy = false;
        const isOwnN = n => Boolean(n && n.nodeType === 1 && (n.id === HERO_ID || n.id === QUOTA_ID || n.className === 'ag-br-sp-av' || n.className === 'ag-br-sm-nav-pill' || ga(n, OWNED) === '1'));
        const isExtM = m => {
          if (m.target?.closest?.(ID) || m.target?.closest?.(`#${QUOTA_ID}`) || m.target?.closest?.('.ag-br-sp-av') || m.target?.className === 'ag-br-sm-nav-pill') return false;
          if (m.type === 'childList') {
            const ns = [...Array.from(m.addedNodes || []), ...Array.from(m.removedNodes || [])];
            if (ns.length && ns.every(isOwnN)) return false;
          }
          return true;
        };
        const fl = () => {
          moT = 0;
          if (dead || busy) return;
          busy = true;
          try {
            sync(lPol, susp);
          } finally {
            busy = false;
          }
        };
        obs = new root.MutationObserver(ms => {
          if (dead || busy || !ms.some(isExtM)) return;
          if (typeof root.setTimeout !== 'function') {
            fl();
            return;
          }
          if (moT) safe(() => root.clearTimeout?.(moT));
          moT = root.setTimeout(fl, 40);
          safe(() => moT?.unref?.());
        });
        safe(() => {
          obs.observe(tg, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-checked', 'data-state', 'data-checked', 'aria-current', 'aria-selected', 'data-active', 'class']
          });
          dbg.observerActive = true;
        });
      }
    }
    function setSuspended(nx) {
      susp = Boolean(nx);
      if (hEl) sa(hEl, 'data-suspended', paused() ? '1' : '0');
    }
    function sync(pol, nxS) {
      if (dead || !doc?.body) return;
      ensGlobal();
      if (pol === 'light' || pol === 'dark') lPol = pol;else if (typeof opts.getPolarity === 'function') lPol = opts.getPolarity() === 'light' ? 'light' : 'dark';
      if (typeof nxS === 'boolean') susp = nxS;
      const {
        dl,
        sb,
        mn
      } = findHost(doc);
      if (!dl && !sb && !mn) {
        unbind();
        clrSp();
        clrNavPill(true);
        clrPaneAnim();
        clrAllT();
        unmount();
        return;
      }
      ensStyle();
      watch(dl || mn);
      const pf = unify(mn, sb);
      syncSp(sb, pf, pf.priv);
      syncMercuryNav(sb, mn);
      syncTileGroups(mn);
      if (!mn || !isAccTab(sb, mn)) {
        clrAccT();
        unmount();
        return;
      }
      const h = ensHero(),
        q = ensQuota(),
        bx = boxOf(mn);
      if (bx && h.parentNode !== bx) {
        if (bx.firstChild) bx.insertBefore(h, bx.firstChild);else bx.appendChild(h);
      }
      if (bx && q.parentNode !== bx) {
        if (h.nextSibling) bx.insertBefore(q, h.nextSibling);else bx.appendChild(q);
      }
      drawHero(pf);
      drawQuota(pf, readQuotaData(doc, isZh(doc)));
      tagCtrl(mn, bx);
      alignHero(h, mn, bx);
      alignHero(q, mn, bx);
      dbg.active = true;
      dbg.mounted = Boolean(h.parentNode);
      dbg.quotaMounted = Boolean(q.parentNode);
    }
    function destroy() {
      if (dead) return;
      dead = true;
      clrGT();
      off(gLsns);
      unbind();
      clrSp();
      clrNavPill(true);
      clrPaneAnim();
      clrAllT();
      unmount();
      ensStyle();
      hEl = qEl = qTitle = qBadge = qSub = qBody = avBox = nmEl = emEl = mtEl = plEl = plTxt = null;
      lKey = lQKey = '';
    }
    return {
      sync,
      setSuspended,
      destroy,
      getDebugState: () => ({
        polarity: lPol,
        suspended: paused(),
        hiddenNativeHeaders: tHd.size,
        ...dbg
      })
    };
  }
  mods.createAccountHeroController = createAccountHeroController;
})(typeof window !== 'undefined' ? window : globalThis);

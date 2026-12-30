(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    OWNED,
    STYLE_ID,
    POPOVER_ID,
    SETTINGS_OPEN,
    SCALE_ATTR,
    SCALE_KEY,
    ORB_ATTR,
    ORB_KEY,
    TRIGGER_SEL,
    SETTINGS_DLG_SEL,
    ACCOUNT_NAV_SEL,
    ACCOUNT_LABEL_RE,
    SCALES,
    PRESETS,
    PRESET_SET,
    ORB_MODES,
    normOrb,
    TILE_PAIRS,
    QS_CSS,
    clamp,
    isFn,
    ok,
    ga,
    sa,
    ra,
    qs,
    qsa,
    cl,
    rm,
    app,
    sp,
    mk,
    mkSvg,
    baseSvg,
    de,
    txSet,
    isDead,
    isZh,
    createTileIcon,
    createAaSvg,
    createGearSvg,
    lsG,
    lsS,
    prs,
    readSavedScale,
    normMot,
    remMot,
    recallMot,
    emitMot,
    emitAud,
    emitOrb
  } = root.__agPrismBorealisModules.createSettingsControlsUnit({
    root
  });
  function createQuickSettingsController(doc, opts) {
    let dead = false,
      isOpen = false,
      drag = false,
      ptr = null,
      passClk = false,
      pol = opts?.getPolarity?.() || 'dark';
    let scVal = readSavedScale(),
      cfgOrb = '',
      scrEl = null,
      scrT = 0,
      cssT = 0,
      scrRaf = 0,
      posRaf = 0,
      lastPh = 398,
      motObs = null;
    let stEl = null,
      popEl = null,
      ancEl = null,
      accAv = null,
      accImg = null,
      accCore = null,
      accName = null,
      accSub = null,
      accBd = null,
      slEl = null,
      slLvl = null,
      fullLbl = null,
      slLblT = null,
      palLbl = null,
      palName = null,
      orbLbl = null,
      orbSeg = null;
    const stopBtns = new Map(),
      tileRefs = new Map(),
      swRefs = new Map(),
      orbRefs = new Map(),
      lsns = [],
      navT = new Set();
    const curPreset = () => {
      const v = ga(de(doc), 'data-ag-borealis-preset');
      return PRESET_SET.has(v) ? v : 'terracotta';
    };
    const readOrb = cfg => {
      const c = cfg || ok(() => opts?.getConfig?.());
      return normOrb(ga(de(doc), ORB_ATTR)) || normOrb(c?.currentThemePrefs?.orbMode) || normOrb(c?.themePrefs?.borealis?.orbMode) || cfgOrb || normOrb(lsG(ORB_KEY)) || 'velvet3d';
    };
    const setOrbMode = m => {
      const nx = normOrb(m);
      if (!nx || dead) return;
      playSfx('tap');
      cfgOrb = nx;
      const h = de(doc);
      let res;
      if (isFn(root.__agPrismBorealis?.setOrbMode)) res = ok(() => root.__agPrismBorealis.setOrbMode(nx));
      if (!res && ga(h, ORB_ATTR) !== nx) {
        sa(h, ORB_ATTR, nx);
        lsS(ORB_KEY, nx);
        persistPref({
          orbMode: nx
        });
        emitOrb(nx);
      }
      renderState();
    };
    const isAudioOn = () => isFn(root.__agBrAudio?.isEnabled) ? Boolean(ok(() => root.__agBrAudio.isEnabled())) : ga(de(doc), 'data-ag-br-audio') === 'on';
    const playSfx = kind => ok(() => root.__agBrAudio?.play?.(kind));
    const runReveal = (origin, fn) => {
      if (isFn(root.__agBrAnchorReveal)) ok(() => root.__agBrAnchorReveal(origin, fn));else fn();
    };
    const persist = entries => isFn(opts?.persistSettingBatch) ? opts.persistSettingBatch(entries) : isFn(root.__agPrismSetting) ? !!ok(() => (root.__agPrismSetting(JSON.stringify({
      action: 'patch-batch',
      entries
    })), 1)) : false;
    const persistPref = patch => isFn(mods.patchBorealisPrefs) ? mods.patchBorealisPrefs(patch) : persist({
      ...(typeof patch?.soundEnabled === 'boolean' ? {
        soundEnabled: patch.soundEnabled
      } : {}),
      themePrefs: {
        borealis: patch
      }
    });
    const addL = (t, ev, fn, cap) => {
      if (t?.addEventListener) {
        t.addEventListener(ev, fn, cap);
        lsns.push([t, ev, fn, cap]);
      }
    };
    const clrNav = () => {
      for (const id of navT) ok(() => root.clearTimeout?.(id));
      navT.clear();
    };
    const clrScr = () => {
      if (scrT) {
        ok(() => root.clearTimeout?.(scrT));
        scrT = 0;
      }
      if (scrRaf) {
        ok(() => root.cancelAnimationFrame?.(scrRaf));
        scrRaf = 0;
      }
    };
    const dropScrim = () => {
      clrScr();
      if (scrEl) {
        rm(scrEl);
        scrEl = null;
      }
    };
    const mountScrim = () => {
      if (dead || !doc?.body) return;
      clrScr();
      if (!scrEl || isDead(scrEl)) {
        scrEl = mk(doc, 'div', 'ag-br-qs-scrim', null, {
          [OWNED]: '1',
          'data-testid': 'borealis-qs-scrim',
          'data-open': 'false',
          'aria-hidden': 'true'
        });
        const onSc = ev => {
          ev.preventDefault?.();
          ev.stopPropagation?.();
          close();
        };
        scrEl.addEventListener?.('pointerdown', onSc);
        scrEl.addEventListener?.('click', onSc);
        if (popEl && popEl.parentNode === doc.body) ok(() => doc.body.insertBefore(scrEl, popEl));else app(doc.body, scrEl);
      }
      const h = de(doc),
        m = ga(h, 'data-ag-borealis-motion'),
        noAnim = m === 'off' || m === 'reduced' || ga(h, 'data-ag-cs-motion') === 'off' || !isFn(root.requestAnimationFrame);
      if (noAnim) {
        sa(scrEl, 'data-open', 'true');
        return;
      }
      scrRaf = root.requestAnimationFrame(() => {
        scrRaf = 0;
        if (!dead && isOpen && scrEl && !isDead(scrEl)) sa(scrEl, 'data-open', 'true');
      });
    };
    const unmountScrim = imm => {
      if (!scrEl) return;
      clrScr();
      sa(scrEl, 'data-open', 'false');
      const h = de(doc),
        m = ga(h, 'data-ag-borealis-motion'),
        noAnim = imm || !isFn(root.setTimeout) || m === 'off' || m === 'reduced' || ga(h, 'data-ag-cs-motion') === 'off';
      if (noAnim) {
        dropScrim();
        return;
      }
      scrT = root.setTimeout(() => {
        scrT = 0;
        if (!isOpen) dropScrim();
      }, 180);
      ok(() => scrT?.unref?.());
    };
    const readProf = zh => {
      const upA = mods.userProfile,
        pr = curPreset();
      const row = PRESETS.find(x => x[0] === pr);
      const fbSub = row ? `Borealis · ${zh ? row[1] : row[2]}` : 'Borealis';
      if (isFn(upA?.getProfile)) {
        const up = upA.getProfile(doc) || {};
        const stH = !!ok(() => {
          const s = upA.getCachedStore?.(doc)?.getState?.();
          return s?.settings?.hideNameAndEmail || s?.preferences?.hideNameAndEmail;
        });
        if (up.privacyHidden || stH) return {
          name: zh ? '已隐藏账户' : 'Hidden account',
          sub: zh ? '已开启隐私隐藏' : 'Name & email hidden',
          avatarUrl: '',
          initial: 'U',
          bg: '',
          hidden: true
        };
        const real = !!(up.name || up.email);
        return {
          name: up.name || (up.email ? up.email.split('@')[0] : 'Antigravity'),
          sub: up.email || fbSub,
          avatarUrl: up.effectiveAvatarUrl || up.avatarUrl || '',
          initial: up.initial1 || up.initials || 'A',
          bg: real ? up.tone || '' : '',
          hidden: false
        };
      }
      const m = ok(() => String(qs(doc, '[data-testid="home-greeting"]:not(.ag-prism-hero-h1)')?.textContent || '').trim().match(/[，,]\s*([^\s？?!！。]{1,32})[？?!！。]?$/));
      const name = m?.[1] || '';
      return {
        name: name || 'Antigravity',
        sub: fbSub,
        avatarUrl: '',
        initial: (name || 'A').slice(0, 1).toUpperCase(),
        bg: '',
        hidden: false
      };
    };
    const applyScale = sc => {
      const h = de(doc);
      if (!h) return;
      const v = String(sc / 100);
      if (h.style?.getPropertyValue?.('--v4-reading-scale') !== v) sp(h, '--v4-reading-scale', v);
      if (ga(h, SCALE_ATTR) !== String(sc)) sa(h, SCALE_ATTR, sc);
    };
    const setReadingScale = (nx, save = true) => {
      scVal = SCALES.includes(Number(nx)) ? Number(nx) : 100;
      applyScale(scVal);
      ok(() => root.localStorage?.setItem?.(SCALE_KEY, String(scVal)));
      if (save !== false) persistPref({
        readingScale: scVal
      });
      renderState();
    };
    const readMot = () => {
      const h = de(doc);
      if (ga(h, 'data-ag-cs-perf-mode') === 'performance') return 'off';
      return normMot(ga(h, 'data-ag-borealis-motion')) || normMot(ga(h, 'data-ag-cs-motion')) || 'ultra';
    };
    const readFlags = () => {
      const h = de(doc),
        motionLevel = readMot(),
        audio = isAudioOn();
      return {
        themeDark: pol === 'dark',
        compact: ga(h, 'data-ag-cs-sidebar-compact') === 'on',
        silentPower: motionLevel === 'off',
        motionLevel,
        audio,
        audioEnabled: audio
      };
    };
    const ensureStyle = () => {
      if (dead || !doc) return;
      if (!stEl || isDead(stEl)) {
        stEl = doc.getElementById?.(STYLE_ID) || mk(doc, 'style', '', null, {
          id: STYLE_ID,
          [OWNED]: '1'
        });
        txSet(stEl, QS_CSS);
        if (isDead(stEl)) app(doc.head || de(doc), stEl);
        if (!isOpen) stEl.disabled = true;
      }
    };
    const applySlider = (ratio, idx) => {
      if (!slEl) return;
      const c = clamp(0, ratio, 1),
        val = SCALES[clamp(0, idx, 3)];
      sp(slEl, '--qs-ratio', c.toFixed(4));
      sa(slEl, 'data-at-max', c >= 0.96 ? 'true' : 'false');
      sa(slEl, 'aria-valuenow', val);
      sa(slEl, 'aria-valuetext', `${val}%`);
      if (slLvl) slLvl.textContent = `${val}%`;
      for (const s of SCALES) sa(stopBtns.get(s), 'aria-current', s === val ? 'true' : 'false');
    };
    const ratioFromX = x => {
      const r = slEl?.getBoundingClientRect?.();
      return !r || r.width <= 36 ? 1 / 3 : clamp(0, (x - r.left - 34) / (r.width - 36), 1);
    };
    const findAccNav = () => {
      const direct = qs(doc, ACCOUNT_NAV_SEL);
      if (direct) return direct;
      const scope = qs(doc, '[data-testid="settings-sidebar"],[data-ag-cs-settings-nav="1"],div[role="dialog"]');
      if (!scope) return null;
      for (const el of qsa(scope, 'button,[role="tab"],a')) if (ACCOUNT_LABEL_RE.test(`${ga(el, 'data-testid') || ''} ${ga(el, 'aria-label') || ''} ${String(el.textContent || '').trim()}`)) return el;
      return null;
    };
    const openNative = (tBtn, tab) => {
      const btn = tBtn || ancEl || qs(doc, TRIGGER_SEL);
      close(true);
      clrNav();
      mods.warmSheet?.('set', 560, 1);
      mods.warmSheet?.('pop', 560, 1);
      if (!qs(doc, SETTINGS_DLG_SEL) && isFn(btn?.click)) {
        passClk = true;
        try {
          btn.click();
        } finally {
          passClk = false;
        }
      }
      if (tab !== 'Account') return;
      const pick = () => {
        if (dead) return true;
        const nav = findAccNav();
        if (!isFn(nav?.click)) return false;
        ok(() => nav.click());
        clrNav();
        return true;
      };
      if (pick() || !isFn(root.setTimeout)) return;
      for (const ms of [30, 90, 180, 320, 500]) {
        const id = root.setTimeout(() => {
          navT.delete(id);
          pick();
        }, ms);
        navT.add(id);
      }
    };
    const onTile = (key, btn, ev) => {
      if (key === 'themeDark') {
        const np = pol === 'dark' ? 'light' : 'dark';
        const r = btn?.getBoundingClientRect?.(),
          cx = r ? Math.round(r.left + r.width / 2) : undefined,
          cy = r ? Math.round(r.top + r.height / 2) : undefined;
        playSfx(np === 'dark' ? 'toggle_on' : 'toggle_off');
        runReveal(ev || btn, () => {
          pol = np;
          if (isFn(root.__agPrismToggleTheme)) ok(() => root.__agPrismToggleTheme(np, cx, cy));else {
            sa(de(doc), 'data-ag-borealis-polarity', np);
            if (isFn(opts?.toggleTheme)) opts.toggleTheme(np, cx, cy);
            persist({
              themeOverride: np
            });
          }
          renderState();
        });
        return;
      }
      const nx = !readFlags()[key],
        h = de(doc);
      if (key === 'compact') {
        sa(h, 'data-ag-cs-sidebar-compact', nx ? 'on' : 'off');
        persist({
          sidebarCompact: nx
        });
      } else if (key === 'silentPower') {
        const prev = readMot(),
          target = nx ? 'off' : recallMot(),
          lm = nx ? prev : target;
        remMot(lm);
        sa(h, 'data-ag-borealis-motion', target);
        sa(h, 'data-ag-cs-motion', target);
        persist({
          motionLevel: target
        });
        if (lm === 'ultra' || lm === 'standard' || lm === 'subtle') persistPref({
          lastMotion: lm
        });
        emitMot(target, prev);
      } else if (key === 'audio') {
        if (isFn(root.__agBrAudio?.setEnabled)) ok(() => root.__agBrAudio.setEnabled(nx));else {
          sa(de(doc), 'data-ag-br-audio', nx ? 'on' : 'off');
          ok(() => root.localStorage?.setItem?.('ag-br-ceramic-audio', nx ? 'on' : 'off'));
        }
        persistPref({
          soundEnabled: nx
        });
        emitAud(nx);
        if (nx) playSfx('tap');
        renderState();
        return;
      }
      playSfx(nx ? 'toggle_on' : 'toggle_off');
      renderState();
    };
    const p = s => 'ag-br-qs-' + s,
      b = s => 'borealis-qs-' + s;
    const ensureDom = () => {
      if (dead || !doc?.body) return;
      ensureStyle();
      if (popEl && !isDead(popEl)) return;
      const zh = isZh(doc),
        tx = (a, c) => zh ? a : c,
        hid = {
          'aria-hidden': 'true'
        };
      const el = (t, c, x, a) => mk(doc, t, c, x, a),
        on = (n, e, f) => n.addEventListener(e, f);
      const chev = (sz, sw) => app(el('span', 'qs-ch', null, hid), app(baseSvg(doc, sz, '0 0 24 24', sw), mkSvg(doc, 'path', {
        d: 'M9 6l6 6-6 6'
      })));
      popEl = el('section', p('popover'), null, {
        id: POPOVER_ID,
        [OWNED]: '1',
        'data-testid': 'borealis-quick-settings',
        role: 'dialog',
        'data-open': 'false',
        'aria-hidden': 'true'
      });
      const top = el('div', p('sheet-top'), null, {
        role: 'button',
        tabindex: '0',
        'data-testid': b('account-card')
      });
      accAv = el('span', 'qs-av', null, hid);
      accImg = el('img', 'qs-av-img', null, {
        alt: '',
        referrerpolicy: 'no-referrer'
      });
      accImg.addEventListener?.('error', () => ra(accAv, 'data-has-img'));
      accCore = el('span', 'qs-avc', 'A');
      app(accAv, accImg, accCore);
      accName = el('span', 'qs-an', 'Antigravity');
      accSub = el('span', 'qs-as', '');
      accBd = el('span', '', '');
      app(top, accAv, app(el('span', 'qs-ai'), accName, accSub), app(el('span', 'qs-bd'), accBd, chev(11, 2)));
      on(top, 'click', () => openNative(ancEl, 'Account'));
      on(top, 'keydown', ev => {
        if (ev.target === top && (ev.key === 'Enter' || ev.key === ' ')) {
          ev.preventDefault?.();
          openNative(ancEl, 'Account');
        }
      });
      const mid = el('div', p('sheet-mid')),
        scLbl = tx('阅读缩放', 'Reading scale');
      slLblT = el('span', '', scLbl);
      slLvl = el('span', 'qs-lv', `${scVal}%`);
      const sLbl = app(el('span', 'qs-sl'), slLblT, el('span', 'qs-sp', '·', hid), slLvl),
        stops = el('div', 'qs-sts');
      stopBtns.clear();
      SCALES.forEach((sc, idx) => {
        if (idx > 0) app(stops, el('span', 'qs-sep', '/', hid));
        const sb = el('button', p('stop'), `${sc}%`, {
          type: 'button',
          'data-scale': sc,
          'aria-label': `${scLbl} ${sc}%`
        });
        on(sb, 'click', () => {
          playSfx('tap');
          setReadingScale(sc);
        });
        stopBtns.set(sc, sb);
        app(stops, sb);
      });
      slEl = el('div', p('slider'), null, {
        role: 'slider',
        tabindex: '0',
        'aria-valuemin': '90',
        'aria-valuemax': '120',
        'data-dragging': 'false'
      });
      app(slEl, app(el('div', 'qs-fl'), app(el('span', 'qs-aa', null, hid), createAaSvg(doc))), el('div', 'qs-th', null, hid), el('div', 'qs-rs', null, hid), el('span', 'qs-dt', null, hid));
      const track = ev => {
        const r = ratioFromX(ev.clientX);
        applySlider(r, clamp(0, Math.round(r * 3), 3));
      };
      on(slEl, 'pointerdown', ev => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        ev.preventDefault?.();
        slEl.focus?.();
        drag = true;
        ptr = ev.pointerId ?? 1;
        sa(slEl, 'data-dragging', 'true');
        ok(() => slEl.setPointerCapture?.(ptr));
        track(ev);
      });
      on(slEl, 'pointermove', ev => {
        if (drag && (ptr === null || ev.pointerId === undefined || ptr === ev.pointerId)) track(ev);
      });
      const endD = ev => {
        if (!drag || ptr !== null && ev.pointerId !== undefined && ptr !== ev.pointerId) return;
        drag = false;
        ok(() => slEl.hasPointerCapture?.(ptr) && slEl.releasePointerCapture?.(ptr));
        ptr = null;
        sa(slEl, 'data-dragging', 'false');
        setReadingScale(SCALES[clamp(0, Math.round(ratioFromX(ev.clientX) * 3), 3)]);
      };
      on(slEl, 'pointerup', endD);
      on(slEl, 'pointercancel', endD);
      on(slEl, 'keydown', ev => {
        const cur = Math.max(0, SCALES.indexOf(scVal)),
          nxt = ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? clamp(0, cur - 1, 3) : ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? clamp(0, cur + 1, 3) : ev.key === 'Home' ? 0 : ev.key === 'End' ? 3 : null;
        if (nxt !== null) {
          ev.preventDefault?.();
          setReadingScale(SCALES[nxt]);
        }
      });
      const palRow = el('div', p('palette-row'));
      palLbl = el('span', 'qs-sl', '');
      palName = el('span', p('palette-name'), '');
      const palSws = el('div', p('swatches'), null, {
        role: 'radiogroup',
        'aria-label': tx('画室色调', 'Studio')
      });
      swRefs.clear();
      for (const [pid, zn, en] of PRESETS) {
        const lb = tx(zn, en);
        const sb = el('button', p('swatch'), null, {
          type: 'button',
          'data-preset': pid,
          'data-active': '0',
          'aria-pressed': 'false',
          'aria-label': lb,
          title: lb
        });
        on(sb, 'click', ev => {
          playSfx('tap');
          runReveal(ev || sb, () => {
            if (isFn(root.__agPrismBorealis?.setHomePreset)) root.__agPrismBorealis.setHomePreset(pid, {
              syncPolarity: false
            });else {
              sa(de(doc), 'data-ag-borealis-preset', pid);
              persist({
                borealisHomePreset: pid
              });
            }
            renderState();
          });
        });
        swRefs.set(pid, [sb, zn, en]);
        app(palSws, sb);
      }
      app(palRow, app(el('div', p('palette-hd')), palLbl, palName), palSws);
      const orbRow = el('div', p('orb-row'));
      orbLbl = el('span', 'qs-sl', '');
      orbSeg = el('div', p('orb-seg'), null, {
        role: 'radiogroup',
        'data-testid': b('orb-mode-seg')
      });
      orbRefs.clear();
      for (const [m, zn, en, zt, et] of ORB_MODES) {
        const ob = el('button', p('orb-btn'), tx(zn, en), {
          type: 'button',
          'data-orb-mode': m,
          'data-testid': b(`orb-mode-${m}`),
          'data-active': '0',
          'aria-pressed': 'false'
        });
        on(ob, 'click', () => setOrbMode(m));
        orbRefs.set(m, [ob, zn, en, zt, et]);
        app(orbSeg, ob);
      }
      app(orbRow, orbLbl, orbSeg);
      const grid = el('div', 'qs-gr');
      tileRefs.clear();
      for (const pair of TILE_PAIRS) {
        const rowEl = el('div', 'qs-rw');
        for (const key of pair) {
          const attrs = {
            type: 'button',
            'data-qs-key': key,
            'aria-pressed': 'false',
            'data-flex': 'equal'
          };
          if (key === 'audio') {
            attrs['data-testid'] = b('audio-toggle');
            attrs['data-active'] = '0';
          }
          const tb = el('button', p('tile'), null, attrs);
          const tEl = el('span', 'qs-tt', ''),
            sEl = el('span', 'qs-su', '');
          app(tb, createTileIcon(doc, key), app(el('span', 'qs-tx'), tEl, sEl));
          on(tb, 'click', ev => onTile(key, tb, ev));
          tileRefs.set(key, {
            btn: tb,
            tEl,
            sEl
          });
          app(rowEl, tb);
        }
        app(grid, rowEl);
      }
      app(mid, app(el('div', 'qs-sb'), app(el('div', 'qs-sh'), sLbl, stops), slEl), palRow, orbRow, grid);
      const fullBtn = el('button', 'qs-fu', null, {
        type: 'button',
        'data-testid': 'borealis-open-full-settings'
      });
      fullLbl = el('span', '', '');
      const kbd = el('kbd', 'qs-kb', /mac/i.test(String(root.navigator?.platform || '')) ? '⌘,' : 'Ctrl+,');
      app(fullBtn, app(el('span', 'qs-flx'), createGearSvg(doc), fullLbl), app(el('span', 'qs-frx'), kbd, chev(13, 1.8)));
      on(fullBtn, 'click', () => openNative(ancEl, null));
      app(popEl, top, mid, app(el('div', p('sheet-bot')), fullBtn));
      app(doc.body, popEl);
    };
    const renderState = () => {
      if (!popEl || dead) return;
      const zh = isZh(doc),
        tx = (a, c) => zh ? a : c,
        prof = readProf(zh);
      if (accCore) {
        txSet(accCore, prof.initial);
        sp(accCore, '--qs-av-bg', prof.bg || null);
        sp(accCore, '--qs-av-fg', prof.bg ? '#ffffff' : null);
      }
      if (accAv && accImg) {
        sa(accAv, 'data-priv', prof.hidden ? '1' : '0');
        if (prof.avatarUrl) {
          if (ga(accImg, 'src') !== prof.avatarUrl) sa(accImg, 'src', prof.avatarUrl);
          sa(accAv, 'data-has-img', '1');
        } else {
          ra(accAv, 'data-has-img');
          ra(accImg, 'src');
        }
      }
      txSet(accName, prof.name);
      txSet(accSub, prof.sub);
      txSet(accBd, tx('账户', 'Account'));
      txSet(slLblT, tx('阅读缩放', 'Reading scale'));
      txSet(fullLbl, tx('打开完整设置…', 'All settings...'));
      sa(popEl, 'aria-label', tx('快捷设置', 'Quick settings'));
      sa(slEl, 'aria-label', tx('阅读缩放', 'Reading scale'));
      sa(popEl, 'data-open', isOpen ? 'true' : 'false');
      sa(popEl, 'aria-hidden', isOpen ? 'false' : 'true');
      if (!drag) {
        const i = Math.max(0, SCALES.indexOf(scVal));
        applySlider(i / 3, i);
      }
      const flags = readFlags(),
        pr = curPreset();
      txSet(palLbl, tx('画室色调', 'Studio'));
      const prRec = PRESETS.find(x => x[0] === pr);
      txSet(palName, prRec ? tx(prRec[1], prRec[2]) : pr);
      for (const [pid, [sb, zn, en]] of swRefs) {
        const lb = tx(zn, en);
        prs(sb, pid === pr);
        sa(sb, 'aria-label', lb);
        sa(sb, 'title', lb);
      }
      const curOrb = readOrb(),
        orbTitle = tx('首页极光球', 'Home Orb');
      txSet(orbLbl, orbTitle);
      sa(orbSeg, 'aria-label', orbTitle);
      for (const [m, [ob, zn, en, zt, et]] of orbRefs) {
        const tp = tx(zt, et);
        txSet(ob, tx(zn, en));
        prs(ob, m === curOrb);
        sa(ob, 'title', tp);
        sa(ob, 'aria-label', tp);
      }
      const mLbl = zh ? {
        ultra: '全开',
        standard: '标准',
        subtle: '精简'
      }[flags.motionLevel] || '全开' : {
        ultra: 'Full',
        standard: 'Std',
        subtle: 'Subtle'
      }[flags.motionLevel] || 'Full';
      const dict = zh ? {
        themeDark: ['外观极性', '暗色模式', '亮色模式'],
        compact: ['紧凑排布', '紧凑', '舒展'],
        silentPower: ['静默省电', '已开启', mLbl],
        audio: ['陶瓷轻音', '已开启', '已静音']
      } : {
        themeDark: ['Appearance', 'Dark', 'Light'],
        compact: ['Density', 'Compact', 'Roomy'],
        silentPower: ['Silent power', 'On', mLbl],
        audio: ['Sound', 'Ceramic', 'Muted']
      };
      for (const [k, ref] of tileRefs) {
        const on = !!flags[k];
        sa(ref.btn, 'aria-pressed', on ? 'true' : 'false');
        txSet(ref.tEl, dict[k][0]);
        txSet(ref.sEl, on ? dict[k][1] : dict[k][2]);
        if (k === 'audio') {
          const aTip = on ? tx('陶瓷轻音：开（点击静音）', 'Ceramic sound: On (click to mute)') : tx('陶瓷轻音：关（点击开启）', 'Ceramic sound: Off (click to enable)');
          sa(ref.btn, 'data-active', on ? '1' : '0');
          sa(ref.btn, 'title', aTip);
          sa(ref.btn, 'aria-label', aTip);
        }
      }
      for (const [lk, rk] of TILE_PAIRS) {
        const lOn = !!flags[lk],
          rOn = !!flags[rk],
          lR = tileRefs.get(lk),
          rR = tileRefs.get(rk);
        if (!lR || !rR) continue;
        sa(lR.btn, 'data-flex', lOn === rOn ? 'equal' : lOn ? 'wide' : 'narrow');
        sa(rR.btn, 'data-flex', lOn === rOn ? 'equal' : rOn ? 'wide' : 'narrow');
      }
    };
    const clrPos = () => {
      if (posRaf) {
        ok(() => root.cancelAnimationFrame?.(posRaf));
        posRaf = 0;
      }
    };
    const reposition = (preRect, refine) => {
      if (!popEl || dead) return;
      const vw = root.innerWidth || 1280,
        vh = root.innerHeight || 800,
        pw = Math.min(296, Math.max(200, vw - 20)),
        ph = Math.min(lastPh, Math.max(140, vh - 20));
      const anc = ancEl && !isDead(ancEl) ? ancEl : qs(doc, TRIGGER_SEL),
        r = preRect || anc?.getBoundingClientRect?.();
      const vis = !!(r && r.width > 0 && r.height > 0 && r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh);
      const left = clamp(10, vis ? Math.max(10, r.left) : 14, Math.max(10, vw - pw - 10));
      let bot = vis ? Math.max(10, vh - r.top + 10) : Math.min(54, Math.max(10, vh - ph - 10));
      if (vis && vh - bot - ph < 10) bot = Math.max(10, vh - ph - 10);
      popEl.style.left = `${Math.round(left)}px`;
      popEl.style.bottom = `${Math.round(bot)}px`;
      if (refine && !posRaf && isFn(root.requestAnimationFrame)) {
        posRaf = root.requestAnimationFrame(() => {
          posRaf = 0;
          if (dead || !isOpen || !popEl) return;
          const mh = popEl.getBoundingClientRect?.().height;
          if (mh > 80 && Math.abs(mh - lastPh) > 4) {
            lastPh = Math.round(mh);
            reposition(null, false);
          }
        });
      }
    };
    const schedReposition = () => {
      if (dead || !isOpen || !popEl) return;
      if (!isFn(root.requestAnimationFrame)) {
        reposition(null, false);
        return;
      }
      clrPos();
      posRaf = root.requestAnimationFrame(() => {
        posRaf = 0;
        if (!dead && isOpen && popEl) reposition(null, true);
      });
    };
    const syncTrig = () => {
      const b = ancEl && !isDead(ancEl) ? ancEl : qs(doc, TRIGGER_SEL);
      if (b) {
        if (isOpen) sa(b, SETTINGS_OPEN, '1');else ra(b, SETTINGS_OPEN);
      }
    };
    const open = tr => {
      if (!dead) {
        if (cssT) {
          ok(() => root.clearTimeout?.(cssT));
          cssT = 0;
        }
        mods.warmSheet?.('pop', 560, 1);
        ensureStyle();
        if (stEl) stEl.disabled = false;
        if (tr) ancEl = tr;
        const preR = (ancEl && !isDead(ancEl) ? ancEl : qs(doc, TRIGGER_SEL))?.getBoundingClientRect?.();
        ensureDom();
        isOpen = true;
        mountScrim();
        renderState();
        reposition(preR, true);
        syncTrig();
      }
    };
    const dropPop = () => {
      if (popEl) {
        rm(popEl);
        popEl = null;
      }
      accAv = accImg = accCore = accName = accSub = accBd = slEl = slLvl = fullLbl = slLblT = palLbl = palName = orbLbl = orbSeg = null;
      stopBtns.clear();
      tileRefs.clear();
      swRefs.clear();
      orbRefs.clear();
    };
    const close = imm => {
      if (!isOpen && !popEl && !scrEl) return;
      isOpen = false;
      drag = false;
      ptr = null;
      clrPos();
      if (popEl) {
        sa(popEl, 'data-open', 'false');
        sa(popEl, 'aria-hidden', 'true');
      }
      unmountScrim(Boolean(imm));
      syncTrig();
      if (cssT) {
        ok(() => root.clearTimeout?.(cssT));
        cssT = 0;
      }
      if (imm || !isFn(root.setTimeout)) {
        dropPop();
        if (stEl) stEl.disabled = true;
        mods.reclaimSheet?.('pop', 180, 1);
      } else {
        mods.reclaimSheet?.('pop', 360, 1);
        cssT = root.setTimeout(() => {
          cssT = 0;
          if (!dead && !isOpen) {
            dropPop();
            if (stEl) stEl.disabled = true;
          }
        }, 320);
      }
    };
    const toggle = tr => {
      if (isOpen) close();else open(tr);
    };
    const setupListeners = () => {
      if (lsns.length || !doc?.addEventListener) return;
      addL(doc, 'click', ev => {
        if (dead || passClk) return;
        const btn = cl(ev.target, TRIGGER_SEL);
        if (!btn || ev.shiftKey || ev.ctrlKey || ev.metaKey || ev.altKey) return;
        ev.preventDefault?.();
        ev.stopPropagation?.();
        ev.stopImmediatePropagation?.();
        toggle(btn);
      }, true);
      addL(doc, 'pointerdown', ev => {
        if (isOpen && ev.isTrusted !== false && popEl && !popEl.contains?.(ev.target) && !cl(ev.target, TRIGGER_SEL)) close();
      }, true);
      addL(doc, 'keydown', ev => {
        if (!isOpen || ev.key !== 'Escape') return;
        ev.preventDefault?.();
        ev.stopPropagation?.();
        const ret = ancEl;
        close();
        ok(() => ret?.focus?.());
      }, true);
      for (const ev of ['resize', 'ag-borealis-sidebar-toggle']) addL(root, ev, () => {
        if (isOpen) schedReposition();
      }, false);
      addL(root, 'ag-br:audio-change', () => {
        if (popEl) renderState();
      }, false);
      addL(root, 'ag-br:orb-mode-change', ev => {
        const m = normOrb(ev?.detail?.orbMode);
        if (m) cfgOrb = m;
        if (popEl) renderState();
      }, false);
      addL(root, 'ag-br:motion-change', ev => {
        const m = normMot(ev?.detail?.motionLevel) || readMot();
        if (m !== 'off') remMot(m);
        if (popEl) renderState();
      }, false);
      if (!motObs && de(doc) && isFn(root.MutationObserver)) {
        motObs = new root.MutationObserver(() => {
          const m = readMot();
          if (m !== 'off') remMot(m);
          if (popEl) renderState();
        });
        ok(() => motObs.observe(de(doc), {
          attributes: true,
          attributeFilter: ['data-ag-borealis-motion', 'data-ag-cs-motion', 'data-ag-cs-perf-mode', ORB_ATTR]
        }));
      }
      const initM = readMot();
      if (initM !== 'off') remMot(initM);
    };
    const sync = (np, cfg) => {
      if (dead) return;
      pol = np === 'light' ? 'light' : np === 'dark' ? 'dark' : opts?.getPolarity?.() || pol;
      const cSc = Number(cfg?.themePrefs?.borealis?.readingScale);
      if (SCALES.includes(cSc)) scVal = cSc;else {
        const lsSc = Number(ok(() => root.localStorage?.getItem?.(SCALE_KEY)));
        if (SCALES.includes(lsSc)) scVal = lsSc;
      }
      const cOrb = normOrb(cfg?.currentThemePrefs?.orbMode) || normOrb(cfg?.themePrefs?.borealis?.orbMode);
      if (cOrb) cfgOrb = cOrb;
      applyScale(scVal);
      setupListeners();
      ensureStyle();
      if (isOpen && popEl) {
        renderState();
        schedReposition();
      }
    };
    const destroy = () => {
      if (dead) return;
      dead = true;
      if (cssT) {
        ok(() => root.clearTimeout?.(cssT));
        cssT = 0;
      }
      close(true);
      dropScrim();
      clrNav();
      for (const [t, ev, fn, cap] of lsns) ok(() => t.removeEventListener?.(ev, fn, cap));
      lsns.length = 0;
      if (motObs) {
        ok(() => motObs.disconnect?.());
        motObs = null;
      }
      dropPop();
      rm(stEl);
      stEl = ancEl = null;
      sp(de(doc), '--v4-reading-scale', null);
      ra(de(doc), SCALE_ATTR);
    };
    applyScale(scVal);
    setupListeners();
    ensureStyle();
    return {
      sync,
      toggle,
      open,
      close,
      reposition,
      setReadingScale,
      destroy,
      getDebugState: () => ({
        open: isOpen,
        scrimMounted: Boolean(scrEl && !isDead(scrEl)),
        polarity: pol,
        preset: curPreset(),
        orbMode: readOrb(),
        readingScale: scVal,
        ...readFlags()
      })
    };
  }
  mods.createQuickSettingsController = createQuickSettingsController;
})(typeof window !== 'undefined' ? window : globalThis);

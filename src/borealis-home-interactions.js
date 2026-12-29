(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createHomeInteractionsUnit = function ({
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
  }) {
    function attachMagnetic6px(node, opts = {}) {
      if (!isFn(node?.addEventListener)) return;
      const mx = Number(opts.maxPx) > 0 ? Number(opts.maxPx) : 6,
        dis = isFn(opts.isDisabled) ? opts.isDisabled : () => false,
        addL = isFn(opts.listen) ? opts.listen : (t, ev, fn, o) => t.addEventListener(ev, fn, o);
      let cr = null,
        raf = 0,
        lx = 0,
        ly = 0;
      const flush = () => {
        raf = 0;
        if (!cr || !cr.width || !cr.height) return;
        sp(node, '--mag-x', `${fx(clamp((lx - (cr.left + cr.width * 0.5)) / (cr.width * 0.5) * mx, -mx, mx), 1)}px`);
        sp(node, '--mag-y', `${fx(clamp((ly - (cr.top + cr.height * 0.5)) / (cr.height * 0.5) * mx, -mx, mx), 1)}px`);
      };
      addL(node, 'pointerenter', () => {
        if (!dis()) cr = rect(node);
      }, {
        passive: true
      });
      addL(node, 'pointermove', ev => {
        if (dis()) return;
        if (!cr) cr = rect(node);
        lx = ev.clientX;
        ly = ev.clientY;
        if (!raf) raf = rAF(flush) || (flush(), 0);
      }, {
        passive: true
      });
      addL(node, 'pointerleave', () => {
        cAF(raf);
        raf = 0;
        cr = null;
        sp(node, '--mag-x', '0px');
        sp(node, '--mag-y', '0px');
      }, {
        passive: true
      });
    }
    function createInspirationRowController(doc, hooks = {}) {
      const row = mkNode(doc, 'div', 'hv4-inspire-row ag-br-inspire-row', {
          'data-testid': 'borealis-home-inspire-row',
          'data-bloom': 'false'
        }),
        btns = [],
        lbls = [],
        beads = [];
      let deck = buildSparks(null),
        page = 0,
        ctxSig = '',
        curDefs = [],
        spinT = 0,
        swapT = 0,
        dead = false;
      for (let i = 0; i < 4; i += 1) {
        const b = mkNode(doc, 'button', 'hv4-inspire-bubble ag-br-inspire-bubble', {
            type: 'button'
          }),
          dot = mkNode(doc, 'span', 'ag-br-inspire-bead', {
            'aria-hidden': 'true'
          }),
          tx = mkNode(doc, 'span', '', null, '');
        sp(b, '--idx', i);
        addAll(b, [dot, tx]);
        attachMagnetic6px(b, {
          maxPx: 6,
          isDisabled: hooks.isDisabled,
          listen: hooks.listen
        });
        b.addEventListener('pointerdown', ev => {
          ev.preventDefault();
        });
        b.addEventListener('click', ev => {
          ev.stopPropagation();
          if (curDefs[i]) hooks.onSelect?.(curDefs[i]);
        });
        btns.push(b);
        lbls.push(tx);
        beads.push(dot);
        row.appendChild(b);
      }
      const rfBtn = mkNode(doc, 'button', 'ag-br-inspire-refresh', {
        type: 'button',
        'data-testid': 'borealis-home-inspire-refresh',
        'aria-label': '换一批灵感',
        title: '换一批'
      });
      if (isFn(doc?.createElementNS)) {
        const ns = (t, a) => {
          const n = doc.createElementNS(SVG_NS, t);
          for (const [k, v] of Object.entries(a)) sa(n, k, v);
          return n;
        };
        const sv = ns('svg', {
            viewBox: '0 0 16 16',
            width: 13,
            height: 13,
            fill: 'none',
            'aria-hidden': 'true'
          }),
          bs = {
            stroke: 'currentColor',
            'stroke-width': '1.6',
            'stroke-linecap': 'round'
          };
        addAll(sv, [ns('path', {
          ...bs,
          d: 'M13.2 8a5.2 5.2 0 1 1-1.4-3.55'
        }), ns('path', {
          ...bs,
          'stroke-linejoin': 'round',
          d: 'M12.2 2.4v2.7h-2.7'
        })]);
        rfBtn.appendChild(sv);
      }
      attachMagnetic6px(rfBtn, {
        maxPx: 4,
        isDisabled: hooks.isDisabled,
        listen: hooks.listen
      });
      rfBtn.addEventListener('pointerdown', ev => {
        ev.preventDefault();
      });
      const applyPage = () => {
        const pages = Math.max(1, Math.ceil(deck.length / 4));
        page = (page % pages + pages) % pages;
        curDefs = [];
        for (let i = 0; i < 4; i += 1) {
          const d = deck[(page * 4 + i) % deck.length] || INSPIRATION_BUBBLES[i];
          curDefs.push(d);
          sa(btns[i], 'data-inspire-id', d.id);
          beads[i].style.background = d.bead;
          lbls[i].textContent = d.label;
        }
      };
      const rotate = () => {
        if (dead) return;
        page += 1;
        if (hooks.isDisabled?.() || !isFn(root.setTimeout)) {
          applyPage();
          hooks.onRefresh?.(page);
          return;
        }
        spinT = clearT(spinT);
        swapT = clearT(swapT);
        sa(rfBtn, 'data-spinning', 'true');
        sa(row, 'data-swapping', 'true');
        swapT = setT(() => {
          swapT = 0;
          if (dead) return;
          applyPage();
          ra(row, 'data-swapping');
        }, 115);
        spinT = setT(() => {
          spinT = 0;
          if (!dead) ra(rfBtn, 'data-spinning');
        }, 450);
        hooks.onRefresh?.(page);
      };
      rfBtn.addEventListener('click', ev => {
        ev.stopPropagation();
        rotate();
      });
      row.appendChild(rfBtn);
      applyPage();
      return {
        el: row,
        getCount: () => btns.length,
        getPage: () => page,
        getCurrentSparks: () => curDefs.slice(),
        refresh: rotate,
        isVisible: () => ga(row, 'data-bloom') === 'true',
        syncContext(homeEl) {
          if (dead) return;
          const ctx = readWsCtx(doc, homeEl);
          if (ctx.sig === ctxSig) return;
          ctxSig = ctx.sig;
          deck = buildSparks(ctx);
          applyPage();
        },
        syncPosition(sr, br, bR) {
          if (!row.isConnected || !sr || sr.height < 120) return;
          const maxT = bR && bR.top > sr.top ? Math.max(24, bR.top - sr.top - 42) : Math.max(24, sr.height - 96),
            s = row.style;
          if (br && br.height > 10) {
            s.top = `${fx(Math.min(br.bottom - sr.top + 10, maxT), 1)}px`;
            s.left = `${fx(br.left + br.width * 0.5 - sr.left, 1)}px`;
            s.width = `${Math.min(692, Math.max(260, Math.round(br.width)))}px`;
          } else {
            s.top = `${fx(maxT, 1)}px`;
            s.left = '50%';
            s.width = 'min(692px, calc(100% - 48px))';
          }
        },
        syncBloom({
          introReady,
          islandOpen,
          hasPayload,
          focused
        } = {}) {
          sa(row, 'data-bloom', Boolean(introReady && !islandOpen && !hasPayload));
          sa(row, 'data-composer-focused', Boolean(focused));
        },
        destroy() {
          dead = true;
          spinT = clearT(spinT);
          swapT = clearT(swapT);
          row.remove?.();
        }
      };
    }
    const createGlanceRowController = (doc, h) => hh.createGlanceRowController?.(doc, h) || null;
    function createHomeIntroController(doc, h = {}) {
      const DUR = 800;
      let raf = 0,
        t0 = 0,
        done = false,
        cRdy = false,
        dead = false;
      const eCub = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3),
        eBack = (t, ov = 1.45) => {
          const c = clamp(t, 0, 1);
          return 1 + (ov + 1) * Math.pow(c - 1, 3) + ov * Math.pow(c - 1, 2);
        },
        stop = () => {
          cAF(raf);
          raf = 0;
        };
      function clear() {
        sa(h.getStage?.(), 'data-intro', 'done');
        h.setFluidIntro?.({
          archScale: 1,
          podiumScale: 1,
          podiumRotDeg: 0
        });
        for (const el of [h.getOrbDrop?.(), ...(h.getComposerEls?.() || [])]) if (el?.style) {
          el.style.opacity = '';
          el.style.transform = '';
        }
        for (const el of h.getChromeEls?.() || []) if (el?.style) el.style.opacity = '';
        h.clearPianoIntro?.();
      }
      const finish = () => {
        stop();
        done = true;
        clear();
        if (!cRdy) {
          cRdy = true;
          h.onComposerReady?.();
        }
        h.onDone?.();
      };
      function applyAt(ms) {
        if (dead) return;
        if (ms >= DUR) return finish();
        sa(h.getStage?.(), 'data-intro', 'active');
        const t = Math.max(0, ms),
          uF = clamp(t / 340, 0, 1);
        h.setFluidIntro?.({
          archScale: 0.56 + 0.44 * eCub(uF),
          podiumScale: 0.08 + 0.92 * eBack(uF, 1.35),
          podiumRotDeg: -14 * (1 - eCub(uF))
        });
        const od = h.getOrbDrop?.();
        if (od?.style) {
          const uO = clamp((t - 150) / 380, 0, 1);
          if (uO <= 0) {
            od.style.opacity = '0';
            od.style.transform = 'translate3d(0,-84px,0) scale(0.72)';
          } else {
            const oe = eBack(uO, 1.55);
            od.style.opacity = fx(Math.min(1, uO / 0.24), 3);
            od.style.transform = `translate3d(0,${fx(-84 * (1 - oe))}px,0) scale(${fx(0.72 + 0.28 * oe, 4)})`;
          }
        }
        h.setPianoIntro?.(t, eCub);
        const eC = eCub((t - 420) / 340);
        for (const el of h.getComposerEls?.() || []) if (el?.style) {
          el.style.opacity = fx(eC, 3);
          el.style.transform = `translate3d(0,${fx(18 * (1 - eC))}px,0)`;
        }
        if (!cRdy && t >= 480) {
          cRdy = true;
          h.onComposerReady?.();
        }
        const cOp = fx(eCub((t - 480) / 320), 3);
        for (const el of h.getChromeEls?.() || []) if (el?.style) el.style.opacity = cOp;
      }
      function start() {
        if (dead) return;
        stop();
        done = cRdy = false;
        if (isOff(h) || doc?.hidden || !hasR()) return finish();
        t0 = pnow();
        applyAt(0);
        const tick = now => {
          raf = 0;
          if (dead) return;
          if (doc?.hidden || isOff(h)) return finish();
          applyAt(now - t0);
          if (!done) raf = rAF(tick);
        };
        raf = rAF(tick);
      }
      return {
        start,
        finish,
        applyAt,
        isDone: () => done,
        getState: () => ({
          done,
          active: Boolean(raf),
          durationMs: DUR
        }),
        destroy() {
          dead = true;
          stop();
          clear();
        }
      };
    }
    function createHomeRailJellyController(doc, h = {}) {
      const svg = doc.createElementNS(SVG_NS, 'svg'),
        pe = doc.createElementNS(SVG_NS, 'path');
      sa(svg, 'class', 'ag-br-rail-jelly-svg');
      sa(svg, OWNED, '1');
      sa(svg, 'aria-hidden', 'true');
      sa(svg, 'data-active', 'false');
      sa(pe, 'class', 'ag-br-rail-jelly-path');
      ap(svg, pe);
      let raf1 = 0,
        raf2 = 0,
        stT = 0,
        dead = false,
        lB = 0,
        mEB = 0,
        mCB = 0,
        mBr = 1;
      const setV = (stg, x, sc, cx) => {
        sp(stg, '--ag-br-stage-x', x);
        sp(stg, '--ag-br-stage-scale', sc);
        sp(stg, '--ag-br-clock-x', cx);
      };
      const clr = () => {
        sa(svg, 'data-active', 'false');
        setV(h.getStage?.(), '0px', '1', '0px');
      };
      const stop = () => {
        cAF(raf1);
        cAF(raf2);
        raf1 = raf2 = 0;
        stT = clearT(stT);
        clr();
      };
      function trigger(nx) {
        if (dead || isOff(h) || doc?.hidden || (Number(root.innerWidth) || 1280) <= 820) return stop();
        const stg = h.getStage?.();
        if (!stg) return;
        const exp = Boolean(nx);
        cAF(raf1);
        cAF(raf2);
        raf1 = raf2 = 0;
        stT = clearT(stT);
        lB = exp ? 12 : -12;
        if (lB > mEB) mEB = lB;
        if (lB < mCB) mCB = lB;
        mBr = 0.992;
        sa(svg, 'data-active', 'false');
        setV(stg, exp ? '-12px' : '12px', '0.992', exp ? '-14px' : '14px');
        if (!hasR()) {
          clr();
          h.onSettled?.();
          return;
        }
        raf1 = rAF(() => {
          raf1 = 0;
          if (dead) return;
          raf2 = rAF(() => {
            raf2 = 0;
            if (dead) return;
            setV(h.getStage?.(), '0px', '1', '0px');
          });
        });
        stT = setT(() => {
          stT = 0;
          if (!dead && !doc?.hidden && !isOff(h)) h.onSettled?.();
        }, 260);
      }
      return {
        el: svg,
        trigger,
        stop,
        getStats: () => ({
          active: Boolean(raf1 || raf2 || stT),
          lastBulgePx: lB,
          maxExpandBulgePx: mEB,
          minCollapseBulgePx: mCB,
          minBreathScale: mBr
        }),
        destroy() {
          dead = true;
          stop();
          svg.remove?.();
        }
      };
    }
    function createOrbGazeController(hooks = {}) {
      const ORDER = ['drag', 'popover', 'send', 'typing', 'hover', 'cursor', 'rail', 'idle'],
        slots = Object.create(null);
      let rTmr = 0,
        locked = false,
        active = null,
        lx = null,
        ly = null;
      function flush() {
        let ns = null,
          nx = null,
          ny = null;
        if (!locked) for (const k of ORDER) {
          const e = slots[k];
          if (e && fin(e.x) && fin(e.y)) {
            ns = k;
            nx = e.x;
            ny = e.y;
            break;
          }
        }
        active = ns;
        if (nx === lx && ny === ly) return;
        lx = nx;
        ly = ny;
        hooks.applyTarget?.(nx, ny, ns);
      }
      const setSource = (s, x, y) => {
        if (x == null || y == null || !fin(x) || !fin(y)) delete slots[s];else slots[s] = {
          x,
          y
        };
        flush();
      };
      return {
        setSource,
        guideComposer(box, tLen) {
          if (!box) return setSource('typing', null, null);
          const r = rect(findComposerEditor(box) || box);
          if (r && r.width > 0 && r.height > 0) {
            const n = typeof tLen === 'number' ? tLen : readComposerText(box).length;
            setSource('typing', r.left + r.width * Math.min(0.84, 0.16 + Math.min(n, 42) * 0.016), r.top + Math.min(r.height * 0.52, 26));
          }
        },
        triggerRailGlance(open, o) {
          rTmr = clearT(rTmr);
          if (!o || !fin(o.cx) || !fin(o.cy)) return;
          setSource('rail', o.cx + (open ? 245 : -245), o.cy - 14);
          rTmr = setT(() => {
            rTmr = 0;
            setSource('rail', null, null);
          }, 400);
        },
        setLocked(f) {
          locked = Boolean(f);
          flush();
        },
        getActiveSource: () => active,
        clearAll() {
          rTmr = clearT(rTmr);
          for (const k of ORDER) delete slots[k];
          locked = false;
          flush();
        }
      };
    }
    function createVelvetAssetLoader({
      isAlive,
      after,
      markReq
    } = {}) {
      let urls = [];
      function fb(rel) {
        const b64 = String(rel).includes('normal') ? VELVET_FALLBACK_B64.normal : VELVET_FALLBACK_B64.pile;
        try {
          if (isFn(root.atob) && isFn(root.Blob) && isFn(root.URL?.createObjectURL)) {
            const bin = root.atob(b64),
              bs = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i += 1) bs[i] = bin.charCodeAt(i);
            const ur = root.URL.createObjectURL(new root.Blob([bs], {
              type: 'image/png'
            }));
            urls.push(ur);
            return ur;
          }
        } catch {}
        return `data:image/png;base64,${b64}`;
      }
      return {
        loadAssetUrl(rel) {
          const alive = isFn(isAlive) ? isAlive : () => true;
          if (!alive()) return new Promise(() => {});
          markReq?.(rel);
          return new Promise(res => {
            const run = n => {
              if (!alive()) return;
              const rty = () => {
                if (!alive()) return;
                if (n < ORB_RETRY_MS.length && isFn(after)) return after(() => run(n + 1), ORB_RETRY_MS[n]);
                res(fb(rel));
              };
              const b = root.__agPrismBorealisAssetBridge;
              if (!b?.loadAssetObjectUrl) return rty();
              Promise.resolve().then(() => b.loadAssetObjectUrl(rel, 'borealis')).then(ur => {
                if (alive()) {
                  if (ur) res(ur);else rty();
                }
              }, rty);
            };
            run(0);
          });
        },
        revokeFallbacks() {
          for (const ur of urls) {
            try {
              root.URL?.revokeObjectURL?.(ur);
            } catch {}
          }
          urls = [];
        }
      };
    }
    function createIdleTheaterController(doc, hooks = {}) {
      let dead = false,
        bCur = 0,
        sCur = 0,
        beats = 0,
        last = null,
        gOn = false,
        gT = 0,
        iv = 0,
        lU = pnow(),
        lB = lU - 4000,
        paused = Boolean(hooks.isSuspended?.());
      const stopIv = () => {
        if (iv) {
          root.clearInterval?.(iv);
          iv = 0;
        }
      };
      const tick = () => {
        if (!dead && !paused && !doc?.hidden && !isOff(hooks) && !hooks.isBusy?.()) {
          const t = pnow();
          if (t - lU >= 8500 && t - lB >= 8500) triggerIdleBeat();
        }
      };
      const startIv = () => {
        if (!dead && !paused && !doc?.hidden && !iv && isFn(root.setInterval)) iv = root.setInterval(tick, 900);
      };
      const setSuspended = flag => {
        const nx = Boolean(flag);
        if (nx === paused && (!nx === Boolean(iv) || dead)) return;
        paused = nx;
        if (paused) {
          stopIv();
          gT = clearT(gT);
          if (gOn) {
            gOn = false;
            hooks.orbLookAt?.(null, null);
          }
        } else {
          lU = pnow();
          startIv();
        }
      };
      const onVis = () => {
        if (dead) return;
        if (doc?.hidden) stopIv();else if (!paused) startIv();
      };
      doc?.addEventListener?.('visibilitychange', onVis, false);
      function yieldActivity() {
        lU = pnow();
        if (gOn) {
          gOn = false;
          gT = clearT(gT);
          hooks.orbLookAt?.(null, null);
        }
      }
      function triggerIdleBeat(exp) {
        if (dead || paused || isOff(hooks) || doc?.hidden) return null;
        const b = typeof exp === 'number' ? (exp % 3 + 3) % 3 : bCur % 3;
        bCur = (b + 1) % 3;
        lB = pnow();
        beats += 1;
        if (b === 0) {
          const t = hooks.spinSculpture?.(sCur);
          sCur = (sCur + 1) % 4;
          if (t && fin(t.screenX) && fin(t.screenY)) {
            gOn = true;
            hooks.orbLookAt?.(t.screenX, t.screenY);
            hooks.orbHappy?.();
            gT = clearT(gT);
            gT = setT(() => {
              gT = 0;
              if (gOn) {
                gOn = false;
                if (!dead) hooks.orbLookAt?.(null, null);
              }
            }, 1850);
            return last = `sculpture_glance:${t.id || 'prop'}`;
          }
        }
        if (b === 1) {
          hooks.sweepTitle?.(0.92, 1.15);
          return last = 'sunlit_wing_sweep';
        }
        hooks.orbRibbonFlourish?.();
        return last = 'orb_ribbon_flourish';
      }
      startIv();
      return {
        yieldActivity,
        triggerIdleBeat,
        setSuspended,
        getStats: () => ({
          beatCount: beats,
          lastLabel: last,
          timerActive: Boolean(iv)
        }),
        destroy() {
          if (dead) return;
          dead = true;
          doc?.removeEventListener?.('visibilitychange', onVis, false);
          gT = clearT(gT);
          stopIv();
        }
      };
    }
    function fillRuler(doc, btn, items, fb) {
      if (!btn) return false;
      const sig = items.length ? items.map(it => `${it.dot || ''}|${it.valFirst ? 1 : 0}|${it.sepBefore ? 1 : 0}|${it.label || ''}|${it.value || ''}`).join(';') : `~${fb || ''}`;
      if (btn._agBrRulerSig === sig) return false;
      btn._agBrRulerSig = sig;
      const mk = (t, c, txt) => mkNode(doc, t, c, null, txt);
      btn.replaceChildren();
      if (!items.length) btn.appendChild(mk('span', 'ag-br-home-stat-lbl', fb));else for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (i > 0 && it.sepBefore) btn.appendChild(mk('span', 'ag-br-ruler-sep', '·'));
        const seg = mk('span', 'ag-br-home-stat-seg');
        if (it.dot) seg.appendChild(mk('span', `ag-br-home-stat-dot ${it.dot}`));
        const vE = it.value ? mk('strong', 'ag-br-home-stat-val', it.value) : null,
          lE = it.label ? mk('span', 'ag-br-home-stat-lbl', it.label) : null;
        for (const el of it.valFirst ? [vE, lE] : [lE, vE]) if (el) seg.appendChild(el);
        btn.appendChild(seg);
      }
      btn.appendChild(mk('span', 'ag-br-ruler-chev', '›'));
      return true;
    }
    const normClk = n => hh.normalizeClockShape ? hh.normalizeClockShape(n) : n === 'Cookie7Sided' || n === 'cookie7' ? 'Cookie7Sided' : n === 'Clover4Leaf' || n === 'clover4' ? 'Clover4Leaf' : 'Square';
    function clkRad(sn, a) {
      const s = normClk(sn);
      return s === 'Cookie7Sided' ? (0.89 + 0.095 * Math.cos(7 * a)) * 44 : s === 'Clover4Leaf' ? (0.82 + 0.175 * Math.cos(4 * a)) * 44 : 0.92 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 3.6) + Math.pow(Math.abs(Math.sin(a)), 3.6), 1 / 3.6) * 44;
    }
    function interpolateClockPath(fS, tS, t) {
      const aN = normClk(fS),
        bN = normClk(tS),
        p = clamp(t, 0, 1),
        kit = root.__agPrismBorealisKitEngine;
      if (isFn(kit?.getMorphPathD)) {
        try {
          const d = kit.getMorphPathD(aN, bN, p, 100);
          if (d) return d;
        } catch {}
      }
      const pts = [];
      for (let i = 0; i < 72; i += 1) {
        const a = i / 72 * Math.PI * 2 - Math.PI * 0.5,
          r0 = clkRad(aN, a),
          r = r0 + (clkRad(bN, a) - r0) * p;
        pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`);
      }
      return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
    }
    function buildClockPath(sn) {
      const s = normClk(sn),
        kit = root.__agPrismBorealisKitEngine;
      if (isFn(kit?.getStaticShapePathD)) {
        try {
          const d = kit.getStaticShapePathD(s, 100);
          if (d) return d;
        } catch {}
      }
      return interpolateClockPath(s, s, 1);
    }
    function computeAnalogDotAvoidDeg(hD, mD) {
      const a = (hD % 360 + 360) % 360,
        b = (mD % 360 + 360) % 360,
        cw = (b - a + 360) % 360;
      return cw >= 180 ? (a + cw * 0.5) % 360 : (b + (360 - cw) * 0.5) % 360;
    }
    if (mods.homeHelpers) Object.assign(mods.homeHelpers, {
      buildClockPath,
      interpolateClockPath,
      computeAnalogDotAvoidDeg
    });
    function createClockController(doc, h = {}) {
      const sh = hh.CLOCK_SHAPES || ['Cookie7Sided', 'Clover4Leaf', 'Square'],
        lbs = hh.CLOCK_SHAPE_LABELS || {},
        saved = readClockPrefs(sh);
      let idx = saved.shapeIdx !== null ? saved.shapeIdx : 0,
        pin = saved.shapeIdx !== null,
        an = Boolean(saved.analog),
        raf = 0,
        dir = 1,
        dIdx = null,
        dAt = 0,
        tmr = 0,
        dead = false;
      let clockLocale = '',
        weekday;
      const mk = (t, c, a, txt) => mkNode(doc, t, c, a, txt),
        ms = (t, a) => {
          const n = doc.createElementNS(SVG_NS, t);
          if (a) for (const [k, v] of Object.entries(a)) sa(n, k, v);
          return n;
        };
      const mkSvg = (cls, kids) => addAll(ms('svg', {
          class: cls,
          viewBox: '0 0 100 100',
          'aria-hidden': 'true'
        }), kids),
        rotG = (deg, child) => addAll(ms('g', {
          transform: `rotate(${deg} 50 50)`
        }), [child]);
      const btn = mk('button', 'ag-br-clock', {
        type: 'button',
        'data-testid': 'borealis-living-clock',
        'aria-label': 'Living M3E clock'
      });
      const pEl = ms('path', {
          class: 'ag-br-clock-body',
          d: buildClockPath ? buildClockPath(sh[idx]) : ''
        }),
        sEl = mkSvg('ag-br-clock-svg', [addAll(ms('g', {
          class: 'ag-br-clock-spin'
        }), [pEl])]);
      const hhEl = mk('span', 'hv4-roll-num'),
        mmEl = mk('span', 'hv4-roll-num'),
        dayEl = mk('span', 'ag-br-clock-day');
      const face = addAll(mk('div', 'ag-br-clock-face'), [addAll(mk('div', 'ag-br-clock-time'), [hhEl, mk('span', 'ag-br-clock-colon', null, ':'), mmEl]), dayEl]);
      const dG = rotG(180, ms('circle', {
          class: 'ag-br-clock-analog-dot',
          cx: 50,
          cy: 20.5,
          r: 3.8
        })),
        hG = rotG(0, ms('rect', {
          class: 'ag-br-clock-analog-hour-rect',
          x: 46.2,
          y: 28.8,
          width: 7.6,
          height: 25,
          rx: 3.8,
          ry: 3.8
        })),
        mG = rotG(0, ms('rect', {
          class: 'ag-br-clock-analog-minute-rect',
          x: 47.3,
          y: 17.5,
          width: 5.4,
          height: 35.2,
          rx: 2.7,
          ry: 2.7
        }));
      addAll(btn, [sEl, face, mkSvg('ag-br-clock-analog', [dG, hG, mG, ms('circle', {
        class: 'ag-br-clock-analog-pivot',
        cx: 50,
        cy: 50,
        r: 3.1
      })])]);
      const pad2 = n => String(n).padStart(2, '0'),
        r50 = (el, deg) => sa(el, 'transform', `rotate(${fx(deg)} 50 50)`);
      function roll(el, txt, force) {
        if (!el) return;
        const prev = ga(el, 'data-val') || el.textContent || '';
        if (prev === txt && !force) return;
        sa(el, 'data-val', txt);
        if (isOff(h) || !prev && !force) {
          el.textContent = txt;
          return;
        }
        el.replaceChildren();
        ap(el, addAll(mk('span', 'hv4-roll-slot'), [mk('span', 'hv4-roll-out', null, prev || txt), mk('span', 'hv4-roll-in', null, txt)]));
        h.after?.(() => {
          if (ga(el, 'data-val') === txt) el.textContent = txt;
        }, 340);
      }
      function syncClockLocale() {
        const html = doc.documentElement;
        const lang = String(ga(html, 'data-ag-cs-lang') || html?.lang || root.navigator?.language || 'en');
        if (lang === clockLocale) return;
        clockLocale = lang;
        try {
          weekday = new Intl.DateTimeFormat(lang, {
            weekday: 'short'
          });
        } catch {
          weekday = new Intl.DateTimeFormat('en', {
            weekday: 'short'
          });
        }
        sa(btn, 'title', /^zh(?:-|$)/i.test(lang) ? '单击切换 M3E 形状，双击切换模拟时钟' : 'Click to change shape. Double-click to switch clock mode.');
      }
      function sync(force) {
        if (dead) return;
        const now = new Date(),
          hr = now.getHours(),
          mn = now.getMinutes();
        roll(hhEl, pad2(hr), Boolean(force));
        roll(mmEl, pad2(mn), Boolean(force));
        syncClockLocale();
        const day = weekday.format(now);
        if (dayEl.textContent !== day) dayEl.textContent = day;
        const hD = (hr % 12 + mn / 60) * 30,
          mD = (mn + now.getSeconds() / 60) * 6,
          dD = typeof computeAnalogDotAvoidDeg === 'function' ? computeAnalogDotAvoidDeg(hD, mD) : (mD + 180) % 360;
        r50(hG, hD);
        r50(mG, mD);
        r50(dG, dD);
        sa(btn, 'data-clock-shape', sh[idx]);
        sa(btn, 'data-clock-mode', an ? 'analog' : 'digital');
      }
      const stopRaf = () => {
        cAF(raf);
        raf = 0;
      };
      function morphTo(ti, inst) {
        const from = sh[idx];
        idx = (ti % sh.length + sh.length) % sh.length;
        const to = sh[idx];
        sa(btn, 'data-clock-shape', to);
        stopRaf();
        if (!buildClockPath) return to;
        if (inst || from === to || isOff(h) || typeof interpolateClockPath !== 'function' || !hasR()) {
          sa(pEl, 'd', buildClockPath(to));
          sEl.style.transform = '';
          return to;
        }
        const t0 = pnow();
        dir = -dir;
        const sgn = dir,
          step = now => {
            if (dead) {
              raf = 0;
              return;
            }
            const u0 = clamp((now - t0) / 440, 0, 1);
            sa(pEl, 'd', interpolateClockPath(from, to, 1 - Math.pow(1 - u0, 3)));
            const b = Math.sin(u0 * Math.PI) * Math.exp(-u0 * 1.65),
              rot = Math.sin(u0 * Math.PI) * 18 * sgn * (1 - u0 * 0.42);
            sEl.style.transform = `scale(${fx(1 + b * 0.12, 4)}) rotate(${fx(rot)}deg)`;
            if (u0 < 1) raf = rAF(step);else {
              raf = 0;
              sa(pEl, 'd', buildClockPath(to));
              sEl.style.transform = '';
            }
          };
        raf = rAF(step);
        return to;
      }
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        const now = pnow();
        if (ev.detail >= 2 && dIdx !== null && now - dAt < 650) return;
        dIdx = idx;
        dAt = now;
        pin = true;
        const ns = morphTo(idx + 1, false);
        writeClockShape(ns);
        sync(!an);
        h.onInteract?.(rect(btn), true, /^zh(?:-|$)/i.test(clockLocale) ? `Pixel M3E 时钟已切换为「${lbs[ns] || ns}」` : 'Clock shape changed');
      });
      btn.addEventListener('dblclick', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const now = pnow();
        if (dIdx !== null && now - dAt < 650 && idx !== dIdx) writeClockShape(morphTo(dIdx, false));
        dIdx = null;
        an = !an;
        writeClockMode(an);
        sync(false);
        h.onInteract?.(rect(btn), false, /^zh(?:-|$)/i.test(clockLocale) ? an ? '已切换为模拟时钟' : '已切换为数字时钟' : an ? 'Analog clock enabled' : 'Digital clock enabled');
      });
      sync(false);
      if (isFn(root.setInterval)) tmr = root.setInterval(() => {
        if (!doc?.hidden && !dead && !h.isSuspended?.()) sync(false);
      }, 15000);
      return {
        el: btn,
        sync,
        stopRaf,
        syncPresetDefault(di, inst) {
          if (!an && !pin && typeof di === 'number') {
            morphTo(di, inst);
            sync(false);
          }
        },
        getState: () => ({
          shape: sh[idx],
          analog: an
        }),
        destroy() {
          dead = true;
          stopRaf();
          if (tmr) {
            root.clearInterval?.(tmr);
            tmr = 0;
          }
        }
      };
    }
    return {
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
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    DOT_PAD,
    DOT_R_FAR,
    DOT_PUSH_MAX,
    DOT_FAR_R,
    DOT_TAU_SCALE,
    DOT_TAU_PUSH,
    DOT_PARALLAX,
    MAG_SIGMA,
    MAG_RESET_MS,
    DOT_BUCKETS,
    WAVE_TAU_UP,
    WAVE_TAU_DN,
    WAVE_BACK_REST_Y,
    WAVE_FRONT_REST_Y,
    DOT_BUCKET_ALPHA,
    DOT_BUCKET_COLOR,
    DOT_BUCKET_WIDTH,
    DOT_FAR_STYLE,
    smoothstep,
    buildPoissonField,
    WAVE_PALETTE,
    TWO_PI,
    STATIC_BACK_HILL_D,
    STATIC_FRONT_HILL_D,
    nowMs,
    qs,
    qsa,
    ga,
    sa,
    ra,
    de,
    normM,
    normP,
    normPol,
    normFps,
    advPace,
    readDomMotion,
    readDomPol,
    hasHole,
    mkSvgWave
  } = root.__agPrismBorealisModules.createAmbientFieldUnit({
    root
  });
  function create(ctx = {}) {
    const doc = ctx.doc || root.document,
      rHost = ctx.root || root;
    const raf = fn => typeof rHost.requestAnimationFrame === 'function' ? rHost.requestAnimationFrame(fn) : 0;
    const caf = id => {
      if (id && typeof rHost.cancelAnimationFrame === 'function') rHost.cancelAnimationFrame(id);
    };
    const setT = (fn, ms) => typeof rHost.setTimeout === 'function' ? rHost.setTimeout(fn, ms) : 0;
    const clrT = id => {
      if (id && typeof rHost.clearTimeout === 'function') rHost.clearTimeout(id);
    };
    let dead = false,
      cvEl = null,
      vpEl = null,
      hostEl = null,
      dotsCanvas = null,
      dotCtx = null,
      waveWrap = null,
      backSvgEl = null,
      frontSvgEl = null,
      backPathEl = null,
      frontPathEl = null,
      cvPtrBound = false;
    let motionLevel = 'ultra',
      preset = 'terracotta',
      polarity = 'light',
      targetFps = '',
      lastDomFps = '';
    let running = false,
      vtPaused = false,
      localBlur = false,
      browserHole = false,
      active = false,
      scrolling = false,
      dragging = false;
    let dotRaf = 0,
      dotResumeTmr = 0,
      dotResizeTmr = 0,
      scrollTmr = 0;
    let dotHovering = false,
      dotActive = false,
      dotTracking = false,
      dotInitDrawn = false,
      dotNeedsRedraw = false,
      dotPendingResume = false,
      dotsAtRest = true;
    let dotPresence = 0,
      lastDotTick = 0,
      lastDotDraw = 0,
      scrollParallaxY = 0,
      targetParallaxY = 0,
      lastDrawnPar = NaN,
      lastAttrPar = '0',
      lastAttrAct = '0',
      lastParAt = -1000;
    let targetX = 0,
      targetY = 0,
      ringX = 0,
      ringY = 0,
      pendX = -9999,
      pendY = -9999,
      pendDirty = false;
    let dotW = 0,
      dotH = 0,
      dotDpr = 1,
      dotCw = 0,
      dotCh = 0,
      dotsDirty = false,
      dotField = null;
    let lastDotsDrawn = 0,
      lastAttrDrawn = 0,
      lastAttrAt = 0,
      inDotStep = false;
    let waveRaf = 0,
      waveResumeTmr = 0,
      waveEnergy = 0,
      backDrift = 0.08,
      frontDrift = 0.22,
      waveBreath = 0,
      lastWaveTick = 0,
      wavePaceAt = 0,
      inWaveStep = false;
    let cvRectCache = null,
      rectCacheAt = 0;
    let navEl = null,
      magActive = false,
      magRaf = 0,
      magTmr = 0,
      magY = 0,
      magX = 0,
      magItems = [],
      magYs = [],
      magCx = 0,
      navRect = null,
      navDirty = true,
      magStyled = new Set();
    const cleanups = [];
    const listen = (t, ev, fn, o) => {
      if (t?.addEventListener) {
        t.addEventListener(ev, fn, o);
        cleanups.push(() => {
          try {
            t.removeEventListener(ev, fn, o);
          } catch {}
        });
      }
    };
    const tierOf = () => {
      const h = de(doc),
        pm = ga(h, 'data-ag-cs-perf-mode'),
        cm = ga(h, 'data-ag-cs-motion'),
        bm = ga(h, 'data-ag-borealis-motion');
      if (pm === 'performance' || cm === 'off' || bm === 'off' || bm === 'reduced' || motionLevel === 'off') return 'performance';
      if (motionLevel === 'subtle' || motionLevel === 'standard') return 'standard';
      return 'ultra';
    };
    const blurred = () => localBlur || ga(de(doc), 'data-ag-cs-win-blur') === '1';
    const readDomFps = () => {
      const h = de(doc);
      return normFps(ga(h, 'data-ag-br-fps') || ga(h, 'data-ag-cs-target-fps') || ga(h, 'data-ag-cs-fps'));
    };
    const resolveFps = () => {
      const dom = readDomFps();
      if (dom && dom !== lastDomFps) {
        lastDomFps = dom;
        targetFps = dom;
      }
      return targetFps || dom || '60';
    };
    const frameStep = () => {
      const h = de(doc),
        pm = ga(h, 'data-ag-cs-perf-mode');
      if (ga(h, 'data-ag-br-battery') === 'on' || ga(h, 'data-ag-cs-battery') === 'on' || pm === 'eco' || blurred()) return 1000 / 30;
      const f = resolveFps();
      return f === 'native' ? 0 : 1000 / (Number(f) || 60);
    };
    const isBusGuarded = () => Boolean(rHost?.__agPrismDomBus?.isTransitionGuarded?.() || root?.__agPrismDomBus?.isTransitionGuarded?.());
    const wSpec = () => (WAVE_PALETTE[polarity] || WAVE_PALETTE.light)[preset] || WAVE_PALETTE.light.terracotta;
    function applyWaveTransform(energy, backOnly = false) {
      const e = energy < 0 ? 0 : energy > 1 ? 1 : energy;
      const bSwell = e > 0 ? Math.sin(waveBreath) * 2.2 * e : 0;
      const fSwell = e > 0 ? Math.cos(waveBreath * 1.27 + 0.9) * 1.8 * e : 0;
      if (backSvgEl?.style) {
        const bx = -((backDrift % 1 + 1) % 1) * 50;
        const by = (1 - e) * WAVE_BACK_REST_Y + bSwell;
        backSvgEl.style.transform = `translate3d(${bx.toFixed(3)}%,${by.toFixed(2)}px,0)`;
      }
      if (!backOnly && frontSvgEl?.style) {
        const fx = -50 + (frontDrift % 1 + 1) % 1 * 50;
        const fy = (1 - e) * WAVE_FRONT_REST_Y + fSwell;
        frontSvgEl.style.transform = `translate3d(${fx.toFixed(3)}%,${fy.toFixed(2)}px,0)`;
      }
    }
    function stopWave() {
      if (waveRaf) {
        caf(waveRaf);
        waveRaf = 0;
      }
      clrT(waveResumeTmr);
      waveResumeTmr = 0;
      lastWaveTick = 0;
      wavePaceAt = 0;
    }
    function canRunWave() {
      return !dead && active && Boolean(backSvgEl || frontSvgEl) && tierOf() === 'ultra' && !blurred() && !scrolling && !doc?.hidden && !vtPaused;
    }
    function stepWave(ts) {
      if (inWaveStep) return;
      inWaveStep = true;
      waveRaf = 0;
      try {
        if (!canRunWave()) {
          lastWaveTick = 0;
          wavePaceAt = 0;
          return;
        }
        if (isBusGuarded()) {
          lastWaveTick = 0;
          wavePaceAt = 0;
          if (!waveResumeTmr) waveResumeTmr = setT(() => {
            waveResumeTmr = 0;
            syncWaveLoop();
          }, 180);
          return;
        }
        const now = typeof ts === 'number' && ts > 0 ? ts : nowMs();
        const step = frameStep();
        if (step > 0 && wavePaceAt > 0 && now >= wavePaceAt && now - wavePaceAt + 0.5 < step) {
          if (running || waveEnergy > 0) waveRaf = raf(stepWave);
          return;
        }
        const dt = lastWaveTick > 0 ? Math.min(0.08, Math.max(0.001, (now - lastWaveTick) / 1000)) : 0.016;
        lastWaveTick = now;
        wavePaceAt = advPace(wavePaceAt, now, step);
        const target = running ? 1 : 0;
        const tau = target > waveEnergy ? WAVE_TAU_UP : WAVE_TAU_DN;
        waveEnergy += (target - waveEnergy) * (1 - Math.exp(-dt / tau));
        if (Math.abs(target - waveEnergy) < 0.012) waveEnergy = target;
        const ease = waveEnergy * waveEnergy * (3 - 2 * waveEnergy);
        backDrift = (backDrift + dt * 0.055 * (0.25 + 0.75 * ease)) % 1;
        frontDrift = (frontDrift + dt * 0.082 * (0.25 + 0.75 * ease)) % 1;
        waveBreath = (waveBreath + dt * (1.15 + 0.55 * ease)) % TWO_PI;
        applyWaveTransform(waveEnergy, false);
        if (running || waveEnergy > 0) {
          waveRaf = raf(stepWave);
        } else {
          lastWaveTick = 0;
          wavePaceAt = 0;
        }
      } finally {
        inWaveStep = false;
      }
    }
    function syncWaveLoop() {
      if (tierOf() !== 'ultra') {
        stopWave();
        waveEnergy = 0;
        applyWaveTransform(0, true);
        return;
      }
      if (!canRunWave()) {
        stopWave();
        return;
      }
      if (!running && waveEnergy === 0) {
        stopWave();
        applyWaveTransform(0, false);
        return;
      }
      if (isBusGuarded()) {
        if (waveRaf) {
          caf(waveRaf);
          waveRaf = 0;
        }
        lastWaveTick = 0;
        if (!waveResumeTmr) waveResumeTmr = setT(() => {
          waveResumeTmr = 0;
          syncWaveLoop();
        }, 180);
        return;
      }
      if (!waveRaf) {
        lastWaveTick = 0;
        wavePaceAt = 0;
        waveRaf = raf(stepWave);
      }
    }
    function applyPalette() {
      if (!hostEl) return;
      const sp = wSpec();
      const t = tierOf();
      sa(hostEl, 'data-tier', t);
      sa(hostEl, 'data-preset', preset);
      sa(hostEl, 'data-polarity', polarity);
      sa(hostEl, 'data-running', running && t === 'ultra' ? '1' : '0');
      if (hostEl.style?.setProperty) {
        hostEl.style.setProperty('--ag-br-wave-col', sp.hex);
      }
    }
    function setDotAttrs(act, drawn, force = false, now = 0) {
      if (!dotsCanvas) return;
      const actS = act ? '1' : '0';
      if (actS !== lastAttrAct || force && ga(dotsCanvas, 'data-dot-active') !== actS) {
        sa(dotsCanvas, 'data-dot-active', actS);
        lastAttrAct = actS;
      }
      if (force && drawn !== lastAttrDrawn || act !== dotActive || lastAttrDrawn === 0 && drawn > 0 || now - lastAttrAt >= 240 && Math.abs(drawn - lastAttrDrawn) >= 4) {
        sa(dotsCanvas, 'data-dot-drawn', String(drawn));
        lastAttrDrawn = drawn;
        lastAttrAt = now;
      }
      const ps2 = String(Math.round(scrollParallaxY * 10) / 10);
      if (ps2 !== lastAttrPar && (force && !scrolling || now === 0 || now - lastParAt >= 200)) {
        sa(dotsCanvas, 'data-dot-parallax', ps2);
        lastAttrPar = ps2;
        lastParAt = now;
      }
    }
    function clearDotCanvas() {
      if (dotCtx && dotCw > 0 && dotCh > 0) {
        try {
          dotCtx.setTransform(1, 0, 0, 1, 0, 0);
          dotCtx.clearRect(0, 0, dotCw, dotCh);
        } catch {}
      }
    }
    function pauseDots() {
      const wasRunning = Boolean(dotRaf || dotActive);
      if (dotRaf) {
        caf(dotRaf);
        dotRaf = 0;
      }
      clrT(dotResumeTmr);
      dotResumeTmr = 0;
      lastDotTick = 0;
      lastDotDraw = 0;
      if (wasRunning) dotPendingResume = true;
      const wasAct = dotActive;
      dotActive = false;
      if (wasAct) setDotAttrs(false, lastDotsDrawn, true, 0);
    }
    function stopDots(clear = true) {
      if (dotRaf) {
        caf(dotRaf);
        dotRaf = 0;
      }
      clrT(dotResumeTmr);
      dotResumeTmr = 0;
      dotHovering = false;
      dotTracking = false;
      dotPresence = 0;
      lastDotTick = 0;
      lastDotDraw = 0;
      lastDotsDrawn = 0;
      pendDirty = false;
      dotPendingResume = false;
      dotsAtRest = true;
      lastDrawnPar = NaN;
      lastParAt = -1000;
      if (dotField) {
        dotField.ps.fill(0);
        dotField.pox.fill(0);
        dotField.poy.fill(0);
      }
      if (clear) {
        clearDotCanvas();
        dotInitDrawn = false;
      }
      const wasAct = dotActive;
      dotActive = false;
      if (wasAct || clear) setDotAttrs(false, 0, true, 0);
    }
    function ensureDotField(w, h) {
      if (!dotsCanvas || w <= 0 || h <= 0) return false;
      if (!dotCtx) dotCtx = dotsCanvas.getContext?.('2d') || null;
      if (!dotCtx) return false;
      const dpr = Math.min(Number(rHost.devicePixelRatio) || 1, 1);
      const cw = Math.max(1, Math.round(w * dpr)),
        ch = Math.max(1, Math.round(h * dpr));
      if (cw !== dotCw || ch !== dotCh) {
        dotsCanvas.width = cw;
        dotsCanvas.height = ch;
        dotCw = cw;
        dotCh = ch;
        dotDpr = dpr;
      }
      if (!dotField || dotsDirty || Math.abs(w - dotW) >= 8 || Math.abs(h - dotH) >= 8) {
        dotW = w;
        dotH = h;
        dotsDirty = false;
        dotField = buildPoissonField(w, h);
        dotsAtRest = true;
        lastDrawnPar = NaN;
      }
      return true;
    }
    const canRunDots = () => !dead && active && Boolean(dotsCanvas) && tierOf() === 'ultra' && !blurred() && !dragging && !doc?.hidden && !vtPaused;
    function ensureDotsScheduled() {
      if (!canRunDots()) return;
      if (isBusGuarded()) {
        dotPendingResume = true;
        if (!dotResumeTmr) dotResumeTmr = setT(() => {
          dotResumeTmr = 0;
          if (canRunDots() && (dotPendingResume || !dotInitDrawn || dotNeedsRedraw)) ensureDotsScheduled();
        }, 180);
        return;
      }
      if (!dotRaf) dotRaf = raf(stepDots);
    }
    function stepDots(ts) {
      if (inDotStep) return;
      inDotStep = true;
      dotRaf = 0;
      try {
        if (!canRunDots()) {
          if (tierOf() !== 'ultra' || dead || !dotsCanvas) stopDots(true);else pauseDots();
          return;
        }
        if (isBusGuarded()) {
          lastDotTick = 0;
          dotPendingResume = true;
          if (dotActive) {
            dotActive = false;
            setDotAttrs(false, lastDotsDrawn, true, 0);
          }
          if (!dotResumeTmr) dotResumeTmr = setT(() => {
            dotResumeTmr = 0;
            ensureDotsScheduled();
          }, 180);
          return;
        }
        const now = typeof ts === 'number' && ts > 0 ? ts : nowMs();
        const step = frameStep();
        if (dotInitDrawn && !dotNeedsRedraw && step > 0 && lastDotDraw > 0 && now >= lastDotDraw && now - lastDotDraw + 0.5 < step) {
          dotRaf = raf(stepDots);
          return;
        }
        if (!cvRectCache || dotsDirty || now - rectCacheAt > 1200) {
          cvRectCache = cvEl?.getBoundingClientRect?.() || null;
          rectCacheAt = now;
        }
        if (!cvRectCache || cvRectCache.width <= 0 || cvRectCache.height <= 0) return;
        if (pendDirty) {
          targetX = pendX - cvRectCache.left;
          targetY = pendY - cvRectCache.top;
          pendDirty = false;
        }
        if (!ensureDotField(cvRectCache.width, cvRectCache.height)) return;
        const dt = lastDotTick > 0 ? Math.min(0.05, Math.max(0.004, (now - lastDotTick) / 1000)) : 0.0167;
        lastDotTick = now;
        if (targetParallaxY === null) {
          const scrollTop = Number(vpEl?.scrollTop);
          targetParallaxY = Number.isFinite(scrollTop) ? scrollTop * DOT_PARALLAX : 0;
        }
        scrollParallaxY = targetParallaxY;
        const targetP = dotHovering ? 1 : 0;
        if (dotHovering) {
          if (!dotTracking && dotPresence < 0.25) dotPresence = 0.25;
          dotTracking = true;
        }
        const pDiff = targetP - dotPresence;
        if (Math.abs(pDiff) < 0.005) dotPresence = targetP;else dotPresence += pDiff * (1 - Math.exp(-dt / (dotHovering ? 0.05 : 0.14)));
        if (dotTracking) {
          ringX = targetX;
          ringY = targetY;
        }
        const f = dotField,
          {
            n,
            px,
            py,
            pj,
            pOrg,
            ps,
            pox,
            poy,
            nearIdx,
            nearSy,
            bHead,
            bNext
          } = f;
        const wrapH = dotH + DOT_PAD * 2,
          rFar2 = DOT_R_FAR * DOT_R_FAR;
        const hasField = dotTracking && dotPresence > 0.001;
        const ctx2 = dotCtx,
          isDark = polarity === 'dark';
        const farStyle = isDark ? DOT_FAR_STYLE.dark : DOT_FAR_STYLE.light;
        const useArc = typeof ctx2.arc === 'function';
        if (!hasField && dotsAtRest) {
          if (dotInitDrawn && !dotNeedsRedraw && scrollParallaxY === lastDrawnPar) {
            dotPendingResume = false;
            lastDotTick = 0;
            dotActive = false;
            setDotAttrs(false, 0, !scrolling, now);
            return;
          }
          ctx2.setTransform(dotDpr, 0, 0, dotDpr, 0, 0);
          ctx2.clearRect(0, 0, dotW, dotH);
          ctx2.fillStyle = farStyle;
          ctx2.globalAlpha = 1;
          ctx2.beginPath();
          for (let i = 0; i < n; i += 1) {
            let sy = py[i] - scrollParallaxY + DOT_PAD;
            sy = sy - Math.floor(sy / wrapH) * wrapH - DOT_PAD;
            if (useArc) {
              ctx2.moveTo(px[i] + DOT_FAR_R, sy);
              ctx2.arc(px[i], sy, DOT_FAR_R, 0, TWO_PI);
            } else if (ctx2.fillRect) {
              ctx2.fillRect(px[i] - DOT_FAR_R, sy - DOT_FAR_R, DOT_FAR_R * 2, DOT_FAR_R * 2);
            }
          }
          if (useArc && typeof ctx2.fill === 'function') ctx2.fill();
          dotInitDrawn = true;
          dotNeedsRedraw = false;
          dotPendingResume = false;
          lastDotDraw = advPace(lastDotDraw, now, step);
          lastDrawnPar = scrollParallaxY;
          lastDotsDrawn = 0;
          lastDotTick = 0;
          dotActive = false;
          setDotAttrs(false, 0, !scrolling, now);
          return;
        }
        const sLerp = 1 - Math.exp(-dt / DOT_TAU_SCALE),
          pLerp = 1 - Math.exp(-dt / DOT_TAU_PUSH);
        const bAlpha = isDark ? DOT_BUCKET_ALPHA.dark : DOT_BUCKET_ALPHA.light;
        const bColor = isDark ? DOT_BUCKET_COLOR.dark : DOT_BUCKET_COLOR.light;
        bHead.fill(-1);
        ctx2.setTransform(dotDpr, 0, 0, dotDpr, 0, 0);
        ctx2.clearRect(0, 0, dotW, dotH);
        ctx2.fillStyle = farStyle;
        ctx2.globalAlpha = 1;
        ctx2.beginPath();
        let nearN = 0,
          maxDelta = 0,
          anyLive = false;
        for (let i = 0; i < n; i += 1) {
          let sy = py[i] - scrollParallaxY + DOT_PAD;
          sy = sy - Math.floor(sy / wrapH) * wrapH - DOT_PAD;
          const prevS = ps[i],
            prevOx = pox[i],
            prevOy = poy[i];
          let tgtD = 0,
            tox = 0,
            toy = 0;
          if (hasField) {
            const dx = px[i] - ringX,
              dy = sy - ringY,
              d2 = dx * dx + dy * dy;
            if (d2 < rFar2) {
              const dist = Math.sqrt(d2),
                u = 1 - dist / DOT_R_FAR;
              const baseD = u * u * (3 - 2 * u);
              const dr = dist - 155,
                ringB = Math.exp(-(dr * dr) / 6272);
              const cSoft = 0.62 + 0.38 * smoothstep(10, 62, dist);
              const rawD = Math.min(1, (baseD * 0.78 + ringB * 0.38) * (0.92 + 0.08 * pOrg[i])) * cSoft;
              tgtD = rawD * dotPresence;
              if (dist > 1) {
                const push = DOT_PUSH_MAX * (ringB * 0.72 + baseD * 0.28) * cSoft * dotPresence / dist;
                tox = dx * push;
                toy = dy * push;
              }
            }
          }
          let ns = prevS,
            nox = prevOx,
            noy = prevOy;
          if (tgtD > 0 || prevS > 0 || prevOx !== 0 || prevOy !== 0) {
            ns = prevS + (tgtD - prevS) * sLerp;
            nox = prevOx + (tox - prevOx) * pLerp;
            noy = prevOy + (toy - prevOy) * pLerp;
            if (tgtD === 0 && ns < 0.002) ns = 0;
            if (tox === 0 && Math.abs(nox) < 0.04) nox = 0;
            if (toy === 0 && Math.abs(noy) < 0.04) noy = 0;
            ps[i] = ns;
            pox[i] = nox;
            poy[i] = noy;
            if (ns > 0 || nox !== 0 || noy !== 0) anyLive = true;
            const ds = Math.abs(ns - prevS),
              dox = Math.abs(nox - prevOx) * 0.02,
              doy = Math.abs(noy - prevOy) * 0.02;
            const dm = ds > dox ? ds > doy ? ds : doy : dox > doy ? dox : doy;
            if (dm > maxDelta) maxDelta = dm;
          }
          if (ns < 0.04) {
            const fx = px[i] + nox,
              fy = sy + noy;
            if (useArc) {
              ctx2.moveTo(fx + DOT_FAR_R, fy);
              ctx2.arc(fx, fy, DOT_FAR_R, 0, TWO_PI);
            } else if (ctx2.fillRect) {
              ctx2.fillRect(fx - DOT_FAR_R, fy - DOT_FAR_R, DOT_FAR_R * 2, DOT_FAR_R * 2);
            }
          } else {
            const b = ns < 0.22 ? 0 : ns < 0.42 ? 1 : ns < 0.62 ? 2 : ns < 0.82 ? 3 : 4;
            nearIdx[nearN] = i;
            nearSy[nearN] = sy;
            bNext[nearN] = bHead[b];
            bHead[b] = nearN;
            nearN += 1;
          }
        }
        if (useArc && typeof ctx2.fill === 'function') ctx2.fill();
        if (nearN > 0) {
          ctx2.lineCap = 'round';
          for (let b = 0; b < DOT_BUCKETS; b += 1) {
            let k = bHead[b];
            if (k < 0) continue;
            ctx2.globalAlpha = bAlpha[b];
            ctx2.strokeStyle = bColor[b];
            ctx2.lineWidth = DOT_BUCKET_WIDTH[b];
            ctx2.beginPath();
            for (; k >= 0; k = bNext[k]) {
              const i = nearIdx[k],
                d = ps[i],
                half = 1.525 * d * (0.94 + 0.06 * d);
              const fx = px[i] + pox[i],
                fy = nearSy[k] + poy[i];
              const ang = Math.atan2(fy - ringY, fx - ringX) + pj[i] * 0.22;
              const ca = Math.cos(ang) * half,
                sa2 = Math.sin(ang) * half;
              ctx2.moveTo(fx - ca, fy - sa2);
              ctx2.lineTo(fx + ca, fy + sa2);
            }
            ctx2.stroke();
          }
          ctx2.globalAlpha = 1;
        }
        dotInitDrawn = true;
        dotNeedsRedraw = false;
        dotPendingResume = false;
        lastDotDraw = advPace(lastDotDraw, now, step);
        lastDrawnPar = scrollParallaxY;
        dotsAtRest = !hasField && !anyLive && dotPresence === 0;
        lastDotsDrawn = nearN;
        if (Math.abs(targetP - dotPresence) < 0.005 && maxDelta < 0.0025) {
          if (!dotHovering && dotPresence === 0) dotTracking = false;
          lastDotTick = 0;
          dotActive = false;
          setDotAttrs(false, nearN, !scrolling, now);
          return;
        }
        setDotAttrs(true, nearN, false, now);
        dotActive = true;
        dotRaf = raf(stepDots);
      } finally {
        inDotStep = false;
      }
    }
    const onCvMove = ev => {
      if (!canRunDots()) return;
      pendX = ev.clientX;
      pendY = ev.clientY;
      pendDirty = true;
      dotHovering = true;
      ensureDotsScheduled();
    };
    const onCvLeave = () => {
      dotHovering = false;
      if (dotPresence > 0 || dotTracking) ensureDotsScheduled();
    };
    const onVpScroll = () => {
      if (dead || !active) return;
      let changed = false;
      if (vpEl) {
        const st = Number(vpEl.scrollTop);
        if (Number.isFinite(st)) {
          const np = st * DOT_PARALLAX;
          if (targetParallaxY === null || Math.abs(np - targetParallaxY) >= 0.05) {
            targetParallaxY = np;
            changed = true;
          }
        }
      }
      scrolling = true;
      stopWave();
      if (changed || !dotInitDrawn) ensureDotsScheduled();
      clrT(scrollTmr);
      scrollTmr = setT(() => {
        scrollTmr = 0;
        scrolling = false;
        cvRectCache = null;
        if (targetParallaxY !== null && scrollParallaxY !== targetParallaxY) ensureDotsScheduled();
        setDotAttrs(dotActive, lastDotsDrawn, true, nowMs());
        syncWaveLoop();
      }, 160);
    };
    const navItems = el => {
      if (!el) return [];
      const a = qsa(el, '[data-testid="conversation-navigator-turn"],[data-testid="conversation-navigator-group"]');
      if (a.length) return Array.from(a);
      const b = qsa(el, 'button,a,[role="button"]');
      return b.length ? Array.from(b) : Array.from(qsa(el, 'li'));
    };
    const MAG_WIN = 160;
    function cacheNav(force) {
      if (!navEl) {
        magItems = [];
        magYs = [];
        navRect = null;
        navDirty = false;
        return;
      }
      const next = navItems(navEl);
      if (!force && !navDirty && navRect && next.length === magItems.length && (next.length === 0 || next[0] === magItems[0] && next[next.length - 1] === magItems[magItems.length - 1])) return;
      magItems = next;
      navRect = navEl.getBoundingClientRect?.() || null;
      magCx = navRect ? navRect.left + navRect.width * 0.5 : 0;
      magYs = new Array(magItems.length).fill(NaN);
      navDirty = false;
    }
    function clearNav(imm) {
      clrT(magTmr);
      magTmr = 0;
      if (magRaf) {
        caf(magRaf);
        magRaf = 0;
      }
      const its = magStyled.size ? Array.from(magStyled) : magItems.length ? magItems : navItems(navEl);
      const drop = () => {
        for (const it of its) {
          it?.style?.removeProperty?.('--ag-br-mag-scale');
          it?.style?.removeProperty?.('--ag-br-mag-tx');
        }
        magStyled.clear();
        if (navEl) {
          ra(navEl, 'data-ag-br-nav-mag');
          ra(navEl, 'data-ag-br-mag-active');
        }
        magActive = false;
      };
      if (imm) {
        drop();
        magItems = [];
        magYs = [];
        navRect = null;
        navDirty = true;
        return;
      }
      for (const it of its) {
        it?.style?.setProperty?.('--ag-br-mag-scale', '1');
        it?.style?.setProperty?.('--ag-br-mag-tx', '0px');
      }
      if (navEl) {
        sa(navEl, 'data-ag-br-nav-mag', 'reset');
        sa(navEl, 'data-ag-br-mag-active', '1');
      }
      magTmr = setT(() => {
        magTmr = 0;
        drop();
      }, MAG_RESET_MS);
    }
    function applyNav() {
      magRaf = 0;
      if (dead || !active || !navEl || tierOf() === 'performance') return;
      if (navDirty || !magItems.length) cacheNav(false);
      const n = magItems.length;
      if (!n) return;
      const dir = magX >= magCx ? 1 : -1,
        den = 2 * MAG_SIGMA * MAG_SIGMA;
      const top = navRect ? navRect.top : 0,
        h = navRect ? navRect.height : 0;
      let i0 = 0,
        i1 = n - 1;
      if (n > 24 && h > 0) {
        const frac = Math.max(0, Math.min(1, (magY - top) / h));
        const est = Math.round(frac * (n - 1));
        const step = Math.max(2, h / n);
        const span = Math.min(48, Math.max(10, Math.ceil((MAG_WIN + 16) / step)));
        i0 = Math.max(0, est - span);
        i1 = Math.min(n - 1, est + span);
      }
      const nextStyled = new Set();
      const estUniform = n > 64 && h > 0;
      for (let i = i0; i <= i1; i += 1) {
        const it = magItems[i];
        if (!it || it.isConnected === false) continue;
        let cy = magYs[i];
        if (!Number.isFinite(cy)) {
          if (estUniform) {
            cy = top + (i + 0.5) / n * h;
          } else {
            const r = it.getBoundingClientRect?.();
            cy = r ? r.top + r.height * 0.5 : h > 0 ? top + (i + 0.5) / n * h : magY;
          }
          magYs[i] = cy;
        }
        const dy = magY - cy;
        if (Math.abs(dy) > MAG_WIN) continue;
        const g = Math.exp(-(dy * dy) / den);
        if (g < 0.004) continue;
        it.style?.setProperty?.('--ag-br-mag-scale', (1 + 0.62 * g).toFixed(3));
        it.style?.setProperty?.('--ag-br-mag-tx', `${(dir * 2.5 * g).toFixed(2)}px`);
        nextStyled.add(it);
      }
      for (const prev of magStyled) {
        if (!nextStyled.has(prev)) {
          prev?.style?.setProperty?.('--ag-br-mag-scale', '1');
          prev?.style?.setProperty?.('--ag-br-mag-tx', '0px');
        }
      }
      magStyled = nextStyled;
      sa(navEl, 'data-ag-br-nav-mag', 'active');
      sa(navEl, 'data-ag-br-mag-active', '1');
      magActive = true;
    }
    const onNavEv = (ev, recache) => {
      if (dead || !active || !navEl || tierOf() === 'performance') return;
      clrT(magTmr);
      magTmr = 0;
      if (recache || navDirty || !magItems.length) cacheNav(false);
      magY = ev.clientY;
      magX = ev.clientX;
      if (!magRaf) magRaf = raf(applyNav);
    };
    const onNavEnter = ev => onNavEv(ev, true),
      onNavMove = ev => onNavEv(ev, false),
      onNavLeave = () => {
        if (navEl) clearNav(!active);
      };
    function unbindNav() {
      if (!navEl) return;
      clearNav(true);
      try {
        navEl.removeEventListener('pointerenter', onNavEnter);
        navEl.removeEventListener('pointermove', onNavMove);
        navEl.removeEventListener('pointerleave', onNavLeave);
      } catch {}
      navEl = null;
    }
    function bindNav() {
      const nx = qs(doc, '[data-testid="conversation-navigator"]');
      if (nx === navEl) return;
      unbindNav();
      if (!nx) return;
      navEl = nx;
      try {
        navEl.addEventListener('pointerenter', onNavEnter, {
          passive: true
        });
        navEl.addEventListener('pointermove', onNavMove, {
          passive: true
        });
        navEl.addEventListener('pointerleave', onNavLeave, {
          passive: true
        });
      } catch {}
    }
    function unbindCv() {
      if (cvEl && cvPtrBound) {
        try {
          cvEl.removeEventListener('pointermove', onCvMove);
          cvEl.removeEventListener('pointerleave', onCvLeave);
        } catch {}
      }
      cvPtrBound = false;
      cvEl = null;
      if (vpEl) {
        try {
          vpEl.removeEventListener('scroll', onVpScroll);
        } catch {}
        vpEl = null;
      }
      cvRectCache = null;
    }
    function syncCvListeners() {
      if (!cvEl) return;
      const want = tierOf() === 'ultra';
      if (want) {
        if (!cvPtrBound) {
          try {
            cvEl.addEventListener('pointermove', onCvMove, {
              passive: true
            });
            cvEl.addEventListener('pointerleave', onCvLeave, {
              passive: true
            });
            cvPtrBound = true;
          } catch {}
        }
        const vp = !vpEl || vpEl.isConnected !== true ? qs(cvEl, '[data-testid="autoscroll-viewport"]') : vpEl;
        if (vp !== vpEl) {
          if (vpEl) {
            try {
              vpEl.removeEventListener('scroll', onVpScroll, {
                passive: true
              });
            } catch {}
          }
          vpEl = vp;
          targetParallaxY = null;
          lastParAt = -1000;
          dotNeedsRedraw = true;
          if (vpEl) {
            try {
              vpEl.addEventListener('scroll', onVpScroll, {
                passive: true
              });
            } catch {}
          }
        }
      } else if (cvPtrBound || vpEl) {
        if (cvPtrBound) {
          try {
            cvEl.removeEventListener('pointermove', onCvMove);
            cvEl.removeEventListener('pointerleave', onCvLeave);
          } catch {}
          cvPtrBound = false;
        }
        if (vpEl) {
          try {
            vpEl.removeEventListener('scroll', onVpScroll);
          } catch {}
          vpEl = null;
        }
        stopDots(true);
      }
    }
    function bindCv(cv) {
      unbindCv();
      cvEl = cv;
      syncCvListeners();
    }
    function park() {
      stopDots(true);
      stopWave();
      clrT(scrollTmr);
      scrollTmr = 0;
      scrolling = false;
      clrT(dotResizeTmr);
      dotResizeTmr = 0;
      unbindCv();
      if (hostEl) {
        if (hostEl.style) hostEl.style.display = 'none';
        try {
          hostEl.remove();
        } catch {}
      }
      active = false;
    }
    function unmount() {
      park();
      hostEl = null;
      dotsCanvas = null;
      dotCtx = null;
      dotField = null;
      dotW = 0;
      dotH = 0;
      dotCw = 0;
      dotCh = 0;
      waveWrap = null;
      backSvgEl = null;
      frontSvgEl = null;
      backPathEl = null;
      frontPathEl = null;
    }
    function ensureHost(cv) {
      if (!cv || cv.isConnected === false) {
        if (hostEl) park();
        return false;
      }
      if (cvEl === cv && hostEl && hostEl.isConnected !== false) {
        if (hostEl.parentNode !== cv || cv.firstChild !== hostEl) {
          try {
            cv.insertBefore(hostEl, cv.firstChild);
          } catch {}
        }
        return true;
      }
      if (!hostEl) {
        hostEl = doc.createElement('div');
        hostEl.className = 'ag-br-ambient-host';
        sa(hostEl, 'data-ag-prism-theme-pack-owned', '1');
        sa(hostEl, 'aria-hidden', 'true');
        dotsCanvas = doc.createElement('canvas');
        dotsCanvas.className = 'ag-br-ambient-dots-canvas';
        sa(dotsCanvas, 'aria-hidden', 'true');
        sa(dotsCanvas, 'data-dot-active', '0');
        sa(dotsCanvas, 'data-dot-drawn', '0');
        sa(dotsCanvas, 'data-dot-parallax', '0');
        waveWrap = doc.createElement('div');
        waveWrap.className = 'ag-br-ambient-wave-stage';
        sa(waveWrap, 'aria-hidden', 'true');
        const back = mkSvgWave(doc, 'ag-br-ambient-wave is-back', STATIC_BACK_HILL_D);
        const front = mkSvgWave(doc, 'ag-br-ambient-wave is-front', STATIC_FRONT_HILL_D);
        if (back) {
          backSvgEl = back.svg;
          backPathEl = back.path;
          waveWrap.appendChild(back.svg);
        }
        if (front) {
          frontSvgEl = front.svg;
          frontPathEl = front.path;
          waveWrap.appendChild(front.svg);
        }
        applyWaveTransform(waveEnergy, false);
        hostEl.appendChild(dotsCanvas);
        hostEl.appendChild(waveWrap);
      }
      if (hostEl.style) hostEl.style.display = '';
      try {
        cv.insertBefore(hostEl, cv.firstChild);
      } catch {}
      bindCv(cv);
      return true;
    }
    function reconcile() {
      if (dead || !doc?.body) return;
      if (ga(doc.documentElement, 'data-ag-br-view') !== 'workspace' && qs(doc, '.agy-home')) {
        park();
        unbindNav();
        return;
      }
      const cv = qs(doc, '[data-testid="conversation-view"]');
      browserHole = hasHole(doc, cv);
      if (browserHole) {
        park();
        unbindNav();
        return;
      }
      if (!ensureHost(cv)) {
        unbindNav();
        return;
      }
      bindNav();
      applyPalette();
      syncCvListeners();
      active = !doc.hidden && !vtPaused;
      if (tierOf() !== 'ultra') {
        stopDots(true);
      } else if (!active || blurred()) {
        pauseDots();
      } else if (!dotInitDrawn || dotNeedsRedraw || dotPendingResume) {
        ensureDotsScheduled();
      }
      syncWaveLoop();
    }
    function sync(next = {}) {
      if (dead) return;
      const prevPol = polarity;
      if (typeof next.motionLevel === 'string') motionLevel = normM(next.motionLevel);else if (next.reduced === true) motionLevel = 'off';else motionLevel = readDomMotion(doc);
      if (next.targetFps != null) {
        targetFps = normFps(next.targetFps);
        lastDomFps = readDomFps();
      }
      if (next.preset) preset = normP(next.preset);
      if (next.polarity) polarity = normPol(next.polarity);else polarity = readDomPol(doc);
      if (polarity !== prevPol && dotInitDrawn) dotNeedsRedraw = true;
      if (typeof next.running === 'boolean') running = next.running;
      reconcile();
    }
    function setRunning(on) {
      if (dead) return;
      const nx = Boolean(on);
      if (nx === running) return;
      running = nx;
      applyPalette();
      syncWaveLoop();
    }
    function getState() {
      return {
        mounted: Boolean(hostEl && hostEl.isConnected !== false),
        active,
        running,
        tier: tierOf(),
        engine: 'svg-css-gpu',
        fluidEngine: 'svg-css-gpu',
        dotEngine: '2d-capsule-field',
        ambientCanvasCount: dotsCanvas && dotsCanvas.isConnected !== false ? 1 : 0,
        webgl2CanvasCount: 0,
        preset,
        polarity,
        motionLevel,
        targetFps: resolveFps(),
        dotsActive: dotActive,
        glowActive: dotActive,
        dotsRafActive: Boolean(dotRaf),
        glowRafActive: Boolean(dotRaf),
        dotsDrawn: lastDotsDrawn,
        dotsCount: dotField ? dotField.n : 0,
        dotDpr,
        dotBuckets: DOT_BUCKETS,
        dotParallaxY: Number(scrollParallaxY.toFixed(1)),
        waveRafActive: Boolean(waveRaf),
        waveEnergy: Number(waveEnergy.toFixed(3)),
        magActive,
        browserHole,
        vtPaused,
        blurred: blurred()
      };
    }
    listen(doc, 'visibilitychange', () => {
      if (doc.hidden) {
        pauseDots();
        stopWave();
      }
      reconcile();
    });
    listen(rHost, 'blur', () => {
      localBlur = true;
      pauseDots();
      stopWave();
    });
    listen(rHost, 'focus', () => {
      localBlur = false;
      reconcile();
    });
    listen(rHost, 'resize', () => {
      cvRectCache = null;
      navDirty = true;
      clrT(dotResizeTmr);
      dotResizeTmr = setT(() => {
        dotResizeTmr = 0;
        dotsDirty = true;
        dotNeedsRedraw = true;
        ensureDotsScheduled();
      }, 180);
    }, {
      passive: true
    });
    listen(rHost, 'ag-br:vt-pause', () => {
      vtPaused = true;
      pauseDots();
      stopWave();
    });
    listen(rHost, 'ag-br:vt-resume', () => {
      vtPaused = false;
      reconcile();
    });
    listen(rHost, 'ag-br:drag-start', () => {
      scrolling = true;
      dragging = true;
      pauseDots();
      stopWave();
    });
    listen(rHost, 'ag-br:drag-end', () => {
      scrolling = false;
      dragging = false;
      cvRectCache = null;
      ensureDotsScheduled();
      syncWaveLoop();
    });
    listen(rHost, 'ag-br:motion-change', ev => {
      const ml = ev?.detail?.motionLevel;
      if (typeof ml === 'string') motionLevel = normM(ml);
      reconcile();
    });
    if (ctx.preset) preset = normP(ctx.preset);
    if (ctx.targetFps != null) {
      targetFps = normFps(ctx.targetFps);
      lastDomFps = readDomFps();
    }
    polarity = ctx.polarity ? normPol(ctx.polarity) : readDomPol(doc);
    motionLevel = ctx.motionLevel ? normM(ctx.motionLevel) : readDomMotion(doc);
    return {
      sync,
      reconcile,
      setRunning,
      getState,
      destroy() {
        if (dead) return;
        dead = true;
        unbindNav();
        unmount();
        for (const fn of cleanups) fn();
        cleanups.length = 0;
      }
    };
  }
  mods.ambientStage = {
    create,
    WAVE_PALETTE
  };
})(typeof window !== 'undefined' ? window : globalThis);

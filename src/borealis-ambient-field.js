(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createAmbientFieldUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const DOT_MIN_DIST = 36,
      DOT_MAX_PTS = 1800,
      DOT_PAD = 18,
      DOT_R_FAR = 360,
      DOT_PUSH_MAX = 14,
      DOT_FAR_R = 0.95;
    const DOT_TAU_SCALE = 0.032,
      DOT_TAU_PUSH = 0.042,
      DOT_PARALLAX = 0.25,
      MAG_SIGMA = 42,
      MAG_RESET_MS = 220;
    const DOT_BUCKETS = 5,
      WAVE_TILE_W = 1200,
      WAVE_SPAN_W = 2400,
      WAVE_H = 104,
      WAVE_VB_H = 136,
      WAVE_STEPS = 12;
    const WAVE_TAU_UP = 0.22,
      WAVE_TAU_DN = 0.34,
      WAVE_BACK_REST_Y = 22,
      WAVE_FRONT_REST_Y = 19;
    const MOTIONS = new Set(['off', 'subtle', 'standard', 'ultra']);
    const PRESETS = new Set(['terracotta', 'porcelain', 'lilac_mint', 'deep_night']);
    const DOT_BUCKET_ALPHA = Object.freeze({
      dark: Object.freeze([0.145, 0.205, 0.27, 0.335, 0.40]),
      light: Object.freeze([0.145, 0.20, 0.26, 0.32, 0.38])
    });
    const DOT_BUCKET_COLOR = Object.freeze({
      dark: Object.freeze(['rgb(168,184,230)', 'rgb(138,164,238)', 'rgb(108,148,244)', 'rgb(88,148,244)', 'rgb(100,188,238)']),
      light: Object.freeze(['rgb(64,86,130)', 'rgb(68,98,161)', 'rgb(72,110,192)', 'rgb(122,114,186)', 'rgb(176,112,138)'])
    });
    const DOT_BUCKET_WIDTH = Object.freeze([1.22, 1.34, 1.46, 1.58, 1.70]);
    const DOT_FAR_STYLE = Object.freeze({
      dark: 'rgba(186,200,224,0.085)',
      light: 'rgba(60,70,90,0.095)'
    });
    const smoothstep = (a, b, x) => {
      const u = (x - a) / (b - a);
      return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
    };
    function buildPoissonField(w, h) {
      const pad = DOT_PAD,
        minD = DOT_MIN_DIST,
        minD2 = minD * minD,
        x0 = -pad,
        y0 = -pad,
        sw = w + pad * 2,
        sh = h + pad * 2,
        cs = minD / Math.SQRT2;
      const cols = Math.max(1, Math.ceil(sw / cs)),
        rows = Math.max(1, Math.ceil(sh / cs));
      const grid = new Int32Array(cols * rows).fill(-1),
        xs = new Float32Array(DOT_MAX_PTS),
        ys = new Float32Array(DOT_MAX_PTS),
        active = new Int32Array(DOT_MAX_PTS);
      let seed = 0x9e3779b9 ^ Math.round(w) << 16 ^ Math.round(h),
        n = 0,
        actN = 0;
      const rnd = () => {
        seed = seed + 0x6d2b79f5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
      const addPt = (x, y) => {
        const gx = Math.floor((x - x0) / cs),
          gy = Math.floor((y - y0) / cs);
        if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return false;
        xs[n] = x;
        ys[n] = y;
        grid[gy * cols + gx] = n;
        active[actN++] = n;
        n += 1;
        return true;
      };
      addPt(w * 0.5, h * 0.5);
      while (actN > 0 && n < DOT_MAX_PTS) {
        const ai = rnd() * actN | 0,
          pi = active[ai],
          bx = xs[pi],
          by = ys[pi];
        let ok = false;
        for (let k = 0; k < 14; k += 1) {
          const ang = rnd() * TWO_PI,
            rad = minD * (1 + rnd()),
            cx = bx + Math.cos(ang) * rad,
            cy = by + Math.sin(ang) * rad;
          if (cx < x0 || cy < y0 || cx >= x0 + sw || cy >= y0 + sh) continue;
          const gx = Math.floor((cx - x0) / cs),
            gy = Math.floor((cy - y0) / cs);
          const r0 = gy > 1 ? gy - 2 : 0,
            r1 = gy + 2 < rows ? gy + 2 : rows - 1,
            c0 = gx > 1 ? gx - 2 : 0,
            c1 = gx + 2 < cols ? gx + 2 : cols - 1;
          let hit = false;
          for (let rr = r0; rr <= r1 && !hit; rr += 1) {
            const ro = rr * cols;
            for (let cc = c0; cc <= c1; cc += 1) {
              const gi = grid[ro + cc];
              if (gi >= 0) {
                const dx = xs[gi] - cx,
                  dy = ys[gi] - cy;
                if (dx * dx + dy * dy < minD2) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (!hit) {
            addPt(cx, cy);
            ok = true;
            break;
          }
        }
        if (!ok) active[ai] = active[--actN];
      }
      const px = xs.subarray(0, n),
        py = ys.subarray(0, n),
        pj = new Float32Array(n),
        pOrg = new Float32Array(n);
      const ps = new Float32Array(n),
        pox = new Float32Array(n),
        poy = new Float32Array(n);
      const nearIdx = new Int32Array(n),
        nearSy = new Float32Array(n);
      const bHead = new Int32Array(DOT_BUCKETS),
        bNext = new Int32Array(n);
      for (let i = 0; i < n; i += 1) {
        pj[i] = rnd() * 2 - 1;
        pOrg[i] = Math.sin(px[i] * 0.021 + py[i] * 0.017);
      }
      return {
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
      };
    }
    const WAVE_PALETTE = Object.freeze({
      light: Object.freeze({
        terracotta: Object.freeze({
          hex: '#D97543'
        }),
        porcelain: Object.freeze({
          hex: '#2CA486'
        }),
        lilac_mint: Object.freeze({
          hex: '#7E5CE0'
        }),
        deep_night: Object.freeze({
          hex: '#3B8BD6'
        })
      }),
      dark: Object.freeze({
        terracotta: Object.freeze({
          hex: '#FF8D7E'
        }),
        porcelain: Object.freeze({
          hex: '#5CE0B8'
        }),
        lilac_mint: Object.freeze({
          hex: '#BA98FA'
        }),
        deep_night: Object.freeze({
          hex: '#58C0F8'
        })
      })
    });
    const TWO_PI = Math.PI * 2,
      clampY = y => y < 8 ? 8 : y > 100 ? 100 : y;
    function buildPeriodicHillPath(isFront) {
      const n = WAVE_STEPS,
        dx = WAVE_TILE_W / n,
        d3 = dx / 3;
      const baseY = isFront ? 62 : 44,
        amp = isFront ? 11 : 15;
      const ys = new Float64Array(n);
      for (let i = 0; i < n; i += 1) {
        const u = i / n;
        const s = isFront ? 0.52 * Math.sin(TWO_PI * u + 3.22) + 0.32 * Math.cos(TWO_PI * 2 * u + 4.52) + 0.16 * Math.sin(TWO_PI * 3 * u + 1.2) : 0.56 * Math.sin(TWO_PI * u + 0.55) + 0.30 * Math.cos(TWO_PI * 2 * u + 1.85) + 0.14 * Math.sin(TWO_PI * 3 * u + 3.1);
        ys[i] = clampY(baseY + amp * s);
      }
      const total = n * 2;
      let d = `M0,${WAVE_VB_H} L0,${ys[0].toFixed(1)}`;
      for (let i = 0; i < total; i += 1) {
        const y0 = ys[(i - 1 + n) % n],
          y1 = ys[i % n],
          y2 = ys[(i + 1) % n],
          y3 = ys[(i + 2) % n];
        const x1 = i * dx,
          x2 = x1 + dx;
        const c1y = clampY(y1 + (y2 - y0) / 6),
          c2y = clampY(y2 - (y3 - y1) / 6);
        d += ` C${(x1 + d3).toFixed(1)},${c1y.toFixed(1)} ${(x2 - d3).toFixed(1)},${c2y.toFixed(1)} ${x2},${y2.toFixed(1)}`;
      }
      return `${d} L${WAVE_SPAN_W},${WAVE_VB_H} Z`;
    }
    const STATIC_BACK_HILL_D = buildPeriodicHillPath(false);
    const STATIC_FRONT_HILL_D = buildPeriodicHillPath(true);
    const nowMs = () => typeof root.performance?.now === 'function' ? root.performance.now() : Date.now();
    const qs = (r, s) => r?.querySelector?.(s) || null;
    const qsa = (r, s) => r?.querySelectorAll?.(s) || [];
    const ga = (e, k) => e?.getAttribute?.(k) ?? null;
    const sa = (e, k, v) => {
      try {
        e?.setAttribute?.(k, String(v));
      } catch {}
    };
    const ra = (e, k) => {
      try {
        e?.removeAttribute?.(k);
      } catch {}
    };
    const de = doc => doc?.documentElement || null;
    const normM = v => {
      const s = String(v || '').trim().toLowerCase();
      return s === 'full' ? 'ultra' : s === 'reduced' ? 'subtle' : MOTIONS.has(s) ? s : 'ultra';
    };
    const normP = v => {
      const s = String(v || '').trim().toLowerCase();
      return PRESETS.has(s) ? s : 'terracotta';
    };
    const normPol = v => String(v || '').trim().toLowerCase() === 'dark' ? 'dark' : 'light';
    const normFps = v => {
      const s = String(v ?? '').trim().toLowerCase();
      if (s === 'native') return 'native';
      const n = Number(s);
      return Number.isFinite(n) && n >= 30 ? String(Math.min(360, Math.round(n))) : '';
    };
    const advPace = (anchor, now, step) => {
      if (step <= 0 || anchor <= 0 || now < anchor) return now;
      const nx = anchor + step;
      return now - nx >= step ? now : nx;
    };
    function readDomMotion(doc) {
      const h = de(doc);
      if (ga(h, 'data-ag-cs-perf-mode') === 'performance') return 'off';
      const m = ga(h, 'data-ag-cs-motion') || ga(h, 'data-ag-borealis-motion');
      return m ? normM(m) : 'ultra';
    }
    function readDomPol(doc) {
      const h = de(doc),
        b = doc?.body,
        p = ga(h, 'data-ag-borealis-polarity') || ga(h, 'data-ag-cs-theme');
      return p === 'dark' || p === 'light' ? p : h?.classList?.contains?.('theme-light') || b?.classList?.contains?.('theme-light') ? 'light' : 'dark';
    }
    function hasHole(doc, cv) {
      const chk = el => ga(el, 'data-has-browser-hole') === 'true' || ga(el, 'data-has-drawer-browser-hole') === 'true';
      if (chk(de(doc)) || chk(doc?.body) || chk(cv)) return true;
      try {
        return Boolean(cv?.closest?.('[data-has-browser-hole="true"],[data-has-drawer-browser-hole="true"]'));
      } catch {
        return false;
      }
    }
    function mkSvgWave(doc, cls, d) {
      if (typeof doc.createElementNS !== 'function') return null;
      const svg = doc.createElementNS(SVG_NS, 'svg');
      sa(svg, 'class', cls);
      sa(svg, 'viewBox', `0 0 ${WAVE_SPAN_W} ${WAVE_VB_H}`);
      sa(svg, 'preserveAspectRatio', 'none');
      sa(svg, 'aria-hidden', 'true');
      if (svg.style) Object.assign(svg.style, {
        width: '200%',
        height: `${WAVE_VB_H}px`,
        left: '0',
        right: 'auto',
        top: '0',
        bottom: 'auto',
        willChange: 'transform'
      });
      const p = doc.createElementNS(SVG_NS, 'path');
      sa(p, 'd', d);
      sa(p, 'fill', 'currentColor');
      sa(p, 'fill-opacity', '1');
      svg.appendChild(p);
      return {
        svg,
        path: p
      };
    }
    return {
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
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

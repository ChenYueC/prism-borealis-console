(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {},
    SVG_NS = 'http://www.w3.org/2000/svg',
    OWNED = 'data-ag-prism-theme-pack-owned';
  const P_ID = 'ag-br-pulse-ceramic-css',
    E_ID = 'ag-br-pe-ceramic-css',
    D_ID = 'ag-br-dock-ceramic-css',
    [BB, BT, BN, BV, BF, BD, BFD, BFT, BL, CL, PP, PO] = 'bar,tier,tone,vis,first,fold,folded,fold-tok,live,ctx-level,pe-paused,ag-br-pe-orig'.split(',').map((k, i) => i < 11 ? `data-br-${k}` : `data-${k}`);
  const Q_CL = /claude|anthropic|gpt|openai/i,
    Q_GM = /gemini|google|neon|carbon|hydrogen|argon|helium|flash|orchestrator|wtu/i,
    M0 = Math,
    max = M0.max,
    min = M0.min,
    round = M0.round,
    floor = M0.floor,
    asString = String,
    asBoolean = Boolean,
    isArray = Array.isArray,
    asNumber = Number,
    PromiseApi = Promise,
    entriesOf = Object.entries,
    valuesOf = Object.values;
  const run = f => {
      try {
        return f();
      } catch {}
    },
    isFiniteNumber = asNumber.isFinite,
    now = () => Date.now(),
    isFunction = v => typeof v === 'function',
    isNumber = v => typeof v === 'number',
    isObject = v => !!(v && typeof v === 'object'),
    cancelTimer = t => t && run(() => root.clearTimeout?.(t)),
    startTimer = (f, m) => root.setTimeout?.(f, m);
  const pos = (a, b) => {
      const n = asNumber(a ?? b);
      return isFiniteNumber(n) && n > 0 ? n : 0;
    },
    tokenCount = (o, k) => pos(o?.[k], o?.[k + 'Tokens']),
    sumTokens = o => tokenCount(o, 'input') + tokenCount(o, 'output') + tokenCount(o, 'cacheRead') + tokenCount(o, 'cacheWrite');
  const parseResetTime = r => {
      if (isNumber(r) && isFiniteNumber(r)) return r > 1e11 ? r : r * 1e3;
      if (typeof r === 'string' && r.trim()) {
        const m = Date.parse(r);
        return isFiniteNumber(m) ? m : NaN;
      }
      return NaN;
    },
    formatResetEta = r => {
      const ms = parseResetTime(r),
        df = isFiniteNumber(ms) ? ms - now() : 0;
      if (df <= 0) return '';
      const sc = max(1, round(df / 1e3)),
        d = floor(sc / 86400),
        h = floor(sc % 86400 / 3600),
        m = floor(sc % 3600 / 60);
      return d > 0 ? `${d}d${h}h` : h > 0 ? `${h}h${m}m` : `${max(1, m)}m`;
    };
  const paceMetadata = b => {
      const e = asNumber(b?.etaMs),
        r = b?.expPct,
        x = r == null || r === '' ? NaN : asNumber(r),
        t = asString(b?.paceTrend || '');
      return {
        etaMs: isFiniteNumber(e) && e > 0 ? e : null,
        expPct: isFiniteNumber(x) ? x : null,
        paceTrend: t === 'steady' ? 'on_track' : t,
        pace: asString(b?.pace || '')
      };
    },
    readQuotaWindow = b => {
      if (!isObject(b) || b.available === !1 || b.disabled) return null;
      const raw = b.resetAt ?? b.resetTime,
        rm = parseResetTime(raw),
        m = paceMetadata(b);
      if (b.expired || isFiniteNumber(rm) && rm <= now()) return {
        pct: 100,
        eta: '',
        resetMs: null,
        ...m
      };
      const rf = asNumber(b.remaining ?? b.remainingFraction);
      if (!isFiniteNumber(rf)) return null;
      return {
        pct: round(max(0, min(1, rf > 1 && rf <= 100 ? rf / 100 : rf)) * 100),
        eta: formatResetEta(raw),
        resetMs: isFiniteNumber(rm) ? rm : null,
        ...m
      };
    };
  const classifyQuotaGroup = g => {
    if (!isObject(g)) return 'other';
    const k = asString(run(() => root.__agCsUsageCore?.quotaGroupKind?.(g)) || '').toLowerCase();
    if (k === 'claude' || k === 'partner' || k === 'gpt') return 'partner';
    if (k === 'gemini') return 'gemini';
    const w = g.windows,
      t = [g.id, g.groupId, g.name, g.label, g.displayName, g.description, w?.['5h']?.id || g.fiveHour?.id, w?.weekly?.id || g.weekly?.id].filter(asBoolean).join(' ');
    return Q_CL.test(t) ? 'partner' : Q_GM.test(t) ? 'gemini' : 'other';
  };
  const findQuotaSnapshot = anc => {
    const tel = root.__agPrismTelemetry;
    if (isObject(tel)) {
      const a = anc && run(() => tel.getSnapshotForBar?.(tel.getBarForView?.(anc) || anc));
      if (a?.groups?.length) return a;
      const b = run(() => tel.getLatestSnapshot?.());
      if (b?.groups?.length) return b;
    }
    const lm = root.__agPrismMetricsLast;
    if (isFunction(lm?.values)) {
      let best = null,
        at0 = -1;
      run(() => {
        for (const e of lm.values()) {
          const s = isObject(e) ? e.snap || e : null;
          if (!s?.groups?.length) continue;
          const at = asNumber(e.at || s.at || 0);
          if (at >= at0) {
            at0 = at;
            best = s;
          }
        }
      });
      if (best) return best;
    }
    return null;
  };
  const summarizePool = g => {
    if (!g) return null;
    const w5 = readQuotaWindow(g.windows?.['5h'] || g.fiveHour),
      wW = readQuotaWindow(g.windows?.weekly || g.weekly);
    if (!w5 && !wW) return null;
    const pt = [],
      p = w5 || wW,
      z = paceMetadata(),
      wK = (w, s) => {
        const m = w || z;
        return {
          ['etaMs' + s]: m.etaMs,
          ['expPct' + s]: m.expPct,
          ['paceTrend' + s]: m.paceTrend,
          ['pace' + s]: m.pace
        };
      };
    if (w5) pt.push(`5h ${w5.pct}%${w5.eta ? ` (${w5.eta})` : ''}`);
    if (wW) pt.push(`周 ${wW.pct}%`);
    return {
      pct: p.pct,
      pct5h: w5 ? w5.pct : null,
      eta5h: w5 ? w5.eta : '',
      resetMs5h: w5 ? w5.resetMs : null,
      pctWeek: wW ? wW.pct : null,
      etaWeek: wW ? wW.eta : '',
      resetMsWeek: wW ? wW.resetMs : null,
      ...paceMetadata(p),
      ...wK(w5, '5h'),
      ...wK(wW, 'Week'),
      text: pt.join(' · ')
    };
  };
  const readLiveQuotas = anc => {
    const sn = findQuotaSnapshot(anc);
    if (!isArray(sn?.groups)) return {
      gemini: null,
      partner: null
    };
    let gm = null,
      pt = null;
    for (const g of sn.groups) {
      const k = classifyQuotaGroup(g);
      if (k === 'gemini' && !gm) gm = g;else if (k === 'partner' && !pt) pt = g;
    }
    return {
      gemini: summarizePool(gm),
      partner: summarizePool(pt)
    };
  };
  const formatCompactTokens = n => !isFiniteNumber(n) || n <= 0 ? '' : n >= 1e9 ? `${(n / 1e9).toFixed(2).replace(/\.?0+$/, '')}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M` : n >= 1e3 ? `${round(n / 1e3)}K` : asString(round(n));
  const addModelTokens = (ms, mp) => {
    if (!isObject(ms)) return !1;
    let ok = !1;
    for (const [nm, v] of entriesOf(ms)) {
      const c = asString(nm || '').trim();
      if (!c) continue;
      const tk = isNumber(v) ? pos(v, 0) : tokenCount(v, 'total') || sumTokens(v);
      if (tk > 0) {
        mp.set(c, (mp.get(c) || 0) + tk);
        ok = !0;
      }
    }
    return ok;
  };
  const totalRecordTokens = r => {
    if (!isObject(r)) return 0;
    const d = tokenCount(r, 'total') || tokenCount(r.totals, 'total');
    if (d > 0) return d;
    if (!isObject(r.days)) return 0;
    let s = 0;
    for (const dy of valuesOf(r.days)) if (isObject(dy)) s += tokenCount(dy, 'total') || sumTokens(dy);
    return s;
  };
  const accumulateUsage = (raw, dm, mm, ix) => {
    const rc = raw?.record || raw;
    if (!isObject(rc)) return {
      tokens: 0,
      input: 0,
      cacheRead: 0,
      id: ''
    };
    const sid = asString(rc.cascadeId || raw?.cascadeId || raw?.id || `r:${ix}`).trim();
    let tk = 0,
      ip = 0,
      cr = 0,
      hm = !1;
    const ds = [];
    if (isObject(rc.days)) {
      for (const [dk, dy] of entriesOf(rc.days)) {
        if (!isObject(dy)) continue;
        const i0 = tokenCount(dy, 'input'),
          c0 = tokenCount(dy, 'cacheRead'),
          dt = tokenCount(dy, 'total') || sumTokens(dy);
        tk += dt;
        ip += i0;
        cr += c0;
        if (dy.models && addModelTokens(dy.models, mm)) hm = !0;
        if (/^\d{4}-\d{2}-\d{2}/.test(dk) && (dt > 0 || pos(dy.calls, 0) > 0)) {
          const k = dk.slice(0, 10),
            cur = dm.get(k) || {
              sessions: 0,
              primarySessions: 0,
              sessionIds: new Set(),
              models: new Map(),
              tokens: 0,
              input: 0,
              cacheRead: 0
            };
          if (!cur.sessionIds.has(sid)) {
            cur.sessionIds.add(sid);
            cur.sessions = cur.sessionIds.size;
          }
          if (dy.models) addModelTokens(dy.models, cur.models);
          cur.tokens += dt;
          cur.input += i0;
          cur.cacheRead += c0;
          dm.set(k, cur);
          ds.push(k);
        }
      }
      if (ds.length) {
        ds.sort();
        const l = dm.get(ds[ds.length - 1]);
        if (l) l.primarySessions += 1;
      }
    } else {
      tk = totalRecordTokens(rc);
      ip = tokenCount(rc.totals, 'input') || tokenCount(rc, 'input');
      cr = tokenCount(rc.totals, 'cacheRead') || tokenCount(rc, 'cacheRead');
    }
    if (!hm && !addModelTokens(rc.models || rc.byModel || rc.totals?.models, mm) && tk > 0) {
      const m = asString(rc.model || rc.lastModel || raw?.model || '').trim();
      if (m) mm.set(m, (mm.get(m) || 0) + tk);
    }
    return {
      tokens: tk,
      input: ip,
      cacheRead: cr,
      id: sid
    };
  };
  let usageCache = null,
    usageUpdatedAt = 0,
    usagePending = !1,
    dead = !1;
  function requestUsageSummary(onR) {
    if (dead || usagePending || usageCache && now() - usageUpdatedAt < 6e4) return;
    const br = root.__agPrismUsageBridge;
    if (!isFunction(br?.listSummaries) || isFunction(br.isOnline) && !br.isOnline()) return;
    usagePending = !0;
    try {
      PromiseApi.resolve(br.listSummaries(1e4)).then(res => {
        usagePending = !1;
        if (dead || !res || res.ok === !1 || res.offline || res.timeout || res.disposed) return;
        const rcs = isArray(res.records) ? res.records : [],
          sms = isArray(res.summaries) ? res.summaries : [],
          dm = new Map(),
          mm = new Map(),
          uq = new Set();
        let tot = 0,
          ipS = 0,
          crS = 0;
        for (let i = 0; i < rcs.length; i += 1) {
          const p = accumulateUsage(rcs[i], dm, mm, i);
          tot += p.tokens;
          ipS += p.input;
          crS += p.cacheRead;
          if (p.id) uq.add(p.id);
        }
        for (const s of sms) {
          const id = asString(s?.cascadeId || s?.id || '').trim();
          if (id) uq.add(id);
        }
        const ses = uq.size || max(sms.length, rcs.length),
          den = ipS + crS;
        const models = [...mm.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, tokens]) => ({
          name,
          tokens
        }));
        if (ses > 0 || tot > 0) {
          usageCache = {
            sessions: ses,
            totalTokens: tot,
            cachePct: den > 0 ? round(crS / den * 100) : null,
            dailyMap: dm,
            models
          };
          usageUpdatedAt = now();
          run(() => onR?.(usageCache));
        }
      }).catch(() => {
        usagePending = !1;
      });
    } catch {
      usagePending = !1;
    }
  }
  const readRealUsageBreakdown = () => usageCache;
  let quotaRequest = null,
    lastManualRefresh = 0,
    cooldownUntil = 0,
    quotaContext = '';
  const isPassiveQuota = () => asBoolean(run(() => {
    const c1 = (root.__agPrism || root.__agClaudeStyle)?.getState?.()?.cfg;
    return typeof c1?.telemetryPassiveQuotaOnly === 'boolean' ? c1.telemetryPassiveQuotaOnly : root.__agPrismDockStore?.getState?.()?.config?.telemetryPassiveQuotaOnly;
  }));
  const cooldownRemaining = (t = now()) => max(0, cooldownUntil - t, lastManualRefresh ? max(0, 5e3 - (t - lastManualRefresh)) : 0);
  const getQuotaRefreshState = (t = now()) => ({
    pending: asBoolean(quotaRequest),
    passive: isPassiveQuota(),
    cooldownMs: cooldownRemaining(t)
  });
  function forceRefreshQuotas(opts = {}) {
    const t0 = now(),
      no = (reason, cooldownMs = 0) => PromiseApi.resolve({
        ok: !1,
        reason,
        cooldownMs
      });
    if (opts?.passiveOnly === !0 || isPassiveQuota()) return no('passive');
    if (quotaRequest) return quotaRequest;
    const cd = cooldownRemaining(t0);
    if (cd > 0) return no('cooldown', cd);
    const h = root.agPulseHost,
      br = root.__agPrismMetricsBridge,
      fn = isFunction(h?.getMetrics) ? r => h.getMetrics(r) : isFunction(br?.getMetrics) ? r => br.getMetrics(r) : null;
    if (!fn) return no('offline');
    lastManualRefresh = t0;
    quotaRequest = PromiseApi.resolve().then(() => fn({
      conversationId: null,
      force: !0,
      quotaRefresh: !0,
      manualQuotaForceRefresh: !0,
      selectLatest: !1
    })).then(sn => {
      const t = now(),
        nk = asString(sn?.quotaContextKey || '');
      if (quotaContext && nk && nk !== quotaContext) cooldownUntil = 0;
      if (nk) quotaContext = nk;
      const hasQ = asBoolean(sn?.groups?.length || sn?.models?.length),
        deg = asBoolean(sn?.quotaDegraded || sn?.degraded);
      if (asNumber(sn?.quotaCooldownMs) > 0) cooldownUntil = t + asNumber(sn.quotaCooldownMs);else if (hasQ && !deg) cooldownUntil = t + 6e4;else if (deg) lastManualRefresh = 0;
      if (sn && root.__agPrismTelemetry?.updateSnapshot) run(() => root.__agPrismTelemetry.updateSnapshot(sn));
      return {
        ok: asBoolean(sn && (hasQ || sn.isUsingLocalGeminiApiKey === !0)),
        snap: sn || null,
        reason: sn ? deg ? 'degraded' : 'ok' : 'empty',
        cooldownMs: cooldownRemaining()
      };
    }).catch(() => ({
      ok: !1,
      reason: 'error',
      cooldownMs: 0
    })).finally(() => {
      quotaRequest = null;
    });
    return quotaRequest;
  }
  function mountQuotaRefreshBtn(doc, qDock, o = {}) {
    const qHd = qs(qDock, '.hv4-island-head'),
      clB = qs(qHd, '.hv4-island-close'),
      nop = {
        sync() {},
        destroy() {}
      };
    if (!doc || !qHd || !clB || !isFunction(doc.createElement)) return nop;
    let btn = qs(qHd, '.hv4-island-refresh'),
      note = '',
      iv = 0,
      tm = 0,
      off = !1;
    const clrT = () => {
        cancelTimer(tm);
        tm = 0;
      },
      clrI = () => {
        if (iv) {
          run(() => root.clearInterval?.(iv));
          iv = 0;
        }
      };
    const flash = (msg, ms) => {
      note = msg;
      sync();
      clrT();
      tm = startTimer(() => {
        tm = 0;
        note = '';
        if (!off && o.isVisible?.()) o.onHydrate?.();
      }, ms) || 0;
    };
    const P_M = '被动模式 · 仅跟随宿主同步',
      R_L = '刷新实时配额';
    const sync = () => {
      if (off || !btn) return;
      const st = getQuotaRefreshState(),
        sec = M0.ceil(st.cooldownMs / 1e3);
      btn.disabled = asBoolean(st.pending || st.passive || sec > 0);
      sa(btn, 'data-loading', st.pending ? '1' : '0');
      sa(btn, 'title', st.passive ? P_M : st.pending ? '正在刷新实时配额…' : sec > 0 ? `冷却中 · ${sec}s 后可强刷` : R_L);
      const lm = o.isVisible?.() && qs(qDock, '.hv4-island-live-meta span:last-child');
      if (lm && (st.pending || note || sec > 0)) lm.textContent = st.pending ? '正在同步实时配额…' : note || `5h / 周双窗 · 冷却 ${sec}s`;
      if (sec > 0 && !iv && isFunction(root.setInterval)) iv = root.setInterval(() => {
        if (off || !o.isVisible?.() || cooldownRemaining() <= 0) {
          clrI();
          note = '';
          if (!off && o.isVisible?.()) o.onHydrate?.();
        } else sync();
      }, 1e3);
    };
    const onClk = ev => {
      ev?.stopPropagation?.();
      if (ev?.isTrusted === !1 || off) return;
      o.onAudio?.();
      const st = getQuotaRefreshState();
      if (st.passive) return flash(P_M, 2400);
      if (st.cooldownMs > 0) return sync();
      note = '';
      sync();
      void PromiseApi.resolve(forceRefreshQuotas()).then(r => {
        if (off) return;
        o.onHydrate?.();
        sync();
        if (r?.reason === 'passive') flash(P_M, 2400);else if (!r?.ok && r?.reason !== 'cooldown') flash('暂未获取新快照 · 稍后再试', 2600);
      });
      sync();
    };
    if (!btn) {
      const ce = t => doc.createElement(t);
      btn = ce('button');
      btn.type = 'button';
      btn.className = 'hv4-island-refresh';
      sKv(btn, `${OWNED}=1|data-testid=borealis-quota-refresh-btn|aria-label=${R_L}|title=${R_L}`);
      if (isFunction(doc.createElementNS)) {
        const ns = t => doc.createElementNS(SVG_NS, t),
          sv = ns('svg'),
          pt = ns('path');
        sKv(sv, 'viewBox=0 0 24 24|width=14|height=14|fill=none|stroke=currentColor|stroke-width=2|stroke-linecap=round|stroke-linejoin=round');
        sa(pt, 'd', 'M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5');
        sv.appendChild(pt);
        btn.appendChild(sv);
      }
      const acts = ce('div'),
        p = clB.parentNode;
      acts.className = 'hv4-island-head-right';
      sa(acts, OWNED, '1');
      if (p?.insertBefore) p.insertBefore(acts, clB);else p?.appendChild?.(acts);
      acts.appendChild(btn);
      acts.appendChild(clB);
      btn.addEventListener?.('click', onClk);
    }
    return {
      sync,
      destroy() {
        off = !0;
        clrI();
        clrT();
        run(() => btn?.removeEventListener?.('click', onClk));
      }
    };
  }
  function readHomeTelemetry() {
    const q = readLiveQuotas(null),
      segs = [];
    if (q.gemini) segs.push({
      dot: 'is-cobalt',
      label: 'Gemini',
      value: `${q.gemini.pct}%`
    });
    if (q.partner) segs.push({
      dot: 'is-sage',
      label: 'Claude/GPT',
      value: `${q.partner.pct}%`
    });
    if (usageCache && (usageCache.sessions > 0 || usageCache.totalTokens > 0)) {
      if (segs.length) segs.push({
        sep: !0
      });
      const tk = formatCompactTokens(usageCache.totalTokens);
      if (usageCache.sessions > 0 && tk) segs.push({
        dot: '',
        label: `${usageCache.sessions} 会话`,
        value: tk
      });else if (usageCache.sessions > 0) segs.push({
        dot: '',
        label: '会话',
        value: asString(usageCache.sessions)
      });else if (tk) segs.push({
        dot: '',
        label: 'Tokens',
        value: tk
      });
    }
    return {
      quotas: q,
      usage: usageCache,
      segments: segs
    };
  }
  const {
    cCache,
    getCss
  } = root.__agPrismBorealisModules.createPrismSurfacesUnit({
    PP
  });
  const qs = (e, s) => e?.querySelector?.(s) || null,
    qa = (e, s) => e?.querySelectorAll?.(s) || [],
    ga = (e, k) => e?.getAttribute?.(k),
    g1 = (e, k) => ga(e, k) === '1',
    rmA = (e, k) => e?.removeAttribute?.(k),
    sa = (e, k, v) => e?.setAttribute?.(k, v),
    sKv = (e, s) => {
      for (const p of s.split('|')) {
        const i = p.indexOf('=');
        sa(e, p.slice(0, i), p.slice(i + 1));
      }
    };
  const byId = (sr, id) => sr?.getElementById?.(id) || qs(sr, `#${id}`),
    deadN = e => !e || e.isConnected === !1,
    setA = (el, k, v) => {
      if (!el || !isFunction(el.getAttribute)) return;
      const s = v === !0 ? '1' : v ? asString(v) : '';
      if (s) {
        if (ga(el, k) !== s) sa(el, k, s);
      } else if (ga(el, k) !== null) rmA(el, k);
    };
  const starSvg = doc => !isFunction(doc?.createElementNS) ? null : run(() => {
    const ce = t => doc.createElementNS(SVG_NS, t),
      s = ce('svg');
    sKv(s, `class=ag-br-pe-star|viewBox=0 0 20 20|aria-hidden=true|${OWNED}=1`);
    for (const [c, d] of [['ag-br-pe-s1', 'M10 1.8 C10.9 6.6 13.4 9.1 18.2 10 C13.4 10.9 10.9 13.4 10 18.2 C9.1 13.4 6.6 10.9 1.8 10 C6.6 9.1 9.1 6.6 10 1.8 Z'], ['ag-br-pe-s2', 'M15.8 2.4 C16.05 3.65 16.75 4.35 18 4.6 C16.75 4.85 16.05 5.55 15.8 6.8 C15.55 5.55 14.85 4.85 13.6 4.6 C14.85 4.35 15.55 3.65 15.8 2.4 Z']]) {
      const p = ce('path');
      sa(p, 'class', c);
      sa(p, 'd', d);
      s.appendChild(p);
    }
    return s;
  }) || null;
  const numOf = e => {
    const m = asString(e?.textContent || '').match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : NaN;
  };
  const shortTok = raw => {
    const m = asString(raw || '').match(/([\d.]+)\s*([KMBG])?/i);
    if (!m) return '';
    let n = parseFloat(m[1]),
      u = (m[2] || '').toUpperCase();
    if (!isFiniteNumber(n) || n <= 0) return '';
    if (u === 'K') n *= 1e3;else if (u === 'M') n *= 1e6;else if (u === 'B' || u === 'G') n *= 1e9;
    return n >= 1e9 ? `${+(n / 1e9).toFixed(1)}G` : n >= 1e6 ? `${n >= 1e8 ? round(n / 1e6) : +(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${round(n / 1e3)}K` : asString(round(n));
  };
  const shortSec = raw => {
    const m = asString(raw || '').match(/(\d+(?:\.\d+)?)\s*s/i),
      n = m ? parseFloat(m[1]) : NaN;
    return isFiniteNumber(n) && n >= 0 ? `${n >= 100 ? round(n) : +n.toFixed(1)}s` : '';
  };
  const ensMir = (doc, p, cls, tag, ref, txt) => {
    let n = qs(p, `.${cls}`);
    if (!txt) {
      if (n) run(() => n.remove());
      return null;
    }
    if (!n && isFunction(doc?.createElement)) {
      n = doc.createElement(tag);
      n.className = cls;
      sa(n, OWNED, '1');
      if (ref && ref.parentNode === p && p.insertBefore) p.insertBefore(n, ref);else p.appendChild(n);
    }
    if (n && n.textContent !== txt) n.textContent = txt;
    return n;
  };
  const DT = s => `[data-testid="${s}"]`,
    CW = {
      context: 58,
      week: 54,
      five: 60,
      cache: 70,
      speed: 58,
      ttft: 42
    },
    DRP = 'ttft,speed,cache,five,week'.split(','),
    FT_SEL = `.agy-composer-footer,${DT('input-box-bottom-toolbar')}`,
    PV0 = '.surface-composer',
    PV1 = DT('agent-input-box'),
    PV_SEL = `${PV0},${PV1}`,
    PV_CV = `${DT('conversation-view')},${DT('subagent-tab-conversation')}`,
    MT_SEL = DT('model-selector-trigger'),
    PV_A = 'data-ag-br-pv-open';
  const CHIP_A = 'tone,vis,first,fold,fold-tok,live,sp,cl,hc,ttft'.split(',').map(k => `data-br-${k}`),
    AF_SR = 'hidden,data-pvl,data-ag-pulse-vial-mode,data-warn'.split(','),
    AF_H = 'data-pv-crit,data-show-tok,data-hide-cache,data-collection,data-show-speed,data-pv-open'.split(','),
    setPv = (h, st, on) => {
      const prev = st?.pv || [],
        nx = [];
      if (on) {
        const p0 = h.closest?.(PV0),
          p1 = h.closest?.(PV1),
          base = p1 || p0,
          cv = base?.closest?.(PV_CV),
          p2 = base?.closest?.('.z-10');
        if (p0) nx.push(p0);
        if (p1 && p1 !== p0) nx.push(p1);
        if (p2 && p2 !== p0 && p2 !== p1 && (!cv || cv.contains?.(p2))) nx.push(p2);
      }
      for (const n of prev) if (!nx.includes(n)) rmA(n, PV_A);
      for (const n of nx) setA(n, PV_A, !0);
      if (st) st.pv = nx.length ? nx : null;
    };
  function syncPulse(doc, h, sr, st) {
    if (!sr || !h) return;
    const bar = qs(sr, '.bar'),
      hasBar = asBoolean(bar && isFunction(bar.querySelectorAll)),
      proc = ga(h, 'data-collection') === 'processing' || g1(h.closest?.(PV_SEL), 'data-ag-br-ai-beat');
    let w0 = 0,
      o = 0;
    if (hasBar) {
      const ft = h.closest?.(FT_SEL) || h.parentElement;
      w0 = ft?.clientWidth || st.w || 0;
      if (ft && w0 > 0) {
        const t0 = now(),
          cnt = ft.childElementCount ?? ft.children?.length ?? 0,
          mt = asString(qs(ft, MT_SEL)?.textContent || '');
        if (proc && st.oT && t0 - st.oT < 1e3 && st.oFt === ft && st.oW === w0 && st.oN === cnt && st.oM === mt) {
          o = st.oV;
        } else {
          const gC = e => run(() => root.getComputedStyle?.(e)),
            mO = (bx, d) => {
              let t = 0;
              for (const e of bx?.children || []) {
                if (e === h || e.hidden) continue;
                const w = e.offsetWidth;
                if (!(w > 0)) continue;
                const c = gC(e);
                if (/^[af]/.test(c?.position || '')) continue;
                if (e.contains?.(h)) {
                  if (d < 3) t += mO(e, d + 1);
                  continue;
                }
                if (asNumber(c?.flexGrow) > 0) {
                  if (!(e.childElementCount || e.children?.length)) {
                    if (asString(e.textContent || '').trim()) t += w + 8;
                    continue;
                  }
                  const s = d < 3 ? mO(e, d + 1) : 0;
                  if (s > 0) t += min(w, s) + 8;
                } else t += w + 8;
              }
              return t;
            };
          o = mO(ft, 0);
          st.oV = o;
          st.oFt = ft;
          st.oW = w0;
          st.oN = cnt;
          st.oM = mt;
          st.oT = proc ? t0 : 0;
        }
      }
    }
    const ps = byId(sr, P_ID);
    if (ps && sr.lastChild !== ps) sr.appendChild(ps);
    const pct = numOf(byId(sr, 'context-percent'));
    const crit = isFiniteNumber(pct) ? pct >= 88 : g1(h, 'data-pv-crit'),
      warn = !crit && isFiniteNumber(pct) && pct >= 75;
    setA(h, CL, crit ? 'crit' : warn ? 'warn' : '');
    setPv(h, st, g1(h, 'data-pv-open'));
    if (!hasBar) return;
    setA(bar, BB, !0);
    const cs = [...qa(bar, '.chip[data-card]')],
      byK = {},
      isOn = c => asBoolean(c && !c.hidden && ga(c, 'hidden') === null);
    for (const c of cs) byK[ga(c, 'data-card') || ''] = c;
    if (byK.context) setA(byK.context, BN, crit ? 'crit' : warn ? 'warn' : '');
    for (const [k, id] of [['five', 'five-balance'], ['week', 'week-balance']]) {
      const c = byK[k];
      if (!c) continue;
      const q = numOf(byId(sr, id));
      setA(c, BN, isFiniteNumber(q) && q <= 10 ? 'crit' : isFiniteNumber(q) && q <= 25 ? 'warn' : '');
    }
    const cC = byK.cache,
      sT = g1(h, 'data-show-tok'),
      hC = g1(h, 'data-hide-cache');
    let hasT = !1;
    if (cC) {
      setA(cC, 'data-br-hc', hC);
      const cr = numOf(byId(sr, 'cache-rate'));
      setA(cC, BN, !hC && isFiniteNumber(cr) && cr < 50 ? 'warn' : '');
      const lb = qs(cC, '[data-i18n="cache"]'),
        lt = asString(lb?.textContent || '').trim(),
        shL = !hC ? lt === '缓存' ? '缓' : lt === '快取' ? '快' : '' : '';
      ensMir(doc, cC, 'br-cl', 'span', lb, shL);
      setA(cC, 'data-br-cl', asBoolean(shL));
      const tk = sT ? shortTok(byId(sr, 'cache-total')?.textContent) : '';
      ensMir(doc, cC, 'br-tk', 'span', cC.firstChild, tk);
      hasT = asBoolean(tk);
    }
    const sC = byK.speed;
    if (sC) {
      const tps = numOf(byId(sr, 'tps')),
        okS = isFiniteNumber(tps) && tps > 0,
        tStr = okS ? asString(tps) : '',
        chg = asBoolean(okS && st.tS && st.tS !== tStr);
      setA(sC, 'data-br-sp', okS);
      st.tS = tStr;
      if (proc || chg) {
        st.live = !0;
        cancelTimer(st.lT);
        st.lT = 0;
        if (!proc && isFunction(root.setTimeout)) {
          st.lT = startTimer(() => {
            st.lT = 0;
            st.live = !1;
            setA(sC, BL, !1);
          }, 2600);
          run(() => st.lT?.unref?.());
        }
      } else if (!st.lT) st.live = !1;
      setA(sC, BL, okS && st.live);
    }
    const tC = byK.ttft;
    if (tC) {
      const ts = shortSec(byId(sr, 'ttft-val')?.textContent);
      ensMir(doc, tC, 'br-sh', 'strong', null, ts);
      setA(tC, 'data-br-ttft', asBoolean(ts));
    }
    const avail = w0 > 0 ? max(62, w0 - (o > 80 ? o + 16 : w0 < 440 ? 216 : 264)) : 9999;
    const eC = cC && hC && !hasT ? cC : null,
      act = c => isOn(c) && c !== eC,
      ac = cs.filter(act),
      dr = new Set(),
      cw = (k, t) => k === 'cache' ? hC ? 52 : CW.cache + (t ? 38 : 0) : CW[k] || 56;
    let fT = !1,
      need = 0;
    for (const c of ac) need += cw(ga(c, 'data-card') || '', hasT);
    if (need > avail && hasT && !hC && act(cC)) {
      fT = !0;
      need -= 38;
    }
    let left = ac.length;
    for (const k of DRP) {
      if (need <= avail || left <= 1) break;
      if (!act(byK[k])) continue;
      dr.add(k);
      left -= 1;
      need -= cw(k);
    }
    const H = k => dr.has(k),
      fd0 = fT || dr.size > 0,
      tier = !fd0 ? 'full' : H('five') || H('week') ? left <= 1 && act(byK.context) ? 'min' : 'tight' : H('cache') ? 'tight' : 'mid';
    setA(bar, BT, tier);
    setA(bar, BFD, fd0);
    if (cC) setA(cC, BFT, fT);
    let f1 = !0;
    for (const c of cs) {
      const fd = H(ga(c, 'data-card') || '') || c === eC,
        vis = act(c) && !fd;
      setA(c, BD, fd);
      setA(c, BV, vis);
      setA(c, BF, vis && f1);
      if (vis) f1 = !1;
    }
  }
  const clrPulse = (h, sr, st) => run(() => {
    cancelTimer(st?.lT);
    if (st) st.lT = 0;
    rmA(h, CL);
    setPv(h, st, !1);
    const bar = qs(sr, '.bar');
    for (const a of [BB, BT, BFD]) rmA(bar, a);
    qa(sr, '.chip[data-card]')?.forEach?.(n => {
      for (const a of CHIP_A) rmA(n, a);
    });
    qa(sr, '.br-cl,.br-tk,.br-sh')?.forEach?.(n => run(() => n.remove()));
  });
  const pePaused = (doc, f) => {
    if (f === !0 || doc?.hidden) return !0;
    const h = doc?.documentElement;
    return isFunction(h?.getAttribute) && (g1(h, 'data-ag-cs-win-blur') || ga(h, 'data-ag-borealis-motion') === 'off' || ga(h, 'data-ag-cs-motion') === 'off' || ga(h, 'data-ag-cs-perf-mode') === 'performance');
  };
  function createPrismCompatController(doc) {
    dead = !1;
    const sts = new Set(),
      pM = new Map(),
      peR = new Map();
    let lPol = '',
      lPr = '',
      susp = !1,
      pN = 0,
      eN = 0,
      dN = 0;
    const getSt = (h, sr) => {
      let s = pM.get(h);
      if (!s) pM.set(h, s = {
        sr,
        o: null,
        r: null,
        t: 0,
        w: 0,
        tS: '',
        live: !1,
        lT: 0,
        b: !1
      });else if (sr) s.sr = sr;
      return s;
    };
    const dropP = (h, s) => {
      cancelTimer(s.t);
      cancelTimer(s.lT);
      run(() => s.o?.disconnect?.());
      run(() => s.r?.disconnect?.());
      pM.delete(h);
    };
    function prune() {
      for (const [h, s] of pM) if (deadN(h) || h.shadowRoot !== s.sr) dropP(h, s);
      for (const [h, r] of peR) if (deadN(h)) {
        run(() => r.star?.remove?.());
        peR.delete(h);
      }
      for (const s of sts) if (deadN(s)) sts.delete(s);
    }
    function upsert(bx, id, css) {
      if (!bx || !isFunction(doc?.createElement)) return;
      let s = byId(bx, id);
      if (!s) {
        s = doc.createElement('style');
        s.id = id;
        sa(s, OWNED, '1');
        bx.appendChild(s);
      } else if (bx.lastChild !== s) bx.appendChild(s);
      if (s.__agCssRef !== css) {
        if (s.textContent !== css) s.textContent = css;
        s.__agCssRef = css;
      }
      sts.add(s);
    }
    function upPe(h, tg) {
      const btn = qs(tg, '.ag-pe-ear');
      if (!btn) return;
      const cur = qs(btn, '.ag-br-pe-star');
      if (cur) {
        const r = peR.get(h);
        if (r) r.star = cur;
        return;
      }
      const og = qs(btn, 'svg:not(.ag-br-pe-star)'),
        st = starSvg(doc);
      if (!st) return;
      if (og) {
        sa(og, PO, '1');
        if (og.style) og.style.display = 'none';
      }
      run(() => {
        if (btn.firstChild) btn.insertBefore(st, btn.firstChild);else btn.appendChild(st);
        peR.set(h, {
          star: st,
          orig: og
        });
      });
    }
    const runP = (h, sr, s) => {
      if (s.b) return;
      s.b = !0;
      try {
        syncPulse(doc, h, sr, s);
      } finally {
        run(() => s.o?.takeRecords?.());
        s.b = !1;
      }
    };
    function schedP(h, sr, s, ms) {
      if (dead || deadN(h)) return;
      if (!isFunction(root.setTimeout)) {
        runP(h, sr, s);
        return;
      }
      cancelTimer(s.t);
      s.t = startTimer(() => {
        s.t = 0;
        if (!dead && !deadN(h)) runP(h, sr, s);
      }, ms);
      run(() => s.t?.unref?.());
    }
    function watchP(h, sr, s) {
      if (!s.o && isFunction(root.MutationObserver)) {
        s.o = new root.MutationObserver(() => {
          if (!dead && !susp && !s.b) schedP(h, sr, s, 80);
        });
        run(() => {
          s.o.observe(sr, {
            childList: !0,
            subtree: !0,
            characterData: !0,
            attributes: !0,
            attributeFilter: AF_SR
          });
          s.o.observe(h, {
            attributes: !0,
            attributeFilter: AF_H
          });
        });
      }
      if (!s.r) {
        const anc = h.closest?.(FT_SEL) || h.parentElement;
        if (!anc) return;
        const onW = w => {
          if (dead || susp || !isFiniteNumber(w) || w <= 0) return;
          if (s.w > 0 && M0.abs(w - s.w) < 10) return;
          s.w = w;
          schedP(h, sr, s, 48);
        };
        const db = root.__agDomBus || root.__agPrismDomBus;
        if (isFunction(db?.observeSize)) {
          const off = run(() => db.observeSize(anc, sz => onW(sz?.width)));
          if (isFunction(off)) {
            s.r = {
              disconnect: off
            };
            return;
          }
        }
        if (isFunction(root.ResizeObserver)) {
          const ro = new root.ResizeObserver(es => {
            const e = es?.[es.length - 1],
              bb = isArray(e?.borderBoxSize) ? e.borderBoxSize[0] : e?.borderBoxSize;
            onW(bb?.inlineSize ?? e?.contentRect?.width);
          });
          run(() => {
            ro.observe(anc);
            s.r = ro;
          });
        }
      }
    }
    function setSuspended(nx) {
      susp = asBoolean(nx);
      if (susp) for (const s of pM.values()) {
        cancelTimer(s.t);
        s.t = 0;
        cancelTimer(s.lT);
        s.lT = 0;
        s.live = !1;
      }
      const p = pePaused(doc, susp);
      for (const h of peR.keys()) setA(h, PP, p);
    }
    function sync(pol, nxS) {
      if (dead || !isFunction(doc?.querySelectorAll)) return;
      if (typeof nxS === 'boolean') susp = nxS;
      prune();
      const L = pol === 'light';
      lPol = L ? 'light' : 'dark';
      lPr = ga(doc?.documentElement, 'data-ag-borealis-preset') || (L ? 'terracotta' : 'deep_night');
      const css = getCss(L, lPr);
      pN = 0;
      eN = 0;
      dN = 0;
      for (const h of qa(doc, '#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],[data-ag-pulse-bar="true"]')) {
        const sr = h?.shadowRoot;
        if (!sr || deadN(h)) continue;
        upsert(sr, P_ID, css.pulse);
        const s = getSt(h, sr);
        runP(h, sr, s);
        watchP(h, sr, s);
        pN += 1;
      }
      const pP = pePaused(doc, susp);
      for (const h of qa(doc, DT('prism-prompt-enhancer-suite'))) {
        const tg = h?.shadowRoot || h;
        if (!tg || deadN(h)) continue;
        setA(h, PP, pP);
        upsert(tg, E_ID, css.pe);
        upPe(h, tg);
        eN += 1;
      }
      for (const h of qa(doc, DT('ag-prism-dock-host'))) {
        const sr = h?.shadowRoot;
        if (!sr || deadN(h)) continue;
        upsert(sr, D_ID, css.dock);
        dN += 1;
      }
      prune();
    }
    function destroy() {
      dead = !0;
      usagePending = !1;
      for (const [h, s] of pM) {
        clrPulse(h, s.sr, s);
        dropP(h, s);
      }
      for (const [h, r] of peR) {
        run(() => rmA(h, PP));
        run(() => r.star?.remove?.());
        run(() => {
          if (r.orig) {
            rmA(r.orig, PO);
            if (r.orig.style) r.orig.style.display = '';
          }
        });
      }
      peR.clear();
      for (const s of sts) run(() => s?.remove?.());
      sts.clear();
      pN = 0;
      eN = 0;
      dN = 0;
    }
    return {
      sync,
      setSuspended,
      destroy,
      getDebugState: () => ({
        polarity: lPol,
        preset: lPr,
        suspended: susp,
        pulseHostsStyled: pN,
        promptEnhancerStyled: eN,
        dockHostsStyled: dN,
        injectedStyleCount: sts.size,
        pulseObservers: pM.size,
        pulseResizeObservers: [...pM.values()].filter(s => s.r).length,
        touchedRoots: pM.size,
        peIconsUpgraded: peR.size,
        cachedPolarities: Object.keys(cCache).length
      })
    };
  }
  mods.prismCompat = {
    readLiveQuotas,
    readHomeTelemetry,
    readRealUsageBreakdown,
    formatCompactTokens,
    requestUsageSummary,
    forceRefreshQuotas,
    getQuotaRefreshState,
    mountQuotaRefreshBtn
  };
  mods.createPrismCompatController = createPrismCompatController;
})(typeof window !== 'undefined' ? window : globalThis);

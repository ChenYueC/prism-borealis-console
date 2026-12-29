(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createHomeStatsUnit = function ({
    root,
    mods,
    OWNED,
    fin,
    isFn,
    tr,
    qs,
    qsa,
    sa,
    ga,
    ra,
    sp,
    rect,
    clamp,
    pnow,
    mr,
    ma,
    hasRaf,
    rAF,
    cAF,
    fx,
    sT,
    addAll,
    mkNode,
    isMOff,
    PERIOD_LABELS,
    P_ORD,
    formatTok,
    poolStatusLabel,
    resolve5hCountdownRatio,
    readPoolModels,
    buildHeatmapSpecs
  }) {
    function createHomeStatsPopoversController(doc, opts = {}) {
      const eng = root.__agPrismBorealisFluidEngine;
      if (!isFn(eng?.createHomeV4StatsPopovers) || !opts.hostEl) return null;
      let dead = false,
        act = null,
        dGuard = false,
        pIdx = 1,
        lQSig = '';
      const lsns = [],
        tmrs = new Set(),
        qRafs = [],
        vw = () => Number(root.innerWidth) || 1280;
      const isCap = () => Boolean(opts.isCaptureMode?.() || isMOff(doc) || ga(doc?.documentElement, 'data-ag-borealis-motion') === 'reduced');
      const noAnim = () => Boolean(opts.isReducedMotion?.() || isCap());
      const clrQ = () => {
        while (qRafs.length) cAF(qRafs.pop());
      };
      const addL = (t, ev, fn, cap) => {
        if (t?.addEventListener) {
          t.addEventListener(ev, fn, cap);
          lsns.push([t, ev, fn, cap]);
        }
      };
      const later = (fn, ms) => {
        if (!isFn(root.setTimeout)) return;
        const id = root.setTimeout(() => {
          tmrs.delete(id);
          if (!dead) fn();
        }, ms);
        tmrs.add(id);
      };
      const rollNum = (el, val, dir, inst) => {
        if (!el) return;
        const prev = el.dataset?.rollVal ?? el.textContent ?? '';
        if (el.dataset) el.dataset.rollVal = val;
        if (inst || noAnim() || !prev || prev === val || !isFn(doc?.createElement)) {
          el.textContent = val;
          return;
        }
        el.replaceChildren?.();
        el.appendChild(addAll(mkNode(doc, 'span', 'hv4-roll-slot', {
          'data-dir': dir < 0 ? -1 : 1
        }), [mkNode(doc, 'span', 'hv4-roll-out', null, prev), mkNode(doc, 'span', 'hv4-roll-in', null, val)]));
        later(() => {
          if (el.dataset?.rollVal === val) el.textContent = val;
        }, 340);
      };
      const blurSwap = (el, val, dir, inst) => {
        if (!el) return;
        const prev = el.textContent || '';
        el.textContent = val;
        if (inst || noAnim() || !prev || prev === val || !isFn(el.animate)) return;
        try {
          el.animate([{
            opacity: .25,
            transform: `translate3d(0,${dir < 0 ? -4 : 4}px,0)`
          }, {
            opacity: 1,
            transform: 'translate3d(0,0,0)'
          }], {
            duration: 220,
            easing: 'cubic-bezier(0.2,0,0,1)'
          });
        } catch {}
      };
      const animPct = (el, tg, dur = 540) => {
        if (!el) return;
        const finT = `${tg}%`;
        if (noAnim() || !hasRaf()) {
          el.textContent = finT;
          if (el.dataset) el.dataset.rollVal = finT;
          return;
        }
        const t0 = pnow(),
          fr = Math.max(0, tg - 36);
        const step = now => {
          if (dead) return;
          const u0 = clamp((now - t0) / dur, 0, 1);
          el.textContent = `${mr(fr + (tg - fr) * (1 - Math.pow(1 - u0, 3)))}%`;
          if (u0 < 1) qRafs.push(rAF(step));else {
            if (el.dataset) el.dataset.rollVal = finT;
            el.textContent = finT;
          }
        };
        qRafs.push(rAF(step));
      };
      const raw = eng.createHomeV4StatsPopovers({
        hostEl: opts.hostEl,
        getStageCenterX: isFn(opts.getStageCenterX) ? opts.getStageCenterX : () => vw() * 0.5,
        isReducedMotion: isFn(opts.isReducedMotion) ? opts.isReducedMotion : () => false,
        isCaptureMode: () => Boolean(dGuard || isCap()),
        onRequestClose() {
          close();
          opts.onStateChange?.(null);
        }
      });
      const qDock = qs(opts.hostEl, '.hv4-island-stack.is-quotas'),
        oDock = qs(opts.hostEl, '.hv4-island-stack.is-overview');
      const tipEl = qs(opts.hostEl, '.hv4-island-tooltip'),
        tipT = qs(tipEl, '.hv4-island-tooltip-title'),
        tipS = qs(tipEl, '.hv4-island-tooltip-sub');
      for (const n of [qDock, oDock, tipEl]) sa(n, OWNED, '1');
      const qRf = mods.prismCompat?.mountQuotaRefreshBtn?.(doc, qDock, {
        isVisible: () => act === 'quotas',
        onHydrate: () => hydrateQuotas(false),
        onAudio: () => root.__agBrAudio?.play?.('tap')
      });
      let tKey = '',
        tW = 168,
        tH = 42,
        tRaf = 0,
        pRaf = 0,
        pEv = null,
        tAnc = null,
        tDirty = false,
        tTop = 0,
        tX = 0,
        tY = 0;
      const posTip = (x, y) => {
        tX = x;
        tY = y;
        tipEl.style.left = `${fx(clamp(x, tW * 0.5 + 12, vw() - tW * 0.5 - 12), 1)}px`;
        tipEl.style.top = `${fx(Math.max(tH + 52, y - 12), 1)}px`;
      };
      function showTip(title, sub, x, y) {
        if (!tipEl || dead) return;
        const k = `${title || ''}\0${sub || ''}`,
          chg = k !== tKey;
        if (chg) {
          tKey = k;
          sT(tipT, title || '');
          sT(tipS, sub || '');
        }
        sa(tipEl, 'data-visible', 'true');
        posTip(x, y);
        if (chg && hasRaf()) {
          cAF(tRaf);
          tRaf = rAF(() => {
            tRaf = 0;
            if (dead || !tipEl || ga(tipEl, 'data-visible') !== 'true') return;
            const r = rect(tipEl);
            if (r && r.width > 20) {
              const nw = Math.max(r.width, 148),
                nh = r.height || 42;
              if (ma(nw - tW) > 2 || ma(nh - tH) > 2) {
                tW = nw;
                tH = nh;
                posTip(tX, tY);
              }
            }
          });
        }
      }
      const hideTip = () => {
        cAF(tRaf);
        cAF(pRaf);
        tRaf = pRaf = 0;
        pEv = tAnc = null;
        tDirty = false;
        sa(tipEl, 'data-visible', 'false');
      };
      const hit = t => t?.closest?.('.hv4-m3e-wavy-bar,.hv4-pixel-dot') || null,
        stp = ev => {
          ev.stopImmediatePropagation?.();
          ev.stopPropagation?.();
        };
      const onS = (ev, ck) => {
        const el = hit(ev?.target);
        if (!el) return;
        stp(ev);
        const ti = ga(el, 'data-real-tip-title'),
          sb = ga(el, 'data-real-tip-sub');
        if (!ti && !sb) return hideTip();
        const hasX = ev && typeof ev.clientX === 'number' && ev.clientX > 0;
        let r = null;
        if (el !== tAnc || tDirty || !hasX) {
          r = rect(el);
          tAnc = el;
          tDirty = false;
          tTop = r ? r.top : ev?.clientY || 200;
        }
        const cx = hasX ? ev.clientX : r ? r.left + r.width * 0.5 : vw() * 0.5;
        showTip(ti, sb, cx, tTop);
        if (ck && el.classList?.contains?.('hv4-m3e-wavy-bar')) {
          sa(el, 'data-tapped', 'true');
          later(() => ra(el, 'data-tapped'), 240);
        }
      };
      const fPm = () => {
        pRaf = 0;
        const ev = pEv;
        pEv = null;
        if (!dead && ev) onS(ev, false);
      };
      const onH = ev => onS(ev, false),
        onC = ev => onS(ev, true),
        onO = ev => {
          if (!hit(ev?.target)) return;
          stp(ev);
          hideTip();
        };
      const onM = ev => {
        if (dead) return;
        if (tAnc && (ev?.target === tAnc || tAnc.contains?.(ev?.target))) stp(ev);
        pEv = ev;
        if (!pRaf) pRaf = rAF(fPm) || (fPm(), 0);
      };
      for (const dk of [qDock, oDock]) if (dk) {
        for (const e of 'pointerenter pointerover focus focusin'.split(' ')) addL(dk, e, onH, true);
        addL(dk, 'pointermove', onM, true);
        addL(dk, 'click', onC, true);
        for (const e of 'pointerleave pointerout blur focusout'.split(' ')) addL(dk, e, onO, true);
      }
      function syncGeom() {
        if (dead || !act) return;
        tDirty = true;
        raw.syncPosition?.();
        const sr = rect(opts.hostEl);
        if (!sr || sr.width < 120) return;
        const cx = `${fx(sr.left + sr.width * 0.5, 1)}px`,
          w = `${Math.min(692, Math.max(280, Math.floor(sr.width - 28)))}px`;
        for (const d of [qDock, oDock]) if (d) {
          d.style.left = cx;
          d.style.width = w;
        }
      }
      const toPct = v => v != null && fin(Number(v)) ? `${clamp(Number(v), 0, 100)}%` : '0%';
      const nPt = v => {
          const s = String(v || '');
          return s === 'steady' ? 'on_track' : s;
        },
        nEm = v => {
          const n = Number(v);
          return fin(n) && n > 0 ? n : null;
        },
        nEx = v => {
          const n = v == null || v === '' ? NaN : Number(v);
          return fin(n) ? n : null;
        };
      const fE = ms => {
        const m = Math.max(1, mr(ms / 6e4)),
          h = Math.floor(m / 60),
          r = m % 60;
        return m < 60 ? `${m}m` : h < 24 ? `${h}h${r ? r + 'm' : ''}` : `${Math.floor(h / 24)}d${h % 24}h`;
      };
      function hydrateQuotas(anim = false) {
        if (!qDock || dead) return;
        clrQ();
        const quotas = mods.prismCompat?.readLiveQuotas?.(null) || {
            gemini: null,
            partner: null
          },
          usage = mods.prismCompat?.readRealUsageBreakdown?.() || null;
        const gM = readPoolModels('gemini', usage),
          pM = readPoolModels('partner', usage);
        const visible = act === 'quotas';
        const lm = visible && qs(qDock, '.hv4-island-live-meta span:last-child');
        if (lm) lm.textContent = quotas.gemini || quotas.partner ? '5h / 周双窗 · 实时同步' : '5h / 周双窗 · 等待配额快照';
        if (visible) qRf?.sync?.();
        const cards = visible ? qsa(qDock, '.hv4-island-card.is-pool') : [],
          specs = [['gemini', 'Gemini 共享池', quotas.gemini, gM, 'cobalt'], ['partner', 'Claude / GPT 共享池', quotas.partner, pM, 'sage']];
        const snap = {
            updatedAt: Date.now(),
            hasLive: Boolean(quotas.gemini || quotas.partner),
            gemini: null,
            partner: null
          },
          aB = [];
        for (let i = 0; i < specs.length; i += 1) {
          const card = cards[i],
            [key, title, q, names, tone] = specs[i];
          const h5 = q && q.pct5h != null ? clamp(Number(q.pct5h), 0, 100) : null,
            wk = q && q.pctWeek != null ? clamp(Number(q.pctWeek), 0, 100) : null,
            stL = poolStatusLabel(h5 != null ? h5 : wk);
          if (q) snap[key] = {
            label: title,
            status: stL,
            pct: q.pct ?? (h5 != null ? h5 : wk),
            pct5h: h5,
            eta5h: q.eta5h || '',
            resetMs5h: q.resetMs5h ?? null,
            pctWeek: wk,
            etaWeek: q.etaWeek || '',
            resetMsWeek: q.resetMsWeek ?? null,
            etaMs: nEm(q.etaMs ?? q.etaMs5h),
            expPct: nEx(q.expPct ?? q.expPct5h),
            paceTrend: nPt(q.paceTrend ?? q.paceTrend5h),
            pace: String((q.pace ?? q.pace5h) || ''),
            models: names.slice()
          };
          if (!card) continue;
          const setT = (sel, txt) => sT(qs(card, sel), txt);
          setT('.hv4-pool-name', title);
          setT('.hv4-pool-status span:last-child', stL);
          setT('.hv4-pool-reset-short', h5 != null ? q.eta5h ? `${q.eta5h} 后重置` : '5h 窗口活跃' : wk != null ? '仅周窗可用' : '—');
          setT('.hv4-pool-win-tag', h5 != null ? '5h 滑动窗剩余' : wk != null ? '5h 窗暂不可用' : '5h 滑动窗剩余');
          const rf = qs(card, '.hv4-ring-fill'),
            rh = qs(card, '.hv4-ring-hand'),
            r = Number(ga(rf, 'r')) || 10.5,
            cx = Number(ga(rf, 'cx')) || 14,
            cy = Number(ga(rf, 'cy')) || 14,
            circ = 2 * Math.PI * r,
            cd = resolve5hCountdownRatio(key, q, h5);
          if (rf) {
            sa(rf, 'stroke-dasharray', fx(circ));
            sa(rf, 'stroke-dashoffset', fx(circ * (1 - cd.r)));
          }
          if (rh) sa(rh, 'transform', `rotate(${fx(cd.ok ? (1 - cd.r) * 360 : 0, 1)} ${cx} ${cy})`);
          const pctT = h5 != null ? `${h5}%` : '—',
            pctEl = qs(card, '.hv4-pool-hero-pct'),
            wF = qs(card, '.hv4-wavy-fill'),
            wkF = qs(card, '.hv4-week-fill');
          if (anim && !noAnim() && h5 != null) {
            sp(wF, '--pct', '8%');
            if (wk != null) sp(wkF, '--pct', '8%');
            animPct(pctEl, h5, 540);
            aB.push([wF, toPct(h5), wkF, toPct(wk)]);
          } else {
            if (pctEl) {
              pctEl.textContent = pctT;
              if (pctEl.dataset) pctEl.dataset.rollVal = pctT;
            }
            sp(wF, '--pct', toPct(h5));
            sp(wkF, '--pct', toPct(wk));
          }
          const bar = qs(card, '.hv4-m3e-wavy-bar');
          if (bar) {
            const tips = [];
            if (h5 != null) {
              tips.push(`5h 剩余 ${h5}%`);
              if (q?.eta5h) tips.push(`${q.eta5h} 后重置`);
            } else if (wk != null) tips.push('5h 滑动窗暂不可用');
            if (wk != null) tips.push(`周余量 ${wk}%${q?.etaWeek ? ` (${q.etaWeek} 后重置)` : ''}`);
            const em = nEm(q?.etaMs ?? q?.etaMs5h);
            if (em) tips.push(`预计耗尽约 ${fE(em)}`);
            const ts = tips.length ? tips.join(' · ') : '等待 Antigravity 实时配额同步';
            sa(bar, 'aria-label', `${title} ${ts}`);
            sa(bar, 'data-real-tip-title', title);
            sa(bar, 'data-real-tip-sub', ts);
          }
          setT('.hv4-pool-week-label', q?.etaWeek ? `周累计窗 · ${q.etaWeek} 后重置` : '周累计窗');
          setT('.hv4-pool-week-pct', wk != null ? `${wk}%` : '—');
          const mBox = qs(card, '.hv4-pool-models');
          let pills = Array.from(qsa(card, '.hv4-pool-models .hv4-pool-model-pill'));
          while (mBox && pills.length < names.length && isFn(doc?.createElement)) {
            const pl = addAll(mkNode(doc, 'span', `hv4-pool-model-pill is-${tone}`), [mkNode(doc, 'span', 'hv4-pool-model-dot'), mkNode(doc, 'span', '', null, '')]);
            mBox.appendChild(pl);
            pills.push(pl);
          }
          for (let m = 0; m < pills.length; m += 1) {
            pills[m].hidden = m >= names.length;
            const l = qs(pills[m], 'span:last-child');
            if (m < names.length && l) l.textContent = names[m];
          }
        }
        if (aB.length && hasRaf()) qRafs.push(rAF(() => {
          if (!dead) qRafs.push(rAF(() => {
            if (!dead) for (const [wf, wp, kf, kp] of aB) {
              sp(wf, '--pct', wp);
              sp(kf, '--pct', kp);
            }
          }));
        }));
        root.__agBrQuotaSnapshot = snap;
        const sig = `${snap.gemini?.pct5h ?? '-'}|${snap.gemini?.pctWeek ?? '-'}|${snap.partner?.pct5h ?? '-'}|${snap.partner?.pctWeek ?? '-'}|${gM.join(',')}|${pM.join(',')}`;
        if (sig !== lQSig) {
          lQSig = sig;
          try {
            if (isFn(root.CustomEvent) && isFn(root.dispatchEvent)) root.dispatchEvent(new root.CustomEvent('ag-br:quota-snapshot', {
              detail: snap
            }));
          } catch {}
        }
      }
      function hydrateOverview(o = {}) {
        if (!oDock || dead || act !== 'overview') return;
        const period = raw.getOverviewPeriod?.() || '30d',
          pLbl = PERIOD_LABELS[period] || '近 30 天',
          dir = o.dir < 0 ? -1 : 1,
          aRoll = Boolean(o.animateRoll),
          aWave = Boolean(o.animateWave && !noAnim());
        const usage = mods.prismCompat?.readRealUsageBreakdown?.() || null,
          gSpec = buildHeatmapSpecs(period, Date.now());
        const rn = v => fin(Number(v)) ? Math.max(0, Number(v)) : 0,
          pick = (ob, a, b, c) => rn(ob?.[a] ?? ob?.[b] ?? ob?.[c]);
        const sumT = ob => pick(ob, 'total', 'totalTokens', 'tokens') || pick(ob, 'input', 'inputTokens') + pick(ob, 'output', 'outputTokens') + pick(ob, 'cacheRead', 'cacheReadTokens') + pick(ob, 'cacheWrite', 'cacheWriteTokens'),
          rmt = v => typeof v === 'number' ? rn(v) : sumT(v);
        let wTok = 0,
          wIn = 0,
          wCr = 0,
          sumSes = 0,
          maxTok = 0,
          actDays = 0,
          hasIds = false;
        const sesSet = new Set(),
          mMap = new Map(),
          seenIso = new Set(),
          cData = [];
        const hasDaily = Boolean(isFn(usage?.dailyMap?.get) && usage.dailyMap.size > 0);
        for (const spec of gSpec.cells) {
          const rec = !spec.fut && hasDaily ? usage.dailyMap.get(spec.iso) || null : null,
            inp = pick(rec, 'input', 'inputTokens'),
            cr = pick(rec, 'cacheRead', 'cacheReadTokens'),
            tok = rec ? sumT(rec) : 0;
          let ses = rn(rec?.sessions);
          if (rec?.sessionIds) {
            const ids = Array.isArray(rec.sessionIds) ? rec.sessionIds : rec.sessionIds?.[Symbol.iterator] ? [...rec.sessionIds] : [];
            if (ids.length) ses = ids.length;
            if (spec.inWin !== false && spec.iso && !seenIso.has(spec.iso)) {
              hasIds = true;
              for (const id of ids) sesSet.add(String(id));
            }
          }
          if (tok > maxTok) maxTok = tok;
          if (spec.inWin !== false && spec.iso && !seenIso.has(spec.iso)) {
            seenIso.add(spec.iso);
            if (rec?.models && typeof rec.models === 'object') for (const [k, v] of rec.models instanceof Map ? [...rec.models.entries()] : Object.entries(rec.models)) {
              const nm = tr(k),
                mt = rmt(v);
              if (nm && mt > 0) mMap.set(nm, (mMap.get(nm) || 0) + mt);
            }
            if (tok > 0 || ses > 0) actDays += 1;
            sumSes += ses;
            wTok += tok;
            wIn += inp;
            wCr += cr;
          }
          cData.push({
            sp: spec,
            s: ses,
            t: tok,
            sv: spec.slot >= 0 && Array.isArray(rec?.slots) ? rn(rec.slots[spec.slot]) : null
          });
        }
        const cumS = rn(usage?.sessions),
          cumT = pick(usage, 'totalTokens', 'tokens', 'total'),
          hasCum = cumS > 0 || cumT > 0;
        const wSes = hasIds ? sesSet.size : cumS > 0 ? Math.min(sumSes, cumS) : sumSes,
          hasPer = wSes > 0 || wTok > 0,
          cDen = wIn + wCr,
          pCache = cDen > 0 ? mr(wCr / cDen * 100) : null;
        let kpi,
          hSub,
          mTag,
          mItems = [],
          empLbl = `${pLbl}暂无模型用量`,
          empPct = '0%';
        if (!usage) {
          kpi = [['—', '等待同步'], ['—', '等待同步'], ['—', '等待同步']];
          hSub = empLbl = '等待本地用量同步';
          mTag = '等待同步';
          empPct = '—';
        } else if (hasPer) {
          kpi = [[String(wSes), pLbl], [formatTok(wTok), pLbl], [pCache != null ? `${pCache}%` : '—', pCache != null ? '实测命中' : '暂无']];
          hSub = `活跃 ${actDays} 天 · 共 ${formatTok(wTok)} tokens`;
          if (mMap.size > 0) {
            mTag = pLbl;
            mItems = [...mMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, tokens]) => ({
              name,
              tokens
            }));
          } else {
            mTag = `${pLbl} · 无明细`;
            empLbl = '当前周期无分模型明细';
            empPct = '—';
          }
        } else if (hasDaily) {
          kpi = [['0', `${pLbl} · 零活动`], ['0', `${pLbl} · 零活动`], ['—', '零活动']];
          hSub = hasCum ? `${pLbl}无活跃记录 · 累计 ${cumS} 次会话` : `${pLbl}无活跃记录`;
          mTag = `${pLbl} · 零活动`;
        } else if (hasCum) {
          kpi = [[cumS > 0 ? String(cumS) : '—', '全部累计'], [cumT > 0 ? formatTok(cumT) : '—', '全部累计'], [usage.cachePct != null ? `${usage.cachePct}%` : '—', usage.cachePct != null ? '累计命中' : '暂无']];
          hSub = '暂无按日明细 · 仅汇总累计';
          mItems = Array.isArray(usage.models) ? usage.models.map(m => ({
            name: tr(m?.name || m?.id),
            tokens: rmt(m)
          })).filter(m => m.name && m.tokens > 0).slice(0, 4) : [];
          mTag = mItems.length ? '全部累计' : '全部累计 · 无明细';
          empLbl = '暂无分模型明细';
          empPct = '—';
        } else {
          kpi = [['0', pLbl], ['0', pLbl], ['—', '暂无']];
          hSub = `${pLbl}无活跃记录`;
          mTag = `${pLbl} · 零活动`;
        }
        const kV = qsa(oDock, '.hv4-kpi-val'),
          kD = qsa(oDock, '.hv4-kpi-delta');
        for (let i = 0; i < kV.length && i < kpi.length; i += 1) {
          rollNum(kV[i], kpi[i][0], dir, !aRoll);
          blurSwap(kD[i], kpi[i][1], dir, !aRoll);
        }
        const ht = qs(oDock, '.is-heatmap .hv4-subcard-title'),
          hs = qs(oDock, '.is-heatmap .hv4-subcard-sub');
        if (ht) ht.textContent = `${pLbl}活跃脉搏`;
        blurSwap(hs, hSub, dir, !aRoll);
        const grid = qs(oDock, '.hv4-pixel-heat-grid');
        if (grid && isFn(doc?.createElement)) {
          sa(grid, 'data-period', period);
          sp(grid, '--heat-cols', gSpec.cols);
          sp(grid, '--heat-rows', gSpec.rows);
          const frag = isFn(doc.createDocumentFragment) ? doc.createDocumentFragment() : null,
            out = [];
          for (const cd of cData) {
            const spc = cd.sp,
              dot = mkNode(doc, 'button', aWave ? 'hv4-pixel-dot is-wave-in' : 'hv4-pixel-dot', {
                type: 'button',
                'data-col': spc.col,
                'data-row': spc.row
              });
            if (aWave) sp(dot, '--wave-delay', `${(spc.col + spc.row) * gSpec.waveStepMs}ms`);
            if (spc.iso) sa(dot, 'data-date', spc.iso);
            let lv = 0,
              ts = '0 次本地会话';
            if (spc.fut) {
              sa(dot, 'data-future', 'true');
              ts = '未来日期';
            } else if (!usage) ts = '等待本地用量同步';else if (!hasDaily) ts = '暂无按日明细';else if (cd.t > 0 && maxTok > 0) {
              const rt = cd.t / maxTok,
                bL = rt > 0.75 ? 4 : rt > 0.45 ? 3 : rt > 0.2 ? 2 : 1;
              if (spc.slot >= 0) {
                lv = cd.sv != null ? cd.sv > 0 ? clamp(Math.ceil(cd.sv / maxTok * 4), 1, 4) : 0 : clamp(mr(bL * [0.75, 1, 0.9, 0.65][(spc.slot + spc.col) % 4]), cd.s > 1 ? 1 : spc.slot === spc.col % 4 ? 1 : 0, 4);
                ts = `当日 ${cd.s} 次会话 · ${formatTok(cd.t)} tokens`;
              } else {
                lv = bL;
                ts = `${cd.s} 次会话 · ${formatTok(cd.t)} tokens`;
              }
            } else if (cd.s > 0) {
              lv = spc.slot >= 0 ? spc.slot === spc.col % 4 ? 1 : 0 : 1;
              ts = spc.slot >= 0 ? `当日 ${cd.s} 次会话` : `${cd.s} 次会话`;
            }
            sa(dot, 'data-lv', lv);
            sa(dot, 'aria-label', `${spc.lbl}：${ts}`);
            sa(dot, 'data-real-tip-title', spc.lbl);
            sa(dot, 'data-real-tip-sub', ts);
            if (frag) frag.appendChild(dot);else out.push(dot);
          }
          if (frag && isFn(grid.replaceChildren)) grid.replaceChildren(frag);else grid.replaceChildren?.(...out);
        }
        const mtEl = qs(oDock, '.hv4-subcard-pill');
        if (mtEl) mtEl.textContent = mTag;
        const rows = qsa(oDock, '.hv4-model-bar-row'),
          mSum = mItems.reduce((a, m) => a + (m.tokens || 0), 0);
        const setRow = (row, hid, nm, pct, w) => {
          row.hidden = hid;
          const nEl = qs(row, '.hv4-model-bar-name'),
            pEl = qs(row, '.hv4-model-bar-pct');
          if (nEl) nEl.textContent = nm;
          rollNum(pEl, pct, dir, !aRoll);
          sp(qs(row, '.hv4-model-bar-fill'), '--pct', w);
        };
        for (let i = 0; i < rows.length; i += 1) {
          const it = mItems[i] || null;
          if (it && mSum > 0) {
            const p = `${Math.max(1, mr(it.tokens / mSum * 100))}%`;
            setRow(rows[i], false, it.name, p, p);
          } else if (i === 0 && !mItems.length) setRow(rows[i], false, empLbl, empPct, '0%');else setRow(rows[i], true, '', '', '0%');
        }
      }
      function refreshActive(entering = false) {
        if (dead) return;
        hydrateQuotas(entering);
        if (act === 'overview') hydrateOverview({
          animateWave: entering
        });
        syncGeom();
      }
      if (oDock) {
        addL(oDock, 'click', ev => {
          if (!ev?.target?.closest?.('.hv4-period-btn')) return;
          pIdx = P_ORD.indexOf(raw.getOverviewPeriod?.() || '30d');
          dGuard = true;
        }, true);
        addL(oDock, 'click', ev => {
          if (!ev?.target?.closest?.('.hv4-period-btn')) return;
          dGuard = false;
          const nx = P_ORD.indexOf(raw.getOverviewPeriod?.() || '30d');
          root.__agBrAudio?.play?.('tap');
          hydrateOverview({
            animateWave: true,
            animateRoll: true,
            dir: nx >= pIdx ? 1 : -1
          });
        }, false);
      }
      function open(kind) {
        if (dead) return;
        const prev = act;
        act = kind === act ? null : kind;
        hideTip();
        clrQ();
        dGuard = true;
        try {
          raw.open(act);
        } finally {
          dGuard = false;
        }
        refreshActive(prev !== act);
        if (act && prev !== act) later(() => {
          tDirty = true;
        }, 440);
        if (act === 'overview') mods.prismCompat?.requestUsageSummary?.(() => hydrateOverview({
          animateRoll: true
        }));
        opts.onStateChange?.(act);
      }
      function close() {
        if (dead || act === null) return;
        act = null;
        hideTip();
        clrQ();
        dGuard = true;
        try {
          raw.open(null);
        } finally {
          dGuard = false;
        }
        opts.onStateChange?.(null);
      }
      hydrateQuotas();
      return {
        open,
        close,
        getActive: () => act,
        getTopCenterAnchor: () => raw.getTopCenterAnchor?.() || null,
        refresh() {
          refreshActive();
        },
        syncPosition: syncGeom,
        contains: t => Boolean(t && (qDock?.contains?.(t) || oDock?.contains?.(t))),
        destroy() {
          if (dead) return;
          dead = true;
          act = null;
          hideTip();
          clrQ();
          qRf?.destroy?.();
          for (const id of tmrs) root.clearTimeout?.(id);
          tmrs.clear();
          for (const [el, ev, fn, cap] of lsns) {
            try {
              el?.removeEventListener?.(ev, fn, cap);
            } catch {}
          }
          lsns.length = 0;
          try {
            raw.destroy?.();
          } catch {}
        }
      };
    }
    return {
      createHomeStatsPopoversController
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

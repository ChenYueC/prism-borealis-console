(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createCascadeStateUnit = function ({
    root,
    safe,
    QUESTION_TOOL_RE,
    isF,
    isO,
    isA,
    T,
    Ts,
    ga,
    qs,
    qa,
    RF,
    RI,
    normRunStatus,
    normStepStatus,
    normTermReason,
    TK_RE,
    AP_RE,
    CS_KEY,
    CS_CAP,
    csC,
    lvM,
    cwM,
    bwS,
    advM,
    getCachedStore,
    isBgSummary,
    nN,
    isBgOnlySummary
  }, live) {
    const tsK = v => !v ? '' : typeof v === 'bigint' || typeof v === 'number' && isFinite(v) ? '' + v : typeof v === 'string' ? v.trim() : isO(v) && (v.seconds !== void 0 || v.nanos !== void 0) ? `${nN(v.seconds)}:${nN(v.nanos)}` : '';
    const tsM = v => {
      if (!v) return 0;
      if (typeof v === 'bigint' || typeof v === 'number' && isFinite(v)) {
        const x = nN(v);
        return x > 1e11 ? x : x * 1e3;
      }
      if (typeof v === 'string') {
        if (/^\d+:\d+$/.test(v)) {
          const [s, n] = v.split(':');
          return nN(s) * 1e3 + Math.floor(nN(n) / 1e6);
        }
        const p = Date.parse(v);
        return isFinite(p) ? p : 0;
      }
      return isO(v) && (v.seconds !== void 0 || v.nanos !== void 0) ? nN(v.seconds) * 1e3 + Math.floor(nN(v.nanos) / 1e6) : 0;
    };
    const uwS = r => isO(r?.summary) ? r.summary : isO(r) ? r : null;
    const ldC = () => {
      if (live.csR === root) return;
      live.csR = root;
      csC.clear();
      const a = safe(() => JSON.parse(root.sessionStorage?.getItem?.(CS_KEY) || 'null'));
      if (isA(a)) for (const x of a.slice(-CS_CAP)) if (x && typeof x.cid === 'string' && x.cid && /^(?:approval|question|takeover|error)$/.test(x.state || '')) csC.set(x.cid, {
        state: x.state,
        waitingKind: x.waitingKind || '',
        toolName: x.toolName || '',
        modKey: String(x.modKey || ''),
        userKey: String(x.userKey || ''),
        observedAt: +x.observedAt || 0,
        obsStatus: +x.obsStatus || 0
      });
    };
    const svC = () => safe(() => {
      if (isF(root.sessionStorage?.setItem)) {
        const r = [];
        csC.forEach((v, cid) => r.push({
          cid,
          ...v
        }));
        root.sessionStorage.setItem(CS_KEY, JSON.stringify(r.slice(-CS_CAP)));
      }
    });
    const wrC = (id, e) => {
      ldC();
      const p = csC.get(id);
      if (p && p.state === e.state && p.waitingKind === e.waitingKind && p.modKey === e.modKey && p.userKey === e.userKey && p.obsStatus === e.obsStatus) return;
      csC.delete(id);
      csC.set(id, e);
      while (csC.size > CS_CAP) csC.delete(csC.keys().next().value);
      svC();
    };
    const rmC = id => {
      ldC();
      if (csC.delete(id)) svC();
    };
    const setCw = (id, mK, uK, at) => {
      cwM.delete(id);
      cwM.set(id, {
        modKey: mK,
        userKey: uK,
        at
      });
      while (cwM.size > CS_CAP) cwM.delete(cwM.keys().next().value);
    };
    const addBw = id => {
      bwS.delete(id);
      bwS.add(id);
      while (bwS.size > CS_CAP) bwS.delete(bwS.values().next().value);
    };
    const isHid = (n, st) => {
      for (let c = n; c && c !== st; c = c.parentElement || c.parentNode) {
        if (c.nodeType !== 1) break;
        if (c.hidden === true || c.hasAttribute?.('hidden')) return true;
        const s = c.style;
        if (s && (s.visibility === 'hidden' || s.getPropertyValue?.('visibility') === 'hidden' || s.display === 'none' || s.getPropertyValue?.('display') === 'none')) return true;
      }
      return false;
    };
    const hasVisAtt = r => {
      for (const e of qa(r, `${Ts('attention-dot', 'attention-count')},${T('status-unread-dot')}[data-tone="amber"]`)) if (!isHid(e, r)) return true;
      return false;
    };
    function classifyInteractionCase(s) {
      if (!isO(s)) return {
        waitingKind: 'approval',
        toolName: ''
      };
      const it = s.requestedInteraction?.interaction || s.interaction || s.requestedInteraction || s,
        rc = String(it?.case || s.interactionCase || s.kind || s.case || '').trim(),
        nc = rc.replace(/^requested_?interaction_?/i, '').replace(/_/g, '').toLowerCase();
      const tn = String(s.toolName || s.tool?.name || s.requestedInteraction?.toolName || s.plannerResponse?.toolCalls?.[0]?.name || s.metadata?.toolCall?.name || s.name || '').trim(),
        rs = it?.value?.resource || s.permission?.resource || s.resource;
      const wk = nc === 'askquestion' || QUESTION_TOOL_RE.test(tn) ? 'question' : TK_RE.test(nc) || nc === 'permission' && String(rs?.action || '').toLowerCase() === 'custom' && /^computer_confirm:/i.test(String(rs?.target || '')) || !AP_RE.test(nc) && /takeover|browser_action|open_browser|computer_confirm/i.test(tn) ? 'takeover' : 'approval';
      return {
        waitingKind: wk,
        toolName: tn || rc
      };
    }
    function iStL(ss) {
      if (!isA(ss) || !ss.length) return null;
      let sa = 0,
        te = null;
      for (let i = ss.length - 1; i >= 0; i--) {
        const s = ss[i];
        if (!isO(s)) continue;
        const t = String(s.type || s.step?.case || s.case || '').toUpperCase();
        if (s.userInput || /^(?:CORTEX_STEP_TYPE_)?USER_?INPUT$/.test(t)) break;
        const c = normStepStatus(s.status);
        if (c === 9) {
          const x = classifyInteractionCase(s);
          return {
            state: x.waitingKind,
            waiting: true,
            waitingKind: x.waitingKind,
            error: false,
            toolName: x.toolName
          };
        }
        if (c === 1 || c === 2 || c === 8 || c === 11) sa = 1;else if (c === 7 && !sa && !te) te = {
          state: 'error',
          waiting: false,
          waitingKind: '',
          error: true,
          toolName: String(s.toolName || s.name || '')
        };
      }
      return te || {
        state: '',
        waiting: false,
        waitingKind: '',
        error: false,
        toolName: ''
      };
    }
    const pkS = o => !isO(o) ? null : isA(o.steps) && o.steps.length && isO(o.steps[0]) ? o.steps : isA(o.trajectory?.steps) && o.trajectory.steps.length ? o.trajectory.steps : isA(o.turns) && o.turns.length ? o.turns.flatMap(t => isA(t?.steps) ? t.steps : []).filter(Boolean) : null;
    const fFb = el => {
      if (!isO(el)) return null;
      const ks = safe(() => Object.keys(el)) || [];
      for (const k of ks) if (k.startsWith(RF) || k.startsWith(RI)) return el[k];
      return null;
    };
    const fStp = (f, dn) => {
      if (!isO(f)) return null;
      const h = pkS(f.memoizedProps) || pkS(f.memoizedProps?.value);
      if (h || !dn) return h;
      for (let hk = f.memoizedState, j = 0; hk && j < 14; hk = hk.next, j++) {
        const m = hk.memoizedState,
          hh = pkS(m) || (isA(m) && m.length && isO(m[0]) && ('status' in m[0] || 'requestedInteraction' in m[0]) ? m : null);
        if (hh) return hh;
      }
      return null;
    };
    const rchF = (f, t) => {
      for (let p = f, k = 0; p && k < 48; p = p.return, k++) if (p === t) return true;
      return false;
    };
    const svF = (v, f, st, up) => {
      live.exFC.set(v, {
        r: typeof WeakRef === 'function' ? new WeakRef(f) : f,
        st,
        up,
        hr: !!f.return,
        sc: st.child
      });
    };
    function exVS(v) {
      const st = fFb(v);
      if (!st) return null;
      const ce = live.exFC.get(v);
      if (ce && (ce.st === st || ce.st === st.alternate) && v.isConnected !== false) {
        let cf = ce.r?.deref ? ce.r.deref() : ce.r;
        if (cf) {
          const ok = ce.up ? rchF(st, cf) || (cf.alternate && rchF(st, cf.alternate) ? (cf = cf.alternate, true) : false) : ce.hr ? rchF(cf, st) || (cf.alternate && rchF(cf.alternate, st) ? (cf = cf.alternate, true) : false) : st.child === ce.sc;
          if (ok) {
            const h = fStp(cf, !ce.up);
            if (h) return h;
          }
        }
        live.exFC.delete(v);
      }
      for (let f = st, d = 0; f && d < 28; f = f.return, d++) {
        const h = fStp(f, 0);
        if (h) {
          svF(v, f, st, 1);
          return h;
        }
      }
      const sn = new Set(),
        q = [st];
      for (let i = 0; i < q.length && i < 200; i++) {
        const f = q[i];
        if (!isO(f) || sn.has(f)) continue;
        sn.add(f);
        const h = fStp(f, 1);
        if (h) {
          svF(v, f, st, 0);
          return h;
        }
        if (f.child) q.push(f.child);
        if (f !== st && f.sibling) q.push(f.sibling);
      }
      return null;
    }
    function iAC(v) {
      if (!v?.querySelector) return null;
      if (qs(v, T('interaction-takeover-card'))) return {
        state: 'takeover',
        waiting: true,
        waitingKind: 'takeover',
        error: false,
        toolName: 'takeover-card'
      };
      if (qs(v, Ts('inline-permission-card', 'computer-permissions-card'))) return {
        state: 'approval',
        waiting: true,
        waitingKind: 'approval',
        error: false,
        toolName: 'permission-card'
      };
      for (const q of qa(v, T('ask-question-header-icon'))) if (!q.closest?.(T('ask-question-entry-readonly'))) return {
        state: 'question',
        waiting: true,
        waitingKind: 'question',
        error: false,
        toolName: 'ask-question-card'
      };
      return null;
    }
    function vCid(v, st) {
      const a = ga(v, 'data-cascade-id');
      if (a && a !== 'conversation') return a;
      for (let f = fFb(v), d = 0; f && d < 28; f = f.return, d++) {
        const p = f.memoizedProps || f.pendingProps,
          i = p?.cascadeId || p?.conversationId;
        if (typeof i === 'string' && i.trim()) return i.trim();
      }
      const m = String(root.location?.pathname || '').match(/\/c\/([^/?#]+)/);
      return m?.[1] ? safe(() => decodeURIComponent(m[1])) || m[1] : String(st?.conversation?.convoState?.cascadeId || st?.conversation?.cascadeId || '').trim();
    }
    const setViewPass = on => {
      if (on) {
        if (!live.lvP) {
          live.lvPD = live.lvPS = null;
        }
        live.lvP += 1;
      } else {
        live.lvP = Math.max(0, live.lvP - 1);
        if (!live.lvP) {
          live.lvPD = live.lvPS = null;
        }
      }
    };
    function rfV(d, sums, st) {
      if (live.lvP > 0 && d === live.lvPD && st === live.lvPS) return;
      if (live.lvP > 0) {
        live.lvPD = d;
        live.lvPS = st;
      }
      const v = qs(d, T('conversation-view'));
      if (!v) {
        lvM.clear();
        live.lvE = null;
        live.lvD = d;
        live.lvT = 0;
        return;
      }
      const now = Date.now();
      if (d === live.lvD && v === live.lvE && now - live.lvT < 120) {
        const i0 = vCid(v, st),
          pL = i0 ? lvM.get(i0) : null,
          c0 = iAC(v);
        if (!pL || !!pL.waiting === !!c0?.waiting && (!c0 || pL.waitingKind === c0.waitingKind)) return;
      }
      live.lvD = d;
      live.lvE = v;
      live.lvT = now;
      lvM.clear();
      const id = vCid(v, st);
      if (!id) return;
      const s = uwS(sums?.[id]),
        sr = exVS(v),
        rs = sr ? iStL(sr) : null,
        cr = iAC(v),
        ix = isO(st?.trajectorySummaries?.indexes) ? st.trajectorySummaries.indexes : {};
      ldC();
      const pv = csC.get(id);
      const hasCnt = !!qs(v, `[data-step-index],${Ts('user-message', 'planner-response-text')}`);
      const vc = Boolean(rs !== null || hasCnt && !cr && !rs?.waiting || pv && /-card$/.test(pv.toolName || '') && !cr),
        lv = rs?.waiting ? rs : cr?.waiting ? cr : rs?.error ? rs : {
          state: '',
          waiting: false,
          waitingKind: '',
          error: false,
          toolName: '',
          vc
        };
      const mK = tsK(s?.lastModifiedTime || s?.updatedAt),
        uK = tsK(s?.lastUserInputTime),
        raw = normRunStatus(s?.status);
      lvM.set(id, lv);
      if (lv.waiting || lv.error) {
        if (lv.waiting) {
          cwM.delete(id);
          advM.delete(id);
        }
        wrC(id, {
          state: lv.state,
          waitingKind: lv.waitingKind || '',
          toolName: lv.toolName || '',
          modKey: mK,
          userKey: uK,
          observedAt: now,
          obsStatus: raw
        });
      } else if (lv.vc) {
        const hadW = Boolean(pv?.waitingKind || bwS.has(id));
        rmC(id);
        if (hadW && !pWS(s, id, ix) && advM.get(id) !== `${mK}|${uK}`) setCw(id, mK, uK, now);
      }
    }
    const pWS = (s, id, ix) => {
      const w = isA(s?.waitingSteps) ? s.waitingSteps : [];
      if (w.length) {
        let b = null;
        for (const x of w) {
          const c = classifyInteractionCase(x);
          if (c.waitingKind === 'takeover') return c;
          if (c.waitingKind === 'question' || !b) b = c;
        }
        return b;
      }
      return (typeof s?.waitingSteps === 'number' || typeof s?.waitingSteps === 'bigint' ? nN(s.waitingSteps) > 0 : false) || ix?.hasWaitingSteps?.[id] || nN(s?.openCardCount) > 0 ? {
        waitingKind: 'approval',
        toolName: ''
      } : null;
    };
    const rkW = (c, n) => !n ? c : !c || n === 'takeover' || n === 'question' && c === 'approval' ? n : c;
    function bubK(cid, sums, ix) {
      let wk = '',
        hr = 0;
      const bp = ix?.byParent;
      if (isO(bp)) {
        const vs = new Set([cid]),
          q = [cid];
        for (let i = 0; i < q.length && i < 64; i++) {
          const rw = isF(bp.get) ? bp.get(q[i]) : bp[q[i]];
          if (!rw) continue;
          const ls = isA(rw) ? rw : isF(rw.forEach) ? Array.from(rw) : Object.keys(rw).filter(k => rw[k]);
          for (const k of ls) {
            if (!k || vs.has(k)) continue;
            vs.add(k);
            q.push(k);
            const ks = uwS(sums[k]);
            if (!ks || ks.killed || isBgSummary(ks)) continue;
            wk = rkW(wk, pWS(ks, k, ix)?.waitingKind || csC.get(k)?.waitingKind || '');
            const kr = normRunStatus(ks.status);
            if (kr === 2 || kr === 4 || ks.notFullyIdle && !isBgOnlySummary(ks)) hr = 1;
          }
        }
      }
      const am = ix?.activeSubagentsByParent?.[cid];
      if (isO(am)) for (const [k, v] of Object.entries(am)) {
        if (!v || !k || k === cid || isBgSummary(sums[k]) || sums[k]?.killed) continue;
        if (!isBgOnlySummary(sums[k])) hr = 1;
        wk = rkW(wk, pWS(uwS(sums[k]), k, ix)?.waitingKind || csC.get(k)?.waitingKind || '');
      }
      return {
        wk,
        hr: !!hr
      };
    }
    function mkRes(id, src, k, e, w, wk, tn, run, bg, u, raw, subT, isC, subR) {
      const st = k ? 'idle' : e ? 'error' : w ? wk : run ? 'running' : bg ? 'task' : u ? 'unread' : 'idle';
      return {
        id,
        state: st,
        source: src,
        active: run || bg || w,
        isWorking: run,
        waiting: w,
        waitingKind: w ? wk : null,
        waitingToolName: tn || '',
        background: bg,
        unread: u,
        unreadTone: e ? 'error' : w ? 'amber' : u ? 'primary' : null,
        hasError: e,
        killed: k,
        status: k ? 'killed' : e ? 'error' : w ? 'waiting' : run ? 'running' : bg ? 'background' : 'idle',
        rawStatus: raw,
        subagentTypeName: subT,
        isCoordinator: isC,
        hasRunningSubagents: subR
      };
    }
    function resolveCascadeStatus(id, doc, rowEl) {
      const cid = String(id || '').trim();
      if (!cid) return null;
      const d = doc || root.document,
        st = safe(() => getCachedStore(d)?.getState?.()),
        ts = isO(st?.trajectorySummaries) ? st.trajectorySummaries : null;
      const sums = isO(ts?.summaries) ? ts.summaries : {},
        ix = isO(ts?.indexes) ? ts.indexes : {},
        sum = uwS(sums[cid]),
        raw = normRunStatus(sum?.status),
        k = !!sum?.killed;
      const subT = String(sum?.trajectoryMetadata?.subagentSpec?.typeName || sum?.subagentSpec?.typeName || sum?.subagentTypeName || '').trim(),
        isC = !!(ix.coordinator?.[cid] || sum?.trajectoryMetadata?.isCoordinator || sum?.isCoordinator);
      const bFn = root.__agPrismConvStateBridge?.resolve,
        mK = tsK(sum?.lastModifiedTime || sum?.updatedAt),
        uK = tsK(sum?.lastUserInputTime),
        vM = tsM(sum?.annotations?.lastUserViewTime);
      if (ts) {
        ldC();
        rfV(d, sums, st);
      }
      const lv = lvM.get(cid) || null,
        sw = pWS(sum, cid, ix);
      const fp = `${mK}|${uK}`;
      let cw = cwM.get(cid) || null;
      if (cw && (lv?.waiting || sw || cw.modKey !== mK || cw.userKey !== uK || hasVisAtt(rowEl))) {
        if (cw.modKey !== mK || cw.userKey !== uK) {
          advM.set(cid, fp);
          bwS.delete(cid);
        }
        cwM.delete(cid);
        cw = null;
      }
      if (advM.has(cid) && (lv?.waiting || sw || advM.get(cid) !== fp)) advM.delete(cid);
      let src = 'fallback';
      if (isF(bFn)) {
        const b = safe(() => bFn.call(root.__agPrismConvStateBridge, cid, sum || void 0, rowEl || void 0));
        if (isO(b)) {
          const bs = String(b.state || 'idle').trim().toLowerCase(),
            w = !k && !!(b.waiting || bs === 'approval' || bs === 'question' || bs === 'takeover'),
            wk = !w ? '' : String(b.waitingKind || '').toLowerCase() || (bs === 'question' ? 'question' : bs === 'takeover' ? 'takeover' : 'approval'),
            e = !k && !w && !!(b.error || bs === 'error'),
            r = !k && !w && !e && !!(b.running || bs === 'running'),
            bg = !k && !w && !e && !r && !!(b.task || bs === 'task'),
            u = !k && !w && !e && !r && !bg && !!(b.unread || bs === 'unread');
          if (w) {
            if (advM.get(cid) !== fp) {
              addBw(cid);
              if (!cw && lv && !lv.waiting && lv.vc && !sw && !hasVisAtt(rowEl)) {
                setCw(cid, mK, uK, Date.now());
                cw = cwM.get(cid) || null;
              }
            }
            if (!cw || lv?.waiting || sw || hasVisAtt(rowEl)) return mkRes(cid, 'bridge', k, e, w, wk, String(b.toolName || ''), r, bg, u, raw, subT, isC, !!(sum?.hasRunningSubagents || r));
            src = 'fallback-override';
          } else return mkRes(cid, 'bridge', k, e, w, wk, String(b.toolName || ''), r, bg, u, raw, subT, isC, !!(sum?.hasRunningSubagents || r));
        }
      }
      if (!ts) return null;
      const iA = !!ix.active?.[cid],
        hW = !!ix.hasWaitingSteps?.[cid],
        uI = !!ix.serverUnread?.[cid],
        bgI = nN(ix.byBackgroundTaskCount?.[cid]),
        sub = bubK(cid, sums, ix),
        capE = st?.remoteCapacityErrors?.byConversation;
      let cd = csC.get(cid) || null;
      if (cd && (sum?.annotations?.archived || k || lv?.vc || cd.obsStatus === 2 && raw === 1 && !lv?.waiting || vM > 0 && cd.observedAt > 0 && vM > cd.observedAt + 1500 && !lv?.waiting || uK && (cd.userKey && uK !== cd.userKey || !cd.userKey && cd.observedAt > 0 && tsM(uK) > cd.observedAt + 1e3) || mK && !lv?.waiting && !lv?.error && (cd.modKey && mK !== cd.modKey || !cd.modKey && cd.observedAt > 0 && tsM(mK) > cd.observedAt + 1500))) {
        rmC(cid);
        cd = null;
      }
      if (!sum && !iA && !hW && !uI && !bgI && !isC && !sub.hr && !sub.wk && !lv && !cd && !capE?.[cid]) return null;
      const sr = !!(sum?.hasRunningSubagents || sub.hr),
        wr = lv?.waiting ? lv.waitingKind : cd?.waitingKind || sw?.waitingKind || sub.wk || '',
        w = !k && !!wr;
      const tn = String(lv?.waiting ? lv.toolName : cd?.waitingKind ? cd.toolName : sw?.toolName || '').trim(),
        isB = isBgSummary(sum),
        bgN = Math.max(nN(sum?.backgroundTaskCount), bgI);
      const es = typeof sum?.latestExecutorTerminationReason === 'string' ? sum.latestExecutorTerminationReason : String(sum?.error || '');
      const e = !k && !w && !!(lv?.error || cd?.state === 'error' || sum?.hasError || normTermReason(sum?.latestExecutorTerminationReason) === 1 || raw === 7 || capE?.[cid] || /error|failed|crash/i.test(es) && !/cancel/i.test(es));
      const r = !k && !isB && !w && !e && (raw === 2 || raw === 4 || sr || !!sum?.hasActiveChildren || iA && !isBgOnlySummary(sum)),
        bg = !k && !w && !e && !r && (isB || !!sum?.notFullyIdle || bgN > 0);
      const aId = lvM.keys().next().value || String(st?.conversation?.convoState?.cascadeId || st?.conversation?.cascadeId || '').trim(),
        mM = tsM(sum?.lastModifiedTime || sum?.updatedAt);
      const u = !k && !w && !e && !r && !bg && cid !== aId && !!(uI || sum?.isUnread || sum?.unread || sum?.hasUnread || sum?.annotations?.markedAsUnread || mM > 0 && vM > 0 && mM > vM);
      return mkRes(cid, src, k, e, w, w ? wr : '', tn, r, bg, u, raw, subT, isC, sr);
    }
    return {
      classifyInteractionCase,
      fFb,
      setViewPass,
      resolveCascadeStatus
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    OW,
    HIA,
    DT,
    AH,
    KSA,
    TCA,
    MFA,
    TLA,
    AN_A,
    SRA,
    SRT,
    RFA,
    SSA,
    SPA,
    SBA,
    td,
    TGC,
    TCT,
    TN_S,
    DC_S,
    UIS,
    AP_CARD_S,
    AP_BTN_S,
    ga,
    cl,
    ow,
    sa,
    qs,
    qa,
    rm,
    ra,
    isBusy,
    pre,
    top1,
    ap,
    clr,
    kl,
    mk,
    sn,
    flowerSvg,
    CC,
    SW,
    SL,
    SJ,
    TODO_FB,
    sculptSvg,
    CV_SEL,
    TH_IN,
    RP_IN,
    TB_IN,
    NS_SEL,
    FB_SPIN,
    SH_SEL,
    STR_SEL,
    RUN_EXCL_S,
    RUN_STOP_S,
    isRunHid,
    hasVisContent,
    isCollBody,
    contiguousPair,
    SUB_RE,
    qCvs,
    tagKit,
    isChev,
    hasShimmer,
    workedBodyOf,
    inCollapsedWorked,
    isInnerThinkLive,
    isWorkedLive,
    isStreamBurst,
    recentScopes
  } = root.__agPrismBorealisModules.createConversationShapesUnit({
    root
  });
  function createConversationFxController(doc, opts = {}) {
    const isSuspFn = typeof opts.isSuspended === 'function' ? opts.isSuspended : () => false;
    let dead = false,
      pol = 'dark',
      susp = false,
      mId = 1,
      tObs = null,
      tRoot = null,
      tTmr = 0,
      pSig = '';
    const ths = new Map(),
      tls = new Map(),
      bgs = new Map(),
      tds = new Map(),
      cpBtns = new Map();
    const sLs = new Set(),
      hSv = new Set(),
      mFt = new Set(),
      tms = new Set(),
      seals = new Set();
    const rfM = new WeakMap(),
      tbK = new WeakMap(),
      anTms = new WeakMap(),
      sealMap = new WeakMap(),
      doneTh = new WeakSet(),
      doneTl = new WeakSet(),
      doneTd = new WeakSet(),
      doneFt = new WeakSet();
    const addTmr = (fn, ms) => {
      const id = root.setTimeout?.(() => {
        tms.delete(id);
        fn(id);
      }, ms);
      if (id) tms.add(id);
      return id;
    };
    const clearAnneal = el => {
      if (!el) return;
      const p = anTms.get(el);
      if (p) {
        root.clearTimeout?.(p);
        tms.delete(p);
        anTms.delete(el);
      }
      ra(el, AN_A);
      ra(el, RFA);
    };
    const pulseAnneal = el => {
      if (!el || dead || isSuspFn()) return;
      clearAnneal(el);
      sa(el, AN_A, '1');
      const tid = addTmr(id => {
        if (anTms.get(el) === id) anTms.delete(el);
        ra(el, AN_A);
        if (!dead && !isSuspFn() && el.parentElement && ga(el.parentElement, SRA) === 'cont') {
          sa(el, RFA, '1');
          const fid = addTmr(fi => {
            if (anTms.get(el) === fi) anTms.delete(el);
            ra(el, RFA);
          }, 360);
          if (fid) anTms.set(el, fid);
        }
      }, 700);
      if (tid) anTms.set(el, tid);
    };
    const hmStr = () => {
      const n = new Date();
      return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
    };
    const onCvClick = ev => {
      if (dead) return;
      const t = typeof ev?.target?.closest === 'function' ? ev.target : ev?.target?.parentNode;
      if (!t || !cl(t, CV_SEL)) return;
      const cp = cl(t, `pre button,[${MFA}="1"] button`);
      if (cp && !ow(cp) && /\bcopy\b|\u590d\u5236/i.test(`${ga(cp, 'aria-label') || ''} ${ga(cp, 'title') || ''} ${ga(cp, DT) || ''} ${String(cp.textContent || '').slice(0, 32)}`)) {
        const pt = cpBtns.get(cp);
        if (pt) {
          root.clearTimeout?.(pt);
          tms.delete(pt);
        }
        sa(cp, 'data-copied', 'true');
        cp.classList?.add?.('ag-br-copied');
        root.__agBrAudio?.play?.('tap');
        const tid = addTmr(() => {
          cpBtns.delete(cp);
          ra(cp, 'data-copied');
          cp.classList?.remove?.('ag-br-copied');
        }, 1400);
        if (tid) cpBtns.set(cp, tid);
      }
      const apB = cl(t, AP_BTN_S),
        card = apB && cl(apB, AP_CARD_S);
      if (card?.parentNode) {
        const ps = sealMap.get(card);
        if (ps) {
          rm(ps);
          seals.delete(ps);
        }
        const ok = apB.matches?.('[data-diff-action="accept"],[aria-label*="Accept" i],[aria-label*="Allow" i]'),
          df = ga(card, DT) === 'changed-files-card';
        const msg = ok ? df ? '\u5df2\u786e\u8ba4\u6587\u4ef6\u53d8\u66f4' : '\u5df2\u6279\u51c6\u6267\u884c' : df ? '\u5df2\u62d2\u7edd\u6587\u4ef6\u53d8\u66f4' : '\u5df2\u62d2\u7edd\u6267\u884c';
        const ic = sculptSvg(doc, 'approval-confirmed');
        tagKit(ic);
        const seal = ap(mk(doc, 'div', 'ag-br-diff-seal', {
          [OW]: '1',
          [DT]: 'borealis-approval-seal',
          'data-tone': ok ? 'accept' : 'reject',
          role: 'status'
        }), ap(mk(doc, 'span', 'ag-br-diff-seal-left'), ic, mk(doc, 'span', 'ag-br-diff-seal-text', null, msg)), mk(doc, 'span', 'ag-br-diff-seal-time', null, hmStr()));
        card.parentNode.insertBefore(seal, card.nextSibling || null);
        sealMap.set(card, seal);
        seals.add(seal);
      }
    };
    doc?.addEventListener?.('click', onCvClick, true);
    const offTObs = () => {
      if (tTmr) {
        root.clearTimeout?.(tTmr);
        tTmr = 0;
      }
      try {
        tObs?.disconnect?.();
      } catch {}
      tObs = tRoot = null;
    };
    function activeThinkNode(cv0) {
      for (const [h, r] of ths.entries()) if (r.live && h.isConnected !== false) return h.parentElement || h;
      const cv = cv0 || qs(doc, CV_SEL);
      if (!cv) return null;
      const tns = qa(cv, TN_S);
      if (tns.length) return tns[tns.length - 1];
      const all = qa(cv, TH_IN);
      return all.length ? all[all.length - 1].parentElement || all[all.length - 1] : null;
    }
    function onTObs(cv0) {
      if (dead || !hasAct() || typeof root.MutationObserver !== 'function') {
        offTObs();
        return;
      }
      const tgt = activeThinkNode(cv0);
      if (!tgt) {
        offTObs();
        return;
      }
      if (tObs && tRoot === tgt) return;
      offTObs();
      tObs = new root.MutationObserver(() => {
        if (dead || tTmr) return;
        tTmr = root.setTimeout?.(() => {
          tTmr = 0;
          if (!dead) syncThink(undefined, undefined, true);
        }, 140) || 0;
      });
      try {
        tObs.observe(tgt, {
          characterData: true,
          subtree: true
        });
        tRoot = tgt;
      } catch {
        offTObs();
      }
    }
    const prune = () => {
      for (const s of [mFt, hSv, seals]) for (const e of s) if (!e || e.isConnected === false) s.delete(e);
    };
    function hideWrap(el, c) {
      const p = el?.parentElement;
      if (!p || p === c || ow(p) || qs(p, `[${OW}="1"]`)) return;
      if ((p.tagName === 'SPAN' || p.tagName === 'DIV') && String(p.textContent || '').trim() === '' && kl(p) <= 1) {
        sa(p, HIA, '1');
        hSv.add(p);
      }
    }
    function hideNat(c) {
      if (!c?.querySelectorAll) return;
      if (qs(c, NS_SEL)) for (const e of qa(c, NS_SEL)) {
        if (ow(e)) continue;
        sa(e, HIA, '1');
        hSv.add(e);
        hideWrap(e, c);
      }
      if (!qs(c, 'svg')) return;
      const nSv = qa(c, 'svg').filter(s => ga(s, KSA) !== '1' && !ow(s));
      if (!nSv.length) return;
      const keep = isChev(nSv[nSv.length - 1], c);
      if (nSv.length === 1 && keep) return;
      for (let i = 0, lim = keep ? nSv.length - 1 : nSv.length; i < lim; i += 1) {
        const s = nSv[i];
        if (isChev(s, c)) continue;
        if (ga(s, HIA) !== '1') {
          s.setAttribute(HIA, '1');
          try {
            s.style?.setProperty?.('display', 'none', 'important');
            s.style?.setProperty?.('visibility', 'hidden', 'important');
          } catch {}
        }
        hSv.add(s);
        hideWrap(s, c);
      }
    }
    const hasAct = () => {
      for (const r of ths.values()) if (r.live) return true;
      return false;
    };
    const mkPref = p => mk(doc, 'span', 'ag-br-think-prefix-wrap', {
      [OW]: '1',
      [DT]: 'borealis-thinking-core',
      'data-phase': p,
      [AH]: 'true'
    });
    function mtDone(h) {
      const pw = mkPref('done'),
        dl = mk(doc, 'span', 'v4-done-mark-layer'),
        fl = flowerSvg(doc);
      tagKit(fl);
      dl.appendChild(fl);
      pw.appendChild(dl);
      hideNat(h);
      pre(h, pw);
      return {
        live: false,
        pw,
        wr: null,
        wSvg: null,
        wAct: null,
        wTrk: null,
        mid: '',
        wid: '',
        wx: false,
        lw: true,
        hk: kl(h)
      };
    }
    function fillLiveMorph(pw) {
      const sm = mods.stepMorph,
        ml = mk(doc, 'span', 'v4-morph-layer');
      let mid = '';
      if (sm) {
        const {
          svg,
          path
        } = sm.createMorphSvg(doc,'explore',16);
        tagKit(svg);
        ml.appendChild(svg);
        mid = `th:${mId++}`;
        sm.register(mid, svg, path, 'explore', doc, 24);
      } else {
        const fl = flowerSvg(doc);
        tagKit(fl);
        ml.appendChild(fl);
      }
      pw.appendChild(ml);
      return mid;
    }
    function toDone(h, r) {
      ra(h, TLA);
      if (r.mid) {
        mods.stepMorph?.unregister?.(r.mid);
        r.mid = '';
      }
      const pw = r.pw;
      if (pw && pw.parentNode === h) {
        if (!qs(pw, '.v4-done-mark-layer')) {
          const dl = mk(doc, 'span', 'v4-done-mark-layer'),
            fl = flowerSvg(doc);
          tagKit(fl);
          dl.appendChild(fl);
          pw.appendChild(dl);
        }
        sa(pw, 'data-phase', 'done');
        pulseAnneal(pw);
        const ml = qs(pw, '.v4-morph-layer');
        if (ml) {
          if (isSuspFn()) rm(ml);else addTmr(() => {
            if (ga(pw, 'data-phase') === 'done') rm(ml);
          }, 380);
        }
      } else {
        r.pw = mtDone(h).pw;
        pulseAnneal(r.pw);
      }
      r.live = false;
      r.lw = true;
      detachWavy(h, r, true);
      r.hk = kl(h);
      return r;
    }
    function setEl(p, c) {
      if (typeof p.replaceChildren === 'function') p.replaceChildren(c);else {
        clr(p);
        p.appendChild(c);
      }
    }
    function attachWavy(h, r) {
      const sm = mods.stepMorph;
      if (r.wr && r.wr.parentNode === h) {
        if (!r.wx) return;
        r.wx = false;
        if (sm?.registerWavy) {
          if (!r.wid) r.wid = `tw:${mId++}`;
          sm.registerWavy(r.wid, r.wr, r.wSvg, r.wAct, r.wTrk, doc);
        } else {
          ra(r.wr, 'data-wavy-phase');
          sa(r.wr, 'data-active', 'true');
        }
        return;
      }
      const wr = mk(doc, 'div', 'v4-wavy-rail', {
        [OW]: '1',
        [DT]: 'borealis-thinking-wavy',
        'data-active': 'true',
        [AH]: 'true'
      });
      const wSvg = sn(doc, 'svg', {
        class: 'v4-wavy-svg',
        width: 240,
        height: 12,
        viewBox: '0 -2.5 240 12',
        fill: 'none',
        'data-wavy-line': 'true',
        [KSA]: '1',
        [AH]: 'true'
      });
      const wTrk = sn(doc, 'path', {
          class: 'v4-wavy-track',
          fill: 'none',
          [SW]: 1.25,
          [SL]: 'round'
        }),
        wAct = sn(doc, 'path', {
          class: 'v4-wavy-active',
          fill: 'none',
          [SW]: 1.65,
          [SL]: 'round'
        });
      ap(wr, ap(wSvg, wTrk, wAct));
      h.appendChild(wr);
      r.wr = wr;
      r.wSvg = wSvg;
      r.wAct = wAct;
      r.wTrk = wTrk;
      r.wx = false;
      if (sm?.registerWavy) {
        r.wid = `tw:${mId++}`;
        sm.registerWavy(r.wid, wr, wSvg, wAct, wTrk, doc);
      }
    }
    function detachWavy(h, r, smooth) {
      if (!r.wr) return;
      const sm = mods.stepMorph;
      if (smooth && r.wid && sm?.exitWavy && !isSuspFn() && r.wr.parentNode === h) {
        if (r.wx) return;
        r.wx = true;
        const wr = r.wr;
        sm.exitWavy(r.wid, () => {
          if (r.wr === wr && r.wx) {
            rm(wr);
            r.wr = r.wSvg = r.wAct = r.wTrk = null;
            r.wid = '';
            r.wx = false;
            r.hk = kl(h);
          }
        });
        return;
      }
      if (r.wid) {
        sm?.unregisterWavy?.(r.wid);
        r.wid = '';
      }
      ra(r.wr, 'data-wavy-phase');
      sa(r.wr, 'data-active', 'false');
      rm(r.wr);
      r.wr = r.wSvg = r.wAct = r.wTrk = null;
      r.wx = false;
    }
    function mtLive(h, ww) {
      const pw = mkPref('thinking'),
        mid = fillLiveMorph(pw);
      hideNat(h);
      pre(h, pw);
      const r = {
        live: true,
        pw,
        wr: null,
        wSvg: null,
        wAct: null,
        wTrk: null,
        mid,
        wid: '',
        wx: false,
        lw: false,
        hk: kl(h)
      };
      if (ww) attachWavy(h, r);
      r.hk = kl(h);
      return r;
    }
    function unTh(h) {
      const r = ths.get(h);
      if (!r) return;
      ra(h, TLA);
      clearAnneal(r.pw);
      if (r.mid) mods.stepMorph?.unregister?.(r.mid);
      detachWavy(h, r, false);
      rm(r.pw);
      ths.delete(h);
    }
    function syncThink(cvsA, strA, tailOnly) {
      if (!doc?.querySelectorAll) return;
      const cvs = cvsA || qa(doc, CV_SEL),
        str = strA !== undefined ? strA : Boolean(qs(doc, STR_SEL)),
        partial = Boolean(tailOnly),
        scopes = partial ? recentScopes(cvs) : cvs;
      const tgts = [],
        tSeen = new Set(),
        lSet = new Set(),
        wSet = new Set();
      for (let c = 0; c < scopes.length; c += 1) {
        const sc = scopes[c],
          raw = sc?.querySelectorAll?.(TH_IN);
        if (!raw || !raw.length) continue;
        const workeds = [],
          inners = [];
        for (let i = 0; i < raw.length; i += 1) {
          const e = raw[i];
          if (!e || tSeen.has(e) || ow(e)) continue;
          tSeen.add(e);
          tgts.push(e);
          if (ga(e, DT) === 'worked-for-collapsible') workeds.push(e);else if (!inCollapsedWorked(e)) inners.push(e);
        }
        const cv0 = cl(sc, CV_SEL) || sc,
          pane = cl(sc, '[data-tiling-pane],[data-pane-id]') || (cv0?.parentElement && qa(cv0.parentElement, CV_SEL).length === 1 ? cv0.parentElement : cv0);
        const strSc = Boolean(qs(pane, STR_SEL) || cvs.length === 1 && str),
          isTailSc = c === scopes.length - 1 || cv0 !== (cl(scopes[c + 1], CV_SEL) || scopes[c + 1]);
        let liveIn = null;
        for (let i = 0; i < inners.length; i += 1) if (isInnerThinkLive(inners[i], isTailSc && i === inners.length - 1, strSc, hasSpin)) liveIn = inners[i];
        if (liveIn) {
          lSet.add(liveIn);
          wSet.add(liveIn);
        }
        const wLast = workeds.length ? workeds[workeds.length - 1] : null;
        if (wLast && isWorkedLive(wLast, isTailSc, strSc, hasSpin)) {
          lSet.add(wLast);
          const wb = workedBodyOf(wLast);
          if (!(liveIn && ga(wLast, 'aria-expanded') !== 'false' && (wLast.contains?.(liveIn) || wb?.contains?.(liveIn)))) wSet.add(wLast);
        }
      }
      const al = partial ? null : new Set(tgts);
      for (const h of Array.from(ths.keys())) if (h.isConnected === false || al && !al.has(h)) unTh(h);
      for (let i = 0; i < tgts.length; i += 1) {
        const h = tgts[i],
          lv = lSet.has(h),
          ww = wSet.has(h),
          r = ths.get(h);
        if (r && r.lw && !lv && doneTh.has(h) && r.pw.parentNode === h && h.firstChild === r.pw && kl(h) === r.hk && !h.hasAttribute?.(TLA)) continue;
        if (!r) {
          const nr = lv ? mtLive(h, ww) : mtDone(h);
          sa(h, TLA, nr.live ? '1' : null);
          if (!nr.live && nr.lw) doneTh.add(h);
          ths.set(h, nr);
          continue;
        }
        if (r.lw) {
          if (lv) {
            doneTh.delete(h);
            clearAnneal(r.pw);
            if (!r.pw || r.pw.parentNode !== h) {
              r.pw = mkPref('thinking');
              pre(h, r.pw);
            } else {
              clr(r.pw);
              sa(r.pw, 'data-phase', 'thinking');
            }
            r.mid = fillLiveMorph(r.pw);
            r.live = true;
            r.lw = false;
            if (ww) attachWavy(h, r);else detachWavy(h, r, false);
            hideNat(h);
            top1(h, r.pw);
            r.hk = kl(h);
            sa(h, TLA, '1');
            continue;
          }
          sa(h, TLA, null);
          hideNat(h);
          top1(h, r.pw);
          r.hk = kl(h);
          doneTh.add(h);
          continue;
        }
        if (!lv) {
          toDone(h, r);
          doneTh.add(h);
          continue;
        }
        if (ww && (!r.wr || r.wx)) attachWavy(h, r);else if (!ww && r.wr && !r.wx) detachWavy(h, r, true);
        if (kl(h) !== r.hk || h.firstChild !== r.pw) {
          hideNat(h);
          top1(h, r.pw);
        }
        if (r.wr && r.wr.parentNode !== h) h.appendChild(r.wr);
        r.hk = kl(h);
        sa(h, TLA, '1');
        sa(r.pw, 'data-phase', 'thinking');
      }
      const act = hasAct();
      if (act) onTObs(cvs[0]);else offTObs();
      const sig = `${act ? 1 : 0}:${qs(doc, `${td('interaction-takeover-card', 'side-question-panel', 'ask-question-option')},${DC_S} button[data-diff-action="accept"]`) ? 1 : 0}`;
      if (pSig && sig !== pSig && typeof root.CustomEvent === 'function') try {
        doc.dispatchEvent?.(new root.CustomEvent('ag-borealis-draft-change', {
          bubbles: true
        }));
      } catch {}
      pSig = sig;
    }
    function unTl(r) {
      const x = tls.get(r);
      if (!x) return;
      clearAnneal(x.w);
      ra(r, TCA);
      ra(r, SSA);
      ra(r, SPA);
      ra(r, SRA);
      if (x.tightEl) {
        ra(x.tightEl, SRT);
        x.tightEl = null;
      }
      try {
        r.style?.removeProperty?.('--ag-br-trace-idx');
      } catch {}
      rm(x.w);
      tls.delete(r);
    }
    function seedPrevRow(r) {
      for (let d = 0, c = r; d < 4 && c; d += 1, c = c.parentElement) {
        if (c.matches?.(RUN_STOP_S) || isCollBody(c)) break;
        for (let s = c.previousElementSibling; s; s = s.previousElementSibling) {
          if (isRunHid(s)) continue;
          const hit = tls.has(s) ? s : qa(s, `[${TCA}="1"]`).pop();
          if (hit && tls.has(hit) && !hit.matches?.(RUN_EXCL_S)) {
            const x = tls.get(hit);
            return {
              r: hit,
              ak: x.ak || x.scAct,
              scAct: x.scAct,
              ph: x.ph
            };
          }
          if (hasVisContent(s)) return null;
        }
      }
      return null;
    }
    const hasSpin = r => {
      if (mods.swarmGlyphs?.hasLiveNativeSpinner) return mods.swarmGlyphs.hasLiveNativeSpinner(r);
      if (typeof r.querySelector === 'function' && !r.querySelector(FB_SPIN)) return false;
      return qa(r, FB_SPIN).some(sp => sp && sp.isConnected !== false && !sp.hidden && !sp.closest?.(`[${OW}="1"]`) && (sp.style?.display !== 'none' || sp.matches?.(SH_SEL) || sp.closest?.(SH_SEL)));
    };
    function syncTools(cvsA, strA, refreshKinds, tailOnly) {
      if (!doc?.querySelectorAll) return;
      const cvs = cvsA || qa(doc, CV_SEL),
        up = mods.userProfile,
        partial = Boolean(tailOnly && !refreshKinds);
      const cand = up?.collectActionRows ? up.collectActionRows(partial ? recentScopes(cvs) : cvs) : [];
      const rows = [],
        chain = [],
        seen = new Set(),
        byG = new Map(),
        meta = new Map();
      for (const r of cand) {
        if (seen.has(r)) continue;
        seen.add(r);
        const ex = tls.get(r),
          fb = mods.readStepFiber?.(r) || null;
        const st = up?.stepStateOf ? up.stepStateOf(r, fb, hasSpin) : hasShimmer(r) || hasSpin(r) || isBusy(r) ? 'active' : 'done';
        if (!refreshKinds && ex && doneTl.has(r) && st === 'done' && ex.ph === 'done' && ex.w.parentNode === r && r.firstChild === ex.w && kl(r) === ex.hk && ga(r, SSA) === 'done') {
          chain.push({
            r,
            ak: ex.ak || ex.scAct,
            scAct: ex.scAct,
            ph: 'done'
          });
          continue;
        }
        const ak = up?.actionKindOf ? up.actionKindOf(r, fb) : 'read',
          g = up?.groupFromActionKind ? up.groupFromActionKind(ak) : up?.actionGroupOf ? up.actionGroupOf(r, fb) : 'explore';
        const scAct = st === 'waiting' ? 'waiting' : st === 'error' ? 'error' : ak,
          ph = st === 'active' || st === 'waiting' || st === 'error' ? st : 'done';
        meta.set(r, {
          ak,
          g,
          st,
          scAct,
          ph
        });
        rows.push(r);
        chain.push({
          r,
          ak,
          scAct,
          ph
        });
        if (!r.matches?.(TGC) && !r.parentNode?.matches?.(`${TCT} + div`)) {
          const gk = r.parentNode || doc.body;
          if (!byG.has(gk)) byG.set(gk, []);
          byG.get(gk).push(r);
        }
      }
      for (const r of tls.keys()) if (r.isConnected === false || ga(r, 'data-ag-br-swarm-glyph') === '1' || mods.swarmGlyphs?.isSubagentLaunchRow?.(r) || !partial && !seen.has(r)) unTl(r);
      const sp = [];
      for (const ls of byG.values()) {
        if (ls.length < 2) {
          if (ls[0]) sp.push([ls[0], null, meta.get(ls[0])?.st || 'done', null]);
          continue;
        }
        let ai = -1;
        for (let i = 0; i < ls.length; i += 1) if (meta.get(ls[i])?.st === 'active') ai = i;
        for (let i = 0; i < ls.length; i += 1) {
          const s0 = meta.get(ls[i])?.st || 'done';
          sp.push([ls[i], i === 0 ? 'first' : i === ls.length - 1 ? 'last' : 'mid', s0 !== 'done' ? s0 : ai >= 0 && i > ai ? 'pending' : 'done', String(Math.min(i, 12))]);
        }
      }
      const DSA = 'data-step-action',
        DSP = 'data-step-phase',
        DTK = 'data-tool-kind',
        DMG = 'data-morph-group';
      for (let i = 0; i < rows.length; i += 1) {
        const r = rows[i],
          {
            ak,
            g,
            scAct,
            ph
          } = meta.get(r);
        sa(r, TCA, '1');
        let x = tls.get(r);
        const prevPh = x ? x.ph : '';
        if (!x) {
          const w = mk(doc, 'span', 'ag-br-tool-icon', {
            [OW]: '1',
            [DSA]: scAct,
            [DSP]: ph,
            [DTK]: scAct,
            [DMG]: g,
            [AH]: 'true'
          });
          if (!/\bgap-/.test(String(r.className || ''))) try {
            w.style.marginRight = '6px';
          } catch {}
          x = {
            w,
            ak,
            scAct: '',
            ph: '',
            hk: -1,
            tightEl: null
          };
          tls.set(r, x);
        }
        if (x.scAct !== scAct || !x.w.firstChild) {
          const ic = sculptSvg(doc, scAct);
          tagKit(ic);
          setEl(x.w, ic);
          x.scAct = scAct;
        }
        x.ak = ak;
        sa(x.w, DSA, scAct);
        sa(x.w, DSP, ph);
        sa(x.w, DTK, scAct);
        sa(x.w, DMG, g);
        if (prevPh === 'active' && ph === 'done') pulseAnneal(x.w);else if (ph === 'active') clearAnneal(x.w);
        x.ph = ph;
        if (x.w.parentNode !== r || r.firstChild !== x.w || kl(r) !== x.hk) {
          hideNat(r);
          if (x.w.parentNode !== r) pre(r, x.w);else top1(r, x.w);
          x.hk = kl(r);
        }
      }
      for (let i = 0; i < sp.length; i += 1) {
        const [r, pos, st, ni] = sp[i];
        sa(r, SPA, pos);
        sa(r, SSA, st);
        if (ni != null && r.style?.getPropertyValue?.('--ag-br-trace-idx') !== ni) r.style?.setProperty?.('--ag-br-trace-idx', ni);
        const x = tls.get(r);
        if (st === 'done' && x && x.ph === 'done') doneTl.add(r);else doneTl.delete(r);
      }
      const runRes = new Map();
      let prev = null;
      for (let i = 0; i < chain.length; i += 1) {
        const cur = chain[i];
        if (cur.r.matches?.(RUN_EXCL_S)) {
          runRes.set(cur.r, {
            k: null,
            t: null
          });
          prev = null;
          continue;
        }
        const isLv = cur.ph === 'active' || cur.ph === 'waiting' || cur.ph === 'error';
        const okP = p => Boolean(p && p.scAct !== 'waiting' && p.scAct !== 'error' && (cur.scAct === p.scAct || (cur.ph === 'waiting' || cur.ph === 'error') && cur.ak === p.scAct));
        let pair = okP(prev) ? contiguousPair(prev.r, cur.r) : null;
        if (!pair && partial) {
          const sp0 = seedPrevRow(cur.r);
          if (okP(sp0)) {
            pair = contiguousPair(sp0.r, cur.r);
            if (pair) prev = sp0;
          }
        }
        if (pair) {
          const pr = runRes.get(prev.r);
          if (pr && !pr.k) pr.k = 'head';else if (!pr && ga(prev.r, SRA) !== 'cont' && ga(prev.r, SRA) !== 'cont-live') sa(prev.r, SRA, 'head');
          runRes.set(cur.r, {
            k: isLv ? 'cont-live' : 'cont',
            t: pair.bNode
          });
        } else runRes.set(cur.r, {
          k: null,
          t: null
        });
        prev = cur;
      }
      for (const [r, info] of runRes.entries()) {
        const x = tls.get(r);
        sa(r, SRA, info.k);
        if (x) {
          if (x.tightEl && x.tightEl !== info.t) ra(x.tightEl, SRT);
          if (info.t) sa(info.t, SRT, '1');
          x.tightEl = info.t || null;
        }
      }
    }
    function todoStateOf(it) {
      const raw = String(ga(it, 'data-status') || ga(it, 'data-state') || ga(qs(it, '[data-status]'), 'data-status') || '').toLowerCase();
      return /^(?:done|completed)$/.test(raw) ? 'done' : /^(?:in_progress|running|active)$/.test(raw) ? 'in_progress' : /^(?:failed|error)$/.test(raw) ? 'failed' : /^(?:skipped|cancell?ed)$/.test(raw) ? 'skipped' : /^(?:pending|todo)$/.test(raw) ? 'pending' : hasSpin(it) ? 'in_progress' : 'pending';
    }
    function buildTodoStaticSvg(st) {
      const s = sn(doc, 'svg', {
          class: `ag-br-todo-svg is-${st}`,
          width: 18,
          height: 18,
          viewBox: '0 0 24 24',
          fill: 'none',
          [AH]: 'true'
        }),
        sh = mods.todoShapes || TODO_FB;
      for (const it of sh[st] || sh.pending || TODO_FB.pending) {
        const t = it[0];
        s.appendChild(t === 'p' ? sn(doc, 'path', {
          d: it[1],
          ...it[2]
        }) : t === 'c' ? sn(doc, 'circle', {
          cx: it[1],
          cy: it[2],
          r: it[3],
          ...it[4]
        }) : sn(doc, 'rect', {
          x: it[1],
          y: it[2],
          width: it[3],
          height: it[4],
          rx: it[5],
          ...it[6]
        }));
      }
      tagKit(s);
      return s;
    }
    function unTodo(it) {
      const r = tds.get(it);
      if (!r) return;
      clearAnneal(r.w);
      if (r.mid) mods.stepMorph?.unregister?.(r.mid);
      ra(it, 'data-ag-br-todo-managed');
      rm(r.w);
      tds.delete(it);
    }
    function setTodoContent(rec, st, vis) {
      const w = rec.w,
        sm = mods.stepMorph;
      sa(w, 'data-ag-br-todo-state', st);
      if (st === 'in_progress' && vis && sm) {
        if (!rec.morph) {
          const {
            svg,
            path
          } = sm.createMorphSvg(doc,'explore',15);
          tagKit(svg);
          setEl(w, svg);
          if (!rec.mid) rec.mid = `td:${mId++}`;
          sm.register(rec.mid, svg, path, 'explore', doc, 24);
          rec.morph = true;
        }
      } else {
        if (rec.mid) {
          sm?.unregister?.(rec.mid);
          rec.mid = '';
        }
        rec.morph = false;
        setEl(w, buildTodoStaticSvg(st));
      }
    }
    function syncTodoGlyphs(cvsA, tailOnly) {
      if (!doc?.querySelectorAll) return;
      const cvs = cvsA || qa(doc, CV_SEL),
        partial = Boolean(tailOnly);
      const items = qCvs(partial ? recentScopes(cvs) : cvs, td('step-plan-item')),
        al = partial ? null : new Set(items);
      for (const it of tds.keys()) if (it.isConnected === false || al && !al.has(it)) unTodo(it);
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        let r = tds.get(it);
        if (r && doneTd.has(it) && !r.morph && r.w.parentNode === it && it.firstChild === r.w && kl(it) === r.hk && !hasSpin(it)) continue;
        const st = todoStateOf(it),
          vis = !it.hidden && it.style?.display !== 'none' && !cl(it, '[hidden]');
        sa(it, 'data-ag-br-todo-managed', '1');
        if (!r) {
          const w = mk(doc, 'span', 'ag-br-todo-glyph', {
            [OW]: '1',
            'data-ag-br-todo-state': st,
            [AH]: 'true'
          });
          r = {
            w,
            st: '',
            mid: '',
            morph: false,
            hk: -1
          };
          setTodoContent(r, st, vis);
          hideNat(it);
          pre(it, w);
          r.st = st;
          r.hk = kl(it);
          tds.set(it, r);
          if (st === 'done' || st === 'skipped') doneTd.add(it);
          continue;
        }
        const wantM = st === 'in_progress' && vis && Boolean(mods.stepMorph);
        if (r.st !== st || r.morph !== wantM) {
          const ps = r.st;
          setTodoContent(r, st, vis);
          if (ps === 'in_progress' && st === 'done') pulseAnneal(r.w);else if (st === 'in_progress') clearAnneal(r.w);
          r.st = st;
        }
        if (kl(it) !== r.hk || it.firstChild !== r.w) {
          hideNat(it);
          top1(it, r.w);
          r.hk = kl(it);
        }
        if (st === 'done' || st === 'skipped') doneTd.add(it);else doneTd.delete(it);
      }
    }
    function modelKindOf(mn) {
      const s = String(mn || '');
      if (mods.modelFiber?.classifyModelMeta) return mods.modelFiber.classifyModelMeta(s, /orchestrator|\u7f16\u6392/i.test(s))?.icon || 'gemini';
      const l = s.toLowerCase();
      return l.includes('orchestrator') || s.includes('\u7f16\u6392') ? 'orch' : /claude|anthropic|opus|sonnet|haiku/.test(l) ? 'claude' : /gpt|codex|openai/.test(l) ? 'gpt' : 'gemini';
    }
    function stampSvg(v, mn) {
      if (v !== 'files') {
        if (!mn) {
          const f = flowerSvg(doc);
          tagKit(f);
          return f;
        }
        const fam = modelKindOf(mn),
          s = typeof mods.mkModelIcon === 'function' ? mods.mkModelIcon(doc, fam, 'ag-br-comp-model-svg', 14) : ap(sn(doc, 'svg', {
            class: 'ag-br-comp-model-svg ag-br-mp-gem',
            width: 14,
            height: 14,
            viewBox: '0 0 24 24',
            fill: 'none',
            [AH]: 'true',
            'data-gem-family': fam
          }), sn(doc, 'path', {
            d: 'M12 2C13 7 17 11 22 12C17 13 13 17 12 22C11 17 7 13 2 12C7 11 11 7 12 2Z',
            fill: CC
          }));
        tagKit(s);
        return s;
      }
      const s = sn(doc, 'svg', {
          class: 'ag-br-comp-stamp-svg',
          width: 15,
          height: 15,
          viewBox: '0 0 100 100',
          [AH]: 'true'
        }),
        ke = root.__agPrismBorealisKitEngine;
      let d = '';
      if (ke && typeof ke.getStaticShapePathD === 'function') try {
        d = ke.getStaticShapePathD('Clover4Leaf', 92);
      } catch {}
      const ba = {
        class: 'ag-br-comp-stamp-bg',
        d: d || 'M50 6C68 6 72 28 50 50 72 28 94 32 94 50 94 68 72 72 50 50 72 72 68 94 50 94 32 94 28 72 50 50 28 72 6 68 6 50 6 32 28 28 50 50 28 28 32 6 50 6Z'
      };
      if (ke && d) ba.transform = 'translate(4 4)';
      ap(s, sn(doc, 'path', ba), sn(doc, 'path', {
        class: 'ag-br-comp-stamp-check',
        d: 'M32 52L45 64L70 37',
        fill: 'none',
        [SW]: 10,
        [SL]: 'round',
        [SJ]: 'round'
      }));
      tagKit(s);
      return s;
    }
    const readDf = dc => {
      if (!dc) return null;
      const rs = dc.querySelectorAll?.(`${td('changed-file-row')},button[data-diff-action="accept"]`),
        tx = String(dc.textContent || ''),
        am = tx.match(/\+(\d+)/),
        dm = tx.match(/(?:^|\s)-(\d+)/);
      return {
        fc: rs?.length || 1,
        add: am ? Number(am[1]) : 0,
        del: dm ? Number(dm[1]) : 0,
        card: dc
      };
    };
    const readModelMap = () => mods.userProfile?.readModelMap?.(doc) || new Map(),
      turnGmOf = (sb, rp) => mods.userProfile?.turnGmOf?.(sb, rp) || 0;
    function turnInfo(rp, gm, mn, mkId, tn0, df0) {
      const tn = tn0 || rp?.closest?.(TN_S) || rp?.parentNode,
        sm = String(tn?.textContent || '').match(/(?:Thought|Worked)\s+for\s+([0-9]+(?:\.[0-9]+)?)\s*(s|m)|(?:\u601d\u8003|\u5de5\u4f5c)\u4e86?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:\u79d2|s)/i);
      const el = sm ? `${sm[1] || sm[3]}${sm[2] === 'm' ? 'm' : 's'}` : '',
        df = df0 !== undefined ? df0 : readDf(qs(tn, DC_S));
      return df ? {
        v: 'files',
        el,
        ...df,
        tn,
        sig: `f:${el}:${df.fc}:${df.add}:${df.del}`,
        gm: 0,
        mn: '',
        mk: ''
      } : {
        v: 'plain',
        el,
        gm: gm || 0,
        mn: mn || '',
        mk: mkId || '',
        card: null,
        tn,
        sig: `p:${el}:${gm || 0}:${mn || ''}`
      };
    }
    function findFt(rp, sbs) {
      for (let h = 0, c = rp?.nextElementSibling; h < 3 && c; h += 1, c = c.nextElementSibling) {
        if (c.matches?.(`${UIS},${td('agent-input-box')}`)) return null;
        if (ga(c, 'data-ag-owned') === '1' || c.classList?.contains?.('ag-cf-gallery')) continue;
        const tb = c.matches?.(TB_IN) ? c : qs(c, TB_IN);
        if (tb) return tb;
        const tx = String(c.textContent || '').trim();
        if (SUB_RE.test(tx)) {
          sbs.push(c);
          continue;
        }
        const bs = c.querySelectorAll?.(`button:not([${OW}="1"])`);
        if (bs && bs.length >= 1 && bs.length <= 7 && (ga(c, MFA) === '1' || tx.length < 64)) return c;
      }
      return null;
    }
    function tagTbKids(tb) {
      const ks = tb?.children || [];
      if (tbK.get(tb) === ks.length && ga(tb, MFA) === '1') return;
      for (let k = 0; k < ks.length; k += 1) {
        const ch = ks[k];
        if (ga(ch, OW) !== '1' && (ga(ch, DT) === 'idle-status-text' || SUB_RE.test(String(ch.textContent || '')))) sa(ch, SBA, '1');
      }
      tbK.set(tb, ks.length);
    }
    function syncFooters(cvsA, strA, tailOnly) {
      if (!doc?.querySelectorAll) return;
      const cvs = cvsA || qa(doc, CV_SEL),
        str = strA !== undefined ? strA : Boolean(qs(doc, STR_SEL)),
        sc = tailOnly ? recentScopes(cvs) : cvs;
      const rps = qCvs(sc, RP_IN),
        tbs = qCvs(sc, TB_IN);
      bgs.forEach((rec, sb) => {
        if (!sb || sb.isConnected === false) {
          rm(rec?.bg);
          bgs.delete(sb);
        }
      });
      let mm = null;
      const getMm = () => mm || (mm = readModelMap()),
        sbs = [],
        bp = [],
        fm = [],
        seenSb = new Set();
      for (let t = 0; t < tbs.length; t += 1) if (ga(tbs[t], MFA) !== '1' || tbK.get(tbs[t]) !== kl(tbs[t])) fm.push(tbs[t]);
      for (let i = 0; i < rps.length; i += 1) {
        const rp = rps[i];
        let sb = rfM.get(rp);
        if (!sb || sb.isConnected === false) {
          sb = findFt(rp, sbs);
          if (sb) rfM.set(rp, sb);
        }
        if (!sb || seenSb.has(sb)) continue;
        seenSb.add(sb);
        if (ga(sb, MFA) !== '1' || tbK.get(sb) !== kl(sb)) fm.push(sb);
        if (str && i === rps.length - 1) continue;
        const ex = bgs.get(sb);
        if (ex) {
          if (doneFt.has(sb) && ex.bg?.parentNode === sb && ga(sb, MFA) === '1') continue;
          const tn = ex.tn && ex.tn.isConnected !== false ? ex.tn : rp?.closest?.(TN_S) || rp?.parentNode,
            dc = qs(tn, DC_S);
          if (!dc && ex.v === 'plain' && ex.bg?.parentNode === sb && ex.gm > 0 && ex.mn) {
            doneFt.add(sb);
            continue;
          }
          const df = readDf(dc),
            gm = df ? 0 : turnGmOf(sb, rp),
            mi = gm ? getMm().get(gm) : null,
            mn = mi ? mi.l.slice(0, 32) : '';
          const cSig = df ? `f:${ex.el}:${df.fc}:${df.add}:${df.del}` : `p:${ex.el}:${gm}:${mn}`;
          if (ex.sig === cSig && ex.card === dc && ex.bg?.parentNode === sb) {
            if (df || gm > 0 && mn) doneFt.add(sb);
            continue;
          }
          bp.push([sb, turnInfo(rp, gm, mn, mi?.id || '', tn, df), ex]);
          continue;
        }
        const g0 = turnGmOf(sb, rp),
          m0 = g0 ? getMm().get(g0) : null;
        bp.push([sb, turnInfo(rp, g0, m0 ? m0.l.slice(0, 32) : '', m0?.id || ''), null]);
      }
      for (let i = 0; i < sbs.length; i += 1) sa(sbs[i], SBA, '1');
      for (let i = 0; i < fm.length; i += 1) {
        const fb = fm[i];
        if (ga(fb, MFA) !== '1') {
          fb.setAttribute(MFA, '1');
          mFt.add(fb);
        }
        tagTbKids(fb);
      }
      const entering = [];
      for (let i = 0; i < bp.length; i += 1) {
        const [sb, inf, ex] = bp[i],
          isF = inf.v === 'files';
        if (ex) rm(ex.bg);
        const bg = mk(doc, isF ? 'button' : 'div', 'ag-br-completion-badge', {
          [OW]: '1',
          [DT]: 'borealis-completion-badge',
          'data-variant': inf.v
        });
        if (isF) bg.type = 'button';
        const st = mk(doc, 'span', 'ag-br-comp-stamp', {
            [AH]: 'true'
          }),
          mt = mk(doc, 'span', 'ag-br-comp-meta');
        ap(bg, ap(st, stampSvg(inf.v, inf.mk || inf.mn)), mt);
        if (isF) {
          mt.textContent = inf.el ? `${inf.el} \u00b7 ${inf.fc} \u6587\u4ef6` : `${inf.fc} \u6587\u4ef6\u53d8\u66f4`;
          if (inf.add || inf.del) ap(bg, ap(mk(doc, 'span', 'ag-br-comp-diff'), mk(doc, 'span', 'is-add', null, `+${inf.add}`), mk(doc, 'span', 'is-del', null, `-${inf.del}`)));
          ap(bg, mk(doc, 'span', 'ag-br-comp-chev', {
            [AH]: 'true'
          }, '\u203a'));
          bg.addEventListener('click', ev => {
            ev.preventDefault();
            ev.stopPropagation();
            if (inf.card && inf.card.isConnected !== false) inf.card.scrollIntoView?.({
              behavior: 'smooth',
              block: 'center'
            });else qs(doc, td('toggle-aux-sidebar'))?.click?.();
          });
        } else {
          const ps = [inf.el, inf.mn].filter(Boolean);
          mt.textContent = ps.length ? ps.join(' \u00b7 ') : '\u5df2\u5b8c\u6210';
        }
        if (!ex && !isSuspFn()) {
          bg.classList.add('is-entering');
          entering.push(bg);
        }
        pre(sb, bg);
        bgs.set(sb, {
          bg,
          sig: inf.sig,
          v: inf.v,
          tn: inf.tn,
          card: inf.card || null,
          el: inf.el,
          gm: inf.gm,
          mn: inf.mn
        });
        tbK.set(sb, kl(sb));
        if (isF || inf.gm > 0 && inf.mn) doneFt.add(sb);
      }
      if (entering.length) addTmr(() => {
        for (const bg of entering) bg.classList.remove('is-entering');
      }, 260);
    }
    function syncFloat() {
      if (!doc?.querySelectorAll) return;
      for (const el of sLs) if (!el || el.isConnected === false) sLs.delete(el);
      const slS = `${td('selection-toolbar')},.agy-selection-toolbar`;
      if (!qs(doc, slS)) return;
      for (const b of qa(doc, `${slS} button`)) {
        if (!b || qs(b, '.ag-br-sel-label-wrap')) continue;
        const lb = String(ga(b, 'aria-label') || ga(b, 'title') || '').trim();
        if (!lb || lb.length > 16 || String(b.textContent || '').trim()) continue;
        const w = ap(mk(doc, 'span', 'ag-br-sel-label-wrap', {
          [OW]: '1',
          [AH]: 'true'
        }), mk(doc, 'span', 'ag-br-sel-label', null, lb));
        b.appendChild(w);
        sLs.add(w);
      }
    }
    function syncScrollBottom() {
      const sm = mods.stepMorph;
      if (!sm?.syncScrollBottom || !doc?.querySelectorAll) return;
      const bs = qa(doc, '.agy-scroll-bottom:not(.top-4)');
      for (const b of bs) sm.syncScrollBottom(b, doc);
      sm.pruneScrollBottoms?.(new Set(bs));
    }
    let prevCvRef = null;
    function sync(nPol, nSusp, scope) {
      if (dead) return;
      const nm = nPol === 'light' ? 'light' : 'dark',
        pc = nm !== pol;
      pol = nm;
      if (typeof nSusp === 'boolean') susp = nSusp;
      prune();
      const cvs = scope?.querySelectorAll ? [scope] : qa(doc, CV_SEL);
      if (!cvs.length) {
        prevCvRef = null;
        ths.forEach((_, h) => unTh(h));
        tls.forEach((_, r) => unTl(r));
        tds.forEach((_, it) => unTodo(it));
        bgs.forEach((rec, sb) => {
          if (!sb || sb.isConnected === false) {
            rm(rec?.bg);
            bgs.delete(sb);
          }
        });
        mods.stepMorph?.pruneScrollBottoms?.(new Set());
        offTObs();
        syncFloat();
        return;
      }
      const str = Boolean(qs(doc, STR_SEL)),
        sameCv = cvs[0] === prevCvRef;
      prevCvRef = cvs[0];
      const tailOnly = !pc && sameCv && Boolean(scope || isStreamBurst(doc));
      syncTools(cvs, str, pc, tailOnly);
      syncThink(cvs, str, tailOnly);
      syncTodoGlyphs(cvs, tailOnly);
      syncFooters(cvs, str, tailOnly);
      syncFloat();
      syncScrollBottom();
      mods.stepMorph?.syncMotion?.();
    }
    function setSuspended(flag) {
      const nx = Boolean(flag);
      if (nx === susp) return;
      susp = nx;
      mods.stepMorph?.syncMotion?.();
      if (!susp) {
        syncThink();
        syncTodoGlyphs();
        syncFooters();
        syncScrollBottom();
      }
    }
    function destroy() {
      if (dead) return;
      dead = true;
      offTObs();
      doc?.removeEventListener?.('click', onCvClick, true);
      for (const tid of tms) root.clearTimeout?.(tid);
      tms.clear();
      for (const cp of cpBtns.keys()) {
        ra(cp, 'data-copied');
        cp?.classList?.remove?.('ag-br-copied');
      }
      cpBtns.clear();
      for (const s of seals) rm(s);
      seals.clear();
      ths.forEach((_, h) => unTh(h));
      tls.forEach((_, r) => unTl(r));
      tds.forEach((_, it) => unTodo(it));
      mods.stepMorph?.pruneScrollBottoms?.(new Set());
      for (const rec of bgs.values()) rm(rec?.bg);
      bgs.clear();
      for (const w of sLs) rm(w);
      sLs.clear();
      for (const e of mFt) ra(e, MFA);
      mFt.clear();
      for (const k of [SBA, AN_A, SRA, SRT, RFA]) for (const n of qa(doc, `[${k}]`)) ra(n, k);
      for (const s of hSv) {
        ra(s, HIA);
        try {
          s?.style?.removeProperty?.('display');
          s?.style?.removeProperty?.('visibility');
        } catch {}
      }
      hSv.clear();
    }
    return {
      sync,
      setSuspended,
      destroy,
      getDebugState: () => {
        let liveTheaterCount = 0;
        for (const r of ths.values()) if (r.live) liveTheaterCount += 1;
        const md = mods.stepMorph?.getDebugState?.(doc);
        return {
          polarity: pol,
          suspended: susp,
          thinkingTheaterCount: ths.size,
          liveTheaterCount,
          toolIconCount: tls.size,
          todoGlyphCount: tds.size,
          activeMorphCount: md?.activeCount || 0,
          rafActive: Boolean(md?.rafActive)
        };
      }
    };
  }
  mods.createConversationFxController = createConversationFxController;
})(typeof window !== 'undefined' ? window : globalThis);

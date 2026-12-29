(function (root) {
  'use strict';

  if (!root) return;
  const {
    mods,
    OW,
    CV_SEL,
    STR_SEL,
    BUB_SEL,
    LV0,
    LVH,
    LVL,
    LVB,
    L2_SEL,
    ART_SEL,
    APPROVE_SEL,
    SEND_BTN_SEL,
    COMP_SEL,
    SWARM_LBL_SEL,
    SWARM_TXT_RE,
    COPY_RE,
    LIKE_RE,
    DISLIKE_RE,
    CLOCK_STARS,
    DEEP_LABEL,
    ga,
    sa,
    ra,
    rm,
    qs,
    qa,
    cl,
    mk,
    sn,
    visEl,
    isRowLive,
    CONFETTI_SPECS,
    mkConfettiSvg,
    parseThinkSec,
    getDraftText,
    hasAttachments,
    hasOpenPopup
  } = root.__agPrismBorealisModules.createCelebrationShapesUnit({
    root
  });
  function createCelebrateFx(ctx = {}) {
    const rObj = ctx.root || root;
    const doc = ctx.doc || rObj.document;
    if (!doc) return {
      sync() {},
      destroy() {},
      getState: () => ({
        dead: true
      }),
      triggerMoment: () => ({
        ok: false
      })
    };
    let dead = false,
      motionLevel = 'ultra',
      preset = 'terracotta',
      polarity = 'dark';
    let lastMoment = null,
      sendArmedAt = 0,
      scanTmr = 0,
      draftTmr = 0,
      hourTmr = 0;
    let swarmLbl = null,
      swarmObs = null,
      swarmPrev = '',
      swarmMut = false;
    const hydratedAt = Date.now();
    const dialClicks = [];
    const tagged = new Set(),
      hotBranch = new Set(),
      particles = new Map(),
      bursts = new Set();
    const timers = new Set(),
      obsMap = new Map(),
      liveTrack = new Map(),
      deepNotes = new Set();
    const doneSeen = new WeakSet(),
      artSeen = new WeakSet(),
      settledTree = new WeakSet();
    const isStreamBurst = () => {
      if (ga(doc.documentElement, 'data-ag-cs-stream-active') === '1') return true;
      const b = rObj.__agPrismDomBus || rObj.__agDomBus;
      return Boolean(b?.isStreaming?.());
    };
    const recentCvScopes = list => {
      const out = [];
      for (let i = 0; i < list.length; i += 1) {
        const cv = list[i];
        if (!cv?.querySelectorAll) continue;
        const tns = qa(cv, '[data-testid="assistant-message"], [data-testid="turn-container"]');
        if (tns.length > 3) {
          out.push(tns[tns.length - 2], tns[tns.length - 1]);
          continue;
        }
        const vp = qs(cv, '[data-testid="autoscroll-viewport"]');
        const kids = vp?.firstElementChild?.children?.length > 4 ? vp.firstElementChild.children : vp?.children?.length > 4 ? vp.children : null;
        if (kids && kids.length > 4) out.push(kids[kids.length - 2], kids[kids.length - 1]);else out.push(cv);
      }
      return out.length ? out : list;
    };
    const momentCounts = {
      complete: 0,
      send: 0,
      approve: 0,
      artifact: 0,
      like: 0,
      copy: 0,
      swarm_flip: 0,
      empty_shake: 0,
      clock_hour: 0,
      clock_easter: 0,
      deep_think: 0
    };
    let treeCounts = {
      l0: 0,
      l1: 0,
      l2: 0,
      l3: 0,
      live: 0
    };
    const normM = v => {
      const s = String(v || '').toLowerCase();
      if (s === 'off' || s === 'reduced') return 'off';
      if (s === 'subtle' || s === 'standard' || s === 'ultra') return s;
      return 'ultra';
    };
    const readMotion = () => {
      try {
        if (typeof ctx.getMotionLevel === 'function') return normM(ctx.getMotionLevel());
      } catch {}
      return normM(ga(doc.documentElement, 'data-ag-borealis-motion'));
    };
    const isHardReduced = () => {
      const h = doc.documentElement;
      const bm = ga(h, 'data-ag-borealis-motion'),
        cm = ga(h, 'data-ag-cs-motion');
      return ga(h, 'data-ag-cs-perf-mode') === 'performance' || bm === 'off' || bm === 'reduced' || cm === 'off';
    };
    const readReduced = () => {
      try {
        if (typeof ctx.isReduced === 'function' && ctx.isReduced()) return true;
      } catch {}
      const h = doc.documentElement;
      return isHardReduced() || ga(h, 'data-ag-cs-win-blur') === '1';
    };
    const readPreset = () => {
      try {
        if (typeof ctx.getPreset === 'function') return String(ctx.getPreset() || 'terracotta');
      } catch {}
      return String(ga(doc.documentElement, 'data-ag-borealis-preset') || 'terracotta');
    };
    const readPolarity = () => {
      try {
        if (typeof ctx.getPolarity === 'function') return ctx.getPolarity() === 'light' ? 'light' : 'dark';
      } catch {}
      return ga(doc.documentElement, 'data-ag-borealis-polarity') === 'light' ? 'light' : 'dark';
    };
    const addTimer = (fn, ms) => {
      if (dead || typeof rObj.setTimeout !== 'function') return 0;
      const tid = rObj.setTimeout(() => {
        timers.delete(tid);
        if (!dead) fn();
      }, ms);
      timers.add(tid);
      return tid;
    };
    const normKind = k => {
      const s = String(k || '').toLowerCase().trim();
      if (s === 'complete' || s === 'thought_complete' || s === 'done') return 'complete';
      if (s === 'send' || s === 'message_send' || s === 'message') return 'send';
      if (s === 'approve' || s === 'diff_accept' || s === 'accept') return 'approve';
      if (s === 'artifact' || s === 'share' || s === 'card') return 'artifact';
      if (s === 'like' || s === 'thumbs_up' || s === 'upvote') return 'like';
      if (s === 'copy') return 'copy';
      if (s === 'swarm_flip' || s === 'swarm_odo') return 'swarm_flip';
      if (s === 'empty_shake' || s === 'empty_enter') return 'empty_shake';
      if (s === 'clock_hour' || s === 'hour_chime') return 'clock_hour';
      if (s === 'clock_easter' || s === 'clock_spin') return 'clock_easter';
      if (s === 'deep_think' || s === 'deep_note') return 'deep_think';
      return '';
    };
    const clearHot = () => {
      for (const el of hotBranch) ra(el, LVB);
      hotBranch.clear();
    };
    const transients = new Map();
    function clearTransient(el, cls) {
      const classes = transients.get(el);
      const active = classes?.get(cls);
      if (!active) return;
      if (active.frame) rObj.cancelAnimationFrame?.(active.frame);
      if (active.timer) {
        rObj.clearTimeout?.(active.timer);
        timers.delete(active.timer);
      }
      el.classList?.remove?.(cls);
      classes.delete(cls);
      if (!classes.size) transients.delete(el);
    }
    function clearTransients() {
      for (const [el, classes] of transients) {
        for (const cls of classes.keys()) clearTransient(el, cls);
      }
    }
    function addTransientClass(el, cls, ms) {
      if (dead || !el?.classList) return;
      const had = el.classList.contains(cls);
      clearTransient(el, cls);
      el.classList.remove(cls);
      const classes = transients.get(el) || new Map();
      transients.set(el, classes);
      const active = { frame: 0, timer: 0 };
      classes.set(cls, active);
      const apply = () => {
        active.frame = 0;
        if (!dead && classes.get(cls) === active && el.isConnected !== false) el.classList.add(cls);
      };
      if (had && typeof rObj.requestAnimationFrame === 'function') active.frame = rObj.requestAnimationFrame(apply);
      else apply();
      active.timer = addTimer(() => clearTransient(el, cls), ms);
    }
    const trackBurst = (node, parent, ms) => {
      if (!node || !parent?.appendChild) return;
      parent.appendChild(node);
      bursts.add(node);
      addTimer(() => {
        bursts.delete(node);
        rm(node);
      }, ms);
    };
    const centerOf = el => {
      const r = el?.getBoundingClientRect?.();
      if (r && (r.width || r.height)) return [Math.round(r.left + r.width * 0.5), Math.round(r.top + r.height * 0.5)];
      return [Math.round((rObj.innerWidth || 1280) * 0.5), Math.round((rObj.innerHeight || 800) * 0.5)];
    };
    function mountDeepNote(host) {
      if (!host || host.isConnected === false || qs(host, '.ag-br-deep-note')) return false;
      const note = mk(doc, 'span', 'ag-br-deep-note', {
        [OW]: '1',
        'data-testid': 'borealis-deep-think-note',
        'aria-hidden': 'true'
      });
      note.textContent = DEEP_LABEL;
      const kids = host.children || [];
      let tailSvg = null;
      for (let i = kids.length - 1; i >= 0; i -= 1) {
        const ch = kids[i];
        if (!ch || ga(ch, OW) === '1') continue;
        if (String(ch.tagName || '').toLowerCase() === 'svg') tailSvg = ch;
        break;
      }
      if (tailSvg && typeof host.insertBefore === 'function') host.insertBefore(note, tailSvg);else host.appendChild?.(note);
      deepNotes.add(note);
      return true;
    }
    function applySwarmOdo(lbl, prevNum, nextNum, prefix) {
      if (!lbl || !nextNum) return;
      const allow = (motionLevel === 'ultra' || motionLevel === 'standard') && !readReduced();
      if (!allow || !prevNum || prevNum === nextNum) return;
      const dir = Number(nextNum) >= Number(prevNum) ? 'up' : 'down';
      const minCh = Math.max(String(prevNum).length, String(nextNum).length);
      swarmMut = true;
      try {
        while (lbl.firstChild) lbl.firstChild.remove();
        const pf = mk(doc, 'span', 'ag-br-swarm-prefix');
        pf.textContent = prefix;
        const odo = mk(doc, 'span', 'ag-br-swarm-odo', {
          'data-old': prevNum,
          'data-dir': dir
        });
        try {
          odo.style.minWidth = `${minCh}ch`;
        } catch {}
        const cur = mk(doc, 'span', 'ag-br-swarm-cur');
        cur.textContent = nextNum;
        odo.appendChild(cur);
        lbl.appendChild(pf);
        lbl.appendChild(odo);
        momentCounts.swarm_flip += 1;
        lastMoment = {
          kind: 'swarm_flip',
          at: Date.now()
        };
        addTimer(() => {
          if (odo.isConnected !== false) {
            ra(odo, 'data-old');
            ra(odo, 'data-dir');
          }
        }, 290);
      } finally {
        try {
          swarmObs?.takeRecords?.();
        } catch {}
        swarmMut = false;
      }
    }
    function syncSwarmOdo() {
      const lbl = qs(doc, SWARM_LBL_SEL);
      if (!lbl) {
        if (swarmObs) {
          try {
            swarmObs.disconnect();
          } catch {}
          swarmObs = null;
        }
        swarmLbl = null;
        swarmPrev = '';
        return;
      }
      const handleText = () => {
        if (dead || swarmMut || !lbl.isConnected) return;
        const m = String(lbl.textContent || '').match(SWARM_TXT_RE);
        if (!m) {
          swarmPrev = '';
          return;
        }
        const prefix = m[1],
          num = m[2];
        if (swarmPrev && swarmPrev !== num) {
          const old = swarmPrev;
          swarmPrev = num;
          applySwarmOdo(lbl, old, num, prefix);
        } else {
          swarmPrev = num;
        }
      };
      if (lbl !== swarmLbl) {
        if (swarmObs) {
          try {
            swarmObs.disconnect();
          } catch {}
          swarmObs = null;
        }
        swarmLbl = lbl;
        const m0 = String(lbl.textContent || '').match(SWARM_TXT_RE);
        swarmPrev = m0 ? m0[2] : '';
        if (typeof rObj.MutationObserver === 'function') {
          swarmObs = new rObj.MutationObserver(handleText);
          try {
            swarmObs.observe(lbl, {
              childList: true,
              characterData: true,
              subtree: true
            });
          } catch {}
        }
      } else {
        handleText();
      }
    }
    function scheduleHourChime() {
      if (dead || hourTmr || typeof rObj.setTimeout !== 'function') return;
      const now = new Date();
      const waitMs = Math.max(1000, (60 - now.getMinutes()) * 60000 - now.getSeconds() * 1000 - now.getMilliseconds() + 60);
      hourTmr = addTimer(() => {
        hourTmr = 0;
        if (dead) return;
        if (!doc.hidden && new Date().getMinutes() === 0) triggerMoment('clock_hour');
        scheduleHourChime();
      }, waitMs);
    }
    function syncLongDraftBox(box) {
      if (!box) return;
      const ld = getDraftText(box).length >= 150;
      const sl = qs(box, '.ag-br-orb-slot'),
        btn = qs(box, '[data-testid="borealis-action-orb"]');
      if (sl) sa(sl, 'data-ag-br-long-draft', ld ? '1' : null);
      if (btn) sa(btn, 'data-ag-br-long-draft', ld ? '1' : null);
    }
    function triggerMoment(rawKind, targetEl) {
      if (dead) return {
        ok: false,
        reason: 'destroyed'
      };
      const kind = normKind(rawKind);
      if (!kind) return {
        ok: false,
        reason: 'unknown-kind'
      };
      motionLevel = readMotion();
      if (motionLevel === 'off' || readReduced()) return {
        ok: false,
        kind,
        reason: 'motion-off'
      };
      const isSubtle = motionLevel === 'subtle';
      if (kind !== 'swarm_flip') {
        momentCounts[kind] += 1;
        lastMoment = {
          kind,
          at: Date.now()
        };
      }
      if (kind === 'complete') {
        const host = targetEl || qs(doc, '[data-testid="worked-for-collapsible"], [data-testid="thinking-collapsible-trigger"]');
        const wrap = host ? qs(host, '.ag-br-think-prefix-wrap') || host : null;
        if (wrap) addTransientClass(wrap, 'ag-br-lv-flower-bloom', 560);
        if (!isSubtle && host) {
          const rp = mk(doc, 'span', 'ag-br-celebrate-burst is-complete-ripple', {
            [OW]: '1',
            'aria-hidden': 'true'
          });
          rp.appendChild(mk(doc, 'span', 'ag-br-lv-ripple-bar'));
          trackBurst(rp, host, 720);
        }
        try {
          rObj.__agBrAudio?.play?.('complete');
        } catch {}
      } else if (kind === 'send') {
        const comp = cl(targetEl, COMP_SEL) || qs(doc, COMP_SEL);
        const card = comp ? qs(comp, '.surface-composer-card') || comp : null;
        if (card) addTransientClass(card, 'ag-br-lv-comp-press', 290);
        const bub = (targetEl?.matches?.(BUB_SEL) ? targetEl : null) || (targetEl ? qs(targetEl, BUB_SEL) : null) || qa(doc, BUB_SEL).slice(-1)[0];
        if (!isSubtle && bub) addTransientClass(bub, 'ag-br-lv-msg-launch', 420);
      } else if (kind === 'approve') {
        const host = targetEl || qs(doc, '[data-testid="changed-files-card"], [data-testid="interaction-takeover-card"]');
        if (doc.body) {
          const [cx, cy] = centerOf(host);
          const bx = mk(doc, 'div', 'ag-br-celebrate-burst is-approve-stamp', {
            [OW]: '1',
            'aria-hidden': 'true'
          });
          try {
            bx.style.left = `${cx}px`;
            bx.style.top = `${cy}px`;
          } catch {}
          bx.appendChild(mk(doc, 'span', 'ag-br-lv-stamp-ring'));
          if (!isSubtle) {
            const mkEl = mk(doc, 'span', 'ag-br-lv-stamp-mark');
            const ic = sn(doc, 'svg', {
              viewBox: '0 0 16 16',
              width: 13,
              height: 13,
              fill: 'none'
            });
            ic.appendChild(sn(doc, 'path', {
              d: 'M3.5 8.3L6.6 11.4L12.6 4.8',
              stroke: 'currentColor',
              'stroke-width': 2.1,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round'
            }));
            mkEl.appendChild(ic);
            bx.appendChild(mkEl);
          }
          trackBurst(bx, doc.body, 560);
        }
        try {
          rObj.__agBrAudio?.play?.('toggle_on');
        } catch {}
      } else if (kind === 'artifact') {
        const card = targetEl || qs(doc, ART_SEL);
        if (card) {
          addTransientClass(card, 'ag-br-lv-artifact-born', 380);
          if (!isSubtle) {
            const gz = mk(doc, 'span', 'ag-br-celebrate-burst is-glaze-sweep', {
              [OW]: '1',
              'aria-hidden': 'true'
            });
            gz.appendChild(mk(doc, 'span', 'ag-br-lv-glaze-beam'));
            trackBurst(gz, card, 700);
          }
        }
      } else if (kind === 'like') {
        const btn = targetEl || qs(doc, '[data-ag-br-msg-footer="1"] button');
        if (!isSubtle && doc.body) {
          const [cx, cy] = centerOf(btn);
          const cf = mk(doc, 'div', 'ag-br-celebrate-burst is-like-confetti', {
            [OW]: '1',
            'aria-hidden': 'true'
          });
          try {
            cf.style.left = `${cx}px`;
            cf.style.top = `${cy}px`;
          } catch {}
          for (let i = 0; i < CONFETTI_SPECS.length; i += 1) cf.appendChild(mkConfettiSvg(doc, CONFETTI_SPECS[i]));
          trackBurst(cf, doc.body, 450);
        }
        try {
          rObj.__agBrAudio?.play?.('toy');
        } catch {}
      } else if (kind === 'copy') {
        const btn = targetEl || qs(doc, 'pre button, [data-ag-br-msg-footer="1"] button');
        if (btn) addTransientClass(btn, 'ag-br-lv-copy-check', 300);
      } else if (kind === 'swarm_flip') {
        const lbl = (targetEl ? qs(targetEl, '.ag-br-swarm-label') || targetEl : null) || qs(doc, SWARM_LBL_SEL);
        const m = String(lbl?.textContent || '').match(SWARM_TXT_RE);
        if (m && !isSubtle) {
          const prev = swarmPrev && swarmPrev !== m[2] ? swarmPrev : String(Math.max(1, Number(m[2]) - 1));
          swarmPrev = m[2];
          applySwarmOdo(lbl, prev, m[2], m[1]);
        } else {
          momentCounts.swarm_flip += 1;
          lastMoment = {
            kind: 'swarm_flip',
            at: Date.now()
          };
        }
      } else if (kind === 'empty_shake') {
        if (!isSubtle) {
          const box = cl(targetEl, COMP_SEL) || qs(doc, COMP_SEL);
          const host = box ? qs(box, '.ag-br-orb-slot') || qs(box, '.surface-composer-card') || box : targetEl;
          if (host) addTransientClass(host, 'ag-br-lv-empty-shake', 310);
        }
      } else if (kind === 'clock_hour') {
        if (!isSubtle) {
          const dial = targetEl || qs(doc, '.v4-masthead-dial');
          if (dial) addTransientClass(dial, 'ag-br-lv-dial-hour', 660);
        }
      } else if (kind === 'clock_easter') {
        const dial = targetEl || qs(doc, '.v4-masthead-dial');
        if (!isSubtle && dial) {
          addTransientClass(dial, 'ag-br-lv-dial-spin', 660);
          if (doc.body) {
            const [cx, cy] = centerOf(dial);
            const bx = mk(doc, 'div', 'ag-br-celebrate-burst is-clock-stars', {
              [OW]: '1',
              'aria-hidden': 'true'
            });
            try {
              bx.style.left = `${cx}px`;
              bx.style.top = `${cy}px`;
            } catch {}
            for (let i = 0; i < CLOCK_STARS.length; i += 1) bx.appendChild(mkConfettiSvg(doc, CLOCK_STARS[i]));
            trackBurst(bx, doc.body, 520);
          }
          try {
            rObj.__agBrAudio?.play?.('toy');
          } catch {}
        }
      } else if (kind === 'deep_think') {
        const host = targetEl || qs(doc, '[data-testid="thinking-collapsible-trigger"], [data-testid="worked-for-collapsible"]');
        if (host) mountDeepNote(host);
      }
      return {
        ok: true,
        kind,
        tier: motionLevel,
        activeBursts: bursts.size
      };
    }
    function syncMastheadParticles() {
      const allow = (motionLevel === 'ultra' || motionLevel === 'standard') && !isHardReduced();
      if (!allow) {
        for (const pair of particles.values()) {
          rm(pair[0]);
          rm(pair[1]);
        }
        particles.clear();
        return;
      }
      const mhs = qa(doc, '[data-testid="borealis-session-masthead"]');
      const alive = new Set(mhs);
      for (const [mh, pair] of Array.from(particles.entries())) {
        if (!alive.has(mh) || mh.isConnected === false) {
          rm(pair[0]);
          rm(pair[1]);
          particles.delete(mh);
        }
      }
      for (let i = 0; i < mhs.length; i += 1) {
        const mh = mhs[i],
          ex = particles.get(mh);
        if (ex && ex[0].parentNode === mh && ex[1].parentNode === mh) continue;
        if (ex) {
          rm(ex[0]);
          rm(ex[1]);
        }
        const p1 = sn(doc, 'svg', {
          class: 'ag-br-masthead-particle is-star',
          viewBox: '0 0 16 16',
          width: 10,
          height: 10,
          [OW]: '1',
          'aria-hidden': 'true'
        });
        p1.appendChild(sn(doc, 'path', {
          d: 'M8 1.2C8 5.4 10.6 8 14.8 8 10.6 8 8 10.6 8 14.8 8 10.6 5.4 8 1.2 8 5.4 8 8 5.4 8 1.2Z',
          fill: 'currentColor'
        }));
        const p2 = sn(doc, 'svg', {
          class: 'ag-br-masthead-particle is-bean',
          viewBox: '0 0 12 12',
          width: 7,
          height: 7,
          [OW]: '1',
          'aria-hidden': 'true'
        });
        p2.appendChild(sn(doc, 'circle', {
          cx: 6,
          cy: 6,
          r: 4.5,
          fill: 'currentColor'
        }));
        mh.appendChild(p1);
        mh.appendChild(p2);
        particles.set(mh, [p1, p2]);
      }
    }
    const tagAttr = (el, k, v) => {
      sa(el, k, v);
      if (v != null) tagged.add(el);
    };
    const seenBub = new WeakSet();
    let lastStreamAt = 0,
      lastCvEl = null,
      lastCvCid = '',
      convQuietUntil = 0,
      fullTreeHydrated = false,
      cvRoots = [];
    function scanTree(cvs, scopeArg) {
      const list = cvs || qa(doc, CV_SEL);
      cvRoots = list.slice();
      const streaming = Boolean(qs(doc, STR_SEL)) || isStreamBurst();
      const counts = {
        l0: 0,
        l1: 0,
        l2: 0,
        l3: 0,
        live: 0
      };
      const now = Date.now();
      const curCv = list[0] || null,
        curCid = curCv ? ga(curCv, 'data-cascade-id') || '' : '';
      if (curCv !== lastCvEl || curCid && curCid !== lastCvCid) {
        lastCvEl = curCv;
        lastCvCid = curCid;
        convQuietUntil = now + 1000;
        fullTreeHydrated = false;
      }
      if (streaming) lastStreamAt = now;
      const allowArtSweep = !readReduced() && now - hydratedAt >= 900 && now >= convQuietUntil && (streaming || lastStreamAt > 0 && now - lastStreamAt <= 2000);
      const tailOnly = fullTreeHydrated && (Boolean(scopeArg) || streaming);
      const scanRoots = scopeArg?.querySelectorAll ? [scopeArg] : tailOnly ? recentCvScopes(list) : list;
      if (!tailOnly && list.length) fullTreeHydrated = true;
      for (let c = 0; c < scanRoots.length; c += 1) {
        const cv = scanRoots[c];
        if (!cv?.querySelectorAll) continue;
        const arts = qa(cv, ART_SEL);
        for (let ai = 0; ai < arts.length; ai += 1) {
          const a = arts[ai];
          if (artSeen.has(a)) continue;
          artSeen.add(a);
          if (allowArtSweep) triggerMoment('artifact', a);
        }
        if (sendArmedAt && now - sendArmedAt < 1800) {
          const bubs = qa(cv, BUB_SEL),
            lastB = bubs.length ? bubs[bubs.length - 1] : null;
          if (lastB && !seenBub.has(lastB)) {
            seenBub.add(lastB);
            sendArmedAt = 0;
            if (motionLevel === 'ultra' || motionLevel === 'standard') addTransientClass(lastB, 'ag-br-lv-msg-launch', 420);
          }
        } else if (!tailOnly) {
          for (const b of qa(cv, BUB_SEL)) seenBub.add(b);
        }
        const wHeads = qa(cv, '[data-testid="worked-for-collapsible"]');
        for (let i = 0; i < wHeads.length; i += 1) {
          const h = wHeads[i],
            body = h.nextElementSibling;
          const bodyOk = body && visEl(body) && ga(h, 'aria-expanded') !== 'false';
          if (settledTree.has(h) && !liveTrack.has(h) && ga(h, LVH) === '0' && (!body || (bodyOk ? ga(body, LV0) === '0' : !body.hasAttribute?.(LV0)))) {
            if (bodyOk) counts.l0 += 1;
            continue;
          }
          tagAttr(h, LVH, '0');
          ra(h, LVL);
          const live = isRowLive(h) || bodyOk && isRowLive(body) || streaming && i === wHeads.length - 1 && ga(h, 'data-ag-br-thinking-live') === '1';
          if (bodyOk) {
            tagAttr(body, LV0, '0');
            ra(body, LVL);
            counts.l0 += 1;
          } else if (body) {
            ra(body, LV0);
            ra(body, LVL);
            ra(body, LVB);
          }
          if (live) {
            settledTree.delete(h);
            if (!liveTrack.has(h)) liveTrack.set(h, now);
            counts.live += 1;
          } else if (liveTrack.has(h)) {
            const dt = now - liveTrack.get(h);
            liveTrack.delete(h);
            if (parseThinkSec(h, dt) >= 15 && !qs(h, '.ag-br-deep-note')) {
              mountDeepNote(h);
              momentCounts.deep_think += 1;
            }
            if (!doneSeen.has(h) && (dt >= 900 || body && qa(body, L2_SEL).length >= 2)) {
              doneSeen.add(h);
              triggerMoment('complete', h);
            }
            settledTree.add(h);
          } else {
            settledTree.add(h);
          }
        }
        for (const th of qa(cv, '[data-testid="thinking-collapsible-trigger"]')) {
          const tb = th.nextElementSibling;
          const exp = ga(th, 'aria-expanded') === 'true';
          if (settledTree.has(th) && !liveTrack.has(th) && (!exp ? !tb || ga(tb, LV0) !== '3' : tb && ga(tb, LV0) === '3') && ga(th, 'data-ag-br-thinking-live') !== '1') {
            if (exp && tb && ga(tb, LV0) === '3') counts.l3 += 1;
            continue;
          }
          const live = isRowLive(th);
          if (live) {
            settledTree.delete(th);
            if (!liveTrack.has(th)) liveTrack.set(th, now);
          } else if (liveTrack.has(th)) {
            const dt = now - liveTrack.get(th);
            liveTrack.delete(th);
            if (parseThinkSec(th, dt) >= 15 && !qs(th, '.ag-br-deep-note')) {
              mountDeepNote(th);
              momentCounts.deep_think += 1;
            }
            if (!doneSeen.has(th) && dt >= 1100 && !cl(th, `[${LV0}="0"]`)) {
              doneSeen.add(th);
              triggerMoment('complete', th);
            }
            settledTree.add(th);
          } else {
            settledTree.add(th);
          }
          const tbOk = tb && visEl(tb) && exp && !qs(tb, '[data-testid="tool-group-collapsible"], [data-testid="worked-for-collapsible"]');
          if (tbOk) {
            tagAttr(tb, LV0, '3');
            counts.l3 += 1;
          } else if (tb && ga(tb, LV0) === '3') ra(tb, LV0);
        }
        for (const gh of qa(cv, '[data-testid="tool-group-collapsible"]')) {
          const gb = gh.nextElementSibling,
            gbOk = gb && visEl(gb) && ga(gh, 'aria-expanded') !== 'false';
          if (settledTree.has(gh) && ga(gh, LVH) === '1' && (!gb || (gbOk ? ga(gb, LV0) === '1' : !gb.hasAttribute?.(LV0)))) {
            if (gbOk) counts.l1 += 1;
            continue;
          }
          tagAttr(gh, LVH, '1');
          ra(gh, LVL);
          if (gbOk) {
            tagAttr(gb, LV0, '1');
            ra(gb, LVL);
            counts.l1 += 1;
          } else if (gb) {
            ra(gb, LV0);
            ra(gb, LVL);
            ra(gb, LVB);
          }
          settledTree.add(gh);
        }
        for (const row of qa(cv, L2_SEL)) {
          if (!row || cl(row, `[${OW}="1"], [data-testid="overview-panel"], [data-testid="step-plan"], [data-testid="step-plan-card"]`)) continue;
          if (row.matches?.('[data-testid="worked-for-collapsible"], [data-testid="tool-group-collapsible"], [data-testid="thinking-collapsible-trigger"], [data-testid="step-plan-item"], [data-testid="subagent-node"]')) continue;
          const det = row.nextElementSibling,
            exp = ga(row, 'aria-expanded') === 'true';
          if (settledTree.has(row) && ga(row, LV0) === '2' && ga(row, 'data-ag-br-step-state') !== 'active' && (!exp ? !det || ga(det, LV0) !== '3' : det && ga(det, LV0) === '3')) {
            counts.l2 += 1;
            if (exp && det && ga(det, LV0) === '3') counts.l3 += 1;
            continue;
          }
          tagAttr(row, LV0, '2');
          ra(row, LVL);
          counts.l2 += 1;
          const rLive = isRowLive(row);
          if (rLive) {
            settledTree.delete(row);
            counts.live += 1;
          } else settledTree.add(row);
          if (exp) {
            if (det && visEl(det) && !det.matches?.(L2_SEL) && !qs(det, '[data-testid="tool-group-collapsible"]')) {
              tagAttr(det, LV0, '3');
              counts.l3 += 1;
            }
          } else if (det && ga(det, LV0) === '3') {
            ra(det, LV0);
          }
        }
        for (const cmd of qa(cv, `[${LV0}="0"] [data-testid="background-task-command"]`)) {
          tagAttr(cmd, LV0, '3');
          counts.l3 += 1;
        }
      }
      if (!tailOnly) {
        for (const el of Array.from(tagged)) if (!el || el.isConnected === false) tagged.delete(el);
        treeCounts = counts;
      } else if (counts.l0 || counts.l1 || counts.l2) {
        if (counts.l0 > treeCounts.l0) treeCounts.l0 = counts.l0;
        if (counts.l1 > treeCounts.l1) treeCounts.l1 = counts.l1;
        if (counts.l2 > treeCounts.l2) treeCounts.l2 = counts.l2;
      }
    }
    const scheduleScan = () => {
      if (dead || scanTmr) return;
      scanTmr = addTimer(() => {
        scanTmr = 0;
        if (!dead) {
          scanTree(qa(doc, CV_SEL));
          syncMastheadParticles();
        }
      }, 110);
    };
    function bindObservers() {
      // Driven by borealis-client.js Z_CV sync — no duplicate subtree MutationObserver.
    }
    const armSendPress = srcEl => {
      sendArmedAt = Date.now();
      motionLevel = readMotion();
      if (motionLevel === 'off' || readReduced()) return;
      momentCounts.send += 1;
      lastMoment = {
        kind: 'send',
        at: sendArmedAt
      };
      const comp = cl(srcEl, '[data-testid="agent-input-box"]') || qs(doc, '[data-testid="agent-input-box"]');
      const card = comp ? qs(comp, '.surface-composer-card') || comp : null;
      if (card) addTransientClass(card, 'ag-br-lv-comp-press', 290);
    };
    const onPointerOver = ev => {
      if (dead || motionLevel === 'off') return;
      if (!tagged.size || !treeCounts.l0 && !treeCounts.l1) {
        if (hotBranch.size) clearHot();
        return;
      }
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentElement;
      if (!t) return;
      let cvRoot = null;
      let checkedContains = false;
      for (let i = 0; i < cvRoots.length; i += 1) {
        const cv = cvRoots[i];
        if (!cv || cv.isConnected === false) continue;
        if (typeof cv.contains === 'function') {
          checkedContains = true;
          if (cv.contains(t)) {
            cvRoot = cv;
            break;
          }
        }
      }
      if (checkedContains && !cvRoot) {
        if (hotBranch.size) clearHot();
        return;
      }
      let row = null,
        l1 = null,
        l0 = null,
        inBranch = false;
      const stopAt = cvRoot || doc.body;
      for (let cur = t; cur && cur !== stopAt; cur = cur.parentElement) {
        const lv = ga(cur, LV0);
        if (!row && (lv === '2' || ga(cur, LVH) === '1')) row = cur;
        if (lv === '1') {
          if (!l1 && row) l1 = cur;
          inBranch = true;
        } else if (lv === '0') {
          if (!l0 && row) l0 = cur;
          inBranch = true;
          break;
        }
      }
      if (!row) {
        if (hotBranch.size && !inBranch) clearHot();
        return;
      }
      const next = new Set();
      if (l1) next.add(l1);
      if (l0) next.add(l0);
      for (const el of Array.from(hotBranch)) if (!next.has(el)) {
        ra(el, LVB);
        hotBranch.delete(el);
      }
      for (const el of next) if (!hotBranch.has(el)) {
        sa(el, LVB, '1');
        hotBranch.add(el);
      }
    };
    const onPointerOut = ev => {
      if (dead || !hotBranch.size) return;
      const rel = ev?.relatedTarget?.nodeType === 1 ? ev.relatedTarget : ev?.relatedTarget?.parentElement;
      if (!rel) {
        clearHot();
        return;
      }
      let keep = false;
      for (let cur = rel; cur && cur !== doc.body; cur = cur.parentElement) {
        const lv = ga(cur, LV0);
        if (lv === '0' || lv === '1') {
          keep = true;
          break;
        }
      }
      if (!keep) clearHot();
    };
    const onClick = ev => {
      if (dead) return;
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentElement;
      if (!t) return;
      const dial = cl(t, '.v4-masthead-dial');
      if (dial) {
        const now = Date.now();
        while (dialClicks.length && now - dialClicks[0] > 1200) dialClicks.shift();
        dialClicks.push(now);
        if (dialClicks.length >= 3) {
          dialClicks.length = 0;
          triggerMoment('clock_easter', dial);
        }
        return;
      }
      const sendBtn = cl(t, SEND_BTN_SEL);
      if (sendBtn) {
        armSendPress(sendBtn);
        return;
      }
      if (!cl(t, CV_SEL)) return;
      const apBtn = cl(t, APPROVE_SEL);
      if (apBtn) {
        triggerMoment('approve', apBtn);
        return;
      }
      const btn = cl(t, 'button');
      if (!btn || ga(btn, OW) === '1') return;
      const meta = `${ga(btn, 'aria-label') || ''} ${ga(btn, 'title') || ''} ${ga(btn, 'data-testid') || ''} ${String(btn.textContent || '').slice(0, 28)}`;
      if (COPY_RE.test(meta) && cl(btn, 'pre, [data-ag-br-msg-footer="1"], [data-testid="user-message-actions"]')) {
        triggerMoment('copy', btn);
        return;
      }
      if (LIKE_RE.test(meta) && !DISLIKE_RE.test(meta) && cl(btn, '[data-ag-br-msg-footer="1"], [data-testid="cascade-system-message-toolbar"]')) triggerMoment('like', btn);
    };
    const onKeyDown = ev => {
      if (dead || ev?.key !== 'Enter' || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing || ev.keyCode === 229 || ev.defaultPrevented) return;
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentElement;
      const box = t ? cl(t, COMP_SEL) : null;
      if (!box || hasOpenPopup(doc, box)) return;
      if (getDraftText(box).length === 0 && !hasAttachments(box)) triggerMoment('empty_shake', box);else armSendPress(t);
    };
    const onInput = ev => {
      if (dead) return;
      const t = ev?.target?.nodeType === 1 ? ev.target : ev?.target?.parentElement;
      const box = t ? cl(t, COMP_SEL) : null;
      if (!box) return;
      if (draftTmr) {
        rObj.clearTimeout?.(draftTmr);
        timers.delete(draftTmr);
        draftTmr = 0;
      }
      draftTmr = addTimer(() => {
        draftTmr = 0;
        if (!dead && box.isConnected !== false) syncLongDraftBox(box);
      }, 120);
    };
    doc.addEventListener?.('pointerover', onPointerOver, true);
    doc.addEventListener?.('pointerout', onPointerOut, true);
    doc.addEventListener?.('click', onClick, true);
    doc.addEventListener?.('keydown', onKeyDown, true);
    doc.addEventListener?.('input', onInput, true);
    function sync(cfg) {
      if (dead) return;
      motionLevel = typeof cfg?.motionLevel === 'string' ? normM(cfg.motionLevel) : readMotion();
      preset = typeof cfg?.preset === 'string' ? cfg.preset : readPreset();
      polarity = typeof cfg?.polarity === 'string' ? cfg.polarity === 'light' ? 'light' : 'dark' : readPolarity();
      if (motionLevel === 'off') {
        clearTransients();
        clearHot();
        for (const b of bursts) rm(b);
        bursts.clear();
      }
      const cvs = qa(doc, CV_SEL);
      bindObservers(cvs);
      scanTree(cvs, cfg?.scope);
      syncMastheadParticles();
      syncSwarmOdo();
      scheduleHourChime();
    }
    function destroy() {
      if (dead) return;
      dead = true;
      clearTransients();
      doc.removeEventListener?.('pointerover', onPointerOver, true);
      doc.removeEventListener?.('pointerout', onPointerOut, true);
      doc.removeEventListener?.('click', onClick, true);
      doc.removeEventListener?.('keydown', onKeyDown, true);
      doc.removeEventListener?.('input', onInput, true);
      for (const tid of timers) rObj.clearTimeout?.(tid);
      timers.clear();
      scanTmr = 0;
      draftTmr = 0;
      hourTmr = 0;
      if (swarmObs) {
        try {
          swarmObs.disconnect();
        } catch {}
        swarmObs = null;
      }
      swarmLbl = null;
      swarmPrev = '';
      for (const ob of obsMap.values()) {
        try {
          ob.disconnect();
        } catch {}
      }
      obsMap.clear();
      for (const b of bursts) rm(b);
      bursts.clear();
      for (const n of deepNotes) rm(n);
      deepNotes.clear();
      for (const pair of particles.values()) {
        rm(pair[0]);
        rm(pair[1]);
      }
      particles.clear();
      clearHot();
      for (const el of tagged) {
        ra(el, LV0);
        ra(el, LVH);
        ra(el, LVL);
        ra(el, LVB);
      }
      tagged.clear();
      liveTrack.clear();
      dialClicks.length = 0;
      cvRoots = [];
      treeCounts = {
        l0: 0,
        l1: 0,
        l2: 0,
        l3: 0,
        live: 0
      };
    }
    sync();
    return {
      sync,
      destroy,
      triggerMoment,
      getState: () => ({
        dead,
        motionLevel,
        preset,
        polarity,
        treeCounts: {
          ...treeCounts
        },
        mastheadParticles: particles.size * 2,
        activeBursts: bursts.size,
        deepNotes: deepNotes.size,
        swarmCount: swarmPrev || null,
        hourChimeArmed: Boolean(hourTmr),
        lastMoment: lastMoment ? {
          ...lastMoment
        } : null,
        momentCounts: {
          ...momentCounts
        }
      })
    };
  }
  mods.celebrateFx = {
    create: createCelebrateFx
  };
})(typeof window !== 'undefined' ? window : globalThis);

(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createSettingsControlsUnit = function ({
    root
  }) {
    const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
    const SVG_NS = 'http://www.w3.org/2000/svg',
      OWNED = 'data-ag-prism-theme-pack-owned';
    const STYLE_ID = 'ag-br-qs-css',
      POPOVER_ID = 'ag-br-qs-popover',
      SETTINGS_OPEN = 'data-ag-br-settings-open',
      SCALE_ATTR = 'data-ag-borealis-reading-scale';
    const SCALE_KEY = 'borealis:v4:reading-scale',
      MOTION_KEY = 'ag-br-last-motion',
      ORB_ATTR = 'data-ag-borealis-orb-mode',
      ORB_KEY = 'borealis:v4:orb-mode';
    const TRIGGER_SEL = '[data-testid="settings-button"],[data-testid="open-settings-button"]';
    const SETTINGS_DLG_SEL = '[data-ag-cs-settings-dlg="1"],div[role="dialog"][aria-label*="Settings" i],div[role="dialog"][aria-label*="设置"]';
    const ACCOUNT_NAV_SEL = '[data-testid="settings-nav-item-Account"],[data-testid="settings-nav-item-account"],[data-testid*="settings-nav"][data-testid*="account" i]';
    const ACCOUNT_LABEL_RE = /\baccount\b|账户|帳戶|账号|帳號|アカウント|계정|cuenta|compte|konto|hesap|tài khoản|conta/i;
    const SCALES = [90, 100, 110, 120];
    const PRESETS = [['terracotta', '陶土暖阳', 'Terracotta'], ['porcelain', '清透净瓷', 'Porcelain'], ['lilac_mint', '丁香薄荷', 'Lilac Mint'], ['deep_night', '深海夜', 'Deep Night']];
    const PRESET_SET = new Set(PRESETS.map(x => x[0]));
    const ORB_MODES = [['velvet3d', '丝绒 3D', 'Velvet 3D', '丝绒 3D（WebGL2 满血）', 'Velvet 3D (Full WebGL2)'], ['static', '纯色流体', 'Pure Fluid', '纯色流体（无眼单色慢呼吸·极低占用）', 'Pure Fluid (eyeless gentle morph · ultra-light)']];
    const normOrb = v => v === 'velvet3d' ? 'velvet3d' : v === 'static' || v === 'liquid2d' ? 'static' : '';
    const TILE_PAIRS = [['themeDark', 'compact'], ['silentPower', 'audio']];
    const QM = {
      Q: '.ag-br-qs-',
      I: '!important',
      R: 'border-radius:',
      B: 'background:',
      C: 'color:',
      X: 'transition:',
      T: 'transform:',
      O: 'opacity:',
      V: 'var(--',
      F: 'display:flex;align-items:center',
      E: 'display:inline-flex;align-items:center',
      M: 'transition-duration:.001ms!important;animation-duration:.001ms!important;animation-iteration-count:1!important',
      W: 'width:',
      H: 'height:',
      P: 'padding:',
      S: 'font-size:',
      L: 'line-height:',
      D: 'display:flex;flex-direction:column;',
      A: 'position:absolute;',
      K: 'pointer-events:none',
      G: 'font-weight:',
      U: 'outline:',
      Y: 'box-shadow:',
      Z: 'overflow:hidden',
      J: '.qs-',
      N: 'data-ag-'
    };
    const QS_CSS = 'html[$Ntheme-id="borealis"]:not(#_):not(#_):not(#_){$Qscrim{position:fixed$I;inset:0$I;z-index:2147482870$I;$B#00000052$I;$O0;$K;$Xopacity .16s $Vb-eo)$I;&[data-open="true"]{$O1;pointer-events:auto}}&:not([$Nborealis-polarity="dark"],[$Ncs-theme="dark"],[$Ncs-theme-override="dark"]):is([$Nborealis-polarity="light"],[$Ncs-theme="light"],.theme-light) $Qscrim{$B#18191c24$I}#ag-br-qs-popover{--q0:#1e1e22;--qs-on:#f2f3f5;--qs-oi:#18191c;--q3:#18191cad;--q4:#27282e;--q5:#31333b;--q6:#f2f3f5;--q7:#a0a3ac;--q8:#f2f3f56b;--qsh:0 22px 54px -10px #000000b8,0 8px 22px -4px #00000075,0 0 0 1px #ffffff1c;--sp:$Vb-sp);--ez:$Vb-eo);--tc:background .18s ease,color .18s ease;--qw:calc(100% - 36px);position:fixed$I;left:10px;bottom:54px;$Wmin(296px,calc(100vw - 20px));max-$Hmin(calc(100vh - 70px),568px);z-index:2147482875$I;$Dgap:3px;$B0 0$I;border:0$I;$U0$I;$Ynone$I;visibility:hidden;$K;font-family:$Vb-fn);$Xvisibility 0s .14s;box-sizing:border-box;*{box-sizing:border-box}&[data-open="true"]{visibility:visible;pointer-events:auto;$Xvisibility 0s}$Qsheet-top,$Qsheet-mid,$Qsheet-bot{$B$Vq0)$I;border:0$I;$U0;$Y$Vqsh)$I;transform-origin:14% 100%;$O0;$Xopacity .11s $Vez),transform .12s $Vez),background .15s $Vez)}$Qsheet-top{$W100%;$R20px 20px 6px 6px;$P11px 12px;$F;gap:10px;text-align:left;$C$Vq6)$I;flex:0 0 auto;cursor:pointer;$Ttranslate3d(0,10px,0) scale(.95);&:hover{$B$Vq4)$I}&:active{$Tscale(.985);transition-duration:75ms}}$Qsheet-mid{$R6px;$P12px;$Dgap:11px;flex:0 1 auto;min-$H0;overflow-y:auto;$Ttranslate3d(0,11px,0) scale(.95)}$Qsheet-bot{$R6px 6px 20px 20px;$P4px;$F;gap:4px;flex:0 0 auto;$Ttranslate3d(0,12px,0) scale(.95)}&[data-open="true"]{$Qsheet-top,$Qsheet-mid,$Qsheet-bot{$O1;$Ttranslate3d(0,0,0) scale(1)}$Qsheet-top{$Xopacity .1s $Vez),transform .38s $Vsp),background .15s $Vez)}$Qsheet-mid{$Xopacity .1s $Vez) 18ms,transform .38s $Vsp) 28ms}$Qsheet-bot{$Xopacity .1s $Vez) 38ms,transform .38s $Vsp) 56ms}}$Qstop,$Qtile,$Qorb-btn,$Jfu{appearance:none;cursor:pointer;font-family:inherit}$Qstop,$Qslider,$Qtile,$Qorb-btn,$Jfu,$Jkb{border:0$I;$U0$I;$Ynone$I}$Qsheet-top:focus-visible,$Qstop:focus-visible,$Qtile:focus-visible,$Qorb-btn:focus-visible,$Jfu:focus-visible,$Qslider:focus-visible{$U1.5px solid $Vq6)$I;outline-offset:-1.5px$I}$Jav,$Javc,$Jaa,$Jic,$Jch{$E;justify-content:center}$Jan,$Jas,$Jtt,$Jsu,$Qorb-btn{white-space:nowrap;$Z;text-overflow:ellipsis}$Jav,$Jav-img,$Javc,$Jbd,$Qslider,$Jth,$Jdt{$R99px}$Jav,$Jbd,$Jsts,$Jaa,$Jic{flex:none}$Jav{position:relative;$W36px;$H36px;$P2px;$B$Vq4)$I;$Z;$K;&[data-has-img="1"]{$Jav-img{display:block}$Javc{display:none}}}$Jav-img{$W100%;$H100%;object-fit:cover;display:none}$Javc{$W100%;$H100%;$B$Vqs-av-bg,$Vqs-on));$C$Vqs-av-fg,$Vqs-oi));$S13px;$G640;letter-spacing:.01em}$Jai,$Jtx{flex:1;min-$W0;$Dgap:1.5px}$Jan{$S13px;$G600;$L1.4;$C$Vq6)}$Jas{$S11px;$L1.4;$C$Vq7)}$Jbd{$E;gap:3px;$S11px;$G520;$L1.35;$P4px 7px 4px 8px;$B$Vq4);$C$Vq7);white-space:nowrap}$Jsb,$Jgr{$Dgap:7px}$Jsh{$F;justify-content:space-between;gap:6px;$P0 1px;user-select:none}$Jsl{display:inline-flex;align-items:baseline;gap:4px;$S11.5px;$L1.38;$C$Vq7);white-space:nowrap}$Jsp{$C$Vq7);$O.65}$Jlv{$C$Vq6);$G580;font-variant-numeric:tabular-nums}$Jsts{$E}$Qstop{$B0 0$I;$S10.5px;$L1;$P3px;$R5px;$C$Vq7)$I;$G480;font-variant-numeric:tabular-nums;$Xcolor .14s $Vez),background .14s $Vez);&:hover{$C$Vq6)$I;$B$Vq4)$I}&[aria-current="true"]{$C$Vq6)$I;$G620}}$Jsep{$S9.5px;$C$Vq7);$O.35;user-select:none;$K}$Qslider{--r:$Vqs-ratio,.3333);position:relative;$W100%;$H28px;touch-action:none;user-select:none;cursor:pointer;$B0 0$I;&[data-dragging="true"]{$Jfl{$X$Vtc)}$Jth{$W2.6px;$H32px;$Xwidth .11s $Vez),height .11s $Vez),background .18s ease}$Jrs{$Xopacity .11s $Vez),background .18s ease}}&[data-at-max="true"]{$Jrs{$O0}$Jdt{$O0;$Ttranslate3d(0,-50%,0) scale(.4)}}}$Jfl,$Jth,$Jrs,$Jdt{$Atop:50%;$K}$Jfl{left:0;$TtranslateY(-50%);$H22px;$Wcalc(28px + $Vr) * $Vqw));$R99px 6px 6px 99px;$B$Vqs-on);$C$Vqs-oi);$F;$Z;$Xwidth .38s $Vsp),$Vtc)}$Jaa{$Aleft:6px;top:50%;$TtranslateY(-50%);$W16px;$H12px;$C$Vqs-oi)}$Jth{left:calc(34px + $Vr) * $Vqw));$W4px;$H28px;$B$Vqs-on);$Ttranslate3d(-50%,-50%,0);$Xleft .38s $Vsp),width .28s $Vsp),height .28s $Vsp),background .18s ease}$Jrs{right:0;$TtranslateY(-50%);$H10px;$Wmax(0px,calc((1 - $Vr)) * $Vqw) - 4px));$R4px 99px 99px 4px;$B$Vq4);$Xwidth .38s $Vsp),opacity .15s $Vez),background .18s ease}$Jdt{right:4px;$W4px;$H4px;$B$Vq8);$Ttranslate3d(0,-50%,0) scale(1);$Xopacity .18s $Vez),transform .26s $Vsp)}$Jrw{display:flex;align-items:stretch;gap:7px}$Qorb-row{$Dgap:6px;$P8px 9px;$R14px;$B$Vq4)}$Qorb-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;$P3px;$R99px;$B$Vq0)}$Qorb-btn{$H25px;min-$W0;$P0 5px;$R99px;$B0 0$I;$C$Vq7)$I;$S11px;$G530;$L1;$Xbackground .16s $Vez),color .16s $Vez),transform .24s $Vsp);&:hover{$B$Vq5)$I;$C$Vq6)$I}&:active{$Tscale(.95);transition-duration:75ms}&[data-active="1"],&[aria-pressed="true"]{$B$Vb-sa,$Vqs-on))$I;$C$Vb-sai,$Vqs-oi))$I;$G620}}$Qtile{position:relative;$H52px;min-$W0;$P0 11px;$F;gap:8px;$Z;text-align:left;$R14px$I;$B$Vq4)$I;$C$Vq6)$I;flex:1 1 0;$Xflex .38s $Vsp),border-radius .34s $Vsp),transform .32s $Vsp),$Vtc);&[data-flex="wide"]{flex:1.16 1 0}&[data-flex="narrow"]{flex:.88 1 0}&[data-flex="equal"]{flex:1 1 0}&[aria-pressed="false"]:hover{$B$Vq5)$I;$C$Vq6)$I}&[aria-pressed="false"]:active{$Tscale(.96);$R10px$I;transition-duration:75ms}&[aria-pressed="true"]{$R99px$I;$B$Vqs-on)$I;$C$Vqs-oi)$I;&:hover{$O.94}&:active{$Tscale(.96);$R14px$I;transition-duration:75ms}$Jil.is-o{$O0;$Tscale(.84)}$Jil.is-f{$O1;$Tscale(1)}$Jtt{$G610;font-variation-settings:"wght" 610,"wdth" 102;$C$Vqs-oi)$I}$Jsu{$C$Vq3)$I}}}$Jic{position:relative;$W18px;$H18px;$Cinherit}$Jil{$Ainset:0;$W100%;$H100%;display:block;$Xopacity .18s ease,transform .32s $Vsp);&.is-o{$O1;$Tscale(1)}&.is-f{$O0;$Tscale(.84)}}$Jtt{$S12px;$L1.4;$G500;font-variation-settings:"wght" 500,"wdth" 100;$C$Vq6)$I;$Xfont-variation-settings .32s $Vsp)}$Jsu{$S10.5px;$L1.4;$C$Vq7)$I;$Xcolor .18s ease}$Jfu{flex:1 1 auto;min-$W0;$H38px;$P0 11px;$R6px 6px 16px 16px$I;$B0 0$I;$F;justify-content:space-between;gap:8px;$C$Vq6)$I;$S12.5px;$G500;$Xbackground .15s $Vez),border-radius .28s $Vsp),transform .32s $Vsp);&:hover{$B$Vq4)$I}&:active{$Tscale(.985);$R10px$I;transition-duration:75ms}}$Jflx,$Jfrx{$E}$Jflx{gap:8px;$C$Vq6)}$Jfrx{gap:6px;$C$Vq7)}$Jkb{font-family:$Vb-mn);$S10.5px;$L1;$Hauto;min-$W0;$P3px 6px;$R6px;$B$Vq4)$I;$C$Vq7)$I}$Jch{$C$Vq7)}}&:not([$Nborealis-polarity="dark"],[$Ncs-theme="dark"],[$Ncs-theme-override="dark"]):is([$Nborealis-polarity="light"],[$Ncs-theme="light"],.theme-light) #ag-br-qs-popover{--q0:#fff;--qs-on:#1f1e1c;--qs-oi:#fff;--q3:#ffffffc2;--q4:#f0efe9;--q5:#e6e5de;--q6:#1f1e1c;--q7:#5c5953;--q8:#1f1e1c57;--qsh:0 20px 48px -10px #18191c3d,0 6px 18px -4px #18191c21,0 0 0 1px #18191c17}&:is([$Ncs-win-blur="1"],[$Nborealis-motion="off"],[$Nborealis-motion="reduced"],[$Ncs-motion="off"]){$Qscrim,#ag-br-qs-popover,#ag-br-qs-popover *{$M}}}@media (prefers-reduced-motion:reduce){html[$Ntheme-id="borealis"]:not([$Ncs-ignore-rm="1"]):not([$Nborealis-motion="full"]):not([$Nborealis-motion="ultra"]):not([$Nborealis-motion="standard"]):not([$Ncs-motion="standard"]):not([$Ncs-motion="ultra"]){$Qscrim,#ag-br-qs-popover,#ag-br-qs-popover *{$M}}}'.replace(/\$([A-Z])/g, (_, k) => QM[k]);
    const clamp = (lo, v, hi) => Math.max(lo, Math.min(hi, v)),
      isFn = v => typeof v === 'function',
      ok = fn => {
        try {
          return fn();
        } catch {
          return null;
        }
      };
    const ga = (n, k) => n?.getAttribute?.(k) ?? null,
      sa = (n, k, v) => ok(() => n?.setAttribute?.(k, String(v))),
      ra = (n, k) => ok(() => n?.removeAttribute?.(k));
    const qs = (n, s) => ok(() => n?.querySelector?.(s)) || null,
      qsa = (n, s) => ok(() => n?.querySelectorAll?.(s)) || [];
    const cl = (n, s) => ok(() => n?.closest?.(s)) || null,
      rm = n => ok(() => n?.remove?.()),
      app = (p, ...cs) => {
        for (const c of cs) if (c) p?.appendChild?.(c);
        return p;
      };
    const sp = (n, k, v) => ok(() => v == null ? n?.style?.removeProperty?.(k) : n?.style?.setProperty?.(k, v));
    let svgSeq = 0;
    const mk = (doc, tag, cls, txt, attrs) => {
      const n = doc.createElement(tag);
      if (cls) n.className = cls;
      if (txt != null) n.textContent = txt;
      if (attrs) for (const [k, v] of Object.entries(attrs)) {
        if (k === 'id') n.id = v;else if (k === 'type') n.type = v;else sa(n, k, v);
      }
      return n;
    };
    const mkSvg = (doc, tag, attrs) => {
      const n = isFn(doc.createElementNS) ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
      if (attrs) for (const [k, v] of Object.entries(attrs)) sa(n, k, v);
      return n;
    };
    const baseSvg = (doc, sz, vb, sw) => mkSvg(doc, 'svg', {
      width: sz,
      height: sz,
      viewBox: vb || '0 0 20 20',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': sw || 1.55,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    const de = d => d?.documentElement,
      txSet = (e, v) => {
        if (e) e.textContent = v;
      },
      isDead = e => e?.isConnected === false;
    const isZh = doc => String(ga(de(doc), 'data-ag-cs-lang') || de(doc)?.lang || '').toLowerCase().startsWith('zh') || /[\u4e00-\u9fff]/.test(String(qs(doc, '[data-testid="new-conversation-button"]')?.textContent || ''));
    function createTileIcon(doc, key) {
      const wrap = mk(doc, 'span', 'qs-ic', null, {
          'aria-hidden': 'true'
        }),
        o = baseSvg(doc, 18),
        f = baseSvg(doc, 18),
        F = {
          fill: 'currentColor',
          stroke: 'none'
        },
        B = {
          fill: '#000',
          stroke: 'none'
        };
      sa(o, 'class', 'qs-il is-o');
      sa(f, 'class', 'qs-il is-f');
      const s = (t, a) => mkSvg(doc, t, a),
        p = (d, a) => s('path', {
          d,
          ...a
        }),
        r = (x, y, width, height, rx, a) => s('rect', {
          x,
          y,
          width,
          height,
          rx,
          ...a
        }),
        l = (x1, y1, x2, y2, a) => s('line', {
          x1,
          y1,
          x2,
          y2,
          ...a
        });
      const maskDef = (pfx, ...kids) => {
        const id = `ag-br-qs-${pfx}-${++svgSeq}`;
        return [id, app(s('defs'), app(s('mask', {
          id
        }), r(0, 0, 20, 20, 0, {
          fill: '#fff',
          stroke: 'none'
        }), ...kids))];
      };
      if (key === 'themeDark') {
        app(o, s('circle', {
          cx: 10,
          cy: 10,
          r: 3.3
        }));
        for (const c of [[10, 2.4, 10, 4.1], [10, 15.9, 10, 17.6], [2.4, 10, 4.1, 10], [15.9, 10, 17.6, 10], [4.65, 4.65, 5.85, 5.85], [14.15, 14.15, 15.35, 15.35], [15.35, 4.65, 14.15, 5.85], [5.85, 14.15, 4.65, 15.35]]) app(o, l(...c));
        app(f, p('M15.85 12.25A6.1 6.1 0 0 1 7.75 4.15A6.55 6.55 0 1 0 15.85 12.25Z', F));
      } else if (key === 'compact') {
        for (const [y, wo, wf] of [[3.6, 13.8, 14.4], [8.45, 13.8, 14.4], [13.3, 10.2, 10.8]]) {
          app(o, r(3.1, y, wo, 3.1, 1.4));
          app(f, r(2.8, y, wf, 3.1, 1.55, F));
        }
      } else if (key === 'silentPower') {
        app(o, r(2.4, 5.3, 13.4, 9.4, 2.4), l(17.7, 8.35, 17.7, 11.65), p('M6.5 11.75C6.5 9.15 8.65 7.95 11.55 8.15C11.3 10.85 9.65 12.1 6.5 11.75Z', {
          'stroke-width': 1.35
        }));
        const [id, df] = maskDef('e', p('M6.1 12.15C6.1 9.05 8.55 7.6 12 7.85C11.75 11.05 9.75 12.55 6.1 12.15Z', B), p('M5.4 12.6L8.7 9.9', {
          fill: 'none',
          stroke: '#000',
          'stroke-width': 1.35
        }));
        app(f, df, r(2, 4.9, 14.2, 10.2, 2.8, {
          ...F,
          mask: `url(#${id})`
        }), r(16.9, 7.9, 1.75, 4.2, 0.85, F));
      } else {
        app(o, p('M9.6 4.7L6.2 7.6H3.6a.9.9 0 0 0-.9.9v3a.9.9 0 0 0 .9.9h2.6l3.4 2.9a.7.7 0 0 0 1.15-.54V5.24a.7.7 0 0 0-1.15-.54Z'), l(13.2, 8, 17, 11.8), l(17, 8, 13.2, 11.8));
        app(f, p('M9.6 4.7L6.2 7.6H3.6a.9.9 0 0 0-.9.9v3a.9.9 0 0 0 .9.9h2.6l3.4 2.9a.7.7 0 0 0 1.15-.54V5.24a.7.7 0 0 0-1.15-.54Z', F), p('M13.2 7.5a3.7 3.7 0 0 1 0 5'), p('M15.4 5.4a6.6 6.6 0 0 1 0 9.2'));
      }
      return app(wrap, o, f);
    }
    const createAaSvg = doc => app(mkSvg(doc, 'svg', {
      width: 16,
      height: 12,
      viewBox: '0 0 20 14',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.65,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    }), mkSvg(doc, 'path', {
      d: 'M2.3 11.5L5.9 2.5L9.5 11.5'
    }), mkSvg(doc, 'line', {
      x1: 3.55,
      y1: 8.65,
      x2: 8.25,
      y2: 8.65
    }), mkSvg(doc, 'path', {
      d: 'M12.35 6.35C13 5.45 14.15 5.15 15.25 5.45C16.25 5.72 16.85 6.45 16.85 7.5V11.5'
    }), mkSvg(doc, 'path', {
      d: 'M16.85 8.45C15.9 7.95 14.15 7.95 13.05 8.48C12.05 8.95 11.85 10.2 12.55 10.98C13.25 11.75 15.2 11.72 16.85 10.35'
    }));
    const createGearSvg = doc => ok(() => root.__agPrismBorealisKitEngine?.iconSettings?.(15)) || app(baseSvg(doc, 15, '0 0 24 24', 1.7), mkSvg(doc, 'circle', {
      cx: 12,
      cy: 12,
      r: 3.2
    }), mkSvg(doc, 'circle', {
      cx: 12,
      cy: 12,
      r: 8.5,
      'stroke-dasharray': '3.5 3.2'
    }));
    const lsG = k => ok(() => root.localStorage?.getItem?.(k)),
      lsS = (k, v) => ok(() => root.localStorage?.setItem?.(k, String(v))),
      prs = (n, on) => {
        sa(n, 'data-active', on ? '1' : '0');
        sa(n, 'aria-pressed', on ? 'true' : 'false');
      };
    const readSavedScale = () => {
      const n = Number(lsG(SCALE_KEY));
      return SCALES.includes(n) ? n : 100;
    };
    const normMot = v => v === 'off' || v === 'reduced' ? 'off' : v === 'subtle' ? 'subtle' : v === 'standard' ? 'standard' : v === 'ultra' || v === 'full' ? 'ultra' : '';
    const remMot = m => {
      if (m === 'ultra' || m === 'standard' || m === 'subtle') {
        root.__agBrLastMotion = m;
        lsS(MOTION_KEY, m);
      }
    };
    const recallMot = () => normMot(root.__agBrLastMotion) || normMot(lsG(MOTION_KEY)) || 'ultra';
    const emitEv = (n, d) => isFn(root.dispatchEvent) && ok(() => {
      const E = root.CustomEvent || root.Event;
      if (isFn(E)) root.dispatchEvent(new E(n, {
        detail: d
      }));
    });
    const emitMot = (m, prev) => emitEv('ag-br:motion-change', {
      motionLevel: m,
      prevLevel: prev
    });
    const emitAud = on => emitEv('ag-br:audio-change', {
      enabled: Boolean(on)
    });
    const emitOrb = m => emitEv('ag-br:orb-mode-change', {
      orbMode: m
    });
    return {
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
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

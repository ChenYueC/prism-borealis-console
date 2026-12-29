(function (host) {
  "use strict";

  const units = host.__agPrismBorealisModules || (host.__agPrismBorealisModules = {});
  units.createPrismSurfacesUnit = function ({
    PP
  }) {
    const {
      k: PK_S,
      l: PL_S,
      d: PD_S,
      o: OV_K_S,
      m: OV_M
    } = JSON.parse('{"k":"sh,cv,sf,wl,hi,hv,hf,pk,sa,i1,i2,i3,ac,sg,oi,am,ms,cr,cs,ri,rt,s1,s2,bt,pb,pi,sc,as,ss,ob,pa","l":"f1ece6 f8f5f0 fff eee8e0 ebe4dc e6ddd3 888a9218 fff f3e2d3 241d19 584c44 786b61 c25e28 249a64 2b7a56 d98218 d982181f d93846 d938461a 5a5e69 18191c1f 6d727e aeb3bf 18191c16 f4e7da 8a4319 12162057 c25e281c 249a641c 249a6416 c25e2829","d":"101318 171b22 1f242e 141820 282f3c 252c38 ffffff11 282f3c 1c2d3d f0f4f8 9ba8b8 7b8899 4fc3e8 52c48a 7cc9a0 e3a74f e3a74f26 ec8a94 ec8a9424 a0a3ac f2f3f526 979ca8 5d616c ffffff17 1b2a38 9ee0f8 08090c9e 4fc3e826 52c48a24 52c48a1a 4fc3e833","o":"sh,cv,sf,wl,hi,hv,sa,i1,i2,i3,ac,pb,pi","m":{"1p":"eaf1ee f4f8f6 fff e6efeb e1ebe7 dbe7e2 d9efe7 162420 465b54 657a72 1d836b dff2eb 115e4b","1l":"efecf6 f7f5fb fff ece7f5 e7e2f2 e2dbf0 e8dff9 201a2e 534968 736889 7350c4 ede5fa 58369e","1d":"ebf0f5 f4f7fa fff e6edf4 e1e9f2 dbe5f0 dceaf6 15202b 47586b 66788c 2b76a8 e2eef8 1a5276","0t":"151211 1c1816 25201d 191513 302925 2c2522 35251c f5efea aea29a 8a7e76 e6915c 31231b f5b88f","0p":"101514 161d1b 1e2724 131a18 27332f 242f2b 1a302a edf5f2 9cb0a9 788e86 5ec4a6 192c27 9be2cd","0l":"131118 1a1721 231f2c 17141d 2e293a 2a2535 2b2240 f2eff9 a49cb7 827a96 a98ef5 27203a cbb8ff"}}');
    const PK = PK_S.split(','),
      PL = PL_S.split(' '),
      PD = PD_S.split(' '),
      OV_K = OV_K_S.split(','),
      MK = {
        porcelain: 'p',
        lilac_mint: 'l',
        deep_night: 'd',
        terracotta: 't'
      },
      FN_S = '"Google Sans Flex","Google Sans","Inter","Noto Sans SC","PingFang SC","Microsoft YaHei UI",sans-serif';
    const pal = (L, pr) => {
      const g = a => L ? `rgba(22,26,36,${a})` : `rgba(0,0,0,${a})`,
        v = L ? PL : PD,
        o = {};
      for (let i = 0; i < PK.length; i += 1) o[PK[i]] = `#${v[i]}`;
      const ov = OV_M[`${L ? 1 : 0}${MK[pr] || ''}`];
      if (ov) {
        const vs = ov.split(' ');
        for (let i = 0; i < OV_K.length; i += 1) o[OV_K[i]] = `#${vs[i]}`;
        o.as = o.ac + (L ? '1c' : '26');
        o.pa = o.ac + (L ? '29' : '33');
        if (!L) o.pk = o.hi;
      }
      const r = a => L ? `,0 0 0 1px ${g(a)}` : '';
      const at = L ? '#a45b08' : o.am,
        ci = L ? '#c42b3a' : o.cr;
      return Object.assign(o, {
        at,
        ci,
        ai: L && pr === 'terracotta' ? '#b3511d' : o.ac,
        qf: pr === 'terracotta' ? ci : at,
        cb: L ? o.sh : o.cv,
        cp: L ? o.cv : o.sf,
        tr: L ? o.hi : o.sf,
        k3: L ? `0 20px 46px -12px ${g(.17)},0 4px 14px -2px ${g(.08)}` : `0 22px 50px -12px ${g(.64)},0 5px 14px -2px ${g(.34)}`,
        is: L ? '0 2px 12px -4px #18191c11,0 1px 3px #18191c09' : '0 2px 10px #0000003d,0 1px 2px #00000029',
        e1: L ? '0 4px 14px -4px #161a2418,0 1px 3px #161a240e' : '0 6px 18px -6px #0000006b,0 2px 5px -1px #0000003d',
        e2: `0 14px 36px -10px ${g(L ? .145 : .52)},0 3px 10px -2px ${g(L ? .075 : .28)}${r(.035)}`,
        e3: `0 22px 50px -12px ${g(L ? .195 : .64)},0 5px 14px -2px ${g(L ? .095 : .34)}${r(.045)}`
      });
    };
    const mkD = s => Object.fromEntries(s.split('|').map(x => [x[0], x.slice(1).replace(/~/g, '!important')])),
      M = mkD('!~|dborder:0~;|nbox-shadow:none~;|fbackdrop-filter:none~;-webkit-backdrop-filter:none~;|qborder-radius:999px~;|zborder-radius:10px~;|yborder-radius:16px~;|vbackground:transparent~;|xdisplay:inline-flex~;align-items:center~;|lcubic-bezier(0.22,1,0.36,1)|jfont-weight:|aanimation:|gease-in-out infinite|bbackground:|rborder-radius:|sbox-shadow:|ccolor:|ttransparent|ppadding:|mmargin:|oopacity:|wwidth:|hheight:|ktransition:|etransform:|Ndisplay:none~|D.dock-|P.prism-|S.swiss-|E.ag-pe-|V.pvl-|Q.pv-|G.ag-pcg-|H:not([hidden])|K#context-card|Udata-pvl="1"|X[aria-expanded="true"]|Y[aria-pressed="true"]|Z[aria-selected="true"]|Rdata-pe-state="running"|Aag-br-pe-|Cdata-ag-cs-|Ldata-theme="light"|Fposition:relative~;|Ooverflow:hidden~;|Idata-layer-slice="|J[data-warn="|Tis-active|u[data-card="context"]|idisplay:flex~;flex-direction:column~;|B#context-card:not(#_):not(#_)|Mpointer-events:none~;|Wmin(302px,calc(100vw - 24px))|0.bar[data-br-bar="1"]:not(#_)|1data-br-tone|2data-br-ctx-level|3data-br-vis|4data-br-fold|5[data-ag-pulse-vial-mode]|6var(--used-angle,var(--capsule-fill,12%))|7.pvl-leg-dots .pvl-ld:nth-child(3) i|8.prism-fold.swiss-drawer|9:host([data-theme="light"])');
    const TM = mkD(';~;|afont-size:|bline-height:|cletter-spacing:|dmin-width:0~;min-height:0~;|ecalc(100vw - 24px)|f[data-card="cache"]|g[data-card="speed"]|h[data-card="ttft"]|ibackground-color .16s ease,color .16s ease|jposition:absolute~;|kcontent:""~;|lborder-radius:14px~;|mflex:none~;|n:hover|ooverflow:visible~;|pmin-height:|qmargin-top:|rmargin-left:|smargin-right:|tgap:|uleft:|vright:|wbottom:|xtop:|yauto~;|znone~;|A:not(#_):not(#_)|B:focus-visible|Cdata-pace-trend=|Doutline:0~;|Eprefers-reduced-motion:reduce|Fvar(--br-|Gdisplay:inline-block~;|Hdisplay:block~;|Ipointer-events:auto|Jdata-pe-has-draft="1"|K::before|L::after|Mscrollbar|Ntransform-origin:'),
      imp = (p, s) => s.replace(/~([;a-zA-Z])|\$([!a-zA-Z0-9])|\^([a-z0-9]{2})|\?([a-z0-9]{2})/g, (_, t, a, b, c) => t ? TM[t] : a ? M[a] : b ? `${p[b]}!important` : p[c]),
      vars = (p, s, pr = '--') => s.split('|').map(e => {
        const i = e.indexOf(':'),
          k = e.slice(0, i),
          v = e.slice(i + 1);
        return `${pr}${k}:${p[v] ?? v}!important;`;
      }).join('');
    function mkPulse(L, pr) {
      const p = pal(L, pr),
        mv = ':is($Qqs,.bar>.chip){$k~z}';
      return imp(p, `:host,:host([data-pv-light="1"]){${vars(p, 'ch:i2|mu:i3|f:i1|lb:i2|card:sf|bg:sf|cd:sf|ce:sf|c:sf|ct:cb|t:tr|b:$t|d:$t|sp:$t|ac:ac|em:ai|pv-tint:ri|g0:ac|wn:at|er:ci|ok:oi|s:k3|sh:k3|bf:none|br-ri:ri|br-ct:i1|br-s2:s2')}--ui:${FN_S}~;font-family:${FN_S}~;font-variant-numeric:tabular-nums~;max-width:100%~;min-width:0$!}` + ':host([$2="warn"]){--pv-tint:^am;--g0:^am;--br-ri:^am;--br-ct:^at;--br-s2:^am}:host([$2="crit"]){--pv-tint:^cr;--g0:^cr;--br-ri:^cr;--br-ct:^ci;--br-s2:^cr}$0{$xflex-wrap:nowrap~;~t2px~;min-width:0~;max-width:100%~;&[data-br-folded="1"]~K{~k~G$w4px~;$h4px~;$q$b^i3;$o.4~;~s4px~;~m$M}>.chip$H{$x~m$w~ymin-width:0~;max-width:~z$h26px~;$p0 6px~;~t4px~;$m0~;$d$q$v$n$f$c^i2;~a11.5px~;~b1.45~;$j500~;~c-.005em~;$o1~;$e~z~I~;~o$k~i~;>*:not(#context-ring){~omax-width:~z}strong{$j580~;$cinherit~;text-shadow:none$!}:is([data-i18n],.br-cl,.br-tk){$o.78~;$j480$!}.br-tk{$c^i3;~s2px$!}&:is(~n,~B,$X){$b^hv;$c^i1;$n}&[$1="warn"]{$c^at}&[$1="crit"]{$b^cs;$c^ci;$d$n}}>.chip~K{content:~z$N}>.chip[$3="1"]:not([data-br-first="1"]){$F~r7px~;&~K{~k~H~j~u-5px~;~x50%~;$w3px~;$h3px~;$q$b^i3;$o.44~;$etranslateY(-50%)~;$M}}>~g[data-br-live="1"] #tps{$c^ai;$kcolor .24s ease$!}>~g[data-br-sp="1"] #tps~L{content:"/s";~a10.5px;$j500;$o.72;~r.5px}>:is(.dot,.chip[$4="1"]),>.chip>*:is(.rounds,.sub-badge,.context-label,$Qcb,svg),>~g>span:last-child,>~f>:is(.cache-total,.dim),>~f[data-br-cl="1"] [data-i18n="cache"],>~f[data-br-fold-tok="1"] .br-tk,>~f[data-br-hc="1"]>:is(.br-cl,[data-i18n="cache"],#cache-rate),>~h[data-br-ttft="1"] :is([data-i18n="ttft"],#ttft-val){$N}>$u #context-percent{display:inline~;$o1~;$e~z$m0~;$p0$!}>$u .route-mm$H{$x$o1~;$e~z$p0 3px~;~r2px~;~I$!}>$u #context-ring{~G$F$w13px~;$h13px~;~m$r50%~;$O$n$a~z$e~z$bconic-gradient(~Fri) $6,?rt 0)~;&~L{~k~jinset:2.4px~;$w~y$h~y$r50%~;$b^sf;$n}}>$u:is(~n,~B,$X) #context-ring~L{$b^hv}}:host([$2="crit"]) $0>$u #context-ring~L{$b^cs}:is(.card,#usage-dashboard,.ud-card,$Vleg-tip)~A{$b^sf;$f$d~D$r20px~;$s^k3;$c^i1;transition:opacity .12s ease,transform .12s ease$!}.card~A :is(section,div,dl,dt,dd,button,span,p,ul,li,a){$d~D}.card:not($K)~A :is(section,div,dl,dt,dd,button,span,p,ul,li,a){$n}#speed-card~A{$p14px 15px 15px~;$wmin(286px,~e)~;~d}$B,$B$5,$B[$U],$B[$U]$5{$w$W~;$p14px 15px 15px~;~d}$B{$Qrail,$Qbtn{$N}$Qacts{$x~t5px$!}$Vdeck{$i~t10px~;$m0$!}$Vblk{~t8px~;~l&[data-sep="1"]{$p0~;~l}&[data-pvl-drag="1"]{$b^sf;$s^k3;$y$p10px 12px~;$m-10px -12px$!}}$Vpct{~a22px~;~b1.05~;$j650~;~c-.03em~;$c~Fct)~;&$J1"]{$c^at}&$J2"]{$c^ci}}$Vsub,$Vtok{$c^i2}$Vmodel{$c^i2;$Vmdot{$b^ac}&[data-mismatch="1"]{$Vmdot{$b^am}$Vmtxt{$c^at}}}$Vmbadge,.route-mm{$b^ms;$c^at;$r6px$!}$Vkpis{display:flex~;~t6px~;$v$r0~;~o$n}$Vkpi{$b^cb;$r12px~;$p9px 11px~;~t3px~;$n&[data-pvl-kpi="cache"]~n{$b^hv}&$J1"]{$b^ms;$Vkv{$c^at}}&$J2"]{$b^cs;$Vkv{$c^ci}}}$Vkl{$c^i2;~a10.5px$!}$Vkv{$c^i1;~a13.5px~;$j620~;small{$c^i2}}$Qqt,$Gsec{$b^cb;~l$p10px 12px~;$m0~;$n}$Gsec{~q10px~;$c^i2;$Glbl{$c^i1;$j600$!}$Gst{$b^cp;$c^i2;$r7px~;$n}$Gbtn{$q$c^i2;$n&~n{$b^hv;$c^i1}}$Gact-btn{$c^i1;$j560~;&~n:not(:disabled){$b^hv}}}$Qqtabs,$Qpace,$Gseg,$Gact-btn{$b^cp;$q$n}$Qqtabs{$p2px~;:is(button,$Qqtab){$q$v$c^i2;$n&:is($Y,$Z,[data-active="1"],.$T){$b^pk;$c^i1;$s^e1;$j600$!}}}$Gseg{$p3px~;~t2px~;$Y{$b^pk;$c^i1;$s^e1;$j600$!}}.track,$Qtrk{$h8px~;$p0~;$b^cb;$q$O$n$a~z}$Qth{$b^i3;$o.5~;$n}$Qseg{background-image:~z$n&[$I0"]{$b^ac}&[$I1"]{$b^s1}&[$I2"]{$b~Fs2)$!}}$Vleg-dots $Vld:nth-child(1) i{$b^ac}$Vleg-dots $Vld:nth-child(2) i{$b^s1}$7{$b~Fs2)$!}$Qbw$J1"] $Qseg[$I2"]{$b^am}$Qbw$J2"] $Qseg[$I2"]{$b^cr}$Qqrow{$Qqlbl{$c^i2;~a10.5px~;$j500$!}$Qqval{$c^i1;~a10.5px~;$j560$!}$Qqbar{$F$h7px~;$b^tr;$q~o$n$Qqs{$h100%~;$b^ac;$q$n$kwidth .32s $l$!}$Qqmark{~j~x-2px~;~w-2px~;$w2px~;~r-1px~;$d$q$b^i1;$s0 0 0 1.25px ^cb;$o1~;$Mz-index:3~;&[~C"slow"]{$b^i2}&[~C"fast"]{$b^qf}}}&$J1"]{$Qqbar{$b^ms;$Qqmark[~C"fast"]{$b^ci}}$Qqs{$b^am}}&$J2"]{$Qqbar{$b^cs;$Qqmark[~C"fast"]{$b^i1}}$Qqs{$b^cr}}}.track>i{$b^ac;$q$n}$Qpace{$c^i2}$Qpace[data-pace="ok"],$Gst[data-tone="ok"]{$b^ob;$c^oi}$Qpace[data-pace="tight"],$Gst[data-tone="warn"]{$b^ms;$c^at}$Qpace[data-pace="low"],$Gst[data-tone="err"]{$b^cs;$c^ci}$Qqtask{$b^cp;$z$p5px 10px~;$c^i2;$n}#context-note{$c^i3;~q8px$!}}.card .heading{$m0 0 10px~;$p0~;~a12px~;$j600~;$c^i1;$d}:is($Vgear-btn,$Qcmp,.ud-tab){$xjustify-content:center~;$h24px~;$b^cb;$d~D$q$c^i2;$n$a~z$k~i$!}$Vgear-btn{$w24px~;$p0$!}:is($Vgear-btn,.ud-tab)~n,.ud-tab$Z{$b^hv;$c^i1}$Qcmp{$p0 9px~;$b^ms;$c^at;&~n{$b^hv;$c^i1}}:is(#speed-card,$K:not([$U]))~A dl{$b^cb;$d~D~l$p10px 12px~;$m0~;~t7px 12px~;$n:is(div,dt,dd){$d~D$n}dt{$c^i2;$o1~;$j500$!}dd{$c^i1;$j600~;&$J1"]{$c^at}&$J2"]{$c^ci}}}' + `:host([data-pv-motion="off"]) ${mv}@media (~E){:host(:not([data-pv-ignore-rm="1"])) ${mv}}[hidden],:is(.card,$K,#speed-card,.chip)[hidden]{$N}`);
    }
    function mkPe(L, pr) {
      const p = pal(L, pr),
        Z = ':is($Eear,.$Astar,.$As1,.$As2)',
        D0 = (w, s) => `:host([data-pe-dock="${w}"]) ${s},$Eroot[data-pe-dock="${w}"] ${s}`,
        R = s => D0('right', s),
        T0 = s => D0('top', s);
      const mapE = xs => xs.map(x => `${x} ${Z},${x} $Eear::before`).join(',');
      const pOff = mapE(['data-ag-borealis-motion="off"', '$Cmotion="off"', '$Cperf-mode="performance"'].map(a => `:host-context(html[${a}])`));
      const pPau = mapE([`:host([${PP}="1"])`, ':host-context(html[$Cwin-blur="1"])', `$Eroot[${PP}="1"]`]);
      const rm = ':host-context(html:not([$Cignore-rm="1"]):not([data-ag-borealis-motion="full"]):not([$Cmotion="standard"]):not([$Cmotion="ultra"]))';
      return imp(p, '@keyframes agBrPeBreath{0%,100%{$escale(1);$r999px}50%{$escale(1.045);$r14px}}@keyframes agBrPeMorph{0%,100%{$r17px 14px 17px 14px;$escale(1)}50%{$r12px 17px 12px 17px;$escale(1.07)}}@keyframes agBrPeRing{0%,100%{$escale(.96);$o.48}50%{$escale(1.16);$o.9}}@keyframes agBrPeSpin{0%{$erotate(0deg) scale(1)}50%{$erotate(180deg) scale(.92)}100%{$erotate(360deg) scale(1)}}@keyframes agBrPeTwinkle{0%,100%{$o.45;$escale(.84)}50%{$o1;$escale(1.22)}}' + `:host,:host([data-pe-theme]),$Eroot,$Eroot[data-pe-theme]{${vars(p, 'bg:sf|bg2:hi|sfc:sf|sheen:none|hov:hv|sel:wl|bdr:$t|bds:$t|bdh:$t|crs:$t|shd:e2|csh:e1|txt:i1|sec:i2|mut:i3', '--ag-prism-pe-')}}${R('$Eear-wrap')}{~ucalc(100% + 6px)~;~w14px~;$p0~;~t6px$!}${R('$Emenu')}{~ucalc(100% + 46px)}${R('$Eear')}{$F~o$w34px~;$h34px~;~p34px~;$p0~;$d$q$b^sf;$s^is;$c^i3;$o.84~;$ktransform .28s $l,border-radius .28s $l,background-color .18s,color .18s,box-shadow .22s,opacity .18s$!}` + '$Eear~K{~k~jinset:-2px~;$rinherit~;$b^pa;$o0~;$Mz-index:-1~;$escale(.86);$kopacity .2s,transform .28s $l$!}' + `${R('$Eear[~J][data-pe-state="idle"]')}{$o1~;$b^pb;$c^pi;$s^e1;$aagBrPeBreath 3.6s $g$!}${R('$Eear:is(~n,~B,$X)')}{$o1~;$b^pb;$c^pi;$r13px~;$s^e2;$etranslate3d(2px,-1px,0) scale(1.07)~;$a~z}` + '$Eear:is(~n,~B,$X)~K{$o.72~;$escale(1.04)$!}' + `${R('$Eear:active')}{$etranslate3d(1px,0,0) scale(.94)~;$r16px~;transition-duration:80ms$!}${R('$Eear[$R]')}{$o1~;$b^pb;$c^pi;$s^e2;$aagBrPeMorph 1.8s $g$!}$Eear[$R]~K{$o.78~;$aagBrPeRing 1.8s $g$!}${T0('$Eear')}{$F$h28px~;$p0 11px~;$d$q$b^sf;$s^e1;$c^i2;$o.94$!}${T0('$Eear:is(~n,[~J],[$R])')}{$b^pb;$c^pi;$o1$!}$Eundo{$d$q$b^sf;$s^e1;$c^i2}` + '.$Astar{$w17px~;$h17px~;fill:currentColor~;stroke:~z~H~m~o$a~z}.$As1{~N10px 10px;$ktransform .3s $l}.$As2{~N15.8px 4.6px;$o.58;$ktransform .34s $l,opacity .2s}$Eear~n .$As1{$erotate(14deg) scale(1.06)}$Eear~n .$As2{$escale(1.24) rotate(-18deg);$o1}$Eear[$R] .$As1{$aagBrPeSpin 2.2s cubic-bezier(.45,0,.55,1) infinite$!}$Eear[$R] .$As2{$aagBrPeTwinkle 1.1s $g~;$o1$!}$Emenu,$Epanel,$Etoast{$d~D$b^sf;$f$s^e2;$c^i1}$Emenu,$Epanel{$y}$Emi{$z$d}$Esep{$o.12$!}$Esw{$d$b^hi}$Esw~L{$b^sf;$s0 1px 2px #00000038$!}$Emi[data-on="1"] $Esw{$b^i1}$Emi[data-on="1"] $Esw~L{$b^cv}$Epreview,$Ebtn,$Enotice{$d$b^wl;$z$c^i1}$Eerr{$d$b^cs;$c^cr;$z}$Epri{$d$q$b^i1;$c^sf;$j600$!}' + `@media (max-width:1080px){${R('$Eear-wrap')}{~u~y~v10px~;~x-38px~;~w~y}${R('$Emenu')}{~u~y~v0~;~wcalc(100% + 44px)$!}${R('$Eundo')}{~u~y~vcalc(100% + 6px)~;~x5px$!}}${pPau}{animation-play-state:paused$!}${pOff}{$a~z$k~z}@media (~E){${rm} ${Z},${rm} $Eear~K{$a~z$k~z}}`);
    }
    const DK_V = 'sh,cv,sf,wl,hi,hv,hf,pk,sa,i1,i2,i3,ac,as,sg,ss,am,ms,rt,sc,is,e1,e2,e3'.split(','),
      DK_R = Object.fromEntries(DK_V.map(k => [k, `var(--br-${k})`])),
      defBr = p => DK_V.map(k => `--br-${k}:${p[k]};`).join('');
    function mkDock(L, pr) {
      const pD = pal(!1, pr),
        pL = pal(!0, pr),
        v = DK_R;
      const vs = `--font-sans:${FN_S}~;--font-mono:"Google Sans Code","JetBrains Mono","Cascadia Code",ui-monospace,SFMono-Regular,"PingFang SC","Microsoft YaHei UI","Noto Sans SC",monospace~;` + vars(v, 'shell:sh|canvas:cv|stage:wl|stage-inner:sf|stage-bar:sh|notice:sf|seam:$t|baseline:#80869638|tick:#80869647|tick-major:#80869685|cursor:i1|qpill:hv|qpill-hover:hf|signal-off:i3', '--swiss-') + vars(v, 'surf:sf|surf-bd:$t|surf-in:wl|sep:#8086961c|trk:wl|trk-bd:$t|thmb:pk|thmb-bd:$t|thmb-sh:e1|seg-ink:i2', '--sw-') + vars(v, 'rail-bg:sh|dock-bg:cv|dock-solid:cv|group-bg:sf|group-hover:hv|recessed:wl|recessed-focus:hi|mod-card-bg:sf|ink-primary:i1|ink-secondary:i2|ink-muted:i3|seg-active-bg:pk|seg-active-ink:i1|seg-active-shadow:e1|switch-track:hi|switch-track-on:i1|switch-thumb:sf|switch-thumb-on:cv|btn-primary-bg:i1|btn-primary-bg-hover:i2|btn-primary-border:$t|btn-primary-ink:sf|rail-active-bg:sa|rail-blade:i1|accent:ac|accent-soft:as|accent-edge:$t|ok:sg|ok-soft:ss|warn:am|warn-soft:ms|hairline:$t|hairline-strong:$t|sheen-opacity:0|prism-top-sheen:none|dock-blur:none|dock-shadow:e3|radius-group:16px|radius-control:10px');
      const DS = s => `[data-dock-section="${s}"]`,
        B0 = '.is-ok,.is-warn,.is-danger',
        MB = `:where(:not(${B0}))`,
        EX = `${DS('dlc-extras')}>$Ddlc-node`,
        th = (t, p) => `:host([data-theme="${t}"]),:host([data-theme="${t}"][data-dark-tone]){color-scheme:${t}!important;${defBr(p)}}`;
      return `:host,:host([data-dark-tone]){color-scheme:${L ? 'light' : 'dark'}!important;${defBr(L ? pL : pD)}${imp(v, vs)}}${th('dark', pD)}${th('light', pL)}` + imp(v, ':host-context(html.ag-th-sw) :is($Pdock,$Dmain,$Dhead,$Drail,$Dsearch-wrap,$Dgroup,$Dcard,$Ddlc-node,.pd-theme-ext-slot,.btn-primary,.btn-subtle,.rail-btn,.head-btn){$k~z}$Pdock{$b^cv;$f$dborder-top-left-radius:20px~;$s^e3}$Pdock~K,.rail-btn.$T~K,$Srail-needle-fly,$Dsubtab-btn.$T~L,$Sflip-line{$N}$Dhead{$b^sh;$d$p12px 16px 10px$!}.head-btn{$r9px~;$c^i2}$Dsearch-wrap{$h30px~;$p0 10px~;$d$z$b^sf;$s^is}$Drail{$b^sh;$d$p12px 6px 10px$!}.rail-btn{$w36px~;$h36px~;$r11px~;$m0 auto~;$c^i2}:is(.head-btn,.rail-btn,$8>$Pfold-summary)~n{$b^hv;$c^i1}.rail-btn.$T,$9 .rail-btn.$T{$b^sa;$c^i1;$s^is}$Dmain{$b^cv;~M-width:thin~;~M-color:?rt $t$!}$Dmain::-webkit-~M{$w5px~;$h5px$!}$Dmain::-webkit-~M-track{$v}$Dmain::-webkit-~M-thumb{$b^rt;$q}$Dmain::-webkit-~M-thumb~n{$b^i3}button:focus:not(~B),summary:focus:not(~B){~D}:is($Dgroup,$Pgroup,$Dcard,$Pcard,$Dprofile-card,$Dprofile-item,$Dmod-card,$Dguide-card,$Dshortcut-row,$Dmodal,$Dmodal-card,$Dtoast,$Dsearch-card,$Dmodified-row,$Dbridge-migrated,$Dbridge-ready,$Dbridge-fallback),$Dtab-ai $Dsubblock{$b^sf;$d$y$s^is}' + `$Dtab-ai $Dcard,$Dtab-system :is(${'modules-standalone,modules-suite,modules-beta,dlc-extras'.split(',').map(DS).join(',')}){$v$d$n$r0$!}` + '$8,$Dgroup+$8{$d~q8px$!}$8>$Pfold-body{$m8px 16px 6px~;$b^sf;$d$y$s^is}$8>$Pfold-summary{$m0 16px~;$p11px 14px~;$r12px~;$b^sf;$s^is;$c^i2}$Dsubtabs{$d$p8px 16px 4px~;~t4px$!}$Dsubtab-btn{$q$p6px 10px~;$c^i2}$Dsubtab-btn.$T,$9 $Dsubtab-btn.$T{$b^pk;$c^i1;$s^e1}:is(.seg-group,$Pseg,$Dsegment,$Dzoom-bar){$b^wl;$d$q$p3px~;$n}:is(.seg-btn,$Pseg-btn,$Dseg-btn,$Dzoom-btn){$d$q}:is(.seg-btn.$T,$Pseg-btn.$T,$Pseg-btn[data-active="1"],$Pseg-btn$Y,$Dseg-btn.$T,$Dzoom-val,$Sflip-thumb){$b^pk;$d$q$s^e1;$c^i1}' + `:is($Pselect,$Pinput,$Dinput,$Dtextarea){background-color:^wl;$d$z$n$c^i1}:is(.btn-subtle,$Dbtn,$Pbtn-ghost,$Dbadge-subtle,$Dbadge-key),$Dbadge${MB},.micro-badge:where(:not(${B0},$Dtag-medium,$Dtag-light)){$b^wl;$d$q$n$c^i1}:is(.micro-badge,$Dbadge):is(${B0},$Dtag-medium,$Dtag-light){$d$q$n}$Ddlc-node{$b^wl;$d$r12px~;$n$c^i1}$Ddlc-node .btn-subtle{$b^sf;$s^is}$Ddlc-node .btn-subtle~n{$b^hv}$Ddlc-node .btn-danger-quiet{$d$q$n}$Ddlc-node .micro-badge${MB}{$b^sf;$c^i2}${EX}{$b^sf;$y$s^is}${EX} :is(.btn-subtle,.micro-badge${MB}){$b^wl;$n}${EX} .btn-subtle~n{$b^hv}` + ':is(.btn-primary,$Dbtn-primary,$Pbtn-accent){$b^i1;$c^sf;$d$q$n}:is($Pswitch,$Dswitch){$d$n$q}:is($Sspecimen,$Stype-plate,.wp-current-strip$Sviewfinder){$b^wl;$d$y$n}$Sspec-ide{$b^sf;$d$z$s^e1}$Sspec-side,$Sspec-comp,$Sspec-user,$Sstatus-bar,$Dfooter-note,$Dfooter-quiet,$Pquiet-strip{$d}$Dmod-dlc-tree{$d~r0~;padding-left:0$!}.wp-strip-meta$Svf-hud,$9 .wp-strip-meta$Svf-hud,:host([$L][data-dark-tone="host"]) .wp-strip-meta$Svf-hud{~u8px~;~v8px~;~w8px~;$d$z$b^sf;$f$s^e1}.rail-tooltip{$b^sf;$d$z$s^e2;$c^i1}$Dmodal-backdrop{$b^sc;$f}');
    }
    const cCache = {},
      getCss = (L, pr) => {
        const p = MK[pr] ? pr : L ? 'terracotta' : 'deep_night',
          k = `${L ? 'light' : 'dark'}:${p}`;
        return cCache[k] || (cCache[k] = {
          pulse: mkPulse(L, p),
          pe: mkPe(L, p),
          dock: mkDock(L, p)
        });
      };
    return {
      cCache,
      getCss
    };
  };
})(typeof window !== "undefined" ? window : globalThis);

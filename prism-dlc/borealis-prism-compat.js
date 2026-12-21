(function(root){
'use strict';
if(!root)return;
const mods=(root.__agPrismBorealisModules=root.__agPrismBorealisModules||{});
const SVG_NS='http://www.w3.org/2000/svg',OWNED='data-ag-prism-theme-pack-owned';
const P_ID='ag-br-pulse-ceramic-css',E_ID='ag-br-pe-ceramic-css',D_ID='ag-br-dock-ceramic-css';
const[BB,BT,BN,BV,BF,BD,BFD,BFT,BL,CL,PP,PO]='bar,tier,tone,vis,first,fold,folded,fold-tok,live,ctx-level,pe-paused,ag-br-pe-orig'.split(',').map((k,i)=>i<11?`data-br-${k}`:`data-${k}`);
const Q_CL=/claude|anthropic|gpt|openai/i,Q_GM=/gemini|google|neon|carbon|hydrogen|argon|helium|flash|orchestrator|wtu/i;
const M0=Math,mx=M0.max,mn=M0.min,rd=M0.round,fl=M0.floor,S=String,B=Boolean,A=Array.isArray,N=Number,P=Promise,ent=Object.entries,val=Object.values;
const run=(f)=>{try{return f();}catch{}},fin=N.isFinite,now=()=>Date.now();
const isF=(v)=>typeof v==='function',isO=(v)=>!!(v&&typeof v==='object'),cTm=(t)=>t&&run(()=>root.clearTimeout?.(t));
const pos=(a,b)=>{const n=N(a??b);return fin(n)&&n>0?n:0;},pK=(o,k)=>pos(o?.[k],o?.[k+'Tokens']);
const sumP=(o)=>pK(o,'input')+pK(o,'output')+pK(o,'cacheRead')+pK(o,'cacheWrite');
const pMs=(r)=>{if(typeof r==='number'&&fin(r))return r>1e11?r:r*1e3;if(typeof r==='string'&&r.trim()){const m=Date.parse(r);return fin(m)?m:NaN;}return NaN;};
const fmtEta=(r)=>{
const ms=pMs(r),df=fin(ms)?ms-now():0;if(df<=0)return'';
const sc=mx(1,rd(df/1e3)),d=fl(sc/86400),h=fl((sc%86400)/3600),m=fl((sc%3600)/60);
return d>0?`${d}d${h}h`:h>0?`${h}h${m}m`:`${mx(1,m)}m`;
};
const pWin=(b)=>{
if(!isO(b)||b.available===!1||b.disabled)return null;
const raw=b.resetAt??b.resetTime,rm=pMs(raw);
if(b.expired||(fin(rm)&&rm<=now()))return{pct:100,eta:'',resetMs:null};
const rf=N(b.remaining??b.remainingFraction);if(!fin(rf))return null;
return{pct:rd(mx(0,mn(1,rf>1&&rf<=100?rf/100:rf))*100),eta:fmtEta(raw),resetMs:fin(rm)?rm:null};
};
const clsGrp=(g)=>{
if(!isO(g))return'other';
const k=S(run(()=>root.__agCsUsageCore?.quotaGroupKind?.(g))||'').toLowerCase();
if(k==='claude'||k==='partner'||k==='gpt')return'partner';
if(k==='gemini')return'gemini';
const w=g.windows,t=[g.id,g.groupId,g.name,g.label,g.displayName,g.description,w?.['5h']?.id||g.fiveHour?.id,w?.weekly?.id||g.weekly?.id].filter(B).join(' ');
return Q_CL.test(t)?'partner':Q_GM.test(t)?'gemini':'other';
};
const findSnap=(anc)=>{
const tel=root.__agPrismTelemetry;
if(isO(tel)){const a=anc&&run(()=>tel.getSnapshotForBar?.(tel.getBarForView?.(anc)||anc));if(a?.groups?.length)return a;const b=run(()=>tel.getLatestSnapshot?.());if(b?.groups?.length)return b;}
const lm=root.__agPrismMetricsLast;
if(isF(lm?.values)){let best=null,at0=-1;run(()=>{for(const e of lm.values()){const s=isO(e)?(e.snap||e):null;if(!s?.groups?.length)continue;const at=N(e.at||s.at||0);if(at>=at0){at0=at;best=s;}}});if(best)return best;}
return null;
};
const sumPool=(g)=>{
if(!g)return null;
const w5=pWin(g.windows?.['5h']||g.fiveHour),wW=pWin(g.windows?.weekly||g.weekly);if(!w5&&!wW)return null;
const pt=[];if(w5)pt.push(`5h ${w5.pct}%${w5.eta?` (${w5.eta})`:''}`);if(wW)pt.push(`周 ${wW.pct}%`);
return{pct:w5?w5.pct:wW.pct,pct5h:w5?w5.pct:null,eta5h:w5?w5.eta:'',resetMs5h:w5?w5.resetMs:null,pctWeek:wW?wW.pct:null,etaWeek:wW?wW.eta:'',resetMsWeek:wW?wW.resetMs:null,text:pt.join(' · ')};
};
const readLiveQuotas=(anc)=>{
const sn=findSnap(anc);if(!A(sn?.groups))return{gemini:null,partner:null};
let gm=null,pt=null;for(const g of sn.groups){const k=clsGrp(g);if(k==='gemini'&&!gm)gm=g;else if(k==='partner'&&!pt)pt=g;}
return{gemini:sumPool(gm),partner:sumPool(pt)};
};
const formatCompactTokens=(n)=>!fin(n)||n<=0?'':n>=1e9?`${(n/1e9).toFixed(2).replace(/\.?0+$/,'')}B`:n>=1e6?`${(n/1e6).toFixed(2).replace(/\.?0+$/,'')}M`:n>=1e3?`${rd(n/1e3)}K`:S(rd(n));
const addMod=(ms,mp)=>{if(!isO(ms))return!1;let ok=!1;for(const[nm,v]of ent(ms)){const c=S(nm||'').trim();if(!c)continue;const tk=typeof v==='number'?pos(v,0):(pK(v,'total')||sumP(v));if(tk>0){mp.set(c,(mp.get(c)||0)+tk);ok=!0;}}return ok;};
const sumRec=(r)=>{if(!isO(r))return 0;const d=pK(r,'total')||pK(r.totals,'total');if(d>0)return d;if(!isO(r.days))return 0;let s=0;for(const dy of val(r.days))if(isO(dy))s+=pK(dy,'total')||sumP(dy);return s;};
const accRec=(raw,dm,mm,ix)=>{
const rc=raw?.record||raw;if(!isO(rc))return{tokens:0,input:0,cacheRead:0,id:''};
const sid=S(rc.cascadeId||raw?.cascadeId||raw?.id||`r:${ix}`).trim();let tk=0,ip=0,cr=0,hm=!1;const ds=[];
if(isO(rc.days)){
for(const[dk,dy]of ent(rc.days)){
if(!isO(dy))continue;
const i0=pK(dy,'input'),c0=pK(dy,'cacheRead'),dt=pK(dy,'total')||sumP(dy);
tk+=dt;ip+=i0;cr+=c0;if(dy.models&&addMod(dy.models,mm))hm=!0;
if(/^\d{4}-\d{2}-\d{2}/.test(dk)&&(dt>0||pos(dy.calls,0)>0)){
const k=dk.slice(0,10),cur=dm.get(k)||{sessions:0,primarySessions:0,sessionIds:new Set(),models:new Map(),tokens:0,input:0,cacheRead:0};
if(!cur.sessionIds.has(sid)){cur.sessionIds.add(sid);cur.sessions=cur.sessionIds.size;}
if(dy.models)addMod(dy.models,cur.models);cur.tokens+=dt;cur.input+=i0;cur.cacheRead+=c0;dm.set(k,cur);ds.push(k);
}
}
if(ds.length){ds.sort();const l=dm.get(ds[ds.length-1]);if(l)l.primarySessions+=1;}
}else{tk=sumRec(rc);ip=pK(rc.totals,'input')||pK(rc,'input');cr=pK(rc.totals,'cacheRead')||pK(rc,'cacheRead');}
if(!hm&&!addMod(rc.models||rc.byModel||rc.totals?.models,mm)&&tk>0){const m=S(rc.model||rc.lastModel||raw?.model||'').trim();if(m)mm.set(m,(mm.get(m)||0)+tk);}
return{tokens:tk,input:ip,cacheRead:cr,id:sid};
};
let uCache=null,uAt=0,uBusy=!1,dead=!1;
function requestUsageSummary(onR){
if(dead||uBusy||(uCache&&now()-uAt<6e4))return;
const br=root.__agPrismUsageBridge;if(!isF(br?.listSummaries)||(isF(br.isOnline)&&!br.isOnline()))return;
uBusy=!0;
try{
P.resolve(br.listSummaries(1e4)).then((res)=>{
uBusy=!1;if(dead||!res||res.ok===!1||res.offline||res.timeout||res.disposed)return;
const rcs=A(res.records)?res.records:[],sms=A(res.summaries)?res.summaries:[],dm=new Map(),mm=new Map(),uq=new Set();
let tot=0,ipS=0,crS=0;
for(let i=0;i<rcs.length;i+=1){const p=accRec(rcs[i],dm,mm,i);tot+=p.tokens;ipS+=p.input;crS+=p.cacheRead;if(p.id)uq.add(p.id);}
for(const s of sms){const id=S(s?.cascadeId||s?.id||'').trim();if(id)uq.add(id);}
const ses=uq.size||mx(sms.length,rcs.length),den=ipS+crS;
const models=[...mm.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([name,tokens])=>({name,tokens}));
if(ses>0||tot>0){uCache={sessions:ses,totalTokens:tot,cachePct:den>0?rd((crS/den)*100):null,dailyMap:dm,models};uAt=now();run(()=>onR?.(uCache));}
}).catch(()=>{uBusy=!1;});
}catch{uBusy=!1;}
}
const readRealUsageBreakdown=()=>uCache;
let qPend=null,qManAt=0,qCool=0,qCtx='';
const isPassQ=()=>B(run(()=>{const c1=(root.__agPrism||root.__agClaudeStyle)?.getState?.()?.cfg;return typeof c1?.telemetryPassiveQuotaOnly==='boolean'?c1.telemetryPassiveQuotaOnly:root.__agPrismDockStore?.getState?.()?.config?.telemetryPassiveQuotaOnly;}));
const qCoolMs=(t=now())=>mx(0,qCool-t,qManAt?mx(0,5e3-(t-qManAt)):0);
const getQuotaRefreshState=(t=now())=>({pending:B(qPend),passive:isPassQ(),cooldownMs:qCoolMs(t)});
function forceRefreshQuotas(opts={}){
const t0=now(),no=(reason,cooldownMs=0)=>P.resolve({ok:!1,reason,cooldownMs});
if(opts?.passiveOnly===!0||isPassQ())return no('passive');
if(qPend)return qPend;
const cd=qCoolMs(t0);if(cd>0)return no('cooldown',cd);
const h=root.agPulseHost,br=root.__agPrismMetricsBridge,fn=isF(h?.getMetrics)?(r)=>h.getMetrics(r):(isF(br?.getMetrics)?(r)=>br.getMetrics(r):null);
if(!fn)return no('offline');
qManAt=t0;
qPend=P.resolve().then(()=>fn({conversationId:null,force:!0,quotaRefresh:!0,manualQuotaForceRefresh:!0,selectLatest:!1})).then((sn)=>{
const t=now(),nk=S(sn?.quotaContextKey||'');if(qCtx&&nk&&nk!==qCtx)qCool=0;if(nk)qCtx=nk;
const hasQ=B(sn?.groups?.length||sn?.models?.length),deg=B(sn?.quotaDegraded||sn?.degraded);
if(N(sn?.quotaCooldownMs)>0)qCool=t+N(sn.quotaCooldownMs);else if(hasQ&&!deg)qCool=t+6e4;else if(deg)qManAt=0;
if(sn&&root.__agPrismTelemetry?.updateSnapshot)run(()=>root.__agPrismTelemetry.updateSnapshot(sn));
return{ok:B(sn&&(hasQ||sn.isUsingLocalGeminiApiKey===!0)),snap:sn||null,reason:sn?(deg?'degraded':'ok'):'empty',cooldownMs:qCoolMs()};
}).catch(()=>({ok:!1,reason:'error',cooldownMs:0})).finally(()=>{qPend=null;});
return qPend;
}
function mountQuotaRefreshBtn(doc,qDock,o={}){
const qHd=qs(qDock,'.hv4-island-head'),clB=qs(qHd,'.hv4-island-close'),nop={sync(){},destroy(){}};
if(!doc||!qHd||!clB||!isF(doc.createElement))return nop;
let btn=qs(qHd,'.hv4-island-refresh'),note='',iv=0,tm=0,off=!1;
const clrT=()=>{cTm(tm);tm=0;},clrI=()=>{if(iv){run(()=>root.clearInterval?.(iv));iv=0;}};
const flash=(msg,ms)=>{note=msg;sync();clrT();tm=root.setTimeout?.(()=>{tm=0;note='';if(!off&&o.isVisible?.())o.onHydrate?.();},ms)||0;};
const P_M='被动模式 · 仅跟随宿主同步',R_L='刷新实时配额';
const sync=()=>{
if(off||!btn)return;const st=getQuotaRefreshState(),sec=M0.ceil(st.cooldownMs/1e3);
btn.disabled=B(st.pending||st.passive||sec>0);sa(btn,'data-loading',st.pending?'1':'0');
sa(btn,'title',st.passive?P_M:st.pending?'正在刷新实时配额…':sec>0?`冷却中 · ${sec}s 后可强刷`:R_L);
const lm=o.isVisible?.()&&qs(qDock,'.hv4-island-live-meta span:last-child');
if(lm&&(st.pending||note||sec>0))lm.textContent=st.pending?'正在同步实时配额…':note||`5h / 周双窗 · 冷却 ${sec}s`;
if(sec>0&&!iv&&isF(root.setInterval))iv=root.setInterval(()=>{if(off||!o.isVisible?.()||qCoolMs()<=0){clrI();note='';if(!off&&o.isVisible?.())o.onHydrate?.();}else sync();},1e3);
};
const onClk=(ev)=>{
ev?.stopPropagation?.();if(ev?.isTrusted===!1||off)return;
o.onAudio?.();const st=getQuotaRefreshState();if(st.passive)return flash(P_M,2400);if(st.cooldownMs>0)return sync();
note='';sync();
void P.resolve(forceRefreshQuotas()).then((r)=>{if(off)return;o.onHydrate?.();sync();if(r?.reason==='passive')flash(P_M,2400);else if(!r?.ok&&r?.reason!=='cooldown')flash('暂未获取新快照 · 稍后再试',2600);});
sync();
};
if(!btn){
btn=doc.createElement('button');btn.type='button';btn.className='hv4-island-refresh';
sKv(btn,`${OWNED}=1|data-testid=borealis-quota-refresh-btn|aria-label=${R_L}|title=${R_L}`);
if(isF(doc.createElementNS)){
const sv=doc.createElementNS(SVG_NS,'svg'),pt=doc.createElementNS(SVG_NS,'path');
sKv(sv,'viewBox=0 0 24 24|width=14|height=14|fill=none|stroke=currentColor|stroke-width=2|stroke-linecap=round|stroke-linejoin=round');
sa(pt,'d','M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5');sv.appendChild(pt);btn.appendChild(sv);
}
const acts=doc.createElement('div'),p=clB.parentNode;acts.className='hv4-island-head-right';sa(acts,OWNED,'1');
if(p?.insertBefore)p.insertBefore(acts,clB);else p?.appendChild?.(acts);acts.appendChild(btn);acts.appendChild(clB);btn.addEventListener?.('click',onClk);
}
return{sync,destroy(){off=!0;clrI();clrT();run(()=>btn?.removeEventListener?.('click',onClk));}};
}
function readHomeTelemetry(){
const q=readLiveQuotas(null),segs=[];
if(q.gemini)segs.push({dot:'is-cobalt',label:'Gemini',value:`${q.gemini.pct}%`});
if(q.partner)segs.push({dot:'is-sage',label:'Claude/GPT',value:`${q.partner.pct}%`});
if(uCache&&(uCache.sessions>0||uCache.totalTokens>0)){
if(segs.length)segs.push({sep:!0});const tk=formatCompactTokens(uCache.totalTokens);
if(uCache.sessions>0&&tk)segs.push({dot:'',label:`${uCache.sessions} 会话`,value:tk});
else if(uCache.sessions>0)segs.push({dot:'',label:'会话',value:S(uCache.sessions)});
else if(tk)segs.push({dot:'',label:'Tokens',value:tk});
}
return{quotas:q,usage:uCache,segments:segs};
}
const {k:PK_S,l:PL_S,d:PD_S,o:OV_K_S,m:OV_M}=JSON.parse('{"k":"sh,cv,sf,wl,hi,hv,hf,pk,sa,i1,i2,i3,ac,sg,oi,am,ms,cr,cs,ri,rt,s1,s2,bt,pb,pi,sc,as,ss,ob,pa","l":"f1ece6 f8f5f0 fff eee8e0 ebe4dc e6ddd3 888a9218 fff f3e2d3 241d19 584c44 786b61 c25e28 249a64 2b7a56 d98218 d982181f d93846 d938461a 5a5e69 18191c1f 6d727e aeb3bf 18191c16 f4e7da 8a4319 12162057 c25e281c 249a641c 249a6416 c25e2829","d":"101318 171b22 1f242e 141820 282f3c 252c38 ffffff11 282f3c 1c2d3d f0f4f8 9ba8b8 7b8899 4fc3e8 52c48a 7cc9a0 e3a74f e3a74f26 ec8a94 ec8a9424 a0a3ac f2f3f526 979ca8 5d616c ffffff17 1b2a38 9ee0f8 08090c9e 4fc3e826 52c48a24 52c48a1a 4fc3e833","o":"sh,cv,sf,wl,hi,hv,sa,i1,i2,i3,ac,pb,pi","m":{"1p":"eaf1ee f4f8f6 fff e6efeb e1ebe7 dbe7e2 d9efe7 162420 465b54 657a72 1d836b dff2eb 115e4b","1l":"efecf6 f7f5fb fff ece7f5 e7e2f2 e2dbf0 e8dff9 201a2e 534968 736889 7350c4 ede5fa 58369e","1d":"ebf0f5 f4f7fa fff e6edf4 e1e9f2 dbe5f0 dceaf6 15202b 47586b 66788c 2b76a8 e2eef8 1a5276","0t":"151211 1c1816 25201d 191513 302925 2c2522 35251c f5efea aea29a 8a7e76 e6915c 31231b f5b88f","0p":"101514 161d1b 1e2724 131a18 27332f 242f2b 1a302a edf5f2 9cb0a9 788e86 5ec4a6 192c27 9be2cd","0l":"131118 1a1721 231f2c 17141d 2e293a 2a2535 2b2240 f2eff9 a49cb7 827a96 a98ef5 27203a cbb8ff"}}');
const PK=PK_S.split(','),PL=PL_S.split(' '),PD=PD_S.split(' '),OV_K=OV_K_S.split(','),MK={porcelain:'p',lilac_mint:'l',deep_night:'d',terracotta:'t'};
const FN_S='"Google Sans Flex","Google Sans","Inter","Noto Sans SC","PingFang SC","Microsoft YaHei UI",sans-serif';
const pal=(L,pr)=>{
const g=(a)=>L?`rgba(22,26,36,${a})`:`rgba(0,0,0,${a})`,v=L?PL:PD,o={};
for(let i=0;i<PK.length;i+=1)o[PK[i]]=`#${v[i]}`;
const ov=OV_M[`${L?1:0}${MK[pr]||''}`];
if(ov){const vs=ov.split(' ');for(let i=0;i<OV_K.length;i+=1)o[OV_K[i]]=`#${vs[i]}`;o.as=o.ac+(L?'1c':'26');o.pa=o.ac+(L?'29':'33');if(!L)o.pk=o.hi;}
const r=(a)=>L?`,0 0 0 1px ${g(a)}`:'';
return Object.assign(o,{
at:L?'#a45b08':o.am,ci:L?'#c42b3a':o.cr,ai:L&&pr==='terracotta'?'#b3511d':o.ac,
is:L?'0 2px 12px -4px #18191c11,0 1px 3px #18191c09':'0 2px 10px #0000003d,0 1px 2px #00000029',
e1:L?'0 4px 14px -4px #161a2418,0 1px 3px #161a240e':'0 6px 18px -6px #0000006b,0 2px 5px -1px #0000003d',
e2:`0 14px 36px -10px ${g(L?.145:.52)},0 3px 10px -2px ${g(L?.075:.28)}${r(.035)}`,
e3:`0 22px 50px -12px ${g(L?.195:.64)},0 5px 14px -2px ${g(L?.095:.34)}${r(.045)}`,
});
};
const mkD=(s)=>Object.fromEntries(s.split('|').map((x)=>[x[0],x.slice(1).replace(/~/g,'!important')]));
const M=mkD('!~|dborder:0~;|nbox-shadow:none~;|fbackdrop-filter:none~;-webkit-backdrop-filter:none~;|qborder-radius:999px~;|zborder-radius:10px~;|yborder-radius:16px~;|vbackground:transparent~;|xdisplay:inline-flex~;align-items:center~;|lcubic-bezier(0.22,1,0.36,1)|jfont-weight:|aanimation:|gease-in-out infinite|bbackground:|rborder-radius:|sbox-shadow:|ccolor:|ttransparent|ppadding:|mmargin:|oopacity:|wwidth:|hheight:|ktransition:|etransform:|Ndisplay:none~|D.dock-|P.prism-|S.swiss-|E.ag-pe-|V.pvl-|Q.pv-|G.ag-pcg-|H:not([hidden])|K#context-card|Udata-pvl="1"|X[aria-expanded="true"]|Y[aria-pressed="true"]|Z[aria-selected="true"]|Rdata-pe-state="running"|Aag-br-pe-|Cdata-ag-cs-|Ldata-theme="light"|Fposition:relative~;|Ooverflow:hidden~;|Idata-layer-slice="|J[data-warn="|Tis-active|u[data-card="context"]|idisplay:flex~;flex-direction:column~;|B#context-card:not(#_):not(#_)|Mpointer-events:none~;|Wmin(432px,calc(100vw - 24px))|0.bar[data-br-bar="1"]:not(#_)|1data-br-tone|2data-br-ctx-level|3data-br-vis|4data-br-fold|5[data-ag-pulse-vial-mode="|6var(--used-angle,var(--capsule-fill,12%))|7.pvl-leg-dots .pvl-ld:nth-child(3) i|8.prism-fold.swiss-drawer|9:host([data-theme="light"])');
const TM=mkD(';~;|afont-size:|bline-height:|cletter-spacing:|dmin-width:0~;min-height:0~;|ecalc(100vw - 24px)|f[data-card="cache"]|g[data-card="speed"]|h[data-card="ttft"]|ibackground-color .16s ease,color .16s ease|jposition:absolute~;|kcontent:""~;|lborder-radius:14px~;|mflex:none~;|n:hover|ooverflow:visible~;|pmin-height:|qmargin-top:|rmargin-left:|smargin-right:|tgap:|uleft:|vright:|wbottom:|xtop:|yauto~;|znone~;');
const imp=(p,s)=>s.replace(/~([;a-z])|\$([!a-zA-Z0-9])|\^([a-z0-9]{2})|\?([a-z0-9]{2})/g,(_,t,a,b,c)=>(t?TM[t]:a?M[a]:b?`${p[b]}!important`:p[c]));
const vars=(p,s,pr='--')=>s.split('|').map((e)=>{const i=e.indexOf(':'),k=e.slice(0,i),v=e.slice(i+1);return`${pr}${k}:${p[v]??v}!important;`;}).join('');
function mkPulse(L,pr){
const p=pal(L,pr),mv=':is($Qslot::before,$Qqs,.bar>.chip){$k~z}';
return imp(p,
`:host,:host([data-pv-light="1"]){${vars(p,'ch:i2|mu:i3|f:i1|lb:i2|card:sf|bg:sf|cd:sf|ce:sf|ct:wl|b:$t|d:$t|ac:ac|em:ai|pv-tint:ri|g0:ac|wn:at|er:ci|ok:oi|sh:e3|bf:none|br-ri:ri|br-vf:ac|br-ct:i1|br-s2:s2')}font-family:${FN_S}~;font-variant-numeric:tabular-nums~;max-width:100%~;min-width:0$!}`+
':host([$2="warn"]){--pv-tint:^am;--g0:^am;--br-ri:^am;--br-vf:^am;--br-ct:^at;--br-s2:^am}:host([$2="crit"]){--pv-tint:^cr;--g0:^cr;--br-ri:^cr;--br-vf:^cr;--br-ct:^ci;--br-s2:^cr}'+
'$0{$xflex-wrap:nowrap~;~t2px~;min-width:0~;max-width:100%~;'+
'&[data-br-folded="1"]::before{~kdisplay:inline-block~;$w4px~;$h4px~;$q$b^i3;$o.4~;~s4px~;~m$M}'+
'>.chip$H{$x~m$w~ymin-width:0~;max-width:~z$h26px~;$p0 6px~;~t4px~;$m0~;$d$q$v$n$f$c^i2;~a11.5px~;~b1~;$j500~;~c-.005em~;$o1~;$e~zpointer-events:auto~;~o$k~i~;'+
'strong{$j580~;$cinherit~;text-shadow:none$!}:is([data-i18n],.br-cl,.br-tk){$o.78~;$j480$!}.br-tk{$c^i3;~s2px$!}'+
'&:is(~n,:focus-visible,$X){$b^hv;$c^i1;$n}&[$1="warn"]{$c^at}&[$1="crit"]{$b^cs;$c^ci;$d$n}}'+
'>.chip::before{content:~z$N}>.chip[$3="1"]:not([data-br-first="1"]){$F~r7px~;&::before{~kdisplay:block~;~j~u-5px~;~x50%~;$w3px~;$h3px~;$q$b^i3;$o.44~;$etranslateY(-50%)~;$M}}'+
'>~g[data-br-live="1"] #tps{$c^ai;$kcolor .24s ease$!}>~g[data-br-sp="1"] #tps::after{content:"/s";~a10.5px;$j500;$o.72;~r.5px}'+
'>:is(.dot,.chip[$4="1"]),>.chip>*:is(.rounds,.sub-badge,.context-label,$Qcb,svg),>~g>span:last-child,>~f>:is(.cache-total,.dim),>~f[data-br-cl="1"] [data-i18n="cache"],>~f[data-br-fold-tok="1"] .br-tk,>~f[data-br-hc="1"]>:is(.br-cl,[data-i18n="cache"],#cache-rate),>~h[data-br-ttft="1"] :is([data-i18n="ttft"],#ttft-val){$N}'+
'>$u #context-percent{display:inline~;max-width:~z$o1~;$e~z$m0~;$p0$!}'+
'>$u #context-ring{display:inline-block~;$F$w13px~;$h13px~;~m$r50%~;$O$n$a~z$e~z$bconic-gradient(var(--br-ri) $6,?rt 0)~;&::after{~k~jinset:2.4px~;$w~y$h~y$r50%~;$b^sf;$n}}'+
'>$u:is(~n,:focus-visible,$X) #context-ring::after{$b^hv}}'+
':host([$2="crit"]) $0>$u #context-ring::after{$b^cs}'+
':is(.card,#usage-dashboard,.ud-card,$Vleg-tip):not(#_):not(#_){$b^sf;$f$doutline:0~;$r20px~;$s^e3;$c^i1;$kopacity .14s ease,transform .14s ease$!}'+
':is(#speed-card,$K:not([$U])):not(#_):not(#_){$p14px 16px 15px~;$wmin(296px,~e)~;~d}'+
'$B{&[$U]$5bar"]{$wmin(326px,~e)~;$p14px 16px 15px~;~p0$!}&[$U]$5vial"]{$w$W~;$p14px 16px 15px 126px~;~p244px$!}&$5bar"] $Qrail{$N}&$5vial"] $Qrail{display:flex~;~j$w102px~;~x12px~;~w12px~;~u12px~;$p0$!}'+
'$Qwell{$ialign-items:stretch~;$w100%~;$h100%~;$b^wl;$d$y$n$p10px 8px 9px~;~t6px~;$a~z}'+
'$Qhd{$ialign-items:center~;~t1px~;$p0~;$dspan{~a9.5px~;$j600~;~c.08em~;$c^i3}strong{~a16px~;~b1.15~;$j650~;~c-.02em~;$cvar(--br-ct)~;text-shadow:~z&$J1"]{$c^at}}}'+
'$Qslot{$Fflex:1 1 auto~;$w44px~;~p92px~;$m2px auto~;~l$b^bt;$O$d$ncanvas{$o0~;$M}&::before{~k~j~u3px~;~v3px~;~w3px~;$hcalc((100% - 6px) * var(--br-f,.12))~;~p6px~;max-height:calc(100% - 6px)~;$r11px~;$bvar(--br-vf)~;$kheight .36s $l,background-color .22s ease$!}}'+
'$Qft{~a10px~;$j540~;$c^i3;text-align:center~;white-space:nowrap~;$Otext-overflow:ellipsis$!}'+
'$Qacts{$x~t5px$!}$Vdeck{$i~t10px~;$m0$!}$Vblk{~t8px~;$d~l&[data-sep="1"]{$p0~;$d~l}&[data-pvl-drag="1"]{$b^sf;$d$s^e3;$y$p10px 12px~;$m-10px -12px$!}}'+
'$Vpct{~a22px~;~b1.05~;$j650~;~c-.03em~;$cvar(--br-ct)~;&$J1"]{$c^at}&$J2"]{$c^ci}}$Vsub,$Vtok{$c^i3}'+
'$Vmodel{$c^i2;$Vmdot{$b^ac}&[data-mismatch="1"]{$Vmdot{$b^am}$Vmtxt{$c^at}}}$Vmbadge,.route-mm{$d$b^ms;$c^at;$r6px$!}'+
'$Vkpis{display:flex~;~t6px~;$v$d$r0~;~o$n}$Vkpi{$b^wl;$d$r12px~;$p8px 10px~;~t3px~;&~$Vkpi{$d}&[data-pvl-kpi="cache"]~n{$b^hv}&$J1"]{$b^ms;$Vkv{$c^at}}&$J2"]{$b^cs;$Vkv{$c^ci}}}$Vkl{$c^i3;~a10px$!}$Vkv{$c^i1;~a13.5px~;$j620~;small{$c^i3}}'+
'$Qqt,$Gsec{$b^wl;$d~l$p10px 12px~;$m0$!}$Gsec{~q10px~;$c^i2;$Glbl{$c^i1;$j600$!}$Gst{$b^cv;$c^i2;$d$r7px$!}$Gbtn{$d$q$c^i2;&~n{$b^hv;$c^i1}}$Gact-btn{$c^i1;$j560~;&~n:not(:disabled){$b^hv}}}'+
'$Qqtabs,$Qpace,$Gseg,$Gact-btn{$b^cv;$d$q$n}$Qqtabs{$p2px~;:is(button,$Qqtab){$d$q$v$c^i2;$n&:is($Y,$Z,[data-active="1"],.$T){$b^pk;$c^i1;$d$s^e1;$j600$!}}}'+
'$Gseg{$p3px~;~t2px~;$Y{$b^pk;$c^i1;$d$s^e1;$j600$!}}.track,$Qtrk{$h8px~;$b^wl;$d$q$O$n$a~z}$Qth{$b^i3;$o.5~;$n}'+
'$Qseg{background-image:~z$n&[$I0"]{$b^ac}&[$I1"]{$b^s1}&[$I2"]{$bvar(--br-s2)$!}}$Vleg-dots $Vld:nth-child(1) i{$b^ac}$Vleg-dots $Vld:nth-child(2) i{$b^s1}$7{$bvar(--br-s2)$!}$Qbw$J1"] $Qseg[$I2"]{$b^am}$Qbw$J2"] $Qseg[$I2"]{$b^cr}'+
'$Qqrow{$Qqbar{$h7px~;$b^bt;$d$q$O$n$Qqs{$h100%~;$b^ac;$q$n$kwidth .32s $l$!}}&$J1"]{$Qqbar{$b^ms}$Qqs{$b^am}}&$J2"]{$Qqbar{$b^cs}$Qqs{$b^cr}}}.track>i{$b^ac;$q$n}'+
'$Qpace{$c^i2}$Qpace[data-pace="ok"],$Gst[data-tone="ok"]{$b^ob;$c^oi}$Qpace[data-pace="tight"],$Gst[data-tone="warn"]{$b^ms;$c^at}$Qpace[data-pace="low"],$Gst[data-tone="err"]{$b^cs;$c^ci}$Qqtask{$b^cv;$d$z$p6px 10px~;$c^i2;$n}#context-note{$c^i3;~q8px$!}}'+
'.card .heading{$m0 0 10px~;$p0~;~a12px~;$j600~;$c^i1;$d}:is($Vgear-btn,$Qbtn,$Qcmp,.ud-tab){$xjustify-content:center~;$h24px~;$b^wl;$d$q$c^i2;$n$a~z$k~i$!}'+
'$Vgear-btn{$w24px~;$p0$!}$Qbtn{$p0 9px~;~a10.5px~;$j560~;&::before{$N}&$Y{$b^sa;$c^pi}}:is($Vgear-btn,$Qbtn,.ud-tab)~n,.ud-tab$Z{$b^hv;$c^i1}$Qcmp{$p0 9px~;$b^ms;$c^at;&~n{$b^hv;$c^i1}}'+
':is(#speed-card,$K:not([$U])) dl{$b^wl;$d~l$p10px 12px~;$m0~;~t7px 12px~;dt{$c^i3;$o1~;$j500$!}dd{$c^i1;$j600~;&$J1"]{$c^at}&$J2"]{$c^ci}}}'+
`:host([data-pv-motion="off"]) ${mv}@media (prefers-reduced-motion:reduce){:host(:not([data-pv-ignore-rm="1"])) ${mv}}[hidden],:is(.card,$K,#speed-card,.chip)[hidden]{$N}`
);
}
function mkPe(L,pr){
const p=pal(L,pr),Z=':is($Eear,.$Astar,.$As1,.$As2)',D0=(w,s)=>`:host([data-pe-dock="${w}"]) ${s},$Eroot[data-pe-dock="${w}"] ${s}`,R=(s)=>D0('right',s),T0=(s)=>D0('top',s);
const mapE=(xs)=>xs.map((x)=>`${x} ${Z},${x} $Eear::before`).join(',');
const pOff=mapE(['data-ag-borealis-motion="off"','$Cmotion="off"','$Cperf-mode="performance"'].map((a)=>`:host-context(html[${a}])`));
const pPau=mapE([`:host([${PP}="1"])`,':host-context(html[$Cwin-blur="1"])',`$Eroot[${PP}="1"]`]);
const rm=':host-context(html:not([$Cignore-rm="1"]):not([data-ag-borealis-motion="full"]):not([$Cmotion="standard"]):not([$Cmotion="ultra"]))';
return imp(p,
'@keyframes agBrPeBreath{0%,100%{$escale(1);$r999px}50%{$escale(1.045);$r14px}}@keyframes agBrPeMorph{0%,100%{$r17px 14px 17px 14px;$escale(1)}50%{$r12px 17px 12px 17px;$escale(1.07)}}@keyframes agBrPeRing{0%,100%{$escale(.96);$o.48}50%{$escale(1.16);$o.9}}@keyframes agBrPeSpin{0%{$erotate(0deg) scale(1)}50%{$erotate(180deg) scale(.92)}100%{$erotate(360deg) scale(1)}}@keyframes agBrPeTwinkle{0%,100%{$o.45;$escale(.84)}50%{$o1;$escale(1.22)}}'+
`:host,:host([data-pe-theme]),$Eroot,$Eroot[data-pe-theme]{${vars(p,'bg:sf|bg2:hi|sfc:sf|sheen:none|hov:hv|sel:wl|bdr:$t|bds:$t|bdh:$t|crs:$t|shd:e2|csh:e1|txt:i1|sec:i2|mut:i3','--ag-prism-pe-')}}`+
`${R('$Eear-wrap')}{~ucalc(100% + 6px)~;~w14px~;$p0~;~t6px$!}${R('$Emenu')}{~ucalc(100% + 46px)}`+
`${R('$Eear')}{$F~o$w34px~;$h34px~;~p34px~;$p0~;$d$q$b^sf;$s^is;$c^i3;$o.84~;$ktransform .28s $l,border-radius .28s $l,background-color .18s,color .18s,box-shadow .22s,opacity .18s$!}`+
'$Eear::before{~k~jinset:-2px~;$rinherit~;$b^pa;$o0~;$Mz-index:-1~;$escale(.86);$kopacity .2s,transform .28s $l$!}'+
`${R('$Eear[data-pe-has-draft="1"][data-pe-state="idle"]')}{$o1~;$b^pb;$c^pi;$s^e1;$aagBrPeBreath 3.6s $g$!}`+
`${R('$Eear:is(~n,:focus-visible,$X)')}{$o1~;$b^pb;$c^pi;$r13px~;$s^e2;$etranslate3d(2px,-1px,0) scale(1.07)~;$a~z}`+
'$Eear:is(~n,:focus-visible,$X)::before{$o.72~;$escale(1.04)$!}'+
`${R('$Eear:active')}{$etranslate3d(1px,0,0) scale(.94)~;$r16px~;transition-duration:80ms$!}${R('$Eear[$R]')}{$o1~;$b^pb;$c^pi;$s^e2;$aagBrPeMorph 1.8s $g$!}`+
`$Eear[$R]::before{$o.78~;$aagBrPeRing 1.8s $g$!}${T0('$Eear')}{$F$h28px~;$p0 11px~;$d$q$b^sf;$s^e1;$c^i2;$o.94$!}`+
`${T0('$Eear:is(~n,[data-pe-has-draft="1"],[$R])')}{$b^pb;$c^pi;$o1$!}$Eundo{$d$q$b^sf;$s^e1;$c^i2}`+
'.$Astar{$w17px~;$h17px~;fill:currentColor~;stroke:~zdisplay:block~;~m~o$a~z}.$As1{transform-origin:10px 10px;$ktransform .3s $l}.$As2{transform-origin:15.8px 4.6px;$o.58;$ktransform .34s $l,opacity .2s}'+
'$Eear~n .$As1{$erotate(14deg) scale(1.06)}$Eear~n .$As2{$escale(1.24) rotate(-18deg);$o1}$Eear[$R] .$As1{$aagBrPeSpin 2.2s cubic-bezier(.45,0,.55,1) infinite$!}$Eear[$R] .$As2{$aagBrPeTwinkle 1.1s $g~;$o1$!}'+
'$Emenu,$Epanel,$Etoast{$doutline:0~;$b^sf;$f$s^e2;$c^i1}$Emenu,$Epanel{$y}$Emi{$z$d}$Esep{$o.12$!}'+
'$Esw{$d$b^hi}$Esw::after{$b^sf;$s0 1px 2px #00000038$!}$Emi[data-on="1"] $Esw{$b^i1}$Emi[data-on="1"] $Esw::after{$b^cv}'+
'$Epreview,$Ebtn,$Enotice{$d$b^wl;$z$c^i1}$Eerr{$d$b^cs;$c^cr;$z}$Epri{$d$q$b^i1;$c^sf;$j600$!}'+
`@media (max-width:1080px){${R('$Eear-wrap')}{~u~y~v10px~;~x-38px~;~w~y}${R('$Emenu')}{~u~y~v0~;~wcalc(100% + 44px)$!}${R('$Eundo')}{~u~y~vcalc(100% + 6px)~;~x5px$!}}`+
`${pPau}{animation-play-state:paused$!}${pOff}{$a~z$k~z}@media (prefers-reduced-motion:reduce){${rm} ${Z},${rm} $Eear::before{$a~z$k~z}}`
);
}
const DK_V='sh,cv,sf,wl,hi,hv,hf,pk,sa,i1,i2,i3,ac,as,sg,ss,am,ms,rt,sc,is,e1,e2,e3'.split(',');
const DK_R=Object.fromEntries(DK_V.map((k)=>[k,`var(--br-${k})`])),defBr=(p)=>DK_V.map((k)=>`--br-${k}:${p[k]};`).join('');
function mkDock(L,pr){
const pD=pal(!1,pr),pL=pal(!0,pr),v=DK_R;
const vs=`--font-sans:${FN_S}~;--font-mono:"Google Sans Code","JetBrains Mono","Cascadia Code",ui-monospace,SFMono-Regular,"PingFang SC","Microsoft YaHei UI","Noto Sans SC",monospace~;`
+vars(v,'shell:sh|canvas:cv|stage:wl|stage-inner:sf|stage-bar:sh|notice:sf|seam:$t|baseline:#80869638|tick:#80869647|tick-major:#80869685|cursor:i1|qpill:hv|qpill-hover:hf|signal-off:i3','--swiss-')
+vars(v,'surf:sf|surf-bd:$t|surf-in:wl|sep:#8086961c|trk:wl|trk-bd:$t|thmb:pk|thmb-bd:$t|thmb-sh:e1|seg-ink:i2','--sw-')
+vars(v,'rail-bg:sh|dock-bg:cv|dock-solid:cv|group-bg:sf|group-hover:hv|recessed:wl|recessed-focus:hi|mod-card-bg:sf|ink-primary:i1|ink-secondary:i2|ink-muted:i3|seg-active-bg:pk|seg-active-ink:i1|seg-active-shadow:e1|switch-track:hi|switch-track-on:i1|switch-thumb:sf|switch-thumb-on:cv|btn-primary-bg:i1|btn-primary-bg-hover:i2|btn-primary-border:$t|btn-primary-ink:sf|rail-active-bg:sa|rail-blade:i1|accent:ac|accent-soft:as|accent-edge:$t|ok:sg|ok-soft:ss|warn:am|warn-soft:ms|hairline:$t|hairline-strong:$t|sheen-opacity:0|prism-top-sheen:none|dock-blur:none|dock-shadow:e3|radius-group:16px|radius-control:10px');
const DS=(s)=>`[data-dock-section="${s}"]`,B0='.is-ok,.is-warn,.is-danger',MB=`:where(:not(${B0}))`,EX=`${DS('dlc-extras')}>$Ddlc-node`,th=(t,p)=>`:host([data-theme="${t}"]),:host([data-theme="${t}"][data-dark-tone]){color-scheme:${t}!important;${defBr(p)}}`;
return`:host,:host([data-dark-tone]){color-scheme:${L?'light':'dark'}!important;${defBr(L?pL:pD)}${imp(v,vs)}}${th('dark',pD)}${th('light',pL)}`
+imp(v,
':host-context(html.ag-th-sw) :is($Pdock,$Dmain,$Dhead,$Drail,$Dsearch-wrap,$Dgroup,$Dcard,$Ddlc-node,.pd-theme-ext-slot,.btn-primary,.btn-subtle,.rail-btn,.head-btn){$k~z}'+
'$Pdock{$b^cv;$f$dborder-top-left-radius:20px~;$s^e3}$Pdock::before,.rail-btn.$T::before,$Srail-needle-fly,$Dsubtab-btn.$T::after,$Sflip-line{$N}'+
'$Dhead{$b^sh;$d$p12px 16px 10px$!}.head-btn{$r9px~;$c^i2}$Dsearch-wrap{$h30px~;$p0 10px~;$d$z$b^sf;$s^is}'+
'$Drail{$b^sh;$d$p12px 6px 10px$!}.rail-btn{$w36px~;$h36px~;$r11px~;$m0 auto~;$c^i2}:is(.head-btn,.rail-btn,$8>$Pfold-summary)~n{$b^hv;$c^i1}.rail-btn.$T,$9 .rail-btn.$T{$b^sa;$c^i1;$s^is}'+
'$Dmain{$b^cv;scrollbar-width:thin~;scrollbar-color:?rt $t$!}$Dmain::-webkit-scrollbar{$w5px~;$h5px$!}$Dmain::-webkit-scrollbar-track{$v}$Dmain::-webkit-scrollbar-thumb{$b^rt;$q}$Dmain::-webkit-scrollbar-thumb~n{$b^i3}button:focus:not(:focus-visible),summary:focus:not(:focus-visible){outline:0$!}'+
':is($Dgroup,$Pgroup,$Dcard,$Pcard,$Dprofile-card,$Dprofile-item,$Dmod-card,$Dguide-card,$Dshortcut-row,$Dmodal,$Dmodal-card,$Dtoast,$Dsearch-card,$Dmodified-row,$Dbridge-migrated,$Dbridge-ready,$Dbridge-fallback),$Dtab-ai $Dsubblock{$b^sf;$d$y$s^is}'+
`$Dtab-ai $Dcard,$Dtab-system :is(${'modules-standalone,modules-suite,modules-beta,dlc-extras'.split(',').map(DS).join(',')}){$v$d$n$r0$!}`+
'$8,$Dgroup+$8{$d~q8px$!}$8>$Pfold-body{$m8px 16px 6px~;$b^sf;$d$y$s^is}$8>$Pfold-summary{$m0 16px~;$p11px 14px~;$r12px~;$b^sf;$s^is;$c^i2}'+
'$Dsubtabs{$d$p8px 16px 4px~;~t4px$!}$Dsubtab-btn{$q$p6px 10px~;$c^i2}$Dsubtab-btn.$T,$9 $Dsubtab-btn.$T{$b^pk;$c^i1;$s^e1}'+
':is(.seg-group,$Pseg,$Dsegment,$Dzoom-bar){$b^wl;$d$q$p3px~;$n}:is(.seg-btn,$Pseg-btn,$Dseg-btn,$Dzoom-btn){$d$q}:is(.seg-btn.$T,$Pseg-btn.$T,$Pseg-btn[data-active="1"],$Pseg-btn$Y,$Dseg-btn.$T,$Dzoom-val,$Sflip-thumb){$b^pk;$d$q$s^e1;$c^i1}'+
`:is($Pselect,$Pinput,$Dinput,$Dtextarea){background-color:^wl;$d$z$n$c^i1}:is(.btn-subtle,$Dbtn,$Pbtn-ghost,$Dbadge-subtle,$Dbadge-key),$Dbadge${MB},.micro-badge:where(:not(${B0},$Dtag-medium,$Dtag-light)){$b^wl;$d$q$n$c^i1}:is(.micro-badge,$Dbadge):is(${B0},$Dtag-medium,$Dtag-light){$d$q$n}`+
`$Ddlc-node{$b^wl;$d$r12px~;$n$c^i1}$Ddlc-node .btn-subtle{$b^sf;$s^is}$Ddlc-node .btn-subtle~n{$b^hv}$Ddlc-node .btn-danger-quiet{$d$q$n}$Ddlc-node .micro-badge${MB}{$b^sf;$c^i2}${EX}{$b^sf;$y$s^is}${EX} :is(.btn-subtle,.micro-badge${MB}){$b^wl;$n}${EX} .btn-subtle~n{$b^hv}`+
':is(.btn-primary,$Dbtn-primary,$Pbtn-accent){$b^i1;$c^sf;$d$q$n}:is($Pswitch,$Dswitch){$d$n$q}:is($Sspecimen,$Stype-plate,.wp-current-strip$Sviewfinder){$b^wl;$d$y$n}$Sspec-ide{$b^sf;$d$z$s^e1}'+
'$Sspec-side,$Sspec-comp,$Sspec-user,$Sstatus-bar,$Dfooter-note,$Dfooter-quiet,$Pquiet-strip{$d}$Dmod-dlc-tree{$d~r0~;padding-left:0$!}.wp-strip-meta$Svf-hud,$9 .wp-strip-meta$Svf-hud,:host([$L][data-dark-tone="host"]) .wp-strip-meta$Svf-hud{~u8px~;~v8px~;~w8px~;$d$z$b^sf;$f$s^e1}.rail-tooltip{$b^sf;$d$z$s^e2;$c^i1}$Dmodal-backdrop{$b^sc;$f}'
);
}
const cCache={},getCss=(L,pr)=>{const p=MK[pr]?pr:(L?'terracotta':'deep_night'),k=`${L?'light':'dark'}:${p}`;return cCache[k]||(cCache[k]={pulse:mkPulse(L,p),pe:mkPe(L,p),dock:mkDock(L,p)});};
const qs=(e,s)=>e?.querySelector?.(s)||null,qa=(e,s)=>e?.querySelectorAll?.(s)||[],ga=(e,k)=>e?.getAttribute?.(k),g1=(e,k)=>ga(e,k)==='1',rmA=(e,k)=>e?.removeAttribute?.(k),sa=(e,k,v)=>e?.setAttribute?.(k,v);
const sKv=(e,s)=>{for(const p of s.split('|')){const i=p.indexOf('=');sa(e,p.slice(0,i),p.slice(i+1));}};
const byId=(sr,id)=>sr?.getElementById?.(id)||qs(sr,`#${id}`),deadN=(e)=>!e||e.isConnected===!1;
const setA=(el,k,v)=>{if(!el||!isF(el.getAttribute))return;const s=v===!0?'1':v?S(v):'';if(s){if(ga(el,k)!==s)sa(el,k,s);}else if(ga(el,k)!==null)rmA(el,k);};
const starSvg=(doc)=>(!isF(doc?.createElementNS)?null:run(()=>{
const s=doc.createElementNS(SVG_NS,'svg');sKv(s,`class=ag-br-pe-star|viewBox=0 0 20 20|aria-hidden=true|${OWNED}=1`);
for(const[c,d]of[['ag-br-pe-s1','M10 1.8 C10.9 6.6 13.4 9.1 18.2 10 C13.4 10.9 10.9 13.4 10 18.2 C9.1 13.4 6.6 10.9 1.8 10 C6.6 9.1 9.1 6.6 10 1.8 Z'],['ag-br-pe-s2','M15.8 2.4 C16.05 3.65 16.75 4.35 18 4.6 C16.75 4.85 16.05 5.55 15.8 6.8 C15.55 5.55 14.85 4.85 13.6 4.6 C14.85 4.35 15.55 3.65 15.8 2.4 Z']]){const p=doc.createElementNS(SVG_NS,'path');sa(p,'class',c);sa(p,'d',d);s.appendChild(p);}
return s;
})||null);
const numOf=(e)=>{const m=S(e?.textContent||'').match(/(\d+(?:\.\d+)?)/);return m?parseFloat(m[1]):NaN;};
const shortTok=(raw)=>{
const m=S(raw||'').match(/([\d.]+)\s*([KMBG])?/i);if(!m)return'';
let n=parseFloat(m[1]),u=(m[2]||'').toUpperCase();if(!fin(n)||n<=0)return'';
if(u==='K')n*=1e3;else if(u==='M')n*=1e6;else if(u==='B'||u==='G')n*=1e9;
return n>=1e9?`${+(n/1e9).toFixed(1)}G`:n>=1e6?`${n>=1e8?rd(n/1e6):+(n/1e6).toFixed(1)}M`:n>=1e3?`${rd(n/1e3)}K`:S(rd(n));
};
const shortSec=(raw)=>{const m=S(raw||'').match(/(\d+(?:\.\d+)?)\s*s/i),n=m?parseFloat(m[1]):NaN;return fin(n)&&n>=0?`${n>=100?rd(n):+n.toFixed(1)}s`:'';};
const ensMir=(doc,p,cls,tag,ref,txt)=>{
let n=qs(p,`.${cls}`);if(!txt){if(n)run(()=>n.remove());return null;}
if(!n&&isF(doc?.createElement)){n=doc.createElement(tag);n.className=cls;sa(n,OWNED,'1');if(ref&&ref.parentNode===p&&p.insertBefore)p.insertBefore(n,ref);else p.appendChild(n);}
if(n&&n.textContent!==txt)n.textContent=txt;return n;
};
const CW={context:58,week:54,five:60,cache:70,speed:58,ttft:42},DRP='ttft,speed,cache,five,week'.split(',');
const FT_SEL='.agy-composer-footer,[data-testid="input-box-bottom-toolbar"]';
const CHIP_A='tone,vis,first,fold,fold-tok,live,sp,cl,hc,ttft'.split(',').map((k)=>`data-br-${k}`);
const AF_SR='hidden,data-pvl,data-ag-pulse-vial-mode,data-warn'.split(','),AF_H='data-pv-crit,data-show-tok,data-hide-cache,data-collection,data-show-speed'.split(',');
function syncPulse(doc,h,sr,st){
if(!sr||!h)return;
const bar=qs(sr,'.bar'),pct=numOf(byId(sr,'context-percent'));
const crit=fin(pct)?pct>=88:g1(h,'data-pv-crit'),warn=!crit&&fin(pct)&&pct>=75;
setA(h,CL,crit?'crit':warn?'warn':'');
if(h.style?.setProperty)h.style.setProperty('--br-f',(fin(pct)?mx(0,mn(1,pct/100)):.1).toFixed(3));
if(!bar||!isF(bar.querySelectorAll))return;
setA(bar,BB,!0);
const cs=[...qa(bar,'.chip[data-card]')],byK={},isOn=(c)=>B(c&&!c.hidden&&ga(c,'hidden')===null);
for(const c of cs)byK[ga(c,'data-card')||'']=c;
if(byK.context)setA(byK.context,BN,crit?'crit':warn?'warn':'');
for(const[k,id]of[['five','five-balance'],['week','week-balance']]){const c=byK[k];if(!c)continue;const q=numOf(byId(sr,id));setA(c,BN,fin(q)&&q<=10?'crit':fin(q)&&q<=25?'warn':'');}
const cC=byK.cache,sT=g1(h,'data-show-tok'),hC=g1(h,'data-hide-cache');let hasT=!1;
if(cC){
setA(cC,'data-br-hc',hC);const cr=numOf(byId(sr,'cache-rate'));setA(cC,BN,!hC&&fin(cr)&&cr<50?'warn':'');
const lb=qs(cC,'[data-i18n="cache"]'),lt=S(lb?.textContent||'').trim(),shL=!hC?(lt==='\u7f13\u5b58'?'\u7f13':lt==='\u5feb\u53d6'?'\u5feb':''):'';
ensMir(doc,cC,'br-cl','span',lb,shL);setA(cC,'data-br-cl',B(shL));
const tk=sT?shortTok(byId(sr,'cache-total')?.textContent):'';ensMir(doc,cC,'br-tk','span',cC.firstChild,tk);hasT=B(tk);
}
const sC=byK.speed;
if(sC){
const tps=numOf(byId(sr,'tps')),okS=fin(tps)&&tps>0,tStr=okS?S(tps):'',chg=B(okS&&st.tS&&st.tS!==tStr);
setA(sC,'data-br-sp',okS);st.tS=tStr;
const proc=ga(h,'data-collection')==='processing'||g1(h.closest?.('.surface-composer,[data-testid="agent-input-box"]'),'data-ag-br-ai-beat');
if(proc||chg){st.live=!0;cTm(st.lT);st.lT=0;if(!proc&&isF(root.setTimeout)){st.lT=root.setTimeout(()=>{st.lT=0;st.live=!1;setA(sC,BL,!1);},2600);run(()=>st.lT?.unref?.());}}
else if(!st.lT)st.live=!1;
setA(sC,BL,okS&&st.live);
}
const tC=byK.ttft;
if(tC){const ts=shortSec(byId(sr,'ttft-val')?.textContent);ensMir(doc,tC,'br-sh','strong',null,ts);setA(tC,'data-br-ttft',B(ts));}
const w0=st.w||h.closest?.(FT_SEL)?.clientWidth||0,avail=w0>0?mx(62,w0-(w0<440?216:264)):9999;
const ac=cs.filter(isOn),dr=new Set();let fT=!1,need=0;
for(const c of ac){const k=ga(c,'data-card')||'';need+=k==='cache'?(hC?52:(CW.cache+(hasT?38:0))):(CW[k]||56);}
if(need>avail&&hasT&&!hC&&isOn(cC)){fT=!0;need-=38;}
let left=ac.length;
for(const k of DRP){if(need<=avail||left<=1)break;const c=byK[k];if(!c||!isOn(c))continue;dr.add(k);left-=1;need-=k==='cache'?(hC?52:CW.cache):(CW[k]||56);}
const fd0=fT||dr.size>0,tier=!fd0?'full':(dr.has('five')||dr.has('week'))?(left<=1&&isOn(byK.context)?'min':'tight'):dr.has('cache')?'tight':'mid';
setA(bar,BT,tier);setA(bar,BFD,fd0);if(cC)setA(cC,BFT,fT);
let f1=!0;
for(const c of cs){const k=ga(c,'data-card')||'',fd=dr.has(k),vis=isOn(c)&&!fd;setA(c,BD,fd);setA(c,BV,vis);setA(c,BF,vis&&f1);if(vis)f1=!1;}
}
const clrPulse=(h,sr,st)=>run(()=>{
cTm(st?.lT);if(st)st.lT=0;rmA(h,CL);h?.style?.removeProperty?.('--br-f');
const bar=qs(sr,'.bar');for(const a of[BB,BT,BFD])rmA(bar,a);
qa(sr,'.chip[data-card]')?.forEach?.((n)=>{for(const a of CHIP_A)rmA(n,a);});
qa(sr,'.br-cl,.br-tk,.br-sh')?.forEach?.((n)=>run(()=>n.remove()));
});
const pePaused=(doc,f)=>{if(f===!0||doc?.hidden)return!0;const h=doc?.documentElement;return isF(h?.getAttribute)&&(g1(h,'data-ag-cs-win-blur')||ga(h,'data-ag-borealis-motion')==='off'||ga(h,'data-ag-cs-motion')==='off'||ga(h,'data-ag-cs-perf-mode')==='performance');};
function createPrismCompatController(doc){
dead=!1;const sts=new Set(),pM=new Map(),peR=new Map();
let lPol='',lPr='',susp=!1,pN=0,eN=0,dN=0;
const getSt=(h,sr)=>{let s=pM.get(h);if(!s)pM.set(h,s={sr,o:null,r:null,t:0,w:0,tS:'',live:!1,lT:0,b:!1});else if(sr)s.sr=sr;return s;};
const dropP=(h,s)=>{cTm(s.t);cTm(s.lT);run(()=>s.o?.disconnect?.());run(()=>s.r?.disconnect?.());pM.delete(h);};
function prune(){
for(const[h,s]of pM)if(deadN(h)||h.shadowRoot!==s.sr)dropP(h,s);
for(const[h,r]of peR)if(deadN(h)){run(()=>r.star?.remove?.());peR.delete(h);}
for(const s of sts)if(deadN(s))sts.delete(s);
}
function upsert(bx,id,css){
if(!bx||!isF(doc?.createElement))return;let s=byId(bx,id);
if(!s){s=doc.createElement('style');s.id=id;sa(s,OWNED,'1');bx.appendChild(s);}else if(bx.lastChild!==s)bx.appendChild(s);
if(s.__agCssRef!==css){if(s.textContent!==css)s.textContent=css;s.__agCssRef=css;}sts.add(s);
}
function upPe(h,tg){
const btn=qs(tg,'.ag-pe-ear');if(!btn)return;
const cur=qs(btn,'.ag-br-pe-star');if(cur){const r=peR.get(h);if(r)r.star=cur;return;}
const og=qs(btn,'svg:not(.ag-br-pe-star)'),st=starSvg(doc);if(!st)return;
if(og){sa(og,PO,'1');if(og.style)og.style.display='none';}
run(()=>{if(btn.firstChild)btn.insertBefore(st,btn.firstChild);else btn.appendChild(st);peR.set(h,{star:st,orig:og});});
}
function schedP(h,sr,s,ms){
if(dead||deadN(h))return;
if(!isF(root.setTimeout)){syncPulse(doc,h,sr,s);return;}
cTm(s.t);s.t=root.setTimeout(()=>{s.t=0;if(dead||deadN(h)||s.b)return;s.b=!0;try{syncPulse(doc,h,sr,s);}finally{s.b=!1;}},ms);run(()=>s.t?.unref?.());
}
function watchP(h,sr,s){
if(!s.o&&isF(root.MutationObserver)){
s.o=new root.MutationObserver(()=>{if(!dead&&!susp&&!s.b)schedP(h,sr,s,80);});
run(()=>{s.o.observe(sr,{childList:!0,subtree:!0,characterData:!0,attributes:!0,attributeFilter:AF_SR});s.o.observe(h,{attributes:!0,attributeFilter:AF_H});});
}
if(!s.r){
const anc=h.closest?.(FT_SEL)||h.parentElement;if(!anc)return;
const onW=(w)=>{if(dead||susp||!fin(w)||w<=0)return;if(s.w>0&&M0.abs(w-s.w)<10)return;s.w=w;schedP(h,sr,s,48);};
const db=root.__agDomBus||root.__agPrismDomBus;
if(isF(db?.observeSize)){const off=run(()=>db.observeSize(anc,(sz)=>onW(sz?.width)));if(isF(off)){s.r={disconnect:off};return;}}
if(isF(root.ResizeObserver)){const ro=new root.ResizeObserver((es)=>{const e=es?.[es.length-1],bb=A(e?.borderBoxSize)?e.borderBoxSize[0]:e?.borderBoxSize;onW(bb?.inlineSize??e?.contentRect?.width);});run(()=>{ro.observe(anc);s.r=ro;});}
}
}
function setSuspended(nx){
susp=B(nx);if(susp)for(const s of pM.values()){cTm(s.t);s.t=0;cTm(s.lT);s.lT=0;s.live=!1;}
const p=pePaused(doc,susp);for(const h of peR.keys())setA(h,PP,p);
}
function sync(pol,nxS){
if(dead||!isF(doc?.querySelectorAll))return;
if(typeof nxS==='boolean')susp=nxS;prune();
const L=pol==='light';lPol=L?'light':'dark';lPr=ga(doc?.documentElement,'data-ag-borealis-preset')||(L?'terracotta':'deep_night');
const css=getCss(L,lPr);pN=0;eN=0;dN=0;
for(const h of qa(doc,'#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],[data-ag-pulse-bar="true"]')){
const sr=h?.shadowRoot;if(!sr||deadN(h))continue;
upsert(sr,P_ID,css.pulse);const s=getSt(h,sr);s.b=!0;try{syncPulse(doc,h,sr,s);}finally{s.b=!1;}watchP(h,sr,s);pN+=1;
}
const pP=pePaused(doc,susp);
for(const h of qa(doc,'[data-testid="prism-prompt-enhancer-suite"]')){const tg=h?.shadowRoot||h;if(!tg||deadN(h))continue;setA(h,PP,pP);upsert(tg,E_ID,css.pe);upPe(h,tg);eN+=1;}
for(const h of qa(doc,'[data-testid="ag-prism-dock-host"]')){const sr=h?.shadowRoot;if(!sr||deadN(h))continue;upsert(sr,D_ID,css.dock);dN+=1;}
prune();
}
function destroy(){
dead=!0;uBusy=!1;
for(const[h,s]of pM){clrPulse(h,s.sr,s);dropP(h,s);}
for(const[h,r]of peR){run(()=>rmA(h,PP));run(()=>r.star?.remove?.());run(()=>{if(r.orig){rmA(r.orig,PO);if(r.orig.style)r.orig.style.display='';}});}
peR.clear();for(const s of sts)run(()=>s?.remove?.());sts.clear();pN=0;eN=0;dN=0;
}
return{sync,setSuspended,destroy,getDebugState:()=>({polarity:lPol,preset:lPr,suspended:susp,pulseHostsStyled:pN,promptEnhancerStyled:eN,dockHostsStyled:dN,injectedStyleCount:sts.size,pulseObservers:pM.size,pulseResizeObservers:[...pM.values()].filter((s)=>s.r).length,touchedRoots:pM.size,peIconsUpgraded:peR.size,cachedPolarities:Object.keys(cCache).length})};
}
mods.prismCompat={readLiveQuotas,readHomeTelemetry,readRealUsageBreakdown,formatCompactTokens,requestUsageSummary,forceRefreshQuotas,getQuotaRefreshState,mountQuotaRefreshBtn};
mods.createPrismCompatController=createPrismCompatController;
})(typeof window!=='undefined'?window:globalThis);

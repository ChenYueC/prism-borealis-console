(function(root){
'use strict';
if(!root)return;
const mods=root.__agPrismBorealisModules||(root.__agPrismBorealisModules={});
if(mods.homeStage)return;
const isFn=(f)=>typeof f==='function';
function createHomeStageController(doc,{onPresetSelected:onPS}={}){
const hh=mods.homeHelpers||{},ht=mods.homeTheater||{},u=hh.u||{};
const P_IDS=hh.PRESET_IDS||['terracotta','lilac_mint','porcelain','deep_night'],P_SP=hh.PRESET_SPECS||{};
const normPr=hh.normalizePresetId||((id)=>(P_SP[id]?id:'terracotta')),resolveStudio=hh.resolveStudio;
const{T,qs,sa,ga,ra,rect,addAll,hasHole,isMOff,bindTpSurge,rAF,cAF}=u;
const mk=(t,c,a,txt)=>u.mkNode(doc,t,c,a,txt),vw=()=>Number(root.innerWidth)||1280,nM=()=>Date.now(),mr=Math.round;
const IB_SEL=T('agent-input-box'),CV_SEL=T('conversation-view'),TB_SEL=`${T('sidebar-toggle')},${T('toggle-sidebar-button')}`,NAV_SEL=`${T('sidebar-split')}>div:first-child,${T('conversation-row-sidebar')},.ag-prism-part-conv-row,.ag-pp-cw,a[href*="/c/"],${T('nav-back-button')},${T('nav-forward-button')}`,ACT_A='data-ag-borealis-home-active',PR_A='data-ag-borealis-preset',PAS={passive:true};
const ui={},st={presetId:'terracotta',polarity:ga(doc?.documentElement,'data-ag-borealis-polarity')==='dark'?'dark':'light'};
let ef=null,eo=null,ep=null,epop=null,epi=null,ecl=null,egl=null,eth=null,eas=null,eit=null,eis=null,ejl=null,egz=null,elv=null;
let appPr='',appPol='',skinId=ht.readSavedSkin?.()||'classic',whipRgb=[0.32,0.59,1];
let susp=false,eSu=false,vSu=false,vtS=false,vtT=0,parkTmr=0,parkEco=false,pShk=false,red=false,eRd=false,pHid=!!doc?.hidden,dead=false;
let cFoc=false,compF=false,navOut=false,cRdy=false,wasAct=false,lOrb=null,lConv=false,lSC=0;
let lastDraftAt=0,lHA=0,cached=false,rCalm=0,rPend=0,rCol='',oRdy=false,oHeal=false;
let gen=0,homeW=0,uReqAt=0,sAt=0,uSig='',sId=0,sSw=0,bgT=0,ro=null,tx=-999,ty=-999;
let layRaf=0,lPr=false,lSn=false,wR1=0,wR2=0,wR3=0;
const vReq={pile:false,normal:false};
let pBtns=[],sBtns=[],lsns=[],vtL=[];
const tmrs=new Set(),asTmrs=new Set();
const htmlEl=()=>doc?.documentElement,dSub=()=>elv?.getRestSubtitle?.()||ht.DEFAULT_SUBTITLE,yld=()=>{eth?.yieldActivity?.();elv?.noteActivity?.();};
const nF=(fn)=>(rAF&&isFn(root.requestAnimationFrame)?rAF(fn):(fn(),0)),cTo=(id)=>id&&root.clearTimeout?.(id),mid=(r)=>({x:r.left+r.width*.5,y:r.top+r.height*.5});
const aG=(g0)=>!dead&&gen===g0&&isLive()&&!vSu;
const addT=(s,fn,ms)=>{if(!isFn(root.setTimeout))return 0;const id=root.setTimeout(()=>{s.delete(id);if(!dead)fn();},ms);s.add(id);return id;};
const after=(fn,ms)=>addT(tmrs,fn,ms),aA=(fn,ms)=>addT(asTmrs,fn,ms),clrSet=(s)=>{for(const id of s)cTo(id);s.clear();},clrT=(id)=>{if(id){tmrs.delete(id);cTo(id);}},clrAs=(id)=>{if(id){asTmrs.delete(id);cTo(id);}return 0;},clrPark=()=>{parkTmr=clrAs(parkTmr);};
const hideCv=(c)=>{if(c?.style){c.style.transition=red?'':'opacity .16s ease';c.style.opacity='0';}};
const showCv=(c)=>{if(!c?.style||c.style.opacity!=='0')return;if(red){c.style.transition=c.style.opacity='';return;}c.style.opacity='1';after(()=>{if(c.style?.opacity==='1')c.style.transition=c.style.opacity='';},180);};
const listen=(t,ev,fn,o)=>{if(t?.addEventListener){t.addEventListener(ev,fn,o);lsns.push([t,ev,fn,o]);}};
const getRail=()=>qs(doc,`${T('sidebar-split')} > div:first-child`),getIB=()=>qs(ui.hh,IB_SEL);
const eRW=()=>ui.railW>=40?ui.railW:(getCol()==='1'?56:252),isRailExp=()=>getCol()!=='1'&&eRW()>120,effPreset=()=>st.presetId,cS=()=>(resolveStudio?resolveStudio(effPreset(),st.polarity):null);
const gaH=(k)=>ga(htmlEl(),k),getCol=()=>gaH('data-ag-borealis-sidebar-collapsed')||gaH('data-ag-cs-sidebar-collapsed')||'0';
const isRed=()=>!!(eRd||isMOff(doc)||gaH('data-ag-borealis-motion')==='reduced');
const isLite=()=>gaH('data-ag-borealis-motion')==='subtle'||gaH('data-ag-br-battery')==='on'||gaH('data-ag-cs-battery')==='on';
const isEco=()=>{const pm=gaH('data-ag-cs-perf-mode');return Boolean(doc?.hidden||gaH('data-ag-br-battery')==='on'||gaH('data-ag-cs-battery')==='on'||pm==='performance'||pm==='eco');};
const pushRed=()=>{red=isRed();for(const x of[ef,eo,ep])x?.setReducedMotion?.(red);elv?.syncMotion?.();};
const stopAnims=()=>{eit?.finish?.();ejl?.stop?.();};
const sAt0=(s)=>{if(!s)return;const h=htmlEl();if(h&&ga(h,PR_A)!==st.presetId)sa(h,PR_A,st.presetId);if(ui.stage){sa(ui.stage,'data-env',s.studioId);sa(ui.stage,'data-drawer',isRailExp()?'open':'closed');}};
const isLive=()=>!!ui.stage?.isConnected,tagAux=(el,w)=>ht.tagHomeAuxDom?.(doc,el,ui,w),surg=()=>mods.homeSurge;
const fireSurge=(cx,cy,p)=>surg()?.triggerSendBreakthrough?.(cx,cy,p),whip=(n,a)=>eo?.triggerWhip?.(n,a);
const pntO=()=>eo?.paintNow?.(),setM=(m)=>eo?.setAiMode?.(m),popA=()=>epop?.getActive?.()||null,popP=()=>epop?.syncPosition?.();
const pLay=()=>ep?.syncLayout?.(),onClk=(el,fn)=>el.addEventListener('click',fn),sGz=(k,x,y)=>egz?.setSource?.(k,x,y),isOff=()=>red||susp;
const setSk=(s,i,p,f)=>eo?.setSkin?.(s,{instant:!!i,persist:!!p,fx:!!f}),pTy=(p)=>root.__agBrAudio?.play?.('toy',{pitch:p});
const P_PITCH={terracotta:.88,lilac_mint:1,porcelain:1.12,deep_night:1.24},S_PITCH={classic:.92,aurora:1.04,mint_sky:1.16,amber_gold:1.28},PROP_PITCH={prism_star:1.22,brace_sculpture:.94,torus_pair:1.08,glass_keycap:1.3};
function sWh(){const pol=cS()?.polarity||st.polarity;whipRgb=ht.resolveWhipTintRgb?ht.resolveWhipTintRgb(pol,skinId):(pol==='dark'?[1,1,1]:[0.32,0.59,1]);if(ui.wc?.style)ui.wc.style.filter='none';eo?.setWhipTintRgb?.(whipRgb);}
const p1=(h)=>{if(!h||dead||doc?.hidden)return;try{if(h.isSuspended?.()){h.setSuspended?.(false);h.setSuspended?.(true);}else h.paintNow?.();}catch{}};
const snapFrames=()=>{if(dead||doc?.hidden)return;const s=cS();if(s)ef?.setPalette?.(s.fluid,true);if(ef?.isSuspended?.())p1(ef);p1(eo);p1(ep);if(ef)for(const c of[ui.bg,ui.sg])showCv(c);if(eo&&oRdy)for(const c of[ui.oc,ui.wc])showCv(c);if(ep)showCv(ui.pr);};
const sSP=(wR=false,sr=rect(ui.stage),ib=getIB(),br0=null,bar0=null)=>{
if(!ui.sw||!sr)return;
const br=br0||rect(ib),bar=bar0||(wR&&eis?rect(ui.br):null);let topY=Infinity;
const probe=(el)=>{const r=el===ib?br:rect(el);if(r&&r.width>10&&r.height>8&&r.top>sr.top+40&&r.top<topY)topY=r.top;};
probe(ui.wsBar||qs(ui.hh,'[data-ag-br-home-ws-bar="1"]'));
if(ui.hh){for(const el of u.qsa(ui.hh,'[data-testid*="project-selector"],[data-testid*="workspace-selector"],[data-testid*="branch-selector"]'))probe(el);const pv=ib?.previousElementSibling;if(pv&&pv!==ui.stage&&pv!==ui.pop&&pv!==ui.greetWrap&&pv!==ui.wsBar)probe(pv);}
probe(ib);if(wR)eis?.syncPosition(sr,br,bar);
if(sr.height>=160&&topY<Infinity)ui.sw.style.setProperty('--ag-br-sub-bottom',`${Math.max(220,Math.min(mr(sr.height-96),mr(sr.bottom-topY+16)))}px`);
};
const setSub=(text,holdMs=3400,pos=false)=>{
if(!ui.sw||!ui.sb||dead)return;
clrT(sId);clrT(sSw);sId=sSw=0;
if(!text)return sa(ui.sw,'data-idle','true');
if(!pos)sL();sa(ui.sw,'data-idle','false');
const swC=(on)=>ui.sb?.classList?.toggle?.('ag-br-sub-swap',on);
if(ui.sb.textContent&&ui.sb.textContent!==text&&!red&&!susp){sa(ui.sb,'data-swapping','true');swC(true);sSw=after(()=>{sSw=0;if(ui.sb){sL();ui.sb.textContent=text;ra(ui.sb,'data-swapping');swC(false);}},120);}
else{ra(ui.sb,'data-swapping');swC(false);ui.sb.textContent=text;}
if(holdMs>0)sId=after(()=>{sId=0;elv?rSub():sa(ui.sw,'data-idle','true');},holdMs);
};
const rSub=()=>(cFoc&&ht.FOCUS_SUBTITLE?setSub(ht.FOCUS_SUBTITLE,0):setSub(dSub(),elv?0:3400));
const gOC=()=>{const r=rect(ui.os);if(r&&r.width>10){const m=mid(r);return(lOrb={cx:m.x,cy:m.y,r:r.width*.5});}const sr=rect(ui.stage);return(lOrb={cx:(sr?.left||0)+(sr?.width||1180)*.62,cy:(sr?.top||0)+(sr?.height||860)*.34,r:68});};
const syncExcl=(ocR)=>{const r=ocR||(ef?.setExclusionZone&&ui.oc?rect(ui.oc):null);if(r?.width>0&&r.height>0){const m=mid(r);ef?.setExclusionZone?.({cx:m.x,cy:m.y,halfW:r.width*.5,halfH:r.height*.5});}};
const runLay=(wp=false,ws=false)=>{if(!ui.stage||dead||!isLive()||vSu)return;const sr=rect(ui.stage),ib=getIB(),br=rect(ib),bar=eis?rect(ui.br):null,ocR=ef?.setExclusionZone&&ui.oc?rect(ui.oc):null,osR=ui.os?rect(ui.os):null;if(osR&&osR.width>10){const m=mid(osR);lOrb={cx:m.x,cy:m.y,r:osR.width*.5};}epi?.invalidateLayout?.();if(ocR)syncExcl(ocR);sSP(true,sr,ib,br,bar);eis?.syncContext?.(ui.hh);eis?.syncBloom({introReady:cRdy,islandOpen:!!popA(),hasPayload:!!ht.hasComposerPayload?.(ib),focused:cFoc});popP();if(wp)pLay();if(ws&&susp)snapFrames();};
const sL=(wp=false,ws=false)=>{if(wp)lPr=true;if(ws)lSn=true;if(layRaf||dead)return;layRaf=nF(()=>{const p=lPr,s=lSn;layRaf=0;lPr=lSn=false;runLay(p,s);});};
const sI=()=>sL();
const getPodium=()=>{const sr=rect(ui.stage);if(!sr||sr.width<10)return null;const o=gOC(),b=rect(getIB());return{cx:o.cx-sr.left,cy:o.cy-sr.top,diameter:Math.max(220,Math.min(sr.width<820?256:392,o.r*5.72)),composerX:b?b.left+b.width*.5-sr.left:sr.width*.5,composerY:b?b.top+b.height*.5-sr.top:sr.height*.78};};
const trigJelly=(btn)=>{if(!btn||red||susp)return;ra(btn,'data-jelly');nF(()=>{if(!dead&&btn.isConnected){sa(btn,'data-jelly','true');after(()=>ra(btn,'data-jelly'),380);}});};
const nD=(b)=>{if(b)lastDraftAt=ht.hasComposerPayload?.(b)?nM():0;};
const hD=(b)=>Boolean(ht.hasComposerPayload?.(b)||(lastDraftAt>0&&nM()-lastDraftAt<1800));
function sDk(dl=false){
const eff=effPreset(),curSk=skinId||'classic';
for(const b of pBtns)sa(b,'aria-pressed',ga(b,'data-preset')===eff);
for(const b of sBtns)sa(b,'aria-pressed',ga(b,'data-skin')===curSk);
const ap=popA();
sa(ui.qb,'data-expanded',ap==='quotas');sa(ui.ob,'data-expanded',ap==='overview');sa(ui.hh,'data-island-open',!!ap);
ef?.setForegroundFocus?.(!!ap);if(dl!==true)sI();
if(ap){yld();nF(()=>{if(dead||popA()!==ap)return;const a=epop?.getTopCenterAnchor?.();if(a)sGz('popover',a.x,a.y);});}
else sGz('popover',null,null);
}
const pushRailWave=(exp)=>{const x=!!exp;if(ui.stage)sa(ui.stage,'data-drawer',x?'open':'closed');ejl?.trigger?.(x);ef?.triggerRailPushWave?.(x);ep?.triggerRailTideWave?.(x);epi?.invalidateLayout?.();if(!red&&!susp&&!navOut)egz?.triggerRailGlance?.(x,gOC());};
const pRS=()=>{const until=nM()+220;if(until>rCalm)rCalm=until;clrT(rPend);const g=gen;rPend=after(()=>{rPend=0;if(!aG(g)||!ui.hh)return;rCol=getCol();tagAux(ui.hh,eRW());sL(true,true);},220);};
function rSt(){
if(dead||!ui.qb||!ui.ob)return false;
const pc=mods.prismCompat,sn=pc?.readHomeTelemetry?.()||{quotas:{},usage:null},qI=[],oI=[];
if(sn.quotas?.gemini)qI.push({dot:'is-cobalt',label:'Gemini',value:`${sn.quotas.gemini.pct}%`});
if(sn.quotas?.partner)qI.push({dot:'is-sage',label:'Claude',value:`${sn.quotas.partner.pct}%`,sepBefore:qI.length>0});
const qCh=ht.fillRuler?.(doc,ui.qb,qI,'配额池'),lv=sn.usage||pc?.readRealUsageBreakdown?.()||null;
const lS=+lv?.sessions||0,lT=+(lv?.totalTokens??lv?.tokens??lv?.total)||0,hL=lS>0||lT>0;
if(lS>0&&lT>0&&ht.writeCachedUsage)uSig=ht.writeCachedUsage(lS,lT,uSig);
const src=hL?{sessions:lS,totalTokens:lT}:(ht.readCachedUsage?.()||null),tok=src?.totalTokens>0?(pc?.formatCompactTokens?.(src.totalTokens)||''):'';
if(src?.sessions>0)oI.push({dot:'',value:String(src.sessions),label:'会话',valFirst:true});
if(tok)oI.push({dot:'',value:tok,label:'',sepBefore:oI.length>0});
const oCh=ht.fillRuler?.(doc,ui.ob,oI,'本地脉搏');
if(qCh!==false||oCh!==false||popA())epop?.refresh?.();
if(!hL){const b=root.__agPrismUsageBridge;if(b?.listSummaries&&(!isFn(b.isOnline)||b.isOnline())&&nM()-uReqAt>1200){uReqAt=nM();const g=gen;pc?.requestUsageSummary?.(()=>{if(!dead&&gen===g)rSt();});}}
return hL;
}
const bM=(node,maxPx=6)=>ht.attachMagnetic6px?.(node,{maxPx,isDisabled:isOff});
function buildBar(){
const bar=mk('div','ag-br-home-bar',{'data-testid':'borealis-home-dock'}),mkB=(c,a)=>mk('button',c,{type:'button',...a});
const mkP=(p)=>{const b=mkB('ag-br-ruler-btn',{'data-panel':p,'data-testid':`borealis-home-${p}-btn`,'data-expanded':'false'});onClk(b,(ev)=>{ev.stopPropagation();root.__agBrAudio?.play?.('tap');trigJelly(b);epop?.open?.(p);});bM(b,6);return b;};
ui.qb=mkP('quotas');ui.ob=mkP('overview');
const ctls=mk('div','ag-br-ruler-controls'),pGrp=mk('div','ag-br-home-dock-group');
for(const pid of P_IDS){
const sp=P_SP[pid];if(!sp)continue;
const btn=mkB('ag-br-swatch-btn',{'data-preset':pid,'aria-label':`Studio preset ${sp.label}`,title:sp.label});
btn.style.background=sp.swatch;bM(btn,4);
onClk(btn,()=>{pTy(P_PITCH[pid]||1);const r=rect(btn),m=r&&mid(r);setPreset(pid);if(!elv)setSub(`已切换至「${sp.label}」画室`);if(m&&!isOff())ef?.triggerRadialPulse?.(m.x,m.y,.86);onPS?.(pid,{originX:m?mr(m.x):void 0,originY:m?mr(m.y):void 0,syncPolarity:false});});
pBtns.push(btn);pGrp.appendChild(btn);
}
const sGrp=mk('div','ag-br-home-dock-group'),oE=root.__agPrismBorealisOrbEngine,sk=oE?.SKINS||{},swM=ht.SKIN_SW||{};
for(const sid of oE?.SKIN_IDS||['classic','aurora','mint_sky','amber_gold']){
const ss=sk[sid],btn=mkB('ag-br-swatch-btn is-pearl',{'data-skin':sid,'aria-label':`Orb skin ${ss?.en||sid}`,title:ss?.name||sid});
btn.style.background=ss?.swatch||swM[sid]||'#c25e28';bM(btn,4);
onClk(btn,()=>{pTy(S_PITCH[sid]||1);skinId=sid;ht.writeSavedSkin?.(sid);setSk(sid,isOff(),1,!isOff());sWh();if(susp)p1(eo);const o=gOC();ef?.triggerRadialPulse?.(o.cx,o.cy,.78);setSub(`极光球已换装「${ss?.name||sid}」丝绒皮肤`);sDk();});
sBtns.push(btn);sGrp.appendChild(btn);
}
addAll(ctls,[pGrp,mk('span','ag-br-group-sep'),sGrp]);
addAll(bar,[ui.qb,mk('span','ag-br-ruler-divider'),ui.ob,mk('span','ag-br-ruler-divider'),ctls]);
ui.br=bar;rSt();return bar;
}
const stopWake=()=>{cAF?.(wR1);cAF?.(wR2);cAF?.(wR3);wR1=wR2=wR3=0;};
function dH(){
gen+=1;cFoc=compF=navOut=false;ra(htmlEl(),ACT_A);clrSet(tmrs);sId=sSw=bgT=rPend=0;
cAF?.(layRaf);layRaf=0;lPr=lSn=false;stopWake();
for(const[t,ev,fn,o]of lsns){try{t?.removeEventListener?.(ev,fn,o);}catch{}}lsns=[];
try{ro?.disconnect?.();}catch{}ro=null;
stopAnims();epi?.stop?.();ecl?.stopRaf?.();epop?.close?.();egz?.clearAll?.();elv?.disarm?.();eth?.setSuspended?.(true);ht.clearHomeAuxDom?.(ui);
if(ui.hh)for(const a of ht.HOME_ATTRS||[])ra(ui.hh,a);
ra(ui.stage,'data-composer-focused');ui.hh=ui.rr=null;
}
const fEng=()=>{
clrPark();for(const x of[eo,ep,ef]){try{x?.destroy?.();}catch{}}eo=ep=ef=null;oRdy=oHeal=false;
for(const k of['oc','wc','pr']){const c=ui[k];if(c){c.width=c.height=0;c.remove?.();ui[k]=null;}}
for(const c of[ui.bg,ui.sg])if(c){c.width=c.height=0;hideCv(c);}
};
const sVF=()=>{clrPark();if(dead||(!eo&&!ep&&!ef))return;parkEco=isEco();parkTmr=aA(()=>{parkTmr=0;parkEco=false;if(!dead&&(cached||vSu))fEng();},parkEco?8000:60000);};
const pStg=()=>{if(!ui.stage)return;dH();vSu=true;aSu(false);ui.stage.remove?.();ui.pop?.remove?.();cached=true;sVF();};
function unmount(){
dH();clrPark();parkEco=false;clrSet(asTmrs);cRdy=cached=oRdy=oHeal=pShk=false;appPr=appPol='';
for(const x of[eit,ejl,eis,eth,ecl,egl,epi,epop,ef,eo,ep,elv]){try{x?.destroy?.();}catch{}}
ef=eo=ep=epop=epi=ecl=egl=eth=eit=eis=ejl=egz=elv=null;
try{eas?.revokeFallbacks?.();}catch{}eas=null;ui.stage?.remove?.();ui.pop?.remove?.();
for(const k of Object.keys(ui))ui[k]=null;pBtns=[];sBtns=[];
}
const syncFoc=(box,on)=>{const c=qs(box,'.surface-composer-card')||qs(ui.hh,'.surface-composer-card'),sc=box?.closest?.('.surface-composer')||qs(ui.hh,'.surface-composer');for(const el of[box,c,sc])if(el)for(const a of['data-ag-br-focused','data-ag-borealis-focused'])on?sa(el,a,'1'):ra(el,a);for(const el of[ui.hh,ui.stage])if(el)on?sa(el,'data-composer-focused','1'):ra(el,'data-composer-focused');};
function fSnd(b0){
const now=nM();if(now-sAt<350)return;
sAt=now;lastDraftAt=0;const box=b0||getIB();root.__agPrismBorealisLastHomeSendAt=now;
try{if(isFn(root.CustomEvent)&&isFn(root.dispatchEvent))root.dispatchEvent(new root.CustomEvent('ag-borealis-home-send',{detail:{at:now,box}}));}catch{}
epop?.close?.();yld();navOut=true;egz?.setLocked?.(true);after(()=>{navOut=false;egz?.setLocked?.(false);},900);
if(red||susp)return;
setM('thinking');whip('centrifugal_fling',{w:[2.2,4.4,3.4],strength:2.1});whip('eye_sweep',1);
epi?.triggerSweep?.(.92,.72);ep?.gentleLiftAll?.(1.6);ef?.triggerSendMorph?.();
const orb=gOC();
if(surg()?.triggerSendBreakthrough)fireSurge(orb.cx,orb.cy,effPreset());
else if(ef?.triggerSendBreakthrough)ef.triggerSendBreakthrough((cS()?.polarity||st.polarity)==='dark'?'#0e111a':'#faf9f7',orb.cx,orb.cy,()=>{ef?.clearSurge?.();},580);
}
function bindHost(h0,g0){
const fR=(exp)=>{const dup=rPend&&ga(ui.stage,'data-drawer')===(exp?'open':'closed');pRS();if(!dup)pushRailWave(exp);};
const kU=()=>{if(!dead&&gen===g0&&!rSt())mods.prismCompat?.requestUsageSummary?.(()=>{if(!dead&&gen===g0)rSt();});};
kU();for(const ms of[220,620,1400,2600,4200])after(kU,ms);
listen(root,'ag-prism-usage-updated',kU,false);
listen(root,'storage',(ev)=>{if(!ev?.key||String(ev.key).includes('usage'))kU();},false);
const aL=(ev,fn,op)=>listen(h0,ev,fn,op),dL=(ev,fn,op)=>listen(doc,ev,fn,op),boxOf=(ev)=>ev?.target?.closest?.(IB_SEL);
aL('pointermove',(ev)=>{if(dead||susp)return;epi?.setPointer?.(ev.clientX,ev.clientY);ef?.setPointer?.(ev.clientX,ev.clientY);elv?.onPointerMove?.(ev);if(Math.hypot(ev.clientX-tx,ev.clientY-ty)>6){tx=ev.clientX;ty=ev.clientY;yld();}},PAS);
aL('pointerdown',()=>!dead&&!susp&&yld(),PAS);
aL('pointerleave',()=>{epi?.setPointer?.(null,null);ef?.setPointer?.(null,null);elv?.onPointerLeave?.();},PAS);
elv?.bindHost?.(h0,listen);
aL('input',(ev)=>{const b=boxOf(ev);if(dead||!b)return;nD(b);sI();if(susp)return;yld();ef?.pulseTypingBeat?.(.9);epi?.triggerKey?.(1);egz?.guideComposer?.(b);},true);
aL('compositionend',(ev)=>{const b=boxOf(ev);if(!dead&&b){nD(b);sI();if(!susp)egz?.guideComposer?.(b);}},true);
aL('focusin',(ev)=>{const b=boxOf(ev);if(!b)return;cFoc=true;nD(b);yld();syncFoc(b,true);ef?.setComposerActive?.(true);if(ht.FOCUS_SUBTITLE)setSub(ht.FOCUS_SUBTITLE,0);if(!compF&&!susp&&!navOut){compF=true;if(eo?.getSnapshot?.()?.aiMode==='idle')setM('wake');}if(!susp)egz?.guideComposer?.(b);sI();},true);
aL('focusout',(ev)=>{const b=boxOf(ev);if(!b||(ev.relatedTarget&&b.contains?.(ev.relatedTarget)))return;cFoc=compF=false;syncFoc(b,false);ef?.setComposerActive?.(false);sGz('typing',null,null);if(!navOut){setM('idle');rSub();}sI();},true);
const onEnter=(ev)=>{if(dead||susp||!ui.hh?.isConnected)return;const t=ev?.target;if(!t||(t!==ui.hh&&!ui.hh.contains?.(t)))return;yld();const b=t.closest?.(IB_SEL)||getIB();if(!b)return;if(ev?.key!=='Enter')return nD(b);if(!ht.isValidHomeEnter?.(doc,b,ev))return;if(!hD(b))return void whip('eye_sweep',1);fSnd(b);};
const onHomeClick=(ev)=>{
if(dead||susp||!ui.hh?.isConnected)return;const t=ev?.target;if(!t||!ui.hh.contains?.(t))return;
const btn=t.closest?.(ht.SEND_SEL);
if(btn){if(btn.disabled||ga(btn,'aria-disabled')==='true')return;const oSt=ga(btn.closest?.('[data-orb-state]'),'data-orb-state');if(oSt==='running'||oSt==='waiting'||oSt==='settling')return;const b=btn.closest?.(IB_SEL)||getIB();if(b&&hD(b))fSnd(b);return;}
const qk=t.closest?.(ht.QUICK_SEL);if(qk&&!qk.closest?.('.ag-br-home-stage-layer,.ag-br-home-pop-layer'))fSnd(getIB());
};
const addTop=(ev,fn)=>{listen(root,ev,fn,true);dL(ev,fn,true);};
addTop('keydown',(ev)=>{if(!ev._agBrHkd){ev._agBrHkd=1;onEnter(ev);}});
addTop('click',(ev)=>{if(!ev._agBrHcl){ev._agBrHcl=1;onHomeClick(ev);}});
const markNav=(t)=>{if(t?.closest?.(NAV_SEL)&&!t.closest?.(TB_SEL)){lSC=nM();lastDraftAt=0;return true;}return false;};
dL('click',(ev)=>{if(dead||susp)return;const t=ev?.target;if(markNav(t))return;const tb=t?.closest?.(TB_SEL);if(tb)fR(ga(tb,'aria-expanded')!=='true');},true);
listen(root,'ag-borealis-sidebar-toggle',(ev)=>{if(!dead&&!susp)fR(!!ev?.detail?.expanded);},false);
dL('pointerdown',(ev)=>{const t=ev?.target;markNav(t);if(popA()&&!epop.contains(t)&&!ui.qb?.contains(t)&&!ui.ob?.contains(t))epop.close();},true);
dL('keydown',(ev)=>{if(ev?.key==='Escape'&&popA())epop.close();},true);
const onReveal=()=>{if(dead||gen!==g0)return;pHid=!!doc?.hidden;if(pHid){elv?.disarm?.();return stopAnims();}elv?.syncMotion?.();ecl?.sync?.(false);egl?.sync?.();rSt();sL(false,true);};
dL('visibilitychange',onReveal,false);listen(root,'focus',onReveal,false);
if(isFn(root.ResizeObserver)){
const rail=getRail();ui.rr=rail;homeW=0;rCol=getCol();
ro=new root.ResizeObserver((es)=>{
if(dead||gen!==g0)return;
const col=getCol();if(col!==rCol){rCol=col;return pRS();}
if(nM()<rCalm)return pRS();
let vC=false,rO=es.length>0;
for(const en of es){
const cr=en.contentRect;
if(en.target===ui.rr){if(!vSu&&cr)ht.syncRailWidth?.(doc,ui,cr.width||0);continue;}
rO=false;
if(en.target===h0){const w=cr?.width||0,h=cr?.height||0;if(w<=0||h<=0||vSu){vC=true;continue;}if(!susp&&w>20&&homeW>20&&Math.abs(w-homeW)>=28)fR(w<homeW);if(w>20)homeW=w;}
}
if(vC){syncVisibility();if(vSu)return;}
if(vSu||rO)return;
tagAux(h0,eRW());sL(false,true);
});
try{ro.observe(h0);const ib=getIB();if(ib)ro.observe(ib);if(ui.wsBar)ro.observe(ui.wsBar);if(rail)ro.observe(rail);}catch{}
}
}
function beginHost(h0){
const h=htmlEl(),pa=ga(h,'data-ag-borealis-polarity');
if((pa==='dark'||pa==='light')&&pa!==st.polarity){st.polarity=pa;const ns=cS();if(ns?.defaultSkin){skinId=ns.defaultSkin;ht.writeSavedSkin?.(skinId);}}
const g0=++gen,spec=cS(),rw=eRW(),ro0=getCol()!=='1'&&rw>120;
pHid=!!doc?.hidden;red=isRed();rCol=getCol();ui.hh=h0;
bindTpSurge?.(effPreset);root.__agBrTriggerHomeSend=(b)=>fSnd(b);
sa(h0,'data-ag-br-home-ready','1');sa(h,ACT_A,'1');sa(h,PR_A,st.presetId);
return{g0,spec,ro0,rw};
}
const postLay=(h0,g0,snap)=>after(()=>{if(!aG(g0))return;tagAux(h0,eRW());sL(true,!!snap);},160);
const glLost=()=>Boolean(ui.oc?.getContext?.('webgl2')?.isContextLost?.());
const orbLost=()=>Boolean(!eo||!ui.oc||!ui.wc||glLost()||(oRdy&&!eo.isReady?.()));
const mkOrbCvs=(hid)=>{ui.oc=mk('canvas','ag-br-home-orb-canvas',{id:'orb','aria-label':'Borealis 3D Velvet Orb'});ui.oc.addEventListener?.('pointerdown',()=>pTy(1.02),PAS);ui.wc=mk('canvas','ag-br-home-whip-canvas');if(hid){hideCv(ui.oc);hideCv(ui.wc);}};
const fbPx=(rel)=>`data:image/png;base64,${String(rel).includes('normal')?'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNoaPj/HwAGggL/s75RMwAAAABJRU5ErkJggg==':'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNoaGj4DwAFhAKAjM1mJgAAAABJRU5ErkJggg=='}`;
const deferIdle=(g0,ms,fn)=>after(()=>{if(!aG(g0))return;const go=()=>{if(aG(g0))fn();};if(isFn(root.requestIdleCallback))root.requestIdleCallback(go,{timeout:140});else go();},ms);
const bE=(g0,spec,rec)=>{
const rF=()=>{if(aG(g0)&&!ef){iFl(cS()||spec,isRailExp());sL(false,susp);}};
const rO=()=>{if(aG(g0)&&(rec?orbLost():!eo)){mOb(cS()||spec,rec);wOb(g0);}};
const rP=()=>{if(aG(g0)&&!ep){iPr(cS()||spec);sL(true,susp);}};
if(rec&&!eo&&!ep&&!ef){nF(()=>{rF();rO();nF(rP);});return;}
if(!ef)after(rF,16);
if(rec?orbLost():!eo)deferIdle(g0,rec?40:160,rO);
if(!ep)deferIdle(g0,rec?80:240,rP);
};
const wE=()=>{
stopWake();
const ok=()=>!dead&&!susp&&isLive()&&!doc?.hidden;
if(!ok())return;
if(ui.od?.style)ui.od.style.opacity=ui.od.style.transform='';
const s3=()=>{wR3=0;if(ok()&&ep){ep.setSuspended?.(false);pLay();showCv(ui.pr);}};
const s2=()=>{wR2=0;if(!ok())return;if(eo){eo.setSuspended?.(false);setM('idle');pntO();if(oRdy){showCv(ui.oc);showCv(ui.wc);}}wR3=nF(s3);};
wR1=nF(()=>{wR1=0;if(!ok())return;if(ef){ef.setSuspended?.(false);showCv(ui.bg);showCv(ui.sg);}pushRed();ecl?.sync?.(false);elv?.syncMotion?.();eth?.setSuspended?.(false);sL(false);wR2=nF(s2);});
};
const wBg=(cv)=>{if(!cv||cv._agBrPodW||!isFn(cv.getContext))return;const og=cv.getContext.bind(cv);cv._agBrPodW=1;cv.getContext=function(tp,...a){const c=og(tp,...a);if(tp!=='2d'||!c||c._agBrPodC)return c;c._agBrPodC=1;let fl=0;const oR=isFn(c.fillRect)?c.fillRect.bind(c):null,oF=isFn(c.fill)?c.fill.bind(c):null;if(oR)c.fillRect=function(...x){fl=0;return oR(...x);};if(oF)c.fill=function(...x){fl+=1;if(fl===2&&st.polarity==='light'&&effPreset()==='deep_night'){const pc=cS()?.podiumColor;if(pc)c.fillStyle=pc;}return oF(...x);};return c;};};
function iFl(spec,ro0){const fE=root.__agPrismBorealisFluidEngine;if(ef||!fE?.createFluidBackdrop||!ui.bg||!ui.sg)return;try{wBg(ui.bg);ef=fE.createFluidBackdrop(ui.bg,ui.sg,spec.fluid,false,ro0,susp);ef?.setPodiumAnchorProvider?.(getPodium);ef?.setPalette?.(spec.fluid,true);ef?.setReducedMotion?.(red);ef?.setSuspended?.(susp);if(susp)p1(ef);else ef?.paintNow?.();showCv(ui.bg);showCv(ui.sg);}catch{ef=null;}}
function iPr(spec){const pE=root.__agPrismBorealisProps3DEngine,hs=ht.PROP_HINTS||{};if(ep||!pE?.createProps3DStage||!ui.stage)return;if(!ui.pr||!ui.pr.parentElement){ui.pr=mk('canvas','ag-br-home-props-canvas');hideCv(ui.pr);ui.stage.insertBefore(ui.pr,ui.sg?.nextSibling||null);}else hideCv(ui.pr);try{const lb=(q)=>q?.label||'陶瓷雕塑';ep=pE.createProps3DStage({canvas:ui.pr,stageEl:ui.stage,initialEnv:spec.propsEnv,getOrbCircle:gOC,initialSuspended:susp,interactiveUiSelector:ht.PROPS_UI_SEL,onDragLook(cx,cy,q){sGz('drag',cx,cy);ef?.setSculptureProximity?.(cx,cy);if(cx!=null&&q)setSub(`极光球正盯着手中 360° 翻滚的「${lb(q)}」，松手感受失重流体阻尼！`,0);else rSub();},onSculptureHover(q){sa(ui.hh,'data-prop-hover',!!q);if(q){setSub(`${lb(q)} · ${hs[q.id]||q.hint||'轻弹失重自转 · 按住 360° 悬浮翻滚把玩'}`,0);if(u.fin(q.screenX)&&u.fin(q.screenY))sGz('hover',q.screenX,q.screenY);}else{sGz('hover',null,null);ef?.setSculptureProximity?.(null,null);rSub();}},onSculptureTap(q,x,y){yld();pTy(PROP_PITCH[q?.id]||1.06);eo?.glanceAt?.(x,y,760);ef?.triggerRadialPulse?.(x,y,.55);setSub(`「${lb(q)}」在失重空间里轻盈旋身，极光球正好奇地瞥向它`,3200);},onOrbGraze(cx,cy,q){pTy(1.32);eo?.triggerPropBump?.(cx,cy);setSub(`${lb(q)} 轻掠极光球安全圈，激起一缕清透张力丝带`,3400);}});ep?.setReducedMotion?.(red);ep?.setSafeLeftInset?.(0,true);if(susp)p1(ep);else ep?.paintNow?.();showCv(ui.pr);}catch{ep=null;}}
function mOb(spec,rec){
const oE=root.__agPrismBorealisOrbEngine;if(!oE?.createBorealisOrbHost||!ui.oa)return;
try{eo?.destroy?.();}catch{}eo=null;oRdy=false;
if(rec||!ui.oc||!ui.wc||glLost()){ui.oc?.remove?.();ui.wc?.remove?.();mkOrbCvs(true);addAll(ui.oa,[ui.oc,ui.wc]);}else{hideCv(ui.oc);hideCv(ui.wc);}
if(!eas)eas=ht.createVelvetAssetLoader?.({isAlive:()=>!dead&&!!ui.stage,after:aA,markReq(rel){const s=String(rel);if(s.includes('pile'))vReq.pile=true;if(s.includes('normal'))vReq.normal=true;}})||null;
const loadUrl=(rel)=>(!eas?Promise.reject(new Error('no_asset_loader')):!rec?eas.loadAssetUrl(rel):new Promise((res)=>{let ok=0;const t=aA(()=>{if(!ok){const u0=fbPx(rel);if(u0){ok=1;res(u0);}}},900);Promise.resolve(eas.loadAssetUrl(rel)).then((ur)=>{if(!ok){ok=1;clrAs(t);res(ur);}});}));
try{
eo=oE.createBorealisOrbHost({orbCanvas:ui.oc,whipCanvas:ui.wc,initialSkin:skinId,initialBgHex:spec.baseBg,initialRimTint:spec.rimTint,initialRimStrength:spec.rimStrength,initialSuspended:susp,loadAssetUrl:loadUrl,
onReady(){if(dead||!eo)return;oRdy=true;oHeal=false;const cur=cS();red=isRed();eo.setReducedMotion?.(red);if(skinId)setSk(skinId,1,0,0);eo.setBgHex?.(cur.baseBg,true,false);eo.setRimTint?.(cur.rimTint,cur.rimStrength,true);sWh();if(!doc?.hidden&&isLive()){if(susp)p1(eo);else pntO();showCv(ui.oc);showCv(ui.wc);}sDk();},
onSkinChange:()=>{sWh();sDk();},onTiltChange:(v)=>sa(ui.or,'data-visible',!!v),onRetreatChange:(v)=>sa(ui.hh,'data-retreating',!!v)});
eo?.setReducedMotion?.(red);
}catch{eo=null;}
}
const wOb=(g0)=>after(()=>{if(!aG(g0)||doc?.hidden)return;if(eo?.isReady?.()){if(!susp&&eo.getDrawCount?.()===0)wE();}else if(!oHeal){oHeal=true;mOb(cS(),true);}},1400);
function mount(h0){
if(dead||!h0||!resolveStudio||(ui.hh===h0&&isLive()))return;
clrPark();
if(cached&&ui.stage){
const{g0,spec,ro0,rw}=beginHost(h0);
cached=false;cRdy=true;
sa(ui.stage,'data-env',spec.studioId);sa(ui.stage,'data-drawer',ro0?'open':'closed');
h0.insertBefore(ui.stage,h0.firstChild||null);if(ui.pop)h0.appendChild(ui.pop);tagAux(h0,rw);
bindHost(h0,g0);vSu=false;aSu(false);bE(g0,spec,true);
if(eo&&skinId&&eo.getSkin?.()!==skinId)setSk(skinId,1,0,0);
if(appPr!==effPreset()||appPol!==st.polarity){ecl?.syncPresetDefault?.(spec.defaultClockShape,true);applyStudio(true,false);}
else{pushRed();sWh();sDk(true);epi?.snapRest?.();}
ecl?.sync?.(false);egl?.sync?.();sL(true,susp);
if(!susp){eth?.setSuspended?.(false);elv?.onHomeEnter?.(true);setSub(dSub(),elv?0:4200,true);}
wOb(g0);return postLay(h0,g0,0);
}
if(ui.stage)unmount();
const{g0,spec,ro0,rw}=beginHost(h0);
appPr=effPreset();appPol=st.polarity;
ui.stage=mk('section','ag-br-home-stage-layer',{'data-testid':'borealis-home-stage','data-env':spec.studioId,'data-drawer':ro0?'open':'closed'});
ui.pop=mk('section','ag-br-home-pop-layer',{'data-testid':'borealis-home-pop-layer'});
ui.bg=mk('canvas','ag-br-home-bg-canvas',{id:'fluidBgCanvas'});
ui.sg=mk('canvas','ag-br-home-surge-canvas');ui.pr=mk('canvas','ag-br-home-props-canvas');hideCv(ui.pr);
addAll(ui.stage,[ui.bg,ui.sg,ui.pr]);
const rd=()=>red,sp=()=>susp;
ejl=ht.createHomeRailJellyController?.(doc,{getStage:()=>ui.stage,isReduced:rd,isSuspended:sp,onSettled(){sL(false);}})||null;
if(ejl?.el)ui.stage.appendChild(ejl.el);
egz=ht.createOrbGazeController?.({applyTarget:(x,y)=>eo?.setExternalLookTarget?.(x,y)})||null;
const tEl=mk('h1','ag-br-home-title',{'aria-label':'Make it real'}),hLv=mods.homeLiving,tOpt={getSpec:cS,isSuspended:sp,isReduced:rd,onFlip(t,i,m){yld();sL();if(m)elv?.onTitleFlip?.();}};
epi=hLv?.createLivingTitleController?.(doc,tEl,tOpt)||hh.createWingPianoController?.(doc,tEl,tOpt)||null;
elv=hLv?.createHomeLivingController?.(doc,{getPreset:effPreset,getOrbC:gOC,isBusy:()=>!!(cFoc||popA()||navOut),isFocused:()=>cFoc,isSuspended:sp,isReduced:rd,setGaze:sGz,getOrb:()=>eo,setSub,getTitleCtrl:()=>epi,sendSel:ht.SEND_SEL})||null;
ui.os=mk('span','ag-br-home-orb-slot',{'data-testid':'borealis-home-orb'});
mkOrbCvs(true);
ui.or=mk('button','ag-br-orb-reset-btn',{type:'button','data-visible':'false','aria-label':'Reset orb orientation'},'↺ 回正');
bM(ui.or,5);
onClk(ui.or,(ev)=>{ev.stopPropagation();pTy(.86);eo?.resetOrientation?.();if(susp)p1(eo);sa(ui.or,'data-visible','false');setSub('3D 丝绒极光球已轻盈回正');});
ui.oa=addAll(mk('span','ag-br-orb-anchor'),[ui.oc,ui.wc]);
ui.od=addAll(mk('span','ag-br-orb-drop'),[ui.oa,ui.or]);
ui.os.appendChild(ui.od);
const hR=addAll(mk('div','ag-br-home-hero'),[tEl,ui.os]);
ui.sb=mk('p','ag-br-home-subtitle');ui.sw=addAll(mk('div','ag-br-home-subtitle-wrap',{'data-idle':'true'}),[ui.sb]);
ecl=ht.createClockController?.(doc,{isReduced:rd,isSuspended:sp,after,onInteract(r,m,msg){yld();pTy(m?1.16:.84);if(r){const c=mid(r);ef?.triggerRadialPulse?.(c.x,c.y,m?.85:.65);if(m)ef?.pulseTypingBeat?.(.5);}if(m)ep?.gentleLiftAll?.(.7);setSub(msg);}})||null;
ecl?.syncPresetDefault?.(spec.defaultClockShape,true);
egl=ht.createGlanceRowController?.(doc,{isReduced:rd,isSuspended:sp,onJump(){lSC=nM();lastDraftAt=0;}})||null;
eis=ht.createInspirationRowController?.(doc,{isDisabled:isOff,onSelect(d){const b=getIB();yld();root.__agBrAudio?.play?.('tap');if(b&&ht.writeComposerDraft?.(doc,b,d.promptSeed)){cFoc=true;nD(b);syncFoc(b,true);ef?.setComposerActive?.(true);egz?.guideComposer?.(b);}ep?.gentleLiftAll?.(1.4);whip('poke_snap',{p:[.15,-.25,.94],strength:1.05});ef?.pulseTypingBeat?.(.85);epi?.triggerKey?.(1);setSub('已填入起步灵感，可直接补充细节或回车发送',3600);sI();},onRefresh(){pTy(1.18);yld();setSub('已换一批工作区起手灵感',2600);}})||null;
addAll(ui.stage,[hR,ui.sw,ecl?.el,egl?.el,eis?.el,buildBar()].filter(Boolean));
h0.insertBefore(ui.stage,h0.firstChild||null);h0.appendChild(ui.pop);tagAux(h0,rw);
if(isFn(mods.createHomeStatsPopoversController)){try{epop=mods.createHomeStatsPopoversController(doc,{hostEl:ui.pop,getStageCenterX:()=>{const sr=rect(ui.stage);return sr&&sr.width>10?sr.left+sr.width*.5:vw()*.5;},isReducedMotion:isOff,onStateChange:()=>sDk()});}catch{epop=null;}}
bE(g0,spec,false);
eth=ht.createIdleTheaterController?.(doc,{isSuspended:sp,isReduced:()=>red||isLite(),isBusy:()=>!!(cFoc||popA()||navOut),spinSculpture:(i)=>ep?.triggerShowcaseSpin?.(i)||null,orbLookAt:(x,y)=>sGz('idle',x,y),orbHappy:()=>eo?.setExpression?.('happy',false),sweepTitle:(a,d)=>epi?.triggerSweep?.(a,d),orbRibbonFlourish:()=>{whip('pet_ribbon',false);whip('eye_sweep',1);}})||null;
bindHost(h0,g0);pushRed();epi?.snapRest?.();sDk();
eit=ht.createHomeIntroController?.(doc,{getStage:()=>ui.stage,getOrbDrop:()=>ui.od,setFluidIntro:(s)=>ef?.setIntroState?.(s),setPianoIntro:(t,ez)=>epi?.setIntroAt?.(t,ez),clearPianoIntro:()=>epi?.clearIntro?.(),getComposerEls:()=>[getIB(),ui.wsBar,ui.sw].filter(Boolean),getChromeEls:()=>[ui.br,ecl?.el,egl?.el].filter(Boolean),isReduced:rd,isSuspended:sp,onComposerReady:()=>{cRdy=true;sI();},onDone:()=>{cRdy=true;sI();}})||null;
if(eit)eit.start();else{cRdy=true;sI();}
if(!susp){elv?.onHomeEnter?.(false);setSub(dSub(),elv?0:5200);}
postLay(h0,g0,1);
}
const shakeStudio=()=>{if(dead||red||susp||!isLive())return;ep?.gentleLiftAll?.(1.45);ep?.triggerShowcaseSpin?.();const o=gOC();ef?.triggerRadialPulse?.(o.cx,o.cy,.72);};
function applyStudio(inst,chg){
const s=cS();if(!s)return;
appPr=effPreset();appPol=st.polarity;sAt0(s);
const snap=!!(inst||(susp&&!vtS)||red),vtSnap=!!(!snap&&vtS),hard=snap||vtSnap;
if(ui.hh?.style){if(chg&&!hard){ui.hh.style.transition='background-color .42s ease,color .32s ease';clrT(bgT);bgT=after(()=>{bgT=0;if(ui.hh?.style)ui.hh.style.transition='';},460);}else if(bgT){clrT(bgT);bgT=0;ui.hh.style.transition='';}}
eo?.setBgHex?.(s.baseBg,hard,!hard);eo?.setRimTint?.(s.rimTint,s.rimStrength,hard);sWh();
(ep?.setStudioEnv||ep?.setEnv)?.call(ep,s.propsEnv,hard);
if(hard){if(chg&&vtS&&!red)pShk=true;ef?.setPalette?.(s.fluid,true);if(vtSnap)snapFrames();sL(false,susp);}
else{if(chg)shakeStudio();ef?.transitionToStudio?.(s.fluid,false,sI);}
epi?.snapRest?.();if(!hard)epi?.triggerSweep?.(.72,.85);sDk(inst);
}
const syncStudioSkin=(s,persist,snap)=>{if(!s?.defaultSkin)return;skinId=s.defaultSkin;if(persist)ht.writeSavedSkin?.(skinId);setSk(skinId,snap||isOff(),persist,0);};
function syncStudio(p,nid){
const pid=normPr(nid),np=p==='light'?'light':'dark';
if(!P_SP[pid])return;
const chg=pid!==st.presetId,pChg=np!==st.polarity;
if(!chg&&!pChg)return;
st.presetId=pid;st.polarity=np;
const s=cS(),live=!!ui.stage&&!cached;
if(chg||(pChg&&np==='dark'))syncStudioSkin(s,true,!live);
ecl?.syncPresetDefault?.(s.defaultClockShape,!live);
if(live){applyStudio(false,true);if(chg){elv?.onStudioSwitch?.();if(!cFoc&&!susp)rSub();}}
}
const setPreset=id=>syncStudio(st.polarity,id),setPolarity=p=>syncStudio(p,effPreset());
function aSu(cs){
const next=!!(eSu||vSu||vtS),wasH=pHid;pHid=!!doc?.hidden;
if(next&&(cached||vSu)&&parkTmr&&!parkEco&&isEco())sVF();
if(next===susp){if(next&&!vSu&&!vtS&&!pHid&&isLive()&&(wasH||eo?.getDrawCount?.()===0||ep?.getDrawCount?.()===0))snapFrames();return;}
susp=next;
if(susp){stopWake();for(const x of[eo,ep,ef])x?.setSuspended?.(true);stopAnims();epi?.stop?.();ecl?.stopRaf?.();elv?.disarm?.();eth?.setSuspended?.(true);if(cs)surg()?.clear?.();}
else wE();
}
function setVtSusp(flag){
if(dead)return;
vtT=clrAs(vtT);const nx=!!flag;
if(nx)vtT=aA(()=>{vtT=0;setVtSusp(false);},1200);
if(vtS===nx)return;
vtS=nx;aSu(false);
if(!nx&&pShk){pShk=false;if(!dead&&!red&&!susp&&isLive()){shakeStudio();epi?.triggerSweep?.(.72,.85);}}
}
const onVtP=()=>setVtSusp(true),onVtR=()=>setVtSusp(false);
for(const t of(doc&&doc!==root?[root,doc]:[root])){if(t?.addEventListener){t.addEventListener('ag-br:vt-pause',onVtP,false);vtL.push([t,'ag-br:vt-pause',onVtP]);t.addEventListener('ag-br:vt-resume',onVtR,false);vtL.push([t,'ag-br:vt-resume',onVtR]);}}
function fLF(){
const now=nM(),hasCv=!!qs(doc,CV_SEL),hasIntent=lastDraftAt>0&&now-lastDraftAt<3500,navGuard=now-lSC<3500;
if(wasAct){
lHA=now;wasAct=false;
if(!hasCv&&hasIntent&&!navGuard)for(const ms of[120,450])aA(()=>{const h0=qs(doc,'.agy-home');if(lHA>0&&(!h0||!ht.isHomeVis?.(h0))&&qs(doc,CV_SEL))fLF();},ms);
}
if(!hasCv||!hasIntent||navGuard||!(lHA>0&&now-lHA<=900)||red||eSu||now-sAt<1800||surg()?.isActive?.())return;
lHA=0;lastDraftAt=0;sAt=now;root.__agPrismBorealisLastHomeSendAt=now;
const o=lOrb||gOC();fireSurge(o.cx,o.cy,effPreset());
}
const maybeBloom=(fc)=>{if(fc&&!red&&!susp)nF(()=>{if(!dead&&isLive()&&!susp){setM('wake');epi?.triggerSweep?.(.68,.72);}});};
function syncVisibility(){
if(dead)return;
bindTpSurge?.(effPreset);
const html=htmlEl(),h0=qs(doc,'.agy-home');
if(!h0){fLF();lConv=!!qs(doc,CV_SEL);if(ui.stage&&!cached)pStg();return;}
if(hasHole(doc)){wasAct=false;lHA=0;if(ui.stage&&!cached)pStg();return;}
if(h0!==ui.hh&&root.location?.pathname==='/'&&!h0.hidden&&ga(h0,'aria-hidden')!=='true'&&!qs(doc,CV_SEL))sa(html,ACT_A,'1');
if(!(ht.isHomeVis?ht.isHomeVis(h0):true)){
fLF();lConv=!!qs(doc,CV_SEL);
if(!vSu||ga(html,ACT_A)==='1'){vSu=true;ra(html,ACT_A);ht.clearHomeAuxDom?.(ui);}
aSu(false);sVF();return;
}
clrPark();const wasV=vSu,fc=lConv;vSu=false;lConv=false;lHA=0;
if(ui.hh!==h0||!isLive()){if(!cached)aSu(false);mount(h0);maybeBloom(fc);}
else{
if(ga(html,ACT_A)!=='1')sa(html,ACT_A,'1');
pushRed();
const col=getCol();if(col!==rCol){rCol=col;pRS();}
const r=getRail();if(r!==ui.rr&&ro){if(ui.rr)ro.unobserve?.(ui.rr);ui.rr=r;if(r)ro.observe(r);}
if(wasV){
aSu(false);bE(gen,cS(),true);
if(eo&&skinId&&eo.getSkin?.()!==skinId)setSk(skinId,1,0,0);
if(appPr!==effPreset()||appPol!==st.polarity)applyStudio(true,false);else{epi?.snapRest?.();sDk(true);}
ecl?.sync?.(false);
}
rSt();egl?.sync?.();
if(wasV){tagAux(h0,eRW());sL(true,susp);maybeBloom(fc);}
else if(nM()>=rCalm){tagAux(h0,eRW());sL(false,false);}
}
wasAct=true;root.__agPrismBorealisLastHomeActiveAt=nM();
}
function setReducedMotion(f){eRd=!!f;pushRed();if(red){stopAnims();epi?.snapRest?.();surg()?.clear?.();}}
function setSuspended(f){eSu=!!f;aSu(!!f);}
const warmV=(n)=>{const b=root.__agPrismBorealisAssetBridge;if(!b?.loadAssetObjectUrl)return n<2&&aA(()=>warmV(n+1),600);for(const f of['velvet_micro_pile_2k.webp','velvet_micro_normal_2k.webp']){try{Promise.resolve(b.loadAssetObjectUrl(f,'borealis')).catch(()=>!n&&aA(()=>warmV(1),800));}catch{}}};
aA(()=>warmV(0),450);
return{
syncVisibility,syncStudio,setPreset,setPolarity,setReducedMotion,setSuspended,
isHomeVisible:()=>!!(ui.hh&&!vSu),
setOrbSkin:(sid,opts)=>{skinId=sid||'classic';ht.writeSavedSkin?.(skinId);const res=eo?.setSkin?.(skinId,opts)||skinId;sWh();if(susp)p1(eo);sDk();return res;},
pokeOrb:()=>{pTy(1.02);return whip('poke_snap');},triggerOrbAction:(n)=>eo?.playAction?.(n)||false,
triggerPropSpin:(i)=>ep?.triggerShowcaseSpin?.(i)||null,triggerIdleBeat:(i)=>eth?.triggerIdleBeat?.(i)||null,
triggerPianoKeyRipple:(a)=>epi?.triggerKey?.(a),playIntro:()=>eit?.start?.(),triggerRailPushWave:pushRailWave,
playReturnBloom(){if(dead||susp||red)return;navOut=false;egz?.setLocked?.(false);setSub(dSub(),elv?0:4200,true);setM('wake');eo?.setExpression?.('happy',false);ef?.playReturnBloom?.(370);ep?.playReturnBloom?.();epi?.triggerSweep?.(.7,.74);ef?.pulseTypingBeat?.(.5);sI();},
openStatsPopover:(k)=>epop?.open?.(k),
getDebugState(){
const os=eo?.getSnapshot?.()||null,sp=cS(),th=eth?.getStats?.()||{beatCount:0,lastLabel:null},cs=ecl?.getState?.()||{shape:'Cookie7Sided',analog:false},gd=(x)=>x?.getDrawCount?.()??0,gs=(x)=>x?.getState?.()||null,su=(x)=>!!x?.isSuspended?.();
return{mounted:isLive(),cached,homeVisible:!!(ui.hh&&!vSu),vramFreed:!eo&&!ep&&!ef,presetId:effPreset(),studioEnv:sp?.studioId||null,polarity:sp?.polarity||st.polarity,suspended:susp,vtSuspended:vtS,reducedMotion:red,backdropEngine:ef?'fluid-1d-verbatim':'none',backdropDraws:gd(ef),wingCharCount:epi?.getCount?.()??0,activeStatsPopover:popA(),clockShape:cs.shape,clockAnalog:cs.analog,intro:gs(eit)||{done:true,active:false,durationMs:800},inspireCount:eis?.getCount?.()??0,inspireVisible:!!eis?.isVisible?.(),inspirePage:eis?.getPage?.()??0,glance:gs(egl),gazeSource:egz?.getActiveSource?.()||null,railJelly:ejl?.getStats?.()||null,idleTheater:th,living:gs(elv),whipTintRgb:whipRgb,homeSurge:surg()?.getDebugState?.()||null,orb:eo?{engine:'v7-verbatim',ready:!!eo.isReady?.(),skinId:eo.getSkin?.()||skinId,glError:os?os.glError:0,drawCount:gd(eo),suspended:su(eo),velvetAssetsRequested:{...vReq},snapshot:os}:null,props:ep?{engine:'r21-three-verbatim',webgl2:true,glError:ep.getGlError?.()??0,drawCount:gd(ep),suspended:su(ep),sculptures:ep.getSnapshots?.()||[]}:null};
},
destroy(){if(dead)return;dead=true;vtS=false;clrPark();vtT=clrAs(vtT);for(const[t,ev,fn]of vtL){try{t?.removeEventListener?.(ev,fn,false);}catch{}}vtL=[];unmount();surg()?.destroy?.();try{delete root.__agPrismBorealisHomeSurge;delete root.__agPrismBorealisLastHomeActiveAt;delete root.__agBrTriggerHomeSend;}catch{}},
};
}
mods.homeStage={createHomeStageController,PRESET_IDS:mods.homeHelpers?.PRESET_IDS||['terracotta','lilac_mint','porcelain','deep_night']};
})(typeof window!=='undefined'?window:globalThis);

(function(root){
'use strict';
if(!root)return;
const mods=root.__agPrismBorealisModules||(root.__agPrismBorealisModules={});
if(mods.homeStage)return;
const isFn=(f)=>typeof f==='function',F=false,Y=true,V3='velvet3d',BPR='__agPrismBorealis';
function createHomeStageController(doc,opts){
const{onPresetSelected:onPS,onSkinSelected:onSS,onOrbModeSelected:onOM,initialSkin:iSk,initialOrbMode:iOM,themePrefs:tPf}=opts||{},hh=mods.homeHelpers||{},ht=mods.homeTheater||{},u=hh.u||{};
const P_IDS=hh.PRESET_IDS||['terracotta','lilac_mint','porcelain','deep_night'],P_SP=hh.PRESET_SPECS||{},normPr=hh.normalizePresetId||((id)=>(P_SP[id]?id:'terracotta')),rSt0=hh.resolveStudio;
const{T,qs,sa,ga,ra,rect,addAll,hasHole,isMOff,bindTpSurge,rAF,cAF}=u,mk=(t,c,a,txt)=>u.mkNode(doc,t,c,a,txt),mkC=(c,a)=>mk('canvas',c,a),vw=()=>Number(root.innerWidth)||1280,nM=()=>Date.now(),mr=Math.round;
const DA='data-ag-',BR=(s)=>DA+'borealis-'+s,CS=(s)=>DA+'cs-'+s,AB=(s)=>DA+'br-'+s,B='ag-br-',HB=B+'home-',BH='borealis-home-',DV='data-visible',DD='data-drawer',CF='data-composer-focused';
const IB_SEL=T('agent-input-box'),CV_SEL=T('conversation-view'),TB_SEL=`${T('sidebar-toggle')},${T('toggle-sidebar-button')}`,NAV_SEL=`${T('sidebar-split')}>div:first-child,${T('conversation-row-sidebar')},.ag-prism-part-conv-row,.ag-pp-cw,a[href*="/c/"],${T('nav-back-button')},${T('nav-forward-button')}`,ACT_A=BR('home-active'),PR_A=BR('preset'),OM_A=BR('orb-mode'),OM_EV='ag-br:orb-mode-change',PAS={passive:Y};
const nSk=(v)=>/^(classic|aurora|mint_sky|amber_gold)$/.test(v)?v:'',oL=()=>mods.homeOrbLite,vOm=(v)=>v==='static'||v==='liquid2d'?'static':(v===V3?V3:''),nOm=(v)=>oL()?.normalizeOrbMode?oL().normalizeOrbMode(v):(vOm(v)||V3);
const hE=doc?.documentElement,iP=ga(hE,BR('polarity'))==='dark'?'dark':'light',hP=ga(hE,PR_A),ui={},st={id:P_SP[hP]?hP:(iP==='dark'?'deep_night':'terracotta'),p:iP};
let ef=null,eo=null,ep=null,epop=null,epi=null,ecl=null,egl=null,eth=null,eas=null,eit=null,eis=null,ejl=null,egz=null,elv=null;
const s0=nSk(iSk)||nSk(tPf?.orbSkin)||nSk(tPf?.borealis?.orbSkin)||nSk(ht.readSavedSkin?.()),om0=vOm(iOM)||vOm(tPf?.orbMode)||vOm(tPf?.borealis?.orbMode)||vOm(ga(hE,OM_A))||vOm(oL()?.readSavedOrbMode?.());
let appPr='',appPol='',skI=s0||'classic',hasSk=!!s0,oM=om0||V3,inited=F,whipRgb=[.32,.59,1];
const isLM=()=>oM!==V3;
if(hE)sa(hE,OM_A,oM);
let susp=F,eSu=F,vSu=F,vtS=F,vtT=0,pTm=0,pEc=F,pShk=F,red=F,eRd=F,pHid=!!doc?.hidden,dead=F,cFoc=F,compF=F,navOut=F,cRdy=F,wasAct=F,lOrb=null,lPd=null,oOk=F,lConv=F,lSC=0,lDr=0,lHA=0,cch=F,rCalm=0,rPend=0,rCol='',oRdy=F,oHeal=F;
let gen=0,homeW=0,uReqAt=0,sAt=0,uSig='',sId=0,sSw=0,bgT=0,ro=null,tx=-999,ty=-999,layRaf=0,lPr=F,lSn=F,wR1=0,wR2=0,wR3=0,pmR=0,pmE=null,pmY=0,bR1=0,bR2=0;
const vReq={pile:F,normal:F},tmrs=new Set(),asTmrs=new Set();
let pBtns=[],sBtns=[],lsns=[],vtL=[];
const hEl=()=>doc?.documentElement,dSub=()=>elv?.getRestSubtitle?.()||ht.DEFAULT_SUBTITLE,yld=()=>{eth?.yieldActivity?.();elv?.noteActivity?.();},nF=(fn)=>(rAF&&isFn(root.requestAnimationFrame)?rAF(fn):(fn(),0)),cTo=(id)=>id&&root.clearTimeout?.(id),mid=(r)=>({x:r.left+r.width*.5,y:r.top+r.height*.5});
const aG=(g0)=>!dead&&gen===g0&&iLv()&&!vSu,ok=(fn)=>{try{return fn();}catch{}},addT=(s,fn,ms)=>{if(!isFn(root.setTimeout))return 0;const id=root.setTimeout(()=>{s.delete(id);if(!dead)fn();},ms);s.add(id);return id;};
const af=(fn,ms)=>addT(tmrs,fn,ms),aA=(fn,ms)=>addT(asTmrs,fn,ms),clrSet=(s)=>{for(const id of s)cTo(id);s.clear();},clrT=(id)=>{if(id){tmrs.delete(id);cTo(id);}},clrAs=(id)=>{if(id){asTmrs.delete(id);cTo(id);}return 0;},cPk=()=>{pTm=clrAs(pTm);};
const hCv=(c)=>{if(c?.style){c.style.transition=red?'':'opacity .16s ease';c.style.opacity='0';}},sCv=(c)=>{if(!c?.style||c.style.opacity!=='0')return;if(red){c.style.transition=c.style.opacity='';return;}c.style.opacity='1';af(()=>{if(c.style?.opacity==='1')c.style.transition=c.style.opacity='';},180);};
const lsn=(t,ev,fn,o)=>{if(t?.addEventListener){t.addEventListener(ev,fn,o);lsns.push([t,ev,fn,o]);}},offL=(a)=>{for(const[t,e,f,o]of a)ok(()=>t?.removeEventListener?.(e,f,o));a.length=0;},dHd=(el,h)=>{if(el?.style)el.style.display=h?'none':'';},cl=(el,s)=>el?.closest?.(s),gRl=()=>qs(doc,`${T('sidebar-split')} > div:first-child`),gIB=()=>qs(ui.hh,IB_SEL);
const eRW=()=>ui.railW>=40?ui.railW:(gCl()==='1'?56:252),rEx=()=>gCl()!=='1'&&eRW()>120,eP=()=>st.id,cS=()=>(rSt0?rSt0(eP(),st.p):null),gaH=(k)=>ga(hEl(),k),gCl=()=>gaH(BR('sidebar-collapsed'))||gaH(CS('sidebar-collapsed'))||'0',isBat=()=>gaH(AB('battery'))==='on'||gaH(CS('battery'))==='on';
const isRed=()=>!!(eRd||isMOff(doc)||gaH(BR('motion'))==='reduced'),isLite=()=>gaH(BR('motion'))==='subtle'||isBat(),isEco=()=>{const pm=gaH(CS('perf-mode'));return Boolean(doc?.hidden||isBat()||pm==='performance'||pm==='eco');};
const sRd=(x,v)=>x?.setReducedMotion?.(v),pRd=()=>{red=isRed();for(const x of[ef,eo,ep])sRd(x,red);elv?.syncMotion?.();},sAn=()=>{eit?.finish?.();ejl?.stop?.();};
const sAt0=(s)=>{if(!s)return;const h=hEl();if(h&&ga(h,PR_A)!==st.id)sa(h,PR_A,st.id);if(ui.stage){sa(ui.stage,'data-env',s.studioId);sa(ui.stage,DD,rEx()?'open':'closed');}};
const iLv=()=>!!ui.stage?.isConnected,tAx=(el,w)=>ht.tagHomeAuxDom?.(doc,el,ui,w),surg=()=>mods.homeSurge,dE=(x)=>ok(()=>x?.destroy?.()),sSp=(x,v)=>x?.setSuspended?.(v),swp=(a,d)=>epi?.triggerSweep?.(a,d),lift=(a)=>ep?.gentleLiftAll?.(a),tBt=(a)=>ef?.pulseTypingBeat?.(a),sCp=(v)=>ef?.setComposerActive?.(v),sCl=(s,i)=>ecl?.syncPresetDefault?.(s.defaultClockShape,i),wSk=(s)=>ht.writeSavedSkin?.(s),hPld=(b)=>ht.hasComposerPayload?.(b);
const fireSurge=(cx,cy,p)=>surg()?.triggerSendBreakthrough?.(cx,cy,p),whip=(n,a)=>eo?.triggerWhip?.(n,a),pulse=(x,y,a)=>ef?.triggerRadialPulse?.(x,y,a),dis=(ev,d)=>ok(()=>{if(isFn(root.CustomEvent)&&isFn(root.dispatchEvent))root.dispatchEvent(new root.CustomEvent(ev,{detail:d}));});
const pntO=()=>eo?.paintNow?.(),setM=(m)=>eo?.setAiMode?.(m),popA=()=>epop?.getActive?.()||null,popP=()=>epop?.syncPosition?.(),pLay=()=>ep?.syncLayout?.(),onClk=(el,fn)=>el.addEventListener('click',fn),sGz=(k,x,y)=>egz?.setSource?.(k,x,y),isOff=()=>red||susp;
const setSk=(s,i,p,f)=>eo?.setSkin?.(s,{instant:!!i,persist:!!p,fx:!!f}),pTy=(p)=>root.__agBrAudio?.play?.('toy',{pitch:p}),cTap=()=>root.__agBrAudio?.play?.('tap');
const P_PITCH={terracotta:.88,lilac_mint:1,porcelain:1.12,deep_night:1.24},S_PITCH={classic:.92,aurora:1.04,mint_sky:1.16,amber_gold:1.28},PROP_PITCH={prism_star:1.22,brace_sculpture:.94,torus_pair:1.08,glass_keycap:1.3};
const sWh=()=>{const pol=cS()?.polarity||st.p;whipRgb=ht.resolveWhipTintRgb?ht.resolveWhipTintRgb(pol,skI):(pol==='dark'?[1,1,1]:[.32,.59,1]);if(ui.wc?.style)ui.wc.style.filter='none';eo?.setWhipTintRgb?.(whipRgb);};
const p1=(h)=>{if(!h||dead||doc?.hidden)return;ok(()=>{if(h.isSuspended?.()){sSp(h,F);sSp(h,Y);}else h.paintNow?.();});};
const sFr=()=>{if(dead||doc?.hidden)return;const s=cS();if(s)ef?.setPalette?.(s.fluid,Y);if(ef?.isSuspended?.())p1(ef);p1(eo);p1(ep);if(ef)for(const c of[ui.bg,ui.sg])sCv(c);if(eo&&oRdy){sCv(ui.oc);if(!isLM())sCv(ui.wc);}if(ep)sCv(ui.pr);};
const sSP=(wR,sr=rect(ui.stage),ib=gIB(),br0,bar0)=>{
if(!ui.sw||!sr)return;
const br=br0||rect(ib),bar=bar0||(wR&&eis?rect(ui.br):null);let topY=Infinity;
const probe=(el)=>{const r=el===ib?br:rect(el);if(r&&r.width>10&&r.height>8&&r.top>sr.top+40&&r.top<topY)topY=r.top;};
probe(ui.wsBar||qs(ui.hh,'[data-ag-br-home-ws-bar="1"]'));
if(ui.hh){if(ht.WS_TRIG_SEL)for(const el of u.qsa(ui.hh,ht.WS_TRIG_SEL))probe(el);const pv=ib?.previousElementSibling;if(pv&&pv!==ui.stage&&pv!==ui.pop&&pv!==ui.greetWrap&&pv!==ui.wsBar)probe(pv);}
probe(ib);if(wR)eis?.syncPosition(sr,br,bar);
if(sr.height>=160&&topY<Infinity)ui.sw.style.setProperty('--ag-br-sub-bottom',`${Math.max(220,Math.min(mr(sr.height-96),mr(sr.bottom-topY+16)))}px`);
};
const sSb=(text,holdMs=3400,pos)=>{
if(!ui.sw||!ui.sb||dead)return;
clrT(sId);clrT(sSw);sId=sSw=0;
if(!text)return sa(ui.sw,'data-idle','true');
if(!pos)sL();sa(ui.sw,'data-idle','false');
const swC=(on)=>ui.sb?.classList?.toggle?.(B+'sub-swap',on);
if(ui.sb.textContent&&ui.sb.textContent!==text&&!red&&!susp){sa(ui.sb,'data-swapping','true');swC(Y);sSw=af(()=>{sSw=0;if(ui.sb){sL();ui.sb.textContent=text;ra(ui.sb,'data-swapping');swC(F);}},120);}
else{ra(ui.sb,'data-swapping');swC(F);ui.sb.textContent=text;}
if(holdMs>0)sId=af(()=>{sId=0;elv?rSub():sa(ui.sw,'data-idle','true');},holdMs);
};
const rSub=()=>(cFoc&&ht.FOCUS_SUBTITLE?sSb(ht.FOCUS_SUBTITLE,0):sSb(dSub(),elv?0:3400));
const invG=()=>{oOk=F;lPd=null;},zC=(c)=>{if(c)c.width=c.height=0;};
const mkPd=(sr,o,b)=>sr&&sr.width>=10?{cx:o.cx-sr.left,cy:o.cy-sr.top,diameter:Math.max(220,Math.min(sr.width<820?256:392,o.r*5.72)),composerX:b?b.left+b.width*.5-sr.left:sr.width*.5,composerY:b?b.top+b.height*.5-sr.top:sr.height*.78}:null;
const orbOf=(r,sr)=>{if(r&&r.width>10){const m=mid(r);oOk=Y;return(lOrb={cx:m.x,cy:m.y,r:r.width*.5});}const s=sr??rect(ui.stage);oOk=F;return(lOrb={cx:(s?.left||0)+(s?.width||1180)*.62,cy:(s?.top||0)+(s?.height||860)*.34,r:68});};
const gOC=()=>oOk&&lOrb?lOrb:orbOf(rect(ui.os));
const sEx=(ocR)=>{const r=ocR||(ef?.setExclusionZone&&ui.oc?rect(ui.oc):null);if(r?.width>0&&r.height>0){const m=mid(r);ef?.setExclusionZone?.({cx:m.x,cy:m.y,halfW:r.width*.5,halfH:r.height*.5});}};
const sB=(hp)=>eis?.syncBloom?.({introReady:cRdy,islandOpen:!!popA(),hasPayload:!!hp,focused:cFoc});
const sCpIn=(b)=>{const cs=ht.readComposerState?.(b)||{has:!!hPld(b),len:0};if(b)lDr=cs.has?nM():0;sB(cs.has);return cs;};
const runLay=(wp,ws)=>{const sg=ui.stage;if(!sg||dead||!iLv()||vSu)return;const sr=rect(sg),ib=gIB(),br=rect(ib),bar=eis?rect(ui.br):null,ocR=ef?.setExclusionZone&&ui.oc?rect(ui.oc):null,osR=ui.os?rect(ui.os):null,o=orbOf(osR,sr);lPd=oOk?mkPd(sr,o,br):null;epi?.invalidateLayout?.();if(ocR)sEx(ocR);sSP(Y,sr,ib,br,bar);eis?.syncContext?.(ui.hh);sB(hPld(ib));popP();if(wp)pLay();if(ws&&susp)sFr();};
const sL=(wp,ws)=>{if(wp)lPr=Y;if(ws)lSn=Y;if(layRaf||dead)return;layRaf=nF(()=>{const p=lPr,s=lSn;layRaf=0;lPr=lSn=F;runLay(p,s);});},sI=()=>sL();
const gPd=()=>{if(oOk&&lPd)return lPd;const sr=rect(ui.stage);if(!sr||sr.width<10)return null;const p=mkPd(sr,gOC(),rect(gIB()));return oOk?(lPd=p):p;};
const tJl=(btn)=>{if(!btn||red||susp)return;ra(btn,'data-jelly');nF(()=>{if(!dead&&btn.isConnected){sa(btn,'data-jelly','true');af(()=>ra(btn,'data-jelly'),380);}});};
const nD=(b)=>{if(b)lDr=hPld(b)?nM():0;},hD=(b)=>Boolean(hPld(b)||(lDr>0&&nM()-lDr<1800));
const sDk=(dl)=>{
const eff=eP(),curSk=skI||'classic',ap=popA();
for(const b of pBtns)sa(b,'aria-pressed',ga(b,'data-preset')===eff);
for(const b of sBtns)sa(b,'aria-pressed',ga(b,'data-skin')===curSk);
sa(ui.qb,'data-expanded',ap==='quotas');sa(ui.ob,'data-expanded',ap==='overview');sa(ui.hh,'data-island-open',!!ap);
ef?.setForegroundFocus?.(!!ap);if(dl!==Y)sI();
if(ap){yld();nF(()=>{if(dead||popA()!==ap)return;const a=epop?.getTopCenterAnchor?.();if(a)sGz('popover',a.x,a.y);});}else sGz('popover',null,null);
};
const pRW=(exp)=>{const x=!!exp;invG();if(ui.stage)sa(ui.stage,DD,x?'open':'closed');ejl?.trigger?.(x);ef?.triggerRailPushWave?.(x);ep?.triggerRailTideWave?.(x);epi?.invalidateLayout?.();if(!red&&!susp&&!navOut)egz?.triggerRailGlance?.(x,gOC());};
const pRS=()=>{invG();const until=nM()+220;if(until>rCalm)rCalm=until;clrT(rPend);const g=gen;rPend=af(()=>{rPend=0;if(!aG(g)||!ui.hh)return;rCol=gCl();tAx(ui.hh,eRW());sL(Y,Y);},220);};
function rSt(){
if(dead||!ui.qb||!ui.ob)return F;
const pc=mods.prismCompat,sn=pc?.readHomeTelemetry?.()||{quotas:{},usage:null},qI=[],oI=[];
if(sn.quotas?.gemini)qI.push({dot:'is-cobalt',label:'Gemini',value:`${sn.quotas.gemini.pct}%`});
if(sn.quotas?.partner)qI.push({dot:'is-sage',label:'Claude',value:`${sn.quotas.partner.pct}%`,sepBefore:qI.length>0});
const qCh=ht.fillRuler?.(doc,ui.qb,qI,'配额池'),lv=sn.usage||pc?.readRealUsageBreakdown?.()||null,lS=+lv?.sessions||0,lT=+(lv?.totalTokens??lv?.tokens??lv?.total)||0,hL=lS>0||lT>0;
if(lS>0&&lT>0&&ht.writeCachedUsage)uSig=ht.writeCachedUsage(lS,lT,uSig);
const src=hL?{sessions:lS,totalTokens:lT}:(ht.readCachedUsage?.()||null),tok=src?.totalTokens>0?(pc?.formatCompactTokens?.(src.totalTokens)||''):'';
if(src?.sessions>0)oI.push({dot:'',value:String(src.sessions),label:'会话',valFirst:Y});
if(tok)oI.push({dot:'',value:tok,label:'',sepBefore:oI.length>0});
const oCh=ht.fillRuler?.(doc,ui.ob,oI,'本地脉搏');
if(qCh!==F||oCh!==F||popA())epop?.refresh?.();
if(!hL){const b=root.__agPrismUsageBridge;if(b?.listSummaries&&(!isFn(b.isOnline)||b.isOnline())&&nM()-uReqAt>1200){uReqAt=nM();const g=gen;pc?.requestUsageSummary?.(()=>{if(!dead&&gen===g)rSt();});}}
return hL;
}
const bM=(node,maxPx=6)=>ht.attachMagnetic6px?.(node,{maxPx,isDisabled:isOff});
function bBr(){
const bar=mk('div',HB+'bar',{'data-testid':BH+'dock'}),mkB=(c,a)=>mk('button',c,{type:'button',...a}),mkP=(p)=>{const b=mkB(B+'ruler-btn',{'data-panel':p,'data-testid':`${BH}${p}-btn`,'data-expanded':'false'});onClk(b,(ev)=>{ev.stopPropagation();cTap();tJl(b);epop?.open?.(p);});bM(b,6);return b;};
ui.qb=mkP('quotas');ui.ob=mkP('overview');
const ctls=mk('div',B+'ruler-controls'),pGrp=mk('div',HB+'dock-group');
for(const pid of P_IDS){
const sp=P_SP[pid];if(!sp)continue;
const btn=mkB(B+'swatch-btn',{'data-preset':pid,'aria-label':`Studio preset ${sp.label}`,title:sp.label});
btn.style.background=sp.swatch;bM(btn,4);
onClk(btn,()=>{pTy(P_PITCH[pid]||1);const r=rect(btn),m=r&&mid(r);setPreset(pid);if(!elv)sSb(`已切换至「${sp.label}」画室`);if(m&&!isOff())pulse(m.x,m.y,.86);onPS?.(pid,{originX:m?mr(m.x):void 0,originY:m?mr(m.y):void 0,syncPolarity:F});});
pBtns.push(btn);pGrp.appendChild(btn);
}
const sGrp=mk('div',HB+'dock-group'),oE=ht.peekOwn?ht.peekOwn(root,BPR+'OrbEngine'):null,sk=oE?.SKINS||ht.SKIN_META||{},swM=ht.SKIN_SW||{};
for(const sid of oE?.SKIN_IDS||['classic','aurora','mint_sky','amber_gold']){
const ss=sk[sid],btn=mkB(B+'swatch-btn is-pearl',{'data-skin':sid,'aria-label':`Orb skin ${ss?.en||sid}`,title:ss?.name||sid});
btn.style.background=ss?.swatch||swM[sid]||'#c25e28';bM(btn,4);
onClk(btn,()=>{pTy(S_PITCH[sid]||1);skI=sid;hasSk=Y;wSk(sid);onSS?.(sid);setSk(sid,isOff(),1,!isOff());sWh();if(susp)p1(eo);const o=gOC();pulse(o.cx,o.cy,.78);sSb(`极光球已换装「${ss?.name||sid}」${oM==='static'?'纯色流体配色':'丝绒皮肤'}`);sDk();});
sBtns.push(btn);sGrp.appendChild(btn);
}
addAll(ctls,[pGrp,mk('span',B+'group-sep'),sGrp]);
addAll(bar,[ui.qb,mk('span',B+'ruler-divider'),ui.ob,mk('span',B+'ruler-divider'),ctls]);
ui.br=bar;rSt();return bar;
}
const sWk=()=>{cAF?.(wR1);cAF?.(wR2);cAF?.(wR3);cAF?.(bR1);cAF?.(bR2);wR1=wR2=wR3=bR1=bR2=0;};
function dH(){
gen+=1;cFoc=compF=navOut=F;invG();ra(hEl(),ACT_A);clrSet(tmrs);sId=sSw=bgT=rPend=0;cAF?.(layRaf);layRaf=0;lPr=lSn=F;cAF?.(pmR);pmR=0;pmE=null;sWk();
offL(lsns);ok(()=>ro?.disconnect?.());ro=null;
sAn();epi?.stop?.();ecl?.stopRaf?.();epop?.close?.();egz?.clearAll?.();elv?.disarm?.();sSp(eth,Y);ht.clearHomeAuxDom?.(ui);
if(ui.hh)for(const a of ht.HOME_ATTRS||[])ra(ui.hh,a);
ra(ui.stage,CF);ui.hh=ui.rr=null;
}
const fEng=()=>{cPk();for(const x of[eo,ep,ef])dE(x);eo=ep=ef=null;oRdy=oHeal=F;for(const k of['oc','wc','pr']){const c=ui[k];if(c){zC(c);c.remove?.();ui[k]=null;}}for(const c of[ui.bg,ui.sg])if(c){zC(c);hCv(c);}};
const sVF=()=>{cPk();if(dead||(!eo&&!ep&&!ef))return;pEc=isEco();pTm=aA(()=>{pTm=0;pEc=F;if(!dead&&(cch||vSu))fEng();},pEc?5000:12000);};
const pStg=()=>{if(!ui.stage)return;dH();vSu=Y;aSu(F);ui.stage.remove?.();ui.pop?.remove?.();cch=Y;sVF();};
function unm(){
dH();cPk();pEc=F;clrSet(asTmrs);cRdy=cch=oRdy=oHeal=pShk=F;appPr=appPol='';
for(const x of[eit,ejl,eis,eth,ecl,egl,epi,epop,ef,eo,ep,elv])dE(x);
ef=eo=ep=epop=epi=ecl=egl=eth=eit=eis=ejl=egz=elv=null;
ok(()=>eas?.revokeFallbacks?.());eas=null;ui.stage?.remove?.();ui.pop?.remove?.();
for(const k of Object.keys(ui))ui[k]=null;pBtns=[];sBtns=[];
}
const sFc=(box,on)=>{const c=qs(box,'.surface-composer-card')||qs(ui.hh,'.surface-composer-card'),sc=cl(box,'.surface-composer')||qs(ui.hh,'.surface-composer');for(const el of[box,c,sc])if(el)for(const a of[AB('focused'),BR('focused')])on?sa(el,a,'1'):ra(el,a);for(const el of[ui.hh,ui.stage])if(el)on?sa(el,CF,'1'):ra(el,CF);};
function fSnd(b0){
const now=nM();if(now-sAt<350)return;
sAt=now;lDr=0;const box=b0||gIB();root[BPR+'LastHomeSendAt']=now;dis('ag-borealis-home-send',{at:now,box});
epop?.close?.();yld();navOut=Y;egz?.setLocked?.(Y);af(()=>{navOut=F;egz?.setLocked?.(F);},900);
if(red||susp)return;
setM('thinking');whip('centrifugal_fling',{w:[2.2,4.4,3.4],strength:2.1});whip('eye_sweep',1);swp(.92,.72);lift(1.6);ef?.triggerSendMorph?.();
const orb=gOC();
if(surg()?.triggerSendBreakthrough)fireSurge(orb.cx,orb.cy,eP());
else if(ef?.triggerSendBreakthrough)ef.triggerSendBreakthrough((cS()?.polarity||st.p)==='dark'?'#0e111a':'#faf9f7',orb.cx,orb.cy,()=>{ef?.clearSurge?.();},580);
}
function bHs(h0,g0){
const fR=(exp)=>{const dup=rPend&&ga(ui.stage,DD)===(exp?'open':'closed');pRS();if(!dup)pRW(exp);},kU=()=>{if(!dead&&gen===g0&&!rSt())mods.prismCompat?.requestUsageSummary?.(()=>{if(!dead&&gen===g0)rSt();});};
kU();for(const ms of[220,620,1400,2600,4200])af(kU,ms);
lsn(root,'ag-prism-usage-updated',kU,F);lsn(root,'storage',(ev)=>{if(!ev?.key||String(ev.key).includes('usage'))kU();},F);
const aL=(ev,fn,op)=>lsn(h0,ev,fn,op),dL=(ev,fn,op)=>lsn(doc,ev,fn,op),boxOf=(ev)=>cl(ev?.target,IB_SEL);
const fPm=()=>{pmR=0;const ev=pmE;pmE=null;if(dead||susp||!ev)return;const x=ev.clientX,y=ev.clientY;epi?.setPointer?.(x,y);ef?.setPointer?.(x,y);elv?.onPointerMove?.(ev);const dx=x-tx,dy=y-ty;if(dx*dx+dy*dy>36){tx=x;ty=y;const now=nM();if(now-pmY>250){pmY=now;yld();}}};
aL('pointermove',(ev)=>{if(dead||susp)return;pmE=ev;if(!pmR)pmR=nF(fPm);},PAS);
aL('pointerdown',()=>!dead&&!susp&&yld(),PAS);
aL('pointerleave',()=>{cAF?.(pmR);pmR=0;pmE=null;epi?.setPointer?.(null,null);ef?.setPointer?.(null,null);elv?.onPointerLeave?.();},PAS);
elv?.bindHost?.(h0,lsn);
aL('input',(ev)=>{const b=boxOf(ev);if(dead||!b)return;const cs=sCpIn(b);if(susp)return;yld();tBt(.9);eo?.triggerTypingBeat?.();epi?.triggerKey?.(1);egz?.guideComposer?.(b,cs.len);},Y);
aL('compositionend',(ev)=>{const b=boxOf(ev);if(!dead&&b){const cs=sCpIn(b);if(!susp)egz?.guideComposer?.(b,cs.len);}},Y);
aL('focusin',(ev)=>{const b=boxOf(ev);if(!b)return;cFoc=Y;const cs=sCpIn(b);yld();sFc(b,Y);sCp(Y);if(ht.FOCUS_SUBTITLE)sSb(ht.FOCUS_SUBTITLE,0,Y);if(!compF&&!susp&&!navOut){compF=Y;if(eo?.getSnapshot?.()?.aiMode==='idle')setM('wake');}if(!susp)egz?.guideComposer?.(b,cs.len);},Y);
aL('focusout',(ev)=>{const b=boxOf(ev);if(!b||(ev.relatedTarget&&b.contains?.(ev.relatedTarget)))return;cFoc=compF=F;sFc(b,F);sCp(F);sGz('typing',null,null);if(!navOut){setM('idle');rSub();}sB(hPld(b));},Y);
const onEnter=(ev)=>{if(dead||susp||!ui.hh?.isConnected)return;const t=ev?.target;if(!t||(t!==ui.hh&&!ui.hh.contains?.(t)))return;yld();const b=cl(t,IB_SEL)||gIB();if(!b)return;if(ev?.key!=='Enter')return nD(b);if(!ht.isValidHomeEnter?.(doc,b,ev))return;if(!hD(b))return void whip('eye_sweep',1);fSnd(b);};
const onHomeClick=(ev)=>{
if(dead||susp||!ui.hh?.isConnected)return;const t=ev?.target;if(!t||!ui.hh.contains?.(t))return;
const btn=cl(t,ht.SEND_SEL);
if(btn){if(btn.disabled||ga(btn,'aria-disabled')==='true')return;const oSt=ga(cl(btn,'[data-orb-state]'),'data-orb-state');if(oSt==='running'||oSt==='waiting'||oSt==='settling')return;const b=cl(btn,IB_SEL)||gIB();if(b&&hD(b))fSnd(b);return;}
const qk=cl(t,ht.QUICK_SEL);if(qk&&!cl(qk,'.ag-br-home-stage-layer,.ag-br-home-pop-layer'))fSnd(gIB());
};
const addTop=(ev,fn)=>{lsn(root,ev,fn,Y);dL(ev,fn,Y);},markNav=(t)=>{if(cl(t,NAV_SEL)&&!cl(t,TB_SEL)){lSC=nM();lDr=0;return Y;}return F;};
addTop('keydown',(ev)=>{if(!ev._agBrHkd){ev._agBrHkd=1;onEnter(ev);}});addTop('click',(ev)=>{if(!ev._agBrHcl){ev._agBrHcl=1;onHomeClick(ev);}});
dL('click',(ev)=>{if(dead||susp)return;const t=ev?.target;if(markNav(t))return;const tb=cl(t,TB_SEL);if(tb)fR(ga(tb,'aria-expanded')!=='true');},Y);
lsn(root,'ag-borealis-sidebar-toggle',(ev)=>{if(!dead&&!susp)fR(!!ev?.detail?.expanded);},F);
dL('pointerdown',(ev)=>{const t=ev?.target;markNav(t);if(popA()&&!epop.contains(t)&&!ui.qb?.contains(t)&&!ui.ob?.contains(t))epop.close();},Y);
dL('keydown',(ev)=>{if(ev?.key==='Escape'&&popA())epop.close();},Y);
const onReveal=()=>{if(dead||gen!==g0)return;pHid=!!doc?.hidden;if(pHid){elv?.disarm?.();return sAn();}invG();elv?.syncMotion?.();ecl?.sync?.(F);egl?.sync?.();rSt();sL(F,Y);};
dL('visibilitychange',onReveal,F);lsn(root,'focus',onReveal,F);
lsn(root,'resize',()=>{invG();sL(Y);},PAS);aL('scroll',invG,{passive:Y,capture:Y});lsn(root,'scroll',invG,PAS);
const rail=gRl();ui.rr=rail;
if(isFn(root.ResizeObserver)){
homeW=0;rCol=gCl();
ro=new root.ResizeObserver((es)=>{
if(dead||gen!==g0)return;
invG();
const col=gCl();if(col!==rCol){rCol=col;return pRS();}
if(nM()<rCalm)return pRS();
let vC=F,rO=es.length>0;
for(const en of es){
const cr=en.contentRect;
if(en.target===ui.rr){if(!vSu&&cr)ht.syncRailWidth?.(doc,ui,cr.width||0);continue;}
rO=F;
if(en.target===h0){const w=cr?.width||0,h=cr?.height||0;if(w<=0||h<=0||vSu){vC=Y;continue;}if(!susp&&w>20&&homeW>20&&Math.abs(w-homeW)>=28)fR(w<homeW);if(w>20)homeW=w;}
}
if(vC){syncVisibility();if(vSu)return;}
if(vSu||rO)return;
tAx(h0,eRW());sL(F,Y);
});
ok(()=>{ro.observe(h0);const ib=gIB();if(ib)ro.observe(ib);if(ui.wsBar)ro.observe(ui.wsBar);if(rail)ro.observe(rail);});
}
}
function bH(h0){
const h=hEl(),pa=ga(h,BR('polarity')),ha=vOm(ga(h,OM_A));
if((pa==='dark'||pa==='light')&&pa!==st.p)st.p=pa;
if(ha&&ha!==oM)oM=ha;
const g0=++gen,spec=cS(),rw=eRW(),ro0=gCl()!=='1'&&rw>120;
pHid=!!doc?.hidden;red=isRed();rCol=gCl();ui.hh=h0;
bindTpSurge?.(eP);root.__agBrTriggerHomeSend=(b)=>fSnd(b);
sa(h0,AB('home-ready'),'1');sa(h,ACT_A,'1');sa(h,PR_A,st.id);sa(h,OM_A,oM);
return{g0,spec,ro0,rw};
}
const pLy=(h0,g0,snap)=>af(()=>{if(!aG(g0))return;tAx(h0,eRW());sL(Y,!!snap);},160);
const glLost=()=>!isLM()&&Boolean(ui.oc?.getContext?.('webgl2')?.isContextLost?.()),orbLost=()=>Boolean(!eo||!ui.oc||(isLM()?!ui.oc._brLite:(!ui.wc||ui.oc._brLite||glLost()))||(oRdy&&!eo.isReady?.()));
const mCv=(hid,lite=isLM())=>{ui.oc=mkC(HB+'orb-canvas',{id:'orb','aria-label':lite?'Borealis Ceramic Orb':'Borealis 3D Velvet Orb'});if(lite)ui.oc._brLite=1;ui.oc.addEventListener?.('pointerdown',()=>pTy(1.02),PAS);ui.wc=mkC(HB+'whip-canvas');dHd(ui.wc,lite);if(hid){hCv(ui.oc);if(!lite)hCv(ui.wc);}};
const recE=(g,sp)=>{if(!isLM()&&!vReq.pile)warmV(0);bE(g,sp,Y);if(eo&&skI&&eo.getSkin?.()!==skI)setSk(skI,1,0,0);};
const dId=(g0,ms,fn)=>af(()=>{if(!aG(g0))return;const go=()=>{if(aG(g0))fn();};if(isFn(root.requestIdleCallback))root.requestIdleCallback(go,{timeout:140});else go();},ms);
const bE=(g0,spec,rec)=>{
const rF=()=>{if(aG(g0)&&!ef){iFl(cS()||spec,rEx());sL(F,susp);}},rO=()=>{if(aG(g0)&&(rec?orbLost():!eo)){mOb(cS()||spec,rec);wOb(g0);}},rP=()=>{if(aG(g0)&&!ep){iPr(cS()||spec);sL(Y,susp);}};
if(rec&&!eo&&!ep&&!ef){cAF?.(bR1);cAF?.(bR2);bR2=0;bR1=nF(()=>{bR1=0;rF();rO();bR2=nF(()=>{bR2=0;rP();});});return;}
if(!ef)af(rF,16);if(rec?orbLost():!eo)dId(g0,rec?40:160,rO);if(!ep)dId(g0,rec?80:240,rP);
};
const wE=()=>{
sWk();const okW=()=>!dead&&!susp&&iLv()&&!doc?.hidden;if(!okW())return;
if(ui.od?.style)ui.od.style.opacity=ui.od.style.transform='';
const s3=()=>{wR3=0;if(okW()&&ep){sSp(ep,F);pLay();sCv(ui.pr);}},s2=()=>{wR2=0;if(!okW())return;if(eo){sSp(eo,F);setM('idle');pntO();if(oRdy){sCv(ui.oc);if(!isLM())sCv(ui.wc);}}wR3=nF(s3);};
wR1=nF(()=>{wR1=0;if(!okW())return;if(ef){sSp(ef,F);sCv(ui.bg);sCv(ui.sg);}pRd();ecl?.sync?.(F);elv?.syncMotion?.();sSp(eth,F);sL();wR2=nF(s2);});
};
const wBg=(cv)=>{if(!cv||cv._agBrPodW||!isFn(cv.getContext))return;const og=cv.getContext.bind(cv);cv._agBrPodW=1;cv.getContext=function(tp,...a){const c=og(tp,...a);if(tp!=='2d'||!c||c._agBrPodC)return c;c._agBrPodC=1;let fl=0;const oR=isFn(c.fillRect)?c.fillRect.bind(c):null,oF=isFn(c.fill)?c.fill.bind(c):null;if(oR)c.fillRect=function(...x){fl=0;return oR(...x);};if(oF)c.fill=function(...x){fl+=1;if(fl===2&&st.p==='light'&&eP()==='deep_night'){const pc=cS()?.podiumColor;if(pc)c.fillStyle=pc;}return oF(...x);};return c;};};
function iFl(spec,ro0){const fE=root[BPR+'FluidEngine'];if(ef||!fE?.createFluidBackdrop||!ui.bg||!ui.sg)return;try{wBg(ui.bg);ef=fE.createFluidBackdrop(ui.bg,ui.sg,spec.fluid,F,ro0,susp);ef?.setPodiumAnchorProvider?.(gPd);ef?.setPalette?.(spec.fluid,Y);sRd(ef,red);sSp(ef,susp);if(susp)p1(ef);else ef?.paintNow?.();sCv(ui.bg);sCv(ui.sg);}catch{ef=null;}}
function iPr(spec){const pE=root[BPR+'Props3DEngine'],hs=ht.PROP_HINTS||{};if(ep||!pE?.createProps3DStage||!ui.stage)return;if(!ui.pr||!ui.pr.parentElement){ui.pr=mkC(HB+'props-canvas');hCv(ui.pr);ui.stage.insertBefore(ui.pr,ui.sg?.nextSibling||null);}else hCv(ui.pr);try{const lb=(q)=>q?.label||'陶瓷雕塑';ep=pE.createProps3DStage({canvas:ui.pr,stageEl:ui.stage,initialEnv:spec.propsEnv,getOrbCircle:gOC,initialSuspended:susp,interactiveUiSelector:ht.PROPS_UI_SEL,onDragLook(cx,cy,q){sGz('drag',cx,cy);ef?.setSculptureProximity?.(cx,cy);if(cx!=null&&q)sSb(`极光球正盯着手中 360° 翻滚的「${lb(q)}」，松手感受失重流体阻尼！`,0);else rSub();},onSculptureHover(q){sa(ui.hh,'data-prop-hover',!!q);if(q){sSb(`${lb(q)} · ${hs[q.id]||q.hint||'轻弹失重自转 · 按住 360° 悬浮翻滚把玩'}`,0);if(u.fin(q.screenX)&&u.fin(q.screenY))sGz('hover',q.screenX,q.screenY);}else{sGz('hover',null,null);ef?.setSculptureProximity?.(null,null);rSub();}},onSculptureTap(q,x,y){yld();pTy(PROP_PITCH[q?.id]||1.06);eo?.glanceAt?.(x,y,760);pulse(x,y,.55);sSb(`「${lb(q)}」在失重空间里轻盈旋身，极光球正好奇地瞥向它`,3200);},onOrbGraze(cx,cy,q){pTy(1.32);eo?.triggerPropBump?.(cx,cy);sSb(`${lb(q)} 轻掠极光球安全圈，激起一缕清透张力丝带`,3400);}});sRd(ep,red);ep?.setSafeLeftInset?.(0,Y);if(susp)p1(ep);else ep?.paintNow?.();sCv(ui.pr);}catch{ep=null;}}
function mOb(spec,rec){
if(!ui.oa)return;
const lite=isLM();dE(eo);eo=null;oRdy=F;
if(rec||!ui.oc||!ui.wc||(lite?!ui.oc._brLite:(ui.oc._brLite||glLost()))){zC(ui.oc);zC(ui.wc);ui.oc?.remove?.();ui.wc?.remove?.();mCv(Y,lite);addAll(ui.oa,[ui.oc,ui.wc]);}
else{hCv(ui.oc);if(!lite)hCv(ui.wc);}
dHd(ui.wc,lite);
if(ui.or){sa(ui.or,DV,'false');dHd(ui.or,lite);}
const onR=(ins)=>{const h=eo||ins;if(dead||!h)return;eo=h;oRdy=Y;oHeal=F;const cur=cS();red=isRed();sRd(h,red);if(skI)setSk(skI,1,0,0);h.setBgHex?.(cur.baseBg,Y,F);h.setRimTint?.(cur.rimTint,cur.rimStrength,Y);if(lite)h.setStudio?.(cur.studioId,cur.polarity,Y);sWh();if(!doc?.hidden&&iLv()){if(susp)p1(h);else pntO();sCv(ui.oc);if(!lite)sCv(ui.wc);}sDk();};
if(lite){const lh=oL();if(!lh?.createLiteOrbHost)return;try{eo=lh.createLiteOrbHost({orbCanvas:ui.oc,mode:oM,initialSkin:skI,studioId:spec.studioId,polarity:spec.polarity,initialBgHex:spec.baseBg,initialSuspended:susp,initialReducedMotion:red,onReady:onR,onSkinChange:()=>{sWh();sDk();}});}catch{eo=null;}return;}
const oE=root[BPR+'OrbEngine'];if(!oE?.createBorealisOrbHost)return;
if(!eas)eas=ht.createVelvetAssetLoader?.({isAlive:()=>!dead&&!!ui.stage,after:aA,markReq(rel){const s=String(rel);if(s.includes('pile'))vReq.pile=Y;if(s.includes('normal'))vReq.normal=Y;}})||null;
const loadUrl=(rel)=>(!eas?Promise.reject(new Error('no_asset_loader')):!rec?eas.loadAssetUrl(rel):new Promise((res)=>{let dn=0;const t=aA(()=>{if(!dn){const u0=ht.velvetFallbackUrl?.(rel);if(u0){dn=1;res(u0);}}},900);Promise.resolve(eas.loadAssetUrl(rel)).then((ur)=>{if(!dn){dn=1;clrAs(t);res(ur);}});}));
try{eo=oE.createBorealisOrbHost({orbCanvas:ui.oc,whipCanvas:ui.wc,initialSkin:skI,initialBgHex:spec.baseBg,initialRimTint:spec.rimTint,initialRimStrength:spec.rimStrength,initialSuspended:susp,loadAssetUrl:loadUrl,onReady:onR,onSkinChange:()=>{sWh();sDk();},onTiltChange:(v)=>sa(ui.or,DV,!!v)});sRd(eo,red);}catch{eo=null;}
}
const wOb=(g0)=>af(()=>{if(!aG(g0)||doc?.hidden)return;if(eo?.isReady?.()){if(!susp&&eo.getDrawCount?.()===0)wE();}else if(!oHeal){oHeal=Y;mOb(cS(),Y);}},1400);
function mount(h0){
if(dead||!h0||!rSt0||(ui.hh===h0&&iLv()))return;
cPk();invG();
if(cch&&ui.stage){
const{g0,spec,ro0,rw}=bH(h0);cch=F;cRdy=Y;
sa(ui.stage,'data-env',spec.studioId);sa(ui.stage,DD,ro0?'open':'closed');
h0.insertBefore(ui.stage,h0.firstChild||null);if(ui.pop)h0.appendChild(ui.pop);tAx(h0,rw);
bHs(h0,g0);vSu=F;aSu(F);recE(g0,spec);
if(appPr!==eP()||appPol!==st.p){sCl(spec,Y);apS(Y,F);}else{pRd();sWh();sDk(Y);epi?.snapRest?.();}
ecl?.sync?.(F);egl?.sync?.();sL(Y,susp);
if(!susp){sSp(eth,F);elv?.onHomeEnter?.(Y);sSb(dSub(),elv?0:4200,Y);}
wOb(g0);return pLy(h0,g0,0);
}
if(ui.stage)unm();
const{g0,spec,ro0,rw}=bH(h0);appPr=eP();appPol=st.p;
ui.stage=mk('section',HB+'stage-layer',{'data-testid':BH+'stage','data-env':spec.studioId,[DD]:ro0?'open':'closed'});
ui.pop=mk('section',HB+'pop-layer',{'data-testid':BH+'pop-layer'});
ui.bg=mkC(HB+'bg-canvas',{id:'fluidBgCanvas'});ui.sg=mkC(HB+'surge-canvas');ui.pr=mkC(HB+'props-canvas');hCv(ui.pr);
addAll(ui.stage,[ui.bg,ui.sg,ui.pr]);
const rd=()=>red,sp=()=>susp;
ejl=ht.createHomeRailJellyController?.(doc,{getStage:()=>ui.stage,isReduced:rd,isSuspended:sp,onSettled(){invG();sL();}})||null;
if(ejl?.el)ui.stage.appendChild(ejl.el);
egz=ht.createOrbGazeController?.({applyTarget:(x,y)=>eo?.setExternalLookTarget?.(x,y)})||null;
const tEl=mk('h1',HB+'title',{'aria-label':'Make it real'}),hLv=mods.homeLiving,tOpt={getSpec:cS,isSuspended:sp,isReduced:rd,onFlip(t,i,m){yld();invG();sL();if(m)elv?.onTitleFlip?.();}};
epi=hLv?.createLivingTitleController?.(doc,tEl,tOpt)||hh.createWingPianoController?.(doc,tEl,tOpt)||null;
elv=hLv?.createHomeLivingController?.(doc,{getPreset:eP,getOrbC:gOC,isBusy:()=>!!(cFoc||popA()||navOut),isFocused:()=>cFoc,isSuspended:sp,isReduced:rd,setGaze:sGz,getOrb:()=>eo,setSub:sSb,getTitleCtrl:()=>epi,sendSel:ht.SEND_SEL})||null;
ui.os=mk('span',HB+'orb-slot',{'data-testid':BH+'orb'});mCv(Y,isLM());
ui.or=mk('button',B+'orb-reset-btn',{type:'button',[DV]:'false','aria-label':'Reset orb orientation'},'↺ 回正');
dHd(ui.or,isLM());
bM(ui.or,5);onClk(ui.or,(ev)=>{ev.stopPropagation();pTy(.86);eo?.resetOrientation?.();if(susp)p1(eo);sa(ui.or,DV,'false');sSb('3D 丝绒极光球已轻盈回正');});
ui.oa=addAll(mk('span',B+'orb-anchor'),[ui.oc,ui.wc]);ui.od=addAll(mk('span',B+'orb-drop'),[ui.oa,ui.or]);ui.os.appendChild(ui.od);
const hR=addAll(mk('div',HB+'hero'),[tEl,ui.os]);ui.sb=mk('p',HB+'subtitle');ui.sw=addAll(mk('div',HB+'subtitle-wrap',{'data-idle':'true'}),[ui.sb]);
ecl=ht.createClockController?.(doc,{isReduced:rd,isSuspended:sp,after:af,onInteract(r,m,msg){yld();pTy(m?1.16:.84);if(r){const c=mid(r);pulse(c.x,c.y,m?.85:.65);if(m)tBt(.5);}if(m)lift(.7);sSb(msg);}})||null;
sCl(spec,Y);
egl=ht.createGlanceRowController?.(doc,{isReduced:rd,isSuspended:sp,onJump(){lSC=nM();lDr=0;}})||null;
eis=ht.createInspirationRowController?.(doc,{isDisabled:isOff,onSelect(d){const b=gIB();yld();cTap();if(b&&ht.writeComposerDraft?.(doc,b,d.promptSeed)){cFoc=Y;nD(b);sFc(b,Y);sCp(Y);egz?.guideComposer?.(b);}lift(1.4);whip('poke_snap',{p:[.15,-.25,.94],strength:1.05});tBt(.85);epi?.triggerKey?.(1);sSb('已填入起步灵感，可直接补充细节或回车发送',3600);sI();},onRefresh(){pTy(1.18);yld();sSb('已换一批工作区起手灵感',2600);}})||null;
addAll(ui.stage,[hR,ui.sw,ecl?.el,egl?.el,eis?.el,bBr()].filter(Boolean));
h0.insertBefore(ui.stage,h0.firstChild||null);h0.appendChild(ui.pop);tAx(h0,rw);
const popC=mods.createHomeStatsPopoversController;
if(isFn(popC))epop=ok(()=>popC(doc,{hostEl:ui.pop,getStageCenterX:()=>{const sr=rect(ui.stage);return sr&&sr.width>10?sr.left+sr.width*.5:vw()*.5;},isReducedMotion:isOff,onStateChange:()=>sDk()}))||null;
if(!isLM()&&!vReq.pile)warmV(0);
bE(g0,spec,F);
eth=ht.createIdleTheaterController?.(doc,{isSuspended:sp,isReduced:()=>red||isLite(),isBusy:()=>!!(cFoc||popA()||navOut),spinSculpture:(i)=>ep?.triggerShowcaseSpin?.(i)||null,orbLookAt:(x,y)=>sGz('idle',x,y),orbHappy:()=>eo?.setExpression?.('happy',F),sweepTitle:swp,orbRibbonFlourish:()=>{whip('pet_ribbon',F);whip('eye_sweep',1);}})||null;
bHs(h0,g0);pRd();epi?.snapRest?.();sDk();
eit=ht.createHomeIntroController?.(doc,{getStage:()=>ui.stage,getOrbDrop:()=>ui.od,setFluidIntro:(s)=>ef?.setIntroState?.(s),setPianoIntro:(t,ez)=>epi?.setIntroAt?.(t,ez),clearPianoIntro:()=>epi?.clearIntro?.(),getComposerEls:()=>[gIB(),ui.wsBar,ui.sw].filter(Boolean),getChromeEls:()=>[ui.br,ecl?.el,egl?.el].filter(Boolean),isReduced:rd,isSuspended:sp,onComposerReady:()=>{cRdy=Y;sI();},onDone:()=>{cRdy=Y;sI();}})||null;
if(eit)eit.start();else{cRdy=Y;sI();}
if(!susp){elv?.onHomeEnter?.(F);sSb(dSub(),elv?0:5200);}
pLy(h0,g0,1);
}
const shS=()=>{if(dead||red||susp||!iLv())return;lift(1.45);ep?.triggerShowcaseSpin?.();const o=gOC();pulse(o.cx,o.cy,.72);};
function apS(inst,chg){
const s=cS();if(!s)return;
appPr=eP();appPol=st.p;sAt0(s);
const snap=!!(inst||(susp&&!vtS)||red),vtSnap=!!(!snap&&vtS),hard=snap||vtSnap;
if(ui.hh?.style){if(chg&&!hard){ui.hh.style.transition='background-color .42s ease,color .32s ease';clrT(bgT);bgT=af(()=>{bgT=0;if(ui.hh?.style)ui.hh.style.transition='';},460);}else if(bgT){clrT(bgT);bgT=0;ui.hh.style.transition='';}}
eo?.setBgHex?.(s.baseBg,hard,!hard);eo?.setStudio?.(s.studioId,s.polarity,hard);eo?.setRimTint?.(s.rimTint,s.rimStrength,hard);sWh();
(ep?.setStudioEnv||ep?.setEnv)?.call(ep,s.propsEnv,hard);
if(hard){if(chg&&vtS&&!red)pShk=Y;ef?.setPalette?.(s.fluid,Y);if(vtSnap)sFr();sL(F,susp);}
else{if(chg)shS();ef?.transitionToStudio?.(s.fluid,F,sI);}
epi?.snapRest?.();if(!hard)swp(.72,.85);sDk(inst);
}
const sSk=(s,p,sn)=>{if(!s?.defaultSkin)return;skI=s.defaultSkin;if(p){hasSk=Y;wSk(skI);onSS?.(skI);}setSk(skI,sn||isOff(),p,0);};
function syncStudio(p,nid,o){
const pid=normPr(nid),np=p==='light'?'light':'dark',sk=nSk(o?.orbSkin),i=!inited||!!o?.isInit;
if(!P_SP[pid])return;
inited=Y;
const c=pid!==st.id,pc=np!==st.p,sc=!!(sk&&sk!==skI),lv=!!ui.stage&&!cch;
if(sk){skI=sk;hasSk=Y;wSk(sk);}
if(!c&&!pc){if(sc){setSk(skI,!lv||isOff(),0,0);sWh();sDk(Y);}else if(i&&!hasSk){const s0=cS();if(s0?.defaultSkin&&s0.defaultSkin!==skI)sSk(s0,F,!lv);}return;}
st.id=pid;st.p=np;const s=cS();
if(i||o?.preserveSkin){if(sc)setSk(skI,!lv||isOff(),0,0);else if(!hasSk)sSk(s,F,!lv);}else if(c)sSk(s,Y,!lv);
sCl(s,!lv);
if(lv){apS(i,!i);if(!i&&c){elv?.onStudioSwitch?.();if(!cFoc&&!susp)rSub();}}
}
const setPreset=id=>{inited=Y;syncStudio(st.p,id);},setPolarity=p=>syncStudio(p,eP());
function aSu(cs){
const next=!!(eSu||vSu||vtS),wasH=pHid;pHid=!!doc?.hidden;
if(next&&(cch||vSu)&&pTm&&!pEc&&isEco())sVF();
if(next===susp){if(next&&!vSu&&!vtS&&!pHid&&iLv()&&(wasH||eo?.getDrawCount?.()===0||ep?.getDrawCount?.()===0))sFr();return;}
susp=next;
if(susp){sWk();for(const x of[eo,ep,ef])sSp(x,Y);sAn();epi?.stop?.();ecl?.stopRaf?.();elv?.disarm?.();sSp(eth,Y);if(cs)surg()?.clear?.();}else wE();
}
function sVt(flag){
if(dead)return;
vtT=clrAs(vtT);const nx=!!flag;
if(nx)vtT=aA(()=>{vtT=0;sVt(F);},1200);
if(vtS===nx)return;
vtS=nx;aSu(F);
if(!nx&&pShk){pShk=F;if(!dead&&!red&&!susp&&iLv()){shS();swp(.72,.85);}}
}
const onVtP=()=>sVt(Y),onVtR=()=>sVt(F),aVt=(t,e,fn)=>{if(t?.addEventListener){t.addEventListener(e,fn,F);vtL.push([t,e,fn,F]);}};
for(const t of(doc&&doc!==root?[root,doc]:[root])){aVt(t,'ag-br:vt-pause',onVtP);aVt(t,'ag-br:vt-resume',onVtR);}
aVt(root,OM_EV,(ev)=>{const m=vOm(ev?.detail?.orbMode);if(m&&!dead)setOrbMode(m,{persist:F,fromEvent:Y});});
function fLF(){
const now=nM(),hasCv=!!qs(doc,CV_SEL),hasIntent=lDr>0&&now-lDr<3500,navGuard=now-lSC<3500;
if(wasAct){lHA=now;wasAct=F;if(!hasCv&&hasIntent&&!navGuard)for(const ms of[120,450])aA(()=>{const h0=qs(doc,'.agy-home');if(lHA>0&&(!h0||!ht.isHomeVis?.(h0))&&qs(doc,CV_SEL))fLF();},ms);}
if(!hasCv||!hasIntent||navGuard||!(lHA>0&&now-lHA<=900)||red||eSu||now-sAt<1800||surg()?.isActive?.())return;
lHA=0;lDr=0;sAt=now;root[BPR+'LastHomeSendAt']=now;
const o=lOrb||gOC();fireSurge(o.cx,o.cy,eP());
}
const mBl=(fc)=>{if(fc&&!red&&!susp)nF(()=>{if(!dead&&iLv()&&!susp){setM('wake');swp(.68,.72);}});};
function syncVisibility(){
if(dead)return;
bindTpSurge?.(eP);
const html=hEl(),h0=qs(doc,'.agy-home');
if(!h0){fLF();lConv=!!qs(doc,CV_SEL);if(ui.stage&&!cch)pStg();return;}
if(hasHole(doc)){wasAct=F;lHA=0;if(ui.stage&&!cch)pStg();return;}
if(h0!==ui.hh&&root.location?.pathname==='/'&&!h0.hidden&&ga(h0,'aria-hidden')!=='true'&&!qs(doc,CV_SEL))sa(html,ACT_A,'1');
if(!(ht.isHomeVis?ht.isHomeVis(h0):Y)){fLF();lConv=!!qs(doc,CV_SEL);if(!vSu||ga(html,ACT_A)==='1'){vSu=Y;ra(html,ACT_A);ht.clearHomeAuxDom?.(ui);}aSu(F);sVF();return;}
cPk();const wasV=vSu,fc=lConv;vSu=F;lConv=F;lHA=0;
if(ui.hh!==h0||!iLv()){if(!cch)aSu(F);mount(h0);mBl(fc);}
else{
if(ga(html,ACT_A)!=='1')sa(html,ACT_A,'1');
pRd();
const col=gCl(),r=gRl(),rCh=r!==ui.rr;
if(col!==rCol){rCol=col;pRS();}
if(rCh){if(ro&&ui.rr)ro.unobserve?.(ui.rr);ui.rr=r;if(ro&&r)ro.observe(r);}
if(wasV){invG();aSu(F);recE(gen,cS());if(appPr!==eP()||appPol!==st.p)apS(Y,F);else{epi?.snapRest?.();sDk(Y);}ecl?.sync?.(F);rSt();egl?.sync?.();tAx(h0,eRW());sL(Y,susp);mBl(fc);}
else if(!cch&&(rCh||(ui.wsBar&&!ui.wsBar.isConnected)||(ui.railTop&&!ui.railTop.isConnected))&&nM()>=rCalm){tAx(h0,eRW());invG();sL();}
}
wasAct=Y;root[BPR+'LastHomeActiveAt']=nM();
}
function setReducedMotion(f){eRd=!!f;pRd();if(red){sAn();epi?.snapRest?.();surg()?.clear?.();}}
function setSuspended(f){eSu=!!f;aSu(!!f);}
function setOrbMode(m,op){
if(dead)return F;
const nx=nOm(m),prev=oM,h=hEl();
oM=nx;
if(h&&ga(h,OM_A)!==nx)sa(h,OM_A,nx);
if(op?.persist!==F){if(oL()?.writeSavedOrbMode)oL().writeSavedOrbMode(nx);else ok(()=>root.localStorage?.setItem?.('borealis:v4:orb-mode',nx));onOM?.(nx);}
if(!op?.fromEvent&&op?.broadcast!==F)dis(OM_EV,{orbMode:nx});
if(nx===prev)return oM;
if(iLv()&&!vSu){mOb(cS(),Y);if(nx===V3){wOb(gen);if(!vReq.pile)warmV(0);}}
else if(eo){dE(eo);eo=null;oRdy=F;}
return oM;
}
const warmV=(n)=>{if(isLM()||!iLv()||vSu)return;const b=root[BPR+'AssetBridge'];if(!b?.loadAssetObjectUrl)return n<2&&aA(()=>warmV(n+1),600);for(const f of['velvet_micro_pile_2k.webp','velvet_micro_normal_2k.webp'])ok(()=>Promise.resolve(b.loadAssetObjectUrl(f,'borealis')).catch(()=>!n&&aA(()=>warmV(1),800)));};
return{
syncVisibility,syncStudio,setPreset,setPolarity,setReducedMotion,setSuspended,setOrbMode,
isHomeVisible:()=>!!(ui.hh&&!vSu),
setOrbSkin:(s,o)=>{skI=nSk(s)||'classic';hasSk=Y;if(o?.persist!==F){wSk(skI);onSS?.(skI);}const r=eo?.setSkin?.(skI,o)||skI;sWh();if(susp)p1(eo);sDk();return r;},
pokeOrb:()=>{pTy(1.02);return whip('poke_snap');},triggerOrbAction:(n)=>eo?.playAction?.(n)||F,
triggerPropSpin:(i)=>ep?.triggerShowcaseSpin?.(i)||null,triggerIdleBeat:(i)=>eth?.triggerIdleBeat?.(i)||null,
triggerPianoKeyRipple:(a)=>epi?.triggerKey?.(a),playIntro:()=>eit?.start?.(),triggerRailPushWave:pRW,
playReturnBloom(){if(dead||susp||red)return;navOut=F;egz?.setLocked?.(F);sSb(dSub(),elv?0:4200,Y);setM('wake');eo?.setExpression?.('happy',F);ef?.playReturnBloom?.(370);ep?.playReturnBloom?.();swp(.7,.74);tBt(.5);sI();},
openStatsPopover:(k)=>epop?.open?.(k),
getDebugState(){
const os=eo?.getSnapshot?.()||null,sp=cS(),th=eth?.getStats?.()||{beatCount:0,lastLabel:null},cs=ecl?.getState?.()||{shape:'Cookie7Sided',analog:F},gd=(x)=>x?.getDrawCount?.()??0,gs=(x)=>x?.getState?.()||null,su=(x)=>!!x?.isSuspended?.();
return{mounted:iLv(),cached:cch,homeVisible:!!(ui.hh&&!vSu),vramFreed:!eo&&!ep&&!ef,presetId:eP(),studioEnv:sp?.studioId||null,polarity:sp?.polarity||st.p,orbMode:oM,suspended:susp,vtSuspended:vtS,reducedMotion:red,backdropEngine:ef?'fluid-1d-verbatim':'none',backdropDraws:gd(ef),wingCharCount:epi?.getCount?.()??0,activeStatsPopover:popA(),clockShape:cs.shape,clockAnalog:cs.analog,intro:gs(eit)||{done:Y,active:F,durationMs:800},inspireCount:eis?.getCount?.()??0,inspireVisible:!!eis?.isVisible?.(),inspirePage:eis?.getPage?.()??0,glance:gs(egl),gazeSource:egz?.getActiveSource?.()||null,railJelly:ejl?.getStats?.()||null,idleTheater:th,living:gs(elv),whipTintRgb:whipRgb,homeSurge:surg()?.getDebugState?.()||null,orb:eo?{engine:oM===V3?'v7-verbatim':'lite-pure-fluid',mode:oM,webgl2:oM===V3,ready:!!eo.isReady?.(),skinId:eo.getSkin?.()||skI,glError:os?os.glError:0,drawCount:gd(eo),suspended:su(eo),velvetAssetsRequested:{...vReq},snapshot:os}:null,props:ep?{engine:'r21-three-verbatim',webgl2:Y,glError:ep.getGlError?.()??0,drawCount:gd(ep),suspended:su(ep),sculptures:ep.getSnapshots?.()||[]}:null};
},
destroy(){if(dead)return;dead=Y;vtS=F;cPk();vtT=clrAs(vtT);offL(vtL);unm();surg()?.destroy?.();ok(()=>{delete root[BPR+'HomeSurge'];delete root[BPR+'LastHomeActiveAt'];delete root[BPR+'LastHomeSendAt'];delete root.__agBrTriggerHomeSend;});},
};
}
mods.homeStage={createHomeStageController,PRESET_IDS:mods.homeHelpers?.PRESET_IDS||['terracotta','lilac_mint','porcelain','deep_night']};
})(typeof window!=='undefined'?window:globalThis);

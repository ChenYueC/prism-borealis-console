(function(root){
'use strict';
if(!root)return;
const mods=(root.__agPrismBorealisModules=root.__agPrismBorealisModules||{}),SVG_NS='http://www.w3.org/2000/svg',A=s=>'data-ag-br-'+s,T=s=>`[data-testid="${s}"]`,Ts=(...a)=>a.map(T).join(','),BR=s=>'data-ag-borealis-'+s,CS=s=>'data-ag-cs-'+s,OWNED='data-ag-prism-theme-pack-owned',HOST_OWN='data-ag-owned',OWN_S=`[${OWNED}="1"],[${HOST_OWN}="1"]`,KIT_SVG=A('kit-svg'),REP_SP=A('status-replaced'),ROW_ACT=A('row-active-status'),ROW_TM=A('row-time'),M_RDY=A('mercury-ready'),WS_HI=A('ws-highlight'),SET_OP=A('settings-open'),SET_AV=A('settings-avatar'),R_TIP=A('rail-tip'),R_TIER=A('rail-tier'),RAIL_A=A('rail'),HM_A=A('home'),COL_A=BR('sidebar-collapsed'),BR_HOME=BR('home-active'),BR_MOT=BR('motion'),RAIL_HDR='[data-main-content-header="true"],[data-tiling-pane="top"][data-edge-left],.agy-portaled-layout-vars,[data-ag-br-home-rail-top="1"]',CS_COL=CS('sidebar-collapsed'),CS_RES=CS('resizing'),CS_DRAG=CS('drag-sorting'),CS_BLUR=CS('win-blur'),CS_MOT=CS('motion'),CS_PM=CS('perf-mode'),CS_IGRM=CS('ignore-rm'),ROW_ERR=CS('row-error'),ROW_RUN=CS('row-running'),KEEP_A='data-ag-sb-aux-keep',KEEP_W='--ag-sb-keep-w',KEEP_WV='clamp(216px, 24vw, 256px)',SB_ACT='sideBar/setIsOpenInternal',AUX_DUAL=CS('aux-dual'),MIN_KW=768,MUTEX_W=1024,SP_BODY='[data-side-panel-body]',AG_ST='data-agent-state',DSEL='data-selected',DACT='data-active',SUB_RUN='data-ag-sub-running',DST_A='data-status',AL='aria-label',PP_W='data-ag-pp-waiting',PP_Q='data-ag-pp-question',PP_A='data-ag-pp-approval',VIS='data-visible',DST='data-state',AEXP='aria-expanded',AHID='aria-hidden',TID='data-testid',DINST='data-instant',SLOT_CLS='ag-br-status-slot',SLOT_S='.'+SLOT_CLS,EX_S=`${SLOT_S},${OWN_S}`,PP='ag-prism-part-',RL='ag-br-rail-',SS='data-sidebar-section-',ROW_SB=T('conversation-row-sidebar'),ROW_PP=`.${PP}conv-row`,PROJ_HDR=T('project-header'),TOGGLE_SEL=Ts('sidebar-toggle','toggle-sidebar-button'),SET_SEL=Ts('settings-button','open-settings-button'),LIST_SEL=T('conversation-list-sidebar'),SB_ROOT=`${T('sidebar-split')}>div:first-child`,ACT_ROW=`${ROW_SB}[${DSEL}="true"],.agy-sidebar-row[${DSEL}="true"],${ROW_PP}[${DSEL}="true"],${ROW_PP}.is-active`,SP_TASK=T('status-task-running'),NAT_SP=Ts('status-loading-spinner','status-task-running','task-running-spinner'),ATT_DOT=T('attention-dot'),ATT_CNT=T('attention-count'),UNR_DOT=T('status-unread-dot'),SUB_TERM=Ts('agent-status-done','agent-status-killed','agent-status-canceled'),ATT_SEL=`${ATT_DOT},${ATT_CNT},${UNR_DOT}[data-tone="amber"]`,SB_P='ag-prism-sb-',CV_ST='data-ag-conv-state',CV_WK='data-ag-conv-waiting-kind',OV_BG=T('background-task-row'),SUB_H=Ts('subagent-node','running-row','background-task-row','browser-subagent-row','computer-subagent-row'),OV_ROOT=`${T('overview-panel')},[data-side-panel-body]`,OV_SP=`${NAT_SP},${ATT_DOT},${OV_BG} .animate-spin`,OV_BGR=`${OV_BG}[${SUB_RUN}="1"]`,HC_SEL='[data-hover-card-popup],[data-radix-popper-content-wrapper]',HC_SP=`${NAT_SP},${ATT_DOT},[${AG_ST}-dot],.animate-spin`,NAT_DOT=`.ag-pp-ud,.ag-prism-sb-amber,[${AG_ST}-dot],${UNR_DOT},${ATT_DOT},${ATT_CNT},[${TID}*="unread" i],[${TID}*="status-dot" i]`,WAIT_Q=`${ATT_DOT},${ATT_CNT},[${AG_ST}],[${DST_A}],.ag-prism-sb-amber,mj,svg:not([${KIT_SVG}="1"]),span[${AL}]:not([${TID}])`,LIST_ATTRS=[DSEL,DACT,'class',ROW_RUN,SUB_RUN,ROW_ERR,AG_ST,DST_A,CV_ST,CV_WK,'data-cascade-id','data-tone','aria-busy','data-running',PP_W,PP_Q,PP_A,AL,'hidden','style',TID],LEG_APPR_SVG=/lucide-(?:shield-alert|alert-circle|lock|bell|terminal)\b/i,LEG_QUES_SVG=/lucide-(?:circle-help|help-circle)\b/i,R_TIP_S=`.${RL}mono-btn,${Ts('new-conversation-button','automations-button','plugins-button')},${SET_SEL},.ag-cs-sb-more-btn`,SET_DLG='#ag-br-qs-popover[data-open="true"],[data-ag-cs-settings-dlg="1"],div[role="dialog"][aria-label*="Settings" i],div[role="dialog"][aria-label*="设置"]',CLK_SYNC=`${TOGGLE_SEL},${ROW_SB},${ROW_PP},${PROJ_HDR},.${PP}proj-btn,${SET_SEL}`,AUX_BTN=T('toggle-aux-sidebar'),AUX_SP=T('aux-pane-split'),AUX_EXCL=`${SP_BODY},${AUX_SP},${T('overview-panel')}`,WS_ATTRS=['data-project-id',`${SS}drop-id`,`${SS}id`,'data-workspace-id','data-path'],TIME_RE=/^(?:刚刚|今天|昨天|now|just\s*now|today|yesterday|\d+\s*(?:s(?:ec(?:ond)?s?)?|m(?:in(?:ute)?s?|os?)?|h(?:rs?|ours?)?|d(?:ays?)?|w(?:ks?|eeks?)?|y(?:rs?|ears?)?|months?|秒|分钟?|小时|天|周|星期|个月|月|年)(?:\s*(?:ago|前))?)$/i,RM_RE=/^(?:standard|ultra)$/,TRANK={none:0,unread:1,waiting:2,running:3,error:4};
const{S:ST_LBL,T:TIER_LBL,R:RAIL_LBL}=JSON.parse('{"S":{"thinking":["正在思考","Thinking"],"task":["后台任务运行中","Running task"],"approval":["等待你的批准","Waiting for approval"],"question":["等待你的回复","Waiting for reply"],"error":["执行异常 · 点击查看","Needs attention"],"done-unread":["已完成 · 未读","Completed · Unread"],"settling":["正在收尾","Finishing up"]},"T":{"running":["运行中","Running"],"waiting":["待处理","Waiting"],"error":["异常","Error"],"unread":["未读","Unread"]},"R":{"new-conversation-button":["新建会话","New conversation"],"automations-button":["自动化","Automations"],"plugins-button":["插件","Plugins"],"settings-button":["设置","Settings"],"open-settings-button":["设置","Settings"]}}');
const N=null,TR=true,FL=false,Q='question',AP='approval',ER='error',TK='task',TH='thinking',ID='idle',DU='done-unread',DC='data-cascade-id',S=v=>String(v||''),iF=v=>typeof v==='function',nowMs=()=>Date.now(),ga=(n,k)=>n?.getAttribute?.(k)??N,g1=(n,k)=>ga(n,k)==='1',gt=(n,k)=>ga(n,k)==='true',gf=(n,k)=>ga(n,k)==='false',hasC=(n,c)=>!!n?.classList?.contains?.(c),chN=n=>(n?.children?n.children.length:-1),pOf=n=>n?.parentElement||n?.parentNode||N,sa=(n,k,v)=>{try{n?.setAttribute?.(k,String(v));}catch{}},ra=(n,k)=>{try{n?.removeAttribute?.(k);}catch{}};
const s1=(n,k,on)=>{if(on){if(!g1(n,k))sa(n,k,'1');}else if(n?.hasAttribute?.(k))ra(n,k);};
const qs=(n,s)=>{try{return n?.querySelector?.(s)||N;}catch{return N;}},qsa=(n,s)=>{try{return n?.querySelectorAll?.(s)||[];}catch{return[];}};
const cl=(n,s)=>{try{return n?.closest?.(s)||N;}catch{return N;}},rm=n=>{try{n?.remove?.();}catch{}},ok=fn=>{try{return fn();}catch{return N;}};
const sp=(n,k,v,p)=>ok(()=>(v==N?n?.style?.removeProperty?.(k):n?.style?.setProperty?.(k,v,p))),off=o=>ok(()=>o?.disconnect?.()),dead=n=>!n||n.isConnected===FL,app=(p,...cs)=>{for(const c of cs)if(c)p?.appendChild?.(c);return p;};
const ins0=(p,c)=>(p.firstChild?p.insertBefore(c,p.firstChild):p.appendChild(c)),isSel=el=>gt(el,DSEL)||g1(el,DACT)||hasC(el,'is-active'),toTier=st=>(st===ER?ER:(st===TH||st===TK||st==='settling')?'running':(st===AP||st===Q)?'waiting':st===DU?'unread':'none'),isZh=doc=>S(doc?.documentElement?.lang).toLowerCase().startsWith('zh')||/[\u4e00-\u9fff]/.test(S(qs(doc,T('new-conversation-button'))?.textContent)),fmtLbl=(st,ms,zh)=>{const p=ST_LBL[st];return!p?'':(st===TH||st===TK?`${p[zh?0:1]} · ${Math.max(0.1,ms/1000).toFixed(1)}s`:p[zh?0:1]);};
const mk=(doc,tag,cls,attrs,own)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(own)sa(el,OWNED,'1');if(attrs)for(const[k,v]of Object.entries(attrs))sa(el,k,v);return el;};
const tagKit=n=>{if(!n)return;if(S(n.tagName).toLowerCase()==='svg')sa(n,KIT_SVG,'1');for(const s of qsa(n,'svg'))sa(s,KIT_SVG,'1');};
const isEdit=el=>!!(el&&(/^(?:INPUT|TEXTAREA|SELECT)$/i.test(S(el.tagName))||gt(el,'contenteditable')||cl(el,'[contenteditable="true"],[data-lexical-editor="true"]'))),cleanId=v=>{const s=S(v).trim();return!s||s==='main-section-header'||s==='standalone'?'':s;};
const wsName=h=>S((qs(h,`${T('project-header-label')},.${PP}proj-name`)||h)?.textContent).trim().replace(/\s+/g,' '),iRD=(h,d,s,f)=>d||s||f()||ga(h,BR_MOT)==='off'||ga(h,BR_MOT)==='reduced'||ga(h,CS_MOT)==='off'||ga(h,CS_PM)==='performance'||ga(h,CS_PM)==='eco'||(!g1(h,CS_IGRM)&&ga(h,BR_MOT)!=='full'&&!RM_RE.test(S(ga(h,CS_MOT)))&&!!ok(()=>iF(root.matchMedia)&&root.matchMedia('(prefers-reduced-motion: reduce)').matches)),wsId=h=>{for(let c=h,d=0;d<7&&c;d+=1,c=pOf(c)){for(const k of WS_ATTRS){const v=cleanId(ga(c,k));if(v)return v;}if(ga(c,TID)==='conversation-list-sidebar')break;}return'';};
const inEx=(el,stop)=>{for(let c=el;c&&c!==stop;c=pOf(c))if(g1(c,OWNED)||g1(c,HOST_OWN)||hasC(c,SLOT_CLS)||hasC(c,'agy-row-actions')||hasC(c,'ag-br-kit-icon'))return TR;return FL;};
const sv=(s,k)=>s?(s[k]||s.getPropertyValue?.(k)||''):'',pp=(s,k)=>s?.getPropertyPriority?.(k),isHid=(n,st,igR)=>{for(let c=n;c&&c!==st;c=pOf(c)){if(c.nodeType!==1)break;if(c.hidden===TR||c.hasAttribute?.('hidden'))return TR;const s=c.style;if(s&&(sv(s,'visibility')==='hidden'||(sv(s,'display')==='none'&&!(igR&&g1(c,REP_SP)&&(!s.getPropertyPriority||pp(s,'display')==='important')))))return TR;}return FL;};
const qVis=(r,sel,igR=TR)=>{for(const e of qsa(r,sel))if(e&&!inEx(e,r)&&!isHid(e,r,igR))return e;return N;};
const isNav=el=>!!el&&(S(el.tagName).toLowerCase()==='a'||ga(el,'href')!==N||S(ga(el,'role')).toLowerCase()==='link'),isProt=el=>isNav(el)||!!qs(el,'a[href]'),wkMap=k=>k===Q?Q:AP;
function dWt(r){
let k='';const ns=[],up=mods.userProfile,isWL=lb=>up?.isWaitLabel?up.isWaitLabel(lb):/^waiting\s+for\s+approval$/i.test(lb);
if(g1(r,PP_Q)||ga(r,DST_A)===Q)k=Q;
if(g1(r,PP_W)||g1(r,PP_A)||ga(r,DST_A)===AP||ga(r,AG_ST)==='waiting')k=AP;
for(const e of qsa(r,WAIT_Q)){
if(!e||g1(e,KIT_SVG)||g1(e,OWNED)||g1(e,HOST_OWN)||isNav(e)||inEx(e,r)||isHid(e,r,TR))continue;
const t=S(e.tagName).toLowerCase(),id=ga(e,TID),ag=ga(e,AG_ST),ds=ga(e,DST_A),p=e.parentElement,lb=S(ga(e,AL)).trim();
let h=id==='attention-dot'||id==='attention-count'?wkMap(k):ds===Q?Q:hasC(e,'ag-prism-sb-amber')||ds===AP||ag==='waiting'?AP:'';
if(!h&&t==='mj')h=ga(e,'data-tone')==='amber'||isWL(lb)?wkMap(up?.waitLabelKind?.(lb)):'';
if(!h&&t==='svg'){const c=S(ga(e,'class')||e.className)+' '+S(ga(e,'data-lucide'));h=LEG_QUES_SVG.test(c)?Q:LEG_APPR_SVG.test(c)?AP:'';}
else if(!h&&t==='span'&&!e.children?.length&&!S(e.textContent).trim()&&!ga(e,'role')&&!ga(e,'href')&&isWL(lb))h=wkMap(up?.waitLabelKind?.(lb));
if(!h||qs(e,'a[href]'))continue;
if(h===AP||!k)k=h;
ns.push((t==='svg'||id==='attention-dot'||id==='attention-count')&&p&&p!==r&&!isProt(p)&&!S(p.textContent).trim()&&!inEx(p,r)?p:e);
}
return{kind:k,nodes:ns};}
function iSt(r,sp,pv,fl,w,rs){
const fin=u=>pv===TH||pv===TK?'begin-settle':pv==='settling'?'keep-settling':!isSel(r)&&(u||fl===1||pv===DU)?DU:ID;
if(rs?.killed)return pv===TH||pv===TK?'begin-settle':ID;
const ov=rs?.source==='fallback-override',a0=ga(r,CV_ST),a=ov&&/^(?:approval|takeover|question)$/.test(a0)?'':a0,wk=ov?'':ga(r,CV_WK);
if(a===ER||rs?.hasError||g1(r,ROW_ERR)||fl===3||qVis(r,`[${AG_ST}="error"],[${DST_A}="error"],${UNR_DOT}[data-tone="error"]`))return ER;
if(rs?.source==='bridge'&&rs.waiting)return wkMap(rs.waitingKind);
if(a===Q)return Q;
if(a===AP||a==='takeover')return AP;
if(rs?.waiting)return wkMap(rs.waitingKind);
if(!ov&&(w?.kind===Q||fl===2||w?.kind===AP||w?.kind==='takeover'||qVis(r,ATT_SEL)))return w?.kind===Q||wk===Q?Q:AP;
if(a==='running')return TH;
if(a===TK)return TK;
if(rs?.isWorking)return TH;
if(rs?.background)return TK;
if(a==='unread')return isSel(r)?ID:DU;
if(rs)return fin(rs.unread);
if(!qs(r,SUB_TERM)&&(sp||g1(r,SUB_RUN)||gt(r,'aria-busy')||gt(r,'data-running')))return ga(sp,TID)==='status-task-running'||g1(r,SUB_RUN)||qs(r,`[${SUB_RUN}="1"],${OV_BG},${SP_TASK}`)?TK:TH;
return fin(0);}
function createIconsStatusController(doc, opts){
const isSuspFn=iF(opts?.isSuspended)?opts.isSuspended:()=>FL;
let dF=FL,pol='dark',sus=FL,col=FL,rInit=FL,lHome=FL,lD=TR,pD=TR,eng=N,wid=1,rSig='',pKey='',pCss='';
let rBox=N,mP=N,mL=N,lRow=N,mRaf=0,pRaf=0,hRaf=0,tipT=0,tR=0,sU=0,pW=-1,lcK='',lcSb=N,lcTm=N;
let tE=N,tX=N,tA=N,tipM='',tV=N,hE=N,oT=N,hObs=N,tObs=N,lRo=N,lObs=N,oL=N;
let wExp=TR,mC=0,kA=FL,fC=0,uSt=N,sS0=N,lSb=N,lSp=N,lS2=N,lTs=N,lSm=N,lOp=N,lKd=N;
const Tms={},mCar=new Map(),mAv=new Map(),slots=new Map(),oM=new Map(),pI=new Set(),rS=new Set(),mR=new Set(),mT=new Set(),rId=new WeakMap(),sTd=new WeakMap(),lsns=[],brOf=n=>n?.getBoundingClientRect?.()||N,raf=fn=>(iF(root.requestAnimationFrame)?root.requestAnimationFrame(fn):0),caf=id=>id&&root.cancelAnimationFrame?.(id),pn=n=>n?.parentNode||N,kitOf=()=>root.__agPrismBorealisKitEngine||N,de=()=>doc?.documentElement,evD=()=>{lD=TR;if(!iDR())sSy(48);};
const gL=()=>qs(doc,LIST_SEL),gTb=()=>{for(const b of qsa(doc,TOGGLE_SEL))if(!cl(b,AUX_EXCL))return b;return N;},gSb=()=>qs(doc,SB_ROOT)||doc;
const vw=()=>Number(root.innerWidth||de()?.clientWidth||0),isB=v=>typeof v==='boolean',getSt=()=>{const s=mods.userProfile?.getCachedStore?.(doc);return iF(s?.getState)?s:N;};
const getSb=s=>ok(()=>s?.getState?.()?.sideBar)||N,iAO=()=>{const sh=qs(doc,'.agy-sheet');return!!((sh&&(gt(sh,'data-side-panel-docked')||gt(sh,'data-side-panel-maximized')))||gt(qs(doc,AUX_BTN),AEXP)||g1(qs(doc,AUX_SP),AUX_DUAL));};
const iAM=()=>{const w=vw();return w>=MIN_KW&&w<MUTEX_W&&iAO();};
const shK=sb=>{const h=de();return!!(h&&!g1(h,CS_COL)&&iAM()&&(sb!==undefined?sb:getSb(getSt()))?.isOpen===TR);};
const setKeep=on=>{const h=de(),nx=!!on;if(!h||nx===kA)return;kA=nx;if(nx){sa(h,KEEP_A,'1');sp(h,KEEP_W,KEEP_WV);}else{ra(h,KEEP_A);sp(h,KEEP_W,N);}};
const dispSb=open=>{const st=getSt();if(!iF(st?.dispatch))return FL;ok(()=>st.dispatch({type:SB_ACT,payload:!!open}));return TR;};
const isHome=()=>g1(de(),BR_HOME),isRed=()=>iRD(de(),dF,sus,isSuspFn),iNM=iF(root.MutationObserver)&&/\[native code\]/.test(S(root.MutationObserver)),iCN=kp=>{const h=de();if(!h)return FL;if(g1(h,CS_COL))return TR;if(kp)return FL;const sb=getSb(getSt());if(isB(sb?.isOpen)&&!iAM())return!sb.isOpen;return gf(gTb(),AEXP);};
const mkObs=(el,o,fn)=>(iF(root.MutationObserver)&&el?ok(()=>{const x=new root.MutationObserver(fn);x.observe(el,o);return x;}):N);
const hideSp=el=>{if(!el||isProt(el)||g1(el,REP_SP))return;s1(el,REP_SP,1);sp(el,'display','none','important');rS.add(el);};
const unhideSp=el=>{if(!el||!g1(el,REP_SP)||cl(el,SET_SEL))return;ra(el,REP_SP);const p=pp(el.style,'display');if(!el.style?.getPropertyPriority||p==='important')sp(el,'display',N);rS.delete(el);};
const clrW=(r,kp)=>{for(const x of qsa(r,`[${REP_SP}="1"]`))if(x!==kp&&!x.contains?.(kp)&&(ok(()=>x.matches?.(WAIT_Q))||qs(x,`${ATT_SEL},.${SB_P}amber`)))unhideSp(x);};
const setT=(k,fn,ms,f)=>{if(dF||(!f&&Tms[k]))return;if(Tms[k])root.clearTimeout?.(Tms[k]);if(!iF(root.setTimeout)){Tms[k]=0;fn();return;}let dn=0;const id=root.setTimeout(()=>{dn=1;Tms[k]=0;if(!dF)fn();},ms);Tms[k]=dn?0:id;};
const tx=(e,v)=>{if(e)e.textContent=v;};
const pRf=()=>{
for(const[k,v]of[...mCar])if(dead(k)||dead(v)){rm(v);mCar.delete(k);}
for(const[k,v]of[...mAv])if(dead(k)||dead(v.wrap)){rm(v.wrap);mAv.delete(k);}
for(const s of[rS,mR,mT])for(const el of[...s])if(dead(el))s.delete(el);
if(lRow&&dead(lRow)){lRow=N;pKey='';}
if(tA&&dead(tA))hideTip();
if(hE&&dead(hE))hE=N;
};
const sLc=(c,h)=>{
const k=`${c?1:0}:${h?1:0}`,sb=qs(doc,SB_ROOT),tm=qs(doc,'[data-testid="title-menu-bar"]');
if(k===lcK&&sb===lcSb&&tm===lcTm){if(tE)s1(tE,HM_A,h);return;}
lcK=k;lcSb=sb;lcTm=tm;
if(sb){s1(sb,RAIL_A,c);s1(sb,HM_A,h);}
for(const el of qsa(doc,RAIL_HDR)){s1(el,RAIL_A,c);s1(el,HM_A,h);}
if(tm)s1(tm,HM_A,h);
if(tE)s1(tE,HM_A,h);
};
const syncSet=(sc,cr)=>{
sc=sc||doc;if(!sc?.querySelectorAll)return;
const up=mods.userProfile?.getProfile?.(doc),hid=!!up?.privacyHidden,kit=cr?kitOf():N,url=hid?'':S(up?.effectiveAvatarUrl),ch=hid?'U':S(up?.initial1||up?.initials||'A'),tn=hid||!(up?.name||up?.email)?'':S(up?.tone),ns=(t,a)=>{const n=iF(doc.createElementNS)?doc.createElementNS(SVG_NS,t):doc.createElement(t);for(const[k,v]of Object.entries(a))sa(n,k,v);return n;};
for(const b of qsa(sc,SET_SEL)){
if(!b||cl(b,OWN_S))continue;
let r=mAv.get(b);
if(!r||dead(r.wrap)||r.wrap.parentNode!==b){
if(r?.wrap)rm(r.wrap);
const w=mk(doc,'span','ag-br-settings-avatar',{[AHID]:'true'},1),im=mk(doc,'img','ag-br-settings-av-img',{alt:'',referrerpolicy:'no-referrer'}),co=mk(doc,'span','ag-br-settings-av-core');
im.addEventListener?.('error',()=>ra(w,'data-has-img'));
app(w,im,co);sa(b,SET_AV,'1');ra(b,'data-ag-br-icon-swapped');ins0(b,w);
r={wrap:w,img:im,core:co,n:-1,ch:'',tone:N,url:N};mAv.set(b,r);
}
if(r.n!==chN(b)){for(const k of qsa(b,'.ag-br-kit-icon'))rm(k);for(const s of qsa(b,'svg'))if(!g1(s,KIT_SVG)&&!cl(s,OWN_S))hideSp(s);r.n=chN(b);}
if(r.ch!==ch){tx(r.core,ch);r.ch=ch;}
if(r.tone!==tn){sp(r.core,'--av-bg',tn||N);sp(r.core,'--av-fg',tn?'#fff':N);r.tone=tn;}
if(r.url!==url){if(url){sa(r.img,'src',url);sa(r.wrap,'data-has-img','1');}else{ra(r.wrap,'data-has-img');ra(r.img,'src');}r.url=url;}
if(cr&&!mCar.has(b)){
const sv=ok(()=>kit?.iconChevronDown?.(12))||app(ns('svg',{width:12,height:12,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2}),ns('path',{d:'M6 9l6 6 6-6'}));
tagKit(sv);const c=app(mk(doc,'span','ag-br-settings-caret',{[AHID]:'true'},1),sv);app(b,c);mCar.set(b,c);
}
}
};
const sCS=()=>{
if(!mCar.size||!doc)return;
const open=gt(doc.getElementById?.('ag-br-qs-popover'),'data-open')||!!qs(doc,SET_DLG);
for(const btn of mCar.keys())s1(btn,SET_OP,open||gt(btn,AEXP)||ga(btn,DST)==='open');
};
const rowTid=(el,pfx)=>{
const cid=ga(el,'data-cascade-id')||ga(el,'data-conversation-id')||ga(el,'data-conv-id');
if(cid)return `${pfx}:${cid}`;
let id=rId.get(el);if(!id){id=`${pfx}:w${wid++}`;rId.set(el,id);}
return id;
};
const sRA=(row,st)=>{
if(!row?.setAttribute)return;
if(st&&st!=='idle'){
sa(row,ROW_ACT,'1');mR.add(row);
for(const el of qsa(row,`span,time,.${PP}pin`)){
if(!el||g1(el,ROW_TM)||inEx(el,row)||cl(el,'.agy-row-shortcut-badge'))continue;
if(hasC(el,`${PP}pin`)||hasC(el,`${PP}conv-time`)){sa(el,ROW_TM,'1');mT.add(el);continue;}
if(el.children?.length>0)continue;
const t=S(el.textContent).trim();
if(t&&t.length<=18&&TIME_RE.test(t)){sa(el,ROW_TM,'1');mT.add(el);}
}
}else{s1(row,ROW_ACT,0);mR.delete(row);}
};
const unreg=(e,tid,rec)=>{
const r=rec||slots.get(tid)||N;
ok(()=>{if(e?.unregisterThread)e.unregisterThread(tid);else if(e){e.setThreadState?.(tid,'idle');const x=e.entries?.get?.(tid);if(x){ok(()=>e.clearSettleTimer?.(x));x.canvas=x.ctx=x.slotEl=N;e.entries.delete(tid);}e.syncRafLoop?.();}});
if(r?.slot){if(tA===r.slot)hideTip();rm(r.slot);}
slots.delete(tid);
if(r?.host){sRA(r.host,'idle');if(!dead(r.host)){const keep=n=>{for(const o of slots.values())if(o?.host&&(o.host===n||o.host.contains?.(n)))return TR;return FL;};if(!keep(r.host)){unhideSp(r.host);for(const x of qsa(r.host,`[${REP_SP}="1"]`))if(!keep(x))unhideSp(x);}}}
};
const ensureEng=()=>{
if(eng||dF)return eng;
const kit=kitOf();if(!iF(kit?.SidebarStatusEngine))return N;
eng=ok(()=>new kit.SidebarStatusEngine({
theme:pol,isReducedMotion:isRed,
onSettleComplete(tid){
if(dF||!eng)return;
const rec=slots.get(tid);
if(!rec||dead(rec.host)||isSel(rec.host))return unreg(eng,tid,rec);
eng.setThreadState(tid,'done-unread');rec.state='done-unread';sRA(rec.host,'done-unread');
},
}));
ok(()=>eng?.refreshReducedMotion?.());
return eng;
};
const hideNat=(h,kp,wn,noW)=>{const ex=`${EX_S},.agy-row-actions`,wS=`${ATT_SEL},.${SB_P}amber`;for(const s of qsa(h,`${NAT_SP},.${PP}spinner,.${SB_P}spin,${NAT_DOT}`))if(s&&s!==kp&&!cl(s,ex)&&!(noW&&ok(()=>s.matches?.(wS))))hideSp(s);for(const d of qsa(h,'.bg-emerald-500,.bg-green-500,.bg-amber-500'))if(d&&d!==kp&&!S(d.textContent).trim()&&!cl(d,ex)&&!(noW&&hasC(d,'bg-amber-500')))hideSp(d);if(wn)for(const n of wn)if(n&&n!==kp)hideSp(n);};
const ensureSlot=(tid,h,spEl,e,wn,noW)=>{let r=slots.get(tid);if(!r||!r.slot||r.host!==h){if(r?.slot){if(tA===r.slot)hideTip();rm(r.slot);}const sl=mk(doc,'span',SLOT_CLS,{[TID]:'borealis-status-badge',[DST]:ID,[AHID]:'true'},1),m=S(tid).startsWith('ov:')?oM.get(tid):N,t0=m&&nowMs()-m.at<6e5?m.t0:nowMs();if(m)oM.delete(tid);r={host:h,slot:sl,state:ID,t0};slots.set(tid,r);sTd.set(sl,tid);e.registerThread(tid,sl,ID);}const a=pn(spEl)?spEl:(pn(wn?.[0])?wn[0]:N);if(a){hideSp(a);hideNat(h,a,wn,noW);if(pn(r.slot)!==pn(a))pn(a).insertBefore(r.slot,a);}else{hideNat(h,N,wn,noW);const l=h.lastElementChild,tg=qs(h,`.${PP}conv-meta`)||(l&&S(l.className).includes('shrink-0')?l:h);if(pn(r.slot)!==tg)app(tg,r.slot);}return r;};
const applyStatus=(tid,r,spE,e,fl)=>{const cid=ga(r,DC),rs=cid?mods.resolveCascadeStatus?.(cid,doc,r):N,w=dWt(r),pv=e.getThreadState(tid),des=iSt(r,spE,pv,fl,w,rs),ov=rs?.source==='fallback-override';if(des===ID){if(slots.has(tid)||e.entries?.has?.(tid))unreg(e,tid,slots.get(tid));return sRA(r,ID);}const exW=(pv===AP||pv===Q)&&(des===TH||des===TK||des===DU);if(exW||ov)clrW(r,spE);const rec=ensureSlot(tid,r,spE,e,exW||ov?N:w.nodes,exW||ov);let fs=pv;if(des==='begin-settle'){e.beginSettle(tid,pv===TK?TK:TH);fs='settling';}else if(des!=='keep-settling'&&des!==pv){e.setThreadState(tid,des);fs=des;if(des===TH||des===TK)rec.t0=nowMs();}rec.state=fs;sRA(r,fs);};
const sbFlag=r=>qVis(r,`${UNR_DOT}[data-tone="error"]`)?3:qVis(r,ATT_SEL)?2:qVis(r,`${UNR_DOT},[${TID}*="unread" i],.bg-emerald-500,.bg-green-500`)?1:0,sSt=list=>{const e=ensureEng();if(!e||!doc?.querySelectorAll)return;const al=new Set(),sc=list||doc;if(!lD&&iNM&&lObs&&list&&list===oL&&!qs(doc,`.${SB_P}row`)){for(const[tid,rec]of slots)if(/^(?:sb|pp|st):/.test(tid)&&!dead(rec.host)&&!dead(rec.slot))al.add(tid);}else{lD=FL;const scan=(s,sel,p,ss,fn)=>{for(const r of qsa(s,sel))ok(()=>{const id=rowTid(r,p);al.add(id);applyStatus(id,r,qVis(r,ss),e,fn(r));});};scan(sc,ROW_SB,'sb',`${NAT_SP},.animate-spin`,sbFlag);scan(sc,ROW_PP,'pp',`.${PP}spinner`,r=>qVis(r,'.ag-pp-ud')?1:0);scan(doc,`.${SB_P}row`,'st',`.${SB_P}spin`,r=>qVis(r,`.${SB_P}amber`)?2:0);}
const setSt=(id,h,s,k,wn)=>{al.add(id);const r=ensureSlot(id,h,s,e,wn);if(e.getThreadState(id)!==k){e.setThreadState(id,k);r.t0=nowMs();}r.state=k;};
const hasSw=h=>g1(h,A('swarm-glyph'))||!!ga(h,A('member-kind'))||!!qs(h,`.ag-br-swarm-glyph,.ag-br-swarm-glyph-slot,${T('borealis-swarm-glyph')},[${A('swarm-glyph')}]`)||(ga(h,TID)==='subagent-node'&&(iF(mods.createSessionMastheadController)||iF(mods.createSwarmGlyphsController))),isTk=(s,h)=>{const t=ga(s,TID);return t==='status-task-running'||t==='task-running-spinner'||ga(h,TID)==='background-task-row';};
for(const ov of qsa(doc,OV_ROOT)){
const inS=!!((ov.matches?.(SP_BODY)||cl(ov,SP_BODY))&&!cl(ov,T('overview-panel')));
for(const s of qsa(ov,OV_SP)){if(!s||cl(s,`${ROW_SB},${EX_S},.agy-hover-actions`))continue;const h=cl(s,SUB_H)||(inS?N:s.parentElement);if(!h)continue;if(cl(s,`[${A('swarm-glyph')}="1"],${T('subagent-node')}`)||hasSw(h)){hideSp(s);continue;}const c=ga(h,DC),rs=c?mods.resolveCascadeStatus?.(c,doc,h):N,w=ga(s,TID)==='attention-dot'?dWt(h):N;setSt(rowTid(h,'ov'),h,s,rs?.hasError?ER:rs?.waiting?wkMap(rs.waitingKind):(w?.kind?wkMap(w.kind):(isTk(s,h)?TK:TH)),w?.nodes||N);}
for(const r of qsa(ov,OV_BGR)){if(!r||cl(r,ROW_SB))continue;const id=rowTid(r,'ov');if(al.has(id))continue;let s=qs(r,`${NAT_SP},.animate-spin`);if(!s)for(const v of qsa(r,'svg'))if(!g1(v,KIT_SVG)&&!cl(v,`${EX_S},.agy-hover-actions,button`)){s=v;break;}if(s)setSt(id,r,s,TK,N);}}
for(const hc of qsa(doc,HC_SEL))for(const s of qsa(hc,HC_SP)){if(!s||cl(s,EX_S))continue;if(s.hasAttribute?.(`${AG_ST}-dot`)&&cl(s.parentElement,NAT_SP)){hideSp(s);continue;}const h=cl(s,`${ROW_SB},${SUB_H}`)||s.parentElement;if(!h)continue;const c=ga(h,DC),rs=c?mods.resolveCascadeStatus?.(c,doc,h):N,stA=ga(s,AG_ST)||ga(h,AG_ST)||'',w=dWt(h);setSt(rowTid(s,'hc'),h,s,rs?.hasError?ER:rs?.waiting?wkMap(rs.waitingKind):stA===ER?ER:(w.kind?wkMap(w.kind):(stA==='waiting'?AP:(isTk(s,h)?TK:TH))),w.nodes);}
const ovO=!!qs(doc,T('overview-panel')),fbR=!!ok(()=>root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc)?.hasActive||root.__agPrismHostEnhancer?._activeFiberSubagents?.hasActive);
for(const[id,rec]of[...slots])if(!al.has(id)||dead(rec.host)||dead(rec.slot)){if(S(id).startsWith('ov:')&&!ovO&&(rec.state===TH||rec.state===TK||rec.state===AP||rec.state===Q)){if(oM.size>=32)oM.delete(oM.keys().next().value);oM.set(id,{state:rec.state,t0:rec.t0,at:nowMs()});}unreg(e,id,rec);}
if(oM.size&&!ovO&&!fbR){const n=nowMs();for(const[k,v]of oM)if(n-v.at>30000)oM.delete(k);}
if(e.entries?.entries)for(const[id,x]of[...e.entries])if(!slots.has(id)||dead(x?.slotEl))unreg(e,id,slots.get(id)||N);};
const hideTip=()=>{if(tipT){root.clearInterval?.(tipT);tipT=0;}if(tR){caf(tR);tR=0;}if(tV){sa(tV[0],'title',tV[1]);tV=N;}tA=N;tipM='';if(tE)sa(tE,VIS,'0');};
const resRailTip=(el)=>{
if(!el)return N;
const zh=isZh(doc),idx=zh?0:1;
if(hasC(el,`${RL}mono-btn`)){
const name=S(ga(el,R_TIP)||ga(el,AL)).trim();if(!name)return N;
const tier=ga(el,R_TIER)||'none';
return{text:name+(TIER_LBL[tier]?` · ${TIER_LBL[tier][idx]}`:''),state:tier==='none'?'rail':tier};
}
if(!col)return N;
const id=ga(el,TID)||'',fb=RAIL_LBL[id]?RAIL_LBL[id][idx]:(hasC(el,'ag-cs-sb-more-btn')?(zh?'更多':'More'):''),text=fb||S(ga(el,AL)||(tV?.[0]===el?tV[1]:ga(el,'title'))).trim();
return text?{text,state:'rail'}:N;
};
const updTip=()=>{
if(!tE||dead(tA))return hideTip();
if(tipM==='rail'){const i=resRailTip(tA);if(!i)return hideTip();sa(tE,DST,i.state);if(tX)tX.textContent=i.text;return;}
const tid=sTd.get(tA),rec=tid?slots.get(tid):N,st=rec?.state||ga(tA,DST)||'idle',lbl=st&&st!=='idle'?fmtLbl(st,nowMs()-(rec?.t0||nowMs()),isZh(doc)):'';
if(!lbl)return hideTip();
sa(tE,DST,st);if(tX)tX.textContent=lbl;
};
const showTip=(anc,mode)=>{
if(dF||!anc?.getBoundingClientRect||!doc?.body||(mode!=='rail'&&ga(anc,DST)==='idle'))return;
const r=brOf(anc);if(!r)return;
if(tR){caf(tR);tR=0;}
if(tV&&tV[0]!==anc){sa(tV[0],'title',tV[1]);tV=N;}
if(mode==='rail'&&!tV&&anc.hasAttribute?.('title')){const t=ga(anc,'title');if(t!==N){tV=[anc,t];ra(anc,'title');}}
if(!tE||!tE.isConnected){tX=mk(doc,'span');tE=app(mk(doc,'div','ag-br-status-tooltip',{role:'tooltip',[VIS]:'0'},1),mk(doc,'span','ag-br-status-tooltip-dot'),tX);s1(tE,HM_A,isHome());doc.body.appendChild(tE);}
tA=anc;tipM=mode||'status';updTip();if(!tA)return;
const th=26,w0=root.innerWidth||1280,vh=root.innerHeight||800,est=Math.min(280,Math.max(72,S(tX?.textContent).length*7+30)),place=(tw)=>{let lf=r.right+10;if(lf+tw+10>w0)lf=Math.max(8,r.left-tw-10);tE.style.left=`${Math.round(lf)}px`;tE.style.top=`${Math.round(Math.max(8,Math.min(vh-th-8,r.top+(r.height-th)/2)))}px`;};
place(est);
if(r.right+280>w0&&iF(root.requestAnimationFrame))tR=raf(()=>{tR=0;if(dF||!tE||tA!==anc)return;const rw=brOf(tE)?.width;if(rw>20&&Math.abs(rw-est)>6)place(rw);});
sa(tE,VIS,'1');if(tipT){root.clearInterval?.(tipT);tipT=0;}
if(tipM==='status'){const st=ga(anc,DST);if((st===TH||st===TK)&&iF(root.setInterval)&&!isRed())tipT=root.setInterval(updTip,200);}
};
const onScroll=()=>{sU=nowMs()+150;if(tA)hideTip();};
const iDR=()=>g1(de(),CS_RES)||g1(de(),CS_DRAG)||!!root.__agPrismDomBus?.isDragResizing?.(),iRT=()=>iDR()||!!root.__agPrismDomBus?.isRouteTransitioning?.(),dtL=()=>{off(lRo);off(lObs);ok(()=>oL?.removeEventListener?.('scroll',onScroll,FL));lRo=lObs=oL=N;lD=pD=TR;};
const sPR=()=>{if(dF)return;pD=TR;if(iDR())return;if(!iF(root.requestAnimationFrame))return sPl(TR);if(!pRaf)pRaf=raf(()=>{pRaf=0;if(!dF&&!iDR())sPl(TR);});};
const obL=l=>{
if(l===oL)return;dtL();oL=l;if(!l)return;
if(iF(root.ResizeObserver))lRo=ok(()=>{const x=new root.ResizeObserver(()=>{if(dF)return;if(iRT()){pD=TR;sSy(240);}else sPR();});x.observe(l);return x;});
const ign=n=>!n||n.nodeType!==1||cl(n,`${OWN_S},[data-testid*="overlay-scrollbar"]`);
lObs=mkObs(l,{childList:TR,subtree:TR,attributes:TR,attributeFilter:LIST_ATTRS},ms=>{let dL=0,dP=0;for(const m of ms){const t=m.target;if(ign(t))continue;if(m.type==='attributes'){const a=m.attributeName,spC=a==='class'&&(hasC(t,'animate-spin')||ok(()=>t.matches?.(`${NAT_SP},.${PP}spinner,.${SB_P}spin,[${REP_SP}="1"],svg`)));if(a==='style'&&g1(t,REP_SP)&&sv(t.style,'display')==='none'&&(!t.style?.getPropertyPriority||pp(t.style,'display')==='important')&&sv(t.style,'visibility')!=='hidden'&&!t.hidden&&!t.hasAttribute?.('hidden'))continue;if(a==='class'&&!spC&&!ok(()=>t.matches?.(`${ROW_SB},${ROW_PP},${PROJ_HDR},${TOGGLE_SEL},.${SB_P}row,button,a`)))continue;const selA=a===DSEL||a===DACT,grp=!!cl(t,`${PROJ_HDR},.${PP}proj-btn,.${PP}sec-toggle,${TOGGLE_SEL}`);if(!selA&&!grp)dL=1;if(selA||grp||!lRow||dead(lRow)||t===lRow||t===l||(a==='class'&&t.contains?.(lRow)))dP=1;}else if(m.type==='childList'){if(m.addedNodes?.length||m.removedNodes?.length){let o=0;for(const n of m.addedNodes||[])if(!ign(n)){o=1;break;}if(!o)for(const n of m.removedNodes||[])if(!ign(n)){o=1;break;}if(!o)continue;}dL=1;if(!lRow||dead(lRow)||(t!==lRow&&!lRow.contains?.(t)))dP=1;}}if(dL||dP){if(dL)lD=TR;if(dP)pD=TR;if(!iDR()){const rem=sU-nowMs();sSy(rem>0?Math.max(80,Math.ceil(rem)+16):64);}}});
ok(()=>l.addEventListener?.('scroll',onScroll,{passive:TR}));};
const rPl=(l,c,h,f)=>{
if(!l?.getBoundingClientRect||(!f&&iDR()))return{m:0};
const r=c||h?N:qs(l,ACT_ROW);
if(!r?.getBoundingClientRect)return{m:1,clr:1,imm:!!(c||h)};
if(!f&&!pD&&iNM&&lRo&&lObs&&l===mL&&r===lRow&&pn(mP)===l&&g1(mP,VIS)&&pKey)return{m:2};
const lr=brOf(l),rr=brOf(r),sl=l.scrollLeft||0,st=l.scrollTop||0;
if(!rr||!lr||rr.width<8||rr.height<8||lr.width<20)return{m:1,clr:0,imm:FL};
return{m:3,row:r,px:Math.round(rr.left-lr.left+sl),py:Math.round(rr.top-lr.top+st),pw:Math.round(rr.width),ph:Math.round(rr.height)};
};
const cPl=(l,c)=>{if(mP)sa(mP,VIS,'0');if(l)ra(l,M_RDY);if(c)lRow=N;pKey='';pW=-1;};
const aPl=(l,s,f)=>{
if(dF||!doc||(!f&&s?.m===0))return;
if(!l){caf(hRaf);hRaf=0;if(mL){ra(mL,M_RDY);mL=N;}pKey='';pW=-1;return dtL();}
obL(l);
if(!l.getBoundingClientRect){if(mL){ra(mL,M_RDY);mL=N;}return;}
if(mL!==l){if(mL)ra(mL,M_RDY);if(mP&&pn(mP)!==l){rm(mP);mP=N;pW=-1;}mL=l;pKey='';}
if(!mP||pn(mP)!==l){mP=mk(doc,'div','ag-br-side-pill-indicator',{[AHID]:'true',[VIS]:'0'},1);ins0(l,mP);pW=-1;}
pD=FL;if(!s||s.m===2)return;
if(s.m!==3){
if(!s.imm&&g1(l,M_RDY)&&iF(root.requestAnimationFrame)){
if(!hRaf)hRaf=raf(()=>{hRaf=0;if(dF)return;const c0=gL(),rs=rPl(c0,col,isHome(),TR);if(rs.m===3)aPl(c0,rs,FL);else{cPl(c0,rs.clr);if(mL&&mL!==c0)ra(mL,M_RDY);}});
return;}
if(hRaf){caf(hRaf);hRaf=0;}
return cPl(l,s.clr);}
if(hRaf){caf(hRaf);hRaf=0;}
const{row,px,py,pw,ph}=s,pk=`${pw}:${ph}:${px}:${py}:${row===lRow?1:0}`;
if(!f&&pk===pKey&&g1(mP,VIS))return;
pKey=pk;const sn=!!(f||!lRow||lRow===row||isRed());s1(mP,DINST,sn);
if(pw!==pW){mP.style.width=`${pw}px`;pW=pw;}
mP.style.transform=`translate3d(${px}px,${py}px,0) scaleY(${(ph/34).toFixed(4)})`;
sa(mP,VIS,'1');sa(l,M_RDY,'1');lRow=row;
if(sn&&iF(root.requestAnimationFrame)){caf(mRaf);mRaf=raf(()=>{mRaf=0;if(!dF&&mP)ra(mP,DINST);});}
};
const sPl=(f)=>{if(!dF&&doc){const l=gL();aPl(l,rPl(l,col,isHome(),f),f);}};
const rPI=()=>{const t=S(doc?.getElementById?.('ag-prism-part-hide-css')?.textContent);if(t===pCss)return;pCss=t;pI.clear();const re=/data-sidebar-section(?:-drop)?-id="([^"]+)"/g;let m;while((m=re.exec(t)))pI.add(m[1].replace(/\\(.)/g,'$1'));};
const iHH=(h,l)=>{
if(dead(h))return TR;
const isP=hasC(h,`${PP}proj-btn`),cG=isP?(cl(h,`.${PP}grid[data-collapsed="1"]`)||(cl(h,`.${PP}section[data-collapsed="true"]`)?cl(h,`.${PP}grid`):N)):N;
for(let g=!!cG,c=h;c&&c!==l&&c!==doc&&c!==de();c=pOf(c)){
if(c.hidden===TR||gt(c,AHID)||g1(c,'data-ch17-hidden')||g1(c,'data-ag-pp-hidden'))return TR;
if(!isP&&pI.size){const id=ga(c,`${SS}drop-id`)||ga(c,`${SS}id`);if(id&&pI.has(id))return TR;}
const s=c.style;if(s?.display==='none'||(!g&&(s?.visibility==='hidden'||s?.pointerEvents==='none')))return TR;
if(c===cG)g=FL;
}
return FL;
};
const wsHdrs=l=>{if(!l?.querySelectorAll)return[];rPI();return[...qsa(l,`.${PP}proj-btn`),...qsa(l,PROJ_HDR)].filter(h=>!iHH(h,l));};
const cWs=l=>{
const o=[],sI=new Set(),sN=new Set();
for(const h of wsHdrs(l)){
if(o.length>=14)break;
const n=wsName(h),id=wsId(h),nm=n.toLowerCase();
if(!n||(id?sI.has(id):sN.has(nm)))continue;
if(id)sI.add(id);sN.add(nm);
const g=cl(h,`.${PP}project`)||cl(h,`[${SS}drop-id],[${SS}id]`)||cl(h,T('project-header-container'))?.parentElement||h.parentElement?.parentElement;
let ac=FL,tr='none';
for(const r of qsa(g,`${ROW_SB},${ROW_PP}`)){if(isSel(r))ac=TR;const t=toTier(ga(qs(r,SLOT_S),DST)||(qs(r,NAT_SP)?'thinking':'idle'));if(TRANK[t]>TRANK[tr])tr=t;}
o.push({id,name:n,norm:nm,active:ac,tier:tr});
}
return o;
};
const eWs=(id,nm)=>{
wExp=TR;mC=0;const tb=gTb();ra(de(),CS_COL);
if(iAM()&&dispSb(TR))sSy(0);else if(gf(tb,AEXP))ok(()=>tb.click());
sSy(20);
setT('exp',()=>{
const hs=wsHdrs(gL()),lv=(id&&hs.find(h=>wsId(h)===id))||hs.find(h=>wsName(h).toLowerCase()===nm)||N;
if(dead(lv))return;
const sc=cl(lv,`.${PP}section[data-collapsed="true"]`);if(sc)ok(()=>qs(sc,`.${PP}sec-toggle`)?.click?.());
if(gf(lv,AEXP))ok(()=>lv.click());
ok(()=>lv.scrollIntoView?.({block:'nearest',behavior:isRed()?'auto':'smooth'}));
if(hE&&hE!==lv)ra(hE,WS_HI);hE=lv;sa(lv,WS_HI,'1');
if(iF(root.setTimeout))setT('hi',()=>{if(hE)ra(hE,WS_HI);hE=N;},700,1);
},95,1);
};
const sRl=(la,na,kp)=>{
const h=de();if(!h)return;
const k=isB(kp)?kp:shK();setKeep(k);
const nx=isB(na)?na:iCN(k);if(!rInit){rInit=TR;wExp=!nx;}
const ch=nx!==col;if(ch&&!nx)wExp=TR;col=nx;s1(h,COL_A,nx);sLc(nx,isHome());
if(ch){pD=TR;hideTip();const d={expanded:!nx,collapsed:nx};ok(()=>{if(iF(root.CustomEvent))root.dispatchEvent?.(new root.CustomEvent('ag-borealis-sidebar-toggle',{detail:d}));root.__agPrismBorealis?.onSidebarToggle?.(d);});}
const l=la!==undefined?la:gL();if(!l)return;
if(!rBox||pn(rBox)!==l){rm(rBox);rBox=mk(doc,'div',`${RL}monograms`,{role:'list'},1);app(l,rBox);rSig='';}
if(!nx)return;
const wl=cWs(l),sg=wl.map(w=>`${w.id||w.norm}:${w.name}:${w.active?1:0}:${w.tier}`).join('|');
if(sg===rSig)return;rSig=sg;while(rBox.firstChild)rBox.removeChild(rBox.firstChild);
if(!wl.length)return;
app(rBox,mk(doc,'div',`${RL}divider`,{[AHID]:'true'}));const kit=kitOf();
for(const w of wl){
const b=mk(doc,'button',`${RL}mono-btn`,{role:'listitem',[R_TIP]:w.name,[R_TIER]:w.tier,[AL]:w.name});
b.type='button';if(w.id)sa(b,'data-project-id',w.id);if(w.active)sa(b,DACT,'1');
const f=ok(()=>kit?.iconWorkspaceFolder?.(16));if(f){tagKit(f);app(b,f);}else tx(b,w.name.slice(0,1).toUpperCase());
if(w.tier!=='none')app(b,mk(doc,'span',`${RL}status-dot`,{'data-tier':w.tier,[AHID]:'true'}));
b.addEventListener('click',()=>{hideTip();eWs(w.id,w.norm);});app(rBox,b);
}
};
const rBt=f=>{
const l=gL(),k=shK(),nc=iCN(k),hm=isHome();if(nc!==col||hm!==lHome||k!==kA)pD=TR;lHome=hm;
const wr=!!(f||lD);if(f){pRf();syncSet(gSb(),1);sSt(l);}else if(lD){pRf();sSt(l);}
sRl(l,nc,k);sCS();
if(!nc&&!hm&&(pD||wr||l!==mL)&&iF(root.requestAnimationFrame)){if(!pRaf)pRaf=raf(()=>{pRaf=0;sPl(FL);});return;}
aPl(l,rPl(l,nc,hm,FL),FL);
};
const sSy=ms=>setT('loc',()=>rBt(FL),ms==N?16:ms),bSt=()=>{
const st=getSt();if(!st||!iF(st.subscribe)||(uSt&&sS0===st))return;
if(uSt){ok(uSt);uSt=sS0=N;}
const i0=ok(()=>st.getState?.())||N;
lSb=i0?.sideBar||N;lSp=i0?.sidePanel||N;lS2=i0?.sidePanelV2||N;lTs=i0?.trajectorySummaries?.indexes||N;lSm=i0?.trajectorySummaries?.summaries||N;lOp=isB(lSb?.isOpen)?lSb.isOpen:N;sS0=st;
uSt=ok(()=>st.subscribe(()=>{
if(dF)return;
const c=ok(()=>st.getState?.())||N,sb=c?.sideBar||N,s0=c?.sidePanel||N,s2=c?.sidePanelV2||N,ti=c?.trajectorySummaries?.indexes||N,su=c?.trajectorySummaries?.summaries||N;
if(ti!==lTs||su!==lSm){lTs=ti;lSm=su;evD();}
if(sb===lSb&&s0===lSp&&s2===lS2)return;
const sc=s0!==lSp||s2!==lS2;lSb=sb;lSp=s0;lS2=s2;
const op=isB(sb?.isOpen)?sb.isOpen:N,pv=lOp;lOp=op;
if(pv===TR&&op===FL&&sb?.wasAutoClosed!==TR){
const n=nowMs();if(n-mC>600&&vw()>=MIN_KW&&n>=fC&&iF(st.dispatch)){
fC=n+1200;wExp=TR;const run=()=>{if(dF||nowMs()-mC<=600||vw()<MIN_KW)return;const s=getSb(st);if(s?.isOpen===FL&&s?.wasAutoClosed!==TR){ok(()=>st.dispatch({type:SB_ACT,payload:TR}));sSy(0);}};
if(typeof Promise==='function')Promise.resolve().then(run);else run();return;}}
if(pv!==op||(sc&&vw()>=MIN_KW&&vw()<MUTEX_W)){pD=TR;sSy(0);}}))||N;};
const iMx=e=>{
if(!iAM())return FL;const st=getSt();if(!iF(st?.dispatch))return FL;
const wo=g1(de(),CS_COL)?TR:getSb(st)?.isOpen!==TR;
ok(()=>{e.preventDefault?.();e.stopPropagation?.();e.stopImmediatePropagation?.();});
if(wo){wExp=TR;mC=0;ra(de(),CS_COL);}else{wExp=FL;mC=nowMs();}
ok(()=>st.dispatch({type:SB_ACT,payload:wo}));setKeep(shK());pD=TR;sSy(0);return TR;
};
const sWa=()=>{
bSt();
if(!lsns.length&&doc?.addEventListener){
const addL=(t,ev,fn,c)=>{if(t?.addEventListener){t.addEventListener(ev,fn,c);lsns.push([t,ev,fn,c]);}};
const flM=()=>{const c=getSb(getSt()),ex=isB(c?.isOpen)?c.isOpen&&!g1(de(),CS_COL):!col;if(ex){wExp=FL;mC=nowMs();}else{wExp=TR;mC=0;}};
addL(doc,'pointerover',e=>{
if(nowMs()<sU||iDR())return;
const s=cl(e.target,SLOT_S);if(s){if(s!==tA)showTip(s,'status');return;}
if(col){const b=cl(e.target,R_TIP_S);if(b&&b!==tA)showTip(b,'rail');}
else if(cl(e.target,`${ROW_SB},${ROW_PP}`))setT('hc2',()=>{if(qs(doc,HC_SEL))sSt(gL());},340,1);
},TR);
addL(doc,'pointerout',e=>{if(tA&&(!e.relatedTarget||!tA.contains?.(e.relatedTarget))&&(e.target===tA||tA.contains?.(e.target)))hideTip();},TR);
addL(doc,'pointerdown',()=>{if(tA)hideTip();},TR);
addL(doc,'click',e=>{const tb=cl(e.target,TOGGLE_SEL);if(tb&&!cl(tb,AUX_EXCL)&&!iMx(e))flM();const h=cl(e.target,CLK_SYNC);if(h){if(!cl(h,`${PROJ_HDR},.${PP}proj-btn`))lD=TR;pD=TR;sSy(18);}if(cl(e.target,Ts('conversation-view','interaction-takeover-card','inline-permission-card','computer-permissions-card','ask-question-entry')))for(const r of slots.values())if(r.state===AP||r.state===Q){lD=TR;setT('ac1',()=>{lD=TR;sSy(0);},350,1);setT('ac2',()=>{lD=TR;sSy(0);},1200,1);break;}},TR);
addL(root,'ag-br:drag-end',()=>{pD=TR;sPR();},FL);
addL(root,'ag-prism:conv-state-change',evD,FL);
const onKd=e=>{
if(!e||e===lKd||e.defaultPrevented||isEdit(e.target))return;
const k=S(e.key),br=k==='['&&!e.ctrlKey&&!e.metaKey&&!e.altKey,mb=(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&k.toLowerCase()==='b';
if(!br&&!mb)return;lKd=e;if(mb&&iMx(e))return;flM();
};
if(root!==doc&&iF(root.addEventListener))addL(root,'keydown',onKd,TR);
addL(doc,'keydown',onKd,TR);addL(root,'blur',hideTip,FL);
addL(root,'resize',()=>{hideTip();const k=shK();if(k!==kA)setKeep(k);pD=TR;sSy(24);},FL);
}
if(!hObs&&de())hObs=mkObs(de(),{attributes:TR,attributeFilter:[CS_COL,CS_RES,CS_DRAG,BR_HOME,CS_BLUR,BR_MOT,CS_MOT,CS_PM,CS_IGRM]},ms=>{
let ly=0,mt=0;for(const m of ms||[]){const a=m?.attributeName;if(!a||a===CS_COL||a===CS_RES||a===CS_DRAG||a===BR_HOME)ly=1;else mt=1;}
if(mt)ok(()=>eng?.refreshReducedMotion?.());
if(ly&&!iDR()){const k=shK();if(k!==kA)setKeep(k);pD=TR;sSy(0);}
});
const tb=gTb();
if(tb!==oT){off(tObs);tObs=N;oT=tb;if(tb)tObs=mkObs(tb,{attributes:TR,attributeFilter:[AEXP]},()=>{const k=shK();if(k!==kA){setKeep(k);rBt(FL);return;}pD=TR;sSy(0);});}
};
const sync=(np,ns,ovO=FL,sbL=FL)=>{
if(dF)return;const nm=np==='light'?'light':'dark',ch=nm!==pol;pol=nm;if(isB(ns))sus=ns;if(ch)lD=TR;
if((ovO||sbL)&&!ch&&!lD&&!pD&&oL&&oL===gL())return sbL&&nowMs()<sU?undefined:sSt(oL);
if(sbL&&!ch&&nowMs()<sU){sSy(Math.max(80,Math.ceil(sU-nowMs())+16));return;}
sWa();rBt(TR);if(eng){if(ch)eng.setTheme(pol);eng.refreshReducedMotion();}
};
const setSuspended=f=>{const n=!!f;if(n===sus)return;sus=n;if(n)hideTip();eng?.refreshReducedMotion?.();};
const destroy=()=>{
if(dF)return;dF=TR;hideTip();
for(const k in Tms)if(Tms[k]){root.clearTimeout?.(Tms[k]);Tms[k]=0;}
for(const r of[mRaf,pRaf,hRaf])caf(r);mRaf=pRaf=hRaf=0;
if(hE){ra(hE,WS_HI);hE=N;}
for(const o of[hObs,tObs])off(o);hObs=tObs=oT=N;dtL();
for(const[t,ev,fn,c]of lsns)ok(()=>t.removeEventListener?.(ev,fn,c));
lsns.length=0;ok(uSt);uSt=sS0=lSb=lSp=lS2=lTs=lSm=lOp=lKd=N;
ok(()=>eng?.destroy?.());eng=N;
if(kA||g1(de(),KEEP_A)){ra(de(),KEEP_A);sp(de(),KEEP_W,N);}kA=FL;
ra(de(),COL_A);for(const e of qsa(doc,`[${RAIL_A}],[${HM_A}]`)){ra(e,RAIL_A);ra(e,HM_A);}ra(mL,M_RDY);for(const n of[mP,rBox,tE])rm(n);
mL=mP=rBox=tE=tX=lRow=lcSb=lcTm=N;pKey='';lcK='';pI.clear();oM.clear();
const cM=(m,a,fn)=>{for(const[k,v]of m){if(a)ra(k,a);rm(fn?fn(v):v);}m.clear();};
const cS=(s,a,p)=>{for(const e of s){ra(e,a);if(p)sp(e,p,N);}s.clear();};
cM(mCar,SET_OP);cM(mAv,SET_AV,v=>v.wrap);cM(slots,N,v=>v.slot);cS(mR,ROW_ACT);cS(mT,ROW_TM);cS(rS,REP_SP,'display');};
return{
sync,setSuspended,destroy,
getDebugState:()=>({polarity:pol,suspended:sus,isCollapsed:col,userWantedExp:wExp,auxKeepActive:kA,storeBound:!!uSt,mountedCaretCount:mCar.size,mountedAvatarCount:mAv.size,statusSlotCount:slots.size,engineEntryCount:eng?.entries?.size??0,mercuryReady:g1(mL,M_RDY),rafActive:!!eng?.isRafActive?.()}),
};
}
mods.createIconsStatusController=createIconsStatusController;
})(typeof window!=='undefined'?window:globalThis);

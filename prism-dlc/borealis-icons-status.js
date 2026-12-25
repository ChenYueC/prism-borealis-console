(function(root){
'use strict';
if(!root)return;
const mods=(root.__agPrismBorealisModules=root.__agPrismBorealisModules||{});
const SVG_NS='http://www.w3.org/2000/svg';
const A=s=>'data-ag-br-'+s,T=s=>`[data-testid="${s}"]`,Ts=(...a)=>a.map(T).join(',');
const BR=s=>'data-ag-borealis-'+s,CS=s=>'data-ag-cs-'+s;
const OWNED='data-ag-prism-theme-pack-owned',HOST_OWN='data-ag-owned',OWN_S=`[${OWNED}="1"],[${HOST_OWN}="1"]`,KIT_SVG=A('kit-svg'),REP_SP=A('status-replaced');
const ROW_ACT=A('row-active-status'),ROW_TM=A('row-time'),M_RDY=A('mercury-ready'),WS_HI=A('ws-highlight'),SET_OP=A('settings-open'),SET_AV=A('settings-avatar');
const R_TIP=A('rail-tip'),R_TIER=A('rail-tier'),RAIL_A=A('rail'),HM_A=A('home'),COL_A=BR('sidebar-collapsed'),BR_HOME=BR('home-active'),BR_MOT=BR('motion');
const RAIL_HDR='[data-main-content-header="true"],[data-tiling-pane="top"][data-edge-left],.agy-portaled-layout-vars,[data-ag-br-home-rail-top="1"]';
const CS_COL=CS('sidebar-collapsed'),CS_RES=CS('resizing'),CS_DRAG=CS('drag-sorting'),CS_BLUR=CS('win-blur'),CS_MOT=CS('motion'),CS_PM=CS('perf-mode'),CS_IGRM=CS('ignore-rm'),ROW_ERR=CS('row-error'),ROW_RUN=CS('row-running');
const KEEP_A='data-ag-sb-aux-keep',KEEP_W='--ag-sb-keep-w',KEEP_WV='clamp(216px, 24vw, 256px)',SB_ACT='sideBar/setIsOpenInternal',AUX_DUAL=CS('aux-dual'),MIN_KW=768,MUTEX_W=1024,SP_BODY='[data-side-panel-body]';
const AG_ST='data-agent-state',DSEL='data-selected',DACT='data-active',SUB_RUN='data-ag-sub-running',DST_A='data-status',AL='aria-label';
const PP_W='data-ag-pp-waiting',PP_Q='data-ag-pp-question',PP_A='data-ag-pp-approval';
const VIS='data-visible',DST='data-state',AEXP='aria-expanded',AHID='aria-hidden',TID='data-testid',DINST='data-instant';
const SLOT_CLS='ag-br-status-slot',SLOT_S='.'+SLOT_CLS,EX_S=`${SLOT_S},${OWN_S}`,PP='ag-prism-part-',RL='ag-br-rail-',SS='data-sidebar-section-';
const ROW_SB=T('conversation-row-sidebar'),ROW_PP=`.${PP}conv-row`,PROJ_HDR=T('project-header');
const TOGGLE_SEL=Ts('sidebar-toggle','toggle-sidebar-button'),SET_SEL=Ts('settings-button','open-settings-button');
const LIST_SEL=T('conversation-list-sidebar'),SB_ROOT=`${T('sidebar-split')}>div:first-child`;
const ACT_ROW=`${ROW_SB}[${DSEL}="true"],.agy-sidebar-row[${DSEL}="true"],${ROW_PP}[${DSEL}="true"],${ROW_PP}.is-active`;
const SP_TASK=T('status-task-running'),NAT_SP=Ts('status-loading-spinner','status-task-running','task-running-spinner'),ATT_DOT=T('attention-dot'),UNR_DOT=T('status-unread-dot'),SUB_TERM=Ts('agent-status-done','agent-status-killed','agent-status-canceled');
const OV_BG=T('background-task-row'),SUB_H=Ts('subagent-node','running-row','background-task-row','browser-subagent-row','computer-subagent-row');
const OV_ROOT=`${T('overview-panel')},[data-side-panel-body]`,OV_SP=`${NAT_SP},${ATT_DOT},${OV_BG} .animate-spin`,OV_BGR=`${OV_BG}[${SUB_RUN}="1"]`;
const HC_SEL='[data-hover-card-popup],[data-radix-popper-content-wrapper]',HC_SP=`${NAT_SP},${ATT_DOT},[${AG_ST}-dot],.animate-spin`;
const NAT_DOT=`.ag-pp-ud,.ag-prism-sb-amber,[${AG_ST}-dot],${UNR_DOT},${ATT_DOT},[${TID}*="unread" i],[${TID}*="status-dot" i]`;
const WAIT_Q=`${ATT_DOT},[${AG_ST}],[${DST_A}],.ag-prism-sb-amber,svg:not([${KIT_SVG}="1"]),span[${AL}]:not([${TID}])`;
const LIST_ATTRS=[DSEL,DACT,'class',ROW_RUN,SUB_RUN,ROW_ERR,AG_ST,DST_A,'data-cascade-id','data-tone','aria-busy','data-running',PP_W,PP_Q,PP_A,AL];
const LEG_APPR_SVG=/lucide-(?:shield-alert|alert-circle)\b/i,LEG_QUES_SVG=/lucide-(?:circle-help|help-circle)\b/i;
const R_TIP_S=`.${RL}mono-btn,${Ts('new-conversation-button','automations-button','plugins-button')},${SET_SEL},.ag-cs-sb-more-btn`;
const SET_DLG='#ag-br-qs-popover[data-open="true"],[data-ag-cs-settings-dlg="1"],div[role="dialog"][aria-label*="Settings" i],div[role="dialog"][aria-label*="设置"]';
const CLK_SYNC=`${TOGGLE_SEL},${ROW_SB},${ROW_PP},${PROJ_HDR},.${PP}proj-btn,${SET_SEL}`;
const AUX_BTN=T('toggle-aux-sidebar'),AUX_SP=T('aux-pane-split'),AUX_EXCL=`${SP_BODY},${AUX_SP},${T('overview-panel')}`;
const WS_ATTRS=['data-project-id',`${SS}drop-id`,`${SS}id`,'data-workspace-id','data-path'];
const TIME_RE=/^(?:刚刚|今天|昨天|now|just\s*now|today|yesterday|\d+\s*(?:s(?:ec(?:ond)?s?)?|m(?:in(?:ute)?s?|os?)?|h(?:rs?|ours?)?|d(?:ays?)?|w(?:ks?|eeks?)?|y(?:rs?|ears?)?|months?|秒|分钟?|小时|天|周|星期|个月|月|年)(?:\s*(?:ago|前))?)$/i,RM_RE=/^(?:standard|ultra)$/;
const TRANK={none:0,unread:1,waiting:2,running:3,error:4};
const{S:ST_LBL,T:TIER_LBL,R:RAIL_LBL}=JSON.parse('{"S":{"thinking":["正在思考","Thinking"],"task":["后台任务运行中","Running task"],"approval":["等待你的批准","Waiting for approval"],"question":["等待你的回复","Waiting for reply"],"error":["执行异常 · 点击查看","Needs attention"],"done-unread":["已完成 · 未读","Completed · Unread"],"settling":["正在收尾","Finishing up"]},"T":{"running":["运行中","Running"],"waiting":["待处理","Waiting"],"error":["异常","Error"],"unread":["未读","Unread"]},"R":{"new-conversation-button":["新建会话","New conversation"],"automations-button":["自动化","Automations"],"plugins-button":["插件","Plugins"],"settings-button":["设置","Settings"],"open-settings-button":["设置","Settings"]}}');
const S=v=>String(v||''),isFn=v=>typeof v==='function',nowMs=()=>Date.now();
const ga=(n,k)=>n?.getAttribute?.(k)??null,g1=(n,k)=>ga(n,k)==='1',gt=(n,k)=>ga(n,k)==='true',gf=(n,k)=>ga(n,k)==='false';
const hasC=(n,c)=>!!n?.classList?.contains?.(c),chN=n=>(n?.children?n.children.length:-1),pOf=n=>n?.parentElement||n?.parentNode||null;
const sa=(n,k,v)=>{try{n?.setAttribute?.(k,String(v));}catch{}},ra=(n,k)=>{try{n?.removeAttribute?.(k);}catch{}};
const s1=(n,k,on)=>{if(on){if(!g1(n,k))sa(n,k,'1');}else if(n?.hasAttribute?.(k))ra(n,k);};
const qs=(n,s)=>{try{return n?.querySelector?.(s)||null;}catch{return null;}},qsa=(n,s)=>{try{return n?.querySelectorAll?.(s)||[];}catch{return[];}};
const cl=(n,s)=>{try{return n?.closest?.(s)||null;}catch{return null;}},rm=n=>{try{n?.remove?.();}catch{}},ok=fn=>{try{return fn();}catch{return null;}};
const sp=(n,k,v,p)=>ok(()=>(v==null?n?.style?.removeProperty?.(k):n?.style?.setProperty?.(k,v,p)));
const off=o=>ok(()=>o?.disconnect?.()),dead=n=>!n||n.isConnected===false;
const app=(p,...cs)=>{for(const c of cs)if(c)p?.appendChild?.(c);return p;};
const ins0=(p,c)=>(p.firstChild?p.insertBefore(c,p.firstChild):p.appendChild(c));
const isSel=el=>gt(el,DSEL)||g1(el,DACT)||hasC(el,'is-active');
const toTier=st=>(st==='error'?'error':(st==='thinking'||st==='task'||st==='settling')?'running':(st==='approval'||st==='question')?'waiting':st==='done-unread'?'unread':'none');
const isZh=doc=>S(doc?.documentElement?.lang).toLowerCase().startsWith('zh')||/[\u4e00-\u9fff]/.test(S(qs(doc,T('new-conversation-button'))?.textContent));
const fmtLbl=(st,ms,zh)=>{const p=ST_LBL[st];return!p?'':(st==='thinking'||st==='task'?`${p[zh?0:1]} · ${Math.max(0.1,ms/1000).toFixed(1)}s`:p[zh?0:1]);};
const mk=(doc,tag,cls,attrs,own)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(own)sa(el,OWNED,'1');if(attrs)for(const[k,v]of Object.entries(attrs))sa(el,k,v);return el;};
const tagKit=n=>{if(!n)return;if(S(n.tagName).toLowerCase()==='svg')sa(n,KIT_SVG,'1');for(const s of qsa(n,'svg'))sa(s,KIT_SVG,'1');};
const isEdit=el=>!!(el&&(/^(?:INPUT|TEXTAREA|SELECT)$/i.test(S(el.tagName))||gt(el,'contenteditable')||cl(el,'[contenteditable="true"],[data-lexical-editor="true"]')));
const cleanId=v=>{const s=S(v).trim();return!s||s==='main-section-header'||s==='standalone'?'':s;};
const wsName=h=>S((qs(h,`${T('project-header-label')},.${PP}proj-name`)||h)?.textContent).trim().replace(/\s+/g,' ');
const iRD=(h,d,s,f)=>d||s||f()||ga(h,BR_MOT)==='off'||ga(h,BR_MOT)==='reduced'||ga(h,CS_MOT)==='off'||ga(h,CS_PM)==='performance'||ga(h,CS_PM)==='eco'||(!g1(h,CS_IGRM)&&ga(h,BR_MOT)!=='full'&&!RM_RE.test(S(ga(h,CS_MOT)))&&!!ok(()=>isFn(root.matchMedia)&&root.matchMedia('(prefers-reduced-motion: reduce)').matches));
const wsId=h=>{for(let c=h,d=0;d<7&&c;d+=1,c=pOf(c)){for(const k of WS_ATTRS){const v=cleanId(ga(c,k));if(v)return v;}if(ga(c,TID)==='conversation-list-sidebar')break;}return'';};
const inEx=(el,stop)=>{for(let c=el;c&&c!==stop;c=pOf(c))if(g1(c,OWNED)||g1(c,HOST_OWN)||hasC(c,SLOT_CLS)||hasC(c,'agy-row-actions')||hasC(c,'ag-br-kit-icon'))return true;return false;};
const isNav=el=>!!el&&(S(el.tagName).toLowerCase()==='a'||ga(el,'href')!==null||S(ga(el,'role')).toLowerCase()==='link');
const isProt=el=>isNav(el)||!!qs(el,'a[href]');
function dWt(r){
let k='';const ns=[];
if(g1(r,PP_Q)||ga(r,DST_A)==='question')k='question';
if(g1(r,PP_W)||g1(r,PP_A)||ga(r,DST_A)==='approval'||ga(r,AG_ST)==='waiting')k='approval';
for(const e of qsa(r,WAIT_Q)){
if(!e||g1(e,KIT_SVG)||g1(e,OWNED)||g1(e,HOST_OWN)||isNav(e)||inEx(e,r))continue;
const t=S(e.tagName).toLowerCase(),id=ga(e,TID),ag=ga(e,AG_ST),ds=ga(e,DST_A),p=e.parentElement;
let h=id==='attention-dot'?(k==='question'?'question':'approval'):ds==='question'?'question':hasC(e,'ag-prism-sb-amber')||ds==='approval'||ag==='waiting'?'approval':'';
if(!h&&t==='svg'){const c=S(ga(e,'class')||e.className);h=LEG_QUES_SVG.test(c)?'question':LEG_APPR_SVG.test(c)?'approval':'';}
else if(!h&&t==='span'&&!e.children?.length&&!S(e.textContent).trim()&&!ga(e,'role')&&!ga(e,'href')&&/^waiting\s+for\s+approval$/i.test(S(ga(e,AL)).trim()))h='approval';
if(!h||qs(e,'a[href]'))continue;
if(h==='approval'||!k)k=h;
ns.push((t==='svg'||id==='attention-dot')&&p&&p!==r&&!isProt(p)&&!S(p.textContent).trim()&&!inEx(p,r)?p:e);
}
return{kind:k,nodes:ns};
}
function iSt(r,sp,pv,fl,w,rs){
const fin=(u)=>pv==='thinking'||pv==='task'?'begin-settle':pv==='settling'?'keep-settling':!isSel(r)&&(u||fl===1||pv==='done-unread')?'done-unread':'idle';
if(rs){
if(rs.killed)return pv==='thinking'||pv==='task'?'begin-settle':'idle';
return rs.hasError?'error':rs.waiting?(rs.waitingKind||'approval'):rs.isWorking?'thinking':rs.background?'task':fin(rs.unread);
}
if(g1(r,ROW_ERR)||fl===3||qs(r,`[${AG_ST}="error"],[${DST_A}="error"],${UNR_DOT}[data-tone="error"]`))return'error';
if(fl===2||w?.kind==='approval'||qs(r,`${UNR_DOT}[data-tone="amber"]`))return'approval';
if(w?.kind==='question')return'question';
if(!qs(r,SUB_TERM)&&(sp||g1(r,SUB_RUN)||gt(r,'aria-busy')||gt(r,'data-running')))return ga(sp,TID)==='status-task-running'||g1(r,SUB_RUN)||qs(r,`[${SUB_RUN}="1"],${OV_BG},${SP_TASK}`)?'task':'thinking';
return fin(0);
}
function createIconsStatusController(doc, opts){
const isSuspFn=isFn(opts?.isSuspended)?opts.isSuspended:()=>false;
let deadF=false,pol='dark',sus=false,col=false,rInit=false,lHome=false;
let lDirty=true,pDirty=true,eng=null,wid=1,rSig='',pKey='',pCss='';
let rBox=null,mPill=null,mList=null,lRow=null,mRaf=0,pRaf=0,hRaf=0,tipT=0,tipRaf=0,scUntil=0,pLastW=-1,lcK='',lcSb=null,lcTm=null;
let tipEl=null,tipTxt=null,tipAnc=null,tipM='',tipSv=null,hiEl=null;
let obsTb=null,hObs=null,tObs=null,lRo=null,lObs=null,oList=null;
let wExp=true,mColAt=0,keepA=false,foldCool=0,unsubSt=null,subSt=null,lastSbRef=null,lastSpRef=null,lastSp2Ref=null,lastTsRef=null,lastSbOpen=null,lastKdEv=null;
const Tms={},mCar=new Map(),mAv=new Map(),slots=new Map(),ovMem=new Map(),pIds=new Set();
const repSp=new Set(),mRows=new Set(),mTms=new Set(),rowIds=new WeakMap(),slotTid=new WeakMap(),lsns=[];
const brOf=n=>n?.getBoundingClientRect?.()||null,raf=fn=>(isFn(root.requestAnimationFrame)?root.requestAnimationFrame(fn):0),caf=id=>id&&root.cancelAnimationFrame?.(id),pn=n=>n?.parentNode||null;
const kitOf=()=>root.__agPrismBorealisKitEngine||null,de=()=>doc?.documentElement;
const gL=()=>qs(doc,LIST_SEL),gTb=()=>{for(const b of qsa(doc,TOGGLE_SEL))if(!cl(b,AUX_EXCL))return b;return null;},gSb=()=>qs(doc,SB_ROOT)||doc;
const vw=()=>Number(root.innerWidth||de()?.clientWidth||0),isB=v=>typeof v==='boolean';
const getSt=()=>{const s=mods.userProfile?.getCachedStore?.(doc);return isFn(s?.getState)?s:null;};
const getSb=s=>ok(()=>s?.getState?.()?.sideBar)||null;
const iAO=()=>{const sh=qs(doc,'.agy-sheet');return!!((sh&&(gt(sh,'data-side-panel-docked')||gt(sh,'data-side-panel-maximized')))||gt(qs(doc,AUX_BTN),AEXP)||g1(qs(doc,AUX_SP),AUX_DUAL));};
const iAM=()=>{const w=vw();return w>=MIN_KW&&w<MUTEX_W&&iAO();};
const shK=sb=>{const h=de();return!!(h&&!g1(h,CS_COL)&&iAM()&&(sb!==undefined?sb:getSb(getSt()))?.isOpen===true);};
const setKeep=on=>{const h=de(),nx=!!on;if(!h||nx===keepA)return;keepA=nx;if(nx){sa(h,KEEP_A,'1');sp(h,KEEP_W,KEEP_WV);}else{ra(h,KEEP_A);sp(h,KEEP_W,null);}};
const dispSb=open=>{const st=getSt();if(!isFn(st?.dispatch))return false;ok(()=>st.dispatch({type:SB_ACT,payload:!!open}));return true;};
const isHome=()=>g1(de(),BR_HOME),isRed=()=>iRD(de(),deadF,sus,isSuspFn);
const iNM=isFn(root.MutationObserver)&&/\[native code\]/.test(S(root.MutationObserver));
const iCN=kp=>{const h=de();if(!h)return false;if(g1(h,CS_COL))return true;if(kp)return false;const sb=getSb(getSt());if(isB(sb?.isOpen)&&!iAM())return !sb.isOpen;return gf(gTb(),AEXP);};
const mkObs=(el,o,fn)=>(isFn(root.MutationObserver)&&el?ok(()=>{const x=new root.MutationObserver(fn);x.observe(el,o);return x;}):null);
const hideSp=el=>{if(!el||isProt(el))return;s1(el,REP_SP,1);sp(el,'display','none','important');repSp.add(el);};
const unhideSp=el=>{if(!el||!g1(el,REP_SP)||cl(el,SET_SEL))return;ra(el,REP_SP);sp(el,'display',null);repSp.delete(el);};
const setT=(k,fn,ms,f)=>{if(deadF||(!f&&Tms[k]))return;if(Tms[k])root.clearTimeout?.(Tms[k]);if(!isFn(root.setTimeout)){Tms[k]=0;fn();return;}let dn=0;const id=root.setTimeout(()=>{dn=1;Tms[k]=0;if(!deadF)fn();},ms);Tms[k]=dn?0:id;};
const tx=(e,v)=>{if(e)e.textContent=v;};
const pRf=()=>{
for(const[k,v]of[...mCar])if(dead(k)||dead(v)){rm(v);mCar.delete(k);}
for(const[k,v]of[...mAv])if(dead(k)||dead(v.wrap)){rm(v.wrap);mAv.delete(k);}
for(const s of[repSp,mRows,mTms])for(const el of[...s])if(dead(el))s.delete(el);
if(lRow&&dead(lRow)){lRow=null;pKey='';}
if(tipAnc&&dead(tipAnc))hideTip();
if(hiEl&&dead(hiEl))hiEl=null;
};
const sLc=(c,h)=>{
const k=`${c?1:0}:${h?1:0}`,sb=qs(doc,SB_ROOT),tm=qs(doc,'[data-testid="title-menu-bar"]');
if(k===lcK&&sb===lcSb&&tm===lcTm){if(tipEl)s1(tipEl,HM_A,h);return;}
lcK=k;lcSb=sb;lcTm=tm;
if(sb){s1(sb,RAIL_A,c);s1(sb,HM_A,h);}
for(const el of qsa(doc,RAIL_HDR)){s1(el,RAIL_A,c);s1(el,HM_A,h);}
if(tm)s1(tm,HM_A,h);
if(tipEl)s1(tipEl,HM_A,h);
};
const syncSet=(sc,cr)=>{
sc=sc||doc;if(!sc?.querySelectorAll)return;
const up=mods.userProfile?.getProfile?.(doc),hid=!!up?.privacyHidden,kit=cr?kitOf():null;
const url=hid?'':S(up?.effectiveAvatarUrl),ch=hid?'U':S(up?.initial1||up?.initials||'A'),tn=hid||!(up?.name||up?.email)?'':S(up?.tone);
const ns=(t,a)=>{const n=isFn(doc.createElementNS)?doc.createElementNS(SVG_NS,t):doc.createElement(t);for(const[k,v]of Object.entries(a))sa(n,k,v);return n;};
for(const b of qsa(sc,SET_SEL)){
if(!b||cl(b,OWN_S))continue;
let r=mAv.get(b);
if(!r||dead(r.wrap)||r.wrap.parentNode!==b){
if(r?.wrap)rm(r.wrap);
const w=mk(doc,'span','ag-br-settings-avatar',{[AHID]:'true'},1),im=mk(doc,'img','ag-br-settings-av-img',{alt:'',referrerpolicy:'no-referrer'}),co=mk(doc,'span','ag-br-settings-av-core');
im.addEventListener?.('error',()=>ra(w,'data-has-img'));
app(w,im,co);sa(b,SET_AV,'1');ra(b,'data-ag-br-icon-swapped');ins0(b,w);
r={wrap:w,img:im,core:co,n:-1,ch:'',tone:null,url:null};mAv.set(b,r);
}
if(r.n!==chN(b)){for(const k of qsa(b,'.ag-br-kit-icon'))rm(k);for(const s of qsa(b,'svg'))if(!g1(s,KIT_SVG)&&!cl(s,OWN_S))hideSp(s);r.n=chN(b);}
if(r.ch!==ch){tx(r.core,ch);r.ch=ch;}
if(r.tone!==tn){sp(r.core,'--av-bg',tn||null);sp(r.core,'--av-fg',tn?'#fff':null);r.tone=tn;}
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
let id=rowIds.get(el);if(!id){id=`${pfx}:w${wid++}`;rowIds.set(el,id);}
return id;
};
const sRA=(row,st)=>{
if(!row?.setAttribute)return;
if(st&&st!=='idle'){
sa(row,ROW_ACT,'1');mRows.add(row);
for(const el of qsa(row,`span,time,.${PP}pin`)){
if(!el||g1(el,ROW_TM)||inEx(el,row)||cl(el,'.agy-row-shortcut-badge'))continue;
if(hasC(el,`${PP}pin`)||hasC(el,`${PP}conv-time`)){sa(el,ROW_TM,'1');mTms.add(el);continue;}
if(el.children?.length>0)continue;
const t=S(el.textContent).trim();
if(t&&t.length<=18&&TIME_RE.test(t)){sa(el,ROW_TM,'1');mTms.add(el);}
}
}else{s1(row,ROW_ACT,0);mRows.delete(row);}
};
const unreg=(e,tid,rec)=>{
const r=rec||slots.get(tid)||null;
ok(()=>{if(e?.unregisterThread)e.unregisterThread(tid);else if(e){e.setThreadState?.(tid,'idle');const x=e.entries?.get?.(tid);if(x){ok(()=>e.clearSettleTimer?.(x));x.canvas=x.ctx=x.slotEl=null;e.entries.delete(tid);}e.syncRafLoop?.();}});
if(r?.slot){if(tipAnc===r.slot)hideTip();rm(r.slot);}
slots.delete(tid);
if(r?.host){sRA(r.host,'idle');if(!dead(r.host)){const keep=n=>{for(const o of slots.values())if(o?.host&&(o.host===n||o.host.contains?.(n)))return true;return false;};if(!keep(r.host)){unhideSp(r.host);for(const x of qsa(r.host,`[${REP_SP}="1"]`))if(!keep(x))unhideSp(x);}}}
};
const ensureEng=()=>{
if(eng||deadF)return eng;
const kit=kitOf();if(!isFn(kit?.SidebarStatusEngine))return null;
eng=ok(()=>new kit.SidebarStatusEngine({
theme:pol,isReducedMotion:isRed,
onSettleComplete(tid){
if(deadF||!eng)return;
const rec=slots.get(tid);
if(!rec||dead(rec.host)||isSel(rec.host))return unreg(eng,tid,rec);
eng.setThreadState(tid,'done-unread');rec.state='done-unread';sRA(rec.host,'done-unread');
},
}));
ok(()=>eng?.refreshReducedMotion?.());
return eng;
};
const hideNat=(host,kept,wn)=>{
const ex=`${EX_S},.agy-row-actions`;
for(const s of qsa(host,`${NAT_SP},.${PP}spinner,.ag-prism-sb-spin,${NAT_DOT}`))if(s&&s!==kept&&!cl(s,ex))hideSp(s);
for(const d of qsa(host,'.bg-emerald-500,.bg-green-500,.bg-amber-500'))if(d&&d!==kept&&!S(d.textContent).trim()&&!cl(d,ex))hideSp(d);
if(wn)for(const n of wn)if(n&&n!==kept)hideSp(n);
};
const ensureSlot=(tid,host,spEl,e,wn)=>{
let rec=slots.get(tid);
if(!rec||!rec.slot||rec.host!==host){
if(rec?.slot){if(tipAnc===rec.slot)hideTip();rm(rec.slot);}
const slot=mk(doc,'span',SLOT_CLS,{[TID]:'borealis-status-badge',[DST]:'idle',[AHID]:'true'},1);
const mem=S(tid).startsWith('ov:')?ovMem.get(tid):null;
const t0=mem&&nowMs()- mem.at<600000?mem.t0:nowMs();
if(mem)ovMem.delete(tid);
rec={host,slot,state:'idle',t0};
slots.set(tid,rec);slotTid.set(slot,tid);e.registerThread(tid,slot,'idle');
}
const anc=pn(spEl)?spEl:(pn(wn?.[0])?wn[0]:null);
if(anc){hideSp(anc);hideNat(host,anc,wn);if(pn(rec.slot)!==pn(anc))pn(anc).insertBefore(rec.slot,anc);}
else{hideNat(host,null,wn);const last=host.lastElementChild,tg=qs(host,`.${PP}conv-meta`)||(last&&S(last.className).includes('shrink-0')?last:host);if(pn(rec.slot)!==tg)app(tg,rec.slot);}
return rec;
};
const applyStatus=(tid,r,spE,e,fl)=>{
const cid=ga(r,'data-cascade-id'),rs=cid?mods.resolveCascadeStatus?.(cid,doc):null,w=dWt(r),pv=e.getThreadState(tid),des=iSt(r,spE,pv,fl,w,rs);
if(des==='idle'){if(slots.has(tid)||e.entries?.has?.(tid))unreg(e,tid,slots.get(tid));return sRA(r,'idle');}
const rec=ensureSlot(tid,r,spE,e,w.nodes);let fs=pv;
if(des==='begin-settle'){e.beginSettle(tid,pv==='task'?'task':'thinking');fs='settling';}
else if(des!=='keep-settling'&&des!==pv){e.setThreadState(tid,des);fs=des;if(des==='thinking'||des==='task')rec.t0=nowMs();}
rec.state=fs;sRA(r,fs);
};
const sbFlag=(r)=>{const u=qs(r,UNR_DOT);if(u){const t=ga(u,'data-tone');return t==='error'?3:t==='amber'?2:1;}return qs(r,`[${TID}*="unread" i],.bg-emerald-500,.bg-green-500`)?1:0;};
const sSt=(list)=>{
const e=ensureEng();if(!e||!doc?.querySelectorAll)return;
const al=new Set(),sc=list||doc;
if(!lDirty&&iNM&&lObs&&list&&list===oList&&!qs(doc,'.ag-prism-sb-row')){
for(const[tid,rec]of slots)if(/^(?:sb|pp|st):/.test(tid)&&!dead(rec.host)&&!dead(rec.slot))al.add(tid);
}else{
lDirty=false;
const scan=(s,sel,p,ss,fn)=>{for(const r of qsa(s,sel)){const id=rowTid(r,p);al.add(id);applyStatus(id,r,qs(r,ss),e,fn(r));}};
scan(sc,ROW_SB,'sb',`${NAT_SP},.animate-spin`,sbFlag);
scan(sc,ROW_PP,'pp',`.${PP}spinner`,r=>qs(r,'.ag-pp-ud')?1:0);
scan(doc,'.ag-prism-sb-row','st','.ag-prism-sb-spin',r=>qs(r,'.ag-prism-sb-amber')?2:0);
}
const setSt=(id,h,s,k,wn)=>{al.add(id);const r=ensureSlot(id,h,s,e,wn);if(e.getThreadState(id)!==k){e.setThreadState(id,k);r.t0=nowMs();}r.state=k;};
const hasSw=h=>g1(h,A('swarm-glyph'))||!!ga(h,A('member-kind'))||!!qs(h,`.ag-br-swarm-glyph,.ag-br-swarm-glyph-slot,${T('borealis-swarm-glyph')},[${A('swarm-glyph')}]`)||(ga(h,TID)==='subagent-node'&&(isFn(mods.createSessionMastheadController)||isFn(mods.createSwarmGlyphsController)));
const isTk=(s,h)=>{const t=ga(s,TID);return t==='status-task-running'||t==='task-running-spinner'||ga(h,TID)==='background-task-row';};
for(const ov of qsa(doc,OV_ROOT)){
const inS=!!((ov.matches?.(SP_BODY)||cl(ov,SP_BODY))&&!cl(ov,T('overview-panel')));
for(const s of qsa(ov,OV_SP)){
if(!s||cl(s,`${ROW_SB},${EX_S},.agy-hover-actions`))continue;
const h=cl(s,SUB_H)||(inS?null:s.parentElement);if(!h)continue;
if(cl(s,`[${A('swarm-glyph')}="1"],${T('subagent-node')}`)||hasSw(h)){hideSp(s);continue;}
const c=ga(h,'data-cascade-id'),rs=c?mods.resolveCascadeStatus?.(c,doc):null,w=ga(s,TID)==='attention-dot'?dWt(h):null;
setSt(rowTid(h,'ov'),h,s,rs?.waiting?(rs.waitingKind||'approval'):(w?.kind||(isTk(s,h)?'task':'thinking')),w?.nodes||null);
}
for(const r of qsa(ov,OV_BGR)){
if(!r||cl(r,ROW_SB))continue;
const id=rowTid(r,'ov');if(al.has(id))continue;
let s=qs(r,`${NAT_SP},.animate-spin`);
if(!s)for(const v of qsa(r,'svg'))if(!g1(v,KIT_SVG)&&!cl(v,`${EX_S},.agy-hover-actions,button`)){s=v;break;}
if(s)setSt(id,r,s,'task',null);
}
}
for(const hc of qsa(doc,HC_SEL)){
for(const s of qsa(hc,HC_SP)){
if(!s||cl(s,EX_S))continue;
if(s.hasAttribute?.(`${AG_ST}-dot`)&&cl(s.parentElement,NAT_SP)){hideSp(s);continue;}
const h=cl(s,`${ROW_SB},${SUB_H}`)||s.parentElement;if(!h)continue;
const c=ga(h,'data-cascade-id'),rs=c?mods.resolveCascadeStatus?.(c,doc):null,stA=ga(s,AG_ST)||ga(h,AG_ST)||'',w=dWt(h);
setSt(rowTid(s,'hc'),h,s,rs?.hasError?'error':rs?.waiting?(rs.waitingKind||'approval'):stA==='error'?'error':(w.kind||(stA==='waiting'?'approval':(isTk(s,h)?'task':'thinking'))),w.nodes);
}
}
const ovO=!!qs(doc,T('overview-panel')),fbR=!!ok(()=>root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc)?.hasActive||root.__agPrismHostEnhancer?._activeFiberSubagents?.hasActive);
for(const[id,rec]of[...slots])if(!al.has(id)||dead(rec.host)||dead(rec.slot)){
if(S(id).startsWith('ov:')&&!ovO&&(rec.state==='thinking'||rec.state==='task'||rec.state==='approval'||rec.state==='question')){
if(ovMem.size>=32)ovMem.delete(ovMem.keys().next().value);
ovMem.set(id,{state:rec.state,t0:rec.t0,at:nowMs()});
}
unreg(e,id,rec);
}
if(ovMem.size&&!ovO&&!fbR){const n=nowMs();for(const[k,v]of ovMem)if(n-v.at>30000)ovMem.delete(k);}
if(e.entries?.entries)for(const[id,x]of[...e.entries])if(!slots.has(id)||dead(x?.slotEl))unreg(e,id,slots.get(id)||null);
};
const hideTip=()=>{if(tipT){root.clearInterval?.(tipT);tipT=0;}if(tipRaf){caf(tipRaf);tipRaf=0;}if(tipSv){sa(tipSv[0],'title',tipSv[1]);tipSv=null;}tipAnc=null;tipM='';if(tipEl)sa(tipEl,VIS,'0');};
const resRailTip=(el)=>{
if(!el)return null;
const zh=isZh(doc),idx=zh?0:1;
if(hasC(el,`${RL}mono-btn`)){
const name=S(ga(el,R_TIP)||ga(el,AL)).trim();if(!name)return null;
const tier=ga(el,R_TIER)||'none';
return{text:name+(TIER_LBL[tier]?` · ${TIER_LBL[tier][idx]}`:''),state:tier==='none'?'rail':tier};
}
if(!col)return null;
const id=ga(el,TID)||'',fb=RAIL_LBL[id]?RAIL_LBL[id][idx]:(hasC(el,'ag-cs-sb-more-btn')?(zh?'更多':'More'):'');
const text=fb||S(ga(el,AL)||(tipSv?.[0]===el?tipSv[1]:ga(el,'title'))).trim();
return text?{text,state:'rail'}:null;
};
const updTip=()=>{
if(!tipEl||dead(tipAnc))return hideTip();
if(tipM==='rail'){const i=resRailTip(tipAnc);if(!i)return hideTip();sa(tipEl,DST,i.state);if(tipTxt)tipTxt.textContent=i.text;return;}
const tid=slotTid.get(tipAnc),rec=tid?slots.get(tid):null,st=rec?.state||ga(tipAnc,DST)||'idle';
const lbl=st&&st!=='idle'?fmtLbl(st,nowMs()-(rec?.t0||nowMs()),isZh(doc)):'';
if(!lbl)return hideTip();
sa(tipEl,DST,st);if(tipTxt)tipTxt.textContent=lbl;
};
const showTip=(anc,mode)=>{
if(deadF||!anc?.getBoundingClientRect||!doc?.body||(mode!=='rail'&&ga(anc,DST)==='idle'))return;
const r=brOf(anc);if(!r)return;
if(tipRaf){caf(tipRaf);tipRaf=0;}
if(tipSv&&tipSv[0]!==anc){sa(tipSv[0],'title',tipSv[1]);tipSv=null;}
if(mode==='rail'&&!tipSv&&anc.hasAttribute?.('title')){const t=ga(anc,'title');if(t!==null){tipSv=[anc,t];ra(anc,'title');}}
if(!tipEl||!tipEl.isConnected){tipTxt=mk(doc,'span');tipEl=app(mk(doc,'div','ag-br-status-tooltip',{role:'tooltip',[VIS]:'0'},1),mk(doc,'span','ag-br-status-tooltip-dot'),tipTxt);s1(tipEl,HM_A,isHome());doc.body.appendChild(tipEl);}
tipAnc=anc;tipM=mode||'status';updTip();if(!tipAnc)return;
const th=26,w0=root.innerWidth||1280,vh=root.innerHeight||800,est=Math.min(280,Math.max(72,S(tipTxt?.textContent).length*7+30));
const place=(tw)=>{let lf=r.right+10;if(lf+tw+10>w0)lf=Math.max(8,r.left-tw-10);tipEl.style.left=`${Math.round(lf)}px`;tipEl.style.top=`${Math.round(Math.max(8,Math.min(vh-th-8,r.top+(r.height-th)/2)))}px`;};
place(est);
if(r.right+280>w0&&isFn(root.requestAnimationFrame))tipRaf=raf(()=>{tipRaf=0;if(deadF||!tipEl||tipAnc!==anc)return;const rw=brOf(tipEl)?.width;if(rw>20&&Math.abs(rw-est)>6)place(rw);});
sa(tipEl,VIS,'1');if(tipT){root.clearInterval?.(tipT);tipT=0;}
if(tipM==='status'){const st=ga(anc,DST);if((st==='thinking'||st==='task')&&isFn(root.setInterval)&&!isRed())tipT=root.setInterval(updTip,200);}
};
const onScroll=()=>{scUntil=nowMs()+150;if(tipAnc)hideTip();};
const iDR=()=>g1(de(),CS_RES)||g1(de(),CS_DRAG)||!!root.__agPrismDomBus?.isDragResizing?.();
const iRT=()=>iDR()||!!root.__agPrismDomBus?.isRouteTransitioning?.();
const dtL =()=>{off(lRo);off(lObs);ok(()=> oList?.removeEventListener?.('scroll', onScroll, false));lRo = lObs = oList = null;lDirty = pDirty = true;};
const sPR =()=>{
if(deadF)return;pDirty = true;if(iDR())return;
if(!isFn(root.requestAnimationFrame))return sPl(true);
if(!pRaf)pRaf = raf(()=>{pRaf = 0;if(!deadF&&!iDR())sPl(true);});
};
const obL=(l)=>{
if(l===oList)return;
dtL();oList=l;if(!l)return;
if(isFn(root.ResizeObserver))lRo=ok(()=>{const x=new root.ResizeObserver(()=>{if(deadF)return;if(iRT()){pDirty=true;sSy(240);}else sPR();});x.observe(l);return x;});
const ign=n=>!n||n.nodeType!==1||cl(n,`${OWN_S},[data-testid*="overlay-scrollbar"]`);
lObs=mkObs(l,{childList:true,subtree:true,attributes:true,attributeFilter:LIST_ATTRS},ms=>{
let dL=0,dP=0;
for(const m of ms){
const t=m.target;if(ign(t))continue;
if(m.type==='attributes'){
const a=m.attributeName,spC=a==='class'&&(hasC(t,'animate-spin')||ok(()=>t.matches?.(`${NAT_SP},.${PP}spinner,.ag-prism-sb-spin,[${REP_SP}="1"],svg`)));
if(a==='class'&&!spC&&!ok(()=>t.matches?.(`${ROW_SB},${ROW_PP},${PROJ_HDR},${TOGGLE_SEL},.ag-prism-sb-row,button,a`)))continue;
const selA=a===DSEL||a===DACT,grp=!!cl(t,`${PROJ_HDR},.${PP}proj-btn,.${PP}sec-toggle,${TOGGLE_SEL}`);
if(!selA&&!grp)dL=1;
if(selA||grp||!lRow||dead(lRow)||t===lRow||t===l||(a==='class'&&t.contains?.(lRow)))dP=1;
}else if(m.type==='childList'){
if(m.addedNodes?.length||m.removedNodes?.length){
let okN=0;for(const n of m.addedNodes||[])if(!ign(n)){okN=1;break;}
if(!okN)for(const n of m.removedNodes||[])if(!ign(n)){okN=1;break;}
if(!okN)continue;
}
dL=1;if(!lRow||dead(lRow)||(t!==lRow&&!lRow.contains?.(t)))dP=1;
}
}
if(dL||dP){if(dL)lDirty=true;if(dP)pDirty=true;if(!iDR()){const rem=scUntil-nowMs();sSy(rem>0?Math.max(80,Math.ceil(rem)+16):64);}}
});
ok(()=>l.addEventListener?.('scroll',onScroll,{passive:true}));
};
const rPl=(l,c,h,f)=>{
if(!l?.getBoundingClientRect||(!f&&iDR()))return{m:0};
const r=c||h?null:qs(l,ACT_ROW);
if(!r?.getBoundingClientRect)return{m:1,clr:1,imm:!!(c||h)};
if(!f&&!pDirty&&iNM&&lRo&&lObs&&l===mList&&r===lRow&&pn(mPill)===l&&g1(mPill,VIS)&&pKey)return{m:2};
const lr=brOf(l),rr=brOf(r),sl=l.scrollLeft||0,st=l.scrollTop||0;
if(!rr||!lr||rr.width<8||rr.height<8||lr.width<20)return{m:1,clr:0,imm:false};
return{m:3,row:r,px:Math.round(rr.left-lr.left+sl),py:Math.round(rr.top-lr.top+st),pw:Math.round(rr.width),ph:Math.round(rr.height)};
};
const cPl=(l,c)=>{if(mPill)sa(mPill,VIS,'0');if(l)ra(l,M_RDY);if(c)lRow=null;pKey='';pLastW=-1;};
const aPl=(l,s,f)=>{
if(deadF||!doc||(!f&&s?.m===0))return;
if(!l){caf(hRaf);hRaf=0;if(mList){ra(mList,M_RDY);mList=null;}pKey='';pLastW=-1;return dtL();}
obL(l);
if(!l.getBoundingClientRect){if(mList){ra(mList,M_RDY);mList=null;}return;}
if(mList!==l){if(mList)ra(mList,M_RDY);if(mPill&&pn(mPill)!==l){rm(mPill);mPill=null;pLastW=-1;}mList=l;pKey='';}
if(!mPill||pn(mPill)!==l){mPill=mk(doc,'div','ag-br-side-pill-indicator',{[AHID]:'true',[VIS]:'0'},1);ins0(l,mPill);pLastW=-1;}
pDirty=false;if(!s||s.m===2)return;
if(s.m!==3){
if(!s.imm&&g1(l,M_RDY)&&isFn(root.requestAnimationFrame)){
if(!hRaf)hRaf=raf(()=>{hRaf=0;if(deadF)return;const c0=gL(),rs=rPl(c0,col,isHome(),true);if(rs.m===3)aPl(c0,rs,false);else{cPl(c0,rs.clr);if(mList&&mList!==c0)ra(mList,M_RDY);}});
return;
}
if(hRaf){caf(hRaf);hRaf=0;}
return cPl(l,s.clr);
}
if(hRaf){caf(hRaf);hRaf=0;}
const{row,px,py,pw,ph}=s,pk=`${pw}:${ph}:${px}:${py}:${row===lRow?1:0}`;
if(!f&&pk===pKey&&g1(mPill,VIS))return;
pKey=pk;const sn=!!(f||!lRow||lRow===row||isRed());s1(mPill,DINST,sn);
if(pw!==pLastW){mPill.style.width=`${pw}px`;pLastW=pw;}
mPill.style.transform=`translate3d(${px}px,${py}px,0) scaleY(${(ph/34).toFixed(4)})`;
sa(mPill,VIS,'1');sa(l,M_RDY,'1');lRow=row;
if(sn&&isFn(root.requestAnimationFrame)){caf(mRaf);mRaf=raf(()=>{mRaf=0;if(!deadF&&mPill)ra(mPill,DINST);});}
};
const sPl=(f)=>{if(!deadF&&doc){const l=gL();aPl(l,rPl(l,col,isHome(),f),f);}};
const rPI=()=>{const t=S(doc?.getElementById?.('ag-prism-part-hide-css')?.textContent);if(t===pCss)return;pCss=t;pIds.clear();const re=/data-sidebar-section(?:-drop)?-id="([^"]+)"/g;let m;while((m=re.exec(t)))pIds.add(m[1].replace(/\\(.)/g,'$1'));};
const iHH=(h,l)=>{
if(dead(h))return true;
const isP=hasC(h,`${PP}proj-btn`),cG=isP?(cl(h,`.${PP}grid[data-collapsed="1"]`)||(cl(h,`.${PP}section[data-collapsed="true"]`)?cl(h,`.${PP}grid`):null)):null;
for(let g=!!cG,c=h;c&&c!==l&&c!==doc&&c!==de();c=pOf(c)){
if(c.hidden===true||gt(c,AHID)||g1(c,'data-ch17-hidden')||g1(c,'data-ag-pp-hidden'))return true;
if(!isP&&pIds.size){const id=ga(c,`${SS}drop-id`)||ga(c,`${SS}id`);if(id&&pIds.has(id))return true;}
const s=c.style;if(s?.display==='none'||(!g&&(s?.visibility==='hidden'||s?.pointerEvents==='none')))return true;
if(c===cG)g=false;
}
return false;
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
let ac=false,tr='none';
for(const r of qsa(g,`${ROW_SB},${ROW_PP}`)){if(isSel(r))ac=true;const t=toTier(ga(qs(r,SLOT_S),DST)||(qs(r,NAT_SP)?'thinking':'idle'));if(TRANK[t]>TRANK[tr])tr=t;}
o.push({id,name:n,norm:nm,active:ac,tier:tr});
}
return o;
};
const eWs=(id,nm)=>{
wExp=true;mColAt=0;const tb=gTb();ra(de(),CS_COL);
if(iAM()&&dispSb(true))sSy(0);else if(gf(tb,AEXP))ok(()=>tb.click());
sSy(20);
setT('exp',()=>{
const hs=wsHdrs(gL()),lv=(id&&hs.find(h=>wsId(h)===id))||hs.find(h=>wsName(h).toLowerCase()===nm)||null;
if(dead(lv))return;
const sc=cl(lv,`.${PP}section[data-collapsed="true"]`);if(sc)ok(()=>qs(sc,`.${PP}sec-toggle`)?.click?.());
if(gf(lv,AEXP))ok(()=>lv.click());
ok(()=>lv.scrollIntoView?.({block:'nearest',behavior:isRed()?'auto':'smooth'}));
if(hiEl&&hiEl!==lv)ra(hiEl,WS_HI);hiEl=lv;sa(lv,WS_HI,'1');
if(isFn(root.setTimeout))setT('hi',()=>{if(hiEl)ra(hiEl,WS_HI);hiEl=null;},700,1);
},95,1);
};
const sRl=(la,na,kp)=>{
const h=de();if(!h)return;
const k=isB(kp)?kp:shK();setKeep(k);
const nx=isB(na)?na:iCN(k);if(!rInit){rInit=true;wExp=!nx;}
const ch=nx!==col;if(ch&&!nx)wExp=true;col=nx;s1(h,COL_A,nx);sLc(nx,isHome());
if(ch){pDirty=true;hideTip();const d={expanded:!nx,collapsed:nx};ok(()=>{if(isFn(root.CustomEvent))root.dispatchEvent?.(new root.CustomEvent('ag-borealis-sidebar-toggle',{detail:d}));root.__agPrismBorealis?.onSidebarToggle?.(d);});}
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
const l=gL(),k=shK(),nc=iCN(k),hm=isHome();if(nc!==col||hm!==lHome||k!==keepA)pDirty=true;lHome=hm;
const wr=!!(f||lDirty);if(f){pRf();syncSet(gSb(),1);sSt(l);}else if(lDirty){pRf();sSt(l);}
sRl(l,nc,k);sCS();
if(!nc&&!hm&&(pDirty||wr||l!==mList)&&isFn(root.requestAnimationFrame)){if(!pRaf)pRaf=raf(()=>{pRaf=0;sPl(false);});return;}
aPl(l,rPl(l,nc,hm,false),false);
};
const sSy=ms=>setT('loc',()=>rBt(false),ms==null?16:ms);
const bSt=()=>{
const st=getSt();if(!st||!isFn(st.subscribe)||(unsubSt&&subSt===st))return;
if(unsubSt){ok(unsubSt);unsubSt=subSt=null;}
const i0=ok(()=>st.getState?.())||null;
lastSbRef=i0?.sideBar||null;lastSpRef=i0?.sidePanel||null;lastSp2Ref=i0?.sidePanelV2||null;lastTsRef=i0?.trajectorySummaries?.indexes||null;lastSbOpen=isB(lastSbRef?.isOpen)?lastSbRef.isOpen:null;subSt=st;
unsubSt=ok(()=>st.subscribe(()=>{
if(deadF)return;
const c=ok(()=>st.getState?.())||null,sb=c?.sideBar||null,s0=c?.sidePanel||null,s2=c?.sidePanelV2||null,ti=c?.trajectorySummaries?.indexes||null;
if(ti!==lastTsRef){lastTsRef=ti;lDirty=true;if(!iDR())sSy(48);}
if(sb===lastSbRef&&s0===lastSpRef&&s2===lastSp2Ref)return;
const sc=s0!==lastSpRef||s2!==lastSp2Ref;lastSbRef=sb;lastSpRef=s0;lastSp2Ref=s2;
const op=isB(sb?.isOpen)?sb.isOpen:null,pv=lastSbOpen;lastSbOpen=op;
if(pv===true&&op===false&&sb?.wasAutoClosed!==true){
const n=nowMs();
if(n-mColAt>600&&vw()>=MIN_KW&&n>=foldCool&&isFn(st.dispatch)){
foldCool=n+1200;wExp=true;
const run=()=>{if(deadF||nowMs()-mColAt<=600||vw()<MIN_KW)return;const s=getSb(st);if(s?.isOpen===false&&s?.wasAutoClosed!==true){ok(()=>st.dispatch({type:SB_ACT,payload:true}));sSy(0);}};
if(typeof Promise==='function')Promise.resolve().then(run);else run();return;
}
}
if(pv!==op||(sc&&vw()>=MIN_KW&&vw()<MUTEX_W)){pDirty=true;sSy(0);}
}))||null;
};
const iMx=e=>{
if(!iAM())return false;const st=getSt();if(!isFn(st?.dispatch))return false;
const wo=g1(de(),CS_COL)?true:getSb(st)?.isOpen!==true;
ok(()=>{e.preventDefault?.();e.stopPropagation?.();e.stopImmediatePropagation?.();});
if(wo){wExp=true;mColAt=0;ra(de(),CS_COL);}else{wExp=false;mColAt=nowMs();}
ok(()=>st.dispatch({type:SB_ACT,payload:wo}));setKeep(shK());pDirty=true;sSy(0);return true;
};
const sWa=()=>{
bSt();
if(!lsns.length&&doc?.addEventListener){
const addL=(t,ev,fn,c)=>{if(t?.addEventListener){t.addEventListener(ev,fn,c);lsns.push([t,ev,fn,c]);}};
const flM=()=>{const c=getSb(getSt()),ex=isB(c?.isOpen)?c.isOpen&&!g1(de(),CS_COL):!col;if(ex){wExp=false;mColAt=nowMs();}else{wExp=true;mColAt=0;}};
addL(doc,'pointerover',e=>{
if(nowMs()<scUntil||iDR())return;
const s=cl(e.target,SLOT_S);if(s){if(s!==tipAnc)showTip(s,'status');return;}
if(col){const b=cl(e.target,R_TIP_S);if(b&&b!==tipAnc)showTip(b,'rail');}
else if(cl(e.target,`${ROW_SB},${ROW_PP}`))setT('hc2',()=>{if(qs(doc,HC_SEL))sSt(gL());},340,1);
},true);
addL(doc,'pointerout',e=>{if(tipAnc&&(!e.relatedTarget||!tipAnc.contains?.(e.relatedTarget))&&(e.target===tipAnc||tipAnc.contains?.(e.target)))hideTip();},true);
addL(doc,'pointerdown',()=>{if(tipAnc)hideTip();},true);
addL(doc,'click',e=>{
const tb=cl(e.target,TOGGLE_SEL);if(tb&&!cl(tb,AUX_EXCL)&&!iMx(e))flM();
const h=cl(e.target,CLK_SYNC);if(h){if(!cl(h,`${PROJ_HDR},.${PP}proj-btn`))lDirty=true;pDirty=true;sSy(18);}
},true);
addL(root,'ag-br:drag-end',()=>{pDirty=true;sPR();},false);
const onKd=e=>{
if(!e||e===lastKdEv||e.defaultPrevented||isEdit(e.target))return;
const k=S(e.key),br=k==='['&&!e.ctrlKey&&!e.metaKey&&!e.altKey,mb=(e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&k.toLowerCase()==='b';
if(!br&&!mb)return;lastKdEv=e;if(mb&&iMx(e))return;flM();
};
if(root!==doc&&isFn(root.addEventListener))addL(root,'keydown',onKd,true);
addL(doc,'keydown',onKd,true);addL(root,'blur',hideTip,false);
addL(root,'resize',()=>{hideTip();const k=shK();if(k!==keepA)setKeep(k);pDirty=true;sSy(24);},false);
}
if(!hObs&&de())hObs=mkObs(de(),{attributes:true,attributeFilter:[CS_COL,CS_RES,CS_DRAG,BR_HOME,CS_BLUR,BR_MOT,CS_MOT,CS_PM,CS_IGRM]},ms=>{
let ly=0,mt=0;for(const m of ms||[]){const a=m?.attributeName;if(!a||a===CS_COL||a===CS_RES||a===CS_DRAG||a===BR_HOME)ly=1;else mt=1;}
if(mt)ok(()=>eng?.refreshReducedMotion?.());
if(ly&&!iDR()){const k=shK();if(k!==keepA)setKeep(k);pDirty=true;sSy(0);}
});
const tb=gTb();
if(tb!==obsTb){off(tObs);tObs=null;obsTb=tb;if(tb)tObs=mkObs(tb,{attributes:true,attributeFilter:[AEXP]},()=>{const k=shK();if(k!==keepA){setKeep(k);rBt(false);return;}pDirty=true;sSy(0);});}
};
const sync=(np,ns,ovO=false,sbL=false)=>{
if(deadF)return;const nm=np==='light'?'light':'dark',ch=nm!==pol;pol=nm;if(isB(ns))sus=ns;if(ch)lDirty=true;
if((ovO||sbL)&&!ch&&!lDirty&&!pDirty&&oList&&oList===gL())return sbL&&nowMs()<scUntil?undefined:sSt(oList);
if(sbL&&!ch&&nowMs()<scUntil){sSy(Math.max(80,Math.ceil(scUntil-nowMs())+16));return;}
sWa();rBt(true);if(eng){if(ch)eng.setTheme(pol);eng.refreshReducedMotion();}
};
const setSuspended=f=>{const n=!!f;if(n===sus)return;sus=n;if(n)hideTip();eng?.refreshReducedMotion?.();};
const destroy=()=>{
if(deadF)return;deadF=true;hideTip();
for(const k in Tms)if(Tms[k]){root.clearTimeout?.(Tms[k]);Tms[k]=0;}
for(const r of[mRaf,pRaf,hRaf])caf(r);mRaf=pRaf=hRaf=0;
if(hiEl){ra(hiEl,WS_HI);hiEl=null;}
for(const o of[hObs,tObs])off(o);hObs=tObs=obsTb=null;dtL();
for(const[t,ev,fn,c]of lsns)ok(()=>t.removeEventListener?.(ev,fn,c));
lsns.length=0;ok(unsubSt);unsubSt=subSt=lastSbRef=lastSpRef=lastSp2Ref=lastTsRef=lastSbOpen=lastKdEv=null;
ok(()=>eng?.destroy?.());eng=null;
if(keepA||g1(de(),KEEP_A)){ra(de(),KEEP_A);sp(de(),KEEP_W,null);}keepA=false;
ra(de(),COL_A);for(const e of qsa(doc,`[${RAIL_A}],[${HM_A}]`)){ra(e,RAIL_A);ra(e,HM_A);}ra(mList,M_RDY);for(const n of[mPill,rBox,tipEl])rm(n);
mList=mPill=rBox=tipEl=tipTxt=lRow=lcSb=lcTm=null;pKey='';lcK='';pIds.clear();ovMem.clear();
const cM=(m,a,fn)=>{for(const[k,v]of m){if(a)ra(k,a);rm(fn?fn(v):v);}m.clear();};
const cS=(s,a,p)=>{for(const e of s){ra(e,a);if(p)sp(e,p,null);}s.clear();};
cM(mCar,SET_OP);cM(mAv,SET_AV,v=>v.wrap);cM(slots,null,v=>v.slot);cS(mRows,ROW_ACT);cS(mTms,ROW_TM);cS(repSp,REP_SP,'display');
};
return{
sync,setSuspended,destroy,
getDebugState:()=>({polarity:pol,suspended:sus,isCollapsed:col,userWantedExp:wExp,auxKeepActive:keepA,storeBound:!!unsubSt,mountedCaretCount:mCar.size,mountedAvatarCount:mAv.size,statusSlotCount:slots.size,engineEntryCount:eng?.entries?.size??0,mercuryReady:g1(mList,M_RDY),rafActive:!!eng?.isRafActive?.()}),
};
}
mods.createIconsStatusController=createIconsStatusController;
})(typeof window!=='undefined'?window:globalThis);

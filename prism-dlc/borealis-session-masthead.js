(function (root) {
'use strict';
if (!root) return;
const mods = (root.__agPrismBorealisModules = root.__agPrismBorealisModules || {});
const SVG_NS='http://www.w3.org/2000/svg',OW='data-ag-prism-theme-pack-owned',HIA='data-ag-br-swarm-hidden-native',GCA='data-ag-br-swarm-glyph',AN_A='data-ag-br-anneal',MH='v4-masthead-',CV_C='ag-br-turn-cv';
const T=(s)=>`[data-testid="${s}"]`,qs=(n,s)=>n?.querySelector?.(s),qa=(n,s)=>n?.querySelectorAll?.(s)||[],ap=(p,...cs)=>{for(const c of cs)p.appendChild(c);return p;},ct=(t)=>{if(t)root.clearTimeout?.(t);return 0;},st=(f,m)=>typeof root.setTimeout==='function'?root.setTimeout(f,m)||0:0,stp=(e)=>{e.preventDefault();e.stopPropagation();},ev=(o,a,t,h,p)=>o?.[(a?'add':'remove')+'EventListener']?.(t,h,p);
const SKIP_TIDS=new Set(['subagent-stop','subagent-group-collapsible','worked-for-collapsible','thinking-collapsible-trigger','step-plan-item','background-task-row','running-row','running-items-tasks','conversation-pill-icon-subagent']);
const SKIP_TXT='kbd, .agy-row-shortcut-badge, .ag-br-status-slot, [data-ag-prism-theme-pack-owned="1"], [aria-hidden="true"], [class*="shortcut"], [class*="keycap"]';
const CKEY='ag_br_masthead_clock_mode_v1',WKS=['\u65e5','\u4e00','\u4e8c','\u4e09','\u56db','\u4e94','\u516d'],TAU=Math.PI*2;
const CHV_RE=/chevron|caret|arrow-down|arrow-right/i;
const SP_S=T('status-loading-spinner'),FB_SPIN=`${SP_S},.animate-spin`,BG_EXCL=`${T('background-task-row')}, ${T('running-items-tasks')}`;
const SH_SEL='[data-ag-br-status-replaced="1"],[data-ag-br-swarm-hidden-native="1"],[data-ag-br-orig-icon-hidden="1"]';
const HIDE_NAT=`.ag-br-status-slot,.ag-br-tool-icon,${SP_S},.animate-spin`;
const PN_SEL='[data-tiling-pane],[data-pane-id]',PILL_SEL=T('borealis-topbar-swarm-pill'),CV_SEL=T('conversation-view');
const WS_SEL=`${T('breadcrumb-workspace')},${T('workspace-title')}`;
const DF_SEL=`${T('changed-files-card')} button[data-diff-action="accept"],${T('changed-files-card')} ${T('changed-file-row')}`;
const FRESH_SUB=[T('subagent-node'),T('subagent-row'),T('subagent-call-row'),'.group\\/agent-ref','[data-ag-sub-running="1"]'].map((s)=>`${s}:not([${GCA}="1"])`).join(',');
const AUX_RE=/\b(swarm|worker|coordinator|orchestrator|subagent|explore|research|browser|coder|review|agent|eng-|ws-|home-|sidebar-|native-|craft)\b|\u5b50\u4ee3\u7406|\u5b50\u667a\u80fd\u4f53|\u5e2d\u4f4d/i;
const CONV_IN=[T('subagent-node'),T('subagent-row'),T('subagent-call-row'),'.group\\/agent-ref',T('tool-call-row'),'button[aria-expanded]','div[aria-expanded]',`${T('tool-group-collapsible')} + div button`,`${T('tool-group-collapsible')} + div div[role="button"]`,`${T('worked-for-collapsible')} + div button`,`${T('worked-for-collapsible')} + div div[role="button"]`].join(', ');
const STARTERS=[
{id:'review-diff',sh:'Clover4Leaf',lb:'\u5ba1\u67e5\u5f53\u524d\u53d8\u66f4',pr:'\u8bf7\u5ba1\u67e5\u5f53\u524d\u5de5\u4f5c\u533a\u5c1a\u672a\u63d0\u4ea4\u7684 Diff \u53d8\u66f4\uff0c\u6309\u98ce\u9669\u7ea7\u522b\u5217\u51fa\u6f5c\u5728\u56de\u5f52\u4e0e\u4f18\u5316\u5efa\u8bae\u3002'},
{id:'module-arch',sh:'Cookie7Sided',lb:'\u62c6\u89e3\u6a21\u5757\u67b6\u6784',pr:'\u8bf7\u68b3\u7406\u5f53\u524d\u4ed3\u5e93\u7684\u6838\u5fc3\u6a21\u5757\u5206\u5c42\u4e0e\u6570\u636e\u6d41\u8c03\u7528\u94fe\uff0c\u6807\u51fa\u9ad8\u8026\u5408\u70b9\u3002'},
{id:'launch-swarm',sh:'SoftBurst',lb:'\u62c9\u8d77 Swarm \u534f\u540c',pr:'\u8bf7\u6309\u53ea\u8bfb\u8c03\u7814 + \u5e76\u884c\u65bd\u5de5 + \u72ec\u7acb\u89c6\u89c9\u590d\u5ba1\u62c6\u89e3\u4efb\u52a1\uff0c\u5e76\u89c4\u5212\u591a\u4ee3\u7406\u5206\u5de5\u8fb9\u754c\u3002'},
];
const kl=e=>e?.children?e.children.length:(e?.childNodes?e.childNodes.length:0);
const ga=(e,k)=>e?.getAttribute?.(k);
const sa=(e,k,v)=>{if(v==null){if(e?.hasAttribute?.(k))e.removeAttribute(k);}else if(ga(e,k)!==v)e.setAttribute(k,v);};
const rm=n=>{try{n?.remove?.();}catch{}};
const ra=(n,k)=>{try{n?.removeAttribute?.(k);}catch{}};
const setSw=(mh,n)=>{sa(mh.swB,'data-active',n>0?'true':'false');const sl=n>0?`Swarm \u00b7 ${n} \u6d3b\u8dc3`:'Swarm \u5f85\u547d';if(mh.swT.textContent!==sl)mh.swT.textContent=sl;};
const mk=(d,t,c,x,a)=>{const e=d.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(a)for(const k in a)e.setAttribute(k,String(a[k]));return e;};
const sn=(d,t,a)=>{const e=d.createElementNS(SVG_NS,t);if(a)for(const k in a)e.setAttribute(k,String(a[k]));return e;};
function cleanLbl(el){
if(!el)return'';
let out='';
const w=n=>{
if(!n)return;
if(n.nodeType===3){out+=String(n.nodeValue||'');return;}
if(n!==el&&typeof n.matches==='function'&&n.matches(SKIP_TXT))return;
const ks=n.childNodes?.length?n.childNodes:n.children;
if(ks&&ks.length)for(let i=0;i<ks.length;i+=1)w(ks[i]);
else if(typeof n._text==='string'&&n._text)out+=n._text;
else if(n===el&&typeof n.textContent==='string')out+=n.textContent;
};
w(el);
return out.replace(/(?:\s*(?:Ctrl|Cmd|Alt|Shift|\u2318|\u2325|\u21e7)\s*\+\s*[A-Z0-9]+)+\s*$/i,'').replace(/\s+/g,' ').trim();
}
function scallopFb(p,ro,ri){
const pts=[],st=p*2;
for(let i=0;i<st;i+=1){const a=-Math.PI/2+(i*TAU)/st,r=i%2===0?ro:ri;pts.push([50+r*Math.cos(a),50+r*Math.sin(a)]);}
let d='';
for(let i=0;i<st;i+=1){
const p0=pts[(i-1+st)%st],p1=pts[i],p2=pts[(i+1)%st];
const m1x=(p0[0]+p1[0])*0.5,m1y=(p0[1]+p1[1])*0.5,m2x=(p1[0]+p2[0])*0.5,m2y=(p1[1]+p2[1])*0.5;
if(i===0)d+=`M${m1x.toFixed(2)},${m1y.toFixed(2)}`;
d+=` Q${p1[0].toFixed(2)},${p1[1].toFixed(2)} ${m2x.toFixed(2)},${m2y.toFixed(2)}`;
}
return`${d} Z`;
}
const shCache=new Map();
function shapeD(name,ins){
const k=`${name}:${ins}`;
if(shCache.has(k))return shCache.get(k);
let d='';
const ke=root.__agPrismBorealisKitEngine;
if(ke&&typeof ke.getStaticShapePathD==='function'){
try{
const raw=ke.getStaticShapePathD(name,100*(1-2*ins));
if(typeof raw==='string'&&raw.length>8){
const off=100*ins;
d=raw.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,(_m,x,y)=>`${(Number(x)+off).toFixed(2)},${(Number(y)+off).toFixed(2)}`);
}
}catch{}
}
if(!d)d=name==='Cookie12Sided'?scallopFb(12,47.5,42.5):(name==='Clover4Leaf'?scallopFb(4,46,31):(name==='Cookie7Sided'?scallopFb(7,46,38):scallopFb(10,46,36)));
shCache.set(k,d);return d;
}
const dotDeg=(h,m)=>{const a=Math.min(h,m),b=Math.max(h,m),s1=b-a,s2=360-s1;return Number((s1>=s2?a+s1*0.5:(b+s2*0.5)%360).toFixed(2));};
const dateZh=(d)=>`${d.getMonth()+1}\u6708${d.getDate()}\u65e5 \u5468${WKS[d.getDay()]}`;
const hasSpin=(n)=>{
if(mods.swarmGlyphs?.hasLiveNativeSpinner)return mods.swarmGlyphs.hasLiveNativeSpinner(n);
if(typeof n.querySelector==='function'&&!qs(n,FB_SPIN))return false;
return Array.from(qa(n,FB_SPIN)).some((sp)=>sp&&sp.isConnected!==false&&!sp.hidden&&!sp.closest?.(`[${OW}="1"],${BG_EXCL}`)&&(sp.style?.display!=='none'||sp.matches?.(SH_SEL)||sp.closest?.(SH_SEL)));
};
function isSubRun(n){
if(!n||n.isConnected===false||String(n.tagName||'').toLowerCase()==='svg')return false;
if(ga(n,'data-testid')==='conversation-pill-icon-subagent'||n.matches?.(`${BG_EXCL},${T('running-row')}`)||n.closest?.(BG_EXCL))return false;
if(ga(n,'data-ag-sub-running')==='1'||ga(n,'aria-busy')==='true'||ga(n,'data-running')==='true'||ga(n,'data-state')==='running')return true;
if(Array.from(qa(n,'.ag-br-status-slot[data-state="thinking"],.ag-br-status-slot[data-state="tool"],[data-ag-br-status="thinking"],[data-ag-br-status="tool"]')).some((el)=>!el.closest?.(BG_EXCL)))return true;
return hasSpin(n);
}
const isTrail=(s,c)=>Boolean(s&&(CHV_RE.test(String(ga(s,'class')||''))||(c&&String(c.textContent||'').trim()&&s===c.lastElementChild)));
function insPrompt(doc,pr,sc){
const b=qs(sc,T('agent-input-box'))||qs(doc,T('agent-input-box'));
const ed=qs(b,'[contenteditable="true"],textarea');
if(!ed)return false;
try{ed.focus?.();}catch{}
if(ed.tagName==='TEXTAREA'){
try{
const ds=Object.getOwnPropertyDescriptor(root.HTMLTextAreaElement?.prototype||{},'value');
if(ds?.set)ds.set.call(ed,pr);else ed.value=pr;
ed.dispatchEvent?.(new(root.InputEvent||root.Event)('input',{bubbles:true}));
return true;
}catch{}
}
try{if(typeof doc.execCommand==='function'&&doc.execCommand('insertText',false,pr))return true;}catch{}
try{ed.textContent=pr;ed.dispatchEvent?.(new(root.InputEvent||root.Event)('input',{bubbles:true,inputType:'insertText',data:pr}));return true;}catch{}
return false;
}
function createSessionMastheadController(doc, hooks = {}) {
const isSuspFn=typeof hooks.isSuspended==='function'?hooks.isSuspended:()=>false;
const getPolFn=typeof hooks.getPolarity==='function'?hooks.getPolarity:()=>'dark';
const onSwFn=typeof hooks.onSwarmCountChange==='function'?hooks.onSwarmCountChange:null;
let pol=getPolFn()==='light'?'light':'dark',susp=false,dead=false;
let cMode='analog',cTmr=0,rafId=0,t1=null,cSeed=false,lCv=null,lAct=-1,lTot=-1,lastTs=0,lastPaint=0;
const frameMin=()=>{const h=doc?.documentElement;if(ga(h,'data-ag-cs-win-blur')==='1')return 42;const pm=ga(h,'data-ag-cs-perf-mode');if(ga(h,'data-ag-br-battery')==='on'||ga(h,'data-ag-cs-battery')==='on'||pm==='eco'||pm==='performance')return 32.5;return 15.5;};
const CV_MIN_TURNS=12,CV_TAIL_KEEP=4,CV_SETTLE_MS=450;
const CV_EXEMPT_SEL=`[data-turn-content="latest"],[data-ag-br-streaming="1"],[aria-busy="true"],${T('interaction-takeover-card')},${T('changed-files-card')},${T('ask-question-card')},${T('inline-permission-card')},${T('computer-confirmation-card')}`;
const vs=new Map(),gls=new Map(),hNat=new Set(),cGls=new Set();
const cvTracked=new Set(),cvExempt=new Set(),cvNear=new Set(),cvNavWin=new Set(),cvHMap=typeof WeakMap==='function'?new WeakMap():null;
let cvOrder=[],cvIo=null,cvIoRoot=null,cvActive=false,cvEscaped=false,cvHostVp=null,cvNavTmr=0,cvEscTmr=0,cvReadyAt=0,cvReadyTmr=0,uScrAt=0;
const nowT=()=>typeof root.performance?.now==='function'?root.performance.now():Date.now();
const vpPos=(v)=>{const p=+v?.scrollTop||0,h=+v?.scrollHeight||0,c=+v?.clientHeight||0,m=Math.max(0,h-c);return{p,h,c,m,bot:m>0&&m-p<=48};};
const insMh=(v,inn,el)=>{if(!inn)return;const s=v?vpPos(v):null;if(inn.firstChild)inn.insertBefore(el,inn.firstChild);else inn.appendChild(el);if(s&&(s.h>0||s.p>0)){const nh=+v.scrollHeight||0,nm=Math.max(0,nh-s.c);if(s.bot){if(nh!==s.h||Math.abs(nm-(+v.scrollTop||0))>.5)v.scrollTop=nm;}else if(s.p>0){const dh=nh>s.h?nh-s.h:(+el.offsetHeight||0);if(dh>0)v.scrollTop=s.p+dh;}}};
const setCvH=(el,raw)=>{const h=Math.round(+raw||0);if(h<=20)return 0;cvHMap?.set(el,h);try{el.style?.setProperty?.('--ag-br-turn-h',`${h}px`);if(el.style)el.style.containIntrinsicBlockSize=`auto ${h}px`;}catch{}return h;};
const clrCvS=(el)=>{el?.classList?.remove?.(CV_C);try{el?.style?.removeProperty?.('--ag-br-turn-h');el?.style?.removeProperty?.('contain-intrinsic-block-size');}catch{}};
const pruneHNat=()=>{for(const n of hNat)if(!n||n.isConnected===false)hNat.delete(n);};
const clrA=(r)=>{if(r?.at)r.at=ct(r.at);};
function cvClearAll(){
cvNavTmr=ct(cvNavTmr);cvEscTmr=ct(cvEscTmr);cvReadyTmr=ct(cvReadyTmr);
for(const el of cvTracked){clrCvS(el);cvIo?.unobserve?.(el);}
if(cvIo){try{cvIo.disconnect?.();}catch{}cvIo=cvIoRoot=null;}
cvTracked.clear();cvExempt.clear();cvNear.clear();cvNavWin.clear();cvOrder=[];cvActive=cvEscaped=false;cvHostVp=null;cvReadyAt=0;
}
function ensureCvIo(vp){
if(cvIo&&cvIoRoot===vp)return cvIo;
if(cvIo){try{cvIo.disconnect?.();}catch{}cvIo=null;cvIoRoot=null;}
if(!vp||typeof root.IntersectionObserver!=='function')return null;
cvIoRoot=vp;
cvIo=new root.IntersectionObserver((entries)=>{
if(dead||!cvActive)return;
const settled=nowT()>=cvReadyAt;let s=null,added=0;
for(let i=0;i<entries.length;i+=1){
const en=entries[i],el=en?.target;
if(!el||!cvTracked.has(el))continue;
const bh=en.boundingClientRect?.height||0,ch=bh>20?setCvH(el,bh):(cvHMap?.get(el)||0);
if(en.isIntersecting){cvNear.add(el);el.classList?.remove?.(CV_C);}
else{
cvNear.delete(el);
const h=ch>20?ch:(el.offsetHeight>20?setCvH(el,el.offsetHeight):0);
if(settled&&h>20&&!cvExempt.has(el)&&!cvNavWin.has(el)&&!el.classList?.contains?.(CV_C)){if(!s)s=vpPos(vp);el.classList?.add?.(CV_C);added=1;}
}
}
if(added&&s?.bot&&Date.now()-uScrAt>160){const nm=Math.max(0,(+vp.scrollHeight||0)-s.c);if(nm!==s.m||Math.abs(nm-(+vp.scrollTop||0))>.5)vp.scrollTop=nm;}
},{root:vp,rootMargin:'400px 0px'});
return cvIo;
}
function syncTurnCv(vp,turns,exempt){
if(!vp||dead)return;
const wasAct=cvActive&&cvHostVp===vp;
if(cvHostVp&&cvHostVp!==vp)cvClearAll();
if(cvEscaped)return;
if(turns.length<CV_MIN_TURNS){if(cvTracked.size)cvClearAll();return;}
const io=ensureCvIo(vp);
if(!io)return;
cvActive=true;cvHostVp=vp;cvOrder=turns.slice();
if(!wasAct){
cvReadyAt=nowT()+CV_SETTLE_MS;
cvReadyTmr=ct(cvReadyTmr);
cvReadyTmr=st(()=>{cvReadyTmr=0;if(!dead&&cvActive&&!cvEscaped)cvReobserve();},CV_SETTLE_MS+20);
cvReadyTmr?.unref?.();
}
const liveSet=new Set(turns);
for(const el of Array.from(cvTracked)){
if(!liveSet.has(el)||el.isConnected===false){
el?.classList?.remove?.(CV_C);io.unobserve?.(el);
cvTracked.delete(el);cvExempt.delete(el);cvNear.delete(el);cvNavWin.delete(el);
}
}
const keepFrom=Math.max(0,turns.length-CV_TAIL_KEEP),focused=doc?.activeElement;
for(let i=0;i<turns.length;i+=1){
const el=turns[i],wasEx=cvExempt.has(el);
if(cvHMap?.has(el)&&!el.style?.getPropertyValue?.('--ag-br-turn-h'))setCvH(el,cvHMap.get(el));
const ex=i>=keepFrom||exempt.has(el)||el.matches?.(':focus-within')||(focused&&el.contains?.(focused));
if(ex){cvExempt.add(el);el.classList?.remove?.(CV_C);}
else{cvExempt.delete(el);if(wasEx&&cvTracked.has(el)&&!cvNear.has(el)&&!cvNavWin.has(el)){io.unobserve?.(el);io.observe(el);}}
if(!cvTracked.has(el)){cvTracked.add(el);io.observe(el);}
}
}
const cvReobserve=(subset)=>{
if(dead||!cvActive||cvEscaped||!cvIo)return;
for(const el of subset||cvTracked){
if(el?.isConnected!==false&&cvTracked.has(el)&&!cvExempt.has(el)&&!cvNear.has(el)&&!cvNavWin.has(el)){cvIo.unobserve?.(el);cvIo.observe(el);}
}
};
const isFindInput=(el)=>{
if(!el||el.tagName!=='INPUT')return false;
if(String(el.type||'').toLowerCase()==='search')return true;
return/find|search|\u67e5\u627e|\u641c\u7d22/i.test(`${ga(el,'aria-label')||''} ${ga(el,'placeholder')||''}`);
};
const armCvReset=(ms,checkFind)=>{
cvEscTmr=ct(cvEscTmr);
cvEscTmr=st(()=>{
cvEscTmr=0;if(dead||!cvActive||!cvEscaped)return;
if(checkFind&&isFindInput(doc?.activeElement)){armCvReset(6000,true);return;}
cvEscaped=false;cvReobserve();
},ms);
cvEscTmr?.unref?.();
};
const onCvEscapeKey=(ev)=>{
if(dead||!cvActive||!ev)return;
const k=String(ev.key||'').toLowerCase();
if((ev.ctrlKey||ev.metaKey)&&k==='f'){cvEscaped=true;for(const el of cvTracked){el.classList?.remove?.(CV_C);cvIo?.unobserve?.(el);}armCvReset(12000,true);}
else if(cvEscaped&&k==='escape')armCvReset(60,false);
else if(cvEscaped&&(k==='f3'||k==='enter'))armCvReset(12000,true);
};
const pickNavIdx=(btn)=>{
const len=cvOrder.length;if(!len)return-1;
const di=ga(btn,'data-turn-index')??ga(btn,'data-index');
if(di!=null&&/^\d+$/.test(di))return Math.max(0,Math.min(len-1,Number(di)));
const ap0=ga(btn,'aria-posinset');
if(ap0!=null&&/^\d+$/.test(ap0))return Math.max(0,Math.min(len-1,Number(ap0)-1));
const nav=btn.closest?.(T('conversation-navigator'))||doc;
const items=Array.from(qa(nav,`${T('conversation-navigator-turn')},${T('conversation-navigator-group')}`));
const ni=items.indexOf(btn);
if(ni<0)return-1;
if(items.length===len)return ni;
return Math.max(0,Math.min(len-1,Math.round((ni/Math.max(1,items.length-1))*(len-1))));
};
const onCvEscapeClick=(ev)=>{
if(dead||!cvActive||!ev?.target?.closest)return;
const navBtn=ev.target.closest(`${T('conversation-navigator-turn')},${T('conversation-navigator-group')}`);
if(navBtn){
const idx=pickNavIdx(navBtn),len=cvOrder.length;
const lo=idx>=0?Math.max(0,idx-4):(len>16?Math.max(0,len-9):0);
const hi=idx>=0?Math.min(len-1,idx+4):len-1;
const batch=[];
for(let i=lo;i<=hi;i+=1){const el=cvOrder[i];if(el&&cvTracked.has(el)){cvNavWin.add(el);el.classList?.remove?.(CV_C);batch.push(el);}}
if(cvNavTmr)cvNavTmr=ct(cvNavTmr);
if(typeof root.setTimeout==='function'&&cvIo)cvNavTmr=st(()=>{cvNavTmr=0;const prev=Array.from(cvNavWin);cvNavWin.clear();cvReobserve(prev);},900);
return;
}
const tg=ev.target.closest('button[aria-expanded],summary,[data-testid*="collapsible"]');
if(!tg)return;
const turn=tg.closest?.('.'+CV_C);
if(turn){cvExempt.add(turn);turn.classList?.remove?.(CV_C);}
};
const onWhl=(ev)=>{if(ev&&ev.deltaY<0)uScrAt=Date.now();};
ev(doc,1,'keydown',onCvEscapeKey,true);
ev(doc,1,'click',onCvEscapeClick,true);
ev(doc,1,'wheel',onWhl,{passive:true,capture:true});
try{if(root.localStorage?.getItem?.(CKEY)==='stacked')cMode='stacked';}catch{}
function mkDial(){
const svg=sn(doc,'svg',{class:MH+'dial-svg',width:72,height:72,viewBox:'0 0 100 100','aria-hidden':'true'});
const sh=ap(sn(doc,'g',{class:MH+'dial-shell'}),sn(doc,'path',{class:MH+'dial-shell-path',d:shapeD('Cookie12Sided',0.025)}));
const hG=ap(sn(doc,'g',{class:MH+'hand-hour',transform:'rotate(0 50 50)'}),sn(doc,'rect',{class:MH+'hand-hour-rect',x:46.375,y:25.625,width:7.25,height:28,rx:3.625,ry:3.625}));
const mG=ap(sn(doc,'g',{class:MH+'hand-minute',transform:'rotate(0 50 50)'}),sn(doc,'rect',{class:MH+'hand-minute-rect',x:46.375,y:18.625,width:7.25,height:35,rx:3.625,ry:3.625}));
const dp=ap(sn(doc,'g',{class:MH+'dot-pos',transform:'rotate(180 50 50)'}),sn(doc,'circle',{class:MH+'dot',cx:50,cy:16.5,r:4.25}));
ap(svg,sh,ap(sn(doc,'g',{class:MH+'analog-layer'}),hG,mG,ap(sn(doc,'g',{class:MH+'dot-hover'}),dp)));
return{svg,hG,mG,dp};
}
function mkView(cv){
const el=mk(doc,'header','v4-session-masthead',null,{[OW]:'1','data-testid':'borealis-session-masthead','aria-label':'\u4f1a\u8bdd\u5f00\u7bc7\u6249\u9875'});
const dBtn=mk(doc,'button',MH+'dial',null,{type:'button','data-mode':cMode,'aria-pressed':String(cMode==='stacked'),title:'\u70b9\u51fb\u5207\u6362\u6a21\u62df\u8868\u76d8 / \u53e0\u5b57\u6570\u5b57\u949f'});
const dl=mkDial(),hh=mk(doc,'span',MH+'stacked-hh','00'),mm=mk(doc,'span',MH+'stacked-mm','00');
ap(dBtn,dl.svg,ap(mk(doc,'span',MH+'stacked',null,{'aria-hidden':'true'}),hh,mm));
ev(dBtn,1,'click',(e)=>{stp(e);cMode=cMode==='analog'?'stacked':'analog';for(const x of vs.values()){sa(x.dBtn,'data-mode',cMode);sa(x.dBtn,'aria-pressed',String(cMode==='stacked'));}try{root.localStorage?.setItem?.(CKEY,cMode);}catch{}mods.patchBorealisPrefs?.({mastheadClockMode:cMode});});
const inf=mk(doc,'div',MH+'info'),mEl=mk(doc,'div',MH+'meta'),tEl=mk(doc,'h1',MH+'title'),bns=mk(doc,'div',MH+'beans');
const dfB=mk(doc,'button',MH+'bean is-diff',null,{type:'button','data-has-diff':'false'});
const pm=ap(sn(doc,'svg',{class:MH+'bean-icon',width:12,height:12,viewBox:'0 0 16 16',fill:'none',stroke:'currentColor','stroke-width':1.45,'stroke-linecap':'round','aria-hidden':'true'}),sn(doc,'path',{d:'M8 2.8V9.2M4.8 6H11.2M4.8 12.4H11.2'}));
const dfT=mk(doc,'span',MH+'bean-text','\u5de5\u4f5c\u533a\u51c0\u7a7a');
ap(dfB,pm,dfT);
ev(dfB,1,'click',(e)=>{stp(e);const pn=cv.closest?.(PN_SEL)||cv,cd=qs(pn,T('changed-files-card'))||qs(doc,T('changed-files-card'));if(cd){cd.scrollIntoView?.({behavior:'smooth',block:'center'});return;}qs(doc,T('toggle-aux-sidebar'))?.click?.();});
const swB=mk(doc,'button',MH+'bean is-swarm',null,{type:'button','data-active':'false'});
const swT=mk(doc,'span',MH+'bean-text','Swarm \u5f85\u547d');
ap(swB,mk(doc,'span',MH+'bean-dot',null,{'aria-hidden':'true'}),swT);
ev(swB,1,'click',(e)=>{stp(e);const pn=cv.closest?.(PN_SEL)||doc,pl=qs(pn,PILL_SEL)||qs(doc,PILL_SEL);if(pl){pl.click();return;}qs(doc,T('toggle-aux-sidebar'))?.click?.();});
ap(el,dBtn,ap(inf,mEl,tEl,ap(bns,dfB,swB)));
const sDk=mk(doc,'div','v4-starter-dock',null,{[OW]:'1','data-testid':'borealis-starter-dock','data-visible':'false'});
const sLs=mk(doc,'div','v4-starter-list',null,{role:'group','aria-label':'\u7a7a\u4f1a\u8bdd\u5feb\u6377\u8d77\u6b65\u63d0\u793a'});
for(let i=0;i<STARTERS.length;i+=1){
const sp=STARTERS[i],b=mk(doc,'button','v4-starter-pill',null,{type:'button','data-starter-id':sp.id,title:sp.pr});
const s=ap(sn(doc,'svg',{class:'v4-starter-glyph-svg',width:18,height:18,viewBox:'0 0 100 100','aria-hidden':'true'}),sn(doc,'path',{class:'v4-starter-glyph-path',d:shapeD(sp.sh,0.04)}));
ap(b,ap(mk(doc,'span','v4-starter-glyph',null,{'aria-hidden':'true'}),s),mk(doc,'span','v4-starter-label',sp.lb));
ev(b,1,'click',(e)=>{stp(e);insPrompt(doc,sp.pr,cv.closest?.(PN_SEL)||cv);});
sLs.appendChild(b);
}
sDk.appendChild(sLs);
const ent={el,sDk,dBtn,dl,hh,mm,mEl,tEl,dfB,dfT,swB,swT,repo:'',cSig:''};
vs.set(cv,ent);
if(!cTmr)armClk();
return ent;
}
function updClk(){
if(vs.size===0||dead)return;
const nw=new Date(),h=nw.getHours(),m=nw.getMinutes();
const hh=String(h).padStart(2,'0'),mm=String(m).padStart(2,'0'),ds=dateZh(nw),bk=`${hh}:${mm}:${ds}`;
let hd=0,md=0,dd=0,ok=false;
for(const mh of vs.values()){
const sig=`${bk}:${mh.repo}`;
if(mh.cSig===sig)continue;
if(!ok){hd=Number((((h%12)*30+m*0.5)%360).toFixed(2));md=Number(((m*6)%360).toFixed(2));dd=dotDeg(hd,md);ok=true;}
mh.cSig=sig;
sa(mh.dl.hG,'transform',`rotate(${hd} 50 50)`);sa(mh.dl.mG,'transform',`rotate(${md} 50 50)`);sa(mh.dl.dp,'transform',`rotate(${dd} 50 50)`);
if(mh.hh.textContent!==hh)mh.hh.textContent=hh;
if(mh.mm.textContent!==mm)mh.mm.textContent=mm;
const nm=mh.repo?`${ds} \u00b7 ${mh.repo}`:ds;
if(mh.mEl.textContent!==nm)mh.mEl.textContent=nm;
}
}
const clrClk=()=>{cTmr=ct(cTmr);};
function armClk(){
clrClk();
if(dead||doc?.hidden||vs.size===0)return;
const nw=new Date(),ms=Math.max(200,(60-nw.getSeconds())*1000-nw.getMilliseconds()+40);
cTmr=st(()=>{cTmr=0;if(!dead&&!doc?.hidden){updClk();armClk();}},ms);
}
function readMeta(cv,multi,vp){
const pn=cv.closest?.(PN_SEL)||null,sc=pn||cv,ss=pn||(!multi?doc:cv);
const cs=Array.from(qa(ss,`nav[aria-label="Breadcrumb"] ${T('breadcrumb-segment')}`));
const cur=cs.find((c)=>ga(c,'aria-current')==='page')||(cs.length?cs[cs.length-1]:null);
const rt=cleanLbl(cur)||cleanLbl(qs(sc,`${T('pane-titlebar')} ${T('conversation-title')},${T('pane-titlebar')} h1`)
||(!multi&&qs(doc,`${T('title-menu-bar')} ${T('breadcrumb-title')},${T('pane-titlebar')} ${T('conversation-title')}`)))
||(!multi&&cleanLbl(qs(doc,`${T('conversation-row-sidebar')}[data-selected="true"]`)));
const prev=cs.length>=2?cs[cs.length-2]:null;
const ws=qs(sc,WS_SEL)||(!multi?qs(doc,WS_SEL):null);
let dfCnt=qa(sc,DF_SEL).length||0;
if(!dfCnt&&!multi){
const rvRow=qs(doc,T('overview-panel-row-review-detail'));
const rvNum=rvRow?Number(String(qs(rvRow,'.rounded-full')?.textContent||rvRow.textContent||'').match(/\b(\d+)\b/)?.[1]||0):0;
dfCnt=rvNum||(qa(doc,DF_SEL).length||0);
}
const sSel=`${T('subagent-node')},[${GCA}="1"],[data-side-panel-body] ${T('subagent-row')}`;
const localSwarm=pn?.querySelectorAll?.(sSel);
const sNs=pn&&(localSwarm?.length||multi)?(localSwarm||[]):qa(doc,sSel);
let aSw=0;const seen=new Set();
for(let i=0;i<sNs.length;i+=1){
const n=sNs[i];
if(!n||seen.has(n)||String(n.tagName||'').toLowerCase()==='svg'||ga(n,'data-testid')==='conversation-pill-icon-subagent'||n.matches?.(`${BG_EXCL},${T('running-row')}`)||n.closest?.(BG_EXCL))continue;
seen.add(n);
if(isSubRun(n))aSw+=1;
}
let hasRdx=false;
try{
const rdx=mods.userProfile?.getSwarmLiveStats?.(doc);
hasRdx=Boolean(rdx&&rdx.hasStore);
if(!multi&&rdx){const ra0=Number(rdx.activeCount)||(rdx.hasRunning?1:0);if(ra0>aSw)aSw=ra0;}
}catch{}
if(!hasRdx){try{const fb=root.__agPrismHostEnhancer?.getActiveFiberSubagents?.(doc)||root.__agPrismHostEnhancer?._activeFiberSubagents;if(fb&&typeof fb.activeCount==='number'&&fb.activeCount>aSw)aSw=fb.activeCount;}catch{}}
return{title:rt?rt.slice(0,72):'\u5f53\u524d\u4f1a\u8bdd',repo:(cleanLbl(prev)||cleanLbl(ws)).slice(0,36),diff:dfCnt,aSw,empty:!qs(vp,`${T('user-input-step')},${T('planner-response-text')},${T('agent-response')},${T('load-older-messages-button')},${PM_S},${SP_S},.gap-y-3>div.flex.items-start`)};
}
const NM_A='data-br-no-minh',VP_S=T('autoscroll-viewport'),PM_S=T('pending-user-messages'),AUX_CV_S=`${T('subagent-tab-conversation')},${T('side-question-tab-conversation')}`,DET_S=T('detached-window-spacer'),MIN_H_RE=/(?:cqh|px|[sld]?vh)/i,REL_H_RE=/(?:cqh|[sld]?vh)/i;
function findInn(vp){return Array.from(vp.children||[]).find((c)=>c.tagName==='DIV'&&ga(c,OW)!=='1'&&!c.classList?.contains?.('ag-br-ambient-host'))||vp;}
function healFloor(vp,aTg){
const inn=findInn(vp);
const fl=Array.from(inn.children||[]).find((c)=>c.tagName==='DIV'&&ga(c,OW)!=='1'&&!c.classList?.contains?.('v4-session-masthead')&&ga(c,'data-testid')!=='detached-window-spacer');
if(!fl)return false;
const sm=String(fl.style?.minHeight||'').trim(),pxM=sm.match(/^(\d+(?:\.\d+)?)px$/i),mh=pxM?Number(pxM[1]):0,isRel=REL_H_RE.test(sm);
if(mh>0||isRel){
let chH=0;
for(const ch of fl.children||[])if(ch.nodeType===1&&ga(ch,OW)!=='1'){
const r=ch.getBoundingClientRect?.();
chH+=(r&&r.height>0)?r.height:(ch.offsetHeight||ch.scrollHeight||0);
}
if(isRel||(chH>0?mh>chH+24:mh>=80)){fl.style.minHeight='';aTg.add(fl);return true;}
}else if(fl.getAnimations)aTg.add(fl);
return false;
}
function syncTurnLayout(vp,spOnly){
const s=vpPos(vp),list=qs(vp,'.gap-y-3'),qS=spOnly?PM_S:PM_S+','+CV_EXEMPT_SEL;
const turns=[],pend=new Map(),exempt=new Set(),mkd=new Set(),aTg=new Set();let mut=0;
const up=(el)=>{let t=el;while(t&&t!==list&&t.parentElement!==list)t=t.parentElement;return t&&t!==list?t:null;};
if(list){
for(const el of list.children||[])if(el?.tagName==='DIV'&&el.classList?.contains('flex')&&el.classList.contains('items-start'))turns.push(el);
for(const el of qa(list,qS)){
const t=up(el);if(!t)continue;
if(el.matches?.(PM_S)&&!pend.has(t))pend.set(t,el);
if(!spOnly&&el.matches?.(CV_EXEMPT_SEL))exempt.add(t);
}
for(const pm of qa(list,PM_S))if(pm.parentElement===list&&!pend.has(pm))pend.set(pm,pm);
}else for(const pm of qa(vp,PM_S))pend.set(pm,pm);
const clr=(el,ca)=>{
if(!el||el.nodeType!==1||ga(el,'data-testid')==='detached-window-spacer')return;
const ha=ga(el,NM_A)==='1',hs=MIN_H_RE.test(el.style?.minHeight||'');
if(hs){el.style.minHeight='';mut=1;}if(!ha)sa(el,NM_A,'1');mkd.add(el);if(ca||!ha||hs)aTg.add(el);
};
for(let i=0;i<turns.length;i+=1){
const t=turns[i],pm=pend.get(t);
clr(t,i>=turns.length-4||!!pm);
if(pm)for(const w of qa(t,'[style*="min-height"]'))if(!w.closest?.(DET_S)&&(pm.contains?.(w)||w.matches?.('div.flex.items-start')||REL_H_RE.test(w.style?.minHeight||'')))clr(w,1);
}
for(const pm of pend.values()){
if(MIN_H_RE.test(pm?.style?.minHeight||''))clr(pm,1);
for(const c of pm?.children||[])clr(c,1);
for(const w of qa(pm,'[style*="min-height"]'))if(!w.closest?.(DET_S))clr(w,1);
}
if(healFloor(vp,aTg))mut=1;
for(const el of qa(vp,`[${NM_A}="1"]`))if(!mkd.has(el))ra(el,NM_A);
let ans=[];
if(aTg.size){if(aTg.size>=8&&vp.getAnimations)ans=vp.getAnimations({subtree:true}).filter(an=>aTg.has(an.effect?.target));else for(const el of aTg)for(const an of el.getAnimations?.()||[])ans.push(an);}
for(const an of ans)try{if(an?.effect?.getKeyframes?.().some(k=>k&&'minHeight'in k)){an.cancel();mut=1;}}catch{}
if(mut&&s.bot&&Date.now()-uScrAt>160&&(s.h>0||s.p>0)){const nm=Math.max(0,(+vp.scrollHeight||0)-s.c);if(Math.abs(nm-(+vp.scrollTop||0))>.5)vp.scrollTop=nm;}
if(!spOnly)syncTurnCv(vp,turns,exempt);
}
function syncAuxTurns(){for(const acv of qa(doc,AUX_CV_S)){const vp=qs(acv,VP_S);syncTurnLayout(vp||acv,true);}}
function unView(cv){const r=vs.get(cv);if(!r)return;rm(r.el);rm(r.sDk);vs.delete(cv);}
function syncMh(cvs,skipSp){
const al=new Set(cvs);
for(const cv of Array.from(vs.keys()))if(!al.has(cv)||cv.isConnected===false)unView(cv);
if(lCv&&(!al.has(lCv)||lCv.isConnected===false)){lCv=null;cSeed=false;cGls.clear();}
if(hNat.size)pruneHNat();
if(!skipSp)syncAuxTurns();
if(!cvs.length){if(cvHostVp||cvTracked.size)cvClearAll();clrClk();return;}
if(cvHostVp&&(cvHostVp.isConnected===false||!cvs.some((c)=>c.contains?.(cvHostVp))))cvClearAll();
const multi=cvs.length>1,pl=[];
for(let i=0;i<cvs.length;i+=1){
const cv=cvs[i],vp=qs(cv,VP_S);
if(!skipSp)syncTurnLayout(vp||cv,!vp);
if(!vp){unView(cv);continue;}
const inn=findInn(vp);
if(inn)pl.push([cv,inn,readMeta(cv,multi,vp),vp]);
}
for(let i=0;i<pl.length;i+=1){
const[cv,inn,mt,vp]=pl[i],mh=vs.get(cv)||mkView(cv);
mh.repo=mt.repo;
if(mh.tEl.textContent!==mt.title)mh.tEl.textContent=mt.title;
sa(mh.dfB,'data-has-diff',mt.diff>0?'true':'false');
const dl=mt.diff>0?`${mt.diff} \u5904\u5f85\u5ba1`:'\u5de5\u4f5c\u533a\u51c0\u7a7a';
if(mh.dfT.textContent!==dl)mh.dfT.textContent=dl;
setSw(mh,mt.aSw);
if(mh.el.parentNode!==inn||inn.firstChild!==mh.el)insMh(vp,inn,mh.el);
sa(mh.sDk,'data-visible',mt.empty?'true':'false');
if(mh.sDk.hidden!==!mt.empty)mh.sDk.hidden=!mt.empty;
if(mt.empty){if(mh.sDk.parentNode!==inn)inn.appendChild(mh.sDk);}
else if(mh.sDk.parentNode)mh.sDk.remove();
}
updClk();
}
function szCv(cv,sz){
const dpr=Math.min(2,Number(root.devicePixelRatio)||1),px=Math.round(sz*dpr),cp=`${sz}px`;
if(cv.width!==px)cv.width=px;
if(cv.height!==px)cv.height=px;
if(cv.style.width!==cp)cv.style.width=cp;
if(cv.style.height!==cp)cv.style.height=cp;
return dpr;
}
function hideNat(n){
const mkH=(e)=>{if(e.style?.display==='none'&&!e.matches?.(SH_SEL))return;if(ga(e,HIA)!=='1'){sa(e,HIA,'1');hNat.add(e);}};
if(typeof n.querySelector!=='function'||qs(n,HIDE_NAT))for(const h of qa(n,HIDE_NAT))if(!h.closest?.('.ag-br-swarm-glyph-slot'))mkH(h);
const svS=`svg:not([${OW}="1"])`;
if(typeof n.querySelector!=='function'||qs(n,svS))for(const s of qa(n,svS))if(!s.closest?.(`[${OW}="1"]`)&&!isTrail(s,n))mkH(s);
}
function collectGls(sg,cvs,glOnly){
const dir=Array.from(qa(doc,`${T('subagent-node')},[data-side-panel-body] ${T('subagent-row')},${T('aux-pane-split')} ${T('subagent-row')}`));
const aSp=Array.from(qa(doc,`[data-side-panel-body] ${SP_S},${T('aux-pane-split')} ${SP_S}`));
const rawCand=[],seen=new Set();
const skip=(n)=>{
const tag=String(n?.tagName||'').toLowerCase();
if(tag==='svg'||tag==='path'||tag==='g')return true;
const tid=String(ga(n,'data-testid')||'').toLowerCase();
if(tid.startsWith('subagent-tab-')||tid==='subagent-conversation'||tid==='subagent-sidebar'||tid==='subagent-header'||tid==='subagent-composer')return true;
if(SKIP_TIDS.has(tid)||tid.startsWith('conversation-pill-icon-')||tid.includes('-icon-')||tid.endsWith('-icon'))return true;
if(tid.includes('scroll-to-bottom')||n.matches?.('.agy-scroll-bottom')||n.closest?.(BG_EXCL))return true;
const lbl=cleanLbl(n);
if(tid!=='subagent-node'&&tid!=='subagent-row'&&/^(?:full\s*view|working|completed|scroll\s*to\s*bottom|close\s*review|review)$/i.test(lbl))return true;
return Boolean(sg?.isExpandMoreButton?.(lbl));
};
for(const n of dir){if(!n||seen.has(n)||skip(n)||n.closest?.(`[${OW}="1"]`))continue;seen.add(n);rawCand.push(n);}
for(const sp of aSp){
if(!sp||sp.closest?.(`${T('conversation-view')},${T('subagent-tab-conversation')},${BG_EXCL},${T('step-plan')},${T('step-plan-card')},.agy-scroll-bottom`))continue;
const r=sp.closest?.(`${T('subagent-node')},${T('subagent-row')},[role="listitem"],li`)||null;
if(!r||seen.has(r)||skip(r)||r.closest?.(`[${OW}="1"]`))continue;
const tid=String(ga(r,'data-testid')||'').toLowerCase(),tx=cleanLbl(r);
if(tid==='subagent-node'||tid==='subagent-row'||(tx.length>=2&&tx.length<=160&&AUX_RE.test(tx))){seen.add(r);rawCand.push(r);}
}
const leafOnly=(arr)=>{
if(arr.length<=1)return arr;
const set=new Set(arr),par=new Set();let hasPar=false;
for(let i=0;i<arr.length;i+=1){
let p=arr[i].parentElement||arr[i].parentNode;if(p)hasPar=true;
for(let hops=0;p&&hops<24;hops+=1){if(set.has(p)){par.add(p);break;}p=p.parentElement||p.parentNode;}
}
if(!hasPar)for(let i=0;i<arr.length;i+=1)for(let j=0;j<arr.length;j+=1)if(i!==j&&arr[i].contains?.(arr[j])){par.add(arr[i]);break;}
return arr.filter((n)=>!par.has(n));
};
const out=leafOnly(rawCand),cv0=cvs[0]||null;
const hasFreshConvSub=cvs.some((cv)=>{
if(!cv?.querySelector)return false;
if(qs(cv,FRESH_SUB))return true;
for(const el of qa(cv,`[aria-busy="true"],[data-running="true"],${SP_S}`)){
const r=el.closest?.(CONV_IN);
if(r&&!gls.has(r)&&!r.closest?.(`[${OW}="1"],${BG_EXCL}`)&&(!sg||sg.isSubagentLaunchRow(r)))return true;
}
return false;
});
if(glOnly&&cSeed&&cv0===lCv&&!hasFreshConvSub){
for(const n of Array.from(cGls)){if(!n||n.isConnected===false){cGls.delete(n);continue;}if(!seen.has(n)){seen.add(n);out.push(n);}}
return out;
}
cGls.clear();const cm=[];
for(const cv of cvs){
for(const n of qa(cv,CONV_IN)){
if(!n||seen.has(n))continue;
if(gls.has(n)){cm.push(n);continue;}
if(skip(n)||n.closest?.(`[${OW}="1"],${T('overview-panel')},[data-side-panel-body],${BG_EXCL}`))continue;
if(sg?sg.isSubagentLaunchRow(n):ga(n,'data-testid')==='subagent-node')cm.push(n);
}
}
for(const n of leafOnly(cm))if(!seen.has(n)){seen.add(n);out.push(n);cGls.add(n);}
cSeed=true;lCv=cv0;return out;
}
function syncGls(cvsA,glOnly){
const sg=mods.swarmGlyphs,cvs=cvsA||Array.from(qa(doc,CV_SEL));
const ns=collectGls(sg,cvs,glOnly),al=new Set(ns),pl=[];let aCnt=0;
for(let i=0;i<ns.length;i+=1){
const n=ns[i],rec=gls.get(n);
const pk=rec&&ga(n,'data-ag-br-member-kind')?rec.k:'',k=pk&&pk!=='subagent'?pk:(sg?sg.classifyMemberKind(n):(pk||'subagent'));
const rl=k==='subagent'?(rec&&rec.k==='subagent'&&rec.rl&&rec.rl!=='self'?rec.rl:(sg?sg.resolveSubagentRole(ga(n,'data-subagent-role')||`${cleanLbl(n)} ${ga(n,'aria-label')||''}`,n):'self')):'';
const run=isSubRun(n),sz=18;if(run)aCnt+=1;
pl.push([n,k,rl,run,sz,run||typeof sg?.createStaticSubagentSvg!=='function'?'canvas':'svg']);
}
const unG=(n,r)=>{clrA(r);rm(r.w);ra(n,GCA);ra(n,'data-ag-br-member-kind');ra(n,'data-ag-br-subagent-role');};
for(const[n,r]of Array.from(gls.entries()))if(!al.has(n)||n.isConnected===false){unG(n,r);gls.delete(n);cGls.delete(n);}
for(let i=0;i<pl.length;i+=1){
const[n,k,rl,run,sz,wm]=pl[i];
sa(n,'data-ag-br-member-kind',k);sa(n,'data-ag-br-subagent-role',rl||null);sa(n,GCA,'1');
let r=gls.get(n);
if(!r){
hideNat(n);
const wa={[OW]:'1','data-testid':'borealis-swarm-glyph','data-member-kind':k,'aria-hidden':'true'};
if(rl)wa['data-subagent-role']=rl;
const w=mk(doc,'span','ag-br-swarm-glyph-slot ag-br-swarm-glyph ag-br-swarm-glyph-wrap',null,wa);
if(n.firstChild)n.insertBefore(w,n.firstChild);else n.appendChild(w);
r={w,m:'',cv:null,ctx:null,sv:null,sk:'',k,rl,run,sz,hk:kl(n),at:0};gls.set(n,r);
}else{
const wasR=r.run;
r.k=k;r.rl=rl;r.run=run;r.sz=sz;sa(r.w,'data-member-kind',k);sa(r.w,'data-subagent-role',rl||null);
if(wasR&&!run){clrA(r);sa(r.w,AN_A,'1');r.at=st(()=>{r.at=0;if(!dead)ra(r.w,AN_A);},700);}
else if(!wasR&&run){clrA(r);ra(r.w,AN_A);}
if(r.w.parentNode!==n||n.firstChild!==r.w||kl(n)!==r.hk){hideNat(n);if(r.w.parentNode===n&&n.firstChild!==r.w)n.insertBefore(r.w,n.firstChild);r.hk=kl(n);}
}
if(wm==='svg'){
const nk=`${k}:${rl}:${sz}:${pol}`;
if(r.m!=='svg'||r.sk!==nk){rm(r.cv);r.cv=null;r.ctx=null;rm(r.sv);r.sv=null;const sv=sg.createStaticSubagentSvg(doc,k,rl||'self',sz,sg.PALETTE[pol]||sg.PALETTE.dark);r.w.appendChild(sv);r.sv=sv;r.sk=nk;r.m='svg';}
}else if(r.m!=='canvas'){
rm(r.sv);r.sv=null;r.sk='';
const cv=mk(doc,'canvas','ag-br-swarm-glyph-cv');r.w.appendChild(cv);r.cv=cv;r.ctx=typeof cv.getContext==='function'?cv.getContext('2d'):null;r.m='canvas';
}
}
let rdxAct=0,rdxTot=0;
if(cvs.length<=1){try{const rdx=mods.userProfile?.getSwarmLiveStats?.(doc);if(rdx&&typeof rdx==='object'){rdxAct=Number(rdx.activeCount)||(rdx.hasRunning?1:0);rdxTot=Math.max(Number(rdx.totalCount)||0,rdxAct);}}catch{}}
const effAct=Math.max(aCnt,rdxAct),tCnt=Math.max(ns.length,rdxTot),pTot=lTot,cntChg=effAct!==lAct||tCnt!==lTot;
lAct=effAct;lTot=tCnt;
if(cntChg&&glOnly&&vs.size>0){
const multi=cvs.length>1;
for(const[cv,mh]of vs.entries()){
if(!cv||cv.isConnected===false)continue;
let n=effAct;
if(multi){const pn=cv.closest?.(PN_SEL);if(pn){n=0;for(let i=0;i<pl.length;i+=1)if(pl[i][3]&&pn.contains?.(pl[i][0]))n+=1;}}
setSw(mh,n);
}
}
let pill=qs(doc,PILL_SEL);
const swEv=cntChg&&(tCnt>0||pTot>0||Boolean(pill));
if(swEv||(effAct>0&&(!pill||ga(pill,'data-standby')==='true'))){
if(swEv&&onSwFn)try{onSwFn(effAct,tCnt);}catch{}
try{mods.syncTopbarSwarmPill?.();}catch{}
pill=qs(doc,PILL_SEL);
}
if(pill){
const dot=qs(pill,'.ag-br-swarm-dot');
if(dot){
let cv=qs(dot,'canvas.ag-br-t1-cv');
if(!cv){cv=mk(doc,'canvas','ag-br-t1-cv',null,{[OW]:'1','aria-hidden':'true'});dot.appendChild(cv);sa(dot,'data-t1','1');}
const m=String(pill.textContent||'').match(/(\d+)/),act=ga(pill,'data-standby')==='true'?0:(m?Number(m[1]):1);
t1={cv,ctx:typeof cv.getContext==='function'?cv.getContext('2d'):null,act,sk:act>0?'':(t1&&t1.cv===cv?t1.sk:'')};
}
}else t1=null;
return{swarmChanged:swEv,activeSwarm:aCnt,totalSwarm:tCnt};
}
function paint(nowMs){
const sg=mods.swarmGlyphs;if(!sg)return;
if(nowMs>0)lastTs=nowMs;
const pal=sg.PALETTE[pol]||sg.PALETTE.dark,red=Boolean(susp||isSuspFn()),ts=nowMs*0.001;
for(const r of gls.values()){
if(r.m!=='canvas'||!r.ctx)continue;
const dpr=szCv(r.cv,r.sz);r.ctx.setTransform(dpr,0,0,dpr,0,0);r.ctx.clearRect(0,0,r.sz,r.sz);
if(r.k==='subagent')sg.drawSubagentGlyph(r.ctx,r.sz,r.rl||'self',r.run,ts,pal,red);
else sg.drawSwarmMember(r.ctx,r.sz,r.k,r.run,ts,pal,red);
}
if(t1?.ctx&&t1.cv?.isConnected!==false){
const sk=t1.act<=0?`${pol}:0`:'';if(sk&&t1.sk===sk)return;
const dpr=szCv(t1.cv,13);t1.ctx.setTransform(dpr,0,0,dpr,0,0);t1.ctx.clearRect(0,0,13,13);
sg.drawT1Matrix(t1.ctx,t1.act,ts,pal,red);t1.sk=sk;
}
}
function hasAct(){
if(t1&&t1.act>0)return true;
for(const r of gls.values())if(r.run)return true;
return false;
}
const stopRaf=()=>{if(rafId){root.cancelAnimationFrame?.(rafId);rafId=0;}};
function tick(now){
rafId=0;
if(dead||susp||isSuspFn()||doc?.hidden||!hasAct())return;
if(!lastPaint||now<lastPaint||now-lastPaint>=frameMin()){lastPaint=now;paint(now);}
if(typeof root.requestAnimationFrame==='function')rafId=root.requestAnimationFrame(tick);
}
function runRaf(){
const now=typeof root.performance?.now==='function'?root.performance.now():Date.now();
lastPaint=now;paint(now);
if(dead||susp||isSuspFn()||doc?.hidden||!hasAct()){stopRaf();return;}
if(!rafId&&typeof root.requestAnimationFrame==='function')rafId=root.requestAnimationFrame(tick);
}
const onVis=()=>{if(dead)return;if(doc?.hidden){clrClk();stopRaf();}else{updClk();armClk();runRaf();}};
const onFoc=()=>{if(!dead&&!doc?.hidden&&!susp&&!isSuspFn()&&hasAct()&&!rafId)runRaf();};
ev(doc,1,'visibilitychange',onVis);
ev(root,1,'focus',onFoc);
return{
sync(nPol,nSusp,opts){
if(dead)return;
const pPol=pol;pol=nPol==='light'?'light':'dark';
if(typeof nSusp==='boolean')susp=nSusp;
const home=ga(doc.documentElement,'data-ag-br-view')!=='workspace'&&qs(doc,'.agy-home');
const cvs=home?[]:Array.from(qa(doc,CV_SEL));
if(t1?.cv?.isConnected===false)t1=null;
if(opts?.headerOnly){syncMh(cvs,true);if(hasAct()&&!rafId&&!susp&&!isSuspFn()&&!doc?.hidden)runRaf();return;}
const gOnly=Boolean(opts?.glyphsOnly);
const polOnly=pPol!==pol&&vs.size>0&&cvs.length===vs.size&&cvs.every((c)=>vs.has(c));
if(!gOnly)syncMh(cvs,polOnly);
else if(opts?.turnLayout){for(let i=0;i<cvs.length;i+=1){const cv=cvs[i],vp=qs(cv,VP_S),r=vs.get(cv);if(r){if(!vp||(vp.contains&&!vp.contains(r.el)))unView(cv);else if(r.el.parentNode?.firstChild!==r.el)insMh(vp,r.el.parentNode,r.el);}syncTurnLayout(vp||cv,true);}syncAuxTurns();}
const res=syncGls(cvs,gOnly);
if(susp||isSuspFn()){stopRaf();paint(lastTs);}else runRaf();
return res;
},
syncTurns(){
if(dead)return;
for(const cv of qa(doc,`${CV_SEL},${AUX_CV_S}`)){const vp=qs(cv,VP_S);syncTurnLayout(vp||cv,true);}
},
setSuspended(flag){
susp=Boolean(flag);
if(susp){stopRaf();paint(lastTs);}
else if(!dead&&!doc?.hidden&&!isSuspFn())runRaf();
},
getDebugState:()=>{
let canvasGlyphCount=0,svgGlyphCount=0;
for(const r of gls.values()){if(r.m==='canvas')canvasGlyphCount+=1;else if(r.m==='svg')svgGlyphCount+=1;}
return{mounted:vs.size>0,viewCount:vs.size,clockMode:cMode,starterVisible:Array.from(vs.values()).some((v)=>v.sDk&&!v.sDk.hidden),glyphCount:gls.size,canvasGlyphCount,svgGlyphCount,rafActive:Boolean(rafId),cvTurnCount:cvTracked.size,cvActive,cvReady:nowT()>=cvReadyAt};
},
destroy(){
dead=true;clrClk();stopRaf();
ev(doc,0,'visibilitychange',onVis);
ev(root,0,'focus',onFoc);
ev(doc,0,'keydown',onCvEscapeKey,true);
ev(doc,0,'click',onCvEscapeClick,true);
ev(doc,0,'wheel',onWhl,{passive:true,capture:true});
cvClearAll();
for(const cv of Array.from(vs.keys()))unView(cv);
for(const[n,r]of Array.from(gls.entries())){clrA(r);rm(r.w);ra(n,GCA);ra(n,'data-ag-br-member-kind');ra(n,'data-ag-br-subagent-role');}
gls.clear();cGls.clear();cSeed=false;lCv=null;lAct=-1;lTot=-1;
if(t1?.cv){ra(t1.cv.parentNode,'data-t1');rm(t1.cv);}
t1=null;
for(const n of hNat)ra(n,HIA);
hNat.clear();
for(const n of qa(doc,`[${NM_A}]`))ra(n,NM_A);
},
};
}
mods.createSessionMastheadController = createSessionMastheadController;
})(typeof window !== 'undefined' ? window : globalThis);

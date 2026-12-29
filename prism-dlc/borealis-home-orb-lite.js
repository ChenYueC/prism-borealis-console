(function(r){
'use strict';
if(!r)return;
const mods=r.__agPrismBorealisModules||(r.__agPrismBorealisModules={});
if(mods.homeOrbLite)return;
const ST='static',V3='velvet3d',DK='dark',ORB_MODES=Object.freeze([V3,ST]),MK='borealis:v4:orb-mode',CS='data-ag-cs-',F=false,Y=true,np=()=>{},isF=(f)=>typeof f==='function';
const {cos,sin,min,max,pow,PI,round}=Math,TAU=PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,ok=(f)=>{try{return f();}catch{}};
const h2r=(h)=>{const n=parseInt(String(h||'3b63d6').replace('#',''),16);return[(n>>16)&255,(n>>8)&255,n&255];};
const r2c=(c)=>`rgb(${round(c[0])},${round(c[1])},${round(c[2])})`,lrp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const nOm=(v)=>v===ST||v==='liquid2d'?ST:V3,nSk=(v)=>/^(classic|aurora|mint_sky|amber_gold)$/.test(v)?v:'classic';
const nSt=(v)=>v==='lilac'||v==='lilac_mint'?'lilac':v==='mint'||v==='porcelain'?'mint':v==='midnight'||v==='deep_night'?'midnight':'terracotta';
const rOm=()=>nOm(ok(()=>r.localStorage?.getItem?.(MK))),wOm=(m)=>{const x=nOm(m);ok(()=>r.localStorage?.setItem?.(MK,x));return x;};
const P={classic:{b:'3b63d6',dm:'5d8bff'},aurora:{b:'5d4cd9',l:'4c3ac4',dm:'8b6ef7'},mint_sky:{b:'0f8e9d',m:'0d7c8c',lm:'0d7c8c',dm:'30cfc8'},amber_gold:{b:'f4c446',t:'f5c84b'}};
const SH={lt:[168,72,42,.18],ll:[61,36,138,.2],lm:[12,87,77,.19],ln:[23,69,122,.19],dt:[156,62,34,.24],dl:[42,20,107,.28],dm:[7,66,58,.26],dn:[7,22,74,.38]};
const rCol=(sk,st,pl)=>{const s=P[nSk(sk)]||P.classic,k=nSt(st),pk=(pl===DK?'d':'l')+(k==='midnight'?'m':'');return h2r(s[pk]||s[k[0]]||s.b);};
const rSh=(st,pl)=>{const k=nSt(st);return SH[(pl===DK?'d':'l')+(k==='midnight'?'n':k[0])]||SH.lt;};
const bPts=(R,t,rip,rp)=>{
const p=[],ph=t*.9,k2=.06*sin(ph),k3=.054*sin(ph*.72+1.25),k4=.036*(.5+.5*cos(ph*.55-.75));
for(let i=0;i<64;i++){const a=i/64*TAU,rr=R*(1+k2*cos(2*a-ph*.42)+k3*cos(3*a+ph*.34)+k4*cos(4*a-ph*.24)+(rip>.005?.044*rip*cos(3*a-rp):0));p.push([cos(a)*rr,sin(a)*rr]);}
return p;
};
const trc=(x,p)=>{
const n=p.length;x.beginPath();
for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n];if(!i)x.moveTo(b[0],b[1]);x.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]);}
x.closePath();
};
function createLiteOrbHost(opts){
const o=opts||{},cv=o.orbCanvas;if(!cv)return null;
const doc=cv.ownerDocument||r.document,hm=doc?.documentElement,x=cv.getContext('2d',{alpha:Y});if(!x)return null;
cv._brLite=1;
const dpr0=()=>min(Number(r.devicePixelRatio)||1,2),gaH=(k)=>hm?.getAttribute?.(k)||'';
let sk=nSk(o.initialSkin),st=nSt(o.studioId),pl=o.polarity===DK||(o.initialBgHex&&parseInt(String(o.initialBgHex).slice(1,3),16)<48)?DK:'light';
let sp=!!o.initialSuspended,rd=!!o.initialReducedMotion,dd=F,rdy=F,raf=0,dr=0,lTs=0,lDr=0,cw=0,ch=0,dpr=dpr0();
let cC=rCol(sk,st,pl),fC=[...cC],tC=[...cC],cT=1,ai='idle',nT=0,by=0,sq=0,sqV=0,rip=0,rPh=0;
const rAF=(fn)=>isF(r.requestAnimationFrame)?r.requestAnimationFrame(fn):0,sRaf=()=>{if(raf){r.cancelAnimationFrame?.(raf);raf=0;lTs=0;}};
const isFrz=()=>{const pm=gaH(CS+'perf-mode');return dd||sp||rd||!!doc?.hidden||gaH(CS+'win-blur')==='1'||pm==='performance'||pm==='eco';};
const wk=()=>{if(!dd&&!sp){if(isFrz())sRaf();else if(!raf){lTs=0;raf=rAF(tick);}}};
const up=(w,h,d)=>{const W=round(w*d),H=round(h*d);if(w!==cw||h!==ch||d!==dpr||cv.width!==W||cv.height!==H){cw=w;ch=h;dpr=d;cv.width=W;cv.height=H;}};
const sz=(b0)=>{const b=b0?.width>0?b0:cv.getBoundingClientRect?.();up(max(72,round(b?.width||cv.clientWidth||148)),max(72,round(b?.height||cv.clientHeight||148)),dpr0());};
const aCol=(inst,bnc)=>{const nx=rCol(sk,st,pl);if(inst||rd||sp){cC=[...nx];fC=[...nx];tC=[...nx];cT=1;pnt();}else{fC=[...cC];tC=nx;cT=0;if(bnc){sqV+=2;rip=max(rip,.65);}wk();}};
const bump=(s,rp)=>isFrz()?F:(rip=max(rip,rp||1),sqV+=s||-2.6,wk(),Y);
const sv=(dx,dy,sx,sy,c,p)=>{x.save();x.translate(dx,dy);x.scale(sx,sy);x.fillStyle=c;trc(x,p);x.fill();x.restore();};
const pnt=()=>{
if(dd)return;if(!cw||!ch)sz();else up(cw,ch,dpr0());
const w=cw,h=ch,R=min(w,h)*.348,sh=rSh(st,pl),x0=w*.5,y0=h*.5+by*R,q=cl(sq,-.2,.2),sx=1-q*.68,sy=1+q*.74,pts=bPts(R,nT,rip,rPh),rgb=`rgba(${sh[0]},${sh[1]},${sh[2]},`;
x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,w,h);
for(const[sc,wt]of[[1.105,.18],[1.068,.24],[1.032,.28],[.996,.3]])sv(x0+R*.105,y0+R*.132,sx*sc,sy*sc,rgb+(sh[3]*wt).toFixed(3)+')',pts);
sv(x0,y0,sx,sy,r2c(cC),pts);dr+=1;
};
function tick(ts){
raf=0;if(dd||isFrz())return;if(lDr&&(ts-lDr)<42){raf=rAF(tick);return;}
const dt=lTs?cl((ts-lTs)/1000,.001,.06):.042;lTs=ts;lDr=ts;nT+=dt;
if(cT<1){cT=min(1,cT+dt/.34);cC=lrp(fC,tC,1-pow(1-cT,3));}
if(rip>0){rip=max(0,rip-dt*.9);rPh+=dt*5.2;}
sqV+=(-145*sq-13*sqV)*dt;sq+=sqV*dt;by=sin(nT*.9)*.014;pnt();if(!isFrz())raf=rAF(tick);
}
const ls=[],onL=(t,e,fn,op)=>{if(t?.addEventListener){t.addEventListener(e,fn,op);ls.push([t,e,fn,op]);}};
onL(cv,'pointerdown',()=>bump(-2.6,1),{passive:Y});onL(doc,'visibilitychange',()=>isFrz()?sRaf():(pnt(),wk()),F);
let ro=null,mo=null;
if(isF(r.ResizeObserver)){ro=new r.ResizeObserver((e)=>{if(!dd){sz(e?.[0]?.contentRect);pnt();}});ok(()=>ro.observe(cv));}
if(isF(r.MutationObserver)&&hm){mo=new r.MutationObserver(()=>isFrz()?sRaf():wk());ok(()=>mo.observe(hm,{attributes:Y,attributeFilter:[CS+'win-blur',CS+'perf-mode']}));}
rdy=Y;pnt();if(!isFrz())wk();
const api={
setSkin(s,op){const nx=nSk(s),chg=nx!==sk;sk=nx;aCol(!!op?.instant,chg&&op?.fx!==F);if(chg)ok(()=>o.onSkinChange?.(sk));return sk;},
getSkin:()=>sk,setRimTint:np,setWhipTintRgb:np,setExternalLookTarget:np,setExpression:np,triggerTypingBeat:np,glanceAt:np,
setBgHex(h,inst){const c=h2r(h),p=(c[0]*.299+c[1]*.587+c[2]*.114)<110?DK:'light';if(p!==pl){pl=p;aCol(!!inst,F);}},
setStudio(s,p,inst){const ns=nSt(s),q=p===DK?DK:'light';if(ns!==st||q!==pl){st=ns;pl=q;aCol(!!inst,!inst);}},
setAiMode(m){ai=m==='wake'||m==='thinking'?m:'idle';},triggerWhip:()=>bump(-2.4,1),triggerPropBump:()=>bump(-2.2,.8),playAction:()=>bump(-2,.7),
resetOrientation(){by=sq=sqV=rip=0;pnt();},setMode:()=>ST,getMode:()=>ST,
setSuspended(f){const q=!!f;if(q!==sp){sp=q;sp?sRaf():(pnt(),wk());}},setReducedMotion(f){const q=!!f;if(q!==rd){rd=q;rd?(sRaf(),pnt()):wk();}},
isSuspended:()=>sp,isReady:()=>rdy,getDrawCount:()=>dr,paintNow:pnt,
getSnapshot:()=>({glError:0,mode:ST,skinId:sk,aiMode:ai,expression:'neutral',drawCount:dr}),
destroy(){if(dd)return;dd=Y;rdy=F;sRaf();ok(()=>ro?.disconnect?.());ok(()=>mo?.disconnect?.());ro=mo=null;for(const[t,e,fn,op]of ls)ok(()=>t?.removeEventListener?.(e,fn,op));ls.length=0;ok(()=>x.clearRect(0,0,cv.width,cv.height));delete cv._brLite;}
};
ok(()=>o.onReady?.(api));return api;
}
mods.homeOrbLite={createLiteOrbHost,normalizeOrbMode:nOm,readSavedOrbMode:rOm,writeSavedOrbMode:wOm,ORB_MODES};
})(typeof window!=='undefined'?window:globalThis);

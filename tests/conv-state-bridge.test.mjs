import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { readDlcGroup } from './dlc-group-reader.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const UP_PATH = path.resolve(ROOT_DIR, 'prism-dlc', 'borealis-user-profile.js');
const IS_PATH = path.resolve(ROOT_DIR, 'prism-dlc', 'borealis-icons-status.js');
const TEST_PATH = __filename;
const UP_CODE = readDlcGroup('borealis-user-profile.js');
const IS_CODE = readDlcGroup('borealis-icons-status.js');

function splitTopLevel(str,d){const o=[];let dp=0,q='',c='';for(let i=0;i<str.length;i++){const ch=str[i];if(q){c+=ch;if(ch===q&&str[i-1]!=='\\')q='';continue;}if(ch==='"'||ch==="'"){q=ch;c+=ch;continue;}if(ch==='('||ch==='[')dp++;else if(ch===')'||ch===']')dp=Math.max(0,dp-1);if(ch===d&&!dp){if(c.trim())o.push(c.trim());c='';continue;}c+=ch;}if(c.trim())o.push(c.trim());return o;}
function matchCompound(el,raw){if(!el||el.nodeType!==1)return false;const s=raw.trim();if(!s)return false;if(s==='*')return true;let i=0;while(i<s.length){const ch=s[i];if(ch==='#'){const m=s.slice(i+1).match(/^[A-Za-z0-9_-]+/);if(!m||el.id!==m[0])return false;i+=1+m[0].length;}else if(ch==='.'){const m=s.slice(i+1).match(/^[A-Za-z0-9_-]+/);if(!m||!el.classList.contains(m[0]))return false;i+=1+m[0].length;}else if(ch==='['){const end=s.indexOf(']',i+1);if(end<0)return false;const m=s.slice(i+1,end).trim().match(/^([^\s=*^$|~]+)(?:\s*(\*=|\^=|\$=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))(?:\s+([iI]))?)?$/);if(!m)return false;const av=el.getAttribute(m[1]);if(av===null)return false;if(m[2]){const e=m[3]??m[4]??m[5]??'',a=m[6]?av.toLowerCase():av,b=m[6]?e.toLowerCase():e;if((m[2]==='='&&a!==b)||(m[2]==='*='&&!a.includes(b))||(m[2]==='^='&&!a.startsWith(b))||(m[2]==='$='&&!a.endsWith(b)))return false;}i=end+1;}else if(ch===':'){const m=s.slice(i+1).match(/^([a-z-]+)\(/i);if(!m)return false;const nm=m[1].toLowerCase();let p=i+1+m[0].length,dp=1;while(p<s.length&&dp>0){if(s[p]==='(')dp++;else if(s[p]===')')dp--;p++;}const arg=s.slice(i+1+m[0].length,p-1);if((nm==='not'&&matchesSelector(el,arg))||(nm==='is'&&!matchesSelector(el,arg)))return false;i=p;}else{const m=s.slice(i).match(/^[A-Za-z0-9_-]+/);if(!m||el.tagName.toLowerCase()!==m[0].toLowerCase())return false;i+=m[0].length;}}return true;}
function tokenizeComb(sel){const t=[];let dp=0,q='',c='';for(let i=0;i<sel.length;i++){const ch=sel[i];if(q){c+=ch;if(ch===q&&sel[i-1]!=='\\')q='';continue;}if(ch==='"'||ch==="'"){q=ch;c+=ch;continue;}if(ch==='('||ch==='[')dp++;else if(ch===')'||ch===']')dp=Math.max(0,dp-1);if(!dp&&ch==='>'){if(c.trim())t.push(c.trim());t.push('>');c='';continue;}if(!dp&&/\s/.test(ch)){if(c.trim())t.push(c.trim());c='';continue;}c+=ch;}if(c.trim())t.push(c.trim());return t;}
function matchChain(el,t,idx){if(!matchCompound(el,t[idx]))return false;if(!idx)return true;if(t[idx-1]==='>')return!!(el.parentElement&&matchChain(el.parentElement,t,idx-2));for(let c=el.parentElement;c;c=c.parentElement)if(matchChain(c,t,idx-1))return true;return false;}
function matchesSelector(el,sel){if(!el||el.nodeType!==1||!sel)return false;for(const br of splitTopLevel(sel,',')){const t=tokenizeComb(br);if(t.length&&matchChain(el,t,t.length-1))return true;}return false;}
const createMemoryStorage=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()};};

function createEnv(initialState={},opts={}){
class FakeStyle{constructor(){this._p=new Map();}setProperty(k,v,p){this._p.set(k,{value:String(v),priority:p||''});}removeProperty(k){const p=this._p.get(k);this._p.delete(k);return p?p.value:'';}getPropertyValue(k){return this._p.get(k)?.value||'';}getPropertyPriority(k){return this._p.get(k)?.priority||'';}get display(){return this.getPropertyValue('display');}set display(v){if(v===''||v==null)this.removeProperty('display');else this.setProperty('display',v,'');}get visibility(){return this.getPropertyValue('visibility');}set visibility(v){if(v===''||v==null)this.removeProperty('visibility');else this.setProperty('visibility',v,'');}}
class FakeEl{constructor(tag){this.nodeType=1;this.tagName=String(tag||'div').toUpperCase();this.id='';this._c='';this.attrs=new Map();this.children=[];this.parentNode=this.parentElement=null;this.hidden=false;this._t='';this.style=new FakeStyle();}
get className(){return this._c;}set className(v){this._c=String(v||'');this.attrs.set('class',this._c);}
get classList(){const s=this;return{contains:c=>s._c.split(/\s+/).filter(Boolean).includes(c),add:(...cs)=>{const t=new Set(s._c.split(/\s+/).filter(Boolean));for(const c of cs)t.add(c);s.className=[...t].join(' ');},remove:(...cs)=>{const d=new Set(cs);s.className=s._c.split(/\s+/).filter(c=>c&&!d.has(c)).join(' ');}};}
get firstChild(){return this.children[0]||null;}get firstElementChild(){return this.children[0]||null;}get lastElementChild(){return this.children[this.children.length-1]||null;}
get isConnected(){for(let c=this;c;c=c.parentNode)if(c===document.documentElement)return true;return false;}
get textContent(){return this.children.length?this._t+this.children.map(c=>c.textContent).join(''):this._t;}set textContent(v){this.children=[];this._t=String(v??'');}
setAttribute(k,v){const s=String(v);if(k==='id')this.id=s;if(k==='class')this._c=s;this.attrs.set(k,s);}getAttribute(k){return k==='id'?(this.id||null):(this.attrs.has(k)?this.attrs.get(k):null);}hasAttribute(k){return this.getAttribute(k)!==null;}removeAttribute(k){if(k==='id')this.id='';if(k==='class')this._c='';this.attrs.delete(k);}
appendChild(ch){if(!ch)return ch;ch.remove();ch.parentNode=ch.parentElement=this;this.children.push(ch);return ch;}insertBefore(ch,ref){if(!ref)return this.appendChild(ch);const i=this.children.indexOf(ref);if(i<0)return this.appendChild(ch);ch.remove();ch.parentNode=ch.parentElement=this;this.children.splice(i,0,ch);return ch;}
remove(){if(!this.parentNode)return;const p=this.parentNode,i=p.children.indexOf(this);if(i>=0)p.children.splice(i,1);this.parentNode=this.parentElement=null;}contains(o){for(let c=o;c;c=c.parentNode)if(c===this)return true;return false;}
matches(sel){return matchesSelector(this,sel);}closest(sel){for(let c=this;c;c=c.parentElement)if(matchesSelector(c,sel))return c;return null;}
querySelector(sel){for(const c of this.children){if(matchesSelector(c,sel))return c;const d=c.querySelector(sel);if(d)return d;}return null;}querySelectorAll(sel){const o=[];for(const c of this.children){if(matchesSelector(c,sel))o.push(c);o.push(...c.querySelectorAll(sel));}return o;}
getBoundingClientRect(){return{left:0,top:0,right:200,bottom:34,width:200,height:34};}addEventListener(){}removeEventListener(){}}
let state=initialState,lastEngine=null,timerSeq=1;const storeSubs=new Set(),listeners=new Map(),docListeners=new Map(),observers=[],timers=[],settleCalls=[];
const emit=(m,ev)=>{const s=m.get(ev.type);if(s)for(const fn of[...s])fn(ev);},addL=(m,ev,fn)=>{if(!m.has(ev))m.set(ev,new Set());m.get(ev).add(fn);};
const store={getState:()=>state,subscribe:fn=>{storeSubs.add(fn);return()=>storeSubs.delete(fn);},setState:n=>{state=n;for(const fn of[...storeSubs])fn();},dispatch:()=>{}};
const document={documentElement:new FakeEl('html'),head:new FakeEl('head'),body:new FakeEl('body'),createElement:t=>new FakeEl(t),createElementNS:(_,t)=>new FakeEl(t),getElementById:id=>document.documentElement.querySelector(`#${id}`),querySelector:s=>document.documentElement.querySelector(s),querySelectorAll:s=>document.documentElement.querySelectorAll(s),addEventListener:(e,f)=>addL(docListeners,e,f),removeEventListener:(e,f)=>docListeners.get(e)?.delete(f),dispatchEvent:ev=>emit(docListeners,ev)};
document.documentElement.lang='zh-CN';document.documentElement.appendChild(document.head);document.documentElement.appendChild(document.body);
const list=document.createElement('div');list.setAttribute('data-testid','conversation-list-sidebar');list.__reactFiber$1={memoizedProps:{store},return:null};document.body.appendChild(list);
class FakeEngine{constructor(o={}){this.entries=new Map();this.opts=o;lastEngine=this;}registerThread(t,el,st='idle'){el.setAttribute('data-state',st);this.entries.set(t,{slotEl:el,state:st});}getThreadState(t){return this.entries.get(t)?.state||'idle';}setThreadState(t,st){const e=this.entries.get(t);if(e){e.state=st;e.slotEl?.setAttribute('data-state',st);}}beginSettle(t,f){settleCalls.push({tid:t,from:f});this.setThreadState(t,'settling');}finishSettle(t){this.opts.onSettleComplete?.(t);}unregisterThread(t){this.entries.delete(t);}refreshReducedMotion(){}setTheme(){}isRafActive(){return false;}destroy(){this.entries.clear();}}
class FakeMO{constructor(cb){this.cb=cb;this.target=this.opts=null;observers.push(this);}observe(t,o){this.target=t;this.opts=o;}disconnect(){this.disconnected=true;}fire(r){if(!this.disconnected)this.cb(r,this);}}
const sessionStorage=opts.sessionStorage||createMemoryStorage();
const win={document,innerWidth:1280,innerHeight:800,location:{pathname:opts.pathname||'/'},sessionStorage,setTimeout:opts.captureTimers?(fn,ms)=>{const id=timerSeq++;timers.push({id,fn,ms,cleared:false});return id;}:undefined,clearTimeout:id=>{const t=timers.find(x=>x.id===id);if(t)t.cleared=true;},MutationObserver:opts.captureMO?FakeMO:undefined,addEventListener:(e,f)=>addL(listeners,e,f),removeEventListener:(e,f)=>listeners.get(e)?.delete(f),dispatchEvent:ev=>emit(listeners,ev),CustomEvent:class CustomEvent{constructor(t,i={}){this.type=t;this.detail=i.detail;}},__agPrismBorealisKitEngine:{SidebarStatusEngine:FakeEngine}};
win.window=win.globalThis=win;if(opts.bridge)win.__agPrismConvStateBridge=opts.bridge;
const ctx=vm.createContext(win);vm.runInContext(UP_CODE,ctx,{filename:'borealis-user-profile.js'});if(opts.withIcons!==false)vm.runInContext(IS_CODE,ctx,{filename:'borealis-icons-status.js'});
const mkEl=(tag,attrs={},text='')=>{const el=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='class')el.className=v;else el.setAttribute(k,v);}if(text)el.textContent=text;return el;};
return{win,document,list,store,sessionStorage,listeners,docListeners,observers,timers,settleCalls,mkEl,getEngine:()=>lastEngine,mods:win.__agPrismBorealisModules,up:win.__agPrismBorealisModules.userProfile};}

test('bridge.resolve takes strict priority across all 8 states and falls back if bridge returns null or throws', () => {
  const cases = [
    ['approval', { waiting: true, waitingKind: 'approval', status: 'waiting' }],
    ['question', { waiting: true, waitingKind: 'question', status: 'waiting' }],
    ['takeover', { waiting: true, waitingKind: 'takeover', status: 'waiting' }],
    ['error', { waiting: false, waitingKind: null, hasError: true, status: 'error' }],
    ['running', { waiting: false, waitingKind: null, isWorking: true, status: 'running' }],
    ['task', { waiting: false, waitingKind: null, background: true, status: 'background' }],
    ['unread', { waiting: false, waitingKind: null, unread: true, status: 'idle' }],
    ['idle', { waiting: false, waitingKind: null, isWorking: false, background: false, unread: false, status: 'idle' }],
  ];
  const calls = [];
  const env = createEnv({
    trajectorySummaries: {
      summaries: { c1: { status: 2, waitingSteps: [], hasError: false, isUnread: false } },
      indexes: { active: { c1: true } },
    },
  }, {
    withIcons: false,
    bridge: {
      __v: 1,
      resolve(cid, sum, rowEl) {
        calls.push({ cid, sum, rowEl });
        if (cid === 'throw-id') throw new Error('boom');
        if (cid === 'null-id') return null;
        return { state: cid, toolName: `tool-${cid}` };
      },
    },
  });
  const rowEl = env.mkEl('div', { 'data-cascade-id': 'c1' });
  for (const [st, exp] of cases) {
    const res = env.mods.resolveCascadeStatus(st, env.document, rowEl);
    assert.equal(res.source, 'bridge', `state=${st} must come from bridge`);
    assert.equal(res.state, st);
    assert.equal(res.waiting, exp.waiting);
    assert.equal(res.waitingKind, exp.waitingKind);
    assert.equal(res.status, exp.status);
    if (exp.hasError !== undefined) assert.equal(res.hasError, exp.hasError);
    if (exp.isWorking !== undefined) assert.equal(res.isWorking, exp.isWorking);
    if (exp.background !== undefined) assert.equal(res.background, exp.background);
    if (exp.unread !== undefined) assert.equal(res.unread, exp.unread);
  }
  assert.equal(calls[0].rowEl, rowEl);

  env.store.setState({
    trajectorySummaries: {
      summaries: {
        'null-id': { status: 'CASCADE_RUN_STATUS_RUNNING' },
        'throw-id': { status: 2 },
      },
      indexes: {},
    },
  });
  const rNull = env.mods.resolveCascadeStatus('null-id', env.document);
  assert.equal(rNull.source, 'fallback');
  assert.equal(rNull.isWorking, true);
  const rThrow = env.mods.resolveCascadeStatus('throw-id', env.document);
  assert.equal(rThrow.source, 'fallback');
  assert.equal(rThrow.isWorking, true);
});

test('standalone enum normalization: string enums work and CANCELING (3) is never isWorking or error', () => {
  const env = createEnv({
    conversation: { convoState: { cascadeId: 'active-open' } },
    trajectorySummaries: {
      summaries: {
        's-run': { status: 'CASCADE_RUN_STATUS_RUNNING' },
        's-busy': { status: 'CASCADE_RUN_STATUS_BUSY' },
        's-cancel-str': { status: 'CASCADE_RUN_STATUS_CANCELING' },
        's-cancel-num': { status: 3 },
        's-term-err': { status: 1, latestExecutorTerminationReason: 1 },
        's-term-err-str': { status: 1, latestExecutorTerminationReason: 'EXECUTOR_TERMINATION_REASON_ERROR' },
        's-term-cancel': { status: 1, latestExecutorTerminationReason: 2 },
        's-unread-has': { status: 1, hasUnread: true },
        's-unread-ann': { status: 1, annotations: { markedAsUnread: true } },
        's-unread-ts': { status: 1, lastModifiedTime: 2000, annotations: { lastUserViewTime: 1000 } },
        'active-open': { status: 1, hasUnread: true, annotations: { markedAsUnread: true } },
        's-bg-run': { status: 'CASCADE_RUN_STATUS_RUNNING', backgroundTaskCount: 2 },
      },
      indexes: {},
    },
  }, { withIcons: false });

  assert.equal(env.mods.resolveCascadeStatus('s-run', env.document).isWorking, true);
  assert.equal(env.mods.resolveCascadeStatus('s-busy', env.document).isWorking, true);
  for (const id of ['s-cancel-str', 's-cancel-num']) {
    const r = env.mods.resolveCascadeStatus(id, env.document);
    assert.equal(r.rawStatus, 3);
    assert.equal(r.isWorking, false, `${id} CANCELING must not be isWorking`);
    assert.equal(r.hasError, false, `${id} CANCELING must not be hasError`);
    assert.equal(r.status, 'idle');
  }
  assert.equal(env.mods.resolveCascadeStatus('s-term-err', env.document).hasError, true);
  assert.equal(env.mods.resolveCascadeStatus('s-term-err-str', env.document).hasError, true);
  assert.equal(env.mods.resolveCascadeStatus('s-term-cancel', env.document).hasError, false);
  assert.equal(env.mods.resolveCascadeStatus('s-unread-has', env.document).unread, true);
  assert.equal(env.mods.resolveCascadeStatus('s-unread-ann', env.document).unread, true);
  assert.equal(env.mods.resolveCascadeStatus('s-unread-ts', env.document).unread, true);
  assert.equal(env.mods.resolveCascadeStatus('active-open', env.document).unread, false);
  assert.equal(env.up.isBgOnlySummary({ status: 'CASCADE_RUN_STATUS_RUNNING', backgroundTaskCount: 2 }), false);
});

test('all 18 RequestedInteraction cases classify into question / takeover / approval', () => {
  const env = createEnv({}, { withIcons: false });
  const c = env.up.classifyInteractionCase;
  assert.equal(c({ requestedInteraction: { interaction: { case: 'askQuestion' } } }).waitingKind, 'question');
  assert.equal(c({ toolName: 'ask_question' }).waitingKind, 'question');
  assert.equal(c({ toolName: 'ask_user_question' }).waitingKind, 'question');
  assert.equal(c({ toolName: 'request_user_input' }).waitingKind, 'question');

  for (const tk of ['openBrowserUrl', 'executeBrowserJavascript', 'captureBrowserScreenshot', 'clickBrowserPixel', 'browserAction', 'openBrowserSetup', 'confirmBrowserSetup']) {
    assert.equal(c({ requestedInteraction: { interaction: { case: tk } } }).waitingKind, 'takeover', tk);
  }
  assert.equal(c({ requestedInteraction: { interaction: { case: 'permission', value: { resource: { action: 'custom', target: 'computer_confirm:click' } } } } }).waitingKind, 'takeover');

  for (const ap of ['permission', 'filePermission', 'approvalInteraction', 'elicitation', 'mcp', 'deploy', 'runCommand', 'runExtensionCode', 'sendCommandInput', 'readUrlContent', 'unknownFutureCase']) {
    assert.equal(c({ requestedInteraction: { interaction: { case: ap } } }).waitingKind, 'approval', ap);
  }
});

test('byParent subagent waiting bubbles with priority takeover > question > approval', () => {
  const env = createEnv({
    trajectorySummaries: {
      summaries: {
        parentA: { status: 1, waitingSteps: [] },
        parentB: { status: 1, waitingSteps: [] },
        childAppr: { status: 2, waitingSteps: [{ requestedInteraction: { interaction: { case: 'runCommand' } } }] },
        childQues: { status: 2, waitingSteps: [{ requestedInteraction: { interaction: { case: 'askQuestion' } } }] },
        childTake: { status: 2, waitingSteps: [{ requestedInteraction: { interaction: { case: 'openBrowserUrl' } } }] },
        childRun: { status: 'CASCADE_RUN_STATUS_RUNNING' },
      },
      indexes: {
        byParent: {
          parentA: ['childAppr', 'childQues', 'childTake'],
          parentB: new Set(['childAppr', 'childQues', 'childRun']),
        },
      },
    },
  }, { withIcons: false });

  const rA = env.mods.resolveCascadeStatus('parentA', env.document);
  assert.equal(rA.waiting, true);
  assert.equal(rA.waitingKind, 'takeover');
  assert.equal(rA.isWorking, false);

  const rB = env.mods.resolveCascadeStatus('parentB', env.document);
  assert.equal(rB.waiting, true);
  assert.equal(rB.waitingKind, 'question');
  assert.equal(rB.hasRunningSubagents, true);
  assert.equal(rB.isWorking, false);
});

test('standalone Fiber steps + DOM cards + sessionStorage 96-cap cache suppress fake cloud status=2 spinner and invalidate on fingerprint change', () => {
  const storage = createMemoryStorage();
  const env = createEnv({
    trajectorySummaries: {
      summaries: {
        'cloud-wait': { status: 2, waitingSteps: [], lastModifiedTime: '100:0', lastUserInputTime: '90:0' },
        'cloud-err': { status: 1, waitingSteps: [] },
      },
      indexes: {},
    },
  }, { withIcons: false, sessionStorage: storage });

  const view = env.mkEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': 'cloud-wait' });
  view.__reactFiber$1 = {
    memoizedProps: {
      steps: [
        { type: 'USER_INPUT' },
        { status: 'CORTEX_STEP_STATUS_WAITING', requestedInteraction: { interaction: { case: 'askQuestion' } } },
      ],
    },
    return: null,
  };
  env.document.body.appendChild(view);

  let r = env.mods.resolveCascadeStatus('cloud-wait', env.document);
  assert.equal(r.waiting, true);
  assert.equal(r.waitingKind, 'question');
  assert.equal(r.isWorking, false, 'waiting from Fiber must suppress fake cloud status=2 spinner');

  // Leave conversation view: cache must still keep waiting and suppress fake cloud status=2
  view.remove();
  r = env.mods.resolveCascadeStatus('cloud-wait', env.document);
  assert.equal(r.waiting, true);
  assert.equal(r.waitingKind, 'question');
  assert.equal(r.isWorking, false);

  // Advance lastUserInputTime fingerprint -> cache cleared -> status=2 running resumes
  env.store.setState({
    trajectorySummaries: {
      summaries: { 'cloud-wait': { status: 2, waitingSteps: [], lastModifiedTime: '200:0', lastUserInputTime: '150:0' } },
      indexes: {},
    },
  });
  r = env.mods.resolveCascadeStatus('cloud-wait', env.document);
  assert.equal(r.waiting, false);
  assert.equal(r.isWorking, true);

  // Verify DOM active cards: readonly ask-question icon ignored; takeover card wins
  const view2 = env.mkEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': 'cloud-err' });
  const roWrap = env.mkEl('div', { 'data-testid': 'ask-question-entry-readonly' });
  roWrap.appendChild(env.mkEl('span', { 'data-testid': 'ask-question-header-icon' }));
  view2.appendChild(roWrap);
  env.document.body.appendChild(view2);
  env.up.resetConvStateCache();
  assert.equal(env.mods.resolveCascadeStatus('cloud-err', env.document).waiting, false);

  view2.appendChild(env.mkEl('div', { 'data-testid': 'interaction-takeover-card' }));
  env.up.resetConvStateCache();
  assert.equal(env.mods.resolveCascadeStatus('cloud-err', env.document).waitingKind, 'takeover');

  // Verify sessionStorage 96-entry LRU cap
  const bigStore = createMemoryStorage();
  const seed = [];
  for (let i = 0; i < 105; i += 1) seed.push({ cid: `c-${i}`, state: 'approval', waitingKind: 'approval', modKey: '1', userKey: '1', observedAt: i });
  bigStore.setItem('ag-br:conv-state-cache.v1', JSON.stringify(seed));
  const envCap = createEnv({
    trajectorySummaries: { summaries: { 'c-0': { status: 1 }, 'c-9': { status: 1 }, 'c-104': { status: 1 }, 'bi-1': { status: 1, lastModifiedTime: { seconds: 1798249880n, nanos: 1000000 }, lastUserInputTime: { seconds: 1798248728n, nanos: 0 }, annotations: { lastUserViewTime: { seconds: 1798249000n, nanos: 0 } } } }, indexes: {} },
  }, { withIcons: false, sessionStorage: bigStore });
  assert.equal(envCap.mods.resolveCascadeStatus('bi-1', envCap.document).unread, true, 'BigInt Timestamp must never throw');
  assert.equal(envCap.mods.resolveCascadeStatus('c-0', envCap.document).waiting, false, 'oldest evicted past 96');
  assert.equal(envCap.mods.resolveCascadeStatus('c-9', envCap.document).waiting, true, 'entry #9 retained in latest 96');
  assert.equal(envCap.mods.resolveCascadeStatus('c-104', envCap.document).waiting, true, 'newest retained');
});

test('icons-status prioritizes data-ag-conv-state and NEVER overwrites cloud pending approval to done-unread or idle', () => {
  const env = createEnv({
    trajectorySummaries: {
      summaries: {
        'cloud-appr-dot': { status: 2, waitingSteps: [] },
        'cloud-appr-cnt': { status: 2, waitingSteps: [] },
        'cloud-amber': { status: 2, waitingSteps: [] },
        'cloud-err': { status: 1, waitingSteps: [] },
        'attr-takeover': { status: 1, waitingSteps: [] },
        'attr-q': { status: 1, waitingSteps: [] },
        'attr-run': { status: 1, waitingSteps: [] },
        'attr-task': { status: 1, waitingSteps: [] },
        'attr-unr': { status: 1, waitingSteps: [] },
        'attr-unr-sel': { status: 1, waitingSteps: [] },
      },
      indexes: {},
    },
  });
  const mkRow = (id, attrs = {}) => {
    const r = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': id, ...attrs });
    env.list.appendChild(r);
    return r;
  };
  const rDot = mkRow('cloud-appr-dot');
  const rCnt = mkRow('cloud-appr-cnt');
  const rAmb = mkRow('cloud-amber');
  const rErr = mkRow('cloud-err');
  const rTake = mkRow('attr-takeover', { 'data-ag-conv-state': 'takeover' });
  const rQ = mkRow('attr-q', { 'data-ag-conv-state': 'question' });
  const rRun = mkRow('attr-run', { 'data-ag-conv-state': 'running' });
  const rTask = mkRow('attr-task', { 'data-ag-conv-state': 'task' });
  const rUnr = mkRow('attr-unr', { 'data-ag-conv-state': 'unread' });
  const rUnrSel = mkRow('attr-unr-sel', { 'data-ag-conv-state': 'unread', 'data-selected': 'true' });

  const ctrl = env.mods.createIconsStatusController(env.document, {});
  ctrl.sync('dark', false);
  const badgeOf = (r) => r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state') || 'idle';
  assert.equal(badgeOf(rDot), 'thinking');
  assert.equal(badgeOf(rCnt), 'thinking');
  assert.equal(badgeOf(rAmb), 'thinking');
  assert.equal(badgeOf(rTake), 'approval');
  assert.equal(badgeOf(rQ), 'question');
  assert.equal(badgeOf(rRun), 'thinking');
  assert.equal(badgeOf(rTask), 'task');
  assert.equal(badgeOf(rUnr), 'done-unread');
  assert.equal(badgeOf(rUnrSel), 'idle');

  // Cloud flips summary to IDLE with waitingSteps: [] while DOM shows native attention signals
  rDot.appendChild(env.mkEl('span', { 'data-testid': 'attention-dot' }));
  rCnt.appendChild(env.mkEl('span', { 'data-testid': 'attention-count' }, '1'));
  rAmb.appendChild(env.mkEl('span', { 'data-testid': 'status-unread-dot', 'data-tone': 'amber' }));
  rErr.appendChild(env.mkEl('span', { 'data-testid': 'status-unread-dot', 'data-tone': 'error' }));
  env.store.setState({
    trajectorySummaries: {
      summaries: {
        'cloud-appr-dot': { status: 1, waitingSteps: [] },
        'cloud-appr-cnt': { status: 1, waitingSteps: [] },
        'cloud-amber': { status: 1, waitingSteps: [] },
        'cloud-err': { status: 1, waitingSteps: [] },
      },
      indexes: {},
    },
  });
  ctrl.sync('dark', false);

  assert.equal(badgeOf(rDot), 'approval', 'attention-dot must never settle to done-unread');
  assert.equal(badgeOf(rCnt), 'approval', 'attention-count must never settle to done-unread');
  assert.equal(badgeOf(rAmb), 'approval', 'amber unread dot must never settle to done-unread');
  assert.equal(badgeOf(rErr), 'error', 'error unread dot must show error');
  assert.equal(env.settleCalls.length, 0, 'beginSettle must NEVER fire on pending-approval rows');

  // Multilingual labels + <mJ> element detection without false positives on nav links
  const rMlZh = mkRow('ml-zh');
  rMlZh.appendChild(env.mkEl('span', { 'aria-label': '等待你的回复' }));
  const rMlJa = mkRow('ml-ja');
  rMlJa.appendChild(env.mkEl('span', { 'aria-label': '承認待ち' }));
  const rMj = mkRow('ml-mj');
  rMj.appendChild(env.mkEl('mJ', { 'data-tone': 'amber' }));
  ctrl.sync('dark', false);
  assert.equal(badgeOf(rMlZh), 'question');
  assert.equal(badgeOf(rMlJa), 'approval');
  assert.equal(badgeOf(rMj), 'approval');

  // summaries ref change and ag-prism:conv-state-change trigger dirty rescan, cleaned up on destroy
  assert.equal((env.listeners.get('ag-prism:conv-state-change')?.size || 0), 1);
  rRun.setAttribute('data-ag-conv-state', 'error');
  env.win.dispatchEvent(new env.win.CustomEvent('ag-prism:conv-state-change', { detail: { cascadeId: 'attr-run', state: 'error' } }));
  ctrl.sync('dark', false);
  assert.equal(badgeOf(rRun), 'error');

  const sameIdx = {};
  env.store.setState({
    trajectorySummaries: {
      summaries: { 'attr-task': { status: 1, hasError: true } },
      indexes: sameIdx,
    },
  });
  ctrl.sync('dark', false);
  assert.equal(badgeOf(rTask), 'error');

  ctrl.destroy();
  assert.equal((env.listeners.get('ag-prism:conv-state-change')?.size || 0), 0, 'event listener must be removed on destroy');
});

test('regression 1: cloud non-card runCommand approval clears cleanly',()=>{
const s=createMemoryStorage();s.setItem('ag-br:conv-state-cache.v1',JSON.stringify([{cid:'cloud-rc',state:'approval',waitingKind:'approval',toolName:'runCommand',modKey:'100:0',userKey:'90:0',observedAt:Date.now()-5000,obsStatus:2},{cid:'cloud-bg',state:'approval',waitingKind:'approval',toolName:'runCommand',modKey:'100:0',userKey:'90:0',observedAt:Date.now()-5000,obsStatus:2}]));
const env=createEnv({trajectorySummaries:{summaries:{'cloud-rc':{status:2,waitingSteps:[],lastModifiedTime:'100:0',lastUserInputTime:'90:0'},'cloud-bg':{status:2,waitingSteps:[],lastModifiedTime:'100:0',lastUserInputTime:'90:0'}},indexes:{}},},{sessionStorage:s});
const view=env.mkEl('div',{'data-testid':'conversation-view','data-cascade-id':'cloud-rc'}),card=env.mkEl('div',{'data-testid':'inline-permission-card'}),msg=env.mkEl('div',{'data-testid':'user-message'},'run tests');
view.appendChild(msg);view.appendChild(card);env.document.body.appendChild(view);
const row=env.mkEl('div',{'data-testid':'conversation-row-sidebar','data-cascade-id':'cloud-rc','data-selected':'true'});env.list.appendChild(row);
const ctrl=env.mods.createIconsStatusController(env.document,{}),badgeOf=r=>r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state')||'idle';
ctrl.sync('dark',false);assert.equal(badgeOf(row),'approval');
card.remove();ctrl.sync('dark',false);assert.equal(badgeOf(row),'thinking');
assert.equal(JSON.parse(s.getItem('ag-br:conv-state-cache.v1')).some(x=>x.cid==='cloud-rc'),false);
env.store.setState({trajectorySummaries:{summaries:{'cloud-rc':{status:1,waitingSteps:[],lastModifiedTime:'100:0',lastUserInputTime:'90:0'},'cloud-bg':{status:1,waitingSteps:[],lastModifiedTime:'100:0',lastUserInputTime:'90:0'}},indexes:{}}});
ctrl.sync('dark',false);assert.equal(badgeOf(row),'settling');env.getEngine().finishSettle('sb:cloud-rc');assert.equal(badgeOf(row),'idle');
const bgRes=env.mods.resolveCascadeStatus('cloud-bg',env.document);assert.equal(bgRes.waiting,false);assert.equal(bgRes.state,'idle');
const uS=createMemoryStorage();uS.setItem('ag-br:conv-state-cache.v1',JSON.stringify([{cid:'cloud-u',state:'approval',waitingKind:'approval',toolName:'runCommand',modKey:'100:0',userKey:'90:0',observedAt:1000,obsStatus:2}]));
const envU=createEnv({trajectorySummaries:{summaries:{'cloud-u':{status:1,isUnread:true,waitingSteps:[],lastModifiedTime:'100:0',lastUserInputTime:'90:0'}},indexes:{}}},{sessionStorage:uS});
assert.equal(envU.mods.resolveCascadeStatus('cloud-u',envU.document).state,'unread');ctrl.destroy();});

test('regression 2: stale bridge approval + data-ag-conv-state overridden by fallback-override, then re-enters on new real waiting', () => {
  let bridgeState = { state: 'approval', waiting: true, waitingKind: 'approval', toolName: 'runCommand' };
  const env = createEnv({
    trajectorySummaries: {
      summaries: {
        'stale-b': { status: 2, waitingSteps: [], lastModifiedTime: '100:0', lastUserInputTime: '90:0' },
      },
      indexes: {},
    },
  }, {
    bridge: {
      __v: 1,
      resolve: (cid) => (cid === 'stale-b' ? bridgeState : null),
    },
  });

  const view = env.mkEl('div', { 'data-testid': 'conversation-view', 'data-cascade-id': 'stale-b' });
  view.appendChild(env.mkEl('div', { 'data-step-index': '0' }, 'hello'));
  env.document.body.appendChild(view);

  const row = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'stale-b', 'data-ag-conv-state': 'approval', 'data-ag-conv-waiting-kind': 'approval' });
  const staleDot = env.mkEl('span', { 'data-testid': 'attention-dot', 'data-ag-br-status-replaced': '1' });
  staleDot.style.setProperty('display', 'none', 'important');
  row.appendChild(staleDot);
  env.list.appendChild(row);

  const r1 = env.mods.resolveCascadeStatus('stale-b', env.document, row);
  assert.equal(r1.source, 'fallback-override', 'stale bridge approval must be overridden when open view has content and no card');
  assert.equal(r1.isWorking, true);

  const ctrl = env.mods.createIconsStatusController(env.document, {});
  ctrl.sync('dark', false);
  const badgeOf = (r) => r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state') || 'idle';
  assert.equal(badgeOf(row), 'thinking', 'icons-status must ignore stale data-ag-conv-state="approval" during fallback-override');
  assert.equal(staleDot.hasAttribute('data-ag-br-status-replaced'), false, 'fallback-override must unhide stale replaced waiting dot');

  // New real waiting #1: new interaction card appears in open view -> re-enters approval
  const newCard = env.mkEl('div', { 'data-testid': 'inline-permission-card' });
  view.appendChild(newCard);
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row), 'approval', 'new real permission card must immediately clear shield and re-enter approval');

  // Approve again -> overridden back to thinking
  newCard.remove();
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row), 'thinking');

  // New real waiting #2: modKey advances -> shield clears -> re-enters approval
  env.store.setState({
    trajectorySummaries: {
      summaries: {
        'stale-b': { status: 2, waitingSteps: [], lastModifiedTime: '200:0', lastUserInputTime: '90:0' },
      },
      indexes: {},
    },
  });
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row), 'approval', 'modKey advance must clear shield and allow new real approval');

  // resetConvStateCache clears clearedWait shield cleanly
  env.up.resetConvStateCache();
  view.remove();
  assert.equal(env.mods.resolveCascadeStatus('stale-b', env.document, row).source, 'bridge');
  ctrl.destroy();
});

test('regression 3: LIST_ATTRS observes hidden/style/data-testid, keeps decorative aria-hidden dot, unhides REP_SP on exit, avoids MO loop, schedules click rescans', () => {
  const env = createEnv({
    trajectorySummaries: {
      summaries: { 'h-row': { status: 2, waitingSteps: [] } },
      indexes: {},
    },
  }, { captureMO: true, captureTimers: true });

  const row = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'h-row' });
  const dot = env.mkEl('span', { 'data-testid': 'attention-dot' });
  row.appendChild(dot);
  env.list.appendChild(row);

  const ctrl = env.mods.createIconsStatusController(env.document, {});
  ctrl.sync('dark', false);
  const badgeOf = (r) => r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state') || 'idle';
  assert.equal(badgeOf(row), 'approval');
  assert.equal(dot.getAttribute('data-ag-br-status-replaced'), '1');

  const listObs = env.observers.find((o) => o.target === env.list);
  assert.ok(listObs, 'list MutationObserver must be installed');
  for (const attr of ['hidden', 'style', 'data-testid']) {
    assert.ok(listObs.opts.attributeFilter.includes(attr), `LIST_ATTRS must include ${attr}`);
  }

  // Self-caused style mutation on REP_SP node must NOT schedule a rescan loop
  const tBefore = env.timers.length;
  listObs.fire([{ type: 'attributes', target: dot, attributeName: 'style' }]);
  assert.equal(env.timers.length, tBefore, 'hideSp self style mutation on REP_SP node must not self-excite MutationObserver');

  // Clicking inside open conversation-view while in approval schedules 350ms and 1200ms rescans
  const view = env.mkEl('div', { 'data-testid': 'conversation-view' });
  const btn = env.mkEl('button', { 'data-testid': 'inline-permission-card' }, 'Allow');
  view.appendChild(btn);
  env.document.body.appendChild(view);
  env.document.dispatchEvent({ type: 'click', target: btn });
  const schedMs = env.timers.map((t) => t.ms);
  assert.ok(schedMs.includes(350) && schedMs.includes(1200), `expected 350ms and 1200ms rescans, got ${JSON.stringify(schedMs)}`);

  // Host sets hidden on dot -> LIST_ATTRS fires -> transitions to thinking and unhides old REP_SP dot
  dot.hidden = true;
  dot.setAttribute('hidden', '');
  listObs.fire([{ type: 'attributes', target: dot, attributeName: 'hidden' }]);
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row), 'thinking', 'host-hidden attention-dot must release approval to thinking');
  assert.equal(dot.hasAttribute('data-ag-br-status-replaced'), false, 'approval->thinking must immediately unhide old REP_SP waiting node');
  assert.equal(dot.style.getPropertyValue('display'), '');

  // Decorative aria-hidden="true" stays approval; display:none and visibility:hidden are ignored
  const row2=env.mkEl('div',{'data-testid':'conversation-row-sidebar','data-cascade-id':'h-aria'});
  row2.appendChild(env.mkEl('span',{'data-testid':'attention-dot','aria-hidden':'true'}));
  const row3=env.mkEl('div',{'data-testid':'conversation-row-sidebar','data-cascade-id':'h-disp'}),dot3=env.mkEl('span',{'data-testid':'attention-dot'});
  dot3.style.setProperty('display','none','');row3.appendChild(dot3);
  const rowV=env.mkEl('div',{'data-testid':'conversation-row-sidebar','data-cascade-id':'h-vis'}),dotV=env.mkEl('span',{'data-testid':'attention-dot'});
  dotV.style.setProperty('visibility','hidden','');rowV.appendChild(dotV);
  env.list.appendChild(row2);env.list.appendChild(row3);env.list.appendChild(rowV);
  listObs.fire([{type:'attributes',target:dot3,attributeName:'style'}]);
  ctrl.sync('dark',false);
  assert.equal(badgeOf(row2),'approval','decorative aria-hidden attention-dot must stay approval');
  assert.equal(badgeOf(row3),'idle','style display:none attention-dot must be ignored');
  assert.equal(badgeOf(rowV),'idle','style visibility:hidden attention-dot must be ignored');
  // hasVisAtt in user-profile also treats decorative aria-hidden="true" attention-dot as visible (not hidden)
  const bEnv=createEnv({trajectorySummaries:{summaries:{'ha-1':{status:2,waitingSteps:[]}},indexes:{}}},{bridge:{__v:1,resolve:()=>({state:'approval',waiting:true,waitingKind:'approval'})}});
  const bv=bEnv.mkEl('div',{'data-testid':'conversation-view','data-cascade-id':'ha-1'});bv.appendChild(bEnv.mkEl('div',{'data-step-index':'0'},'x'));bEnv.document.body.appendChild(bv);
  const br=bEnv.mkEl('div',{'data-testid':'conversation-row-sidebar','data-cascade-id':'ha-1'});br.appendChild(bEnv.mkEl('span',{'data-testid':'attention-dot','aria-hidden':'true'}));
  assert.equal(bEnv.mods.resolveCascadeStatus('ha-1',bEnv.document,br).source,'bridge','aria-hidden attention-dot must not trigger fallback-override');

  // Verify host non-important inline display:none is recognized as hidden AND preserved when unhideSp runs on approval->thinking
  const row4 = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'h-pres' });
  const dot4 = env.mkEl('span', { 'data-testid': 'attention-dot' });
  row4.appendChild(dot4);
  env.list.appendChild(row4);
  env.store.setState({ trajectorySummaries: { summaries: { 'h-row': { status: 2, waitingSteps: [] }, 'h-pres': { status: 2, waitingSteps: [] } }, indexes: {} } });
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row4), 'approval');
  assert.equal(dot4.getAttribute('data-ag-br-status-replaced'), '1');
  dot4.style.setProperty('display', 'none', '');
  listObs.fire([{ type: 'attributes', target: dot4, attributeName: 'style' }]);
  ctrl.sync('dark', false);
  assert.equal(badgeOf(row4), 'thinking', 'host overwriting display:none without !important must exit approval');
  assert.equal(dot4.hasAttribute('data-ag-br-status-replaced'), false, 'unhideSp must clear REP_SP marker');
  assert.equal(dot4.style.getPropertyValue('display'), 'none', 'non-important host display:none must not be stripped by unhideSp');
  ctrl.destroy();
});

test('regression 4: single-row exception inside sidebar scan never blocks sibling rows', () => {
  const env = createEnv({
    trajectorySummaries: {
      summaries: { 'good-row': { status: 2, waitingSteps: [] } },
      indexes: {},
    },
  });
  const badRow = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'bad-row' });
  badRow.getAttribute = (k) => { if (k === 'data-cascade-id') throw new Error('row exploded'); return FakeEl_get(badRow, k); };
  function FakeEl_get(el, k) { return el.attrs.has(k) ? el.attrs.get(k) : null; }
  const goodRow = env.mkEl('div', { 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': 'good-row' });
  env.list.appendChild(badRow);
  env.list.appendChild(goodRow);

  const ctrl = env.mods.createIconsStatusController(env.document, {});
  assert.doesNotThrow(() => ctrl.sync('dark', false));
  const badgeOf = (r) => r.querySelector('[data-testid="borealis-status-badge"]')?.getAttribute('data-state') || 'idle';
  assert.equal(badgeOf(goodRow), 'thinking', 'sibling row must still update when another row throws');
  ctrl.destroy();
});

test('file size budget, zero innerHTML, and zero internal ticket codes', () => {
  const testCode = fs.readFileSync(TEST_PATH, 'utf8');
  for (const [label, filePath, code, limit] of [
    ['borealis-user-profile.js', UP_PATH, UP_CODE, 40960],
    ['borealis-icons-status.js', IS_PATH, IS_CODE, 40960],
    ['conv-state-bridge.test.mjs', TEST_PATH, testCode, 40960],
  ]) {
    const bytes = fs.statSync(filePath).size;
    assert.ok(bytes <= limit, `${label} must be <= ${limit} B (got ${bytes} B)`);
    if (label.endsWith('.js')) assert.equal(/innerHTML/i.test(code), false, `${label} must not use innerHTML`);
    assert.equal(/\bTH-\d+/.test(code), false, `${label} must not leak internal ticket codes`);
  }
});

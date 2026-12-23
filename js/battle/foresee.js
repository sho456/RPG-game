/* ===== 戦況の先読み（FORE。ver0.68）：敵の行動の予告・ダメージの見積もり・HP の細い帯・WAVE の印 =====
 1. 予告：コマンド入力の前に、敵ごとの行動（技・狙い・溜め・鼓舞）を決めて e._pl に積む。実行は js/engine.js の enemyTurn がそのまま使う。
    挑発・かばう・気絶・召喚などで状況が変わったときだけ、実行のときに狙いが変わる（js/rs/battle.js の pickHero）。
    表示は敵の横の札：単体（剣）・全体（三本）・溜め（砂時計）・溜めた大技（赤い爆発）・鼓舞（矢印）＋狙われた仲間の顔
 2. 見積もり：指を置いた技と、もう決めた仲間の技で減る分を、敵の HP の帯に重ねる。倒せるなら髑髏の印。
    弱点・耐性は、まだ分かっていなければ計算に入れない（当てて確かめる楽しみを残す）
 3. HP の帯：敵の足元（いつも）と味方の足元（行動中）
 戦闘の計算には触らない（予告で決めた行動を渡すだけ） */
'use strict';
const FORE=(()=>{
const app=$('#app');
const P={one:'M12.6 1h2.4v2.4L7 11.4l1.4 1.4-1.2 1.2-1.7-1.7L3 14.8 1.2 13l2.5-2.5L2 8.8l1.2-1.2L4.6 9z',
 all:'M2 1h2.2v9L3.1 13 2 10zm4.9 1.6h2.2V12L8 15l-1.1-3zM11.8 1H14v9l-1.1 3-1.1-3z',
 charge:'M3 1h10v2l-3.6 5L13 13v2H3v-2l3.6-5L3 3zm2.6 2L8 6.4 10.4 3z',
 big:'M8 0l1.7 4.2L13.8 2l-1.3 4.4L16 8l-3.5 1.6 1.3 4.4-4.1-2.2L8 16l-1.7-4.2L2.2 14l1.3-4.4L0 8l3.5-1.6L2.2 2l4.1 2.2z',
 rally:'M8 1l5.5 5.5h-3.2V9H5.7V6.500H2.500zM5.700 10.500h4.600V12H5.700zm0 2.500h4.600V15H5.700z',
 sum:'M6.500 1.500h3v5h5v3h-5v5h-3v-5h-5v-3h5z',
 stun:'M2 2h6v1.800L4.800 7H8v2H2V7.200L5.200 4H2zm7 5h5v1.600L11.600 11.500H14V13.500H9v-1.600l2.400-2.900H9z',
 ko:'M8 1C4 1 1.800 3.600 1.800 6.800c0 2 .9 3.400 2.200 4.300V14h1.800v-1.600h1.300V14h1.800v-1.600h1.300V14H12v-2.900c1.300-.9 2.200-2.300 2.200-4.300C14.200 3.600 12 1 8 1zM5.500 6a1.500 1.500 0 110 3 1.500 1.500 0 010-3zm5 0a1.500 1.500 0 110 3 1.500 1.500 0 010-3z'};
const ic=k=>`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const inp=()=>!!B&&!!B.rs&&B.rs.phase==='input'&&!B.over;

/* ---------- 1. 敵の行動を先に決める ---------- */
const roll=a=>{let r=Math.random();for(const[k,w]of a){if((r-=w)<0)return k;}return a[0][0];};
function one(e,s){const D=ED[e.kind]||{},ai=D.ai,p={k:'one',a:null,t:null};s.t++;
 if(ai&&s.ch){s.ch=false;p.a=ai.charge;p.k='big';}
 else if(ai&&!e.summoned&&!s.sum&&ai.summon&&e.hp<e.mhp/2){s.sum=true;p.k='sum';return p;}
 else if(ai&&s.t%ai.every===0){s.ch=true;p.k='charge';return p;}
 else{if(!e.boss&&V20.RALLY.includes(e.kind)&&!s.ch&&Math.random()<.18&&!aliveE().every(x=>V20.stsOf(x).some(q=>q.k==='atk')))p.k='rally';p.a=roll(ai?ai.acts:D.acts||[['claw',1]]);}
 const sk=EA[p.a]||{};p.all=sk.t==='all';p.el=sk.el;p.n=sk.n;if(p.k==='one'&&p.all)p.k='all';
 if(!p.all){const h=RSB.rollHero();p.t=h?B.heroes.indexOf(h):null;}return p;}
function plan(){if(!B||!B.rs)return;for(const e of aliveE()){e._pt=null;e._pl=[];const s={t:e.turn||0,ch:!!e.charging},n=RSB.actN(e);for(let i=0;i<n;i++)e._pl.push(one(e,s));}}
/* 仲間 i を狙っている敵の数（全体攻撃は数えない）と、大技が来るか */
function aimed(i){let n=0,big=false;if(inp())for(const e of aliveE())for(const p of e._pl||[]){if(p.k==='big')big=big||p.all||p.t===i;if(p.t===i&&(p.k==='one'||p.k==='big'))n++;}return{n,big};}

/* ---------- 2. ダメージの見積もり（会心なし・ゆらぎの真ん中） ---------- */
function est(u,sk,t){if(!u||!sk||!t||!t.alive||!(sk.k==='phys'||sk.k==='mag'||sk.basic)||sk.k==='item')return 0;
 const R=Math.random,rs=B.rs,L=rs.lastR,X=t._xf;let v=0;try{Math.random=()=>.5;const s=RSB.prep(u,sk,t),r=calc(u,t,s);v=r.d*(s.hits||1);
  if(r.weak&&!(t.known&&t.known.has(sk.el)))v/=1.7;else if(r.resist&&!r.weak&&!(t.kR&&t.kR.has(sk.el)))v/=TERMS.RESIST_MUL;if(r.crit)v/=1.5;}
 catch(e){v=0;}finally{Math.random=R;rs.lastR=L;t._xf=X;}return Math.round(v);}
const hits=(sk,t,e)=>sk&&(sk.t==='all'?true:e===(t&&t.side===1&&t.alive?t:B.tgt));
let FS='',FV=new Map();
function forecast(){const u=B.pick&&B.pick.u,sk=B.sel22;if(!inp()||auto||!u){FS='';return null;}
 const C=[...(B.rs.cmds||new Map())].filter(([h])=>h!==u),E=aliveE();
 const sg=[B.rs.round,u.id,sk&&(sk.n||'')+sk.k,E.indexOf(B.tgt),u.aw,C.map(([h,c])=>h.id+(c.sk?c.sk.n+E.indexOf(c.t):'')).join(),E.map(e=>e.hp+'/'+(e.sts||[]).length+'/'+(e.known?e.known.size:0)).join()].join('|');
 if(sg===FS)return FV;FS=sg;FV=new Map();
 for(const e of E){let a=0;for(const[h,c]of C)if(c.sk&&hits(c.sk,c.t,e))a+=est(h,c.sk,e);FV.set(e,[a,sk&&hits(sk,B.tgt,e)?est(u,sk,e):0]);}return FV;}

/* ---------- 3. 表示 ---------- */
const set=(el,k,v)=>{if(el['_'+k]!==v){el['_'+k]=v;el.style[k]=v;}};
const cls=(el,c,v)=>{if(el.classList.contains(c)!==!!v)el.classList.toggle(c,!!v);};
let LAY=null;const NODE=new Map();
function layer(){const h=$('#bt22');if(!h)return null;if(!LAY||!LAY.isConnected){LAY=document.createElement('div');LAY.id='fr68';h.insertBefore(LAY,h.firstChild);NODE.clear();}return LAY;}
function node(u){let n=NODE.get(u);if(n&&n.isConnected)return n;n=document.createElement('div');n.className='f68 '+(u.side?'e':'h');
 n.innerHTML=`<div class="b"><i></i><s></s><u></u></div>${u.side?`<em>${ic('ko')}</em><div class="p"></div>`:''}`;LAY.appendChild(n);NODE.set(u,n);return n;}
function card(p){const h=p.t!=null?B.heroes[p.t]:null;return`<span class="c ${p.k}" style="--c:${(p.el&&ELC[p.el])||'#fff'}">${ic(p.k==='big'?'big':p.k)}${p.k==='big'&&p.all?ic('all'):''}${h&&p.k!=='rally'?`<img src="${face(h.id,h.aw)}" alt="">`:''}</span>`;}
function wave(){const r=$('#bt22 .b22rt'),c=typeof STG!=='undefined'&&STG.cur;if(!r)return;let w=r.querySelector('.wv68');if(!c||!B.opts.stg){if(w)w.remove();return;}
 if(!w){w=document.createElement('span');w.className='wv68';r.appendChild(w);}const n=c.waves.length,sg=c.S.inf?'i'+c.wave:c.wave+'/'+n;if(w._s===sg)return;w._s=sg;
 w.setAttribute('aria-label','WAVE '+(c.wave+1)+(c.S.inf?'':'/'+n));w.innerHTML=c.S.inf?`<b>${c.wave+1}</b>`:Array.from({length:n},(_,i)=>`<i class="${i<c.wave?'ok':i===c.wave?'on':''}${c.S.boss&&i===n-1?' bs':''}"></i>`).join('');}
function tick(){if(scene!=='battle'||!B||!layer())return;const hide=B.over||B.intro>0||app.classList.contains('fc66')||app.classList.contains('aw25');cls(LAY,'off',hide);wave();
 const live=new Set([...B.enemies,...B.heroes]);for(const[u,n]of NODE)if(!live.has(u)){n.remove();NODE.delete(u);}if(hide)return;
 const F=forecast(),input=inp();
 for(const u of live){const n=node(u),on=u.alive&&(u.side===1||!input);set(n,'display',on?'block':'none');if(!on)continue;
  let fx,fy,D;try{[fx,fy]=V19.foot(u);D=V19.dims(u);}catch(e){continue;}
  const w=Math.round(Math.max(34,Math.min(96,D.w*SC*(u.side?.8:.62)))),x=Math.round(fx*SC-w/2),y=Math.round(fy*SC+3);set(n,'transform',`translate(${x}px,${y}px)`);set(n,'width',w+'px');
  const b=n.firstChild,r=Math.max(0,Math.min(1,u.hp/u.mhp));set(b.children[0],'width',(r*100).toFixed(1)+'%');cls(n,'low',u.side===0&&r<=.3);
  if(u.side===0)continue;
  const f=F&&F.get(u)||[0,0],a=Math.min(u.hp,f[0]),c=Math.min(u.hp-a,f[1]),pc=v=>(v/u.mhp*100).toFixed(1)+'%';
  set(b.children[1],'width',pc(a));set(b.children[1],'left',pc(u.hp-a));set(b.children[2],'width',pc(c));set(b.children[2],'left',pc(u.hp-a-c));
  cls(n,'ko',a+c>0&&f[0]+f[1]>=u.hp);
  /* 予告の札：敵の体の右（味方の側） */
  const pn=n.querySelector('.p'),st=V20.stsOf(u).some(s=>s.k==='stun'),L=input?(st?[{k:'stun'}]:u._pl||[]):[],sg=L.map(p=>p.k+p.t+p.a).join()+(L[0]&&L[0].t!=null&&B.heroes[L[0].t]?B.heroes[L[0].t].id:'');
  if(pn._s!==sg){pn._s=sg;pn.innerHTML=L.map(card).join('');}
  if(L.length){const px=Math.min(W*SC*.62-x-26,Math.round(w/2+D.w*SC*.42)),py=-Math.round(D.h*SC*.62);set(pn,'transform',`translate(${px}px,${py}px)`);}}}
{const _d=draw;draw=function(){_d();try{tick();}catch(e){if(!draw._e68){draw._e68=1;console.error(e);}}};}
{const _sb=startBattle;startBattle=function(){NODE.clear();if(LAY)LAY.innerHTML='';FS='';return _sb.apply(this,arguments);};}
return{plan,aimed,est,ic,forecast};})();

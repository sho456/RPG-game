/* ===== 章のステージを ver0.49 のロマサガRS風の戦闘で戦う（STG。ver0.63 でコマンド戦闘 js/cb/* を置き換えた正本） =====
 出撃準備（js/td/menu.js の prep）→ STG.run(id, 仲間4人) → WAVE ごとに startBattle（旧戦闘。進行は js/rs/battle.js ほかの上書きの連鎖）
 → 勝てば次の WAVE（HP・LP は持ち越し、倒れた仲間は HP20% で起きる）→ 最後に TDM.settle（報酬）と結果の窓 → TDM.after。
 WAVE の読み替え：TD の大群を 1 戦 4 体までに（雑魚は数を 1/3・ボスは必ず・ボスの WAVE は取り巻き 2 体まで）。天への塔は毎回作る。
 星：勝利・誰も倒れない・規定ターン以内。 */
'use strict';
const STG=(()=>{
let R=null,LAST=null;
/* 難易度：ステージごとの敵の Lv の増減（tools/stage_sim.js で推奨 Lv・AUTO の勝ち負けを見て決める） */
/* ボスは Lv に関係なく固定の強さなので、ステージごとに［HP の倍率, 攻撃・魔力の倍率］ */
const TUNEB={td3_2:[.8,.6],td3_6:[.7,.7],td4_3:[.65,.7]};
const TUNE={td1_1:1,td1_2:1,td1_3:1,td1_4:1,td1_5:1,td2_1:2,td2_2:2,td2_3:2,td2_4:0,td3_1:2,td3_2:-2,td3_3:2,td3_4:1,td3_5:2,td3_6:-2,td4_1:-1,td4_2:2,td4_3:-3,td4_4:0,td4_5:1,td4_6:2,td5_1:3,td5_2:2,td5_3:0};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const isBoss=k=>{const e=ED[k];return!!(e&&(e.boss||k==='ernaE'||k==='valkE'));};
function wavesOf(S){return S.waves.map(w=>{const L=[];for(const[k,n]of w.e){if(!ED[k])continue;const b=isBoss(k),c=b?1:Math.max(1,Math.round(n/3));for(let i=0;i<c;i++)L.push({k,b});}
 L.sort((a,c)=>c.b-a.b);const out=[];for(const x of L){if(out.length>=4)break;if(!x.b&&out.length&&isBoss(out[0])&&out.length>=3)break;out.push(x.k);}return out;});}
function infWave(S,i){const pick=L=>L[Math.floor(Math.random()*L.length)];if((i+1)%5===0)return[pick(S.bosses),pick(S.pool)];const n=i<10?3:4,o=[];for(let k=0;k<n;k++)o.push(pick(S.pool));return o;}
/* TD の背景の型 → 旧戦闘の背景 */
const TH={ash:'ash',forest:'lib',chapel:'chapel',storm:'mine',ice:'shrine',ruin:'ruin',tower:'tower',void:'void'};
function run(id,party){const S=TDD.STAGE[id];if(!S)return;
 G.party=party.slice(0,4);for(const p of G.party)if(G.h[p])G.h[p].lp=null;healAll();
 R={id,S,wave:0,waves:S.inf?[]:wavesOf(S),turns:0,fell:0};R.par=S.inf?999:R.waves.length*3+(S.boss?4:1);
 try{save();}catch(e){}wave();}
function wave(){const S=R.S,i=R.wave,ks=S.inf?infWave(S,i):R.waves[i];if(S.inf)R.waves[i]=ks;const lv=Math.max(1,S.lv+(TUNE[R.id]||0)+(S.inf?i*2:0));
 const list=ks.map(k=>({kind:k,lv:(k==='ernaE'||k==='valkE')?1:lv}));/* ライバル（ED では boss でない）も Lv で伸ばさない */
 startBattle(list,{boss:ks.some(isBoss),theme:TH[S.th]||'ash',quest:true,stg:1,stageLv:lv});
 const T=TUNEB[R.id];if(T&&B)for(const e of B.enemies)if(isBoss(e.kind)){e.mhp=e.hp=Math.round(e.mhp*T[0]);for(const k of['atk','mag'])if(e[k])e[k]=Math.round(e[k]*T[1]);}}
/* 旧戦闘の終わり：ステージのときは WAVE を続けるか結果へ */
{const _e=end;end=async function(win){if(!(R&&B&&B.opts&&B.opts.stg))return _e(win);
 B.over=true;$('#cmd').innerHTML='';R.turns+=(B.rs&&B.rs.round)||B.turns||0;
 for(const h of B.heroes){const s=G.h[h.id];if(!s)continue;if(!h.alive||h.hp<=0)R.fell++;s.hp=Math.max(h.hp,Math.ceil(h.mhp*.2));if(h.lp!=null)s.lp=h.lp;}
 if(win&&(R.S.inf||R.wave+1<R.waves.length)){R.wave++;try{save();}catch(e){}await wait(500);return wave();}
 finish(win);};}
function finish(win){const id=R.id,S=R.S,o={win,stars:[win?1:0,win&&!R.fell?1:0,win&&R.turns<=R.par?1:0],wave:R.wave};LAST={win,stars:o.stars.reduce((a,b)=>a+b,0),fell:R.fell,turns:R.turns,par:R.par,wave:R.wave};
 for(const p of G.party)if(G.h[p]){G.h[p].hp=null;G.h[p].lp=null;}
 let Q={rw:{xp:0,gold:0},first:false,chips:''};try{Q=TDM.settle(id,{over:o});}catch(e){console.error(e);}
 const ov=$('#ov');ov.className='';ov.classList.remove('hide');
 let html=Q.sheet;
 const pt=G.party.filter(p=>G.h[p]),up=()=>{try{return pt.some(p=>GROW.can(p));}catch(e){return false;}},low=!S.inf&&pt.reduce((a,p)=>a+G.h[p].lv,0)/Math.max(1,pt.length)<S.lv;
 const team=()=>`<div class="rs68">${pt.map(p=>`<span><img src="${TDM.pic(p,p,0,48)}" alt=""><b>Lv${G.h[p].lv}</b></span>`).join('')}</div>`;
 const grow=main=>`<button class="td-btn${main?' on':''}" data-a="grow">強化${up()?'<i class="hm-dot"></i>':''}</button>`;
 if(!html){const goals=[['勝利',o.stars[0]],['全員無事',o.stars[1]],[`${R.turns}/${R.par} ターン`,o.stars[2]]],rw=Q.rw||{};
  html=`<div class="sub">${esc(TDM.chOf(id).ch)}　${esc(S.name)}</div><h3>${win?'勝利':'敗北'}</h3>
  <ul class="gl68">${goals.map(([t,s])=>`<li class="${win&&s?'on':''}"><i></i><small>${esc(t)}</small></li>`).join('')}</ul>${team()}
  ${win?`<div class="rw68">${Q.first?'<em>初回</em>':''}<span><i class="gr-xp"></i><b>+${fmt(rw.xp||0)}</b></span><span><img src="${ICON.coin}" alt="G"><b>+${fmt(rw.gold||0)}</b></span>${rw.stone?`<span><i class="ic-stone"></i><b>+${rw.stone}</b></span>`:''}</div>`:''}
  <div class="td-acts">${win?`${grow()}<button class="td-btn" data-a="again">もう一度</button><button class="td-btn on" data-a="next">次へ</button>`:`<button class="td-btn" data-a="map">編成</button>${grow(low&&up())}<button class="td-btn${low&&up()?'':' on'}" data-a="again">再挑戦</button>`}</div>`;}
 ov.innerHTML=`<div class="stg-res ${win||S.inf?'win':'lose'}"><div class="td-panel">${html}</div></div>`;
 try{TDM.cleared(id,win,Q.first);}catch(e){}
 ov.onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;e.stopPropagation();const k=a.dataset.a;
  /* 強化：この窓は残したまま強化の画面へ。戻ったら Lv を描き直す */
  if(k==='grow'){ov.classList.add('hide');GROW.openFor(pt.find(p=>GROW.can(p))||pt[0],()=>{ov.classList.remove('hide');const t=ov.querySelector('.rs68');if(t)t.outerHTML=team();const d=ov.querySelector('.hm-dot');if(d&&!up())d.remove();});return;}
  ov.onclick=null;ov.classList.add('hide');ov.innerHTML='';R=null;
  /* もう一度：同じ仲間ですぐ出撃。初めて仲間が加わるときは、先に加入の会話へ */
  if(k==='again')return TDM.pending()?TDM.after(id,true):run(id,pt);if(k==='next')return TDM.after(id,true);return win||S.inf?TDM.after(id,false):TDM.prep(id);};}
/* 背景：ver0.62 で描き込んだ 8 テーマ（TDBG）を旧戦闘の小さな画面（幅 W=180・高さ H は画面に合わせて変わる）に合成。
 地面の始まり（TDBG.GT）を高さの 30%、TDBG の下端を画面の下端に合わせ、横は中央（キャラの立つ所）を切り出す */
const BGC={};
function tdBg(th){const key=th+'|'+H;if(BGC[key])return BGC[key];const kk=.7*H/(420-TDBG.GT),ox=210-W/2/kk,oy=.3*H-TDBG.GT*kk;
 const L=TDBG.make({S:{W:420,th}},300),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.fillStyle=L.P.sky[0];g.fillRect(0,0,W,H);g.imageSmoothingEnabled=kk<1;g.setTransform(kk,0,0,kk,-ox*kk,oy);
 g.drawImage(L.sky,40,0);g.drawImage(L.far,40,0);g.drawImage(L.mid,40,0);g.drawImage(L.ground,0,0);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='rgba(7,7,26,.12)';g.fillRect(0,0,W,H);return BGC[key]=c;}
{const _mb=makeBg;makeBg=function(th,boss){if(scene==='battle'&&R&&typeof TDBG!=='undefined'){try{return tdBg(R.S.th||'ash');}catch(e){console.error(e);}}return _mb(th,boss);};}
/* 戦闘中のメニューの「撤退」「最初から」。塔は、そこまでの到達を精算する */
function quit(again){if(!R||!B)return;const id=R.id,S=R.S,pt=G.party.slice();B.over=true;B.pick=null;B.res=null;$('#cmd').innerHTML='';
 if(S.inf&&!again)return finish(false);for(const p of pt)if(G.h[p]){G.h[p].hp=null;G.h[p].lp=null;}R=null;if(again)return run(id,pt);TDM.prep(id);}
function hide(){/* 旧戦闘の画面はホーム・地図が上書きする */}
return{run,hide,quit,wavesOf,TUNE,get cur(){return R;},get last(){return LAST;}};})();

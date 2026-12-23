#!/usr/bin/env node
/* ===== 導線の点検（実際のタップだけで通す。約 20 秒） =====
 タイトル→はじめる→出撃準備→会話→戦闘（説明・決定・✓で戻る）→撤退→下のタブを全部→ホーム→読み直し→つづける
 使い方：python3 -m http.server 8765 &  →  node tools/flow.js <画像の出力dir> [幅x高さ（既定 390x844）]。URL=… で変更。NG かエラーがあれば終了コード 1 */
const {chromium}=require('playwright');const O=process.argv[2],[w,h]=(process.argv[3]||'390x844').split('x').map(Number);require('fs').mkdirSync(O,{recursive:true});
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:w,height:h}});p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('console',m=>m.type()==='error'&&errs.push('C '+m.text().slice(0,200)));
let n=0,bad=0;const sh=async()=>{await p.waitForTimeout(350);await p.screenshot({path:`${O}/${String(n++).padStart(2,'0')}.png`});};const ck=(l,v)=>{if(!v)bad++;console.log(v?'OK ':'NG ',l);};
const load=async()=>{await p.goto(process.env.URL||'http://localhost:8765/index.html');await p.waitForFunction(()=>typeof STG!=='undefined'&&SPX.ready);await p.waitForTimeout(500);await p.mouse.click(w/2,h*.4);await p.waitForTimeout(500);};
try{await load();await sh();await p.click('#newg');await p.waitForTimeout(500);ck('はじめる→準備',await p.isVisible('.tdm-go [data-a="go"]'));await sh();
await p.click('.tdm-go [data-a="go"]');await p.waitForTimeout(600);if(await p.isVisible('.tdm-talk .skip')){await sh();await p.click('.tdm-talk .skip');}
await p.waitForSelector('#cmd .c38l .r.pk',{timeout:15000});await p.waitForTimeout(900);ck('コマンド',true);await sh();const T=async()=>{for(let i=0;i<6;i++){if(!await p.isVisible('#tip [data-k=next]'))return i;if(!i)await sh();await p.click('#tip [data-k=next]');await p.waitForTimeout(150);}};ck('戦闘の説明',await T()>0);await p.click('#cmd .r.pk');await p.waitForTimeout(500);await sh();ck('✓で戻る',await p.isVisible('.tm68 .ok'));await p.click('.tm68 .ok');await p.waitForTimeout(300);ck('戻った',!(await p.isVisible('.tm68 .ok')));
await p.evaluate(()=>cfgOpen());await p.waitForTimeout(300);await sh();await p.click('[data-a="ret38"]');await p.click('[data-a="ret38"]');await p.waitForTimeout(400);ck('撤退→準備',await p.isVisible('.tdm-go [data-a="go"]'));
await p.click('.tdm-h [data-a="map"]');await p.waitForTimeout(300);await sh();
for(const[k,s]of[['party','#unit'],['up','#grow'],['smith','#fac'],['bag','#fac'],['def','#tdm']]){await p.click(`[data-nav="${k}"]:visible`);await p.waitForTimeout(300);ck('タブ '+k,await p.isVisible(s));await sh();}
await p.click('.tdm-h [data-a="home"]');await p.waitForTimeout(400);if(await p.isVisible('#tip')){await sh();while(await p.isVisible('#tip [data-k=next]')){await p.click('#tip [data-k=next]');await p.waitForTimeout(120);}}ck('ホーム',await p.isVisible('.hm-go'));await sh();
await load();ck('つづける',await p.isVisible('#cont'));await sh();await p.click('#cont');await p.waitForTimeout(500);ck('再開→ホーム',await p.isVisible('.hm-go'));
}catch(e){bad++;console.log('NG',e.message.split('\n')[0]);await sh();}
console.log(errs.length?errs:'エラーなし');await b.close();process.exit(bad||errs.length?1:0);})();

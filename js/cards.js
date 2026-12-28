/* 單字卡首頁：先回想、再揭曉、自評一次。
 * 用法：const refresh = window.createCards({root,words,isHard,toggleHard,wrong,grade});
 * 只讀取 window.WORDSTUDIO_*、window.WordDetails 與 window.WordEngine，不依賴 app.js；本檔不自行儲存任何資料。 */
(function(global){
'use strict';
const norm=v=>String(v??'').normalize('NFKC').trim().toLocaleLowerCase('en');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uniq=a=>[...new Set(a)];
const meanings=values=>uniq(values.flatMap(v=>String(v??'').split(/[；;]/).map(t=>t.trim()).filter(Boolean))).join('；');
const wordKey=w=>norm(w.en)+'\u241f'+norm(w.pos);
// 斜線後允許換行，長搭配在手機上才不會從字母中間斷開。
const breakable=v=>esc(v).replace(/\//g,'/<wbr>');

const MODES=[
 ['all','全部','依教材順序'],
 ['wrong','錯最多優先','只看錯過的字'],
 ['hard','難字','手動標記 ★'],
 ['either','錯或難','兩者合併']
];
const EMPTY={
 all:['這個範圍沒有單字','換一個 DAY 試試。'],
 wrong:['目前沒有錯過的字','在卡片按「忘了」或刷題答錯後，會依錯誤次數排在這裡。'],
 hard:['還沒有標記難字','點卡片右上角的 ☆，就能把單字收進這裡。'],
 either:['沒有錯過或標記的字','錯過的字與 ★ 難字都會集合在這裡。']
};

/* 教材順序與合併用的 key 只在建立時算一次。 */
function makeBook(words){
 const E=global.WordEngine;
 const ordered=E?.bookSequence?E.bookSequence(words):words.map((w,i)=>({w,i})).sort((a,b)=>a.w.day-b.w.day||(a.w.row??a.i)-(b.w.row??b.i)||a.i-b.i).map(x=>x.w);
 return ordered.map(word=>({word,key:wordKey(word),day:Number(word.day)}));
}
/* 範圍內相同拼法且相同詞性的資料合成一張卡，位置取範圍內首次出現處。
 * 指定 DAY 時不看其他 DAY 的同字，否則卡片會被排到較早的位置。days 為空代表全部。 */
function makeCards(book,days){
 const map=new Map();
 for(const {word,key,day} of book){
  if(days.size&&!days.has(day))continue;
  const card=map.get(key);
  if(card)card.entries.push(word);else map.set(key,{key,entries:[word]});
 }
 return [...map.values()];
}

/* 把字族、同義、搭配、例句整理成可依卡片查詢的索引。 */
function makeLibrary(words){
 const E=global.WordEngine;
 const families=E?.makeFamilies?E.makeFamilies(words,global.WORDSTUDIO_FAMILIES||[]):[];
 const familyOf=new Map();
 for(const family of families)for(const entry of family.entries)familyOf.set(entry.id,family);
 const examples=Object.assign({},global.WORDSTUDIO_EXTRA_EXAMPLES||{},global.WORDSTUDIO_EXAMPLES||{});
 const byEn=new Map();
 for(const w of words){const k=norm(w.en);if(!byEn.has(k))byEn.set(k,[]);byEn.get(k).push(w);}
 const tokensOf=v=>norm(v).split(/[^a-z0-9'-]+/).filter(Boolean);
 const phrasesWith=new Map(); // 單字 → 含有該字的片語
 for(const w of words)if(w.type!=='單字')for(const token of new Set(tokensOf(w.en))){
  if(!phrasesWith.has(token))phrasesWith.set(token,[]);
  phrasesWith.get(token).push(w);
 }
 const details=global.WordDetails,detailOf=card=>details?.relationsFor(card.entries[0])||null;
 // 同拼不同詞性的詞條只取適用的項目；字族表的衍生字除非另有標明，否則保留。
 const scoped=(word,items,isFamily)=>details?details.scope(word,items,isFamily):items;
 // 併入 details 補充資料；已列出的同一詞不重複。
 const append=(target,items,known=target)=>{
  const seen=new Set(known.map(x=>norm(x.en)));
  for(const item of items||[])if(!seen.has(norm(item.en))){seen.add(norm(item.en));target.push(item);}
 };
 const zhOf=(en,pos)=>{const found=byEn.get(norm(en))||[];return meanings(details?details.meaningsFor(found,pos):found.map(w=>w.zh));};

 function collapse(list){
  const map=new Map();
  for(const {word,tag} of list){
   const key=wordKey(word),old=map.get(key);
   if(old)old.zh.push(word.zh);else map.set(key,{en:word.en,pos:word.pos,zh:[word.zh],tag});
  }
  return [...map.values()].map(x=>({...x,zh:meanings(x.zh)}));
 }
 function related(card){
  const word=card.entries[0],en=norm(word.en),forms=[],preps=[],uses=[];
  for(const family of new Set(card.entries.map(e=>familyOf.get(e.id)).filter(Boolean)))for(const e of family.entries){
   if(wordKey(e)===card.key)continue;
   if(e.relation==='preps')preps.push({word:e});
   else if(e.relation==='uses')uses.push({word:e});
   else forms.push({word:e,tag:norm(e.en)===en?'同字':e.relation==='root'?'母字':'子字'});
  }
  // 字族表未收錄、但題庫裡確實含有這個字的片語。
  if(/^[a-z'-]{3,}$/.test(en)&&!/^(介系詞|連接詞|代名詞|限定詞|冠詞)/.test(word.pos)){
   const known=new Set([...preps,...uses,...forms].map(x=>wordKey(x.word)));
   const unrelated=global.WORDSTUDIO_UNRELATED_PHRASES?.[en]||[];
   for(const w of phrasesWith.get(en)||[])if(wordKey(w)!==card.key&&!known.has(wordKey(w))&&!unrelated.includes(norm(w.en)))uses.push({word:w});
  }
  const result={forms:scoped(word,collapse(forms),true),preps:scoped(word,collapse(preps)),uses:scoped(word,collapse(uses))},detail=detailOf(card);
  append(result.forms,detail?.family);
  append(result.preps,detail?.preps,[...result.preps,...result.uses]);
  append(result.uses,detail?.phrases,[...result.preps,...result.uses]);
  const listed=new Set([en,...result.preps.map(x=>norm(x.en)),...result.uses.map(x=>norm(x.en))]);
  const seen=new Set();
  result.frames=(global.WORDSTUDIO_GRAMMAR||[]).filter(g=>{
   const full=norm(g.frame.replace('___',g.answer));
   if(!listed.has(norm(g.source))||listed.has(full)||seen.has(full))return false;
   seen.add(full);return true;
  });
  return result;
 }
 // 題組與對照表只有英文；中文優先用本詞條補充資料中對應該義項的寫法，查無才列出詞庫的全部釋義。
 const glossOf=(items,en,pos)=>items?.find(x=>norm(x.en)===norm(en))?.zh||zhOf(en,pos);
 function synonyms(card){
  const known=detailOf(card)?.syn,word=card.entries[0],en=norm(word.en),pos=String(word.pos||'');
  const groups=(global.WORDSTUDIO_SYNONYMS||[]).filter(s=>{
   return s.answers.some(a=>norm(a)===en)&&(!E?.synFits||E.synFits(s,pos));
  }).map(s=>({context:(s.prompt.match(/「(.+?)」/)||[])[1]||'',note:s.note||'',
   items:s.answers.filter(a=>norm(a)!==en).map(a=>({en:a,zh:glossOf(known,a,pos)}))}));
  const more=[];append(more,known,groups.flatMap(g=>g.items));
  return more.length?[...groups,{context:'',note:'',items:more}]:groups;
 }
 function antonyms(card){
  const find=global.antonymFor;
  if(typeof find!=='function')return [];
  const ask=arg=>{try{const r=find(arg);return Array.isArray(r)?r.filter(x=>typeof x==='string'&&x.trim()):[];}catch(error){return [];}};
  let list=card.entries.flatMap(ask);
  if(!list.length)list=ask(card.entries[0].en); // 字庫若以英文字串查詢也相容
  const seen=new Set();
  const word=card.entries[0],known=detailOf(card)?.ant;
  const result=scoped(word,list.filter(x=>!seen.has(norm(x))&&seen.add(norm(x))).map(en=>({en,zh:glossOf(known,en,word.pos)})));
  append(result,known);
  return result;
 }
 return {related,synonyms,antonyms,example:card=>{const word=card.entries[0],old=examples[norm(word.en)]||null;return details?details.exampleFor(word,old):old;}};
}

function highlight(sentence,en){
 const safe=v=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),text=String(en),forms=[safe(text)+'[a-z]{0,3}'];
 // 去 e 加 -ing、y 變 i 的變化形也標示。
 if(/^[a-z]{3,}e$/i.test(text))forms.push(safe(text.slice(0,-1))+'ing');
 if(/^[a-z]{2,}y$/i.test(text))forms.push(safe(text.slice(0,-1))+'ie[ds]');
 const m=new RegExp(`(^|[^A-Za-z])(${forms.join('|')})(?![A-Za-z])`,'i').exec(sentence);
 if(!m)return esc(sentence);
 const at=m.index+m[1].length;
 return esc(sentence.slice(0,at))+`<mark>${esc(m[2])}</mark>`+esc(sentence.slice(at+m[2].length));
}

// 供測試檢查卡片內容，不需要 DOM。
global.WordCardLibrary={makeBook,makeCards,makeLibrary};
global.createCards=function createCards({root,words,isHard,toggleHard,wrong,grade}){
 const book=makeBook(words),library=makeLibrary(words);
 const days=uniq(words.map(w=>Number(w.day))).sort((a,b)=>a-b);
 const state={days:new Set(),mode:'all',deck:[],index:0,revealed:new Set(),graded:new Map(),touched:false,subset:false};
 let drag=null,suppressClick=false;

 const hardOf=card=>card.entries.some(e=>Boolean(isHard(e)));
 const wrongOf=card=>Math.max(0,...card.entries.map(e=>Number(wrong(e))||0));
 const current=()=>state.deck[state.index]||null;
 const calm=()=>Boolean(global.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

 root.classList.add('fc');
 if(!root.hasAttribute('aria-labelledby')&&!root.hasAttribute('aria-label'))root.setAttribute('aria-label','單字卡');
 root.innerHTML=`
<header class="fc-head"><div><div class="eyebrow"><span class="eyebrow-line"></span> RECALL BEFORE YOU REVEAL</div><h1>One word <em>at a time.</em></h1></div><p>先在心裡說出意思，再揭曉答案。<br>誠實自評，忘掉的字會回來找你。</p></header>
<div class="fc-filters">
 <div class="fc-day"><span class="fc-label" aria-hidden="true">DAY</span><button type="button" class="fc-day-button" data-fc="days" aria-expanded="false" aria-label="選擇 DAY"><span class="fc-day-text"></span></button>
  <div class="fc-day-panel" role="group" aria-label="DAY 可複選" hidden><label><input type="checkbox" value="all"><span>全部 DAY</span></label>${days.map(d=>`<label><input type="checkbox" value="${d}"><span>DAY ${d}</span></label>`).join('')}</div></div>
 <div class="fc-modes" role="group" aria-label="篩選單字">${MODES.map(([id,name,hint])=>`<button type="button" data-fc="mode" data-fc-value="${id}" title="${hint}"><span>${name}</span><b></b></button>`).join('')}</div>
</div>
<div class="fc-progress"><span class="fc-count"></span><div class="fc-bar" aria-hidden="true"><i></i></div><span class="fc-score"></span></div>
<div class="fc-stage"></div>
<div class="fc-controls" role="group" aria-label="單字卡操作"></div>
<p class="fc-keys"><span><kbd>←</kbd><kbd>→</kbd> 換卡</span><span><kbd>Space</kbd> 揭曉</span><span><kbd>1</kbd> 忘了</span><span><kbd>2</kbd> 記得</span><span><kbd>H</kbd> 難字</span></p>
<p class="sr-only" role="status" aria-live="polite"></p>`;
 const $=s=>root.querySelector(s);
 const stage=$('.fc-stage'),controls=$('.fc-controls'),live=$('[role="status"]'),panel=$('.fc-day-panel'),dayButton=$('.fc-day-button');

 /* ---------- 牌組 ---------- */
 // 四種篩選共用一次掃描；錯次、難字或 DAY 可能改變時由 survey() 重算。
 let decks=null,scope=null,scopeCards=[];
 // 只有 DAY 選擇改變才重新合併；自評與標記難字沿用同一批卡片。
 function cardsInScope(){
  const next=[...state.days].sort((a,b)=>a-b).join();
  if(next!==scope){scope=next;scopeCards=makeCards(book,state.days);}
  return scopeCards;
 }
 function survey(){
  const all=cardsInScope(),hard=[],missed=[],either=[];
  for(const card of all){
   const n=wrongOf(card),marked=hardOf(card);
   if(marked)hard.push(card);
   if(n)missed.push({card,n});
   if(n||marked)either.push({card,n});
  }
  // 排序穩定，同錯次維持教材順序。
  const ranked=items=>items.sort((a,b)=>b.n-a.n).map(x=>x.card);
  decks={all,hard,wrong:ranked(missed),either:ranked(either)};
 }
 const select=mode=>decks[mode];
 function startRound(deck){
  state.subset=Boolean(deck);state.deck=deck||select(state.mode);
  state.index=0;state.revealed=new Set();state.graded=new Map();state.touched=false;
 }
 // 外部資料變動時更新尚未看到的牌；正在看與已自評的牌不會突然消失或重排。
 function syncDeck(){
  if(state.subset)return;
  if(!state.touched){startRound();return;}
  const kept=state.deck.filter((c,i)=>i<=state.index||state.graded.has(c.key)),have=new Set(kept.map(c=>c.key));
  state.deck=[...kept,...select(state.mode).filter(c=>!have.has(c.key))];
 }

 /* ---------- 畫面 ---------- */
 const list=(items,tagged)=>`<ul class="fc-list">${items.map(x=>`<li><div><b lang="en">${breakable(x.en)}</b>${x.pos&&x.pos!=='搭配'?`<small>${esc(x.pos)}</small>`:''}${tagged&&x.tag?`<i>${x.tag}</i>`:''}</div>${x.zh?`<span>${esc(x.zh)}</span>`:''}</li>`).join('')}</ul>`;
 const block=(title,en,body,cls='')=>`<section class="fc-block ${cls}"><h3>${title}<span lang="en">${en}</span></h3>${body}</section>`;
 const none='<p class="fc-none">題庫尚無資料</p>';

 function answerHTML(card){
  const word=card.entries[0],example=library.example(card),rel=library.related(card),syn=library.synonyms(card),ant=library.antonyms(card);
  const notes=uniq(card.entries.map(e=>e.note).filter(Boolean));
  const senses=global.WordDetails?.sensesOf(word);
  let html=senses?senses.map(([pos,zh])=>`<p class="fc-meaning"><small class="pos-tag">${esc(pos)}</small>${esc(zh)}</p>`).join(''):`<p class="fc-meaning">${esc(meanings(card.entries.map(e=>e.zh))||'中文意思待補')}</p>`;
  if(notes.length)html+=`<p class="fc-note">${notes.map(esc).join('<br>')}</p>`;
  if(example)html+=`<figure class="fc-example"><p lang="en">${highlight(example[0],word.en)}</p>${example[1]?`<figcaption>${esc(example[1])}</figcaption>`:''}</figure>`;
  html+='<div class="fc-blocks">';
  html+=block('同義字','SYNONYMS',syn.length?syn.map(s=>`${s.context?`<p class="fc-context">語境：${esc(s.context)}</p>`:''}${list(s.items)}${s.note?`<p class="fc-tip">${esc(s.note)}</p>`:''}`).join(''):none);
  html+=block('反義字','ANTONYMS',ant.length?list(ant):none,'is-ant');
  if(rel.forms.length)html+=block('母子字','WORD FAMILY',list(rel.forms,true),'is-form');
  if(rel.preps.length)html+=block('介系詞用法','PREPOSITIONS',list(rel.preps),'is-prep');
  if(rel.uses.length)html+=block('相關片語','PHRASES',list(rel.uses),'is-use');
  if(rel.frames.length)html+=block('搭配重點','IN USE',`<ul class="fc-list">${rel.frames.map(g=>`<li><div><b lang="en">${esc(g.frame).replace('___',`<em>${esc(g.answer)}</em>`)}</b><small>${esc(g.kind)}</small></div>${g.explain?`<span>${esc(g.explain)}</span>`:''}</li>`).join('')}</ul>`,'is-prep');
  return html+'</div>';
 }
 function cardHTML(card){
  const word=card.entries[0],open=state.revealed.has(card.key),hard=hardOf(card),n=wrongOf(card),result=state.graded.get(card.key);
  const len=word.en.length,size=len>24?'is-long':len>10?'is-medium':'';
  return `<article class="fc-card ${open?'is-open':''}" tabindex="-1" aria-label="${esc(word.en)}">
<div class="fc-card-top"><span>${uniq(card.entries.map(e=>'DAY '+e.day)).join(' · ')}<i aria-hidden="true">/</i>${uniq(card.entries.map(e=>e.level)).map(esc).join(' · ')}</span><span class="fc-card-side">${n?`<b class="fc-wrong">錯 ${n} 次</b>`:''}<button type="button" class="fc-star" data-fc="hard" aria-pressed="${hard}" aria-label="${hard?'取消':'標記'}${esc(word.en)}為難字" title="難字 (H)">${hard?'★':'☆'}</button></span></div>
<div class="fc-face"><h2 class="fc-word ${size}" lang="en">${breakable(word.en)}</h2><p class="fc-pos">${esc(word.pos)}</p>${result===undefined?'':`<span class="fc-stamp ${result?'is-good':'is-bad'}">${result?'記得':'忘了'}</span>`}${open?'':'<p class="fc-prompt">想起意思了嗎？<span>點卡片揭曉</span></p>'}</div>
${open?`<div class="fc-answer"><div class="fc-answer-inner">${answerHTML(card)}</div></div>`:''}
</article>`;
 }
 function endHTML(){
  if(!state.deck.length){const [title,text]=EMPTY[state.mode];
   return `<article class="fc-card fc-end" tabindex="-1"><h2>${title}</h2><p>${text}</p>${state.mode==='all'&&!state.days.size?'':'<div class="fc-end-actions"><button type="button" class="fc-main" data-fc="show-all">看全部單字</button></div>'}</article>`;}
  const good=[...state.graded.values()].filter(Boolean).length,bad=state.graded.size-good,skip=state.deck.length-state.graded.size;
  return `<article class="fc-card fc-end" tabindex="-1"><div class="eyebrow"><span class="eyebrow-line"></span> ROUND COMPLETE</div><h2>這一輪看完了</h2><dl><div class="is-good"><dt>記得</dt><dd>${good}</dd></div><div class="is-bad"><dt>忘了</dt><dd>${bad}</dd></div><div><dt>未自評</dt><dd>${skip}</dd></div></dl><div class="fc-end-actions">${bad?`<button type="button" class="fc-main" data-fc="review">複習忘了的 ${bad} 張</button>`:''}<button type="button" class="${bad?'fc-quiet':'fc-main'}" data-fc="restart">${state.subset?'回到完整牌組':'再來一輪'}</button></div></article>`;
 }
 function controlsHTML(){
  const card=current();if(!state.deck.length)return '';
  const arrow=(act,label,glyph,off)=>`<button type="button" class="fc-arrow" data-fc="${act}" aria-label="${label}" ${off?'disabled':''}>${glyph}</button>`;
  let middle='<span class="fc-done">按 ← 可回看卡片</span>';
  if(card){
   const result=state.graded.get(card.key);
   if(result!==undefined)middle=`<span class="fc-done ${result?'is-good':'is-bad'}">本輪已自評：${result?'記得':'忘了'}</span>`;
   else if(state.revealed.has(card.key))middle='<button type="button" class="fc-forgot" data-fc="forgot">忘了</button><button type="button" class="fc-remember" data-fc="remember">記得</button>';
   else middle='<button type="button" class="fc-main" data-fc="reveal">揭曉答案</button>';
  }
  return arrow('prev','上一張','←',state.index===0)+`<div class="fc-middle">${middle}</div>`+arrow('next','下一張','→',!card);
 }
 function renderFilters(){
  const picked=[...state.days].sort((a,b)=>a-b);
  $('.fc-day-text').textContent=picked.length?'DAY '+picked.join('、'):'全部';
  for(const box of panel.querySelectorAll('input'))box.checked=box.value==='all'?!picked.length:state.days.has(Number(box.value));
  for(const button of root.querySelectorAll('[data-fc="mode"]')){
   button.setAttribute('aria-pressed',String(button.dataset.fcValue===state.mode));
   button.querySelector('b').textContent=select(button.dataset.fcValue).length;
  }
 }
 function render(){
  drag=null;
  const active=global.document.activeElement,held=stage.contains(active)||controls.contains(active)?active.dataset.fc||'card':null;
  const card=current(),total=state.deck.length,good=[...state.graded.values()].filter(Boolean).length;
  stage.querySelectorAll('.fc-card:not(.fc-ghost)').forEach(n=>n.remove());
  stage.insertAdjacentHTML('afterbegin',card?cardHTML(card):endHTML());
  controls.innerHTML=controlsHTML();controls.hidden=!total;
  $('.fc-count').innerHTML=total?`<b>${Math.min(state.index+1,total)}</b> / ${total}${state.subset?' · 複習忘了的':''}`:'0 張';
  $('.fc-bar i').style.width=(total?Math.min(state.index+(card?1:0),total)/total*100:0)+'%';
  $('.fc-score').textContent=state.graded.size?`記得 ${good} · 忘了 ${state.graded.size-good}`:'';
  if(held){const next=root.querySelector(`.fc-card:not(.fc-ghost) [data-fc="${held}"]:not(:disabled),.fc-controls [data-fc="${held}"]:not(:disabled)`)||cardNode();next?.focus({preventScroll:true});}
 }
 const cardNode=()=>stage.querySelector('.fc-card:not(.fc-ghost)');
 function refresh(reset=false){survey();if(reset===true){state.mode="all";startRound()}else syncDeck();renderFilters();render();}

 /* ---------- 動作 ---------- */
 function announce(){const card=current();live.textContent=card?`第 ${state.index+1} 張，共 ${state.deck.length} 張：${card.entries[0].en}`:state.deck.length?'這一輪看完了':EMPTY[state.mode][0];}
 // 舊卡複製成殘影滑出，新卡同時滑入；狀態立即更新，連按也不會漏拍。
 function slide(direction,change){
  const old=cardNode(),from=drag?.dx||0;
  stage.querySelectorAll('.fc-ghost').forEach(n=>n.remove());
  let ghost=null;
  if(old&&!calm()&&old.animate){
   ghost=old.cloneNode(true);ghost.classList.add('fc-ghost');ghost.inert=true;ghost.setAttribute('aria-hidden','true');
   ghost.style.transform='';ghost.style.height=Math.min(old.offsetHeight,global.innerHeight)+'px';
  }
  change();render();
  const node=cardNode();
  if(ghost){
   stage.append(ghost);
   const distance=stage.offsetWidth*.75;
   const out=ghost.animate([{transform:`translateX(${from}px) rotate(${from/60}deg)`,opacity:1},{transform:`translateX(${-direction*distance}px) rotate(${-direction*5}deg)`,opacity:0}],{duration:280,easing:'cubic-bezier(.4,0,.7,.4)',fill:'forwards'});
   out.onfinish=()=>ghost.remove();setTimeout(()=>ghost.remove(),600);
   node.animate([{transform:`translateX(${direction*56}px) scale(.975)`,opacity:0},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  const margin=parseFloat(getComputedStyle(stage).scrollMarginTop)||0;
  // DAY 選單開著複選時不捲動頁面，以免選單跳走。
  if(panel.hidden&&stage.getBoundingClientRect().top<margin)stage.scrollIntoView({block:'start',behavior:'instant'});
  announce();
 }
 function move(step){
  const target=state.index+step;
  if(target<0||target>state.deck.length||!state.deck.length)return false;
  state.touched=true;slide(step,()=>{state.index=target;});return true;
 }
 function reveal(){
  const card=current();if(!card||state.revealed.has(card.key))return;
  state.touched=true;state.revealed.add(card.key);render();
  const answer=$('.fc-card:not(.fc-ghost) .fc-answer');
  if(!calm()&&answer.animate){
   const height=answer.offsetHeight;
   answer.animate([{height:'0px',opacity:0},{height:height+'px',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  live.textContent=`${card.entries[0].en}：${meanings(card.entries.map(e=>e.zh))||'中文意思待補'}`;
 }
 function rate(remembered){
  const card=current();if(!card||!state.revealed.has(card.key)||state.graded.has(card.key))return;
  // 先鎖定再通知，外部若在 grade 內同步呼叫刷新函式也不會重複計次。
  state.touched=true;state.graded.set(card.key,remembered);
  grade(card.entries[0],remembered);
  refresh();move(1);
 }
 function star(){
  const card=current();if(!card)return;
  state.touched=true;const target=!hardOf(card);
  for(const entry of card.entries)if(Boolean(isHard(entry))!==target)toggleHard(entry);
  refresh();live.textContent=`${card.entries[0].en}${target?'已標記為難字':'已取消難字'}`;
 }
 function newRound(deck){slide(1,()=>{survey();startRound(deck);renderFilters();});}
 function openDays(open){
  panel.hidden=!open;dayButton.setAttribute('aria-expanded',String(open));
  if(open)panel.scrollIntoView({block:'nearest',behavior:'instant'}); // 矮螢幕上讓選單底部進入畫面
 }

 const actions={
  prev:()=>move(-1),next:()=>move(1),reveal,hard:star,forgot:()=>rate(false),remember:()=>rate(true),
  days:()=>openDays(panel.hidden),restart:()=>newRound(),
  review:()=>newRound(state.deck.filter(c=>state.graded.get(c.key)===false)),
  'show-all':()=>{state.days.clear();state.mode='all';newRound();}
 };
 root.addEventListener('click',event=>{
  if(suppressClick){suppressClick=false;event.preventDefault();return;}
  const button=event.target.closest('[data-fc]');
  if(button){
   if(button.dataset.fc==='mode'){if(state.mode!==button.dataset.fcValue||state.subset){state.mode=button.dataset.fcValue;newRound();}}
   else actions[button.dataset.fc]?.();
   return;
  }
  if(event.target.closest('.fc-card:not(.fc-end)'))reveal();
 });
 panel.addEventListener('change',event=>{
  const {value,checked}=event.target;
  if(value==='all')state.days.clear();
  else{
   checked?state.days.add(Number(value)):state.days.delete(Number(value));
   if(state.days.size===days.length)state.days.clear();
  }
  newRound();
 });
 global.document.addEventListener('pointerdown',event=>{if(!panel.hidden&&!event.target.closest?.('.fc-day'))openDays(false);});
 $('.fc-day').addEventListener('focusout',event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))openDays(false);});

 /* ---------- 滑動：觸控隨時可用；滑鼠僅在揭曉前拖曳，揭曉後保留選字 ---------- */
 stage.addEventListener('pointerdown',event=>{
  suppressClick=false;
  const node=event.target.closest('.fc-card:not(.fc-ghost)');
  if(!node||!state.deck.length||!event.isPrimary||event.button!==0||event.target.closest('button'))return;
  if(event.pointerType==='mouse'&&node.classList.contains('is-open'))return;
  drag={id:event.pointerId,node,x:event.clientX,y:event.clientY,time:event.timeStamp,dx:0,on:false};
 });
 stage.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const x=event.clientX-drag.x,y=event.clientY-drag.y;
  if(!drag.on){
   if(Math.abs(x)<8&&Math.abs(y)<8)return;
   if(Math.abs(x)<=Math.abs(y)){drag=null;return;}
   drag.on=true;drag.node.classList.add('is-dragging');
   try{stage.setPointerCapture(event.pointerId);}catch(error){/* 指標已離開 */}
  }
  const blocked=(x>0&&state.index===0)||(x<0&&state.index>=state.deck.length);
  drag.dx=blocked?x*.22:x;
  drag.node.style.transform=`translateX(${drag.dx}px) rotate(${drag.dx/60}deg)`;
 });
 function endDrag(event){
  if(!drag||drag.id!==event.pointerId)return;
  if(!drag.on){drag=null;return;}
  const {node,dx,time}=drag,speed=Math.abs(dx)/Math.max(1,event.timeStamp-time);
  const enough=event.type==='pointerup'&&(Math.abs(dx)>Math.min(110,stage.offsetWidth*.24)||(Math.abs(dx)>34&&speed>.45));
  if(event.type==='pointerup'){suppressClick=true;setTimeout(()=>{suppressClick=false;},0);}
  if(enough&&move(dx<0?1:-1))return;
  drag=null;node.classList.remove('is-dragging');node.style.transform='';
  if(!calm()&&node.animate)node.animate([{transform:`translateX(${dx}px) rotate(${dx/60}deg)`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.9,.3,1.2)'});
 }
 stage.addEventListener('pointerup',endDrag);
 stage.addEventListener('pointercancel',endDrag);

 /* ---------- 鍵盤：僅在本頁可見時作用 ---------- */
 global.document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey||!root.getClientRects().length)return;
  if(event.key==='Escape'&&!panel.hidden){openDays(false);dayButton.focus();return;}
  const target=event.target;
  if(target?.closest?.('input,textarea,select,[contenteditable="true"],dialog'))return;
  const press=event.key===' '||event.key==='Enter';
  // 已選取的篩選鈕再按一次沒有作用，因此剛選完篩選就能直接用空白鍵揭曉。
  if(press&&target?.closest?.('button,a,summary')&&!target.closest('[data-fc="mode"][aria-pressed="true"]'))return;
  if(event.repeat&&!event.key.startsWith('Arrow'))return;
  const card=current(),open=card&&state.revealed.has(card.key);
  let run=null;
  if(event.key==='ArrowLeft')run=actions.prev;
  else if(event.key==='ArrowRight')run=actions.next;
  else if(press&&card&&!open)run=reveal;
  else if(event.key==='Enter'&&card&&state.graded.has(card.key))run=actions.next;
  else if(event.key==='1'&&open)run=actions.forgot;
  else if(event.key==='2'&&open)run=actions.remember;
  else if(event.key.toLowerCase()==='h'&&card)run=star;
  if(run){event.preventDefault();run();}
 });

 survey();startRound();renderFilters();render();
 return refresh;
};
})(window);

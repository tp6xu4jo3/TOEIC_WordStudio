/* 可單獨測試的字族整理與出題引擎；不使用瀏覽器儲存空間。 */
(function(global){
'use strict';
const norm=s=>String(s??'').normalize('NFKC').trim().toLocaleLowerCase('en');
// 詞庫文字固定且會重複比對；快取正規化與切詞結果，數千筆時不必每題重算。
const memo=fn=>{const cache=new Map();return s=>{let value=cache.get(s);if(value===undefined)cache.set(s,value=fn(s));return value;};};
const enKey=memo(norm);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
const tokens=memo(s=>String(s??'').replace(/[（）()]/g,'').split(/[；;／/、，,]/).map(x=>x.replace(/[\s…\-・。！!]+/g,'').trim()).filter(x=>x.length>=2));
const overlap=(a,b)=>tokens(a).some(x=>tokens(b).some(y=>x===y||(Math.min(x.length,y.length)>=3&&(x.includes(y)||y.includes(x)))));
const posHead=p=>String(p||'').split(/[／\s]/)[0];
// include 要查錯次，成本最高，放在最後判斷。
const match=(w,f={})=> (!f.day||f.day==='all'||String(w.day)===String(f.day))&&(!f.level||f.level==='all'||w.level===f.level)&&(!f.type||f.type==='all'||w.type===f.type)&&(!f.unfamiliar||w.unfamiliar)&&(!f.include||f.include(w));
function topPick(items,score){
 let best=-Infinity,top=[];
 for(const item of items){const value=score(item);if(value>best){best=value;top=[item];}else if(value===best)top.push(item);}
 return pick(top);
}
// 先出近期沒出過的題。題池小到全部出過時，錯題優先模式改選最久沒出現的一題，
// 整池依序輪替；若仍取最高錯次，會一直停在同一題。
function reviewPick(items,filter,recent,keyOf,score){
 const last=new Map(recent.map((key,index)=>[key,index]));
 const fresh=items.filter(item=>!last.has(keyOf(item)));
 if(!filter.priority)return pick(fresh.length?fresh:items);
 return fresh.length?topPick(fresh,score):topPick(items,item=>-last.get(keyOf(item)));
}
// 同義題組在題目中限定詞性時，同拼法的其他詞性不套用。
const synFits=(group,pos)=>{
 const kind=(group.prompt.match(/哪些(動詞|名詞|形容詞|副詞)/)||[])[1],own=String(pos||'').split('／');
 return !kind||!own.some(p=>/^(動詞|名詞|形容詞|副詞)$/.test(p))||own.includes(kind);
};
const synEntry=(index,group,term)=>(index.get(norm(term))||[]).find(w=>synFits(group,w.pos));
const byTerm=words=>{const map=new Map();for(const w of words){const k=enKey(w.en);if(map.has(k))map.get(k).push(w);else map.set(k,[w]);}return map;};
const pool=(words,filter)=>words.filter(w=>match(w,filter));
function makeFamilies(words,definitions){
 const byEn=new Map();for(const w of words){let k=norm(w.en);if(!byEn.has(k))byEn.set(k,[]);byEn.get(k).push(w);}
 const assigned=new Set(),groups=[];
 const insert=(arr,term,relation)=>{for(const w of byEn.get(norm(term))||[]){if(assigned.has(w.id))continue;assigned.add(w.id);arr.push({...w,relation});}};
 for(const def of definitions){let entries=[];insert(entries,def.head,'root');for(const key of ['forms','preps','uses'])for(const term of def[key]||[])insert(entries,term,key);
  if(entries.length)groups.push({id:norm(def.head),head:def.head,entries,curated:true,virtual:!byEn.has(norm(def.head))});
 }
 // 未列入字族表者依拼法成組；意思無關的同拼詞條各自成組。
 const familyKey=global.WordDetails?.familyKey||(w=>norm(w.en)),rest=new Map();
 for(const w of words)if(!assigned.has(w.id)){const k=familyKey(w);if(!rest.has(k))rest.set(k,[]);rest.get(k).push(w);}
 for(const [key,items] of rest){const entries=items.map(w=>({...w,relation:'root'}));if(entries.length){entries.forEach(w=>assigned.add(w.id));groups.push({id:key,head:items[0].en,entries,curated:false,virtual:false});}}
 groups.sort((a,b)=>a.head.localeCompare(b.head,'en'));
 return groups;
}
// 保留原始詞條索引，作為字族首次出現位置與個別詞條編號。
function bookSequence(words){
 return words.map((word,index)=>({word,index})).sort((a,b)=>{
  const day=Number(a.word.day)-Number(b.word.day);if(day)return day;
  const hasRow=w=>w.row!==null&&w.row!==undefined&&Number.isFinite(Number(w.row));
  if(hasRow(a.word)&&hasRow(b.word)){
   const diff=Number(a.word.row)-Number(b.word.row);if(diff)return diff;
  }
  return a.index-b.index;
 }).map(item=>item.word);
}
// 按字族在教材中首次出現的位置排序，同族相連且母字在最前。
function bookRuns(words,families,filter={},search=''){
 const ordered=bookSequence(words),positions=new Map(),ordinals=new Map(),dayCounts=new Map();
 for(const [index,word] of ordered.entries()){
  positions.set(word.id,index);
  const day=Number(word.day),ordinal=(dayCounts.get(day)||0)+1;
  dayCounts.set(day,ordinal);ordinals.set(word.id,ordinal);
 }
 const relationRank={root:0,forms:1,preps:2,uses:3},terms=norm(search);
 const result=[];
 for(const family of families){
  const eligible=family.entries.filter(word=>match(word,filter));
  if(!eligible.length)continue;
  if(terms&&!norm(family.head).includes(terms)&&!eligible.some(word=>
   [word.en,word.zh,word.pos,word.note].some(value=>norm(value).includes(terms))))continue;
  const first=eligible.reduce((a,b)=>positions.get(a.id)<positions.get(b.id)?a:b);
  const shown=eligible.sort((a,b)=>{
   const rank=(relationRank[a.relation]??4)-(relationRank[b.relation]??4);
   return rank||positions.get(a.id)-positions.get(b.id);
  }).map(word=>({...word,bookNo:ordinals.get(word.id),rows:[word.id],
   days:[word.day],levels:[word.level]}));
  result.push({g:family,shown,day:Number(first.day),anchor:positions.get(first.id)});
 }
 result.sort((a,b)=>a.anchor-b.anchor);
 for(let i=0;i<result.length;i++)result[i].dayStart=i===0||result[i-1].day!==result[i].day;
 return result;
}
function chooseFoils(words,correct,mode,count=3){
 const own=enKey(correct.en);
 const choices=shuffle(words.filter(x=>x.zh&&enKey(x.en)!==own&&!overlap(x.zh,correct.zh)&&x.zh!==correct.zh))
 .map(w=>({w,score:(posHead(w.pos)===posHead(correct.pos)?7:0)+(w.type===correct.type?3:0)+(w.level===correct.level?1:0)+Math.random()*3}))
 .sort((a,b)=>b.score-a.score);
 const picked=[];
 for(const {w} of choices){if(mode==='en-zh'&&picked.some(x=>overlap(x.zh,w.zh)))continue;if(mode==='zh-en'&&picked.some(x=>norm(x.en)===norm(w.en)))continue;picked.push(w);if(picked.length>=count)break;}
 return picked;
}
function buildWordQ(words,filter,mode,recent=[]){
 const candidates=pool(words,filter).filter(w=>w.en&&w.zh);
 if(!candidates.length)return null;
 const answer=reviewPick(candidates,filter,recent,w=>enKey(w.en)+'::'+w.pos,filter.priority);
 const wrong=chooseFoils(words,answer,mode,3);if(wrong.length<3)return null;
 const options=shuffle([answer,...wrong]).map(w=>({text:mode==='en-zh'?w.zh:w.en,entry:w,correct:w.id===answer.id}));
 return {mode,source:answer.en,answer,options,correctIndices:options.flatMap((o,i)=>o.correct?[i]:[]),
  clue:mode==='en-zh'?'哪一項是最符合的中文解釋？':'哪一個英文符合這個中文意思？',
  prompt:mode==='en-zh'?answer.en:answer.zh,sourceKey:norm(answer.en)+'::'+answer.pos,
  detail:answer.note?'原題庫補充：'+answer.note:''};
}
function buildSynQ(words,synonyms,filter,recent=[]){
 const chosen=byTerm(pool(words,filter)),all=byTerm(words);
 const selected=(g,term)=>synEntry(chosen,g,term),whole=(g,term)=>synEntry(all,g,term);
 const eligible=synonyms.map(g=>({...g,valid:g.answers.filter(a=>filter.include?whole(g,a):selected(g,a))}))
 .filter(g=>g.valid.length>=2&&g.valid.some(a=>selected(g,a))&&g.foils.filter(x=>whole(g,x)).length>=6-g.valid.length);
 if(!eligible.length)return null;
 const item=reviewPick(eligible,filter,recent,g=>g.id,g=>Math.max(...g.valid.map(a=>filter.priority(selected(g,a)))));
 const terms=shuffle([...item.valid,...shuffle(item.foils.filter(x=>whole(item,x)&&!item.valid.includes(x))).slice(0,6-item.valid.length)]);
 const options=terms.map(text=>({text,entry:selected(item,text)||whole(item,text),correct:item.valid.includes(text)}));
 return {mode:'syn',source:item.id,sourceKey:item.id,clue:'請選出所有符合下列語境的詞彙',prompt:item.prompt,
  options,correctIndices:options.flatMap((o,i)=>o.correct?[i]:[]),detail:item.note};
}
// 一次掃過詞庫，取得每個搭配考點在目前範圍內的第一筆來源詞條。
function grammarOrigins(words,items,filter){
 const sources=new Set(items.map(p=>enKey(p.source))),origins=new Map();
 for(const word of words){
  const key=enKey(word.en);
  if(sources.has(key)&&!origins.has(key)&&match(word,filter))origins.set(key,word);
 }
 return origins;
}
function buildGrammarQ(words,items,filter,recent=[]){
 const origins=grammarOrigins(words,items,filter);
 const eligible=items.filter(p=>origins.has(enKey(p.source)));
 if(!eligible.length)return null;
 const item=reviewPick(eligible,filter,recent,p=>p.source,p=>filter.priority(origins.get(enKey(p.source))));
 const origin=origins.get(enKey(item.source));
 const options=shuffle(item.choices).map(text=>({text,correct:text===item.answer}));
 return {mode:'grammar',source:item.source,sourceKey:item.source,answer:origin,
  kind:item.kind,clue:origin?.zh||'完成固定搭配',prompt:item.frame,
  options,correctIndices:options.flatMap((o,i)=>o.correct?[i]:[]),
  detail:(item.explain?item.explain+'　':'')+(origin?.note?'原題庫補充：'+origin.note:'')};
}
function availableCount(words,grammar,synonyms,filter,mode){
 if(mode==='grammar'){const origins=grammarOrigins(words,grammar,filter);return grammar.filter(q=>origins.has(enKey(q.source))).length;}
 if(mode==='syn'){const chosen=byTerm(pool(words,filter));return synonyms.filter(g=>g.answers.filter(x=>synEntry(chosen,g,x)).length>=(filter.include?1:2)).length;}
 return pool(words,filter).length;
}
global.WordEngine={norm,synFits,shuffle,overlap,match,pool,makeFamilies,bookSequence,bookRuns,buildWordQ,buildSynQ,buildGrammarQ,availableCount};
})(typeof window!=='undefined'?window:globalThis);

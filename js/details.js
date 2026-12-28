/* 解析 data/details/NN.txt（Day 1–30 的例句、同反義、字族、片語與介系詞搭配）。
 * 每行八欄：詞條|英文例句|中文翻譯|同義|反義|字族|片語|介系詞
 * 後五欄可留空；多筆以分號隔開，每筆寫成「英文=中文」，字族為「英文=n. 中文」。
 * 同拼不同詞性的詞條依 data/homographs.js 過濾，見 relationsFor 與 exampleFor。
 * 本檔不使用 DOM，網站、測試與 scripts/check_details.cjs 共用。 */
(function(global){
'use strict';
const norm=v=>String(v??'').normalize('NFKC').trim().toLocaleLowerCase('en');
const FIELDS=['syn','ant','family','phrases','preps'];
const POS={n:'名詞',v:'動詞',adj:'形容詞',adv:'副詞',prep:'介系詞',conj:'連接詞',pron:'代名詞'};

function parseItem(text,isFamily,at){
 const cut=text.indexOf('=');
 const en=text.slice(0,cut).trim();let zh=text.slice(cut+1).trim(),pos='';
 if(cut<1||!en||!zh)throw new Error(`${at}：「${text}」應寫成 英文=中文`);
 if(isFamily){
  const m=/^((?:n|v|adj|adv|prep|conj|pron)\.(?:\/(?:n|v|adj|adv|prep|conj|pron)\.)*)\s*(.+)$/.exec(zh);
  if(!m)throw new Error(`${at}：字族「${text}」缺少詞性`);
  pos=m[1].split('/').map(p=>POS[p.replace('.','')]).join('／');zh=m[2];
 }
 return {en,pos,zh};
}
/* 回傳 [{en,example:[英,中],syn,ant,family,phrases,preps}]；任何一行格式錯誤就丟出例外。 */
function parse(text){
 const out=[];
 for(const [index,raw] of String(text).split(/\r?\n/).entries()){
  const line=raw.trim();
  if(!line||line.startsWith('#'))continue;
  const cells=line.split('|').map(x=>x.trim()),at=`第 ${index+1} 行 ${cells[0]}`;
  if(cells.length!==3+FIELDS.length)throw new Error(`${at}：應有 ${3+FIELDS.length} 欄，實際 ${cells.length} 欄`);
  if(!cells[0]||!cells[1]||!cells[2])throw new Error(`${at}：詞條與中英例句不可空白`);
  const row={en:cells[0],example:[cells[1],cells[2]]};
  FIELDS.forEach((field,i)=>{row[field]=cells[3+i].split(';').map(x=>x.trim()).filter(Boolean).map(x=>parseItem(x,field==='family',at));});
  out.push(row);
 }
 return out;
}
const store=new Map();
function add(rows){for(const row of rows)if(!store.has(norm(row.en)))store.set(norm(row.en),row);}
/* 相同拼法只寫一次，出現在其他 DAY 時共用。 */
const get=en=>store.get(norm(en))||null;
const WORD_CLASSES=new Set(['名詞','動詞','形容詞','副詞','介系詞','連接詞','代名詞','限定詞']);
/* 詞條的詞性清單；片語、慣用語等類型不是詞性，不列入。 */
const kinds=pos=>String(pos??'').split('／').map(x=>x.trim()).filter(x=>WORD_CLASSES.has(x));
/* 任一方沒有明確詞性時不視為衝突。 */
const compatible=(a,b)=>{const x=kinds(a),y=kinds(b);return !x.length||!y.length||x.some(k=>y.includes(k));};
const homograph=en=>{const table=global.WORDSTUDIO_HOMOGRAPHS||{},key=norm(en);return Object.hasOwn(table,key)?table[key]:null;};
/* 同拼不同詞性時只留下適用此詞條的項目；沒有標明詞性者不顯示，字族（isFamily）除外。
 * 兼類詞條會在項目上註明所屬詞性。 */
function scope(word,items,isFamily=false){
 const table=homograph(word.en);if(!table)return items||[];
 const own=kinds(word.pos);
 return (items||[]).flatMap(item=>{
  const pos=table.items?.[norm(item.en)];
  if(!pos)return isFamily?[item]:[];
  if(!compatible(word.pos,pos))return [];
  return [isFamily||own.length<2?item:{...item,pos}];
 });
}
/* 詞條可用的補充關係；沒有資料時為 null。 */
function relationsFor(word){
 const row=get(word.en);if(!row)return null;
 return Object.fromEntries(FIELDS.map(field=>[field,scope(word,row[field],field==='family')]));
}
/* 已有中英對照的例句優先；只有英文例句時改用本表的中英對照。
 * 同拼不同詞性時只用相符詞性的例句，Day 5 起的詞條優先用補充資料的例句。 */
function exampleFor(word,existing){
 const en=typeof word==='string'?word:word.en,detail=get(en)?.example,table=typeof word==='string'?null:homograph(en);
 if(!table)return existing?.[1]?existing:detail||existing||null;
 const found=Object.entries(table.examples).filter(([pos])=>compatible(word.pos,pos))
  .flatMap(([,value])=>value==='bank'||value==='detail'?[value]:value.includes('detail')?value:[value]);
 // 只有英文的既有例句，改用補充資料中同一句的中英對照。
 const bank=!existing?.[1]&&detail&&detail[0]===existing?.[0]?detail:existing;
 const pick=source=>source==='bank'?bank:source==='detail'?detail:source;
 if(Number(word.day)>=5)found.sort((a,b)=>(b==='detail')-(a==='detail'));
 return found.map(pick).find(Boolean)||null;
}
/* 兼類詞條依詞性分列的中文 [[詞性,中文]]；沒有分列資料時為 null。 */
function sensesOf(word){
 const senses=homograph(word.en)?.senses,own=kinds(word.pos);
 return senses&&own.length>1?own.filter(k=>senses[k]).map(k=>[k,senses[k]]):null;
}
/* 從 words 中取出與 pos 相符的中文；全部不符時沿用全部。 */
function meaningsFor(words,pos){
 const fit=words.filter(w=>compatible(w.pos,pos)),want=kinds(pos);
 return (fit.length?fit:words).flatMap(w=>{
  const senses=sensesOf(w)?.filter(([k])=>want.includes(k));
  return senses?.length?senses.map(x=>x[1]):[w.zh];
 });
}
/* 意思無關的同拼詞條（separate）依詞性分成不同字族。 */
function familyKey(word){return homograph(word.en)?.separate?norm(word.en)+'\u241f'+norm(word.pos):norm(word.en);}

global.WordDetails={FIELDS,norm,parse,add,get,kinds,compatible,scope,relationsFor,exampleFor,sensesOf,meaningsFor,familyKey};
})(typeof window!=='undefined'?window:globalThis);

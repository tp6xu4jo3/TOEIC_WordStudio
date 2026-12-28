/* 解析 data/details/NN.txt（Day 5–30 的例句、同反義、字族、片語與介系詞搭配）。
 * 每行八欄：詞條|英文例句|中文翻譯|同義|反義|字族|片語|介系詞
 * 後五欄可留空；多筆以分號隔開，每筆寫成「英文=中文」，字族為「英文=n. 中文」。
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
/* 已有中英對照的例句優先；只有英文例句時改用本表的中英對照。 */
function exampleFor(en,existing){return existing?.[1]?existing:get(en)?.example||existing||null;}

global.WordDetails={FIELDS,norm,parse,add,get,exampleFor};
})(typeof window!=='undefined'?window:globalThis);

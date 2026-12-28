/* 載入 data/days/01.json–30.json，併入 window.WORDSTUDIO_WORDS（保留同一個陣列參照）。
 * 用法：const failedDays = await window.loadCatalog();  // 例如 [7,19]；全部成功為 []
 * 不會 reject；單日失敗只略過該日。已載入的 DAY 不會重複加入，再呼叫一次只重試失敗的 DAY。
 * Day 1–4 的檔案自帶 id、row、unfamiliar 與 note，原樣保留；其餘 DAY 依順序接續編號。
 * 同時載入 data/details/NN.txt（Day 5–30） 到 WordDetails；失敗的 DAY 列在 window.WORDSTUDIO_DETAILS_FAILED，不影響詞條本身。 */
(function(global){
'use strict';
// FIXED_LAST：自帶 id 的最後一天；LAST_FIXED_ID：其最大 id，任一天載入失敗時其餘編號也不會改變或相撞。
const FIRST=1,LAST=30,FIXED_LAST=4,LAST_FIXED_ID=824,DETAILS_FIRST=5,LIMIT=4,TIMEOUT=15000;
// 以本檔位置推算資料夾，部署在 GitHub Pages 子路徑時也正確。
const BASE=new URL('../data/days/',global.document.currentScript.src),DETAILS=new URL('../details/',BASE);
// 中文與詞性可暫為空字串（資料待補），其餘欄位必須有內容。
const REQUIRED=['en','type','level'];

function parse(day,data){
 if(!Array.isArray(data)||!data.length)throw new Error('不是有內容的陣列');
 return data.map((item,index)=>{
  const at=`第 ${index+1} 筆`;
  if(!item||typeof item!=='object')throw new Error(at+'不是物件');
  const text={};
  for(const field of [...REQUIRED,'zh','pos']){
   if(typeof item[field]!=='string')throw new Error(`${at}缺少 ${field}`);
   text[field]=item[field].trim();
  }
  for(const field of REQUIRED)if(!text[field])throw new Error(`${at}的 ${field} 是空白`);
  // row 預設是該 DAY 檔案內從 1 起算的順序；排序只在同一 DAY 內比較 row。
  const word={row:index+1,day,en:text.en,zh:text.zh,type:text.type,pos:text.pos,level:text.level,unfamiliar:false,note:''};
  if(day>FIXED_LAST)return word;
  if(!Number.isInteger(item.id)||item.id<1||item.id>LAST_FIXED_ID||!(item.row===null||Number.isInteger(item.row))||typeof item.unfamiliar!=='boolean'||typeof item.note!=='string')throw new Error(at+'的 id、row、unfamiliar 或 note 格式不對');
  return {id:item.id,...word,row:item.row,unfamiliar:item.unfamiliar,note:item.note};
 });
}
async function fetchFile(url,read){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),TIMEOUT);
 try{
  const response=await fetch(url,{signal:abort.signal});
  if(!response.ok)throw new Error('HTTP '+response.status);
  return await read(response);
 }finally{clearTimeout(timer);}
}
const pad=day=>String(day).padStart(2,'0');
const fetchDay=day=>fetchFile(new URL(pad(day)+'.json',BASE),async r=>parse(day,await r.json()));
const fetchDetails=day=>fetchFile(new URL(pad(day)+'.txt',DETAILS),async r=>global.WordDetails.parse(await r.text()));
const detailed=new Set();
async function loadDetails(){
 const queue=[],loaded=new Map(),failed=[];
 for(let day=DETAILS_FIRST;day<=LAST;day++)if(!detailed.has(day))queue.push(day);
 async function worker(){
  while(queue.length){
   const day=queue.shift();
   try{loaded.set(day,await fetchDetails(day));}
   catch(error){failed.push(day);console.warn(`DAY ${day} 例句與字詞關係載入失敗：${error?.message||error}`);}
  }
 }
 await Promise.all(Array.from({length:LIMIT},worker));
 for(const [day,rows] of loaded){global.WordDetails.add(rows);detailed.add(day);}
 global.WORDSTUDIO_DETAILS_FAILED=failed.sort((a,b)=>a-b);
}
async function load(){
 const words=global.WORDSTUDIO_WORDS||(global.WORDSTUDIO_WORDS=[]);
 const present=new Set(words.map(w=>Number(w.day))),queue=[],loaded=new Map(),failed=[];
 for(let day=FIRST;day<=LAST;day++)if(!present.has(day))queue.push(day);
 async function worker(){
  while(queue.length){
   const day=queue.shift();
   try{loaded.set(day,await fetchDay(day));}
   catch(error){failed.push(day);console.warn(`DAY ${day} 載入失敗：${error?.message||error}`);}
  }
 }
 await Promise.all(Array.from({length:LIMIT},worker));
 // 全部回來後才依 DAY 順序編號，結果不受網路先後影響。
 let id=words.reduce((max,w)=>Math.max(max,Number(w.id)||0),LAST_FIXED_ID);
 for(const day of [...loaded.keys()].sort((a,b)=>a-b))for(const word of loaded.get(day))words.push(word.id?word:{id:++id,...word});
 return failed.sort((a,b)=>a-b);
}
let running=null;
global.loadCatalog=function loadCatalog(){
 return running||(running=Promise.all([load(),loadDetails()]).then(([failed])=>failed).finally(()=>{running=null;}));
};
})(window);

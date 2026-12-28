const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),ctx={window:{},Math,console};
const loadDay=day=>JSON.parse(fs.readFileSync(path.join(root,'data','days',String(day).padStart(2,'0')+'.json'),'utf8'));
ctx.window.WORDSTUDIO_WORDS=[1,2,3,4].flatMap(day=>loadDay(day).map(w=>({...w,day})));
for(const file of ['data/examples_extra.js','data/examples.js','data/families.js','data/grammar.js','data/synonyms.js','js/preferences.js','js/engine.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
const {WORDSTUDIO_WORDS:words,WORDSTUDIO_FAMILIES:familyDefs,WORDSTUDIO_GRAMMAR:grammar,WORDSTUDIO_SYNONYMS:synonyms,WordEngine:E}=ctx.window;
test('詞條與分類符合題庫；保留重複詞性與DAY',()=>{
 assert.equal(words.length,824);assert.equal(words.filter(w=>w.day===1).length,246);assert.equal(words.filter(w=>w.day===2).length,241);
 const day3=words.filter(w=>w.day===3),day4=words.filter(w=>w.day===4);
 if(day3.length||day4.length){assert.ok(day3.length>=80);assert.ok(day4.length>=80);
 const core3=day3.filter(w=>w.level==='核心');assert.equal(core3[0].en,'accustomed');assert.equal(core3[39].en,'concentrate');
 assert.equal(day3.filter(w=>w.level==='800').at(-1).en,"throw one's effort into");
 assert.equal(day3.filter(w=>w.level==='900').at(-1).en,'telecommute');}
 assert.equal(words.filter(w=>w.en==='associate').length,3);
});
test('母字分組無遺漏、無重覆、子項都在詞庫內；qualify 類別正確',()=>{
 const groups=E.makeFamilies(words,familyDefs),seen=groups.flatMap(x=>x.entries.map(w=>w.id));
 assert.equal(seen.length,words.length);assert.equal(new Set(seen).size,words.length);
 const found=groups.find(x=>x.head==='qualify');assert.ok(found);
 for(const term of ['qualified','qualification','qualifier','be qualified for','qualification for'])assert.ok(found.entries.some(x=>x.en===term),term);
 assert.ok(found.entries.some(x=>x.en==='be qualified for'&&x.relation==='preps'));
 assert.ok(!groups.find(x=>x.head==='apply').entries.some(x=>x.en==='appliance'));
 for(const spec of familyDefs)for(const child of [...spec.forms,...spec.preps,...spec.uses])assert.ok(words.some(w=>w.en===child),'群組出現題庫外項目：'+child);
});
test('母字與子字強制相連且母字永遠最前；字族按首次出現位置排序',()=>{
 const families=E.makeFamilies(words,familyDefs),runs=E.bookRuns(words,families,{},'');
 const seen=runs.flatMap(r=>r.shown.map(w=>w.id));
 assert.equal(seen.length,words.length);
 assert.equal(new Set(seen).size,words.length);
 assert.equal(runs.length,families.length,'每個字族只能顯示一次');
 assert.ok(runs.every((r,i)=>i===0||r.anchor>runs[i-1].anchor),'字族順序須依最早出現位置');
 assert.equal(runs[0].shown[0].en,'resume');
 for(const r of runs){
  const rootCount=r.shown.filter(x=>x.relation==='root').length;
  assert.ok(r.shown.slice(0,rootCount).every(x=>x.relation==='root'),r.g.head);
  assert.ok(r.shown.slice(rootCount).every(x=>x.relation!=='root'),r.g.head);
  assert.equal(r.anchor,Math.min(...r.g.entries.map(x=>words.findIndex(w=>w.id===x.id))));
 }
 const qualify=runs.find(r=>r.g.head==='qualify');assert.ok(qualify);
 assert.equal(qualify.shown[0].en,'qualify');
 for(const term of ['qualified','qualification','qualifier','be qualified for','qualification for'])
  assert.ok(qualify.shown.some(x=>x.en===term));
 const searched=E.bookRuns(words,families,{},'qualification');
 const group=searched.find(r=>r.g.head==='qualify');
 assert.ok(group);assert.equal(group.shown[0].en,'qualify');
 assert.ok(group.shown.some(x=>x.en==='qualified'));
 for(const day of [1,2,3,4]){
  const filtered=E.bookRuns(words,families,{day:String(day)},'');
  assert.ok(filtered.length>0);
  assert.ok(filtered.flatMap(r=>r.shown).every(w=>w.day===day));
  assert.equal(filtered.flatMap(r=>r.shown).length,words.filter(w=>w.day===day).length);
  assert.ok(filtered.every((r,i)=>i===0||r.anchor>filtered[i-1].anchor));
 }
 const unfamiliar=E.bookRuns(words,families,{unfamiliar:true},'');
 assert.ok(unfamiliar.flatMap(r=>r.shown).every(x=>x.unfamiliar));
});
test('搭配題都是單一空格、正確答案存在、選項無重複、考點屬於詞庫',()=>{
 assert.ok(grammar.length>=40);
 const names=new Set(words.map(w=>w.en));
 for(const item of grammar){
  assert.ok(names.has(item.source),'詞條不存在：'+item.source);
  assert.equal((item.frame.match(/___/g)||[]).length,1,item.frame);
  assert.equal(item.choices.length,4,item.frame);
  assert.equal(new Set(item.choices).size,4,item.frame);
  assert.ok(item.choices.includes(item.answer),item.frame);
 }
});
test('同義題組所有答案和干擾項都在詞庫內、內容互不重覆',()=>{
 const names=new Set(words.map(w=>w.en));
 for(const g of synonyms){const terms=[...g.answers,...g.foils];assert.equal(new Set(terms).size,terms.length);assert.ok(g.answers.length>=2);for(const name of terms)assert.ok(names.has(name),name);}
});
test('總共4000道隨機題選項唯一、正確答案數正確',()=>{
 const modes=['en-zh','zh-en','grammar','syn'],filter={day:'all',level:'all',type:'all',unfamiliar:false};
 for(const mode of modes)for(let j=0;j<1000;j++){
  const q=mode==='grammar'?E.buildGrammarQ(words,grammar,filter):mode==='syn'?E.buildSynQ(words,synonyms,filter):E.buildWordQ(words,filter,mode);
  assert.ok(q,mode);assert.equal(new Set(q.options.map(x=>x.text)).size,q.options.length);
  assert.equal(q.options.filter(x=>x.correct).length,q.correctIndices.length);assert.equal(q.correctIndices.length,mode==='syn'?q.correctIndices.length:1);
  if(mode==='syn')assert.ok(q.correctIndices.length>=2);
  assert.equal(q.options.length,mode==='syn'?6:4);
 }
});
test('筛選後未符合的文法與字詞不出題',()=>{
 for(const d of [...new Set(words.map(w=>w.day))]){const filt={day:String(d),level:'all',type:'all',unfamiliar:false};for(let j=0;j<200;j++){
  for(const mode of ['en-zh','zh-en','grammar']){
   const q=mode==='grammar'?E.buildGrammarQ(words,grammar,filt):E.buildWordQ(words,filt,mode);
   if(q)assert.equal(q.answer.day,d);
  }
 }}
});

test('可手動標記不熟、取消標記、重新載入保留，只儲存與原表不同的設定',()=>{
 const original=words.map(w=>({...w})), data=new Map();
 const storage={getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};
 const Pref=ctx.window.WordStudioPreferences, model=Pref.create(original,storage);
 const word=original.find(w=>w.en==='qualify'); assert.ok(word);
 const before=model.isMarked(word),desired=!before;
 assert.equal(model.setMarked(word,desired),true);
 assert.equal(model.isMarked(word),desired);
 assert.equal(JSON.parse(data.get(model.storageKey))[Pref.wordKey(word)],desired);
 const cloned=words.map(w=>({...w})),reloaded=Pref.create(cloned,storage);
 assert.equal(reloaded.isMarked(cloned.find(w=>w.en==='qualify')),desired);
 assert.equal(E.pool(cloned,{unfamiliar:true}).some(w=>w.en==='qualify'),desired);
 assert.equal(reloaded.setMarked(cloned.find(w=>w.en==='qualify'),before),true);
 assert.equal(Object.hasOwn(JSON.parse(data.get(model.storageKey)),Pref.wordKey(word)),false);
});
test('相同詞條與詞性下的多筆重複資料會一起更新不熟狀態',()=>{
 const duplicate=words.map(w=>({...w})), Pref=ctx.window.WordStudioPreferences;
 const by=new Map();for(const w of duplicate){const key=Pref.wordKey(w);by.set(key,(by.get(key)||[]).concat(w));}
 const found=[...by.values()].find(x=>x.length>1);assert.ok(found,'題庫含同英文與詞性的重複列');
 const model=Pref.create(duplicate,null);model.setMarked(found[0],true);
 assert.ok(found.every(x=>x.unfamiliar===true));model.setMarked(found[0],false);
 assert.ok(found.every(x=>x.unfamiliar===false));
});

test('中英對照例句與新增英文例句均可讀取',()=>{
 const paired=ctx.window.WORDSTUDIO_EXAMPLES;
 assert.ok(Object.keys(paired).length>=80);
 for(const [term,text] of Object.entries(paired)){
  assert.equal(text.length,2,term);
  assert.ok(text[0].length>20,term);
  assert.ok(text[1].length>=5,term);
 }
 const added=ctx.window.WORDSTUDIO_EXTRA_EXAMPLES;
 assert.ok(Object.keys(added).length>=700);
 for(const [term,text] of Object.entries(added)){
  assert.equal(text.length,1,term);
  assert.ok(text[0].length>=22,term);
 }
});

test('DAY 1–4全部詞條均有本網站原創例句，原本中英對照仍保留',()=>{
 const all={...ctx.window.WORDSTUDIO_EXTRA_EXAMPLES,...ctx.window.WORDSTUDIO_EXAMPLES};
 for(const w of words){
   const value=all[w.en.toLowerCase()];
   assert.ok(value?.[0]&&value[0].length>=22,`No original example for ${w.day}: ${w.en}`);
 }
 assert.ok(Object.keys(all).length>=750);
});

 test('字典不包含站外例句連結或出處資訊',()=>{
  const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const app=fs.readFileSync(path.join(root,'js/app.js'),'utf8');
  for(const value of [page,app,...words.map(w=>JSON.stringify(w))]){
   assert.ok(!/https?:\/\/|例句網址|站外例句/i.test(value));
  }
  assert.ok(page.includes('data/examples_extra.js'));
  for(const w of words)assert.ok(!Object.keys(w).some(k=>/url|external|origin|provenance|link/i.test(k)));
});

test('延伸字庫涵蓋 5–30 天，欄位完整、同日詞條唯一',()=>{
 for(let day=5;day<=30;day++){
   const data=JSON.parse(fs.readFileSync(path.join(root,'data','days',String(day).padStart(2,'0')+'.json'),'utf8'));
   assert.ok(data.length>100);
   const seen=new Set();
   for(const w of data){
     const k=ctx.window.WordStudioPreferences.wordKey(w);
     assert.ok(w.en&&w.zh&&w.pos&&w.pos!=='未標示',day+' '+w.en);
     assert.ok(!seen.has(k),day+' '+w.en);
     assert.ok(['單字','片語','搭配／句型'].includes(w.type));
     assert.ok(['核心','基礎','800','900'].includes(w.level));
     seen.add(k);
   }
 }
});
test('錯題優先，同義題只標一字也能連同題組完整練習',()=>{
 const f={include:w=>w.id<=2,priority:w=>w.id};
 const first=E.buildWordQ(words,f,'en-zh');
 assert.equal(first.answer.id,2);
 assert.equal(E.buildWordQ(words,f,'en-zh',[first.sourceKey]).answer.id,1);
 const focus=synonyms[0].answers[0];
 const q=E.buildSynQ(words,synonyms,{include:w=>w.en===focus,priority:()=>1});
 assert.ok(q.correctIndices.length>=2);
 assert.ok(q.options.some(o=>o.correct&&o.text===focus));
});

test('Day 1–30 每個詞條都有中英例句，字詞關係格式正確且互不矛盾',()=>{
 const {check,DAYS}=require('../scripts/check_details.cjs'),sentences=new Map();
 assert.deepEqual(DAYS,Array.from({length:30},(_,i)=>i+1));
 for(const day of DAYS){
  const {rows,errors,missing}=check(day,sentences);
  assert.deepEqual(errors,[],'DAY '+day);
  assert.deepEqual(missing.map(w=>w.en),[],'DAY '+day+' 缺少例句');
  assert.ok(rows.length>100);
 }
});
test('補充資料解析：空欄保留、字族帶詞性、格式錯誤會指出行數',()=>{
 require('../js/details.js');
 const {parse,exampleFor}=globalThis.WordDetails;
 const [row]=parse('comply|All staff must comply with the rules.|全體員工都必須遵守規定。|||compliance=n. 遵守|| comply with=遵守 \r\n');
 assert.equal(row.syn.length,0);
 assert.deepEqual(row.family,[{en:'compliance',pos:'名詞',zh:'遵守'}]);
 assert.deepEqual(row.preps,[{en:'comply with',pos:'',zh:'遵守'}]);
 assert.throws(()=>parse('comply|只有兩欄'),/第 1 行 comply/);
 assert.throws(()=>parse('comply|A b c d e.|中文翻譯。|||compliance=遵守||'),/缺少詞性/);
 assert.deepEqual(exampleFor('zzz',['Only English.']),['Only English.']);
});
test('例句比對只認詞形變化，不把字首相同的字當成同一字',()=>{
 const {has}=require('../scripts/check_details.cjs');
 for(const [term,text] of [['expert','She has ten years of experience.'],['current','Pay in local currency.'],['base','It is in the basement.'],['tend','A tender offer was made.'],['organ','They organized a tour.']])assert.equal(has(term,text),false,term);
 for(const [term,text] of [['expert','Two experts agreed.'],['apply','He applied for the job.'],['concern about/over','They voiced concern over costs.'],['make a point of -ing','He makes a point of calling.'],['stop','The bus stopped.'],['equip','A fully equipped gym.'],['make a decision','They are making a decision.'],['foresee','Nobody foresaw it.'],["cross one's arms",'He crossed his arms.'],['shelf','Fill the shelves.']])assert.equal(has(term,text),true,term);
 assert.equal(has('early','Come earlier.','副詞'),true);assert.equal(has('early','Come earlier.','名詞'),false);
});
test('審核刪除的錯配關係不會再出現；詞條與補充資料同步',()=>{
 require('../js/details.js');
 const {parse,norm}=globalThis.WordDetails,rows=new Map(),bank=[];
 for(let day=1;day<=30;day++){
  const name=String(day).padStart(2,'0');
  for(const row of parse(fs.readFileSync(path.join(root,'data','details',name+'.txt'),'utf8')))rows.set(norm(row.en),row);
  if(day>4)bank.push(...JSON.parse(fs.readFileSync(path.join(root,'data','days',name+'.json'),'utf8')));
 }
 const page={window:{WORDSTUDIO_WORDS:[...words,...bank]}};
 for(const file of ['data/antonyms.js','data/enrichment.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),page);
 page.window.enrichCatalog();
 for(const [a,b] of [['expand','restrict'],['carelessly','diligently'],['retain','delete'],['superior','subordinate'],['commence','terminate'],['indefinitely','temporarily'],['originally','finally']])for(const [x,y] of [[a,b],[b,a]]){
  assert.ok(!page.window.antonymFor({en:x}).includes(y),x+' / '+y);
  assert.ok(!rows.get(x)?.ant.some(i=>norm(i.en)===y),x+' / '+y);
 }
 for(const [field,a,b] of [['syn','withdrawal','removal'],['syn','sustainable','renewable'],['syn','ideally','perfectly'],['syn','mediation','intervention'],['family','tend','tender'],['family','suspend','suspense'],['family','ultimately','ultimatum'],['family','stream','streamline'],['family','base','basement'],['family','director','directory'],['family','submission','submissive'],['family','current','currency'],['family','oversight','oversee']])for(const [x,y] of [[a,b],[b,a]])
  assert.ok(!rows.get(x)?.[field].some(i=>norm(i.en)===y),field+' '+x+' / '+y);
 const zh=en=>bank.find(w=>w.en===en)?.zh;
 assert.equal(zh('look over'),'審閱；瀏覽');assert.equal(zh('mediation'),'調解');assert.equal(zh('run in several directions'),'向幾個方向延伸');
 assert.equal(zh('toxication'),undefined);assert.ok(zh('intoxication'));
 assert.match(rows.get('intoxication').example[0],/\bintoxication\b/);
 assert.ok(rows.get('forbid').phrases.some(i=>i.en==='forbid A to do'));
});

/* 以檔案系統代替網路，執行網站實際的載入流程。 */
async function openSite(blocked=()=>false){
 const window={},page={window,console:{warn(){},error:console.error},URL,AbortController,setTimeout,clearTimeout,Math};
 window.document={currentScript:{src:'http://site.test/js/catalog.js'}};
 page.fetch=async url=>{
  const file=new URL(url).pathname.slice(1);
  if(blocked(file))return {ok:false,status:503};
  const text=fs.readFileSync(path.join(root,file),'utf8');
  return {ok:true,json:async()=>JSON.parse(text),text:async()=>text};
 };
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const [,file] of html.matchAll(/<script src="\.\/([^"]+)"/g))if(!/theme|vendor|account|study|app\.js/.test(file))vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),page,{filename:file});
 const failed=await window.loadCatalog();window.enrichCatalog();
 return {window,failed:[...failed],words:window.WORDSTUDIO_WORDS};
}
const plain=v=>JSON.parse(JSON.stringify(v));
// 中文釋義可以校正，不列入比對。
test('Day 1–4 的 id、row、標記、順序與學習紀錄鍵和搬移前完全相同',async()=>{
 const {words:loaded,failed}=await openSite();
 assert.deepEqual(failed,[]);assert.equal(loaded.length,5207);
 assert.deepEqual(plain(loaded.map(w=>w.id)),Array.from({length:5207},(_,i)=>i+1));
 const key=ctx.window.WordStudioPreferences.wordKey;
 const text=loaded.slice(0,824).map(w=>JSON.stringify([w.id,w.row,w.day,w.en,w.type,w.pos,w.level,w.unfamiliar,w.note,key(w)])).join('\n');
 assert.equal(require('node:crypto').createHash('sha256').update(text).digest('hex'),'df0751f8a1ace232a48bc3569cb905fe1c54fab4b080e304c40e68170aae4f52');
});
test('Day 1–4 個別載入失敗時其他編號不變，重試後補回且不相撞',async()=>{
 let down=true;
 const {window,words:loaded,failed}=await openSite(file=>down&&/days\/(04|06)\.json/.test(file));
 assert.deepEqual(failed,[4,6]);assert.equal(loaded.find(w=>w.day===5).id,825);
 down=false;assert.equal((await window.loadCatalog()).length,0);
 assert.equal(loaded.length,5207);assert.equal(new Set(loaded.map(w=>w.id)).size,5207);
 assert.equal(loaded.find(w=>w.day===4).id,655);
});
test('Day 1–4 每筆都顯示中英例句，沿用原有英文例句；既有中英對照優先',async()=>{
 const {window,words:loaded}=await openSite(),D=window.WordDetails,paired=window.WORDSTUDIO_EXAMPLES,extra=window.WORDSTUDIO_EXTRA_EXAMPLES;
 const first=loaded.filter(w=>w.day<=4);assert.equal(first.length,824);let kept=0;
 for(const w of first){
  const k=D.norm(w.en),bank=paired[k]||extra[k],found=D.exampleFor(w,bank);
  assert.ok(found?.[0]&&/[\u4e00-\u9fff]/.test(found[1]||''),w.day+' '+w.en);assert.ok(D.relationsFor(w),w.en);
  if(paired[k]&&!window.WORDSTUDIO_HOMOGRAPHS[k])assert.deepEqual(plain(found),plain(paired[k]));
  if(found[0]===bank[0])kept++;
 }
 assert.ok(kept>=750,'沿用原例句 '+kept);
});
test('Day 1–4 補充資料載入失敗：詞條不受影響、退回英文例句，重試後補齊',async()=>{
 let down=true;
 const {window,words:loaded,failed}=await openSite(file=>down&&/details\/0[1-4]\.txt/.test(file));
 assert.deepEqual(failed,[]);assert.equal(loaded.length,5207);assert.deepEqual(plain(window.WORDSTUDIO_DETAILS_FAILED),[1,2,3,4]);
 const D=window.WordDetails,show=w=>D.exampleFor(w,window.WORDSTUDIO_EXAMPLES[D.norm(w.en)]||window.WORDSTUDIO_EXTRA_EXAMPLES[D.norm(w.en)]);
 for(const w of loaded.filter(w=>w.day<=4))assert.ok(show(w)?.[0],w.en);
 const word=loaded.find(w=>w.en==='candidate');assert.equal(show(word)[1],undefined);assert.equal(D.relationsFor(word),null);
 assert.ok(D.relationsFor(loaded.find(w=>w.en==='sophisticated')));
 down=false;await window.loadCatalog();
 assert.deepEqual(plain(window.WORDSTUDIO_DETAILS_FAILED),[]);assert.match(show(word)[1],/應徵者/);assert.equal(loaded.length,5207);
});
test('載入不完整時儲存難字，不會遺失未載入詞條的標記',()=>{
 const Pref=ctx.window.WordStudioPreferences,saved={'resume\u241f名詞':true},data=new Map([[Pref.STORAGE_KEY,JSON.stringify(saved)]]);
 const some=words.filter(w=>w.en==='qualify').map(w=>({...w}));
 const model=Pref.create(some,{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)});
 model.setMarked(some[0],!some[0].unfamiliar);
 assert.equal(JSON.parse(data.get(Pref.STORAGE_KEY))['resume\u241f名詞'],true);
});
test('同拼不同詞性：每筆都有詞性相符的例句，所有關係都已標明詞性',async()=>{
 const {window,words:loaded}=await openSite(),D=window.WordDetails,table=window.WORDSTUDIO_HOMOGRAPHS;
 const by=new Map();for(const w of loaded){const k=D.norm(w.en);by.set(k,[...(by.get(k)||[]),w]);}
 const mixed=[...by].filter(([,list])=>new Set(list.map(w=>[...D.kinds(w.pos)].sort().join()).filter(Boolean)).size>1).map(([k])=>k);
 assert.deepEqual(mixed.sort(),Object.keys(table).sort());
 for(const en of mixed){
  const spec=table[en],used=new Set(),row=D.get(en);
  const need=[...(row?['syn','ant','phrases','preps'].flatMap(f=>row[f].map(x=>x.en)):[]),...window.antonymFor(en),
   ...loaded.filter(w=>w.type!=='單字'&&D.norm(w.en).split(/[^a-z0-9'-]+/).includes(en)).map(w=>w.en)];
  for(const x of need)assert.ok(spec.items?.[D.norm(x)],`${en}：${x} 未標明詞性`);
  for(const w of by.get(en)){
   const bank=window.WORDSTUDIO_EXAMPLES[en]||window.WORDSTUDIO_EXTRA_EXAMPLES[en],found=D.exampleFor(w,bank);
   assert.ok(found?.[0]&&found[1],en+' '+w.pos);
   if(D.kinds(w.pos).length===1){assert.ok(!used.has(found[0]),en+' 不同詞性共用例句');used.add(found[0]);}
  }
 }
});
test('單字卡：resume 履歷與繼續、ban、permit 的內容依詞性分開',async()=>{
 const {window,words:loaded}=await openSite(),L=window.WordCardLibrary,lib=L.makeLibrary(loaded),cards=L.makeCards(L.makeBook(loaded),new Set());
 const view=(en,pos)=>{const card=cards.find(c=>c.entries[0].en===en&&c.entries[0].pos===pos);assert.ok(card,en+pos);const rel=lib.related(card),names=a=>plain(a.map(x=>x.en));
  return {example:lib.example(card)[0],syn:names(lib.synonyms(card).flatMap(s=>[...s.items])),ant:names(lib.antonyms(card)),antZh:lib.antonyms(card).map(x=>x.zh).join(),forms:names(rel.forms),phrases:names([...rel.uses,...rel.preps])};};
 const noun=view('resume','名詞'),both=view('resume','名詞／動詞');
 assert.match(noun.example,/updated resume/);assert.deepEqual([noun.syn,noun.ant,noun.forms,noun.phrases],[[],[],[],['submit a resume']]);
 assert.match(both.example,/Flights will resume/);assert.deepEqual(both.syn,['restart']);assert.deepEqual(both.forms,['resumption']);
 assert.deepEqual(view('ban','名詞').ant,[]);assert.deepEqual(view('ban','名詞').syn,['prohibition']);
 assert.deepEqual(view('ban','動詞').ant,['allow']);assert.ok(view('ban','動詞').syn.includes('prohibit'));assert.ok(!view('ban','動詞').syn.includes('prohibition'));
 assert.deepEqual(view('permit','動詞').syn,['allow']);
 assert.ok(!view('forbid','動詞').antZh.includes('執照'));
 assert.deepEqual(view('access','動詞').phrases,['access the documents']);
});
test('單字卡：同反義字都有中文，並採用對應義項的中文；不混入意思無關的片語與衍生字',async()=>{
 const {window,words:loaded}=await openSite(),L=window.WordCardLibrary,lib=L.makeLibrary(loaded),cards=L.makeCards(L.makeBook(loaded),new Set()),D=window.WordDetails;
 for(const card of cards)for(const x of [...lib.antonyms(card),...lib.synonyms(card).flatMap(g=>g.items)]){
  assert.ok(x.zh,card.entries[0].en+' → '+x.en+' 缺少中文');
  const row=D.relationsFor(card.entries[0]),own=[...row.syn,...row.ant].find(i=>D.norm(i.en)===D.norm(x.en));
  if(own)assert.equal(x.zh,own.zh,card.entries[0].en+' → '+x.en);
 }
 const card=en=>cards.find(c=>c.entries[0].en===en),ant=(en,x)=>lib.antonyms(card(en)).find(i=>i.en===x)?.zh;
 assert.equal(ant('abstract','concrete'),'具體的');assert.equal(ant('international','domestic'),'國內的');assert.equal(ant('qualified','unqualified'),'不合格的');
 const rel=en=>{const r=lib.related(card(en));return {uses:r.uses.map(x=>x.en),forms:r.forms.map(x=>x.en)};};
 assert.ok(!rel('fair').uses.includes('job fair'));assert.ok(!rel('party').uses.includes('retirement party'));assert.ok(!rel('meet').uses.includes("meet one's flight"));
 assert.ok(!rel('protect').forms.includes('self-defense'));assert.ok(!rel('dress').forms.includes('attire'));
});
test('複查刪除的同反義關係不會再出現在單字卡',async()=>{
 const {window,words:loaded}=await openSite(),L=window.WordCardLibrary,lib=L.makeLibrary(loaded),cards=L.makeCards(L.makeBook(loaded),new Set());
 const has=(kind,en,x)=>cards.filter(c=>c.entries[0].en===en).some(c=>(kind==='ant'?lib.antonyms(c):lib.synonyms(c).flatMap(g=>g.items)).some(i=>i.en===x));
 for(const [en,x] of [['suspect','doubt'],['effectively','efficiently'],['compare','contrast'],['conversely','on the contrary'],['recyclable','reusable'],['blink','wink'],['engage','hire'],['condition','state']])assert.ok(!has('syn',en,x),en+' / '+x);
 for(const [en,x] of [['remind','forget'],['laptop','desktop computer'],['equivalent','different'],['by all means','by no means'],['expire','renew'],['in spite of','because of'],['pointed','blunt']])assert.ok(!has('ant',en,x),en+' / '+x);
});
test('字典：resume 兩種意思不同組；同義題作答記在詞性相符的詞條',async()=>{
 const {window,words:loaded}=await openSite(),E=window.WordEngine;
 const groups=E.makeFamilies(loaded,window.WORDSTUDIO_FAMILIES).filter(g=>g.head==='resume');
 assert.deepEqual(plain(groups.map(g=>g.entries.map(w=>w.day))),[[1],[6]]);
 const set=window.WORDSTUDIO_SYNONYMS.filter(g=>g.id==='prohibition');
 for(let i=0;i<30;i++)for(const o of E.buildSynQ(loaded,set,{}).options)assert.ok(o.entry.pos.split('／').includes('動詞'),o.text+o.entry.pos);
});
test('網站與文件沒有 Lingoland 外連',()=>{
 const files=['index.html','README.md','DATA_NOTES.md',...['js','data'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(f=>f.endsWith('.js')).map(f=>d+'/'+f))];
 for(const file of files)assert.ok(!/lingolandedu|https?:[^\s"')]*lingoland/i.test(fs.readFileSync(path.join(root,file),'utf8')),file);
});

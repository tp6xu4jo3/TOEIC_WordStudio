/* 檢查 data/details/NN.txt 並統計覆蓋率。只讀檔，不寫入。
 * node scripts/check_details.cjs            檢查全部並列出每日覆蓋率
 * node scripts/check_details.cjs 5 6        只檢查指定 DAY（列出全部警告）
 * node scripts/check_details.cjs --todo 5   列出該 DAY 尚未撰寫的詞條：英文|中文|詞性
 * 相同拼法只在最早出現的 DAY 撰寫一次。結束碼：0 = 沒有錯誤與缺漏。 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
require(path.join(root,'js','details.js'));
const {parse,norm,FIELDS}=globalThis.WordDetails;
const pad=d=>String(d).padStart(2,'0');
const DAYS=Array.from({length:30},(_,i)=>i+1);

const owner=new Map(),plan=new Map(),bank=new Map();
for(const day of DAYS){
 const words=JSON.parse(fs.readFileSync(path.join(root,'data','days',pad(day)+'.json'),'utf8'));
 bank.set(day,words);
 plan.set(day,words.filter(w=>!owner.has(norm(w.en))&&owner.set(norm(w.en),day)));
}
const fileOf=day=>path.join(root,'data','details',pad(day)+'.txt');
const read=day=>fs.existsSync(fileOf(day))?fs.readFileSync(fileOf(day),'utf8'):'';

const SIMPLIFIED=/[们这个来时为国会说对学过还没东车长门问间见贝页风飞马鱼鸟龙发经给结统维续线组织细终绝级纪约练绩绿缩网罗职联认识论设证评词试话该详语误请诸课调谈谁财责败货质贩贪购贯费贸资赏赔赖赚赢轮软转轻载较辑输边达迁运进远违连迟适选递遗邮释钟钱铁银销错键镇闭闲闻阅队阳阴阶际陆随险难预领频题额颜类饭饮馆驾验黄齐业严丰临举义乐习书买乱争亚产亲亿仅从仓仪价众优伟传伤决净减凉务动励劳势协单卖厂厅历压厌县参双变听启员响团园围图圆场块坚坏坛垒处备复头夹夺奋奖妇宁实审宪宽宾导层属岁岛币师帐帮带并广庆库应废开异弃张弹强归当录彻态怀总恋恶悬惊惯愿户扩扫扬扰护报担拟拥择挂挡损换摄摆断无旧显机权条极构枪标栏树样档桥检楼欢残毁汇汉汤泽洁测济浓涛涨渐温湾湿满滞滤滥灭灯灾炉点炼烟热爱牵犹独狱环现电疗盖盘着矿码础确礼祸种积称稳穷窃竞笔筑签简粮紧纠红纯纸纷绍绑绕绘络继绪综缓编缘缝缴罚翘耸聪肃肠肤肿胀胜脉脏脑脚脱腊节苏苹范荐荣药获虑虽虾蓝补装裤观规视览觉触计订讨让训议讯记讲许访诉诊译询谅谊谢谨贴贵贷贺赛赞赶趋跃车轨轰辆辅辉辞递遥酱针钢钥铃铝铺链锁锅锋锐锻镜闪闸闹阀阁阔陈险隐顶项顺须顾顿颁颗风飘饥饰饱饼骑骗鲜齿]/;
const MAINLAND=/反饋|信息|軟件|硬件|互聯網|網絡|視頻|打印|服務器|出租車|公交|合同|保修|擁堵|志願者|帶薪|運營|定制|錄像|營銷|解僱|搜索|質量(?!單位)|鼠標|屏幕|默認|文件夾|公文包|報銷|簡歷|酒店|早上好|土豆|西紅柿|冰箱貼|幾率|激光|數碼|快餐盒|復印|複印/;
const PREP=/\b(?:about|above|across|after|against|ahead|along|amid|among|around|as|aside|at|away|back|before|behind|below|beneath|beside|between|beyond|by|despite|down|during|except|for|forward|from|in|inside|into|like|near|of|off|on|onto|out|over|past|per|round|since|than|through|throughout|to|toward|towards|under|until|up|upon|via|with|within|without)\b/i;
const IRREGULAR={be:'is are was were am been being',bear:'bore born borne',beat:'beaten',begin:'began begun',child:'children',foresee:'foresaw foreseen',kneel:'knelt',man:'men',person:'people',woman:'women',foot:'feet',tooth:'teeth',undertake:'undertook undertaken',oversee:'oversaw overseen',mislead:'misled',forbid:'forbade forbidden',spread:'spread',bend:'bent',bid:'bid',bind:'bound',bite:'bit bitten',blow:'blew blown',break:'broke broken',bring:'brought',build:'built',buy:'bought',catch:'caught',choose:'chose chosen',come:'came',deal:'dealt',dig:'dug',do:'did does done',draw:'drew drawn',drink:'drank drunk',drive:'drove driven',eat:'ate eaten',fall:'fell fallen',feed:'fed',feel:'felt',fight:'fought',find:'found',fly:'flew flown flies',forget:'forgot',freeze:'froze frozen',get:'got gotten',give:'gave given',go:'went gone goes',grow:'grew grown',hang:'hung',have:'has had having',hear:'heard',hide:'hid hidden',hold:'held',keep:'kept',know:'knew known',lay:'laid',lead:'led',leave:'left',lend:'lent',lie:'lay lain lying',light:'lit',lose:'lost losing',make:'made making',mean:'meant',meet:'met',pay:'paid',ride:'rode ridden',ring:'rang rung',rise:'rose risen',run:'ran',say:'said',see:'saw seen',seek:'sought',sell:'sold',send:'sent',set:'set',shake:'shook shaken',shine:'shone',show:'shown',shrink:'shrank shrunk',sing:'sang sung',sink:'sank sunk',sit:'sat',sleep:'slept',speak:'spoke spoken',spend:'spent',spill:'spilt',stand:'stood',steal:'stole stolen',stick:'stuck',strike:'struck',sweep:'swept',swell:'swollen',swim:'swam swum',take:'took taken',teach:'taught',tear:'tore torn',tell:'told',think:'thought',throw:'threw thrown',tie:'tying',undergo:'underwent undergone',understand:'understood',uphold:'upheld',overcome:'overcame',overtake:'overtook',wear:'wore worn',win:'won',wind:'wound',withdraw:'withdrew withdrawn',withhold:'withheld',write:'wrote written',my:'our his her their your'};
const SKIP=/^(?:-ing|a|b|the|an|one's|oneself|someone|someone's|something|somebody|doing|sb|sth|that|be|do|my|and|or|of\/for|ing)$/;
const words=v=>norm(v).replace(/[’]/g,"'").split(/[^a-z0-9'-]+/).filter(Boolean);
/* 只接受規則變化形與上表的不規則變化；不比對字首，以免把 experience 當成 expert。 */
const inflections=(w,graded)=>{
 const out=[w+'s',w+'es',w+'ed',w+'ing',w+'er',w+'est'];
 if(w.endsWith('e')){const s=w.slice(0,-1);out.push(w+'d',w+'r',w+'st',s+'ing');if(w.endsWith('ie'))out.push(w.slice(0,-2)+'ying');}
 if(/[^aeiou]y$/.test(w)){const s=w.slice(0,-1);out.push(s+'ies',s+'ied',s+'ier',s+'iest');}
 if(/(?:[^aeiou]|qu)[aeiou][bdfgklmnprtvz]$/.test(w))for(const x of ['ed','ing','er','est'])out.push(w+w.at(-1)+x);
 if(/fe?$/.test(w))out.push(w.replace(/fe?$/,'ves'));
 // -er／-est 只對形容詞與副詞算變化形；動詞加 -er 是另一個字（tend／tender）。
 return graded?out:out.filter(x=>!/(?:er|est|ier|iest)$/.test(x.slice(w.length-1)));
};
const same=(want,got,graded)=>want===got||(IRREGULAR[want]||'').split(' ').includes(got)||inflections(want,graded).includes(got);
const has=(term,text,pos='')=>{const tokens=words(text).flatMap(t=>[t,...t.split(/[-']/)]);const found=w=>SKIP.test(w)||tokens.some(t=>same(w,t,/形容詞|副詞/.test(pos)));
 // 斜線代表任選其一，如 concern about/over。
 return norm(term).replace(/\(.*?\)/g,' ').split(/\s+/).every(part=>part.split('/').some(option=>words(option).every(found)));};

function check(day,sentences){
 const errors=[],warnings=[],todo=new Map(plan.get(day).map(w=>[norm(w.en),w]));
 let rows=[];
 try{rows=parse(read(day));}catch(error){errors.push(error.message);return {rows,errors,warnings,missing:[...todo.values()]};}
 const seen=new Set();
 for(const row of rows){
  const key=norm(row.en),[en,zh]=row.example,E=m=>errors.push(`${row.en}：${m}`),W=m=>warnings.push(`${row.en}：${m}`);
  if(seen.has(key))E('重複撰寫');seen.add(key);
  if(!todo.has(key))E(owner.has(key)?`應寫在 DAY ${owner.get(key)}`:'不在詞庫');
  todo.delete(key);
  if(!/^["“‘'(]?[A-Z0-9$]/.test(en)||!/[.!?]["”’')]?$/.test(en))E('英文例句的開頭或結尾格式不對');
  if(/[\u3000-\u9fff\uff00-\uffef]/.test(en))E('英文例句含中文或全形字元');
  const count=words(en).length;if(count<5||count>22)E(`英文例句 ${count} 個詞（應為 5–22）`);
  const pos=bank.get(day).find(w=>norm(w.en)===key)?.pos;
  if(!has(row.en,en,pos))W(`例句似乎沒有用到詞條：${en}`);
  if(!/[\u4e00-\u9fff]{3}/.test(zh)||!/[。！？]」?$/.test(zh))E('中文翻譯格式不對');
  if(/[,;:?!]/.test(zh.replace(/\d[,:]\d/g,'')))E('中文翻譯含半形標點');
  const same=norm(en);if(sentences.has(same))E(`例句與 ${sentences.get(same)} 重複`);sentences.set(same,row.en);
  const chinese=[zh,...FIELDS.flatMap(f=>row[f].map(x=>x.zh))].join(' ');
  if(SIMPLIFIED.test(chinese))E(`簡體字：${SIMPLIFIED.exec(chinese)[0]}`);
  if(MAINLAND.test(chinese))W(`非台灣慣用語：${MAINLAND.exec(chinese)[0]}`);
  const used=new Map();
  for(const field of FIELDS)for(const item of row[field]){
   const k=norm(item.en);
   if(k===key&&field!=='family')E(`${field} 含詞條本身`);
   if(used.has(k))E(`「${item.en}」同時列在 ${used.get(k)} 與 ${field}`);used.set(k,field);
   if(!/[\u4e00-\u9fff]/.test(item.zh))E(`「${item.en}」缺少中文`);
   if(!/^[A-Za-z0-9][A-Za-z0-9 '’\-\/().,&%…]*$/.test(item.en))E(`「${item.en}」英文格式不對`);
   if(field==='preps'&&!PREP.test(item.en))E(`介系詞搭配「${item.en}」沒有介系詞`);
   if((field==='phrases'||field==='preps')&&!has(row.en,item.en,pos))W(`${field}「${item.en}」沒有用到詞條`);
   if(field==='family'&&/ /.test(item.en))W(`字族「${item.en}」不是單字`);
  }
  for(const field of FIELDS)if(row[field].length>4)W(`${field} 超過 4 筆`);
 }
 return {rows,errors,warnings,missing:[...todo.values()]};
}

function main(argv){
 const days=argv.filter(x=>/^\d+$/.test(x)).map(Number),target=days.length?days:DAYS;
 if(argv.includes('--todo')){
  for(const day of target){
   const {missing,errors}=check(day,new Map());
   console.log(`# DAY ${day}：待寫 ${missing.length} 筆${errors.length?`（另有 ${errors.length} 個錯誤）`:''}`);
   for(const w of missing)console.log(`${w.en}|${w.zh}|${w.pos}`);
  }
  return 0;
 }
 const sentences=new Map(),sum={total:0,example:0};let bad=0,warned=0;
 for(const f of FIELDS)sum[f]=0;
 const all=new Map(),reports=[];
 for(const day of target){
  const r=check(day,sentences);reports.push([day,r]);
  for(const row of r.rows)all.set(norm(row.en),row);
 }
 for(const [day,r] of reports){
  const entries=bank.get(day),n=Object.fromEntries(['example',...FIELDS].map(f=>[f,entries.filter(w=>all.get(norm(w.en))?.[f]?.length).length]));
  sum.total+=entries.length;for(const f of Object.keys(n))sum[f]+=n[f];
  bad+=r.errors.length+r.missing.length;warned+=r.warnings.length;
  console.log(`DAY ${pad(day)}  ${entries.length} 筆  例句 ${n.example}  同義 ${n.syn}  反義 ${n.ant}  字族 ${n.family}  片語 ${n.phrases}  介系詞 ${n.preps}${r.missing.length?`  缺 ${r.missing.length}`:''}`);
  for(const e of r.errors)console.log('  錯誤 '+e);
  if(r.missing.length)console.log('  缺少 '+r.missing.map(w=>w.en).slice(0,20).join('、')+(r.missing.length>20?'…':''));
  if(days.length||argv.includes('--warn'))for(const w of r.warnings)console.log('  警告 '+w);
 }
 const pct=n=>`${n}（${(n/sum.total*100).toFixed(1)}%）`;
 console.log(`合計 ${sum.total} 筆  例句 ${pct(sum.example)}  同義 ${pct(sum.syn)}  反義 ${pct(sum.ant)}  字族 ${pct(sum.family)}  片語 ${pct(sum.phrases)}  介系詞 ${pct(sum.preps)}`);
 console.log(`錯誤與缺漏 ${bad}，警告 ${warned}`);
 return bad?1:0;
}
module.exports={check,DAYS,has};
if(require.main===module)process.exitCode=main(process.argv.slice(2));

/* DAY 5–30 精選補充：自編中英例句、字族、搭配題、同義題組與反義詞。
 * 用法：loadCatalog() 完成後、app 初始化前呼叫 window.enrichCatalog()。
 * 只追加，不覆蓋既有內容；詞庫沒有的詞（例如某 DAY 載入失敗）自動略過。
 * 可重複呼叫：補載 DAY 後再呼叫一次，只會補上先前缺少的部分。 */
(function(global){
'use strict';
const norm=s=>String(s??'').normalize('NFKC').trim().toLocaleLowerCase('en');
const lines=s=>s.trim().split('\n').map(x=>x.trim()).filter(Boolean);
const list=s=>s?s.split(',').map(x=>x.trim()).filter(Boolean):[];

// 詞|英文例句|中文翻譯；每組第一句是該 DAY 的首字。
const EXAMPLES=lines(`
sophisticated|The company uses a sophisticated system to track customer orders.|公司使用一套精密的系統來追蹤顧客訂單。
implement|We will implement the new expense policy next month.|我們將於下個月實施新的費用政策。
feedback|Your feedback will help us improve our training program.|您的意見回饋將有助於我們改進培訓課程。
collection|The designer will present her spring collection in Milan.|這位設計師將在米蘭發表她的春季系列。
upcoming|Details of the upcoming trade show are posted online.|即將舉行的貿易展詳情已公布在網路上。
subscription|Your magazine subscription will end on June 30.|您的雜誌訂閱將於六月三十日到期。
survey|More than 500 customers completed the online survey.|超過五百位顧客填寫了線上問卷調查。
postpone|Heavy rain forced the organizers to postpone the outdoor concert.|大雨迫使主辦單位將戶外音樂會延期。
additional|Please contact our office if you need additional information.|如需更多資訊，請與本公司聯繫。
advertisement|We placed an advertisement in the local newspaper.|我們在當地報紙刊登了一則廣告。
strategy|The marketing team developed a new pricing strategy.|行銷團隊制定了新的定價策略。
analyze|Our staff will analyze the sales data by region.|我們的員工會依地區分析銷售資料。
stagnant|Sales have remained stagnant since the beginning of the year.|自年初以來，銷售額一直停滯不前。
boost|The holiday campaign is expected to boost online sales.|這次節慶活動預計將提升線上銷售額。
costly|Replacing the entire heating system would be costly.|更換整套暖氣系統會很昂貴。
purchase|Customers may return any purchase within 30 days.|顧客可於三十天內退回任何購買的商品。
warranty|The printer comes with a two-year warranty.|這台印表機附有兩年保固。
refund|You must show your receipt to receive a full refund.|您必須出示收據才能獲得全額退款。
research|The firm spends millions of dollars on market research.|這家公司在市場研究上投入數百萬美元。
innovative|The judges praised the innovative design of the electric bicycle.|評審稱讚這款電動自行車的創新設計。
upgrade|We plan to upgrade our accounting software this weekend.|我們計劃在本週末升級會計軟體。
equipment|All factory equipment is inspected twice a year.|工廠所有設備每年檢查兩次。
operate|Only trained staff may operate this machine.|只有受過訓練的員工才能操作這台機器。
efficiency|The new assembly line has improved production efficiency.|新的組裝線提高了生產效率。
complaint|The manager responded to the customer’s complaint within an hour.|經理在一小時內回覆了顧客的投訴。
apologize|We apologize for any delay in processing your order.|若您的訂單處理有所延誤，我們深表歉意。
defective|The store will replace any defective item free of charge.|本店會免費更換任何瑕疵商品。
international|The airline offers international flights to more than 40 cities.|這家航空公司提供飛往四十多個城市的國際航班。
itinerary|Your travel agent will email you the final itinerary.|您的旅行社專員會將最終行程表以電子郵件寄給您。
destination|The train will reach its final destination at 6 p.m.|列車將於下午六點抵達終點站。
proposal|The board will review the merger proposal on Friday.|董事會將於週五審查這項合併提案。
contract|Both parties signed the contract yesterday afternoon.|雙方於昨天下午簽署了合約。
negotiation|After a long negotiation, the two companies agreed on a price.|經過漫長的協商，兩家公司就價格達成共識。
completely|The old warehouse was completely renovated last year.|那座舊倉庫去年已全面翻修。
inventory|The store checks its inventory at the end of every month.|這家店每個月底都會盤點庫存。
invoice|Payment is due within 30 days of the invoice date.|款項須於發票日期起三十天內付清。
fragile|Please wrap fragile items carefully before shipping them.|寄送易碎物品前，請仔細包裝。
shipment|The shipment is scheduled to arrive on Wednesday morning.|這批貨物預計於星期三早上送達。
enclose|Please enclose a copy of your receipt with the form.|請隨表格附上收據影本。
check in|Hotel guests may check in after 3 p.m.|飯店房客可於下午三點後辦理入住。
reservation|I would like to change my reservation to next Tuesday.|我想將我的預約改到下週二。
complimentary|All guests receive a complimentary breakfast.|所有房客均可享用免費早餐。
decline|Analysts expect energy prices to decline next quarter.|分析師預期能源價格將於下一季下跌。
revenue|The company’s annual revenue exceeded ten million dollars.|公司的年營收超過一千萬美元。
estimate|The contractor will estimate the cost of the repairs.|承包商會估算維修費用。
audit|An outside firm will audit the company’s accounts in March.|一家外部事務所將於三月查核公司帳目。
budget|The department must stay within its annual budget.|該部門的支出必須控制在年度預算之內。
reimburse|The company will reimburse employees for travel costs.|公司會核銷並償付員工的差旅費。
announce|The CEO will announce the relocation plan at noon.|執行長將於中午宣布搬遷計畫。
merge|The two banks plan to merge by the end of the year.|這兩家銀行計劃在年底前合併。
expansion|The firm borrowed money to finance its overseas expansion.|這家公司借款資助其海外擴張。
agenda|The first item on the agenda is the budget report.|議程上的第一個項目是預算報告。
reschedule|We need to reschedule the meeting because of a flight delay.|由於班機延誤，我們需要重新安排會議時間。
unanimous|The committee made a unanimous decision to hire Mr. Lee.|委員會一致決定錄用李先生。
host|Our Singapore office will host the annual sales conference.|我們的新加坡辦公室將主辦年度業務會議。
enroll|Employees can enroll in the workshop through the company website.|員工可透過公司網站報名參加工作坊。
participant|Each participant will receive a certificate after the workshop.|每位參加者在工作坊結束後都會獲得一張證書。
appoint|The board plans to appoint a new finance director this week.|董事會計劃在本週任命新的財務主管。
promote|The company decided to promote Ms. Chen to regional manager.|公司決定將陳女士晉升為區域經理。
evaluate|Supervisors evaluate each employee’s performance once a year.|主管每年評估一次每位員工的績效。
congestion|The new bridge should reduce traffic congestion downtown.|新橋應可減少市中心的交通壅塞。
commute|Many employees commute to work by train.|許多員工搭火車通勤上班。
alternative|Drivers should use an alternative route during the road work.|道路施工期間，駕駛人應改走替代路線。
delinquent|The bank sent a notice about the delinquent account.|銀行針對這個逾期未繳的帳戶寄出了通知。
deposit|A deposit of 20 percent is required to hold the room.|需支付兩成訂金才能保留房間。
transaction|A record of each transaction appears on your monthly statement.|每筆交易紀錄都會顯示在您的每月對帳單上。
investment|The new factory has proved to be a wise investment.|事實證明，新工廠是一項明智的投資。
lucrative|The agency won a lucrative contract with a major airline.|這家代理商與一家大型航空公司簽下了利潤豐厚的合約。
shareholder|Every shareholder will receive a copy of the annual report.|每位股東都會收到一份年度報告。
furnished|The company provides furnished apartments for visiting staff.|公司為來訪的員工提供附家具的公寓。
renovation|The lobby will be closed during the renovation.|整修期間大廳將關閉。
adjacent|The parking lot is adjacent to the main building.|停車場緊鄰主要大樓。
conserve|The office installed new lights to conserve energy.|辦公室安裝了新的燈具以節約能源。
dispose|Please dispose of used batteries properly.|請妥善處理用過的電池。
environmental|The factory meets all environmental standards.|這家工廠符合所有環境標準。
fatigue|Regular breaks can reduce fatigue among factory workers.|定時休息可以減輕工廠員工的疲勞。
prescribe|The doctor may prescribe medicine for your back pain.|醫師可能會為您的背痛開藥。
insurance|The company offers health insurance to all full-time employees.|公司為所有全職員工提供健康保險。
`).map(x=>x.split('|'));

// 母字|衍生字|搭配|介系詞用法；母字已有字族時只補上缺少的子項。
const FAMILIES=lines(`
announce|announcement
collection|collectable,collectively
advertise|advertisement
analyze|analysis,analyst
subscribe|subscription,subscriber
stagnant|stagnation
consumer|consumption|fuel consumption
alter|alteration
modify|modification
innovate|innovation,innovative
invest|investment,investor
manufacturer|manufacturing
produce|production,product,productivity|go out of production
equip|equipment
efficient|efficiency
reliable|reliability
complain|complaint
respond|response,respondent||respond to
satisfy|satisfaction,satisfactory,dissatisfaction|job satisfaction
convenience|inconvenience,conveniently
renovate|renovation|undergo renovation
propose|proposal,proposed
negotiation||trade negotiation
agree|agreement,agreeable,agreeably
distribute|distribution,distributor
accommodate|accommodation
reserve|reservation,reserved
profit|profitable|profit margin
estimate|estimated
reimburse|reimbursement||get reimbursed for
expand|expansion||expand into
establish|established
contribute|contributor||contribution to
participate|participation,participant||participate in
appoint|appointment
promote|promotion|get a promotion
evaluate|evaluation
nominate|nomination
dismiss|dismissal
resign|resignation
retire|retirement,retiree
congestion|congested|traffic congestion
conserve|conservation
temporary|temporarily
permanent|permanently
rapid|rapidly
prompt|promptly,promptness
total|totally
significant|significantly
substantial|substantially
considerable|considerably
dramatic|dramatically
accurate|accurately,inaccurate
conflict|||conflict with
admission||free admission|admission to
complete|completely
inspect|inspector
recommend|recommendation,recommendable||on the recommendation of
access|||access to
`).map(x=>{const [head,forms,uses,preps]=x.split('|');return {head,forms:list(forms),uses:list(uses),preps:list(preps)};});

// 來源詞條|題幹|答案|其他選項|題型|說明；干擾選項已避開同樣說得通的用法。
const GRAMMAR=lines(`
be based on|be based ___ customer feedback|on|at,for,with|介系詞
have a monopoly on|have a monopoly ___ the local market|on|at,to,by|介系詞
expand into|expand ___ overseas markets|into|of,at,for|介系詞|expand into表示將事業拓展到新的市場或領域。
valid for|valid ___ 30 days|for|with,to,at|介系詞
consist of|consist ___ five members|of|with,by,for|介系詞|consist of不用被動；意思相近的被動說法是be composed of。
be composed of|be composed ___ five members|of|to,for,at|介系詞
in the event of|in the event ___ a power failure|of|for,to,with|介系詞
respond to|respond ___ a customer inquiry|to|for,at,of|介系詞|respond是不及物動詞，接對象時需要to。
depend on|depend ___ the size of the order|on|of,at,with|介系詞
conflict with|conflict ___ another appointment|with|for,at,of|介系詞
run out of|run out ___ printer paper|of|with,to,at|介系詞
capitalize on|capitalize ___ a growing trend|on|for,with,at|介系詞
keep track of|keep track ___ business expenses|of|with,for,to|介系詞
rely on|rely ___ local suppliers|on|of,at,with|介系詞
interfere with|interfere ___ the construction work|with|for,of,to|介系詞
be scheduled for|be scheduled ___ Monday morning|for|of,with,to|介系詞|be scheduled for後接時間；接動詞時用be scheduled to do。
result in|result ___ a shipping delay|in|to,at,for|介系詞|result in後接結果；result from後接原因。
participate in|participate ___ the training session|in|on,of,to|介系詞
take part in|take part ___ the workshop|in|on,of,to|介系詞
in charge of|in charge ___ the sales team|of|for,with,to|介系詞
register for|register ___ the seminar|for|of,on,by|介系詞
get reimbursed for|get reimbursed ___ travel expenses|for|to,of,with|介系詞
conform to|conform ___ safety standards|to|for,at,of|介系詞
in addition to|in addition ___ a base salary|to|for,of,with|介系詞|in addition to的to是介系詞，後接名詞或V-ing。
on behalf of|___ behalf of the company|on|at,by,for|介系詞
get rid of|get rid ___ old equipment|of|with,to,at|介系詞
under construction|___ construction|under|below,with,at|介系詞
undergo renovation|undergo ___|renovation|renovate,renovated,renovates|文法|undergo是及物動詞，後面接名詞作受詞。
profit margin|profit ___|margin|edge,border,corner|搭配
`).map(x=>{const [source,frame,answer,wrong,kind,explain='']=x.split('|');return {source,frame,answer,choices:[answer,...list(wrong)],kind,explain};});

const SYNONYMS=lines(`
buy-goods|在「購買商品」的語境中，哪些動詞可使用？|purchase,buy|deliver,inspect,distribute,install,renovate|purchase較正式，常見於商業文件；buy較口語。
delay-event|在「將會議延後」的語境中，哪些動詞可使用？|postpone,defer,delay|convene,attend,organize,host,summarize|postpone強調改到較晚的時間；defer較正式；delay也常指意外延誤。
speed|在「速度快」的語境中，哪些副詞可使用？|rapidly,swiftly|permanently,mutually,partially,densely,officially|rapidly常描述變化或成長，swiftly常描述行動；promptly偏「及時」，因此不列入。
degree-large|在「大幅增加或減少」的語境中，哪些副詞可使用？|considerably,substantially,significantly|slightly,evenly,periodically,politely,tentatively|三者都可修飾increase或decline，表示幅度大。
wholly|在「完全、徹底」的語境中，哪些副詞可使用？|completely,entirely,totally|partially,slightly,approximately,periodically,temporarily|totally語氣較口語；正式書信較常用completely或entirely。
judge-performance|在「評估績效」的語境中，哪些動詞可使用？|evaluate,assess|congratulate,dismiss,nominate,retire,designate|兩者都可搭配performance，表示評估表現。
change-design|在「更改設計內容」的語境中，哪些動詞可使用？|alter,modify|preserve,retain,inspect,launch,distribute|modify多指局部調整；alter泛指使某事物改變。
caution|在「小心謹慎」的語境中，哪些形容詞可使用？|careful,cautious|lucrative,spacious,seasonal,redeemable,adjacent|cautious強調避免風險；careful也可指做事仔細。
make-known|在「透露資訊」的語境中，哪些動詞可使用？|reveal,disclose|omit,retain,misplace,detach,compile|disclose較正式，常見於法律或財務文件。
protect-resource|在「保護自然資源」的語境中，哪些動詞可使用？|conserve,preserve|deplete,contaminate,exploit,inflict,discharge|conserve強調節約使用；preserve強調維持原狀。
obligatory|在「規定必須做到」的語境中，哪些形容詞可使用？|mandatory,compulsory|tentative,seasonal,additional,comparable,excessive|兩者都表示依規定必須；商務公告中mandatory很常見。
outcome|在「事情造成的結果」的語境中，哪些名詞可使用？|result,outcome,consequence|precaution,incentive,priority,constraint,expertise|consequence常指負面後果；outcome著重最終結局。
goal|在「想達成的目的」的語境中，哪些名詞可使用？|purpose,objective|itinerary,warranty,inventory,premium,courier|objective多指具體目標；purpose著重做某事的理由。
enough|在「數量足夠」的語境中，哪些形容詞可使用？|sufficient,adequate|deficient,fragile,irrelevant,tentative,delinquent|adequate有時帶有「剛好夠用」的意味。
goods-shipped|在「運送的貨物」的語境中，哪些名詞可使用？|shipment,cargo,consignment|warehouse,invoice,courier,reservation,signature|cargo多指船、飛機或車輛載運的貨物；consignment常指一批託運貨物。
past-due|在「帳款逾期未付」的語境中，哪些形容詞可使用？|overdue,delinquent|redeemable,valid,exempt,complimentary,prior|delinquent較正式，常見於帳戶或貸款通知。
`).map(x=>{const [id,prompt,answers,foils,note]=x.split('|');return {id:'enrich-'+id,prompt,answers:list(answers),foils:list(foils),note};});

// 商務語意下的反義詞；雙向查詢，兩詞都在詞庫時才加入。
const ANTONYMS=lines(`
accept decline
accept reject
increase decrease
increase reduce
increase decline
raise lower
temporary permanent
temporarily permanently
deposit withdrawal
domestic international
borrow lend
arrive depart
accurate inaccurate
prosperity depression
stagnant brisk
experienced inexperienced
attach detach
conserve waste
broaden narrow
extend shorten
available unavailable
complicated simple
satisfaction dissatisfaction
convenience inconvenience
impose waive
commence terminate
considerably slightly
substantially slightly
significantly slightly
completely partially
probable improbable
certain uncertain
`).map(x=>x.split(' '));

const opposites=new Map();
let wrapped=null;
function addAntonyms(has){
 for(const [a,b] of ANTONYMS)if(has(a)&&has(b))for(const [x,y] of [[a,b],[b,a]]){
  if(!opposites.has(x))opposites.set(x,new Set());
  opposites.get(x).add(y);
 }
 if(wrapped&&global.antonymFor===wrapped)return;
 const base=global.antonymFor;
 wrapped=word=>{
  const found=typeof base==='function'?base(word):[];
  return [...new Set([...(Array.isArray(found)?found:[]),...(opposites.get(norm(word?.en||word))||[])])];
 };
 global.antonymFor=wrapped;
}
function addExamples(has){
 const target=global.WORDSTUDIO_EXAMPLES||(global.WORDSTUDIO_EXAMPLES={});
 // 兩份例句表會合併顯示，任一份已有就不追加，以免蓋掉原句。
 const taken=new Set([...Object.keys(target),...Object.keys(global.WORDSTUDIO_EXTRA_EXAMPLES||{})].map(norm));
 let count=0;
 for(const [word,en,zh] of EXAMPLES)if(has(word)&&!taken.has(word)){target[word]=[en,zh];count++;}
 return count;
}
function addFamilies(has){
 const target=global.WORDSTUDIO_FAMILIES||(global.WORDSTUDIO_FAMILIES=[]);
 const owned=new Set(),heads=new Map();
 for(const def of target){
  heads.set(norm(def.head),def);
  for(const term of [def.head,...(def.forms||[]),...(def.uses||[]),...(def.preps||[])])owned.add(norm(term));
 }
 let count=0;
 for(const item of FAMILIES){
  if(!has(item.head))continue;
  let def=heads.get(item.head);
  if(!def&&owned.has(item.head))continue; // 母字已屬於其他字族，維持原歸類
  const extra={};
  for(const key of ['forms','uses','preps'])extra[key]=item[key].filter(term=>has(term)&&!owned.has(term));
  const terms=[...extra.forms,...extra.uses,...extra.preps];
  if(!terms.length)continue;
  if(!def){def={head:item.head,forms:[],uses:[],preps:[]};target.push(def);heads.set(item.head,def);owned.add(item.head);}
  for(const key of ['forms','uses','preps'])def[key]=[...(def[key]||[]),...extra[key]];
  for(const term of terms)owned.add(term);
  count+=terms.length;
 }
 return count;
}
function addGrammar(has){
 const target=global.WORDSTUDIO_GRAMMAR||(global.WORDSTUDIO_GRAMMAR=[]);
 const known=new Set(target.map(g=>norm(g.source)));
 const added=GRAMMAR.filter(g=>has(g.source)&&!known.has(g.source));
 target.push(...added.map(g=>({...g,choices:[...g.choices]})));
 return added.length;
}
function addSynonyms(has){
 const target=global.WORDSTUDIO_SYNONYMS||(global.WORDSTUDIO_SYNONYMS=[]);
 const known=new Set(target.map(g=>g.id));
 let count=0;
 for(const group of SYNONYMS){
  // 說明文字會提到每個答案，因此答案必須全數存在；選項總數須湊滿六個。
  const foils=group.foils.filter(has);
  if(known.has(group.id)||!group.answers.every(has)||foils.length+group.answers.length<6)continue;
  target.push({...group,answers:[...group.answers],foils});count++;
 }
 return count;
}
/* 回傳本次新增數量，方便檢查；重複呼叫時已加入的不再計入。 */
global.enrichCatalog=function enrichCatalog(){
 const bank=new Set((global.WORDSTUDIO_WORDS||[]).map(w=>norm(w.en)));
 const has=term=>bank.has(norm(term));
 addAntonyms(has);
 return {examples:addExamples(has),familyTerms:addFamilies(has),grammar:addGrammar(has),synonyms:addSynonyms(has)};
};
})(window);

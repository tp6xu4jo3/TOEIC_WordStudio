/* 同拼法、不同詞性的詞條。例句與字詞關係原本只以英文拼法查詢，這裡逐項標明詞性，
 * 顯示時只留下與詞條詞性相符的內容；沒有標明的同反義、片語與介系詞搭配一律不顯示，不自動推斷。
 *   examples  各詞性的例句：'bank' = examples.js／examples_extra.js，'detail' = details/NN.txt，或直接寫 [英, 中]
 *   items     同義、反義、片語、介系詞（及需要區分的字族）→ 適用詞性
 *   senses    兼類詞條的中文依詞性分列；不改動詞庫的 zh 與 pos，學習紀錄才對得上
 *   separate  意思無關，字典中不放在同一字族 */
window.WORDSTUDIO_HOMOGRAPHS={
 'resume':{separate:true,senses:{'名詞':'履歷；簡歷','動詞':'繼續；重新開始'},
  examples:{'名詞':'bank','動詞':'detail'},
  items:{'restart':'動詞','suspend':'動詞','discontinue':'動詞','resumption':'動詞','submit a resume':'名詞','resume work':'動詞'}},
 'professional':{examples:{'形容詞':'bank','名詞':['We hired a tax professional to review our accounts.','我們聘請了一位稅務專家來審查帳目。']},items:{'professional business attire':'形容詞'}},
 'interview':{examples:{'名詞':'bank','動詞':['The panel will interview five candidates on Thursday.','面試小組將於星期四面試五位應徵者。']},
  items:{'set up an interview':'名詞'}},
 'position':{examples:{'名詞':'bank','動詞':['Please position the display near the main entrance.','請將展示架放在正門附近。']},
  items:{'be in a position to do':'名詞'}},
 'associate':{examples:{'動詞':'bank','名詞':['She discussed the contract with a business associate.','她與一位事業夥伴討論了那份合約。'],'形容詞':['He was promoted to associate director last spring.','他去年春天升任副總監。']},
  items:{'association':'動詞','be associated with':'動詞','in association with':'動詞'}},
 'lack':{examples:{'名詞':'bank','動詞':['Some applicants lack experience in customer service.','有些應徵者缺乏客戶服務經驗。']},
  items:{'lack confidence':'動詞'}},
 'prospect':{senses:{'名詞':'前景；可能性；希望','動詞':'勘探；探礦'},examples:{'名詞':['bank','detail']},
  items:{'outlook':'名詞','likelihood':'名詞','job prospects':'名詞','have good prospects':'名詞','prospect of':'名詞'}},
 'recruit':{examples:{'動詞':'bank','名詞':['Each new recruit will attend a two-day orientation.','每位新進人員都要參加為期兩天的職前訓練。']}},
 'permit':{senses:{'名詞':'許可證；執照','動詞':'允許；准許'},examples:{'動詞':'bank','名詞':'detail'},
  items:{'allow':'動詞','license':'名詞','prohibit':'動詞','forbid':'動詞','building permit':'名詞','parking permit':'名詞','work permit':'名詞','get a permit':'名詞',"my schedule doesn't permit it":'動詞','have permission to do':'動詞'}},
 'access':{examples:{'名詞':'bank','動詞':['Employees can access the shared files from home.','員工可以在家存取共用檔案。']},
  items:{'gain access to':'名詞','have access to':'名詞','access to':'名詞','access road':'名詞','access the documents':'動詞'}},
 'ban':{examples:{'動詞':'bank','名詞':['The city announced a ban on plastic bags.','市政府宣布禁用塑膠袋。']},items:{'allow':'動詞'}},
 'act':{examples:{'動詞':'bank','名詞':['The new act protects the rights of part-time workers.','這項新法令保障兼職員工的權利。']}},
 'mandate':{examples:{'動詞':'bank','名詞':['The committee has a mandate to review safety standards.','委員會獲得授權審查安全標準。']}},
 'effect':{examples:{'名詞':'bank','動詞':['The new director hopes to effect lasting change in the company.','新任總監希望為公司帶來長遠的改變。']},
  items:{'secondary effect':'名詞','have an effect on':'名詞','come into effect':'名詞','take effect':'名詞','in effect':'名詞','put into effect':'名詞','side effect':'名詞'}},
 'approach':{examples:{'名詞':'bank','動詞':['A sales clerk approached the customer to offer help.','一位店員走近顧客，主動提供協助。']},
  items:{'strict approach to':'名詞'}}
};

# 詞庫資料說明

## 範圍

| 範圍 | 檔案 | 來源 |
|---|---|---|
| Day 1–4 | `data/words.js` | 原有個人題庫，共 824 筆（246、241、167、170） |
| Day 5–30 | `data/days/05.json`–`30.json` | 參考 [Lingoland 的 Hacker TOEIC 詞庫](https://lingolandedu.com/zh-tw/vocabulary/toeic-vocabularies/hacker-toeic-vocabulary)（繁體中文） |

Day 1–4 保留原有詞性、中文意思、分級與搭配；拼法相同但詞性不同時分開顯示。Day 3 的定位校驗點：核心第 1 項 `accustomed`、核心第 40 項 `concentrate`、800 分末項 `throw one's effort into`、900 分末項 `telecommute`。

## Day 5–30

`scripts/lingo.py` 讀取專案外層 `source/` 內已下載的頁面，不會連網。它只擷取單字、詞性與釋義，不擷取來源例句。

- 每個詞性最多保留三個義項；同一天的重複詞條會合併。
- 部分詞性名稱與用語改為台灣習慣寫法，少數有誤或偏僻的釋義以人工校正取代。
- 片語類型與部分片語詞性由規則判斷，未逐筆人工校對，可能有疏漏。
- 來源與紙本教材的收詞、順序和分級可能不同，不應視為教材的完整對照。

每筆包含 `en`、`zh`、`pos`、`type`、`level`。`js/catalog.js` 在載入時補上 DAY、順序與編號；格式有誤的檔案會整天略過，並列為載入失敗。

來源缺少中文的 11 筆詞條已補上常用義，校正表在 scripts/lingo.py。

## 例句

Day 1–4 全部詞條都有本站自編的英文例句，部分附繁體中文翻譯。`data/examples_extra.js` 存放英文例句，`data/examples.js` 存放中英對照，兩者重複時以中英對照優先。

Day 5–30 全部詞條的自編中英例句放在 `data/details/NN.txt`，相同拼法只在最早出現的 DAY 寫一次。`data/enrichment.js` 原有的 78 組例句仍優先顯示。例句依英文拼法查詢，因此跨 DAY 拼法相同的詞條會共用例句；Day 1–4 原本只有英文例句、又在 Day 5–30 重複出現的詞，會改用這裡的中英對照。

## 字族、同反義詞與片語

- 字族以 `data/families.js` 的明確對應建立，沒有列出的詞條獨立顯示。目前的對應以 Day 1–4 為主。
- 同義字來自 `data/synonyms.js` 的語境題組，反義字來自 `data/antonyms.js` 的常見對照；兩者都不是完整的同反義詞典。
- Day 5–30 各詞條的同義、反義、字族、片語與介系詞搭配也在 `data/details/NN.txt`，會與上述資料合併顯示，但不會改變字典的字族分組，也不用來出題。
- 這些例句與關係由 AI（Claude）依語言知識撰寫，經格式檢查與抽樣複查，未逐筆對照權威詞典。沒有把握的關係留空。
- 單字卡的「相關片語」除了字族對應，也會列出詞庫中含有該單字的片語。
- 文法／介系詞題只使用 `data/grammar.js` 與 `data/enrichment.js` 已編輯的題目，不會從單字表任意挖空。

## 學習紀錄

- 難字與錯題以「英文＋詞性」為識別，相同組合的詞條共用紀錄。修改 `en` 或 `pos` 會使該詞條的舊紀錄對不上。
- 訪客紀錄只存在瀏覽器；登入後使用獨立的 Supabase 紀錄，兩者不合併。
- 雲端只保存單字卡錯誤次數、刷題錯誤次數與難字標記，不會改動詞庫檔案。

## 維護

更新 Day 5–30 的例句或字詞關係後，執行 `node scripts/check_details.cjs`，它會列出缺漏、格式錯誤與每日覆蓋率。

更新 Day 1–4 或出題資料後，執行 `node --test tests/quiz.test.cjs`。更新 Day 5–30 時執行 `python -X utf8 scripts/lingo.py`，並查看輸出的缺失、警告與錯誤。詞庫是靜態檔案，更新後需重新發布網站。

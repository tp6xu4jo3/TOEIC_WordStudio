# WORDSTUDIO｜多益字族字典、單字卡與刷題

繁體中文的多益單字學習網站。詞庫是隨網站發布的靜態檔案，不需要打包工具，可用 GitHub Pages 發布。不登入也能使用全部學習功能；帳號只用來跨裝置保存錯題次數與難字，由 Supabase 提供。

## 內容

- **詞庫**：Day 1–30 的單字、片語與搭配。每天一個 JSON，開站時載入；其中 Day 1–4 共 824 筆。畫面上的詞條數與天數依實際載入結果顯示。
- **樹狀字典**：可搜尋，並依 DAY、難度、類型與難字篩選。已建立關係的母字、衍生字、介系詞用法與片語排在同一組，其餘詞條獨立顯示。
- **單字卡**：先回想再揭曉，自評「記得」或「忘了」。可複選 DAY，並選擇依教材順序、錯最多優先、難字，或錯題加難字。有資料時會列出例句、同義字、反義字、字族與片語。
- **刷題**：英選中、中選英、同義複選、搭配／文法填空，可只練錯題或難字。
- **深色／淺色主題**：預設深色，選擇保存在瀏覽器。

### 內容限制

- Day 1–30 每個詞條都有本站自編的中英例句，並視詞條附上同義、反義、字族、片語與介系詞搭配。
- 同義字、反義字、字族與文法題都是有限的整理資料，並非每個詞條都有；沒有把握的關係留空。單字卡查無同義或反義資料時會標示「題庫尚無資料」。
- 拼法相同但詞性不同的詞條（如 resume「履歷」與「繼續」）只顯示符合該詞性的例句與關係；沒有標明詞性的項目不顯示。
- 兼類詞條（如「名詞／動詞」）除 resume、prospect、permit 外，中文、同義與反義未逐項標示詞性。
- 沒有朗讀功能。

## 帳號與學習紀錄

- 以帳號名稱和密碼註冊，不需要信箱。**沒有找回或重設密碼的功能**，忘記密碼就無法再登入該帳號。
- 訪客的錯題次數與難字只存在目前瀏覽器的 `localStorage`。登入後使用獨立的雲端紀錄，不會把訪客紀錄上傳或合併；登出後會回到訪客紀錄。
- 雲端只保存單字卡錯誤次數、刷題錯誤次數與難字標記。答對、每題作答內容和單字卡進度都不會保存。
- 變更會先暫存在瀏覽器，約 12 秒後合併成一批送出，切到背景或恢復連線時也會嘗試送出。上方會顯示同步狀態，失敗時可點擊重試。
- 密碼會先在瀏覽器以 PBKDF2 衍生，再交給 Supabase Auth。帳號內部使用 `.invalid` 網域的識別字，不會寄信。

## 載入失敗時

開站時會等 Day 1–30 載入後才開放操作。若有幾天載入失敗，頁面上方會列出那些 DAY 並提供重試，其餘 DAY 照常使用。只有例句與字詞關係載入失敗時，單字仍可使用；Day 1–4 會暫時退回隨頁面載入的例句（多數只有英文）。相同拼法的資料只存一份，因此其他 DAY 的相同單字也可能受影響。重試成功後頁面會重新整理，目前的題目與單字卡進度會重新開始。

## 目錄

```text
index.html                 頁面
study-schema.sql           Supabase 資料表、存取規則與同步函式
assets/style.css           基本樣式
assets/cards.css           單字卡樣式
assets/study.css           帳號與學習標記樣式
assets/theme.css           深色／淺色主題
data/days/01.json–30.json  Day 1–30 詞條
data/homographs.js         同拼不同詞性的例句與關係標示
data/details/01.txt–30.txt Day 1–30 例句與字詞關係
data/examples.js           中英對照例句
data/examples_extra.js     Day 1–4 英文例句（備援）
data/families.js           字族關係
data/synonyms.js           同義題組
data/antonyms.js           反義字
data/grammar.js            搭配／文法題
js/theme.js                主題切換
js/catalog.js              載入 Day 1–30
js/details.js              解析 Day 1–30 例句與字詞關係，並依詞性過濾
js/engine.js               字族整理與出題
js/preferences.js          訪客難字標記
js/account.js              帳號格式與密碼衍生
js/study.js                訪客／雲端紀錄、登入與批次同步
js/cards.js                單字卡
js/app.js                  啟動流程、字典與刷題
vendor/supabase.js         Supabase JavaScript SDK 2.121.0
scripts/lingo.py           從本機來源頁產生 Day 5–30
scripts/day_files.py       寫入 Day 1–4 並沿用原 id
scripts/build_data*.py     從 xlsx／CSV 更新 Day 1–4
scripts/check_details.cjs  檢查例句與字詞關係、統計覆蓋率
tests/                     自動測試
```

## 本機使用

詞庫以 `fetch` 載入，直接雙擊 `index.html` 時瀏覽器通常會阻擋，無法使用。請在專案目錄啟動本機伺服器：

```bash
python -m http.server 8000
```

再開啟 `http://localhost:8000`。登入與同步需要網路。

## 發布

**GitHub Pages**：Settings → Pages，選擇 Deploy from a branch、`main` 與 `/(root)`。

**改用自己的 Supabase 專案**：

1. 在新專案執行一次 `study-schema.sql`。
2. 在 Auth 設定啟用 Email 登入，並關閉信箱驗證；本站的帳號識別字無法收信。
3. 把 `js/study.js` 的專案網址與 publishable key 換成自己的。

publishable key 本來就會公開在前端，資料由資料列存取規則保護。請勿把 secret 或 service role key 放進本專案。

## 測試

```bash
node --test tests/quiz.test.cjs
```

這組測試檢查 30 天詞庫欄位、原有例句與出題邏輯、30 天載入、載入失敗與重試，以及同拼詞隔離，不包含帳號與同步。`tests/browser_smoke.py` 是另外的瀏覽器檢查，需要 Playwright 與 Chromium。

## 編輯資料

- `data/examples_extra.tsv`：每行 `英文詞條<TAB>英文例句`，執行 `python scripts/build_examples.py` 重新產生 `examples_extra.js`。只在補充資料載入失敗時顯示；修改例句時請一併更新 `data/details/NN.txt`。
- `data/details/NN.txt`：Day 1–30 的例句與字詞關係，格式見 [data/details/README.md](data/details/README.md)，改完執行 `node scripts/check_details.cjs`。
- `data/homographs.js`：同拼不同詞性的例句與關係標示；新增這類詞條或其關係時須一併標明，測試會列出缺漏。
- `data/days/01.json`–`04.json`：可直接編輯，或執行 `python scripts/build_data_from_csv.py 題庫.csv`；`id` 與 `row` 請保留。
- `data/examples.js`：直接維護中英對照例句；與其他例句重複時優先採用。
- Day 5–30 的來源與產生方式見 [DATA_NOTES.md](DATA_NOTES.md)。

本網站為非官方練習工具，與 ETS、Hackers、Lingoland 無關。

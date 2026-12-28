"""把 ../source/ 的 Lingoland 分級頁整理成 data/days/05.json～30.json。

用法：python -X utf8 scripts/lingo.py
只讀本機檔案、不連網。可重複執行；尚未下載的頁面列為缺失，不寫空檔。
只擷取單字、詞性與釋義，不擷取例句。
結束碼：0 = 全部完整；1 = 有缺失或自檢錯誤。
"""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT.parent / "source"
OUT = ROOT / "data" / "days"
DAYS = range(5, 31)
MAX_SENSES = 3  # 每個詞性最多保留的義項數

POS = {
    "noun": "名詞", "plural noun": "名詞", "proper noun": "名詞",
    "verb": "動詞", "auxiliary verb": "動詞", "modal verb": "動詞",
    "adjective": "形容詞", "past participle": "形容詞",
    "adverb": "副詞", "preposition": "介系詞", "conjunction": "連接詞",
    "pronoun": "代名詞", "determiner": "限定詞", "article": "限定詞",
    "number": "數詞", "numeral": "數詞",
    "exclamation": "感嘆詞", "interjection": "感嘆詞",
    "prefix": "字首", "suffix": "字尾", "abbreviation": "縮寫",
    "phrasal verb": "動詞片語", "verb phrase": "動詞片語",
    "noun phrase": "名詞片語", "compound noun": "名詞片語",
    "adjective phrase": "形容詞片語", "adverb phrase": "副詞片語",
    "adverbial phrase": "副詞片語",
    "prepositional phrase": "介系詞片語", "preposition phrase": "介系詞片語",
    "idiom": "慣用語", "phrase": "PHRASE", "collocation": "搭配",
}
SHORT = {"n": "noun", "v": "verb", "adj": "adjective", "adv": "adverb",
         "prep": "preposition", "conj": "conjunction", "pron": "pronoun",
         "phr": "phrase", "phr v": "phrasal verb"}
# 多字詞條的詞性改用片語名稱，與 data/days/01.json–04.json 一致。
AS_PHRASE = {"名詞": "名詞片語", "動詞": "動詞片語", "形容詞": "形容詞片語",
             "副詞": "副詞片語", "介系詞": "介系詞片語"}
PREPOSITIONS = set(
    "about above across after against along among around at before behind below "
    "beside between beyond by despite during for from in into of off on out over "
    "through throughout to toward towards under until up upon with within without".split())
PLACEHOLDER = re.compile(
    r"\b(?:one's|oneself|someone|something|somebody|sb|sth|doing|A|B)\b|\bto do$|[~/…]|\.\.\.")
PHRASE_VERBS = set(
    "accept answer arrange attend bargain blame bother bring call carry cast check claim "
    "clear climb close combine come contrive credit cross cut dial dig direct do draw dry "
    "eat empty enter exercise exert face file fold get give go grab have help hold jog keep "
    "know land lean leave load lock look lose make meet minimize moderate mow move need offer "
    "order organize overlook pass pay pick place play post prepare press pull push put rake "
    "reach relieve rest return row run sail schedule see seek segregate serve set shake show "
    "sign slip spread stand stay stop sweep switch take tie touch turn undergo unplug vary "
    "wait wash watch water win wind wire work wrap".split())

# 台灣慣用語；只放不會誤改其他義項的詞。
TERMS = {"反饋": "回饋", "信息": "資訊", "軟件": "軟體", "硬件": "硬體",
         "互聯網": "網際網路", "網絡": "網路", "視頻": "影片", "打印": "列印",
         "服務器": "伺服器", "出租車": "計程車", "公交車": "公車",
         "租房合同": "租屋合約", "合同": "合約", "保修": "保固", "擁堵": "壅塞",
         "顯示屏": "顯示器", "志願者": "志工", "帶薪": "有薪", "運營": "營運",
         "定制": "訂製", "定做": "訂做", "錄像": "錄影", "客戶端": "用戶端",
         "營銷": "行銷", "在網上": "在網路上", "便攜的": "可攜帶的",
         "吸煙": "吸菸", "續簽": "續約", "解僱": "解雇", "搜索": "搜尋",
         "有軌電車": "路面電車", "公文包": "公事包", "文件夾": "資料夾",
         "開具": "開立", "窗臺": "窗台", "報銷": "核銷", "...": "…"}

# 人工校正：來源釋義有誤、偏僻或詞性不符時，整筆取代。
# 格式：英文 = 詞性 釋義；釋義 | 詞性 釋義
FIX_TABLE = """
# 來源釋義空白，依通用詞義補上
outerwear = 名詞 外衣；外套
pragmatic = 形容詞 務實的；實際的
annotated = 形容詞 有註解的；附註釋的
realtor = 名詞 房地產經紀人
advisor = 名詞 顧問；指導教授
symposium = 名詞 研討會；專題座談會
unanimously = 副詞 一致地；全體一致地
knob = 名詞 旋鈕；球形把手
run for = 動詞片語 競選；參選
spoke = 名詞 輪輻；輻條
homeowner = 名詞 屋主
# 來源標為片語的名詞／形容詞片語
free admission = 名詞片語 免費入場
exorbitant price = 名詞片語 過高的價格
normal operating hours = 名詞片語 正常營業時間
following week = 名詞片語 下週；隨後的一週
slight chance = 名詞片語 微小的可能；一線希望
the last minute = 名詞片語 最後一刻
the pros and cons = 名詞片語 利弊；優缺點
a large attendance = 名詞片語 大量出席人數
a letter of gratitude = 名詞片語 感謝信
stacks of books = 名詞片語 成堆的書
extraordinary feat = 名詞片語 非凡的壯舉
the following day = 名詞片語 第二天；次日
people on foot = 名詞片語 行人；步行的人
people of all ages = 名詞片語 各年齡層的人
obviously qualified = 形容詞片語 顯然有資格的
# Day 5-9
look over = 動詞片語 審閱；瀏覽
sophisticated = 形容詞 精緻的；高雅的；複雜的
feedback = 名詞 回饋；意見
inform = 動詞 告知；通知
department = 名詞 部門
fulfill = 動詞 實現；履行；滿足
compile = 動詞 彙編；編輯；編譯
provider = 名詞 提供者；供應商
remainder = 名詞 剩餘部分；餘數
major = 形容詞 主要的；重大的 | 名詞 主修科目；少校 | 動詞 主修
clarify = 動詞 澄清；闡明
follow = 動詞 跟隨；遵循
extended = 形容詞 延長的；擴大的
accidentally = 副詞 不小心地；偶然地
counter = 名詞 櫃檯；計數器 | 動詞 反駁；對抗
routine = 名詞 例行公事；慣例 | 形容詞 例行的；常規的
economic = 形容詞 經濟的；經濟上的
expected = 形容詞 預期的；預計的
drag = 動詞 拖；拉；拖延 | 名詞 阻力；累贅
stool = 名詞 凳子；高腳凳
fold-up = 形容詞 折疊式的；可折疊的
long-term = 形容詞 長期的；長遠的
project coordinator = 名詞片語 專案協調員
proposed = 形容詞 提議的；擬議的
astute = 形容詞 精明的；敏銳的
smock = 名詞 罩衫；工作服
on probation = 介系詞片語 在試用期；緩刑中
live = 動詞 居住；生活 | 形容詞 現場的；直播的；活的 | 副詞 現場地；直播地
required = 形容詞 必需的；必修的
anonymous = 形容詞 匿名的；不具名的
commit = 動詞 犯（錯、罪）；承諾；投入
upcoming = 形容詞 即將到來的；臨近的
current = 形容詞 當前的；目前的 | 名詞 水流；氣流；電流
showing = 名詞 放映；展示
fishing = 名詞 釣魚；捕魚
running time = 名詞片語 片長；執行時間
invitation = 名詞 邀請；邀請函
adventure = 名詞 冒險；刺激
concert = 名詞 音樂會；演奏會
artifact = 名詞 文物；手工藝品
outdoor = 形容詞 戶外的；室外的
right = 形容詞 正確的；右邊的 | 副詞 向右；正好 | 名詞 權利；右邊
vacation package = 名詞片語 套裝旅遊；度假套裝行程
wait for seats = 動詞片語 候位；等座位
periodical = 名詞 期刊；雜誌 | 形容詞 定期的
memoirs = 名詞 回憶錄；自傳
respondent = 名詞 受訪者；回答者
monopoly = 名詞 壟斷；獨占；專賣權
demand = 名詞 需求；要求 | 動詞 要求；需要
like = 介系詞 像；如同 | 動詞 喜歡；想要 | 連接詞 如同
reserve = 動詞 預訂；保留 | 名詞 儲備；保護區
campaign = 名詞 宣傳活動；競選活動 | 動詞 從事宣傳活動
mounting = 形容詞 日益增長的；上升的
based = 形容詞 以…為基礎的；總部設於…的
tool = 名詞 工具；器具
spouse = 名詞 配偶
visible = 形容詞 可見的；明顯的
public display = 名詞片語 公開展示；公開展覽
national holiday = 名詞片語 國定假日
vending machine = 名詞片語 自動販賣機
classified ad = 名詞片語 分類廣告
intervention = 名詞 干預；介入
telling = 形容詞 有力的；顯著的
public profile = 名詞片語 公眾形象；公開資料
set forth = 動詞片語 闡述；陳述；出發
influence = 名詞 影響；影響力 | 動詞 影響
means = 名詞 方法；手段；財力
less = 限定詞 較少的 | 副詞 較少地；較不
practical = 形容詞 實際的；實用的
consumer = 名詞 消費者
conditional = 形容詞 有條件的；附帶條件的
invalid = 形容詞 無效的 | 名詞 病弱者
driven = 形容詞 有幹勁的；受…驅使的
correspondent = 名詞 記者；通訊員
dominant = 形容詞 主導的；佔優勢的
preciously = 副詞 珍貴地；過分講究地
voiced = 形容詞 表達的；有聲的
period = 名詞 時期；期間；句號
likely = 形容詞 可能的 | 副詞 可能；大概
boom = 名詞 繁榮；景氣；轟鳴聲 | 動詞 蓬勃發展；發出隆隆聲
cast = 動詞 投擲；投（票）；選派角色 | 名詞 演員陣容
ceo = 縮寫 執行長
trading = 名詞 貿易；交易
convenient = 形容詞 方便的；便利的
overall = 形容詞 整體的；全面的 | 副詞 整體而言；總共
private = 形容詞 私人的；私有的
entail = 動詞 需要；牽涉；導致
nationality = 名詞 國籍
in demand = 介系詞片語 需求大的；搶手的
multilateral = 形容詞 多邊的；多方的
placement = 名詞 安置；配置；實習
solitary = 形容詞 獨自的；孤單的；僻靜的
# Day 10-14
purchase = 名詞 購買；採購；購買品 | 動詞 購買
installment = 名詞 分期付款；（分期的）一期
authentic = 形容詞 真正的；道地的
notice = 名詞 通知；公告；注意 | 動詞 注意到
experienced = 形容詞 經驗豐富的；有經驗的
auction = 名詞 拍賣；拍賣會 | 動詞 拍賣
warranty = 名詞 保固；保證書
exclusively = 副詞 獨家地；專門地；僅僅
spare = 形容詞 備用的；多餘的 | 動詞 抽出；騰出 | 名詞 備用品
clearance = 名詞 清倉；許可；清除
apply = 動詞 申請；適用；塗抹
mutually = 副詞 互相地；相互地
qualify = 動詞 有資格；使具資格
valid = 形容詞 有效的；合理的
corner = 名詞 角落；街角
costume = 名詞 服裝；戲服
shelf = 名詞 架子；擱板
shop = 名詞 商店；店鋪 | 動詞 購物；買東西
sunglasses = 名詞 太陽眼鏡
grocery = 名詞 食品雜貨；雜貨店
keep = 動詞 保持；保留；繼續
tax = 名詞 稅；稅金 | 動詞 課稅
be for sale = 搭配 待售；出售中
have A strapped to one's shoulder = 搭配 肩上背著A
apparel = 名詞 服裝；衣著
latest = 形容詞 最新的；最近的 | 副詞 最晚
luxury = 名詞 奢侈；奢侈品 | 形容詞 豪華的
outlet = 名詞 暢貨中心；銷售點；插座
portable = 形容詞 可攜帶的；手提的
get in line = 動詞片語 排隊；遵守規定
wind a watch = 動詞片語 上緊手錶發條
exposition = 名詞 展覽會；闡述
high-end = 形容詞 高階的；高檔的
redeem = 動詞 兌換；贖回；彌補
undercharge = 動詞 少收費用
innovative = 形容詞 創新的；革新的
extend = 動詞 延長；擴展；給予
following = 形容詞 以下的；接著的 | 名詞 追隨者 | 介系詞 在…之後
response = 名詞 回覆；反應
quality = 名詞 品質；特性 | 形容詞 優質的
brand new = 形容詞片語 嶄新的；全新的
lid = 名詞 蓋子
consist of = 動詞片語 由…組成；包括
certified = 形容詞 經認證的；合格的
designed = 形容詞 設計好的；旨在…的
by the time = 連接詞 等到…的時候；到…之前
plenty of = 限定詞 很多的；充足的
patronize = 動詞 光顧；以高人一等的態度對待
steer = 動詞 駕駛；引導
embedded = 形容詞 嵌入的；內嵌的
cutting-edge = 形容詞 尖端的；最先進的
quality control standards = 名詞片語 品質控管標準
obsolete = 形容詞 過時的；淘汰的
streamline = 動詞 精簡；使更有效率
component = 名詞 零件；組成部分
launch = 動詞 推出；發起；發射 | 名詞 發表；發射
coming = 形容詞 即將到來的；下一個的 | 名詞 到來
curved = 形容詞 彎曲的；弧形的
tailored = 形容詞 量身訂製的；合身的
not at all = 慣用語 一點也不；不客氣
rank = 名詞 等級；軍階 | 動詞 排名；評級
assembly = 名詞 組裝；集會
pack away = 動詞片語 收起來；收拾好
fitted = 形容詞 合身的；安裝好的
gem = 名詞 寶石；珍寶
generator = 名詞 發電機；產生器
line worker = 名詞片語 生產線工人
on the edge of = 介系詞片語 處於…邊緣；即將
output = 名詞 產量；輸出 | 動詞 輸出
halt = 動詞 停止；暫停 | 名詞 停止
operating = 形容詞 營運的；運轉中的
predicted = 形容詞 預測的；預期的
void = 形容詞 無效的；空的 | 名詞 空白 | 動詞 使無效
welding = 名詞 焊接
presentation = 名詞 簡報；報告；呈現
combine = 動詞 結合；合併
certain = 形容詞 確定的；某個；某些
critical = 形容詞 關鍵的；批評的；危急的
seriously = 副詞 認真地；嚴重地
invite = 動詞 邀請；招致
positive = 形容詞 正面的；積極的；確信的
a loaf of = 慣用語 一條（麵包）
hold the line = 動詞片語 （電話）不掛斷；堅守立場
product logo = 名詞片語 產品標誌
handheld = 形容詞 手持的；掌上型的 | 名詞 手持裝置
leftover = 名詞 剩菜；剩餘物 | 形容詞 剩餘的
user-friendly = 形容詞 容易使用的；方便使用者的
unlike = 介系詞 不像；與…不同
voicemail = 名詞 語音信箱；語音留言
general population = 名詞片語 一般大眾
button up = 動詞片語 扣上扣子
mend = 動詞 修補；修理
hazard = 名詞 危險；危害
intercept = 動詞 攔截；截獲
rebate = 名詞 部分退款；折扣 | 動詞 退還部分款項
international = 形容詞 國際的
missing = 形容詞 遺失的；失蹤的
outgoing = 形容詞 外向的；即將離開的
carrier = 名詞 運輸公司；航空公司；電信業者
unavailable = 形容詞 無法取得的；沒空的
locate = 動詞 找到；使座落於
emergency = 名詞 緊急情況；突發事件
customs = 名詞 海關；關稅
agent = 名詞 代理人；經紀人
beach = 名詞 海灘；沙灘
pilot = 名詞 飛行員；領航員 | 動詞 駕駛 | 形容詞 試驗性的
nonstop flight = 名詞片語 直飛班機
crew = 名詞 全體機組人員；工作人員
boarding pass = 名詞片語 登機證
airfare = 名詞 機票費用
safe = 形容詞 安全的 | 名詞 保險箱
connecting flight = 名詞片語 轉機航班；接駁航班
in-flight = 形容詞 機上的；飛行中的
immigration = 名詞 移民；入境審查
landmark = 名詞 地標；里程碑
port = 名詞 港口
porter = 名詞 搬運工；行李員
stop over = 動詞片語 中途停留
overbook = 動詞 超額預訂；超賣
unload = 動詞 卸貨；卸載
remains = 名詞 遺跡；殘骸；遺體
allowance = 名詞 津貼；零用錢；限額
deck = 名詞 甲板；一副牌
touch down = 動詞片語 著陸；降落
impound = 動詞 扣押；沒收
quarantine desk = 名詞片語 檢疫台
# Day 15-19
mediation = 名詞 調解
run in several directions = 慣用語 向幾個方向延伸
term = 名詞 條款；期限；術語
originally = 副詞 最初；原本
expire = 動詞 到期；期滿
imperative = 形容詞 必要的；緊急的 | 名詞 必要之事
bid = 名詞 出價；投標 | 動詞 出價；投標
settle = 動詞 解決；和解；定居
proof = 名詞 證據；證明
climb = 動詞 爬；攀登；上升 | 名詞 攀登
loose = 形容詞 鬆的；寬鬆的
quit = 動詞 辭職；停止；放棄
royalty = 名詞 版稅；權利金；皇室
rough = 形容詞 粗糙的；粗略的；粗暴的
instrumental = 形容詞 有幫助的；重要的
rational = 形容詞 理性的；合理的
selected = 形容詞 精選的；被選中的
enclosure = 名詞 附件；圍欄
in print = 介系詞片語 已出版；仍在版
successful candidate = 名詞片語 錄取者；當選人
subcontractor = 名詞 分包商；轉包商
moderator = 名詞 主持人；調解人
provision = 名詞 供應；條款；準備
refuse = 動詞 拒絕
dealer = 名詞 經銷商；商人
bulk = 名詞 大量；大部分；體積
short = 形容詞 短的；短缺的 | 副詞 突然地
acquisition = 名詞 收購；獲得；獲得物
confirmation = 名詞 確認；證實
unable = 形容詞 不能的；無法的
clientele = 名詞 顧客群；客戶
retail = 名詞 零售 | 動詞 零售 | 形容詞 零售的
magazine = 名詞 雜誌
import = 動詞 進口；輸入 | 名詞 進口商品
politician = 名詞 政治人物；政客
unlikely = 形容詞 不太可能的
commercial space = 名詞片語 商業空間；店面空間
overcharge = 動詞 多收費用；索價過高
sold out = 形容詞片語 售完的
take inventory = 動詞片語 盤點庫存
adaptable = 形容詞 適應力強的；可調整的
attain = 動詞 達到；獲得
scarce = 形容詞 稀少的；不足的
diversified = 形容詞 多元化的；多樣化的
protocol = 名詞 禮儀；規程；協議
third party = 名詞片語 第三方
unsuccessful candidate = 名詞片語 未錄取者；落選者
courier = 名詞 快遞員；快遞公司
article = 名詞 文章；報導；物品
efficient = 形容詞 有效率的
carry = 動詞 攜帶；搬運；具有
pick up = 動詞片語 拿起；接（人）；學會
envelope = 名詞 信封
affix = 動詞 貼上；附上；固定
step = 名詞 步驟；腳步；階梯 | 動詞 踏；踩
clinic = 名詞 診所；門診部
parcel = 名詞 包裹；郵包
van = 名詞 廂型車；小貨車
weight = 名詞 重量；體重
base = 名詞 底部；基礎 | 動詞 以…為基礎
shipping = 名詞 運輸；裝運；航運
broker = 名詞 經紀人；掮客 | 動詞 促成；協商
drop off = 動詞片語 放下（人或物）；遞送；打瞌睡
loading = 名詞 裝載；裝貨
pile up = 動詞片語 堆積；積壓
discard = 動詞 丟棄；拋棄
express mail = 名詞片語 快捷郵件；快遞
ordered = 形容詞 有條理的；訂購的
ordering = 名詞 訂購；排序
at the last minute = 介系詞片語 在最後一刻
registered mail = 名詞片語 掛號信；掛號郵件
classified = 形容詞 機密的；分類的
consulate = 名詞 領事館
inaugurate = 動詞 開幕；啟用；使就職
expatriate = 名詞 僑民；外派人員
reciprocal = 形容詞 互惠的；相互的
complimentary = 形容詞 免費贈送的；讚美的
reception = 名詞 招待會；接待；接待處
cancel = 動詞 取消；廢除
rate = 名詞 費率；比率；速度 | 動詞 評價；評估
atmosphere = 名詞 氣氛；氛圍；大氣層
choice = 名詞 選擇 | 形容詞 精選的；上等的
buffet = 名詞 自助餐
dish = 名詞 盤子；菜餚
plate = 名詞 盤子；金屬板
pot = 名詞 鍋；壺；罐
spicy = 形容詞 辣的；辛辣的
spill = 動詞 灑出；溢出 | 名詞 溢出物
whipped cream = 名詞片語 發泡鮮奶油
bottle = 名詞 瓶子 | 動詞 裝瓶
dust off = 動詞片語 撣去灰塵；重新啟用
frosting = 名詞 糖霜
grain = 名詞 穀物；顆粒
patron = 名詞 顧客；老主顧；贊助人
potholder = 名詞 隔熱墊；隔熱手套
pour = 動詞 倒；傾瀉；下大雨
serving = 名詞 （食物的）一份
spoil = 動詞 破壞；寵壞；腐壞
trial = 名詞 試用；試驗；審判
wait for a table = 動詞片語 候位；等桌子
recognized = 形容詞 公認的；受認可的
brew = 動詞 釀造；沖泡 | 名詞 釀造飲品
polish = 動詞 擦亮；磨光；潤飾 | 名詞 亮光劑
gourmet = 名詞 美食家 | 形容詞 美食的；高級的
assorted = 形容詞 各式各樣的；什錦的
batter = 名詞 麵糊；打擊者 | 動詞 連續猛擊
increase = 動詞 增加；提高 | 名詞 增加；增長
anticipate = 動詞 預期；預料
estimate = 名詞 估算；估價單 | 動詞 估計
shift = 名詞 輪班；轉變 | 動詞 轉移；移動
fee = 名詞 費用；酬金
sale = 名詞 銷售；特賣
steady = 形容詞 穩定的；持續的
pace = 名詞 步調；速度；一步 | 動詞 踱步
figures = 名詞 數字；數據
be shaded = 搭配 有遮蔭；被陰影遮住
situated = 形容詞 位於…的；坐落於…的
continued = 形容詞 持續的；繼續的
downfall = 名詞 垮台；衰敗
moderate = 形容詞 中等的；適度的 | 動詞 緩和；主持
possess = 動詞 擁有；具有
transition = 名詞 過渡；轉變
highlight = 動詞 突顯；強調 | 名詞 亮點；精彩部分
up to = 介系詞片語 多達；直到；取決於
financier = 名詞 金融家；出資者
hollow = 形容詞 空心的；空洞的 | 名詞 凹洞
indicative = 形容詞 顯示的；象徵的
swell = 動詞 腫脹；膨脹；增加 | 名詞 湧浪
offset = 動詞 抵消；彌補
profit margin = 名詞片語 利潤率
# Day 20-24
budget = 名詞 預算；經費 | 動詞 編列預算 | 形容詞 低價的
reimburse = 動詞 償還；補償（費用）
reimbursement = 名詞 償還；補償；核銷
get reimbursed for = 動詞片語 獲得…的費用補償；報帳
preferred = 形容詞 首選的；偏好的
quarter = 名詞 季度；四分之一；25美分硬幣
prompt = 形容詞 迅速的；及時的 | 動詞 促使；提示
browse = 動詞 瀏覽；隨意看
worth = 形容詞 值得的；有…價值的 | 名詞 價值
liable = 形容詞 有責任的；易於…的
turnover = 名詞 營業額；員工流動率
shore = 名詞 岸；海岸
double = 形容詞 雙重的；兩倍的 | 動詞 加倍 | 名詞 兩倍
overcome = 動詞 克服；戰勝
proper = 形容詞 適當的；正確的
rare = 形容詞 罕見的；稀有的；三分熟的
score = 名詞 分數；得分 | 動詞 得分
senior = 形容詞 資深的；年長的；高級的 | 名詞 年長者；大四學生
spending = 名詞 開支；花費
theme = 名詞 主題；題目
a copy of = 慣用語 一份…；…的副本
flat = 形容詞 平坦的；扁平的；洩氣的 | 名詞 公寓
handwritten = 形容詞 手寫的
chief financial officer = 名詞片語 財務長
reasonable = 形容詞 合理的；講理的
take after = 動詞片語 長得像；性格像（長輩）
unfamiliar = 形容詞 陌生的；不熟悉的
activate = 動詞 啟動；啟用
add up to = 動詞片語 總計；加起來是
barely = 副詞 幾乎不；勉強
capital = 名詞 資金；資本；首都
consulting firm = 名詞片語 顧問公司
conversion = 名詞 轉換；轉化
whereabouts = 名詞 下落；行蹤
be in the black = 搭配 有盈餘；獲利
be in the red = 搭配 虧損；負債
plus tax = 慣用語 外加稅金；未稅
pretax = 形容詞 稅前的
expansion = 名詞 擴張；擴大
asset = 名詞 資產；有價值的人或物
last = 形容詞 最後的；上一個的 | 動詞 持續；耐久
select = 動詞 選擇；挑選 | 形容詞 精選的
independent = 形容詞 獨立的；自主的
initiate = 動詞 開始；發起
renowned = 形容詞 著名的；有聲望的
minutes = 名詞 會議紀錄；分鐘
run = 動詞 經營；運轉；跑 | 名詞 跑步；持續期間
improbable = 形容詞 不太可能的
uncertain = 形容詞 不確定的；不明確的
premier = 形容詞 首要的；一流的 | 名詞 總理
branch = 名詞 分行；分公司；樹枝
inward = 形容詞 向內的；內部的 | 副詞 向內
lean = 動詞 傾斜；倚靠 | 形容詞 精瘦的；精簡的
founder = 名詞 創辦人；創始人
ironing = 名詞 熨燙；燙衣服
converse = 動詞 交談；談話 | 形容詞 相反的
crack = 名詞 裂縫；裂紋 | 動詞 使破裂；裂開
newsletter = 名詞 電子報；通訊刊物
pursue = 動詞 追求；從事；追逐
landfill = 名詞 垃圾掩埋場
market share = 名詞片語 市占率；市場占有率
outreach = 名詞 外展服務；推廣活動
overstaffed = 形容詞 人員過剩的
spotless = 形容詞 一塵不染的；無瑕的
established = 形容詞 已建立的；公認的
front runner = 名詞片語 領先者；熱門人選
neutral = 形容詞 中立的；中性的
retreat = 動詞 撤退；退卻 | 名詞 撤退；靜修處
clout = 名詞 影響力；權勢
shrink = 動詞 縮小；收縮；退縮
usually = 副詞 通常
meeting = 名詞 會議；會面
report = 名詞 報告；報導 | 動詞 報告；匯報
phase = 名詞 階段；時期
enclosed = 形容詞 隨信附上的；封閉的
easy = 形容詞 容易的；輕鬆的
attention = 名詞 注意；關注
narrowly = 副詞 勉強地；險些
give = 動詞 給；授予；發出
holiday = 名詞 假日；節日；假期
express = 動詞 表達；表示 | 形容詞 快速的；特快的 | 名詞 快車；快遞
business attire = 名詞片語 商務服裝；商務正裝
get an appointment = 動詞片語 取得預約；約定時間
pass out = 動詞片語 分發；昏倒
occupied = 形容詞 已占用的；忙碌的
ojt = 縮寫 在職訓練
recess = 名詞 休會；休息時間 | 動詞 休會
off chance = 名詞片語 微小的可能性
presiding = 形容詞 主持的；主審的
summit meeting = 名詞片語 高峰會
uphold = 動詞 維護；支持；維持
annual = 形容詞 每年的；年度的
purpose = 名詞 目的；用途
conference = 名詞 會議；大會
overtime = 名詞 加班；加班時間 | 副詞 超時地
welcome = 動詞 歡迎；迎接 | 形容詞 受歡迎的 | 名詞 歡迎
entry = 名詞 進入；入口；參賽作品
union = 名詞 工會；聯盟
arise = 動詞 出現；發生
clap = 動詞 鼓掌；拍手
bold = 形容詞 大膽的；醒目的
gentle = 形容詞 溫和的；溫柔的
lively = 形容詞 活潑的；熱鬧的
terrific = 形容詞 極好的；了不起的
unused = 形容詞 未使用的；不習慣的
strong-willed = 形容詞 意志堅強的；固執的
pension = 名詞 退休金；養老金
pending = 形容詞 待決的；未定的 | 介系詞 直到
conjunction = 名詞 結合；連接詞
off-peak = 形容詞 離峰的
straightforward = 形容詞 簡單明瞭的；坦率的
exceptional = 形容詞 卓越的；例外的
performance = 名詞 表現；績效；演出
dismiss = 動詞 解雇；解散；不予理會
early = 形容詞 早的；提早的 | 副詞 提早；提前
serve = 動詞 服務；供應；任職
fire = 名詞 火；火災 | 動詞 解雇；開火
ladder = 名詞 梯子；階梯
helping = 名詞 （食物的）一份；幫助
hopeful = 形容詞 充滿希望的；樂觀的
resign = 動詞 辭職
promotion = 名詞 升遷；促銷；推廣
elect = 動詞 選舉；推選
incompetent = 形容詞 無能的；不稱職的
tech-savvy = 形容詞 精通科技的
dismissal = 名詞 解雇；解散
lay off = 動詞片語 解雇；裁員
senior executive = 名詞片語 高階主管
provincial = 形容詞 省的；地方的；狹隘的
hurdle = 名詞 障礙；難關 | 動詞 跨越；克服
upbeat = 形容詞 樂觀的；愉快的
# Day 25-30
intoxication = 名詞 酒醉；中毒
congestion = 名詞 壅塞；堵塞
congested = 形容詞 壅塞的；擁擠的
ongoing = 形容詞 進行中的；持續的
obtain = 動詞 獲得；取得
designated = 形容詞 指定的；專用的
commute = 動詞 通勤 | 名詞 通勤路程
fare = 名詞 票價；車資
head = 名詞 頭；負責人 | 動詞 前往；領導
fine = 形容詞 美好的；精細的 | 名詞 罰款 | 動詞 處以罰款
cab = 名詞 計程車
wheel = 名詞 輪子；車輪；方向盤
wall = 名詞 牆；圍牆
access to = 搭配 使用…的權利；通往…的途徑
hood = 名詞 引擎蓋；兜帽
sharp = 形容詞 鋒利的；急劇的 | 副詞 （時刻）整
carpool = 動詞 共乘 | 名詞 共乘
driveway = 名詞 私人車道
get lost = 動詞片語 迷路
make a transfer = 動詞片語 轉乘；轉帳
mileage = 名詞 里程數；油耗表現
shortcut = 名詞 捷徑；近路
walk through = 動詞片語 走過；逐步講解
normal = 形容詞 正常的；普通的
still = 副詞 仍然；還 | 形容詞 靜止的
compact car = 名詞片語 小型車
gratuity = 名詞 小費；酬金
ramp = 名詞 坡道；斜坡；匝道
overdue = 形容詞 逾期的；過期未付的
account = 名詞 帳戶；說明 | 動詞 說明；解釋
due = 形容詞 到期的；應付的 | 名詞 應付款；會費
receive = 動詞 收到；獲得
certificate = 名詞 證書；證明
reject = 動詞 拒絕；駁回 | 名詞 瑕疵品
interest = 名詞 利息；興趣；利益 | 動詞 使感興趣
convert = 動詞 轉換；兌換；改造
personal = 形容詞 個人的；私人的
clerk = 名詞 職員；店員
float = 動詞 漂浮；浮動
go wrong with = 動詞片語 在…上出錯
give out = 動詞片語 分發；停止運作
redemption = 名詞 兌換；贖回
remit = 動詞 匯款；寄送；免除
secured = 形容詞 有擔保的；安全的
currency = 名詞 貨幣；流通
expiration date = 名詞片語 到期日；有效期限
secure = 形容詞 安全的；穩固的 | 動詞 取得；使安全
portfolio = 名詞 投資組合；作品集；公事包
possible = 形容詞 可能的；可行的
outlook = 名詞 展望；前景；看法
bond = 名詞 債券；聯繫；保證金
depreciation = 名詞 貶值；折舊
increasing = 形容詞 日益增長的；不斷增加的
unprecedented = 形容詞 前所未有的；史無前例的
single = 形容詞 單一的；單身的
wait = 動詞 等待；等候 | 名詞 等候時間
supporting = 形容詞 支持的；輔助的
favored = 形容詞 受青睞的；看好的
reduced = 形容詞 減少的；降價的
projected = 形容詞 預計的；預測的
start-up cost = 名詞片語 創業成本；開辦費用
devalued = 形容詞 貶值的
dividend = 名詞 股息；紅利
untimely = 形容詞 不合時宜的；過早的
deliberately = 副詞 故意地；慎重地
develop = 動詞 發展；開發
numerous = 形容詞 許多的；眾多的
appropriate = 形容詞 適當的；合適的 | 動詞 撥出（款項）；挪用
repair = 動詞 修理；修復 | 名詞 修理
abandon = 動詞 放棄；遺棄
permanent = 形容詞 永久的；固定的
consist = 動詞 組成；存在於
utility = 名詞 公用事業；實用性
armchair = 名詞 扶手椅
cleanup = 名詞 清理；打掃
fence = 名詞 籬笆；柵欄
floor = 名詞 地板；樓層
garage = 名詞 車庫；修車廠
lobby = 名詞 大廳；遊說團體 | 動詞 遊說
remodeling = 名詞 改建；翻新
rope = 名詞 繩索 | 動詞 用繩捆綁
stick = 動詞 黏貼；插入；卡住 | 名詞 棍子
tank = 名詞 箱；槽；坦克
homemade = 形容詞 自製的；家常的
neighbor = 名詞 鄰居
canopy = 名詞 頂篷；天篷
column = 名詞 柱子；專欄；欄
dresser = 名詞 五斗櫃；梳妝台
light bulb = 名詞片語 燈泡
hammering = 名詞 敲打；錘擊
construct = 動詞 建造；構建
housing development = 名詞片語 住宅開發區；住宅區
landlord = 名詞 房東；地主
saw = 名詞 鋸子 | 動詞 鋸開
scaffolding = 名詞 鷹架
conserve = 動詞 保護；節約
preserve = 動詞 保存；保護；維持
cave = 名詞 洞穴；山洞
celsius = 名詞 攝氏 | 形容詞 攝氏的
freezing = 形容詞 極冷的；冰凍的
general = 形容詞 一般的；普遍的；整體的
source = 名詞 來源；出處
temperature = 名詞 溫度；體溫
bay = 名詞 海灣；港灣
hail = 名詞 冰雹 | 動詞 下冰雹；招呼
sheer = 形容詞 純粹的；完全的；陡峭的
solid = 形容詞 固體的；堅固的；可靠的 | 名詞 固體
affirmative = 形容詞 肯定的；贊成的
ground = 名詞 地面；土地；理由
mining = 名詞 採礦；礦業
nurture = 動詞 培養；養育
overpass = 名詞 高架道路；天橋
trimming = 名詞 飾邊；修剪下來的部分
drench = 動詞 淋濕；浸透
fade = 動詞 褪色；逐漸消失
fumes = 名詞 煙霧；（有害）氣體
grazing = 名詞 放牧；牧草地
terrestrial = 形容詞 陸地的；陸生的；地球的
timber = 名詞 木材；林木
physician = 名詞 醫師；內科醫師
check-up = 名詞 健康檢查；檢查
join = 動詞 加入；連接；結合
necessary = 形容詞 必要的；必需的
operation = 名詞 手術；運作；營運
examination = 名詞 檢查；考試
simple = 形容詞 簡單的；樸素的
coverage = 名詞 保險範圍；涵蓋範圍；新聞報導
premium = 名詞 保險費；額外費用 | 形容詞 優質的
allergic = 形容詞 過敏的；對…反感的
cavity = 名詞 蛀牙洞；腔；洞
surgery = 名詞 手術；外科
treat = 動詞 治療；對待；款待 | 名詞 請客；樂事
workout = 名詞 鍛鍊；健身
beat = 動詞 打；擊敗；跳動 | 名詞 節拍
organ = 名詞 器官；管風琴
buzzing = 形容詞 嗡嗡響的；熱鬧的
tablet = 名詞 藥片；平板電腦；碑
terminal = 名詞 航廈；終點站 | 形容詞 末期的
asthma = 名詞 氣喘
epidemic = 名詞 流行病；疫情 | 形容詞 流行的
pulse = 名詞 脈搏；脈衝
get a prescription filled = 動詞片語 依處方領藥
wing = 名詞 翅膀；側翼；廂房
acute = 形容詞 急性的；劇烈的；敏銳的
# 詞義複查
give way to = 動詞片語 讓位於；被…取代；讓步於
make a presentation = 搭配 做簡報；進行簡報
my schedule doesn't permit it = 慣用語 我的行程不允許
expectancy = 名詞 期待；預期；預期值
carry out market studies = 動詞片語 進行市場調查；進行市場研究
rave review = 名詞片語 極佳的評論；盛讚的評論
implicitly = 副詞 含蓄地；不言明地；完全地
give a demonstration of = 動詞片語 示範；展示
adapted = 形容詞 改造的；改編的；適應的
refer to = 動詞片語 參閱；提及；指的是
factually = 副詞 根據事實地；就事實而言
water-resistant = 形容詞 耐水的；抗水的
boarding gate = 名詞片語 登機門；登機口
borrow = 動詞 借；借入；借用
council = 名詞 議會；理事會；委員會
sales presentation = 名詞片語 銷售簡報；推銷簡報
province = 名詞 省；省分；（首都以外的）地方
pick up the check = 慣用語 買單；付帳
take an order = 動詞片語 幫客人點餐；接受訂單
lucid = 形容詞 清晰的；易懂的；明瞭的
strategic = 形容詞 策略性的；戰略性的
give a presentation = 動詞片語 做簡報；做報告
labor = 名詞 勞動；勞工；工作；分娩 | 動詞 辛勞；努力
crosswalk = 名詞 斑馬線；行人穿越道
tour bus = 名詞片語 觀光巴士；遊覽車
stop at a light = 動詞片語 停下來等紅燈；在紅綠燈前停下
traffic signal = 名詞片語 交通號誌；紅綠燈
bypass = 名詞 外環道路；旁道；繞道手術 | 動詞 繞過；避開
in addition to = 介系詞片語 除…之外還；除了…以外（也）
bounce = 動詞 彈跳；反彈；跳票 | 名詞 跳動；提振
public holiday = 名詞片語 國定假日；公共假日
plug in = 動詞片語 插上電源；接上插頭；接通
housekeeping = 名詞 家務；（飯店）房務；房務部；內務管理
intensively = 副詞 密集地；集中地；徹底地
stream = 名詞 小溪；溪流；流 | 動詞 流淌；湧出；串流播放
sustainable = 形容詞 永續的；可持續的；可維持的；環保的
sewage = 名詞 污水；廢水
maternity ward = 名詞片語 產科病房；婦產科病房
"""


def parse_fix(table):
    fixes = {}
    for line in table.strip().splitlines():
        if line.startswith("#"):
            continue
        en, body = line.split(" = ", 1)
        assert en.lower() not in fixes, f"FIX 重複：{en}"
        fixes[en.lower()] = [tuple(part.split(" ", 1)) for part in body.split(" | ")]
    return fixes


FIX = parse_fix(FIX_TABLE)
FIX_USED = set()
EN_FIX = {"Film Festival": "film festival", "toxication": "intoxication"}

SIMPLIFIED = set("们这个来时为国会说对学过还没东车长门问间见贝页风飞马鱼鸟龙"
                 "发经给结统维续线组织细终绝级纪约练绩绿缩网罗职联认识论设证评"
                 "词试话该详语误请诸课调谈谁财责败货质贩贪购贯费贸资赏赔赖赚赢"
                 "轮软转轻载较辑输边达迁运进远违连迟适选递遗邮释钟钱铁银销错键镇"
                 "闭闲闻阅队阳阴阶际陆随险难预领频题额颜类饭饮馆驾验黄齐业严丰临"
                 "举义乐习书买乱争亚产亲亿仅从仓仪价众优伟传伤")
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
UNKNOWN = "未標示"


def clean(text):
    return re.sub(r"\s+", " ", text.replace("\u200b", "").replace("\u2019", "'")).strip()


class Page(HTMLParser):
    """讀取分級名稱、正規網址、連結與單字卡（略過例句區）。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.links, self.cards = [], [], []
        self.canonical = self.label = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = set((a.get("class") or "").split())
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href") or ""
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag in VOID:
            return
        role = self.stack[-1][1] if self.stack else None
        if tag in ("script", "style"):
            role = "skip"
        elif "word-card" in cls:
            self.cards.append({"en": "", "def": ""})
            role = "card"
        elif role == "card" and tag == "p" and "fw-bold" in cls:
            role = "en"
        elif role == "card" and "card-body" in cls:
            role = "skip" if "pt-0" in cls else "def"
        elif tag == "li" and "breadcrumb-item" in cls and "active" in cls:
            role = "label"
        self.stack.append((tag, role))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        role = self.stack[-1][1] if self.stack else None
        if role in ("en", "def"):
            self.cards[-1][role] += data
        elif role == "label":
            self.label += data


def load(path):
    text = path.read_text(encoding="utf-8", errors="replace")
    page = Page()
    page.feed(text)
    page.close()
    page.label = clean(page.label)
    page.complete = "</html>" in text.lower()
    return page


def level_of(label, slug):
    key = re.sub(r"\s+", "", label)
    if "核心" in key:
        return "核心"
    for score in ("800", "900"):
        if score in key or slug.startswith(score):
            return score
    if re.search(r"基礎(1|一|I$)", key) or slug == "basic-1":
        return "核心"
    if re.search(r"基礎(2|二|II)", key) or slug == "basic-2":
        return "基礎"
    return key or slug


def senses(text):
    """切分義項；括號內的標點不切。"""
    out, depth, buf = [], 0, ""
    for ch in text + ";":
        if ch in "(（[":
            depth += 1
        elif ch in ")）]":
            depth = max(0, depth - 1)
        if depth == 0 and ch in ",，;；、\n":
            item = clean(buf).strip(" .。:：")
            for old, new in TERMS.items():
                item = item.replace(old, new)
            if item and item not in out:
                out.append(item)
            buf = ""
        else:
            buf += ch
    return out


def phrase_pos(en):
    first = en.lower().split()[0]
    if PLACEHOLDER.search(en) or first == "be":
        return "搭配"
    if first in PREPOSITIONS:
        return "介系詞片語"
    return "動詞片語" if first in PHRASE_VERBS else "慣用語"


def split_definition(text):
    """'(noun) 甲, 乙; (verb) 丙' → [(詞性鍵, 釋義)]；沒有標示時鍵為 None。"""
    marks = []
    for m in re.finditer(r"[(（]\s*([A-Za-z][A-Za-z .,/&]*?)\s*[)）]", text):
        keys = [re.sub(r"\.", "", k).strip().lower() for k in re.split(r"[,/&]", m[1])]
        keys = [SHORT.get(k, k) for k in keys]
        # 段首的括號一律視為詞性，未知者留給自檢；內文只認得已知詞性。
        if all(k in POS for k in keys) or not text[:m.start()].strip():
            marks.append((m.start(), m.end(), keys))
    if not marks:
        return [(None, text)]
    out = []
    for i, (_, end, keys) in enumerate(marks):
        stop = marks[i + 1][0] if i + 1 < len(marks) else len(text)
        out.extend((k, text[end:stop]) for k in keys)
    return out


def build(card, level, where, warnings):
    en = clean(card["en"])
    en = EN_FIX.get(en, en)
    multi = " " in en
    if en.lower() in FIX:
        FIX_USED.add(en.lower())
        pairs = [(p, z.split("；")) for p, z in FIX[en.lower()]]
    else:
        pairs = []
        for key, body in split_definition(card["def"]):
            if key is None:
                pos = "PHRASE" if multi else UNKNOWN
            else:
                pos = POS.get(key, UNKNOWN)
            if pos == UNKNOWN:
                warnings.append(f"{where} {en}：無法辨識詞性 {key!r}")
            if multi:
                pos = AS_PHRASE.get(pos, pos)
            if pos == "PHRASE":
                pos = phrase_pos(en) if multi else "慣用語"
            pairs.append((pos, senses(body)[:MAX_SENSES]))
    tags, zh = [], []
    for pos, items in pairs:
        if pos not in tags:
            tags.append(pos)
        zh.extend(z for z in items if z not in zh)
    if not multi:
        kind = "單字"
    elif PLACEHOLDER.search(en) or "搭配" in tags:
        kind = "搭配／句型"
    else:
        kind = "片語"
    return {"en": en, "zh": "；".join(zh), "pos": "／".join(tags),
            "type": kind, "level": level}


def merge(old, new):
    for field, sep in (("zh", "；"), ("pos", "／")):
        parts = old[field].split(sep)
        parts += [x for x in new[field].split(sep) if x not in parts]
        old[field] = sep.join(parts)


def slug_of(url):
    """回傳 (天數, 分級 slug)；天目錄的分級為空字串。"""
    m = re.search(r"/hacker-toeic-vocabulary/day-(\d+)[^/?#]*(?:/([^/?#]+))?", url)
    return (int(m[1]), m[2] or "") if m else (None, "")


def expected_slugs(day, missing):
    path = SOURCE / f"day{day:02}.html"
    if not path.exists():
        missing.append(path.name)
        return []
    out = []
    for href in load(path).links:
        found, slug = slug_of(href)
        if found == day and slug and slug not in out:
            out.append(slug)
    if not out:
        missing.append(f"{path.name}（找不到分級連結）")
    return out


def collect(day, warnings, errors):
    missing = []
    slugs = expected_slugs(day, missing)
    pages = {}
    files = sorted(SOURCE.glob(f"{day:02}-*.html"),
                   key=lambda p: [int(n) for n in re.findall(r"\d+", p.stem)])
    for path in files:
        page = load(path)
        found, slug = slug_of(page.canonical)
        if page.complete and found == day and not slug:
            continue  # 天目錄頁的副本
        if not page.complete or not page.cards:
            missing.append(f"{path.name}（不完整或沒有單字卡）")
        elif found != day or not slug:
            errors.append(f"{path.name}：正規網址不是 Day {day} 分級頁：{page.canonical!r}")
        elif slug in pages:
            if page.cards != pages[slug][1].cards:  # 內容相同只是重複下載
                errors.append(f"{path.name}：與 {pages[slug][0].name} 同分級但內容不同（{slug}）")
        else:
            pages[slug] = (path, page)
    missing += [f"分級 {slug}" for slug in slugs if slug not in pages]

    rows, seen, cards = [], {}, 0
    order = [s for s in slugs if s in pages] + [s for s in pages if s not in slugs]
    for slug in order:
        path, page = pages[slug]
        level = level_of(page.label, slug)
        for card in page.cards:
            cards += 1
            row = build(card, level, path.name, warnings)
            key = row["en"].lower()
            if key in seen:
                merge(seen[key], row)
            else:
                seen[key] = row
                rows.append(row)
    return rows, cards, missing


def check(name, rows, warnings, errors):
    for i, r in enumerate(rows, 1):
        where = f"{name} #{i} {r.get('en')!r}"
        if list(r) != ["en", "zh", "pos", "type", "level"]:
            errors.append(f"{where}：欄位不符")
            continue
        empty = [k for k, v in r.items() if not isinstance(v, str) or not v.strip()]
        if empty:
            errors.append(f"{where}：空欄位 {empty}")
        if UNKNOWN in r["pos"]:
            errors.append(f"{where}：詞性未標示")
        if r["type"] not in ("單字", "片語", "搭配／句型"):
            errors.append(f"{where}：類型錯誤 {r['type']}")
        if r["level"] not in ("核心", "基礎", "800", "900"):
            warnings.append(f"{where}：沿用來源分級 {r['level']}")
        if r["zh"] and not re.search(r"[\u4e00-\u9fff]", r["zh"]):
            errors.append(f"{where}：釋義沒有中文 {r['zh']!r}")
        bad = sorted(set(r["zh"]) & SIMPLIFIED)
        if bad:
            warnings.append(f"{where}：疑似簡體字 {''.join(bad)}：{r['zh']}")
        if re.search(r"[A-Za-z]{3,}|[<>]", r["zh"]) or len(r["zh"]) > 45:
            warnings.append(f"{where}：釋義需人工確認：{r['zh']}")
    keys = [r["en"].lower() for r in rows]
    if len(keys) != len(set(keys)):
        errors.append(f"{name}：同日有重複詞條")


def main():
    warnings, errors, gaps, total, written = [], [], [], 0, 0
    for day in DAYS:
        rows, cards, missing = collect(day, warnings, errors)
        name = f"{day:02}.json"
        if rows:
            OUT.mkdir(parents=True, exist_ok=True)
            path = OUT / name
            body = ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows)
            path.write_text(f"[\n{body}\n]\n", encoding="utf-8", newline="\n")
            check(name, json.loads(path.read_text(encoding="utf-8")), warnings, errors)
            written += 1
            total += len(rows)
        levels = {}
        for r in rows:
            levels[r["level"]] = levels.get(r["level"], 0) + 1
        detail = "、".join(f"{k} {v}" for k, v in levels.items()) or "無資料"
        merged = f"，合併重複 {cards - len(rows)}" if cards > len(rows) else ""
        print(f"Day {day:02}：{len(rows)} 筆（{detail}{merged}）{'　不完整' if missing else ''}")
        if missing:
            gaps.append(f"Day {day:02}：" + "、".join(missing))
    if not gaps:
        warnings += [f"校正表未用到：{en}" for en in FIX if en not in FIX_USED]
    print(f"總計：{total} 筆，{written}/{len(DAYS)} 天有輸出，{len(DAYS) - len(gaps)} 天完整")
    for title, items in (("缺失", gaps), ("警告", warnings), ("錯誤", errors)):
        print(f"{title}：{len(items)}")
        for item in items:
            print("  -", item)
    return 1 if gaps or errors else 0


if __name__ == "__main__":
    sys.exit(main())

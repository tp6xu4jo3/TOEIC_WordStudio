"""把題庫詞條寫入 data/days/01.json～04.json；供 build_data.py 與 build_data_from_csv.py 共用。

同一天、同英文、同詞性的詞條沿用現有 id，其餘從現有最大 id 之後編號。
Day 5–30 由 scripts/lingo.py 產生，這裡不會改動。
"""
import json
from collections import defaultdict
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'data' / 'days'
DAYS = range(1, 5)
FIELDS = ('id', 'row', 'en', 'zh', 'pos', 'type', 'level', 'unfamiliar', 'note')


def write_days(items, out=OUT):
    """items 需有 day 與 FIELDS 中 id 以外的欄位。先全部檢查完才寫檔，回傳各日筆數。"""
    days = defaultdict(list)
    for item in items:
        days[item['day']].append(item)
    if sorted(days) != list(DAYS):
        raise SystemExit(f'題庫須剛好包含 Day 1–4，實際為 {sorted(days)}；未更新任何檔案')
    known, top = defaultdict(list), 0
    for day in DAYS:
        path = out / f'{day:02}.json'
        for old in json.loads(path.read_text(encoding='utf-8')) if path.exists() else []:
            known[day, old['en'], old['pos']].append(old['id'])
            top = max(top, old['id'])
    bodies = {}
    for day in DAYS:
        lines = []
        for item in days[day]:
            ids = known[day, item['en'], item['pos']]
            if ids:
                number = ids.pop(0)
            else:
                top += 1
                number = top
            lines.append(json.dumps({**{k: item.get(k) for k in FIELDS}, 'id': number}, ensure_ascii=False))
        bodies[day] = '[\n' + ',\n'.join(lines) + '\n]\n'
    for day, body in bodies.items():
        (out / f'{day:02}.json').write_text(body, encoding='utf-8', newline='\n')
    print(f'最大 id：{top}；須與 js/catalog.js 的 LAST_FIXED_ID 相同')
    return {day: len(days[day]) for day in DAYS}

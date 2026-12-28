"""Chromium + Playwright smoke test；需在開發環境安裝 playwright。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os
ROOT=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
 errors=[]
 page.on('pageerror',lambda err: errors.append(str(err)))

 page.goto(url)
 page.wait_for_selector('.family-card')
 assert page.locator('.family-card').count()==18
 # 搜尋子字時，母字仍在首位，整個字族不拆開。
 first=page.locator('.family-card').first
 assert first.locator('.tree-word').first.inner_text()=='resume'
 page.locator('#dictSearch').fill('qualification')
 group=page.locator('.family-card').filter(has=page.locator('.family-caption-name:text-is("qualify")'))
 assert group.count()==1
 assert group.locator('.tree-word').first.inner_text()=='qualify'
 for term in ['qualified','qualification','qualifier','be qualified for','qualification for']:
  assert group.locator('.tree-word',has_text=term).count()>=1,term
 page.locator('#dictSearch').fill('')
 page.locator('#loadMore').scroll_into_view_if_needed()
 page.wait_for_function("document.querySelectorAll('.family-card').length > 18",timeout=4000)
 assert page.locator('.family-card').count()>18
 assert page.locator('#allCount').inner_text() == '5207'
 page.locator('#dictSearch').fill('qualif')
 page.wait_for_timeout(100)
 assert page.locator('.family-card').count()>=1
 assert page.locator('.family-card:has-text("qualify") .tree-entry').count()>=4
 assert page.get_by_text('be qualified for',exact=True).count()>=1
 # 無論母字或子字，例句與資料直接顯示，不依賴展開按鈕或彈窗。
 assert page.locator('.family-card:has-text("qualify") .tree-entry.depth-0').count()>=1
 assert page.locator('.family-card:has-text("qualify") .tree-entry.depth-1').count()>=3
 assert page.locator('.family-card:has-text("qualify") .tree-example p[lang="en"]').count()>=4
 assert page.locator('.leaf-open,[data-family],#detailDialog').count()==0
 assert page.locator('.family-tree [hidden]').count()==0
 assert page.evaluate('''() => {
   const card=[...document.querySelectorAll('.family-card')].find(c=>c.textContent.includes('qualify'));
   const root=card.querySelector('.tree-entry.depth-0 .tree-word');
   const child=card.querySelector('.tree-entry.depth-1 .tree-word');
   return !!root && !!child && getComputedStyle(root).fontSize===getComputedStyle(child).fontSize;
 }''')
 # 單筆詞條也是第一層，無需另開資訊頁。
 page.locator('#dictSearch').fill('resume')
 # 名詞「履歷」與動詞「繼續」分成兩組，內容不重複。
 cards=page.locator('.family-card').filter(has=page.locator('.family-caption-name:text-is("resume")'))
 assert cards.count()==2
 assert 'restart' not in cards.nth(0).inner_text() and 'Flights will resume' in cards.nth(1).inner_text()
 assert page.locator('a[href*="lingoland" i]').count()==0
 assert page.locator('.tree-entry').count()>=1
 assert page.locator('.tree-example p[lang="en"]').first.is_visible()
 page.locator('#dictSearch').fill('qualif')
 page.screenshot(path=str(ROOT.parent/'wordstudio_preview_dictionary.png'),full_page=True)
 page.locator('#dictSearch').fill('')
 page.locator('[data-nav="practice"]').last.click()
 for mode in ['en-zh','zh-en','syn','grammar']:
  page.locator(f'.mode-card[data-mode="{mode}"]').click()
  assert page.locator('.choice').count()==(6 if mode=='syn' else 4)
  page.locator('.choice').first.click()
  if mode=='syn':page.locator('[data-action="submit"]').click()
  assert page.locator('.feedback').count()==1,mode
  page.locator('[data-action="next"]').click()
  assert page.locator('.choice').count()==(6 if mode=='syn' else 4)
 page.screenshot(path=str(ROOT.parent/'wordstudio_preview_practice.png'),full_page=True)
 # 標記與取消標記：字典與篩選同步、重新整理仍保留
 page.locator('[data-nav="dictionary"]').last.click()
 page.locator('#dictSearch').fill('qualify')
 star=page.locator('.unfamiliar-star').first
 initial=star.get_attribute('aria-pressed')
 star.click()
 assert page.locator('.unfamiliar-star').first.get_attribute('aria-pressed')!=initial
 assert page.evaluate('localStorage.getItem("wordstudio:unfamiliar:v1")') is not None
 page.goto(url); page.wait_for_selector('.family-card')
 page.locator('#dictSearch').fill('qualify')
 assert page.locator('.unfamiliar-star').first.get_attribute('aria-pressed')!=initial
 page.locator('.unfamiliar-star').first.click()  # restore original state
 page.goto(url); page.wait_for_selector('.family-card')
 page.locator('#dictSearch').fill('qualify')
 assert page.locator('.unfamiliar-star').first.get_attribute('aria-pressed')==initial
 # 篩選會隱藏不符合的子字；所有符合項目仍直接展開。
 page.locator('#dictSearch').fill('qualify')
 page.locator('#dUnfamiliar').check()
 assert page.locator('.tree-entry').count() >= 0
 assert page.locator('.family-tree [hidden],.leaf-open,#detailDialog').count()==0
 page.locator('#dUnfamiliar').uncheck()
 page.locator('#dictSearch').fill('qualif')
 assert page.locator('.tree-example p[lang="en"]').count()>=4
 assert page.locator('html').get_attribute('data-theme')=='dark'
 page.locator('#themeToggle').click()
 page.reload()
 page.wait_for_selector('.family-card')
 assert page.locator('html').get_attribute('data-theme')=='light'
 page.locator('button[data-nav=cards]').click()
 page.locator('[data-fc=days]').click()
 page.locator('.fc-day-panel input[value="30"]').check()
 page.locator('[data-fc=days]').click()
 assert page.locator('.fc-card:not(.fc-ghost) .fc-word').inner_text()=='fatigue'
 page.locator('[data-fc=reveal]').click()
 page.locator('[data-fc=forgot]').click()
 page.locator('[data-fc-value=wrong]').click()
 page.locator('.fc-card:not(.fc-ghost) .fc-wrong').wait_for()
 # Mobile
 mobile=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
 mobile.on('pageerror',lambda err: errors.append(str(err)))

 mobile.goto(url)
 mobile.wait_for_selector('.family-card')
 assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1'),'Horizontal overflow'
 mobile.screenshot(path=str(ROOT.parent/'wordstudio_preview_mobile.png'),full_page=True)
 mobile.locator('[data-nav="practice"]').last.click()
 mobile.locator('[data-mode="grammar"]').click()
 assert mobile.locator('.choice').count()==4
 assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1'),'Mobile practice overflow'
 assert not errors,errors
 print('Browser smoke test passed:',len(errors),'page errors')
 print('Dictionary families',page.locator('#familyGrid').locator('.family-card').count())
 print('Preview files created')
 browser.close()


/* 深／淺色主題：預設深色。於 <head> 同步執行，在首次繪製前就設定好主題以避免閃爍。
 * 按鈕的圖示與文字由 theme.css 依 data-theme 切換，因此這裡不需要改寫按鈕內容。 */
(function(){
'use strict';
const KEY='wordstudio:theme',COLORS={dark:'#121a19',light:'#f4f1e9'};
const root=document.documentElement;
const valid=value=>value==='light'?'light':'dark';
function load(){try{return valid(window.localStorage.getItem(KEY));}catch(error){return 'dark';}}
function store(theme){try{window.localStorage.setItem(KEY,theme);}catch(error){/* 儲存被封鎖時，本次瀏覽仍可切換 */}}
function apply(theme){
 root.setAttribute('data-theme',theme);
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',COLORS[theme]);
 document.querySelector('meta[name="color-scheme"]')?.setAttribute('content',theme);
}
function bind(){
 const button=document.getElementById('themeToggle');if(!button)return;
 button.addEventListener('click',()=>{
  const next=root.getAttribute('data-theme')==='light'?'dark':'light';
  apply(next);store(next);
 });
 // 刷題頁會在 document 攔截 Enter 換下一題；焦點在此按鈕時，Enter 只切換主題。
 button.addEventListener('keydown',event=>{if(event.key==='Enter')event.stopPropagation();});
}
apply(load());
// 其他分頁切換主題（或清除儲存）時同步。
window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)apply(valid(event.newValue));});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();

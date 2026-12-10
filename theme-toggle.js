/* theme-toggle.js — logic đổi sáng/tối (không có nút riêng; nút nằm trong menu người dùng, user-menu.js).
   Lưu lựa chọn trong localStorage; mặc định theo hệ thống. Chạy sớm ở <head> để tránh nháy màu. */
(function(){
var K='bkk-theme',r=document.documentElement;
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function sys(){return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
var v=get();if(v==='dark'||v==='light')r.setAttribute('data-theme',v);
function cur(){return r.getAttribute('data-theme')||sys()}
window.BKKTheme={
  current:cur,
  toggle:function(){var n=cur()==='dark'?'light':'dark';r.setAttribute('data-theme',n);try{localStorage.setItem(K,n)}catch(e){}return n}
};
})();

/* theme-toggle.js — nút đổi sáng/tối. Lưu lựa chọn trong localStorage; mặc định theo hệ thống. */
(function(){
var K='bkk-theme',r=document.documentElement;
function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function sys(){return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
var v=get();if(v==='dark'||v==='light')r.setAttribute('data-theme',v);
function cur(){return r.getAttribute('data-theme')||sys()}
var SUN='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
var MOON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/></svg>';
function init(){
  var bar=document.querySelector('.bar');if(!bar)return;
  var b=document.createElement('button');b.type='button';b.className='thbtn';
  function paint(){var d=cur()==='dark';b.setAttribute('aria-label',d?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối');b.setAttribute('aria-pressed',d?'true':'false');b.innerHTML=d?SUN:MOON}
  b.addEventListener('click',function(){var n=cur()==='dark'?'light':'dark';r.setAttribute('data-theme',n);try{localStorage.setItem(K,n)}catch(e){}paint()});
  bar.appendChild(b);paint();
  /* Lịch sử chỉ còn icon: giữ nhãn cho trình đọc màn hình */
  var hs=bar.querySelectorAll('.hsbtn');if(hs.length>1){hs[hs.length-1].setAttribute('aria-label','Lịch sử');hs[hs.length-1].title='Lịch sử'}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

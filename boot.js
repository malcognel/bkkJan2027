/* ux.js — quy ước chung cho mọi trang:
   - Mọi thao tác xoá: hộp xác nhận (BKKUX.del) rồi thông báo "Hoàn tác" 8 giây.
   - Vuốt trái để xoá trên các thẻ dạng danh sách (BKKUX.swipe, chỉ cảm ứng).
   - Esc hoặc bấm ra ngoài thì đóng hộp thoại (hộp xác nhận ưu tiên đóng trước; lịch sử, sao lưu cũng đóng bằng Esc).
   Nạp trước các file khác để xử lý Esc ở pha capture chạy đầu tiên. */
(function(){
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var CF=null,TO=null;

/* ---------- hộp xác nhận ---------- */
function confirmBox(o){
  o=o||{};
  return new Promise(function(res){
    if(CF)CF.finish(false);
    var prev=document.activeElement,ov=el('div','ux-ov'),box=el('div','ux-box');
    box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',o.title||'Xác nhận');
    box.appendChild(el('h2','ux-t',o.title||'Xác nhận?'));
    if(o.text)box.appendChild(el('p','ux-p',o.text));
    var row=el('div','ux-row'),no=el('button','ux-b',o.cancel||'Huỷ'),yes=el('button','ux-b ux-y'+(o.danger===false?'':' ux-d'),o.ok||'Xoá');
    no.type='button';yes.type='button';row.appendChild(no);row.appendChild(yes);box.appendChild(row);ov.appendChild(box);
    var done=false;
    function finish(v){
      if(done)return;done=true;CF=null;ov.remove();
      try{prev&&prev.isConnected&&prev.focus&&prev.focus()}catch(e){}
      res(v);
    }
    CF={finish:finish};
    no.onclick=function(){finish(false)};yes.onclick=function(){finish(true)};
    ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
    ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)finish(false)});
    document.body.appendChild(ov);no.focus();
  });
}

/* ---------- thông báo hoàn tác ---------- */
function toast(msg,undo,ms){
  if(TO)TO.close();
  var t=el('div','ux-toast');t.setAttribute('role','status');
  t.appendChild(el('span','ux-tm',msg));
  var tm=null,done=false;
  function close(){if(done)return;done=true;clearTimeout(tm);t.remove();TO=null}
  if(undo){
    var b=el('button','ux-ub','Hoàn tác');b.type='button';
    b.onclick=function(){close();var r;try{r=undo()}catch(e){r=null}Promise.resolve(r).then(function(){toast('Đã hoàn tác.',null,2500)},function(){toast('Chưa hoàn tác được.',null,3500)})};
    t.appendChild(b);
  }
  document.body.appendChild(t);TO={close:close};
  tm=setTimeout(close,ms||8000);
}

/* ---------- xoá có xác nhận + hoàn tác ----------
   run() thực hiện việc xoá và trả về hàm hoàn tác (hoặc Promise của nó). */
function del(o){
  return confirmBox({title:o.title||'Xoá mục này?',text:o.text,ok:o.ok||'Xoá'}).then(function(yes){
    if(!yes)return false;
    return Promise.resolve(o.run()).then(function(undo){toast(o.done||'Đã xoá.',typeof undo==='function'?undo:null);return true});
  });
}

/* ---------- vuốt trái để xoá (cảm ứng) ---------- */
function swipe(node,o){
  o=o||{};
  node.style.touchAction='pan-y';
  var s=null,bg=null,sw=false,LIM=-130,TH=-88;
  var zPrev='';
  function start(){
    var p=node.parentNode,cs=getComputedStyle(node);
    if(getComputedStyle(p).position==='static')p.style.position='relative';
    if(cs.position==='static')node.style.position='relative';
    zPrev=node.style.zIndex;node.style.zIndex='1';node.style.transition='none';
    document.documentElement.style.overflowX='hidden';
    bg=el('span','ux-swbg','Xoá');bg.setAttribute('aria-hidden','true');
    bg.style.cssText='left:'+node.offsetLeft+'px;top:'+node.offsetTop+'px;width:'+node.offsetWidth+'px;height:'+node.offsetHeight+'px;border-radius:'+cs.borderRadius;
    p.insertBefore(bg,node);
  }
  function put(x){node.style.transform=x?'translateX('+x+'px)':''}
  function back(){
    node.style.transition='transform .2s ease';put(0);
    setTimeout(function(){if(bg){bg.remove();bg=null}node.style.transition='';node.style.zIndex=zPrev;document.documentElement.style.overflowX=''},220);
  }
  node.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='touch'||e.target.closest('input,textarea,select,a'))return;
    s={x:e.clientX,y:e.clientY,on:false,id:e.pointerId};
  });
  node.addEventListener('pointermove',function(e){
    if(!s||e.pointerId!==s.id)return;
    var dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(!s.on){
      if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){s=null;return}
      if(dx<-14&&Math.abs(dx)>Math.abs(dy)*1.4){s.on=true;sw=true;try{node.setPointerCapture(s.id)}catch(x){}start()}else return;
    }
    var v=Math.max(LIM,Math.min(0,dx));
    put(v);
  });
  node.addEventListener('touchmove',function(e){if(s&&s.on&&e.cancelable)e.preventDefault()},{passive:false});
  function end(e){
    if(!s)return;var on=s.on,dx=e&&e.clientX!=null?e.clientX-s.x:0;s=null;
    if(!on)return;
    setTimeout(function(){sw=false},120);
    if(dx<TH){
      node.style.transition='transform .15s ease';put(-100);
      var reset=function(){back()};
      Promise.resolve(o.onDelete(reset)).then(function(r){document.documentElement.style.overflowX='';if(r===false)back()},back);
    }else back();
  }
  node.addEventListener('pointerup',end);node.addEventListener('pointercancel',function(){if(s&&s.on)back();s=null});
  node.addEventListener('click',function(e){if(sw){e.stopPropagation();e.preventDefault()}},true);
}

/* ---------- Esc ---------- */
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(CF){e.stopImmediatePropagation();e.preventDefault();CF.finish(false);return}
},true);
/* hộp thoại cũ (lịch sử, sao lưu) chưa có Esc */
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var o=document.querySelector('.hsov:not([hidden]),.bkov:not([hidden])');
  if(o){o.hidden=true}
});

/* thông báo có nút hành động (không phải hoàn tác) */
function notice(msg,label,fn,ms){
  if(TO)TO.close();
  var t=el('div','ux-toast');t.setAttribute('role','status');t.appendChild(el('span','ux-tm',msg));
  var tm=null,done=false;function close(){if(done)return;done=true;clearTimeout(tm);t.remove();TO=null}
  var b=el('button','ux-ub',label);b.type='button';b.onclick=function(){close();fn()};t.appendChild(b);
  document.body.appendChild(t);TO={close:close};tm=setTimeout(close,ms||20000);
}
/* service worker: mở lại trang nhanh, báo khi có bản mới */
if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.addEventListener('message',function(e){if(e.data==='bkk-update'){var ae=document.activeElement,typing=ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);if(performance.now()<15000&&!typing)location.reload();else notice('Có bản mới của app.','Cập nhật',function(){location.reload()})}});
  /* đăng ký ngay (không đợi tải xong), rồi gửi danh sách file đang dùng để lưu sẵn cho lần mở sau */
  var sendList=function(reg){
    var go=function(w){if(!w)return;try{var l=[location.href.split('#')[0]].concat(performance.getEntriesByType('resource').map(function(r){return r.name}));w.postMessage({cache:l})}catch(e){}};
    go(reg.active||navigator.serviceWorker.controller);
    if(!reg.active){var n=reg.installing||reg.waiting;if(n)n.addEventListener('statechange',function(){if(n.state==='activated')go(n)})}
  };
  navigator.serviceWorker.register('sw.js').then(function(reg){
    window.addEventListener('load',function(){setTimeout(function(){sendList(reg)},1200)});
    if(document.readyState==='complete')setTimeout(function(){sendList(reg)},1200);
  }).catch(function(){});
}
/* tải bản mới nhất: xoá bộ nhớ đệm của app (KHÔNG đụng dữ liệu, mật khẩu, tài khoản) rồi mở lại */
function hardReload(){
  var go=function(){location.replace(location.pathname+'?u='+Date.now())};
  var p=[];
  try{if(window.caches)p.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}))}catch(e){}
  try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)p.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}))}catch(e){}
  Promise.all(p).then(go,go);setTimeout(go,2500);
}
/* tự kiểm tra bản mới sau khi mở: khác bản đang chạy thì tự tải lại một lần */
if(location.protocol==='https:'&&window.fetch){
  setTimeout(function(){
    var cur=(document.querySelector('script[src*="app.js?v="]')||{}).src||'';cur=(cur.match(/app\.js\?v=([0-9a-z]+)/)||[])[1];
    if(!cur)return;
    fetch(location.pathname+'?chk='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(t){
      var m=t&&t.match(/app\.js\?v=([0-9a-z]+)/);if(!m||m[1]===cur)return;
      var last=+sessionStorage.getItem('bkk-hr')||0;if(Date.now()-last<60000)return;
      var ae=document.activeElement;if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)){notice('Có bản mới của app.','Cập nhật',hardReload);return}
      try{sessionStorage.setItem('bkk-hr',String(Date.now()))}catch(e){}
      hardReload();
    }).catch(function(){});
  },2500);
}
window.BKKUX={confirm:confirmBox,toast:toast,del:del,swipe:swipe,notice:notice,hardReload:hardReload};
})();

/* header: luôn là lớp phủ trên cùng (không chiếm chỗ), #views chừa đệm trên bằng đúng chiều cao header.
   Kéo xuống thì mờ dần 0,5s (nội dung đã nằm sẵn bên dưới, không còn dải trống); chỉ hiện lại khi về đầu trang (không hiện giữa chừng để khỏi che thanh công cụ dính). */
(function(){
function init(){
  var bar=document.querySelector('header.bar'),vs=document.getElementById('views');if(!bar||!vs)return;
  var app=bar.parentNode;if(getComputedStyle(app).position==='static')app.style.position='relative';
  bar.style.position='absolute';bar.style.top='0';bar.style.left='0';bar.style.right='0';bar.style.zIndex='30';
  /* đệm bằng phần tử riêng (không dùng padding-top: sticky sẽ dính lệch xuống dưới đệm) */
  var sp=document.createElement('div');sp.setAttribute('aria-hidden','true');sp.style.cssText='flex:none;pointer-events:none';vs.insertBefore(sp,vs.firstChild);
  function pad(){var h=bar.offsetHeight;sp.style.height=h+'px';vs.style.scrollPaddingTop=h+'px'}
  pad();
  if(window.ResizeObserver)new ResizeObserver(pad).observe(bar);else window.addEventListener('resize',pad);
  bar.style.transition='opacity .5s ease';
  var last=vs.scrollTop,hidden=false,tm=null;
  function hide(){clearTimeout(tm);tm=null;if(hidden)return;hidden=true;bar.style.opacity='0';bar.style.pointerEvents='none'}
  function show(){clearTimeout(tm);tm=null;if(!hidden)return;hidden=false;bar.style.opacity='';bar.style.pointerEvents=''}
  vs.addEventListener('scroll',function(){
    var y=vs.scrollTop,d=y-last;last=y;
    if(y<8){show();return}
    if(d>2){clearTimeout(tm);tm=null;if(y>40)hide();return}
  },{passive:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* nút lên đầu trang: hiện khi cuộn sâu quá ~1,2 màn hình */
(function(){
function init(){
  var vs=document.getElementById('views');if(!vs)return;
  var b=document.createElement('button');b.type='button';b.className='totop';b.hidden=true;b.setAttribute('aria-label','Lên đầu trang');
  b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  b.addEventListener('click',function(){var r=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;vs.scrollTo({top:0,behavior:r?'auto':'smooth'})});
  document.body.appendChild(b);
  var on=false;
  vs.addEventListener('scroll',function(){var v=vs.scrollTop>Math.max(600,vs.clientHeight*1.2);if(v!==on){on=v;b.hidden=!v}},{passive:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* chạm đúp vào nút tab dưới (kể cả tab đang mở) thì cuộn mượt lên đầu tab đó */
(function(){
var lastT=0,lastB=null;
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('.tabs .tab');if(!t)return;
  var now=Date.now();
  if(lastB===t&&now-lastT<400){
    lastT=0;lastB=null;
    var vs=document.getElementById('views');if(!vs)return;
    var r=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    setTimeout(function(){vs.scrollTo({top:0,behavior:r?'auto':'smooth'})},30);
    return;
  }
  lastB=t;lastT=now;
},true);
})();

/* bong bóng neo Trang chủ: bấm để cuộn tới mục, tự sáng theo mục đang xem */
(function(){
function init(){
  var nav=document.getElementById('hnav'),vs=document.getElementById('views');if(!nav||!vs)return;
  var bs=[].slice.call(nav.querySelectorAll('button')),tick=false;
  function tgt(b){return document.getElementById(b.getAttribute('data-to'))}
  bs.forEach(function(b){b.addEventListener('click',function(){
    var t=tgt(b);if(!t)return;
    var r=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    var y=t.getBoundingClientRect().top-vs.getBoundingClientRect().top+vs.scrollTop-nav.offsetHeight-6;
    vs.scrollTo({top:Math.max(0,y),behavior:r?'auto':'smooth'});
  })});
  function spy(){
    tick=false;if(!nav.offsetParent)return;
    var line=vs.getBoundingClientRect().top+nav.offsetHeight+40,cur=null;
    bs.forEach(function(b){var t=tgt(b);if(t&&t.getBoundingClientRect().top<=line)cur=b});
    if(vs.scrollTop+vs.clientHeight>=vs.scrollHeight-4)cur=bs[bs.length-1];
    bs.forEach(function(b){b.classList.toggle('on',b===cur)});
    if(cur&&nav.scrollWidth>nav.clientWidth){var l=cur.offsetLeft-(nav.clientWidth-cur.offsetWidth)/2;nav.scrollTo({left:l})}
  }
  vs.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(spy)}},{passive:true});
  window.addEventListener('hashchange',function(){setTimeout(spy,50)});
  spy();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ---------- chọn từ danh sách (select) có ô tìm kiếm ----------
   Mọi <select> từ 5 mục trở lên mở bảng chọn có tìm kiếm thay cho hộp chọn của trình duyệt.
   Giá trị vẫn nằm trong chính <select> (đổi xong bắn input + change) nên mã cũ không phải sửa. */
(function(){
var MIN=5;
function norm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
function mk(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function title(sel){
  var t=sel.getAttribute('aria-label');if(t)return t;
  var l=sel.labels&&sel.labels[0];if(l){var n=l.firstChild;if(n&&n.nodeType===3&&n.textContent.trim())return n.textContent.trim();var b=l.querySelector('span,b,small');if(b&&!b.contains(sel)&&b.textContent.trim())return b.textContent.trim()}
  var pv=sel.previousElementSibling;if(pv&&/^(LABEL|SPAN|B|SMALL)$/.test(pv.tagName)&&pv.textContent.trim().length<40)return pv.textContent.trim();
  return 'Chọn';
}
var cur=null;
function close(){if(!cur)return;var o=cur;cur=null;o.ov.remove();document.removeEventListener('keydown',o.key,true);/* chạm (điện thoại): không focus lại <select>, vì iOS sẽ bật thêm hộp chọn gốc màu xám sau bảng trắng */
  if(!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)){try{o.sel.focus({preventScroll:true})}catch(e){}}}
function open(sel){
  if(cur||sel.disabled)return;
  var opts=[].slice.call(sel.options).filter(function(o){return !o.disabled&&!o.hidden});
  var ov=mk('div','plsh'),bx=mk('div','plsb pkb');bx.setAttribute('role','dialog');bx.setAttribute('aria-modal','true');bx.setAttribute('aria-label',title(sel));
  bx.appendChild(mk('h3',null,title(sel)));
  var sw=mk('label','plq pss'),si=mk('input');si.type='search';si.placeholder='Tìm nhanh';si.autocomplete='off';si.setAttribute('aria-label','Tìm trong danh sách');sw.appendChild(si);bx.appendChild(sw);
  var list=mk('div','pslist'),rows=[];
  opts.forEach(function(o){
    var b=mk('button','plso'+(o.value===sel.value?' on':''));b.type='button';b.appendChild(mk('b',null,o.textContent));
    b.addEventListener('click',function(){
      if(sel.value!==o.value){sel.value=o.value;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}
      close();
    });
    list.appendChild(b);rows.push({b:b,t:norm(o.textContent)});
  });
  var none=mk('div','psnone','Không có mục khớp');none.hidden=true;list.appendChild(none);
  bx.appendChild(list);ov.appendChild(bx);
  si.addEventListener('input',function(){var q=norm(si.value.trim()),n=0;rows.forEach(function(r){var m=!q||r.t.indexOf(q)>=0;r.b.hidden=!m;if(m)n++});none.hidden=n>0});
  ov.addEventListener('click',function(e){if(e.target===ov)close()});
  var key=function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
  document.addEventListener('keydown',key,true);
  document.body.appendChild(ov);cur={ov:ov,sel:sel,key:key};
  var on=list.querySelector('.on');if(on)on.scrollIntoView({block:'center'});
  if(!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))si.focus();
}
function fits(s){return s&&s.tagName==='SELECT'&&!s.multiple&&s.options.length>=MIN}
function tag(s){if(!s||s.tagName!=='SELECT')return;var on=fits(s);if(on&&!s.dataset.ps){s.dataset.ps='1';s.style.pointerEvents='none'}else if(!on&&s.dataset.ps){delete s.dataset.ps;s.style.pointerEvents=''}}
function scan(root){if(root.tagName==='SELECT')tag(root);else if(root.querySelectorAll)[].forEach.call(root.querySelectorAll('select'),tag)}
function init(){
  scan(document.body);
  new MutationObserver(function(ms){ms.forEach(function(m){
    if(m.type==='childList'){
      if(m.target.tagName==='SELECT')tag(m.target);
      [].forEach.call(m.addedNodes,function(n){if(n.nodeType===1)scan(n)});
    }
  })}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',function(e){
    if(cur)return;
    var t=e.target;
    if(t&&t.tagName==='SELECT'&&t.dataset.ps){e.preventDefault();return}
    var x=e.clientX,y=e.clientY;if(!x&&!y)return;
    /* chạm vào nút/link/ô nhập thì không phải bấm vào select (select khuất sau thanh Lưu vẫn trùng toạ độ) */
    if(t&&t.closest&&t.closest('button,a,input,textarea,[role="button"]'))return;
    var all=document.querySelectorAll('select[data-ps]');
    for(var i=0;i<all.length;i++){
      var s=all[i];if(s.disabled||!s.offsetParent&&getComputedStyle(s).position!=='fixed')continue;
      var r=s.getBoundingClientRect();if(!r.width||!r.height)continue;
      if(t&&s.parentNode&&!s.parentNode.contains(t))continue;
      if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){e.preventDefault();open(s);return}
    }
  },true);
  document.addEventListener('keydown',function(e){
    var s=e.target;if(cur||!s||s.tagName!=='SELECT'||!s.dataset.ps)return;
    if(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();open(s)}
  },true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

/* ---------- Esc: mặc định đóng lớp trên cùng ----------
   Lớp nào đã tự xử lý Esc thì thôi; còn lại (chưa đóng sau Esc) thì đóng giúp. */
(function(){
var SEL='.pm,.plsh,.gl-ov,.gl-view,.hsov,.bkov,.lb,.cpk,.qm,[role="dialog"]';
function shown(e){if(e.hidden||e.closest('[hidden]'))return false;var r=e.getBoundingClientRect();if(!r.width||!r.height)return false;var s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'}
function top(){var a=[].slice.call(document.querySelectorAll(SEL)).filter(function(e){return shown(e)&&!e.parentElement.closest(SEL)});return a[a.length-1]||null}
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape'||ev.defaultPrevented)return;
  var t=ev.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&t.value&&t.type!=='search')return;
  var o=top();if(!o)return;
  setTimeout(function(){
    if(!document.contains(o)||!shown(o))return;
    var c=o.querySelector('.gl-vx,.pmx,[aria-label="Đóng"],[aria-label="Đóng lại"],.x');
    if(c)c.click();else o.click();
  },0);
},true);
})();

/* ---------- khoá cuộn nền khi có lớp phủ (popup, bảng chọn, xem ảnh…) ---------- */
(function(){
var LOCK='.pm,.plsh,.gl-ov,.gl-view,.hsov,.bkov,.lb,.cpk,.qm,.um-ov,.td-ov,.ux-ov,.md-view,.td-lb2,.pkb';
var raf=0;
function shown(e){if(e.hidden||e.closest('[hidden]'))return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).display!=='none'}
function sync(){raf=0;var on=[].some.call(document.querySelectorAll(LOCK),shown);document.documentElement.classList.toggle('ovl',on)}
function kick(){if(!raf)raf=requestAnimationFrame(sync)}
function init(){
  new MutationObserver(kick).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});
  kick();
}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
;
/* Dán địa chỉ Web app của Google Apps Script vào đây (xem README.md).
   Để trống thì ứng dụng chạy chế độ lưu trên từng máy, không đồng bộ. */
window.APP_CONFIG = { scriptUrl: 'https://script.google.com/macros/s/AKfycbxJSnXsv91xDbNmEY-HTAPjl-JuR08gbpDH-UathAWopfbZLsSNMT-rf9hB9fOVbps/exec' };
;
(function(){
var P={
plane:'<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 2H4l-1 1 3 2 2 3 1-1v-3l2-2 3.3 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
bed:'<path d="M3 20V6M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="1.6"/>',
coffee:'<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2.5v2.5M12 2.5v2.5"/>',
utensils:'<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1-4 4-4 8 0 2 1.5 3 4 3"/>',
car:'<path d="M4 17v-5l2-5h12l2 5v5M4 17h16M4 17v2h3v-2M17 17v2h3v-2M4 12h16"/>',
boat:'<path d="M2 19c1.5 1.4 3 1.4 4.5 0s3-1.4 4.5 0 3 1.4 4.5 0 3-1.4 4.5 0M12 3v11M12 4l7 9h-7M12 8l-5 6h5"/>',
umbrella:'<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v7a2 2 0 0 0 4 0"/>',
bag:'<path d="M5 8h14v12H5zM9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M9 12v4M15 12v4"/>',
bowl:'<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>',
ticket:'<path d="M3 8v3a2 2 0 0 1 0 4v3h18v-3a2 2 0 0 1 0-4V8zM14 8v10"/>',
wifi:'<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',
receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
sunrise:'<path d="M12 8V3M9.5 5.5L12 3l2.5 2.5M3 17h18M8 17a4 4 0 0 1 8 0M7 20h10"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
sunset:'<path d="M12 3v5M9.5 5.5L12 8l2.5-2.5M3 17h18M8 17a4 4 0 0 1 8 0M7 20h10"/>',
moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
minus:'<path d="M5 12h14"/>'
};
var EMO={'✈':'plane','🏨':'bed','☕':'coffee','🍽':'utensils','🍜':'utensils','🚕':'car','🚤':'boat','🏖':'umbrella','🍳':'bowl','🧳':'bag','🎟':'ticket','🛍':'bag','📶':'wifi','🛂':'shield','🧾':'receipt','🌅':'sunrise','☀':'sun','🌇':'sunset','🌙':'moon','⏰':'clock'};
function svg(k,s){return '<svg class="ic" viewBox="0 0 24 24" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[k]||'')+'</svg>'}
window.icoSvg=svg;
window.blobUrl=function(id){return '/_blob/'+id};
window.icon=function(k,s){var e=document.createElement('span');e.className='ico';e.innerHTML=svg(k,s);return e};
window.splitIc=function(t){
  t=String(t==null?'':t).replace(/️/g,'');
  var m=t.match(/^\{(\w+)\}\s*/);if(m&&P[m[1]])return[m[1],t.slice(m[0].length)];
  for(var e in EMO)if(t.indexOf(e)===0)return[EMO[e],t.slice(e.length).replace(/^\s+/,'')];
  return['',t];
};
window.stripEmo=function(t){return String(t==null?'':t).replace(/[\u{1F300}-\u{1FAFF}☀-➿⬀-⯿️‍]/gu,'').replace(/\s{2,}/g,' ').trim()};
})();
;
/* Lớp lưu dữ liệu cho bản chạy độc lập (ngoài Claude).
   Trong artifact của Claude thì window.claude đã có sẵn, file này không làm gì.
   Ngoài artifact: nếu config.js có scriptUrl thì dữ liệu và ảnh lưu trên Google Drive
   qua Google Apps Script (apps-script/Code.gs), ai có link đều dùng chung được. */
(function(){
if(window.claude&&window.claude.use)return;
var cfg=window.APP_CONFIG||{},URL=String(cfg.scriptUrl||'').trim();
window.STANDALONE=true;
/* dữ liệu riêng của chuyến đi không nằm trong mã nguồn: bản nhớ trên máy có trước để mở được khi mất mạng */
var PK='bkk-private';
try{window.PRIVATE=JSON.parse(localStorage.getItem(PK))||undefined}catch(e){}
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(URL))return;   // không cấu hình: chế độ lưu trên máy
var LOCALB={};/* ảnh vừa chọn/tải lên: dùng luôn bản trên máy, khỏi chờ Drive tạo ảnh nhỏ */
window.BKKLocal={set:function(id,u){LOCALB[id]=u},get:function(id){return LOCALB[id]},del:function(id){var u=LOCALB[id];delete LOCALB[id];try{if(u)URL.revokeObjectURL(u)}catch(e){}}};
window.blobUrl=function(id,w){return LOCALB[id]||('https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+(w||1200))};

window.aiPlace=function(qs){return api('?action=place&'+qs,90000)};
window.aiReceipt=function(id){return api('?action=ocr&id='+encodeURIComponent(id))};
window.fetchPhotoB64=function(id){return api('?action=img&id='+encodeURIComponent(id)).then(function(r){if(!r||!r.ok)throw new Error('img');return {mime:r.mime,b64:r.b64}})};
var KEY='';try{KEY=localStorage.getItem('bkk-key')||''}catch(e){}
var data={},ver='',inflight=0,lastWrite=0,ls={},ds={},started=false,timer=null,CK='bkk-cache',hasCache=false,svT=null;
/* bộ nhớ đệm: mở app là có dữ liệu ngay, bản mới từ máy chủ về sau thì cập nhật đè lên */
try{var cc=JSON.parse(localStorage.getItem(CK)||'null');if(cc&&cc.data&&KEY){data=cc.data;ver=String(cc.ver||'');hasCache=true}}catch(e){}
function saveCache(){clearTimeout(svT);svT=setTimeout(function(){try{localStorage.setItem(CK,JSON.stringify({ver:ver,data:data}))}catch(e){}},600)}
function jsonp(qs,tmo){
  return new Promise(function(res,rej){
    var name='bkkcb'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
    var s=document.createElement('script'),done=false;
    var to=setTimeout(function(){fin();rej(new Error('timeout'))},tmo||25000);
    function fin(){done=true;clearTimeout(to);try{delete window[name]}catch(e){window[name]=undefined}if(s.parentNode)s.parentNode.removeChild(s)}
    window[name]=function(r){if(done)return;fin();res(r)};
    s.onerror=function(){if(done)return;fin();rej(new Error('network'))};
    s.src=URL+'?'+qs+(KEY?'&k='+encodeURIComponent(KEY):'')+'&callback='+name;
    document.head.appendChild(s);
  });
}

/* màn khoá / chọn người: phong cách card kính mờ — ảnh carousel trên, mặt trời ló, thẻ kính mờ, nút viên thuốc đen */
var GATE_DEF=[{f:'img/stamp-chua.webp',bg:'#FFCB5E',fit:'contain'},{f:'img/stamp-bangkok.webp',bg:'#432E4C',fit:'contain'},{f:'img/stamp-angkor.webp',bg:'#D05C5C',fit:'contain'}];
var GK='bkk-gate';
function gateList(){
  try{var a=JSON.parse(localStorage.getItem(GK)||'null');
    if(Array.isArray(a)){a=a.filter(function(x){return x&&(typeof x.u==='string'&&/^data:image\//.test(x.u)||typeof x.d==='string'&&/^[\w-]{10,}$/.test(x.d)||typeof x.f==='string'&&/^img\/[\w.-]+$/.test(x.f))}).slice(0,20);if(a.length)return a}}catch(e){}
  return GATE_DEF.slice();
}
/* ảnh màn khoá = album "Màn khoá" trong gallery.js (đồng bộ mọi máy); đây chỉ là bản nhớ đệm trên máy để hiện được trước khi nhập mật khẩu */
window.BKKGate={get:gateList,
  raw:function(){try{var a=JSON.parse(localStorage.getItem(GK)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},
  save:function(l){try{localStorage.setItem(GK,JSON.stringify(l));return true}catch(e){return false}}};
/* dựng danh sách ảnh màn khoá từ các mục album (action 'gate' công khai của máy chủ) */
function gateFromDocs(arr){
  var by={};(arr||[]).forEach(function(x){if(x&&x.id)by[x.id]=x});
  var items=[];
  GATE_DEF.forEach(function(d,i){var id='k'+(i+1),o=by[id]||{};if(o.del)return;
    items.push({ord:o.ord!=null?o.ord:i*10,e:o.img?{id:id,d:o.img,bg:'#1b1b1b',fit:'cover'}:{id:id,f:d.f,bg:d.bg,fit:d.fit}})});
  (arr||[]).forEach(function(o){if(!o||/^k[123]$/.test(o.id)||o.del||!/^[\w-]{10,}$/.test(o.img||''))return;
    items.push({ord:o.ord!=null?o.ord:1e6,e:{id:o.id,d:o.img,bg:'#1b1b1b',fit:'cover'}})});
  items.sort(function(a,b){return a.ord-b.ord});
  return items.slice(0,20).map(function(x){return x.e});
}
function slideCss(m,cover){return 'background:'+(m.bg||'#5B45B0')+' url('+(m.d?window.blobUrl(m.d,1000):(m.u||m.f))+') center/'+(!cover&&m.fit==='contain'?'contain':'cover')+' no-repeat'}
function gate(inner,foot){
  if(!document.getElementById('gate-css')){
    try{var fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700&display=swap';document.head.appendChild(fl)}catch(e){}
    var st=document.createElement('style');st.id='gate-css';st.textContent=
'.gt{position:fixed;inset:0;z-index:99999;overflow:hidden;display:flex;flex-direction:column;padding:0;box-sizing:border-box;font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#2b2926;background:radial-gradient(120% 60% at 50% 0%,#FFE9E1 0%,rgba(255,233,225,0) 70%),linear-gradient(180deg,#FFF6F2,#F6EEFB)}'+
'.gt-bgc{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}.gt-bgc i{position:absolute;inset:-6%;opacity:0;transition:opacity .6s ease;filter:blur(18px);will-change:opacity;transform:translateZ(0)}.gt-bgc i.on{opacity:1}.gt-bgc.drag i{transition:none}'+
'.gt-hero{position:relative;z-index:1;flex:none;flex:none;height:48%;min-height:230px;border-radius:0;overflow:hidden;background:#5B45B0}'+
'.gt-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(60,40,130,.28) 0%,rgba(60,40,130,0) 30%,rgba(253,185,43,.12) 100%)}'+
'.gt-tag{position:absolute;z-index:2;left:20px;top:max(16px,calc(env(safe-area-inset-top) + 8px));color:#fff;font-weight:600;font-size:13px;letter-spacing:.04em;text-shadow:0 1px 6px rgba(0,0,0,.5)}'+
'.gt-trk{will-change:transform;display:flex;height:100%;width:100%;transition:transform .5s cubic-bezier(.2,0,0,1);touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}.gt-trk.drag{transition:none;cursor:grabbing}.gt-trk i{position:relative;flex:none;width:100%;height:100%}'+
'.gt-sheet{position:relative;z-index:4;flex:1;min-height:0;margin-top:-34px;border-radius:32px 32px 0 0;padding:26px 28px max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;overflow:auto;background:linear-gradient(180deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.58) 100%);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-top:1px solid rgba(255,255,255,.55);box-shadow:0 -10px 30px rgba(91,69,176,.16)}'+
'.gt-dots{display:flex;justify-content:center;gap:7px;margin:-10px 0 14px}'+
'.gt-dots b{width:8px;height:8px;border-radius:4px;background:#d9d4d0;transition:width .3s,background .3s;cursor:pointer}.gt-dots b.on{width:30px;background:#fff;box-shadow:0 0 0 1px #e9e3df}'+
'.gt-card{width:100%;max-width:340px;margin:0 auto}'+
'.gt-card h2{margin:0 0 10px;font-weight:500;font-size:20px;line-height:1.45;color:#2b2926}'+
'.gt-card p{margin:0 0 14px;font-size:12.5px;line-height:1.55;color:#5f5954;font-weight:400}'+
'.gt-card label{display:block;font-size:13px;color:#9b9591;margin:0 0 6px 2px}'+
'.gt-card input{width:100%;box-sizing:border-box;font:400 14.5px "Be Vietnam Pro",system-ui,sans-serif;padding:12px 18px;border:1px solid #bdb7b2;border-radius:999px;background:#fff;color:#2b2926;margin-bottom:16px;outline:0}'+
'.gt-card input:focus{border-color:#2b2926}'+
'.gt-btn{display:block;width:100%;margin:4px 0 0;font:500 16px "Be Vietnam Pro",system-ui,sans-serif;padding:12px;border:0;border-radius:999px;background:#1F1D1B;color:#fff;cursor:pointer}'+
'.gt-btn:active{transform:scale(.97)}'+
'.gt-card .e{text-align:center;color:#A82F18;font-size:13px;min-height:18px;margin-top:8px}'+
'.gt-names{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
'.gt-names button{font:500 15px "Be Vietnam Pro",system-ui,sans-serif;padding:11px;border:1px solid #bdb7b2;border-radius:999px;background:#fff;color:#2b2926;cursor:pointer}'+
'.gt-names button:active{background:#1F1D1B;color:#fff}'+
'.gt-foot{margin-top:auto;padding-top:12px;text-align:center;font-size:12.5px;color:#4f4a46}.gt-foot b{color:#A82F18;font-weight:500}'+
'@media (prefers-reduced-motion:reduce){.gt-trk{transition:none}}'+
'@media (max-height:640px){.gt-hero{height:34%;min-height:150px}.gt-card h2{font-size:17px;margin-bottom:6px}.gt-card p{display:none}}';
    document.head.appendChild(st);
  }
  var o=document.createElement('div');o.className='gt';
  var GL=gateList();var imgs=GL.map(function(m){return '<i style="'+slideCss(m)+'"></i>'}).join('');var bgl=GL.map(function(m){return '<i style="'+slideCss(m,1)+'"></i>'}).join('');
  o.innerHTML='<div class="gt-bgc" aria-hidden="true">'+bgl+'</div><div class="gt-hero"><div class="gt-trk" aria-hidden="true">'+imgs+'</div><div class="gt-tag">BKK TRIP 01/27</div></div>'+
    '<div class="gt-sheet"><div class="gt-dots" aria-hidden="true">'+GL.map(function(m,i){return '<b'+(i?'':' class="on"')+'></b>'}).join('')+'</div>'+inner+
    '<div class="gt-foot">'+(foot===undefined?'Chưa có mật khẩu? <b>Hỏi người tạo nhóm</b>':foot)+'</div></div>';
  document.body.appendChild(o);
  var trk=o.querySelector('.gt-trk'),hero=o.querySelector('.gt-hero'),dt=o.querySelectorAll('.gt-dots b'),N=dt.length,k=0,iv=null,sx=0,dx=0,drag=false,pid=null;
  function go(n){k=(n%N+N)%N;trk.style.transform='translate3d('+(-k*100)+'%,0,0)';[].forEach.call(o.querySelectorAll('.gt-bgc i'),function(x,i){x.classList.toggle('on',i===k)});[].forEach.call(dt,function(d,i){d.classList.toggle('on',i===k)})}
  function run(){clearInterval(iv);iv=setInterval(function(){if(!o.parentNode){clearInterval(iv);return}if(!drag)go(k+1)},5000)}
  [].forEach.call(dt,function(d,n){d.addEventListener('click',function(){go(n);run()})});
  hero.addEventListener('pointerdown',function(e){if(e.button>0)return;drag=true;sx=e.clientX;dx=0;pid=e.pointerId;trk.classList.add('drag');try{hero.setPointerCapture(pid)}catch(x){}clearInterval(iv)});
  var raf=0;
  function bgFollow(){
    var w=hero.clientWidth||300,p=Math.max(-1,Math.min(1,-dx/w)),t=((k+(p>0?1:-1))%N+N)%N,bg=o.querySelector('.gt-bgc').children;
    [].forEach.call(bg,function(x,i){x.style.opacity=i===k&&t!==k?String(1-Math.abs(p)):(i===t&&t!==k?String(Math.abs(p)):(i===k?'1':'0'))});
  }
  hero.addEventListener('pointermove',function(e){if(!drag)return;dx=e.clientX-sx;trk.style.transform='translate3d(calc('+(-k*100)+'% + '+dx+'px),0,0)';if(!raf)raf=requestAnimationFrame(function(){raf=0;if(drag){o.querySelector('.gt-bgc').classList.add('drag');bgFollow()}})});
  function end(){if(!drag)return;drag=false;trk.classList.remove('drag');var bc=o.querySelector('.gt-bgc');bc.classList.remove('drag');[].forEach.call(bc.children,function(x){x.style.opacity=''});var w=hero.clientWidth||300;if(dx<-w*.15)go(k+1);else if(dx>w*.15)go(k-1);else go(k);run()}
  hero.addEventListener('pointerup',end);hero.addEventListener('pointercancel',end);
  hero.addEventListener('dragstart',function(e){e.preventDefault()});
  go(0);run();
  /* làm tươi ảnh từ máy chủ (không cần mật khẩu); máy chủ cũ chưa có action này thì bỏ qua */
  function bindDots(){dt=o.querySelectorAll('.gt-dots b');N=dt.length;[].forEach.call(dt,function(d,n){d.addEventListener('click',function(){go(n);run()})})}
  jsonp('action=gate').then(function(r){
    if(!r||!r.ok||!Array.isArray(r.gate)||!o.parentNode)return;
    var nl=gateFromDocs(r.gate);if(!nl.length)return;
    if(JSON.stringify(nl)===JSON.stringify(GL.map(function(m){return {id:m.id,d:m.d,f:m.f,u:m.u,bg:m.bg,fit:m.fit}}).map(function(m){var z={};Object.keys(m).forEach(function(k){if(m[k]!==undefined)z[k]=m[k]});return z})))return;
    window.BKKGate.save(nl);GL=nl;
    trk.innerHTML=nl.map(function(m){return '<i style="'+slideCss(m)+'"></i>'}).join('');
    o.querySelector('.gt-bgc').innerHTML=nl.map(function(m){return '<i style="'+slideCss(m,1)+'"></i>'}).join('');
    o.querySelector('.gt-dots').innerHTML=nl.map(function(m,i){return '<b'+(i?'':' class="on"')+'></b>'}).join('');
    bindDots();go(0);run();
  }).catch(function(){});
  return o;
}
function sha(pw){return crypto.subtle.digest('SHA-256',new TextEncoder().encode('bkk27|'+pw)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}
function unlock(){
  return jsonp('action=chk').then(function(r){
    if(r&&r.ok)return;
    if(!r||r.err!=='auth')throw new Error((r&&r.err)||'bad');
    return new Promise(function(res){
      var o=gate('<form class="gt-card"><h2>Let\'s Go Thái Lan!</h2><p>Nhập mật khẩu của nhóm để xem lịch, chi tiêu và ảnh chuyến đi.</p><input type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="current-password" placeholder="Nhập mật khẩu" aria-label="Mật khẩu của nhóm"><button type="submit" class="gt-btn">Mở khoá</button><div class="e" role="status"></div></form>');
      var f=o.querySelector('form'),i=o.querySelector('input'),e=o.querySelector('.e');
      f.addEventListener('submit',function(ev){ev.preventDefault();e.textContent='Đang kiểm tra...';
        sha(i.value.trim()).then(function(h){KEY=h;return jsonp('action=chk')}).then(function(r2){
          if(r2&&r2.ok){try{localStorage.setItem('bkk-key',KEY)}catch(x){}o.remove();res()}
          else{KEY='';e.textContent='Sai mật khẩu.';i.select()}
        }).catch(function(){KEY='';e.textContent='Không kết nối được, thử lại.'});
      });
    });
  });
}
var WHO='';try{WHO=localStorage.getItem('bkk-who')||''}catch(e){}
var NAMES=(window.PRIVATE||{}).names||[];
function askWho(force){
  if(WHO&&!force)return Promise.resolve();
  return new Promise(function(res){
    var o=gate('<div class="gt-card"><h2>Bạn là ai?</h2><p>Để lịch sử ghi đúng người thêm, sửa, xoá.</p><div class="n gt-names"></div></div>','Chọn tên của cậu để vào app');
    var g=o.querySelector('.n');
    NAMES.forEach(function(n){var b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=function(){WHO=n;try{localStorage.setItem('bkk-who',n)}catch(x){}o.remove();res()};g.appendChild(b)});
  });
}
function logOp(op,c,i,before,after){
  if(c==='log'||c==='avatars'||c==='gallery'||c==='media'||(c==='todo'&&(i==='cfg'||String(i).charAt(0)==='m')))return;
  var id='L'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  var e={t:Date.now(),who:WHO||'?',op:op,c:c,i:i};
  if(before!==undefined)e.before=before;if(after!==undefined)e.after=after;
  localSet('log',id,e);
  inflight++;jsonp('action=set&col=log&id='+encodeURIComponent(id)+'&d='+encodeURIComponent(JSON.stringify(e))).then(function(){inflight--;lastWrite=Date.now()},function(){inflight--});
  var ks=Object.keys(data.log||{});
  if(ks.length>340){ks.sort();ks.slice(0,ks.length-300).forEach(function(k){localDel('log',k);jsonp('action=del&col=log&id='+encodeURIComponent(k)).catch(function(){})})}
}
window.BKK={who:function(){return WHO},changeWho:function(){return askWho(true)}};
function api(path,tmo){return jsonp(path.replace(/^\?/,''),tmo)}
function post(body){
  inflight++;
  var q;
  if(body.a==='set')q='action=set&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i)+'&d='+encodeURIComponent(JSON.stringify(body.d));
  else q='action=del&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i);
  return jsonp(q).then(function(r){inflight--;lastWrite=Date.now();if(!r||!r.ok)throw new Error((r&&r.err)||'fail');if(r.ver)ver=r.ver;return r},function(e){inflight--;throw e});
}
var postOK=false;/* POST qua iframe không chạy được trên Apps Script này (đã đo): tắt */
/* gửi cả ảnh trong 1 request POST (form + iframe ẩn) — nhanh hơn nhiều so với hàng trăm request nhỏ */
function upPost(mime,b64){
  return new Promise(function(res,rej){
    var tok='t'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),fr=document.createElement('iframe'),fm=document.createElement('form'),done=false;
    fr.name='bkkf'+tok;fr.style.cssText='position:absolute;width:0;height:0;border:0;visibility:hidden';fr.setAttribute('aria-hidden','true');fr.tabIndex=-1;
    fm.method='POST';fm.action=URL;fm.target=fr.name;fm.acceptCharset='utf-8';fm.style.display='none';
    var f={a:'up',mime:mime,b64:b64,name:tok+'.jpg',tok:tok};if(KEY)f.k=KEY;
    Object.keys(f).forEach(function(k){var i=document.createElement('input');i.type='hidden';i.name=k;i.value=f[k];fm.appendChild(i)});
    var to=setTimeout(function(){end();rej(new Error('timeout'))},30000);
    function end(){done=true;clearTimeout(to);window.removeEventListener('message',on);setTimeout(function(){if(fr.parentNode)fr.parentNode.removeChild(fr);if(fm.parentNode)fm.parentNode.removeChild(fm)},50)}
    function on(ev){var d=ev.data;if(done||!d||typeof d!=='object'||d.bkk!==tok)return;end();var r=d.r;if(r&&r.ok&&r.id)res(r);else rej(new Error((r&&r.err)||'post'))}
    window.addEventListener('message',on);
    document.body.appendChild(fr);document.body.appendChild(fm);fm.submit();
  });
}
function upload(mime,b64,onp){
  if(!postOK)return upChunks(mime,b64,onp);
  return upPost(mime,b64).then(function(r){if(onp){try{onp(1)}catch(e){}}return r},function(){postOK=false;return upChunks(mime,b64,onp)});
}
function upChunks(mime,b64,onp){
  var d=b64.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),CH=7500,tot=Math.ceil(d.length/CH),PAR=48;
  var nm='u'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),nxt=0,done=0,fail=null;
  /* mỗi chunk thử lại 3 lần; 12 chunk chạy song song, chunk nào xong thì lấy chunk tiếp (không đợi cả lượt) */
  function one(j,t){
    return jsonp('action=chunk&nm='+nm+'&i='+j+'&p='+d.slice(j*CH,(j+1)*CH),20000).then(function(r){if(!r||!r.ok)throw new Error('chunk')}).catch(function(e){if(t>=2)throw e;return new Promise(function(ok){setTimeout(ok,400*(t+1))}).then(function(){return one(j,t+1)})});
  }
  function worker(){
    if(fail||nxt>=tot)return Promise.resolve();
    var j=nxt++;
    return one(j,0).then(function(){done++;if(onp){try{onp(done/tot)}catch(e){}}return worker()},function(e){fail=fail||e;throw e});
  }
  var ws=[];for(var k=0;k<Math.min(PAR,tot);k++)ws.push(worker());
  return Promise.all(ws).then(function(){return jsonp('action=fin&nm='+nm+'&n='+tot+'&mime='+encodeURIComponent(mime),40000)}).then(function(r){if(!r||!r.ok)throw new Error((r&&r.err)||'fin');return r});
}
function docsOf(c){return Object.keys(data[c]||{}).map(function(id){var o=data[c][id];return {id:id,data:function(){return o},exists:true}})}
function fire(c){
  (ls[c]||[]).forEach(function(cb){try{cb({docs:docsOf(c)})}catch(e){}});
  Object.keys(ds).forEach(function(p){
    var pc=p.split('/')[0],pi=p.split('/')[1];if(pc!==c)return;
    var o=(data[c]||{})[pi];
    ds[p].forEach(function(cb){try{cb(o?{exists:true,data:function(){return o}}:{exists:false,data:function(){return undefined}})}catch(e){}});
  });
}
function apply(next){
  var cols={};Object.keys(data).forEach(function(c){cols[c]=1});Object.keys(next).forEach(function(c){cols[c]=1});
  var old=data;data=next;saveCache();
  Object.keys(cols).forEach(function(c){if(JSON.stringify(old[c]||{})!==JSON.stringify(next[c]||{}))fire(c)});
}
function poll(first){
  if(inflight||Date.now()-lastWrite<3000)return Promise.resolve();
  return api('?action=list&v='+encodeURIComponent(first?'':ver)+'&_='+Date.now()).then(function(r){
    if(!r||!r.ok)throw new Error('bad');
    if(r.same)return;
    if(inflight||Date.now()-lastWrite<3000)return;
    ver=r.ver||'';apply(r.data||{});
  });
}
function start(){
  if(started)return;started=true;
  timer=setInterval(function(){if(!document.hidden)poll(false).catch(function(){})},6000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)poll(false).catch(function(){})});
  window.addEventListener('online',function(){poll(false).catch(function(){})});
}
function localSet(c,i,o){data[c]=data[c]||{};data[c][i]=o;saveCache();fire(c)}
function localDel(c,i){if(data[c]&&data[c][i]!==undefined){delete data[c][i];saveCache();fire(c)}}
var db={
  collection:function(c){return {
    doc:function(i){return {
      set:function(o){var copy=JSON.parse(JSON.stringify(o)),b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localSet(c,i,copy);logOp(b===undefined?'add':'edit',c,i,b,copy);return post({a:'set',c:c,i:i,d:copy})},
      delete:function(){var b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localDel(c,i);logOp('del',c,i,b);return post({a:'del',c:c,i:i})}
    }},
    onSnapshot:function(cb){(ls[c]=ls[c]||[]).push(cb);setTimeout(function(){try{cb({docs:docsOf(c)})}catch(e){}},0);
      return function(){ls[c]=(ls[c]||[]).filter(function(x){return x!==cb})}}
  }},
  doc:function(p){var c=p.split('/')[0],i=p.split('/')[1];return {
    set:function(o){var copy=JSON.parse(JSON.stringify(o)),b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localSet(c,i,copy);logOp(b===undefined?'add':'edit',c,i,b,copy);return post({a:'set',c:c,i:i,d:copy})},
    onSnapshot:function(cb){(ds[p]=ds[p]||[]).push(cb);var o=(data[c]||{})[i];
      setTimeout(function(){try{cb(o?{exists:true,data:function(){return o}}:{exists:false,data:function(){return undefined}})}catch(e){}},0);
      return function(){ds[p]=(ds[p]||[]).filter(function(x){return x!==cb})}}
  }}
};
function blobToB64(b){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=function(){rej(new Error('read'))};r.readAsDataURL(b)})}
var assets={upload:function(b,meta,onp){
  return blobToB64(b).then(function(b64){inflight++;return upload(b.type||'image/jpeg',b64,onp).then(function(r){inflight--;lastWrite=Date.now();if(r&&r.id){try{LOCALB[r.id]=URL.createObjectURL(b)}catch(e){}try{if(window.BKKMedia)window.BKKMedia.register(r.id,meta||{from:'khac'})}catch(e){}}return r},function(e){inflight--;throw e})}).then(function(r){if(!r.id)throw new Error('noid');return {id:r.id}});
}};
var ready=null;
window.claude={use:function(k){
  if(k==='assets')return Promise.resolve(assets);
  if(k!=='db')return Promise.resolve(null);
  if(!ready){
    /* đã có bản lưu trên máy: hiện ngay, đồng bộ nền; chưa có: hỏi mật khẩu nếu cần rồi tải */
    var load0=function(){
      return api('?action=list&v='+encodeURIComponent(ver)+'&_='+Date.now()).then(function(r){
        if(r&&r.err==='auth')return unlock().then(load0);
        if(!r||!r.ok)throw new Error((r&&r.err)||'bad');
        if(r.same)return;
        ver=r.ver||'';apply(r.data||{});
      });
    };
    if(hasCache)ready=askWho().then(function(){start();load0().catch(function(e){window.BACKEND_ERR=String(e&&e.message||e)});return db});
    else ready=load0().then(function(){return askWho()}).then(function(){start();return db},function(e){window.BACKEND_ERR=String(e&&e.message||e);return null});
  }
  return ready;
}};
/* tải dữ liệu riêng từ Drive sau khi mở khoá. Máy chưa có: tải xong thì mở lại trang. Máy đã có: cập nhật ngầm, có đổi thì báo. */
function loadPrivate(){
  return api('?action=private&_='+Date.now()).then(function(r){
    if(r&&r.err==='auth'&&!window.PRIVATE)return unlock().then(loadPrivate);
    if(!r||!r.ok||!r.private)throw new Error((r&&r.err)||'bad');
    var s=JSON.stringify(r.private),old=null;try{old=localStorage.getItem(PK)}catch(e){}
    if(s===old)return;
    localStorage.setItem(PK,s);
    if(!window.PRIVATE)location.reload();
    else if(window.BKKUX)BKKUX.notice('Lịch trình vừa được cập nhật.','Mở lại',function(){location.reload()});
  });
}
if(!window.PRIVATE)loadPrivate().catch(function(){
  var o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:100000;background:#f6f2ea;color:#2b2a26;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:system-ui,sans-serif';
  var p=document.createElement('div');p.textContent='Chưa tải được dữ liệu chuyến đi. Lần đầu cần có mạng.';
  var b=document.createElement('button');b.type='button';b.textContent='Thử lại';b.style.cssText='font-size:16px;font-weight:700;padding:12px 24px;border:0;border-radius:12px;background:#2b2a26;color:#fffdf8';b.onclick=function(){location.reload()};
  o.appendChild(p);o.appendChild(b);document.body.appendChild(o);
});
else setTimeout(function(){loadPrivate().catch(function(){})},4000);
})();

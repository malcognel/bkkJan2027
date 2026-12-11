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
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(URL))return;   // không cấu hình: chế độ lưu trên máy
window.blobUrl=function(id,w){return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+(w||1200)};

window.aiReceipt=function(id){return api('?action=ocr&id='+encodeURIComponent(id))};
window.fetchPhotoB64=function(id){return api('?action=img&id='+encodeURIComponent(id)).then(function(r){if(!r||!r.ok)throw new Error('img');return {mime:r.mime,b64:r.b64}})};
var KEY='';try{KEY=localStorage.getItem('bkk-key')||''}catch(e){}
var data={},ver='',inflight=0,lastWrite=0,ls={},ds={},started=false,timer=null,CK='bkk-cache',hasCache=false,svT=null;
/* bộ nhớ đệm: mở app là có dữ liệu ngay, bản mới từ máy chủ về sau thì cập nhật đè lên */
try{var cc=JSON.parse(localStorage.getItem(CK)||'null');if(cc&&cc.data&&KEY){data=cc.data;ver=String(cc.ver||'');hasCache=true}}catch(e){}
function saveCache(){clearTimeout(svT);svT=setTimeout(function(){try{localStorage.setItem(CK,JSON.stringify({ver:ver,data:data}))}catch(e){}},600)}
function jsonp(qs){
  return new Promise(function(res,rej){
    var name='bkkcb'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
    var s=document.createElement('script'),done=false;
    var to=setTimeout(function(){fin();rej(new Error('timeout'))},25000);
    function fin(){done=true;clearTimeout(to);try{delete window[name]}catch(e){window[name]=undefined}if(s.parentNode)s.parentNode.removeChild(s)}
    window[name]=function(r){if(done)return;fin();res(r)};
    s.onerror=function(){if(done)return;fin();rej(new Error('network'))};
    s.src=URL+'?'+qs+(KEY?'&k='+encodeURIComponent(KEY):'')+'&callback='+name;
    document.head.appendChild(s);
  });
}

/* màn khoá / chọn người: nền vàng nghệ kẻ lưới isometric, chữ THAILAND khối 3D, ảnh carousel dạng tấm nổi, thẻ trắng phía dưới */
var GATE_IMGS=[['bangkok','50% 38%'],['thailand','50% 60%'],['sawasdee','50% 48%'],['golden','55% 42%'],['cho-mau','50% 50%'],['hoang-hon','50% 60%'],['song','50% 40%']];
function gate(inner){
  if(!document.getElementById('gate-css')){
    try{var fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Lilita+One&family=Baloo+2:wght@500;600;700;800&display=swap';document.head.appendChild(fl)}catch(e){}
    var st=document.createElement('style');st.id='gate-css';st.textContent=
'.gt{position:fixed;inset:0;z-index:99999;overflow:hidden;display:flex;flex-direction:column;font-family:"Baloo 2",system-ui,sans-serif;color:#1F1D1B;background-color:#D9A21B;background-image:repeating-linear-gradient(30deg,rgba(255,255,255,.13) 0 1px,transparent 1px 34px),repeating-linear-gradient(150deg,rgba(255,255,255,.13) 0 1px,transparent 1px 34px)}'+
'.gt-art{position:relative;flex:1;min-height:200px;overflow:hidden}'+
'.gt-word{position:absolute;left:0;right:0;top:max(30px,calc(env(safe-area-inset-top) + 18px));text-align:center;font-family:"Lilita One","Baloo 2",system-ui,sans-serif;font-size:min(24vw,100px);line-height:.95;letter-spacing:.03em;transform:rotate(-4deg)}'+
'.gt-word span{display:inline-block;color:#FFF6DC;text-shadow:1px 1px 0 #E9C46A,2px 2px 0 #E9C46A,3px 3px 0 #E9C46A,4px 4px 0 #C9962A,5px 5px 0 #C9962A,6px 6px 0 #C9962A,7px 7px 0 #C9962A,8px 8px 0 #9C6F12,9px 9px 0 #9C6F12,10px 10px 0 #9C6F12,12px 16px 16px rgba(90,55,0,.35)}'+
'.gt-word span:nth-child(3n+2){color:#FFD76A}.gt-word span:nth-child(odd){transform:translateY(-3px)}'+
'.gt-slab{position:absolute;left:50%;bottom:26px;width:min(66%,260px);aspect-ratio:4/3;max-height:calc(100% - 240px);margin-left:calc(min(66%,260px) / -2);border:4px solid #FFF6DC;border-radius:18px;overflow:hidden;transform:rotate(3deg);box-shadow:6px 6px 0 #9C6F12,12px 14px 18px rgba(90,55,0,.4);background:#5B45B0}'+
'.gt-slab i{position:absolute;inset:0;background-size:cover;opacity:0;transform:scale(1.1);transition:opacity 1.2s ease,transform 7s ease-out}.gt-slab i.on{opacity:1;transform:scale(1)}'+
'.gt-st{position:absolute;z-index:2;font-size:34px;filter:drop-shadow(3px 5px 3px rgba(90,55,0,.4));animation:gtfloat 5s ease-in-out infinite}'+
'@keyframes gtfloat{50%{transform:translateY(-8px) rotate(5deg)}}'+
'.gt-dots{position:absolute;z-index:3;left:0;right:0;bottom:8px;display:flex;justify-content:center;gap:7px}'+
'.gt-dots b{width:9px;height:9px;border-radius:5px;background:rgba(255,255,255,.55);transition:width .3s,background .3s;cursor:pointer}.gt-dots b.on{width:28px;background:#fff}'+
'.gt-sheet{flex:none;position:relative;z-index:4;background:#fff;border-radius:30px 30px 0 0;padding:20px 24px max(14px,env(safe-area-inset-bottom));box-shadow:0 -8px 24px rgba(90,55,0,.25);max-height:68%;overflow:auto}'+
'.gt-logo{font-family:"Lilita One","Baloo 2",system-ui,sans-serif;font-size:24px;line-height:1;color:#5B45B0;text-align:center;margin-bottom:10px}'+
'.gt-logo small{font-size:16px;color:#F08A1D;letter-spacing:.1em;margin-left:6px}.gt-logo span{font-family:"Baloo 2";font-weight:600;font-size:13px;color:#7a6fb0;margin-left:8px}'+
'.gt-card{text-align:center;width:100%;max-width:340px;margin:0 auto}'+
'.gt-card h2{margin:0 0 2px;font-weight:800;font-size:25px;line-height:1.15;color:#1F1D1B}'+
'.gt-card h2 em{font-style:normal;color:#F08A1D}'+
'.gt-card p{margin:0 0 14px;font-size:13.5px;color:#7a756e;font-weight:500}'+
'.gt-card input{width:100%;box-sizing:border-box;font:600 16px "Baloo 2",system-ui,sans-serif;padding:12px 16px;border:2px solid #F3E3B0;border-radius:14px;background:#FFFBF0;color:#1F1D1B;margin-bottom:12px;outline:0;text-align:left}'+
'.gt-card input:focus{border-color:#5B45B0}'+
'.gt-btn{display:block;width:100%;font:700 17px "Baloo 2",system-ui,sans-serif;padding:11px;border:0;border-radius:14px;background:#5B45B0;color:#fff;cursor:pointer;box-shadow:0 5px 0 #3d2d80}'+
'.gt-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #3d2d80}'+
'.gt-card .e{color:#A82F18;font-size:13.5px;font-weight:600;min-height:18px;margin-top:4px}'+
'.gt-names{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}'+
'.gt-names button{font:700 16px "Baloo 2",system-ui,sans-serif;padding:10px 4px;border:2px solid #E4DDFB;border-radius:14px;background:#E4DDFB;color:#1F1D1B;cursor:pointer}'+
'.gt-names button:nth-child(3n+2){background:#FDEBC0;border-color:#FDEBC0}.gt-names button:nth-child(3n){background:#F6D5CE;border-color:#F6D5CE}'+
'.gt-names button:active{transform:scale(.96)}'+
'.gt-foot{margin-top:8px;text-align:center;font-size:12.5px;font-weight:600;color:#9a938b}'+
'@media (prefers-reduced-motion:reduce){.gt-st{animation:none}.gt-slab i{transition:none}}'+
'@media (max-height:660px){.gt-st,.gt-foot{display:none}.gt-word{font-size:min(17vw,70px)}.gt-slab{max-height:calc(100% - 150px)}}';
    document.head.appendChild(st);
  }
  var o=document.createElement('div');o.className='gt';
  var imgs=GATE_IMGS.map(function(m,i){return '<i'+(i?'':' class="on"')+' style="background-image:url(img/'+m[0]+'.webp);background-position:'+m[1]+'"></i>'}).join('');
  var sticks=[['🛺','left:5%;bottom:34px','0s'],['🐘','right:4%;bottom:46px','1.2s'],['🛕','right:7%;top:200px;font-size:32px','2.4s'],['🛵','left:6%;top:196px;font-size:30px','.6s']];
  var word='THAI<br>LAND'.split('').length&&['THAI','LAND'].map(function(w){return w.split('').map(function(c){return '<span>'+c+'</span>'}).join('')}).join('<br>');
  o.innerHTML='<div class="gt-art"><div class="gt-word" aria-hidden="true">'+word+'</div>'+
    sticks.map(function(x){return '<span class="gt-st" aria-hidden="true" style="'+x[1]+';animation-delay:'+x[2]+'">'+x[0]+'</span>'}).join('')+
    '<div class="gt-slab" aria-hidden="true">'+imgs+'</div><div class="gt-dots" aria-hidden="true">'+GATE_IMGS.map(function(m,i){return '<b'+(i?'':' class="on"')+'></b>'}).join('')+'</div></div>'+
    '<div class="gt-sheet"><div class="gt-logo">BKK TRIP<small>01/27</small><span lang="th">สวัสดีค่ะ 🙏</span></div>'+inner+'<div class="gt-foot">🌴 Bangkok · Koh Larn · 12–18/01/2027 🌴</div></div>';
  document.body.appendChild(o);
  var im=o.querySelectorAll('.gt-slab i'),dt=o.querySelectorAll('.gt-dots b'),k=0,iv=null;
  function show(n){im[k].classList.remove('on');dt[k].classList.remove('on');k=n%im.length;im[k].classList.add('on');dt[k].classList.add('on')}
  function run(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;iv=setInterval(function(){if(!o.parentNode){clearInterval(iv);return}show(k+1)},4200)}
  [].forEach.call(dt,function(d,n){d.addEventListener('click',function(){clearInterval(iv);show(n);run()})});
  run();
  return o;
}
function sha(pw){return crypto.subtle.digest('SHA-256',new TextEncoder().encode('bkk27|'+pw)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}
function unlock(){
  return jsonp('action=chk').then(function(r){
    if(r&&r.ok)return;
    if(!r||r.err!=='auth')throw new Error((r&&r.err)||'bad');
    return new Promise(function(res){
      var o=gate('<form class="gt-card"><h2>Chào mừng <em>đến Thái!</em></h2><p>Nhập mật khẩu của nhóm để mở</p><input type="password" autocomplete="current-password" placeholder="Mật khẩu" aria-label="Mật khẩu của nhóm"><button type="submit" class="gt-btn">Mở khoá</button><div class="e" role="status"></div></form>');
      var f=o.querySelector('form'),i=o.querySelector('input'),e=o.querySelector('.e');i.focus();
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
var NAMES=['Lâm','Mai','Công','Tiên','Bảo','Jen'];
function askWho(force){
  if(WHO&&!force)return Promise.resolve();
  return new Promise(function(res){
    var o=gate('<div class="gt-card"><h2>Bạn <em>là ai?</em></h2><p>Để lịch sử ghi đúng người thêm, sửa, xoá</p><div class="n gt-names"></div></div>');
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
function api(path){return jsonp(path.replace(/^\?/,''))}
function post(body){
  inflight++;
  var q;
  if(body.a==='set')q='action=set&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i)+'&d='+encodeURIComponent(JSON.stringify(body.d));
  else q='action=del&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i);
  return jsonp(q).then(function(r){inflight--;lastWrite=Date.now();if(!r||!r.ok)throw new Error((r&&r.err)||'fail');if(r.ver)ver=r.ver;return r},function(e){inflight--;throw e});
}
function upload(mime,b64){
  var d=b64.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),CH=7500,tot=Math.ceil(d.length/CH);
  var nm='u'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),i=0;
  function next(){
    if(i>=tot)return jsonp('action=fin&nm='+nm+'&n='+tot+'&mime='+encodeURIComponent(mime)).then(function(r){if(!r||!r.ok)throw new Error((r&&r.err)||'fin');return r});
    var ps=[];for(var j=i;j<Math.min(tot,i+12);j++)ps.push(jsonp('action=chunk&nm='+nm+'&i='+j+'&p='+d.slice(j*CH,(j+1)*CH)));
    i+=12;
    return Promise.all(ps).then(function(rs){rs.forEach(function(r){if(!r||!r.ok)throw new Error('chunk')});return next()});
  }
  return next();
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
var assets={upload:function(b,meta){
  return blobToB64(b).then(function(b64){inflight++;return upload(b.type||'image/jpeg',b64).then(function(r){inflight--;lastWrite=Date.now();if(r&&r.id){try{if(window.BKKMedia)window.BKKMedia.register(r.id,meta||{from:'khac'})}catch(e){}}return r},function(e){inflight--;throw e})}).then(function(r){if(!r.id)throw new Error('noid');return {id:r.id}});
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
})();

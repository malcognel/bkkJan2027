/* gallery.js — ảnh trang trí: carousel ở đầu tab Lịch, banner mỏng ở 3 tab còn lại.
   Chỉ thêm phần tử mới (class .hero / .ban), không đụng cấu trúc cũ. Ảnh nằm trong thư mục img/. */
(function(){
var S=[
 {f:'img/bangkok.webp',t:'Bangkok',s:'12–18/01/2027 · 6 người',p:'50% 38%',alt:'Tượng thần giữ chùa sơn màu rực rỡ dưới trời xanh'},
 {f:'img/thailand.webp',t:'Thailand',s:'Tuk-tuk, đền chùa, trà sữa Thái',p:'50% 62%',alt:'Xe tuk-tuk xanh vàng trên nền poster cam'},
 {f:'img/sawasdee.webp',t:'Sawasdee',s:'Chào buổi tối ở phố',p:'50% 48%',alt:'Chồng bảng chào mừng nhiều thứ tiếng trên thân cây'},
 {f:'img/golden.webp',t:'Golden hour',s:'Tượng Phật vàng giữa phố',p:'55% 42%',alt:'Đầu tượng Phật vàng nhìn qua khe giữa các toà nhà'}
];
var BAN={'v-ngay':1,'v-tien':0,'v-chot':2};   /* tab -> ảnh */
function el(t,c){var e=document.createElement(t);if(c)e.className=c;return e}
function img(s,lazy){var i=el('img');i.src=s.f;i.alt=s.alt;i.decoding='async';if(lazy)i.loading='lazy';i.style.objectPosition=s.p;return i}

function hero(host){
  if(host.querySelector(':scope > .hero'))return;
  var h=el('section','hero');h.setAttribute('aria-roledescription','carousel');h.setAttribute('aria-label','Ảnh chuyến đi');
  var tr=el('div','hero-track');tr.tabIndex=0;h.appendChild(tr);
  var dots=el('div','hero-dots');
  S.forEach(function(s,i){
    var sl=el('figure','hero-slide');sl.appendChild(img(s,i>0));
    var cap=el('figcaption','hero-cap');var b=el('b');b.textContent=s.t;var sm=el('small');sm.textContent=s.s;cap.appendChild(b);cap.appendChild(sm);sl.appendChild(cap);
    tr.appendChild(sl);
    var d=el('button','hero-dot');d.type='button';d.setAttribute('aria-label','Ảnh '+(i+1)+'/'+S.length);d.onclick=function(){go(i,true)};dots.appendChild(d);
  });
  h.appendChild(dots);host.insertBefore(h,host.firstChild);
  var cur=0,timer=null,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mark(){[].forEach.call(dots.children,function(d,i){d.classList.toggle('on',i===cur);if(i===cur)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')})}
  function go(i,user){cur=(i+S.length)%S.length;tr.scrollTo({left:cur*tr.clientWidth,behavior:reduce?'auto':'smooth'});mark();if(user)stop()}
  function stop(){clearInterval(timer);timer=null}
  function play(){if(reduce||timer)return;timer=setInterval(function(){if(document.hidden||host.hidden||!h.offsetParent)return;go(cur+1)},5000)}
  var raf=0;tr.addEventListener('scroll',function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){var i=Math.round(tr.scrollLeft/tr.clientWidth);if(i!==cur){cur=i;mark()}})});
  tr.addEventListener('pointerdown',stop);tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){go(cur+1,true);e.preventDefault()}else if(e.key==='ArrowLeft'){go(cur-1,true);e.preventDefault()}});
  mark();play();
}

function banner(host,s){
  if(host.querySelector(':scope > .ban'))return;
  var b=el('div','ban');b.appendChild(img(s,true));
  var c=el('div','ban-cap');c.textContent=s.t;b.appendChild(c);
  host.insertBefore(b,host.firstChild);
}

function init(){
  var l=document.getElementById('v-lich');if(l)hero(l);
  Object.keys(BAN).forEach(function(id){var v=document.getElementById(id);if(v)banner(v,S[BAN[id]])});
  /* nếu app vẽ lại nội dung tab thì gắn lại */
  var v=document.getElementById('views');
  if(v&&window.MutationObserver)new MutationObserver(function(){
    var l=document.getElementById('v-lich');if(l&&!l.querySelector(':scope > .hero'))hero(l);
    Object.keys(BAN).forEach(function(id){var x=document.getElementById(id);if(x&&!x.querySelector(':scope > .ban'))banner(x,S[BAN[id]])});
  }).observe(v,{childList:true,subtree:false});
  [].forEach.call(document.querySelectorAll('.view'),function(x){
    new MutationObserver(function(){
      if(x.id==='v-lich'){if(!x.querySelector(':scope > .hero'))hero(x)}
      else if(BAN[x.id]!==undefined&&!x.querySelector(':scope > .ban'))banner(x,S[BAN[x.id]]);
    }).observe(x,{childList:true});
  });
}
if(document.getElementById('views'))init();else document.addEventListener('DOMContentLoaded',init);
})();

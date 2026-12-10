/* gallery.js — ảnh trang trí có thể quản lý: carousel ở tab Lịch, banner mỏng ở 3 tab còn lại.
   Bấm ảnh để xem; thêm (chụp / tải lên), sửa chữ, kéo để chỉnh vùng cắt cho ảnh bìa và banner, xoá.
   Ảnh người dùng tải lên: file lên kho ảnh chung (assets), thông tin lưu ở collection 'gallery' (đồng bộ mọi máy).
   4 ảnh mẫu trong img/ có sẵn; sửa/xoá ảnh mẫu được lưu dạng ghi đè cùng collection. Không đụng cấu trúc cũ. */
(function(){
var DEF=[
 {id:'d1',f:'img/bangkok.webp',title:'Bangkok',sub:'12–18/01/2027 · 6 người',ph:'50% 38%',pb:'50% 30%',alt:'Tượng thần giữ chùa sơn màu rực rỡ dưới trời xanh'},
 {id:'d2',f:'img/thailand.webp',title:'Thailand',sub:'Tuk-tuk, đền chùa, trà sữa Thái',ph:'50% 62%',pb:'50% 70%',alt:'Xe tuk-tuk xanh vàng trên nền poster cam'},
 {id:'d3',f:'img/sawasdee.webp',title:'Sawasdee',sub:'Chào buổi tối ở phố',ph:'50% 48%',pb:'50% 45%',alt:'Chồng bảng chào mừng nhiều thứ tiếng trên thân cây'},
 {id:'d4',f:'img/golden.webp',title:'Golden hour',sub:'Tượng Phật vàng giữa phố',ph:'55% 42%',pb:'55% 40%',alt:'Đầu tượng Phật vàng nhìn qua khe giữa các toà nhà'},
 {id:'d5',f:'img/cho-mau.webp',title:'Chợ nhiều màu',sub:'Chữ Thái trên từng chồng thùng',ph:'50% 50%',pb:'50% 45%',alt:'Những chồng thùng nhựa nhiều màu có chữ Thái'},
 {id:'d6',f:'img/hoang-hon.webp',title:'Bangkok hoàng hôn',sub:'Chùa vàng bên sông',ph:'50% 60%',pb:'50% 65%',alt:'Các ngôi chùa vàng bên sông dưới trời hoàng hôn'},
 {id:'d7',f:'img/song.webp',title:'Sông Chao Phraya',sub:'Thuyền đuôi dài lúc chiều tà',ph:'50% 40%',pb:'50% 36%',alt:'Thuyền trên sông trước đường chân trời Bangkok'}
];
var BAN={'v-ngay':1,'v-tien':0,'v-chot':2};          /* tab -> vị trí ảnh trong danh sách */
var LSK='bkk-gallery';                                /* chế độ chạy trên máy: lưu cả ảnh trong localStorage */
var DOCS={},db=null,AS=null,items=[],cur=0,remote=false;

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(c,x,fn){var b=el('button',c,x);b.type='button';if(fn)b.onclick=fn;return b}
function uid(){return 'g'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36)}
function src(it){
  if(it.f)return it.f;
  var v=it.img||'';
  if(/^data:/.test(v))return v;
  return window.blobUrl?window.blobUrl(v):'';
}

/* ---------- dữ liệu ---------- */
function compute(){
  var out=[];
  DEF.forEach(function(d){
    var o=DOCS[d.id]||{};if(o.del)return;
    out.push({id:d.id,f:o.img?undefined:d.f,img:o.img,def:true,alt:d.alt,title:o.title!=null?o.title:d.title,sub:o.sub!=null?o.sub:d.sub,ph:o.ph||d.ph,pb:o.pb||d.pb});
  });
  var us=Object.keys(DOCS).filter(function(k){var o=DOCS[k];return !/^d\d+$/.test(k)&&o&&!o.del&&o.img}).map(function(k){return {id:k,o:DOCS[k]}});
  us.sort(function(a,b){return (a.o.t||0)-(b.o.t||0)});
  us.forEach(function(u){out.push({id:u.id,img:u.o.img,title:u.o.title||'',sub:u.o.sub||'',ph:u.o.ph||'50% 50%',pb:u.o.pb||'50% 50%',alt:u.o.title||'Ảnh chuyến đi'})});
  items=out;if(cur>=items.length)cur=Math.max(0,items.length-1);
}
function locLoad(){try{DOCS=JSON.parse(localStorage.getItem(LSK)||'{}')||{}}catch(e){DOCS={}}}
function locSave(){try{localStorage.setItem(LSK,JSON.stringify(DOCS));return true}catch(e){return false}}
function put(id,o){
  DOCS[id]=o;compute();rebuild();
  if(db){var r=db.collection('gallery').doc(id).set(o);return r&&r.then?r:Promise.resolve()}
  return locSave()?Promise.resolve():Promise.reject(new Error('quota'));
}
function drop(it){
  if(it.def)return put(it.id,{del:1});
  delete DOCS[it.id];compute();rebuild();
  if(db){var r=db.collection('gallery').doc(it.id).delete();return r&&r.then?r:Promise.resolve()}
  locSave();return Promise.resolve();
}
function connect(){
  if(!(window.claude&&window.claude.use)){locLoad();compute();rebuild();return}
  remote=true;
  window.claude.use('assets').then(function(a){AS=a}).catch(function(){});
  window.claude.use('db').then(function(d){
    if(!d){locLoad();compute();rebuild();return}
    db=d;
    d.collection('gallery').onSnapshot(function(s){
      var m={};s.docs.forEach(function(x){m[x.id]=x.data()});DOCS=m;compute();rebuild();
    });
  }).catch(function(){locLoad();compute();rebuild()});
}

/* ---------- ảnh: đọc, thu nhỏ ---------- */
function shrink(file){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(file),im=new Image();
    im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};
    im.onload=function(){
      var M=1280,s=Math.min(1,M/Math.max(im.width,im.height)),w=Math.round(im.width*s),h=Math.round(im.height*s);
      var c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
      c.toBlob(function(b){b?res(b):rej(new Error('blob'))},'image/jpeg',.8);
    };
    im.src=u;
  });
}
function blobToData(b){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(b)})}

/* ---------- overlay dùng chung ---------- */
function sheet(label){
  var ov=el('div','um-ov gl-ov');var box=el('div','um-box gl-box');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',label);
  ov.appendChild(box);document.body.appendChild(ov);
  var prev=document.activeElement;
  function close(){document.removeEventListener('keydown',key,true);ov.remove();try{prev&&prev.focus&&prev.focus()}catch(e){}}
  function key(e){if(e.key==='Escape'){e.stopPropagation();close()}}
  document.addEventListener('keydown',key,true);
  ov.addEventListener('click',function(e){if(e.target===ov)close()});
  return {ov:ov,box:box,close:close};
}
function anyOpen(){return !!document.querySelector('.gl-ov,.gl-view')}

/* ---------- thêm ảnh ---------- */
function openAdd(){
  var s=sheet('Thêm ảnh');
  s.box.appendChild(el('div','um-grab'));
  s.box.appendChild(el('div','um-name','Thêm ảnh'));
  var msg=el('div','um-msg');msg.setAttribute('role','status');
  function mk(cam){
    var i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');i.hidden=true;
    i.onchange=function(){
      var f=i.files&&i.files[0];i.value='';if(!f)return;
      msg.textContent='Đang xử lý ảnh…';
      shrink(f).then(function(b){return blobToData(b).then(function(d){s.close();openEdit(null,{blob:b,data:d})})})
        .catch(function(){msg.textContent='Không mở được ảnh này.'});
    };
    return i;
  }
  var ic=mk(true),iu=mk(false);
  var acts=el('div','um-acts');acts.style.justifyContent='center';
  var bc=btn('um-act','Chụp ảnh',function(){ic.click()}),bu=btn('um-act','Tải ảnh lên',function(){iu.click()});
  acts.appendChild(bc);acts.appendChild(bu);acts.appendChild(ic);acts.appendChild(iu);
  s.box.appendChild(acts);s.box.appendChild(msg);
  s.box.appendChild(btn('um-close','Đóng',s.close));
  bc.focus();
}

/* ---------- sửa: chữ + kéo chỉnh vùng cắt ---------- */
function frame(label,aspect,url,pos,onpos,alt){
  var w=el('div','gl-fw');w.appendChild(el('div','gl-fl',label));
  var f=el('div','gl-frame');f.style.aspectRatio=aspect;f.tabIndex=0;f.setAttribute('role','group');f.setAttribute('aria-label',label+'. Kéo hoặc dùng phím mũi tên để chỉnh');
  var im=el('img');im.src=url;im.alt=alt||'';im.draggable=false;im.style.objectPosition=pos;f.appendChild(im);
  f.appendChild(el('div','gl-hint','Kéo để chỉnh'));
  var P=(pos.split(' ').map(function(v){return parseFloat(v)}));if(P.length<2||isNaN(P[0])||isNaN(P[1]))P=[50,50];
  function apply(){im.style.objectPosition=P[0].toFixed(1)+'% '+P[1].toFixed(1)+'%';onpos(P[0].toFixed(1)+'% '+P[1].toFixed(1)+'%')}
  function slack(){
    var fw=f.clientWidth,fh=f.clientHeight,iw=im.naturalWidth||1,ih=im.naturalHeight||1,k=Math.max(fw/iw,fh/ih);
    return [fw-iw*k,fh-ih*k];   /* ≤ 0 : phần ảnh thừa ra ngoài khung */
  }
  var sx=0,sy=0,p0=null,drag=false;
  f.addEventListener('pointerdown',function(e){drag=true;sx=e.clientX;sy=e.clientY;p0=P.slice();try{f.setPointerCapture(e.pointerId)}catch(x){}f.classList.add('drag')});
  f.addEventListener('pointermove',function(e){
    if(!drag)return;var s=slack(),dx=e.clientX-sx,dy=e.clientY-sy;
    if(s[0]<-0.5)P[0]=Math.max(0,Math.min(100,p0[0]+dx/s[0]*100));
    if(s[1]<-0.5)P[1]=Math.max(0,Math.min(100,p0[1]+dy/s[1]*100));
    apply();
  });
  function end(){drag=false;f.classList.remove('drag')}
  f.addEventListener('pointerup',end);f.addEventListener('pointercancel',end);
  f.addEventListener('keydown',function(e){
    var d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(!d)return;e.preventDefault();
    P[0]=Math.max(0,Math.min(100,P[0]+d[0]));P[1]=Math.max(0,Math.min(100,P[1]+d[1]));apply();
  });
  w.appendChild(f);return w;
}
function openEdit(it,fresh){
  var s=sheet(fresh?'Ảnh mới':'Sửa ảnh');
  s.box.appendChild(el('div','um-grab'));
  s.box.appendChild(el('div','um-name',fresh?'Ảnh mới':'Sửa ảnh'));
  var url=fresh?fresh.data:src(it);
  var st={ph:it?it.ph:'50% 50%',pb:it?it.pb:'50% 50%'};
  s.box.appendChild(frame('Ảnh bìa tab Lịch','347 / 220',url,st.ph,function(p){st.ph=p},it&&it.alt));
  s.box.appendChild(frame('Banner các tab khác','347 / 96',url,st.pb,function(p){st.pb=p},it&&it.alt));
  var l1=el('label','gl-lb','Tiêu đề'),t=document.createElement('input');t.type='text';t.maxLength=40;t.value=it?it.title:'';t.className='gl-in';l1.appendChild(t);
  var l2=el('label','gl-lb','Mô tả ngắn'),m=document.createElement('input');m.type='text';m.maxLength=80;m.value=it?it.sub:'';m.className='gl-in';l2.appendChild(m);
  s.box.appendChild(l1);s.box.appendChild(l2);
  var repl=null,busy=false;
  if(it){
    var rl=el('div','gl-fl','Đổi ảnh');rl.style.marginTop='14px';s.box.appendChild(rl);
    var ra=el('div','um-acts');
    function mkR(cam){
      var i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');i.hidden=true;
      i.onchange=function(){
        var f=i.files&&i.files[0];i.value='';if(!f)return;msg.textContent='Đang xử lý ảnh…';busy=true;
        shrink(f).then(function(b){return blobToData(b).then(function(d){
          repl={blob:b,data:d};busy=false;
          [].forEach.call(s.box.querySelectorAll('.gl-frame img'),function(x){x.src=d});
          msg.textContent='Đã chọn ảnh mới. Bấm Lưu để thay.';
        })}).catch(function(){busy=false;msg.textContent='Không mở được ảnh này.'});
      };
      return i;
    }
    var rc=mkR(true),ru=mkR(false);
    ra.appendChild(btn('um-act','Chụp ảnh mới',function(){rc.click()}));
    ra.appendChild(btn('um-act','Chọn ảnh khác',function(){ru.click()}));
    ra.appendChild(rc);ra.appendChild(ru);s.box.appendChild(ra);
  }
  var msg=el('div','um-msg');msg.setAttribute('role','status');s.box.appendChild(msg);
  var save=btn('um-close','Lưu',null);
  save.onclick=function(){
    if(busy){msg.textContent='Đợi xử lý ảnh xong rồi bấm Lưu.';return}
    save.disabled=true;msg.textContent=(fresh||repl)?'Đang tải ảnh lên…':'Đang lưu…';
    var base={title:t.value.trim(),sub:m.value.trim(),ph:st.ph,pb:st.pb};
    var job;
    if(!fresh){
      var o=Object.assign({},DOCS[it.id]||{},base);
      if(!it.def){o.img=it.img;o.t=(DOCS[it.id]&&DOCS[it.id].t)||Date.now()}
      if(repl){job=(remote&&AS?AS.upload(repl.blob).then(function(x){return x.id}):Promise.resolve(repl.data)).then(function(v){o.img=v;return put(it.id,o)})}
      else job=put(it.id,o);
    }else if(remote&&AS){
      job=AS.upload(fresh.blob).then(function(r){var o=Object.assign({img:r.id,t:Date.now()},base);return put(uid(),o)});
    }else{
      job=put(uid(),Object.assign({img:fresh.data,t:Date.now()},base));
    }
    job.then(function(){if(fresh){cur=items.length-1;rebuild()}s.close()},function(){save.disabled=false;msg.textContent='Chưa lưu được. Thử lại.'});
  };
  s.box.appendChild(save);
  if(it){
    var del=btn('um-act gl-del','Xoá ảnh này',function(){
      if(!window.confirm('Xoá ảnh này khỏi trang chủ? (cả nhóm sẽ không thấy nữa)'))return;
      drop(it).then(function(){s.close();closeView()},function(){msg.textContent='Chưa xoá được. Thử lại.'});
    });
    s.box.appendChild(del);
  }
  s.box.appendChild(btn('um-act gl-cancel','Huỷ',s.close));
  t.focus();
}

/* ---------- xem ảnh lớn ---------- */
var viewEl=null;
function closeView(){if(viewEl){document.removeEventListener('keydown',viewKey,true);viewEl.remove();viewEl=null}}
function viewKey(e){
  if(document.querySelector('.gl-ov'))return;
  if(e.key==='Escape')closeView();else if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1);
}
function step(d){if(!items.length||!viewEl)return;cur=(cur+d+items.length)%items.length;paintView()}
function paintView(){
  if(!viewEl)return;var it=items[cur];if(!it){closeView();return}
  viewEl.querySelector('img').src=src(it);viewEl.querySelector('img').alt=it.alt||it.title;
  viewEl.querySelector('.gl-vt').textContent=it.title||'Ảnh '+(cur+1);
  viewEl.querySelector('.gl-vs').textContent=it.sub||'';
  viewEl.querySelector('.gl-vc').textContent=(cur+1)+' / '+items.length;
}
function openView(i){
  if(!items.length)return;cur=i;closeView();
  var v=el('div','gl-view');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Xem ảnh');
  var im=el('img','gl-vi');im.draggable=false;v.appendChild(im);
  var top=el('div','gl-vtop');var tt=el('div','gl-vtt');tt.appendChild(el('b','gl-vt'));tt.appendChild(el('small','gl-vs'));top.appendChild(tt);
  top.appendChild(el('span','gl-vc'));
  top.appendChild(btn('gl-vb','Sửa',function(){var it=items[cur];if(it)openEdit(it)}));
  top.appendChild(btn('gl-vb gl-vx','Đóng',closeView));
  v.appendChild(top);
  var pv=btn('gl-nav gl-prev','‹',function(){step(-1)}),nx=btn('gl-nav gl-next','›',function(){step(1)});
  pv.setAttribute('aria-label','Ảnh trước');nx.setAttribute('aria-label','Ảnh sau');
  v.appendChild(pv);v.appendChild(nx);
  var x0=null;
  v.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;x0=e.clientX});
  v.addEventListener('pointerup',function(e){if(x0==null)return;var d=e.clientX-x0;x0=null;if(Math.abs(d)>50)step(d<0?1:-1);else if(e.target===v||e.target===im)closeView()});
  document.body.appendChild(v);viewEl=v;document.addEventListener('keydown',viewKey,true);paintView();
  try{top.querySelector('.gl-vb').focus()}catch(e){}
}

/* ---------- dựng giao diện ---------- */
var timer=null;
function clearOld(){
  [].forEach.call(document.querySelectorAll('.hero,.ban'),function(n){n.remove()});
  clearInterval(timer);timer=null;
}
function hero(host){
  var h=el('section','hero');h.setAttribute('aria-roledescription','carousel');h.setAttribute('aria-label','Ảnh chuyến đi');
  var add=btn('hero-add','＋ Ảnh',openAdd);add.setAttribute('aria-label','Thêm ảnh');h.appendChild(add);
  if(!items.length){
    var em=el('div','hero-empty');em.appendChild(el('b',null,'Chưa có ảnh'));em.appendChild(el('small',null,'Bấm ＋ Ảnh để chụp hoặc tải lên'));h.appendChild(em);
    host.insertBefore(h,host.firstChild);return;
  }
  var tr=el('div','hero-track');tr.tabIndex=0;h.appendChild(tr);
  var many=items.length>8,dots=el('div','hero-dots'+(many?' many':''));
  items.forEach(function(s,i){
    var sl=el('figure','hero-slide');sl.setAttribute('role','button');sl.setAttribute('aria-label','Xem ảnh '+(s.title||i+1));sl.tabIndex=-1;
    var im=el('img');im.src=src(s);im.alt=s.alt||s.title;im.decoding='async';if(i>0)im.loading='lazy';im.draggable=false;im.style.objectPosition=s.ph;sl.appendChild(im);
    var cap=el('figcaption','hero-cap');cap.appendChild(el('b',null,s.title));cap.appendChild(el('small',null,s.sub));sl.appendChild(cap);
    sl.addEventListener('click',function(){openView(i)});
    tr.appendChild(sl);
    var d=btn('hero-dot','',function(){go(i,true)});d.setAttribute('aria-label','Ảnh '+(i+1)+'/'+items.length);if(!many)dots.appendChild(d);
  });
  h.appendChild(dots);host.insertBefore(h,host.firstChild);
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mark(){if(many){dots.textContent=(cur+1)+' / '+items.length;return}[].forEach.call(dots.children,function(d,i){d.classList.toggle('on',i===cur);if(i===cur)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')})}
  function go(i,user){cur=(i+items.length)%items.length;tr.scrollTo({left:cur*tr.clientWidth,behavior:reduce?'auto':'smooth'});mark();if(user)stop()}
  function stop(){clearInterval(timer);timer=null}
  var raf=0;tr.addEventListener('scroll',function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){var i=Math.round(tr.scrollLeft/tr.clientWidth);if(i!==cur){cur=i;mark()}})});
  tr.addEventListener('pointerdown',stop);
  tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){go(cur+1,true);e.preventDefault()}else if(e.key==='ArrowLeft'){go(cur-1,true);e.preventDefault()}else if(e.key==='Enter'){openView(cur)}});
  tr.scrollLeft=cur*tr.clientWidth;mark();
  if(!reduce&&items.length>1)timer=setInterval(function(){if(document.hidden||anyOpen()||!h.offsetParent)return;go(cur+1)},3000);
}
function banner(host,s,i){
  var b=el('div','ban');b.setAttribute('role','button');b.tabIndex=0;b.setAttribute('aria-label','Xem ảnh '+(s.title||''));
  var im=el('img');im.src=src(s);im.alt='';im.decoding='async';im.loading='lazy';im.draggable=false;im.style.objectPosition=s.pb;b.appendChild(im);
  b.appendChild(el('div','ban-cap',s.title));
  b.addEventListener('click',function(){openView(i)});
  b.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openView(i)}});
  host.insertBefore(b,host.firstChild);
}
function rebuild(){
  clearOld();
  var l=document.getElementById('v-lich');if(l)hero(l);
  if(items.length)Object.keys(BAN).forEach(function(id){var v=document.getElementById(id);if(!v)return;var i=BAN[id]%items.length;banner(v,items[i],i)});
  if(viewEl)paintView();
}
function init(){
  compute();rebuild();connect();
  /* nếu app vẽ lại nội dung tab thì gắn lại */
  [].forEach.call(document.querySelectorAll('.view'),function(x){
    new MutationObserver(function(){
      var need=x.id==='v-lich'?!x.querySelector(':scope > .hero'):(BAN[x.id]!==undefined&&items.length&&!x.querySelector(':scope > .ban'));
      if(need)rebuild();
    }).observe(x,{childList:true});
  });
}
if(document.getElementById('views'))init();else document.addEventListener('DOMContentLoaded',init);
})();

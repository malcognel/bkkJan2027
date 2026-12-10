/* gallery.js — album ảnh trang trí, MỖI TRANG MỘT ALBUM RIÊNG (Trang chủ, Lịch, Chi tiêu, Cần chốt).
   - Đầu mỗi trang: carousel tự chạy 3 giây (Trang chủ cao, các trang khác thấp). Bấm vào ảnh để mở album của trang đó.
   - Album: xem lưới, thêm (chụp / tải nhiều ảnh), sửa, xoá, sắp xếp thứ tự (kéo thả hoặc nút ‹ ›).
   - Sửa ảnh: tiêu đề, mô tả, kéo để chọn vùng hiển thị, đổi ảnh, xoá.
   Dữ liệu ở collection 'gallery' (đồng bộ mọi máy): {pg, img, title, sub, pos, ord, t}. File ảnh upload lên kho ảnh chung (assets).
   Ảnh mẫu trong img/ là mục mặc định của từng trang, sửa/xoá/đổi thứ tự được lưu dạng ghi đè cùng collection. */
(function(){
var PG=[['v-lich','Trang chủ'],['v-ngay','Lịch'],['v-tien','Chi tiêu'],['v-chot','To do']];
var PGN={};PG.forEach(function(p){PGN[p[0]]=p[1]});
var DEF={
 'v-lich':[
  {id:'d1',f:'img/bangkok.webp',title:'Bangkok',sub:'12–18/01/2027 · 6 người',pos:'50% 38%',alt:'Tượng thần giữ chùa sơn màu rực rỡ dưới trời xanh'},
  {id:'d2',f:'img/thailand.webp',title:'Thailand',sub:'Tuk-tuk, đền chùa, trà sữa Thái',pos:'50% 62%',alt:'Xe tuk-tuk xanh vàng trên nền poster cam'},
  {id:'d3',f:'img/sawasdee.webp',title:'Sawasdee',sub:'Chào buổi tối ở phố',pos:'50% 48%',alt:'Chồng bảng chào mừng nhiều thứ tiếng trên thân cây'},
  {id:'d4',f:'img/golden.webp',title:'Golden hour',sub:'Tượng Phật vàng giữa phố',pos:'55% 42%',alt:'Đầu tượng Phật vàng nhìn qua khe giữa các toà nhà'},
  {id:'d5',f:'img/cho-mau.webp',title:'Chợ nhiều màu',sub:'Chữ Thái trên từng chồng thùng',pos:'50% 50%',alt:'Những chồng thùng nhựa nhiều màu có chữ Thái'},
  {id:'d6',f:'img/hoang-hon.webp',title:'Bangkok hoàng hôn',sub:'Chùa vàng bên sông',pos:'50% 60%',alt:'Các ngôi chùa vàng bên sông dưới trời hoàng hôn'},
  {id:'d7',f:'img/song.webp',title:'Sông Chao Phraya',sub:'Thuyền đuôi dài lúc chiều tà',pos:'50% 40%',alt:'Thuyền trên sông trước đường chân trời Bangkok'}
 ],
 'v-ngay':[{id:'n1',f:'img/thailand.webp',title:'Thailand',sub:'',pos:'50% 70%',alt:'Xe tuk-tuk xanh vàng trên nền poster cam'}],
 'v-tien':[{id:'t1',f:'img/bangkok.webp',title:'Bangkok',sub:'',pos:'50% 30%',alt:'Tượng thần giữ chùa sơn màu rực rỡ dưới trời xanh'}],
 'v-chot':[{id:'c1',f:'img/sawasdee.webp',title:'Sawasdee',sub:'',pos:'50% 45%',alt:'Chồng bảng chào mừng nhiều thứ tiếng trên thân cây'}]
};
var DEFID={};Object.keys(DEF).forEach(function(pg){DEF[pg].forEach(function(d){DEFID[d.id]=1})});
var LSK='bkk-gallery';                  /* chế độ chạy trên máy: lưu cả ảnh trong localStorage */
var DOCS={},ITEMS={},CUR={},db=null,AS=null,remote=false,timers=[];

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(c,x,fn){var b=el('button',c,x);b.type='button';if(fn)b.onclick=fn;return b}
function uid(){return 'g'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36)}
function src(it){
  if(it.f)return it.f;
  var v=it.img||'';
  if(/^data:/.test(v))return v;
  return window.blobUrl?window.blobUrl(v):'';
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}

/* ---------- dữ liệu ---------- */
function compute(){
  PG.forEach(function(p){ITEMS[p[0]]=[]});
  Object.keys(DEF).forEach(function(pg){
    DEF[pg].forEach(function(d,i){
      var o=DOCS[d.id]||{};if(o.del)return;
      ITEMS[pg].push({id:d.id,pg:pg,def:true,f:o.img?undefined:d.f,img:o.img,alt:d.alt,
        title:o.title!=null?o.title:d.title,sub:o.sub!=null?o.sub:d.sub,pos:o.pos||d.pos,ord:o.ord!=null?o.ord:i*10});
    });
  });
  Object.keys(DOCS).forEach(function(id){
    if(DEFID[id])return;var o=DOCS[id];if(!o||o.del||!o.img)return;
    var pg=o.pg||'v-lich';if(!ITEMS[pg])return;
    ITEMS[pg].push({id:id,pg:pg,img:o.img,alt:o.title||'Ảnh chuyến đi',title:o.title||'',sub:o.sub||'',
      pos:o.pos||(pg==='v-lich'?o.ph:o.pb)||'50% 50%',ord:o.ord!=null?o.ord:1e6+(o.t||0)%1e9});
  });
  PG.forEach(function(p){
    ITEMS[p[0]].sort(function(a,b){return a.ord-b.ord});
    if((CUR[p[0]]||0)>=ITEMS[p[0]].length)CUR[p[0]]=Math.max(0,ITEMS[p[0]].length-1);
  });
}
function nextOrd(pg){var m=0;ITEMS[pg].forEach(function(i){if(i.ord<1e6&&i.ord>m)m=i.ord});return m+10}
function locLoad(){try{DOCS=JSON.parse(localStorage.getItem(LSK)||'{}')||{}}catch(e){DOCS={}}}
function locSave(){try{localStorage.setItem(LSK,JSON.stringify(DOCS));return true}catch(e){return false}}
function writeOne(id,o){
  if(db){var r=db.collection('gallery').doc(id).set(o);return r&&r.then?r:Promise.resolve()}
  return Promise.resolve();
}
function putMany(map){
  Object.keys(map).forEach(function(id){DOCS[id]=map[id]});
  compute();rebuild();
  if(!db)return locSave()?Promise.resolve():Promise.reject(new Error('quota'));
  return Promise.all(Object.keys(map).map(function(id){return writeOne(id,map[id])}));
}
function put(id,o){var m={};m[id]=o;return putMany(m)}
function mdrop(ids,from,pg){return window.BKKMedia&&window.BKKMedia.dropFrom?window.BKKMedia.dropFrom(ids,from,pg):function(){}}
function drop(it){
  if(it.def)return put(it.id,Object.assign({},DOCS[it.id]||{},{del:1}));
  delete DOCS[it.id];compute();rebuild();
  if(db){var r=db.collection('gallery').doc(it.id).delete();return r&&r.then?r:Promise.resolve()}
  locSave();return Promise.resolve();
}
function reorder(pg,ids){
  var m={};
  ids.forEach(function(id,i){
    var ord=(i+1)*10,old=DOCS[id]||{};
    if(old.ord!==ord)m[id]=Object.assign({},old,{ord:ord});
  });
  if(Object.keys(m).length)return putMany(m);
  return Promise.resolve();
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

/* ---------- ảnh: đọc, thu nhỏ, tải lên ---------- */
function shrink(file){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(file),im=new Image();
    im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};
    im.onload=function(){
      var M=1080,s=Math.min(1,M/Math.max(im.width,im.height)),w=Math.round(im.width*s),h=Math.round(im.height*s);
      var c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
      c.toBlob(function(b){b?res(b):rej(new Error('blob'))},'image/jpeg',.75);
    };
    im.src=u;
  });
}
function blobToData(b){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result)};r.onerror=rej;r.readAsDataURL(b)})}
function storeImage(blob,data,pg){
  if(!(remote&&AS))return Promise.resolve(data);
  return AS.upload(blob,{from:'album',pg:pg}).then(function(x){return x.id});
}

/* ---------- lớp phủ (dialog) dùng chung ---------- */
var STACK=[];
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape'||!STACK.length)return;
  e.stopPropagation();STACK[STACK.length-1].close();
},true);
function layer(node,close,focusEl){
  var prev=document.activeElement,done=false;
  var L={close:function(){
    if(done)return;done=true;
    STACK=STACK.filter(function(x){return x!==L});
    node.remove();
    if(!STACK.length)document.documentElement.classList.remove('gl-lock');
    try{prev&&prev.isConnected&&prev.focus&&prev.focus()}catch(e){}
    if(close)close();
  }};
  STACK.push(L);document.documentElement.classList.add('gl-lock');
  document.body.appendChild(node);
  try{focusEl&&focusEl.focus()}catch(e){}
  return L;
}
/* bottom sheet: header (tiêu đề + nút đóng), body cuộn, footer cố định */
function sheet(label,cls){
  var ov=el('div','gl-ov '+(cls||'')),box=el('div','gl-sheet');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',label);
  var hd=el('div','gl-hd'),tt=el('h2','gl-ht',label),x=btn('gl-x','✕');x.setAttribute('aria-label','Đóng');
  hd.appendChild(tt);hd.appendChild(x);
  var bd=el('div','gl-bd'),ft=el('div','gl-ft');
  box.appendChild(hd);box.appendChild(bd);box.appendChild(ft);ov.appendChild(box);
  var L=layer(ov,null,x);
  x.onclick=L.close;
  ov.addEventListener('pointerdown',function(e){ov._down=e.target===ov});
  ov.addEventListener('click',function(e){if(e.target===ov&&ov._down)L.close()});
  return {ov:ov,box:box,hd:hd,bd:bd,ft:ft,title:tt,close:L.close,xbtn:x};
}

/* ---------- thêm ảnh ---------- */
function fileInput(cam,multi,onfiles){
  var i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');if(multi)i.multiple=true;i.hidden=true;
  i.onchange=function(){var f=[].slice.call(i.files||[]);i.value='';if(f.length)onfiles(f)};
  return i;
}
function openAdd(pg){
  var s=sheet('Thêm ảnh · '+PGN[pg]);
  var msg=el('div','gl-msg');msg.setAttribute('role','status');
  var cam=fileInput(true,false,function(f){
    msg.textContent='Đang xử lý ảnh…';
    shrink(f[0]).then(function(b){return blobToData(b).then(function(d){s.close();openEdit(pg,null,{blob:b,data:d})})})
      .catch(function(){msg.textContent='Không mở được ảnh này.'});
  });
  var up=fileInput(false,true,function(files){bulkAdd(pg,files,msg,s)});
  var g=el('div','gl-opts');
  var o1=btn('gl-opt',null,function(){cam.click()});o1.appendChild(el('b',null,'Chụp ảnh'));o1.appendChild(el('small',null,'Mở camera, rồi đặt tiêu đề'));
  var o2=btn('gl-opt',null,function(){up.click()});o2.appendChild(el('b',null,'Tải ảnh lên'));o2.appendChild(el('small',null,'Chọn một hoặc nhiều ảnh từ máy'));
  g.appendChild(o1);g.appendChild(o2);g.appendChild(cam);g.appendChild(up);
  s.bd.appendChild(g);s.bd.appendChild(msg);
  s.ft.appendChild(btn('gl-btn',"Đóng",s.close));
  o1.focus();
}
function bulkAdd(pg,files,msg,s){
  var k=0,fail=0,base=nextOrd(pg);
  function next(){
    if(k>=files.length){
      if(fail)msg.textContent='Đã thêm '+(files.length-fail)+' ảnh, '+fail+' ảnh lỗi.';
      else s.close();
      return;
    }
    msg.textContent='Đang tải ảnh '+(k+1)+'/'+files.length+'…';
    var f=files[k];k++;
    shrink(f).then(function(b){return blobToData(b).then(function(d){return storeImage(b,d,pg)})})
      .then(function(v){return put(uid(),{pg:pg,img:v,title:'',sub:'',pos:'50% 50%',ord:base+k*10,t:Date.now()})})
      .catch(function(){fail++}).then(next);
  }
  next();
}

/* ---------- sửa ảnh ---------- */
function posFrame(aspect,url,pos,onpos,alt){
  var f=el('div','gl-frame');f.style.aspectRatio=aspect;f.tabIndex=0;f.setAttribute('role','group');
  f.setAttribute('aria-label','Vùng hiển thị. Kéo hoặc dùng phím mũi tên để chỉnh');
  var im=el('img');im.src=url;im.alt=alt||'';im.draggable=false;im.style.objectPosition=pos;f.appendChild(im);
  var hint=el('div','gl-hint','✥ Kéo để chỉnh');f.appendChild(hint);
  var P=pos.split(' ').map(function(v){return parseFloat(v)});if(P.length<2||isNaN(P[0])||isNaN(P[1]))P=[50,50];
  function apply(){var t=P[0].toFixed(1)+'% '+P[1].toFixed(1)+'%';im.style.objectPosition=t;onpos(t)}
  function slack(){var fw=f.clientWidth,fh=f.clientHeight,iw=im.naturalWidth||1,ih=im.naturalHeight||1,k=Math.max(fw/iw,fh/ih);return [fw-iw*k,fh-ih*k]}
  var sx=0,sy=0,p0=null,drag=false;
  f.addEventListener('pointerdown',function(e){drag=true;sx=e.clientX;sy=e.clientY;p0=P.slice();try{f.setPointerCapture(e.pointerId)}catch(x){}f.classList.add('drag');hint.classList.add('off')});
  f.addEventListener('pointermove',function(e){
    if(!drag)return;var s=slack(),dx=e.clientX-sx,dy=e.clientY-sy;
    if(s[0]<-0.5)P[0]=clamp(p0[0]+dx/s[0]*100,0,100);
    if(s[1]<-0.5)P[1]=clamp(p0[1]+dy/s[1]*100,0,100);
    apply();
  });
  function end(){drag=false;f.classList.remove('drag')}
  f.addEventListener('pointerup',end);f.addEventListener('pointercancel',end);
  f.addEventListener('keydown',function(e){
    var d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[e.key];if(!d)return;e.preventDefault();
    P[0]=clamp(P[0]+d[0],0,100);P[1]=clamp(P[1]+d[1],0,100);apply();hint.classList.add('off');
  });
  return f;
}
function field(label,val,max){
  var l=el('label','gl-lb'),sp=el('span',null,label),i=document.createElement('input');
  i.type='text';i.maxLength=max;i.value=val||'';i.className='gl-in';l.appendChild(sp);l.appendChild(i);return {l:l,i:i};
}
function openEdit(pg,it,fresh){
  var s=sheet(fresh?'Ảnh mới · '+PGN[pg]:'Sửa ảnh');
  var url=fresh?fresh.data:src(it),st={pos:it?it.pos:'50% 50%'},repl=null,busy=false;
  var aspect=pg==='v-lich'?'347 / 220':'347 / 112';
  var fr=posFrame(aspect,url,st.pos,function(p){st.pos=p},it&&it.alt);
  s.bd.appendChild(fr);
  s.bd.appendChild(el('p','gl-tip','Kéo ảnh để chọn phần hiển thị ở '+PGN[pg]+'. Dùng phím mũi tên để nhích từng chút.'));
  var f1=field('Tiêu đề',it?it.title:'',40),f2=field('Mô tả ngắn',it?it.sub:'',80);
  s.bd.appendChild(f1.l);s.bd.appendChild(f2.l);
  var msg=el('div','gl-msg');msg.setAttribute('role','status');
  if(it){
    var sec=el('div','gl-sec','Đổi ảnh');s.bd.appendChild(sec);
    var row=el('div','gl-row');
    var mkR=function(cam){return fileInput(cam,false,function(f){
      msg.textContent='Đang xử lý ảnh…';busy=true;
      shrink(f[0]).then(function(b){return blobToData(b).then(function(d){
        repl={blob:b,data:d};busy=false;fr.querySelector('img').src=d;msg.textContent='Đã chọn ảnh mới. Bấm Lưu để thay.';
      })}).catch(function(){busy=false;msg.textContent='Không mở được ảnh này.'});
    })};
    var rc=mkR(true),ru=mkR(false);
    row.appendChild(btn('gl-btn gl-sm','Chụp ảnh mới',function(){rc.click()}));
    row.appendChild(btn('gl-btn gl-sm','Chọn ảnh khác',function(){ru.click()}));
    row.appendChild(rc);row.appendChild(ru);s.bd.appendChild(row);
  }
  s.bd.appendChild(msg);
  if(it){
    var del=btn('gl-danger','Xoá ảnh này');
    del.onclick=function(){
      var prev=DOCS[it.id]?JSON.parse(JSON.stringify(DOCS[it.id])):null;
      BKKUX.del({title:'Xoá ảnh này khỏi album?',text:'Ảnh tải lên từ album này cũng sẽ mất khỏi Media.',done:'Đã xoá ảnh khỏi album.',run:function(){
        del.disabled=true;
        return drop(it).then(function(){var rs=mdrop([it.img],'album',it.pg);s.close();closeView();return function(){rs();return put(it.id,it.def?Object.assign({},prev||{},{del:0}):prev)}},function(){del.disabled=false;msg.textContent='Chưa xoá được. Thử lại.';throw new Error('x')});
      }});
    };
    s.bd.appendChild(del);
  }
  var cancel=btn('gl-btn','Huỷ',s.close),save=btn('gl-btn gl-pri','Lưu');
  s.ft.appendChild(cancel);s.ft.appendChild(save);
  save.onclick=function(){
    if(busy){msg.textContent='Đợi xử lý ảnh xong rồi bấm Lưu.';return}
    save.disabled=true;msg.textContent=(fresh||repl)?'Đang tải ảnh lên…':'Đang lưu…';
    var base={title:f1.i.value.trim(),sub:f2.i.value.trim(),pos:st.pos},job;
    if(fresh){
      job=storeImage(fresh.blob,fresh.data,pg).then(function(v){return put(uid(),Object.assign({pg:pg,img:v,ord:nextOrd(pg),t:Date.now()},base))});
    }else{
      var o=Object.assign({},DOCS[it.id]||{},base);
      if(!it.def){o.pg=pg;o.img=it.img;o.t=o.t||Date.now();if(o.ord==null)o.ord=it.ord<1e6?it.ord:nextOrd(pg)}
      job=repl?storeImage(repl.blob,repl.data,pg).then(function(v){o.img=v;return put(it.id,o)}):put(it.id,o);
    }
    job.then(function(){s.close()},function(){save.disabled=false;msg.textContent='Chưa lưu được. Thử lại.'});
  };
  f1.i.focus();
}

/* ---------- xem ảnh lớn ---------- */
var VIEW=null;
function closeView(){if(VIEW)VIEW.L.close()}
function stepView(d){
  var list=ITEMS[VIEW.pg];if(!list.length)return;
  VIEW.i=(VIEW.i+d+list.length)%list.length;paintView();
}
function paintView(){
  if(!VIEW)return;var list=ITEMS[VIEW.pg],it=list[VIEW.i];
  if(!it){closeView();return}
  var n=VIEW.node;n.querySelector('.gl-vi').src=src(it);n.querySelector('.gl-vi').alt=it.alt||it.title;
  n.querySelector('.gl-vt').textContent=it.title||'Ảnh '+(VIEW.i+1);
  n.querySelector('.gl-vs').textContent=it.sub||'';
  n.querySelector('.gl-vc').textContent=(VIEW.i+1)+' / '+list.length;
  var many=list.length>1;n.querySelector('.gl-prev').hidden=!many;n.querySelector('.gl-next').hidden=!many;
}
function openView(pg,i){
  if(!ITEMS[pg].length)return;closeView();
  var v=el('div','gl-view');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Xem ảnh');
  var im=el('img','gl-vi');im.draggable=false;v.appendChild(im);
  var top=el('div','gl-vtop'),tt=el('div','gl-vtt');tt.appendChild(el('b','gl-vt'));tt.appendChild(el('small','gl-vs'));top.appendChild(tt);
  top.appendChild(el('span','gl-vc'));
  var ed=btn('gl-vb','Sửa',function(){var it=ITEMS[VIEW.pg][VIEW.i];if(it)openEdit(VIEW.pg,it)});
  var cl=btn('gl-vb gl-vx','Đóng');
  var ab=btn('gl-vb','Album',function(){var g=VIEW.pg;closeView();openAlbum(g)});
  top.appendChild(ab);top.appendChild(ed);top.appendChild(cl);v.appendChild(top);
  var pv=btn('gl-nav gl-prev','‹',function(){stepView(-1)}),nx=btn('gl-nav gl-next','›',function(){stepView(1)});
  pv.setAttribute('aria-label','Ảnh trước');nx.setAttribute('aria-label','Ảnh sau');v.appendChild(pv);v.appendChild(nx);
  var x0=null;
  v.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;x0=e.clientX});
  v.addEventListener('pointerup',function(e){if(x0==null)return;var d=e.clientX-x0;x0=null;if(Math.abs(d)>50)stepView(d<0?1:-1);else if(e.target===v||e.target===im)closeView()});
  v.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')stepView(-1);else if(e.key==='ArrowRight')stepView(1)});
  var L=layer(v,function(){VIEW=null},ed);
  cl.onclick=L.close;VIEW={pg:pg,i:i,node:v,L:L};paintView();
}

/* ---------- album: lưới + sắp xếp ---------- */
var AL=null;
function closeAlbum(){if(AL)AL.L.close()}
function openAlbum(pg){
  closeAlbum();
  var ov=el('div','gl-ov gl-al'),box=el('div','gl-sheet gl-big');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Album '+PGN[pg]);
  var hd=el('div','gl-hd'),tw=el('div','gl-hw'),tt=el('h2','gl-ht','Album · '+PGN[pg]),sb=el('small','gl-hs');
  tw.appendChild(tt);tw.appendChild(sb);var x=btn('gl-x','✕');x.setAttribute('aria-label','Đóng album');
  hd.appendChild(tw);hd.appendChild(x);
  var tb=el('div','gl-tb'),bd=el('div','gl-bd'),grid=el('div','gl-grid');grid.setAttribute('role','list');
  var add=btn('gl-btn gl-pri','＋ Thêm ảnh',function(){openAdd(pg)});
  tb.appendChild(add);tb.appendChild(el('span','gl-tbh','Giữ và kéo ảnh để đổi thứ tự'));
  var ft=el('div','gl-ft'),done=btn('gl-btn gl-pri','Xong');ft.appendChild(done);
  bd.appendChild(grid);box.appendChild(hd);box.appendChild(tb);box.appendChild(bd);box.appendChild(ft);ov.appendChild(box);
  var L=layer(ov,function(){AL=null},add);
  x.onclick=L.close;done.onclick=L.close;
  ov.addEventListener('pointerdown',function(e){ov._down=e.target===ov});
  ov.addEventListener('click',function(e){if(e.target===ov&&ov._down)L.close()});
  AL={pg:pg,L:L,grid:grid,sub:sb};
  paintAlbum();
}
function paintAlbum(){
  if(!AL)return;var pg=AL.pg,list=ITEMS[pg],g=AL.grid;
  g.textContent='';
  AL.sub.textContent=list.length?list.length+' ảnh':'Chưa có ảnh';
  if(!list.length){
    var em=el('div','gl-empty');em.appendChild(el('b',null,'Album trống'));em.appendChild(el('small',null,'Bấm “＋ Thêm ảnh” để chụp hoặc tải lên.'));g.appendChild(em);return;
  }
  list.forEach(function(it,i){g.appendChild(tile(pg,it,i,list.length))});
}
function tile(pg,it,i,n){
  var t=el('div','gl-tile');t.setAttribute('role','listitem');t.setAttribute('data-id',it.id);
  var im=el('img');im.src=src(it);im.alt='';im.loading='lazy';im.draggable=false;im.style.objectPosition=it.pos;t.appendChild(im);
  t.appendChild(el('span','gl-no',String(i+1)));
  var cap=el('div','gl-tc');cap.appendChild(el('b',null,it.title||'Chưa đặt tên'));t.appendChild(cap);
  var m=btn('gl-tm',null,function(){if(t._moved){t._moved=false;return}openView(pg,i)});m.setAttribute('aria-label','Xem ảnh '+(it.title||i+1)+'. Alt + mũi tên trái phải để đổi thứ tự');
  m.addEventListener('keydown',function(e){if(e.altKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();move(pg,it.id,e.key==='ArrowLeft'?-1:1)}});
  t.appendChild(m);
  var e=btn('gl-te','✎',function(){openEdit(pg,it)});e.setAttribute('aria-label','Sửa ảnh '+(it.title||i+1));t.appendChild(e);
  dragify(t,pg);
  return t;
}
function move(pg,id,d){
  var ids=ITEMS[pg].map(function(x){return x.id}),i=ids.indexOf(id),j=i+d;
  if(i<0||j<0||j>=ids.length)return;
  ids.splice(i,1);ids.splice(j,0,id);
  reorder(pg,ids).then(function(){
    if(!AL)return;
    var a=AL.grid.querySelector('[data-id="'+id+'"] .gl-tm');if(a)a.focus();
  });
}
/* kéo thả đổi chỗ ngay trên lưới (chuột và cảm ứng) */
function dragify(t,pg){
  var st=null;
  function lift(e){st.on=true;t._moved=true;t.classList.add('lift');if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}}
  t.addEventListener('pointerdown',function(e){
    if(e.target.closest('.gl-te'))return;
    var r=t.getBoundingClientRect(),touch=e.pointerType==='touch';
    st={x:e.clientX,y:e.clientY,gx:e.clientX-r.left,gy:e.clientY-r.top,on:false,touch:touch,id:e.pointerId,tm:null};
    t._moved=false;
    if(touch)st.tm=setTimeout(function(){if(st&&!st.on){try{t.setPointerCapture(st.id)}catch(x){}lift()}},280);
    else try{t.setPointerCapture(e.pointerId)}catch(x){}
  });
  t.addEventListener('touchmove',function(e){if(st&&st.on&&e.cancelable)e.preventDefault()},{passive:false});
  t.addEventListener('pointermove',function(e){
    if(!st)return;
    if(!st.on){
      var d=Math.hypot(e.clientX-st.x,e.clientY-st.y);
      if(st.touch){if(d>8){clearTimeout(st.tm);st=null}return}
      if(d<6)return;lift();
    }
    var over=null,els=document.elementsFromPoint(e.clientX,e.clientY);
    for(var k=0;k<els.length;k++){var c=els[k].closest&&els[k].closest('.gl-tile');if(c&&c!==t&&c.parentNode===t.parentNode){over=c;break}}
    if(over){
      var kids=[].slice.call(t.parentNode.querySelectorAll('.gl-tile'));
      if(kids.indexOf(over)>kids.indexOf(t))over.parentNode.insertBefore(t,over.nextSibling);else over.parentNode.insertBefore(t,over);
    }
    t.style.transform='none';var r=t.getBoundingClientRect();
    t.style.transform='translate('+(e.clientX-st.gx-r.left)+'px,'+(e.clientY-st.gy-r.top)+'px) scale(1.04)';
    var sc=t.closest('.gl-bd'),sr=sc.getBoundingClientRect();
    if(e.clientY<sr.top+56)sc.scrollTop-=14;else if(e.clientY>sr.bottom-56)sc.scrollTop+=14;
  });
  function end(){
    if(!st)return;clearTimeout(st.tm);var was=st.on,grid=t.parentNode;st=null;
    t.classList.remove('lift');t.style.transform='';
    if(was){
      var ids=[].slice.call(grid.querySelectorAll('.gl-tile')).map(function(n){return n.getAttribute('data-id')});
      reorder(pg,ids);setTimeout(function(){t._moved=false},50);
    }
  }
  t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
  t.addEventListener('contextmenu',function(e){e.preventDefault()});
}

/* ---------- carousel đầu mỗi trang ---------- */
function carousel(host,pg){
  var list=ITEMS[pg],compact=pg!=='v-lich';
  var h=el('section','hero'+(compact?' compact':''));h.setAttribute('aria-roledescription','carousel');h.setAttribute('aria-label','Ảnh '+PGN[pg]);h.setAttribute('data-pg',pg);
  if(!list.length){
    var em=btn('hero-empty',null,function(){openAdd(pg)});em.appendChild(el('b',null,'＋ Thêm ảnh'));if(!compact)em.appendChild(el('small',null,'Chụp hoặc tải ảnh lên cho '+PGN[pg]));
    h.appendChild(em);host.insertBefore(h,host.firstChild);return;
  }
  var tr=el('div','hero-track');tr.tabIndex=0;h.appendChild(tr);
  var cur=clamp(CUR[pg]||0,0,list.length-1);
  list.forEach(function(s,i){
    var sl=el('figure','hero-slide');sl.setAttribute('role','button');sl.setAttribute('aria-label','Xem ảnh '+(s.title||i+1));
    var im=el('img');im.src=src(s);im.alt=s.alt||s.title;im.decoding='async';if(i>0||compact)im.loading='lazy';im.draggable=false;im.style.objectPosition=s.pos;sl.appendChild(im);
    var cap=el('figcaption','hero-cap');cap.appendChild(el('b',null,s.title));if(s.sub&&!compact)cap.appendChild(el('small',null,s.sub));sl.appendChild(cap);
    sl.addEventListener('click',function(){CUR[pg]=cur;openView(pg,i)});
    tr.appendChild(sl);
  });
  var pill=btn('hero-album','▦ Album · '+list.length,function(){CUR[pg]=cur;openAlbum(pg)});pill.setAttribute('aria-label','Mở album '+PGN[pg]+', '+list.length+' ảnh');h.appendChild(pill);
  var many=list.length>8,dots=el('div','hero-dots'+(many?' many':''));
  if(list.length>1){
    list.forEach(function(s,i){if(many)return;var d=btn('hero-dot','',function(){go(i,true)});d.setAttribute('aria-label','Ảnh '+(i+1)+'/'+list.length);dots.appendChild(d)});
    h.appendChild(dots);
  }
  host.insertBefore(h,host.firstChild);
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,timer=null;
  function mark(){
    CUR[pg]=cur;
    if(many){dots.textContent=(cur+1)+' / '+list.length;return}
    [].forEach.call(dots.children,function(d,i){d.classList.toggle('on',i===cur);if(i===cur)d.setAttribute('aria-current','true');else d.removeAttribute('aria-current')});
  }
  function go(i,user){cur=(i+list.length)%list.length;tr.scrollTo({left:cur*tr.clientWidth,behavior:reduce?'auto':'smooth'});mark();if(user)stop()}
  function stop(){if(timer){clearInterval(timer);timer=null}}
  var raf=0;tr.addEventListener('scroll',function(){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){var i=Math.round(tr.scrollLeft/tr.clientWidth);if(i!==cur&&i>=0&&i<list.length){cur=i;mark()}})});
  tr.addEventListener('pointerdown',stop);
  tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){go(cur+1,true);e.preventDefault()}else if(e.key==='ArrowLeft'){go(cur-1,true);e.preventDefault()}else if(e.key==='Enter'){openView(pg,cur)}});
  tr.scrollLeft=cur*tr.clientWidth;mark();
  if(!reduce&&list.length>1){timer=setInterval(function(){if(document.hidden||STACK.length||!h.offsetParent)return;go(cur+1)},3000);timers.push(timer)}
}
function rebuild(){
  timers.forEach(clearInterval);timers=[];
  [].forEach.call(document.querySelectorAll('.hero,.ban'),function(n){n.remove()});
  PG.forEach(function(p){var host=document.getElementById(p[0]);if(host)carousel(host,p[0])});
  if(AL)paintAlbum();
  if(VIEW)paintView();
}
window.BKKGallery={
  add:function(pg,img){return put(uid(),{pg:pg,img:img,title:'',sub:'',pos:'50% 50%',ord:nextOrd(pg),t:Date.now()})},
  pages:function(){return PG.slice()},
  assets:function(){return Object.keys(DOCS).map(function(k){var o=DOCS[k];return o&&o.img&&!/^data:/.test(o.img)?o.img:null}).filter(Boolean)}
};
function init(){
  compute();rebuild();connect();
  /* nếu app vẽ lại nội dung tab thì gắn lại */
  [].forEach.call(document.querySelectorAll('.view'),function(x){
    new MutationObserver(function(){if(!x.querySelector(':scope > .hero'))rebuild()}).observe(x,{childList:true});
  });
}
if(document.getElementById('views'))init();else document.addEventListener('DOMContentLoaded',init);
})();

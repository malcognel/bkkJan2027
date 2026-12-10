/* media.js — kho "Media": mọi ảnh đã tải lên (album, ảnh đại diện gốc, tải trực tiếp) đều được ghi lại ở collection 'media'
   và file nằm trên Google Drive của nhóm. Xoá ảnh khỏi album KHÔNG xoá khỏi Media.
   Mở từ menu người dùng. Xem ảnh lớn, thêm lại ảnh vào album của bất kỳ trang nào. */
(function(){
var db=null,AS=null,DOCS={},remote=false,queue=[],ready=false;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(c,x,fn){var b=el('button',c,x);b.type='button';if(fn)b.onclick=fn;return b}
function who(){return window.BKK&&window.BKK.who?window.BKK.who():''}
function thumb(id,big){return window.blobUrl?window.blobUrl(id).replace('sz=w1200',big?'sz=w1200':'sz=w300'):''}
function okId(id){return /^[A-Za-z0-9_-]{8,80}$/.test(id||'')}
function fmt(t){if(!t)return '';var d=new Date(t);return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()}
var FROM={album:'Album',avatar:'Ảnh đại diện',media:'Tải lên Media',chitieu:'Chi tiêu · hoá đơn',lich:'Lịch · ảnh ngày',cancho:'Cần chốt',khac:'Khác'};

function write(id,o){
  if(!db){queue.push([id,o]);return Promise.resolve()}
  var r;try{r=db.collection('media').doc(id).set(o)}catch(e){r=Promise.reject(e)}
  return Promise.resolve(r);
}
/* ghi vào máy chủ chậm lại ~12 giây sau lần tải cuối, từng ảnh một, để không chen với thao tác đang làm */
var wq=[],wt=null,wbusy=false;
function deferWrite(id,o){
  wq.push([id,o]);clearTimeout(wt);
  wt=setTimeout(function flush(){
    if(wbusy)return;var x=wq.shift();if(!x)return;
    wbusy=true;write(x[0],x[1]).then(function(){wbusy=false;if(wq.length)flush()},function(){wbusy=false;if(wq.length)flush()});
  },12000);
}
function register(id,meta){
  if(!okId(id)||DOCS[id])return Promise.resolve();
  meta=meta||{};
  var o={img:id,by:who()||'?',t:Date.now(),from:meta.from||'album'};
  if(meta.pg)o.pg=meta.pg;
  DOCS[id]=o;paint();
  deferWrite(id,o);return Promise.resolve();
}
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
function upload(file,from){
  if(!(remote&&AS))return Promise.reject(new Error('offline'));
  return shrink(file).then(function(b){return AS.upload(b,{from:from})}).then(function(x){return x.id});
}
/* lưu bản gốc (đã thu nhỏ) của ảnh vừa dùng làm avatar; lỗi thì bỏ qua, không ảnh hưởng avatar */
function archive(file,from){return upload(file,from).catch(function(){})}

function connect(){
  if(!(window.claude&&window.claude.use))return;
  remote=true;
  window.claude.use('assets').then(function(a){AS=a}).catch(function(){});
  window.claude.use('db').then(function(d){
    if(!d)return;db=d;
    var q=queue;queue=[];q.forEach(function(x){write(x[0],x[1])});
    d.collection('media').onSnapshot(function(s){
      var m={};s.docs.forEach(function(x){m[x.id]=x.data()});
      Object.keys(DOCS).forEach(function(k){if(!m[k])m[k]=DOCS[k]});   /* giữ mục vừa thêm, chưa kịp về */
      DOCS=m;ready=true;paint();
    });
    /* ảnh đã gắn vào chi tiêu / lịch / cần chốt (kể cả trước khi có Media): ghi bổ sung vào Media */
    [['expenses','chitieu'],['plan','lich'],['todo','cancho']].forEach(function(p){
      d.collection(p[0]).onSnapshot(function(s){s.docs.forEach(function(x){scan(x.data(),p[1])})});
    });
  }).catch(function(){});
}
/* ảnh đã có trong album từ trước khi có Media: ghi bổ sung */
var FOUND={},bfBusy=false;
function scan(o,from){
  if(!o)return;
  ['imgs','photos'].forEach(function(k){if(Array.isArray(o[k]))o[k].forEach(function(id){if(okId(id)&&!FOUND[id])FOUND[id]={from:from,t:typeof o.t==='number'?o.t:0}})});
  if(okId(o.img)&&!FOUND[o.img])FOUND[o.img]={from:from,t:typeof o.t==='number'?o.t:0};
}
function backfill(){
  if(!(db&&ready)||bfBusy)return;
  if(window.BKKGallery)window.BKKGallery.assets().forEach(function(id){if(!FOUND[id])FOUND[id]={from:'album',t:0}});
  var todo=Object.keys(FOUND).filter(function(id){return !DOCS[id]});
  if(!todo.length)return;
  bfBusy=true;                                   /* ghi lần lượt từng ảnh để không nghẽn máy chủ */
  (function next(){
    var id=todo.shift();
    if(!id){bfBusy=false;paint();return}
    if(DOCS[id])return next();
    var f=FOUND[id],o={img:id,by:'?',t:f.t||0,from:f.from};
    DOCS[id]=o;
    write(id,o).then(next,next);
  })();
}

/* ---------- giao diện ---------- */
var UI=null,LB=null;
function list(){return Object.keys(DOCS).map(function(k){return DOCS[k]}).filter(function(o){return o&&okId(o.img)}).sort(function(a,b){return (b.t||0)-(a.t||0)})}
function closeLB(){if(LB){LB.remove();LB=null}}
function close(){closeLB();if(UI){UI.ov.remove();UI=null;document.documentElement.classList.remove('gl-lock')}}
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(LB){e.stopPropagation();closeLB()}else if(UI){e.stopPropagation();close()}
},true);

function lightbox(o){
  closeLB();
  var v=el('div','md-view');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Xem ảnh');
  var im=el('img','md-img');im.src=thumb(o.img,true);im.alt='Ảnh trong Media';v.appendChild(im);
  var top=el('div','md-top'),info=el('div','md-info');
  info.appendChild(el('b',null,(FROM[o.from]||'Ảnh')+(o.pg&&window.BKKGallery?' · '+pgName(o.pg):'')));
  info.appendChild(el('small',null,(o.by&&o.by!=='?'?o.by+' · ':'')+fmt(o.t)));
  top.appendChild(info);
  var cl=btn('gl-vb gl-vx','Đóng',closeLB);top.appendChild(cl);v.appendChild(top);
  var bt=el('div','md-bot'),msg=el('div','md-msg');msg.setAttribute('role','status');
  bt.appendChild(el('div','md-lbl','Thêm vào album'));
  var row=el('div','md-pgs');
  (window.BKKGallery?window.BKKGallery.pages():[]).forEach(function(p){
    row.appendChild(btn('gl-vb',p[1],function(){
      window.BKKGallery.add(p[0],o.img).then(function(){msg.textContent='Đã thêm vào album '+p[1]+'.'},function(){msg.textContent='Chưa thêm được. Thử lại.'});
    }));
  });
  bt.appendChild(row);bt.appendChild(msg);v.appendChild(bt);
  v.addEventListener('click',function(e){if(e.target===v||e.target===im)closeLB()});
  document.body.appendChild(v);LB=v;cl.focus();
}
function pgName(id){var r=window.BKKGallery.pages().filter(function(p){return p[0]===id})[0];return r?r[1]:''}

function paint(){
  if(!UI)return;
  var items=list(),g=UI.grid;g.textContent='';
  UI.sub.textContent=remote?(items.length+' ảnh · lưu trên Google Drive của nhóm'):'Cần kết nối máy chủ để dùng Media';
  if(!items.length){
    var em=el('div','gl-empty');em.appendChild(el('b',null,'Media trống'));em.appendChild(el('small',null,'Ảnh tải lên ở bất kỳ đâu đều được giữ ở đây.'));g.appendChild(em);return;
  }
  items.forEach(function(o){
    var t=el('div','gl-tile');
    var im=el('img');im.src=thumb(o.img);im.alt='';im.loading='lazy';im.draggable=false;t.appendChild(im);
    var cap=el('div','gl-tc');cap.appendChild(el('b',null,(FROM[o.from]||'Ảnh')+(o.by&&o.by!=='?'?' · '+o.by:'')+(o.t?' · '+fmt(o.t):'')));t.appendChild(cap);
    var m=btn('gl-tm',null,function(){lightbox(o)});m.setAttribute('aria-label','Xem ảnh '+(FROM[o.from]||'')+' '+fmt(o.t));t.appendChild(m);
    g.appendChild(t);
  });
}
function open(){
  close();
  var ov=el('div','gl-ov'),box=el('div','gl-sheet gl-big');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Media');
  var hd=el('div','gl-hd'),tw=el('div','gl-hw');tw.appendChild(el('h2','gl-ht','Media'));var sb=el('small','gl-hs');tw.appendChild(sb);
  var x=btn('gl-x','✕',close);x.setAttribute('aria-label','Đóng Media');hd.appendChild(tw);hd.appendChild(x);
  var tb=el('div','gl-tb'),msg=el('span','gl-tbh');msg.setAttribute('role','status');
  var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;inp.hidden=true;
  var add=btn('gl-btn gl-pri','＋ Tải ảnh lên',function(){inp.click()});
  inp.onchange=function(){
    var fs=[].slice.call(inp.files||[]);inp.value='';if(!fs.length)return;
    add.disabled=true;var k=0,fail=0;
    (function next(){
      if(k>=fs.length){add.disabled=false;msg.textContent=fail?('Lỗi '+fail+' ảnh.'):'Đã tải xong.';return}
      msg.textContent='Đang tải '+(k+1)+'/'+fs.length+'…';var f=fs[k++];
      upload(f,'media').catch(function(){fail++}).then(next);
    })();
  };
  tb.appendChild(add);tb.appendChild(msg);tb.appendChild(inp);
  var bd=el('div','gl-bd'),grid=el('div','gl-grid');bd.appendChild(grid);
  var ft=el('div','gl-ft');ft.appendChild(btn('gl-btn gl-pri','Xong',close));
  box.appendChild(hd);box.appendChild(tb);box.appendChild(bd);box.appendChild(ft);ov.appendChild(box);
  ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
  ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)close()});
  document.body.appendChild(ov);document.documentElement.classList.add('gl-lock');
  UI={ov:ov,grid:grid,sub:sb};paint();backfill();paint();add.focus();
}

window.BKKMedia={open:open,register:register,archive:archive};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect);else connect();
})();

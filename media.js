/* media.js — kho "Media": mọi ảnh đã tải lên (album, ảnh đại diện gốc, tải trực tiếp) đều được ghi lại ở collection 'media'
   và file nằm trên Google Drive của nhóm. Xoá ở nơi tạo ra ảnh thì ảnh cũng mất khỏi Media; xoá trong Media thì ảnh vẫn còn ở nơi tạo ra (đánh dấu del:1).
   Mở từ menu người dùng. Xem ảnh lớn, thêm lại ảnh vào album của bất kỳ trang nào. */
(function(){
var db=null,AS=null,DOCS={},remote=false,queue=[],ready=false;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(c,x,fn){var b=el('button',c,x);b.type='button';if(fn)b.onclick=fn;return b}
function who(){return window.BKK&&window.BKK.who?window.BKK.who():''}
function thumb(id,big){return window.blobUrl?window.blobUrl(id).replace('sz=w1200',big?'sz=w1200':'sz=w300'):''}
function okId(id){return /^[A-Za-z0-9_-]{8,80}$/.test(id||'')}
function fmt(t){if(!t)return '';var d=new Date(t);return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()}
var FOLD=[['v-lich','Trang chủ'],['v-ngay','Lịch'],['v-tien','Chi tiêu'],['v-chot','To do'],['avatar','Ảnh đại diện'],['khac','Khác']];
var FN={};FOLD.forEach(function(f){FN[f[0]]=f[1]});
var FROMF={lich:'v-ngay',chitieu:'v-tien',cancho:'v-chot',avatar:'avatar'};
function folderOf(o){
  if(o.fd&&FN[o.fd])return o.fd;
  if(o.from==='album'&&FN[o.pg])return o.pg;
  return FROMF[o.from]||'khac';
}
function dayKey(t){if(!t)return '0';var d=new Date(t);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function dayLabel(k){
  if(k==='0')return 'Không rõ ngày';
  var n=new Date(),a=dayKey(n.getTime()),y=dayKey(n.getTime()-864e5);
  if(k===a)return 'Hôm nay';if(k===y)return 'Hôm qua';
  var p=k.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]),w=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'][d.getDay()];
  return w+', '+(+p[2])+'/'+(+p[1])+'/'+p[0];
}
var FROM={album:'Album',avatar:'Ảnh đại diện',media:'Tải lên Media',chitieu:'Chi tiêu · hoá đơn',lich:'Lịch · ảnh ngày',cancho:'To do',khac:'Khác'};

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
/* ảnh bị xoá ở nơi tạo ra nó thì xoá luôn trong Media. Trả về hàm khôi phục.
   from: nơi tạo ('album','chitieu','lich','cancho'...), pg: trang album (khi from='album') */
function dropFrom(ids,from,pg){
  var back=[];
  (ids||[]).forEach(function(id){
    var o=DOCS[id];if(!o||o.del||o.from!==from)return;
    if(from==='album'&&pg&&o.pg!==pg)return;
    back.push([id,o]);var d=Object.assign({},o,{del:1});DOCS[id]=d;write(id,d);
  });
  paint();
  return function(){back.forEach(function(x){DOCS[x[0]]=x[1];write(x[0],x[1])});paint()};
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
function list(){return Object.keys(DOCS).map(function(k){return DOCS[k]}).filter(function(o){return o&&!o.del&&okId(o.img)}).sort(function(a,b){return (b.t||0)-(a.t||0)})}
function closeLB(){if(LB){LB.remove();LB=null}}
function close(){closeLB();if(UI){UI.ov.remove();UI=null;document.documentElement.classList.remove('gl-lock')}}
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(LB){e.stopPropagation();closeLB()}else if(UI){e.stopPropagation();close()}
},true);

function setDoc(o,patch){var d=Object.assign({},o,patch);DOCS[o.img]=d;write(o.img,d);paint();return d}
function removeDocs(arr,after){
  var n=arr.length;if(!n)return;
  BKKUX.del({title:n>1?'Xoá '+n+' ảnh khỏi Media?':'Xoá ảnh khỏi Media?',text:'Ảnh vẫn còn ở nơi đã tải lên (album, chi tiêu, lịch, To do).',done:n>1?'Đã xoá '+n+' ảnh khỏi Media.':'Đã xoá ảnh khỏi Media.',run:function(){
    var back=arr.map(function(o){return [o.img,DOCS[o.img]||o]});
    arr.forEach(function(o){var d=Object.assign({},DOCS[o.img]||o,{del:1});DOCS[o.img]=d;write(o.img,d)});
    paint();if(after)after();
    return function(){back.forEach(function(x){DOCS[x[0]]=x[1];write(x[0],x[1])});paint()};
  }});
}
function lightbox(o){
  closeLB();
  var v=el('div','md-view');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Xem ảnh');
  var im=el('img','md-img');im.src=thumb(o.img,true);im.alt=o.cap||'Ảnh trong Media';v.appendChild(im);
  var top=el('div','md-top'),info=el('div','md-info');
  info.appendChild(el('b',null,o.cap||(FN[folderOf(o)]+(o.from==='album'&&o.pg&&window.BKKGallery?' · album':''))));
  info.appendChild(el('small',null,FN[folderOf(o)]+' · '+(o.by&&o.by!=='?'?o.by+' · ':'')+fmt(o.t)));
  top.appendChild(info);
  var cl=btn('gl-vb gl-vx','Đóng',closeLB);top.appendChild(cl);v.appendChild(top);
  var bt=el('div','md-bot'),msg=el('div','md-msg');msg.setAttribute('role','status');
  /* sửa: chú thích + thư mục */
  var ed=el('div','md-ed'),ci=document.createElement('input');ci.type='text';ci.maxLength=80;ci.placeholder='Chú thích…';ci.value=o.cap||'';ci.className='md-in';ci.setAttribute('aria-label','Chú thích');
  var sel=document.createElement('select');sel.className='md-in';sel.setAttribute('aria-label','Thư mục');
  FOLD.forEach(function(f){var op=document.createElement('option');op.value=f[0];op.textContent=f[1];if(f[0]===folderOf(o))op.selected=true;sel.appendChild(op)});
  var sv=btn('gl-vb','Lưu',function(){var d=setDoc(DOCS[o.img]||o,{cap:ci.value.trim().slice(0,80),fd:sel.value});o=d;msg.textContent='Đã lưu.'});
  ed.appendChild(ci);ed.appendChild(sel);ed.appendChild(sv);bt.appendChild(ed);
  bt.appendChild(el('div','md-lbl','Thêm vào album'));
  var row=el('div','md-pgs');
  (window.BKKGallery?window.BKKGallery.pages():[]).forEach(function(p){
    row.appendChild(btn('gl-vb',p[1],function(){
      window.BKKGallery.add(p[0],o.img).then(function(){msg.textContent='Đã thêm vào album '+p[1]+'.'},function(){msg.textContent='Chưa thêm được. Thử lại.'});
    }));
  });
  bt.appendChild(row);
  var rm=btn('gl-vb md-del','Xoá khỏi Media',function(){removeDocs([DOCS[o.img]||o],closeLB)});bt.appendChild(rm);bt.appendChild(msg);v.appendChild(bt);
  v.addEventListener('click',function(e){if(e.target===v||e.target===im)closeLB()});
  document.body.appendChild(v);LB=v;cl.focus();
}
function pgName(id){var r=window.BKKGallery.pages().filter(function(p){return p[0]===id})[0];return r?r[1]:''}

function paint(){
  if(!UI)return;
  var all=list(),cnt={};all.forEach(function(o){var f=folderOf(o);cnt[f]=(cnt[f]||0)+1});
  var fl=UI.fl;fl.textContent='';
  [['all','Tất cả']].concat(FOLD).forEach(function(f){
    var n=f[0]==='all'?all.length:(cnt[f[0]]||0);if(f[0]!=='all'&&!n&&UI.folder!==f[0])return;
    var b=btn('md-fc'+(UI.folder===f[0]?' on':''),f[1]+' · '+n,function(){UI.folder=f[0];UI.sel={};paint()});b.setAttribute('aria-pressed',UI.folder===f[0]);fl.appendChild(b);
  });
  var items=UI.folder==='all'?all:all.filter(function(o){return folderOf(o)===UI.folder});
  var g=UI.grid;g.textContent='';
  UI.sub.textContent=remote?(all.length+' ảnh · lưu trên Google Drive của nhóm'):'Cần kết nối máy chủ để dùng Media';
  var ns=Object.keys(UI.sel).length;
  UI.selBtn.textContent=UI.selMode?'Xong chọn':'Chọn';UI.selBtn.setAttribute('aria-pressed',!!UI.selMode);
  UI.delBtn.hidden=!UI.selMode;UI.delBtn.textContent='Xoá ('+ns+')';UI.delBtn.disabled=!ns;
  if(!items.length){
    var em=el('div','gl-empty');em.appendChild(el('b',null,'Chưa có ảnh'));em.appendChild(el('small',null,'Ảnh tải lên ở bất kỳ đâu đều được giữ ở đây.'));g.appendChild(em);return;
  }
  var cur=null,grid=null;
  items.forEach(function(o){
    var k=dayKey(o.t);
    if(k!==cur){cur=k;var h=el('h3','md-grp',dayLabel(k));g.appendChild(h);grid=el('div','gl-grid');g.appendChild(grid)}
    var t=el('div','gl-tile');
    var im=el('img');im.src=thumb(o.img);im.alt='';im.loading='lazy';im.draggable=false;t.appendChild(im);
    var cap=el('div','gl-tc');cap.appendChild(el('b',null,o.cap||FN[folderOf(o)]));t.appendChild(cap);
    var on=!!UI.sel[o.img];
    if(UI.selMode){t.classList.toggle('md-on',on);var ck=el('span','md-ck',on?'✓':'');t.appendChild(ck)}
    var m=btn('gl-tm',null,function(){
      if(UI.selMode){if(UI.sel[o.img])delete UI.sel[o.img];else UI.sel[o.img]=1;paint()}else lightbox(o);
    });m.setAttribute('aria-label',(UI.selMode?'Chọn ảnh ':'Xem ảnh ')+FN[folderOf(o)]+' '+fmt(o.t));
    if(UI.selMode)m.setAttribute('aria-pressed',on);
    t.appendChild(m);grid.appendChild(t);
  });
}
function open(){
  close();
  var ov=el('div','gl-ov'),box=el('div','gl-sheet gl-big');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Media');
  var hd=el('div','gl-hd'),tw=el('div','gl-hw');tw.appendChild(el('h2','gl-ht','Media'));var sb=el('small','gl-hs');tw.appendChild(sb);
  var x=btn('gl-x','✕',close);x.setAttribute('aria-label','Đóng Media');hd.appendChild(tw);hd.appendChild(x);
  var tb=el('div','gl-tb'),msg=el('span','gl-tbh'),fl=el('div','md-fl');fl.setAttribute('role','group');fl.setAttribute('aria-label','Thư mục');
  var selBtn=btn('gl-btn','Chọn'),delBtn=btn('gl-btn md-delb','Xoá (0)');delBtn.hidden=true;msg.setAttribute('role','status');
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
  tb.appendChild(add);tb.appendChild(selBtn);tb.appendChild(delBtn);tb.appendChild(msg);tb.appendChild(inp);
  var bd=el('div','gl-bd'),grid=el('div','md-wrap');bd.appendChild(grid);
  var ft=el('div','gl-ft');ft.appendChild(btn('gl-btn gl-pri','Xong',close));
  box.appendChild(hd);box.appendChild(tb);box.appendChild(fl);box.appendChild(bd);box.appendChild(ft);ov.appendChild(box);
  ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
  ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)close()});
  document.body.appendChild(ov);document.documentElement.classList.add('gl-lock');
  UI={ov:ov,grid:grid,sub:sb,fl:fl,folder:'all',sel:{},selMode:false,selBtn:selBtn,delBtn:delBtn};
  selBtn.onclick=function(){UI.selMode=!UI.selMode;UI.sel={};paint()};
  delBtn.onclick=function(){var arr=Object.keys(UI.sel).map(function(k){return DOCS[k]}).filter(Boolean);removeDocs(arr,function(){UI.sel={};UI.selMode=false;paint()})};
  paint();backfill();paint();add.focus();
}

window.BKKMedia={open:open,register:register,archive:archive,dropFrom:dropFrom};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect);else connect();
})();

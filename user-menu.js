/* user-menu.js — gộp tên, ảnh đại diện, đổi người dùng, lịch sử, sao lưu, giao diện vào 1 menu người dùng.
   Không sửa history.js / backup.js / backend.js: các nút cũ bị ẩn bằng CSS và được bấm bằng mã từ menu này.
   Ảnh đại diện (96px JPEG) lưu trong collection 'avatars' (id = tên) nên đồng bộ mọi máy; localStorage chỉ là bản nhớ đệm. */
(function(){
var K='bkk-avatar:';
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}

var NAMES=['Lâm','Mai','Công','Tiên','Bảo','Jen'];
var AV={},subs=[];            /* tên -> dataURL ảnh đại diện (đồng bộ qua collection 'avatars') */
var adb=null,pend={},MAXLEN=3800,status=function(){};
/* JPEG vuông, nhỏ dần tới khi chuỗi dataURL <= MAXLEN (URL gửi lên Apps Script có giới hạn độ dài) */
function encode(im){
  var s=Math.min(im.width,im.height),sx=(im.width-s)/2,sy=(im.height-s)/2,out='';
  var Ns=[96,80,64,48],Qs=[.7,.55,.42];
  for(var a=0;a<Ns.length;a++){
    var c=document.createElement('canvas');c.width=c.height=Ns[a];c.getContext('2d').drawImage(im,sx,sy,s,s,0,0,Ns[a],Ns[a]);
    for(var b=0;b<Qs.length;b++){out=c.toDataURL('image/jpeg',Qs[b]);if(out.length<=MAXLEN)return out}
  }
  return out;
}
/* Máy chủ chỉ nhận id gồm A-Z a-z 0-9 _ - : tên có dấu (Lâm, Công, Tiên, Bảo) bị từ chối nếu dùng làm id. Dùng khoá ASCII. */
function avKey(n){return String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]/g,'')||'u'}
function curName(){return window.BKK&&window.BKK.who?window.BKK.who():''}
/* gửi (hoặc xoá) ảnh lên máy chủ; chưa kết nối thì xếp hàng gửi sau */
function sync(n,d){
  if(!adb){pend[n]=d;status('Chưa kết nối máy chủ, ảnh sẽ được gửi khi kết nối.');return Promise.resolve()}
  delete pend[n];
  var r;try{r=d?adb.collection('avatars').doc(avKey(n)).set({img:d}):adb.collection('avatars').doc(avKey(n)).delete()}catch(e){r=Promise.reject(e)}
  status('Đang đồng bộ…');
  return Promise.resolve(r).then(function(){status('Đã lưu và đồng bộ.')},function(e){status('Chưa đồng bộ được lên máy chủ'+(e&&e.message?' ('+e.message+')':'')+'. Thử chọn lại ảnh.')});
}
function getLocal(n){try{return localStorage.getItem(K+n)||''}catch(e){return ''}}
function avOf(n){return AV[avKey(n)]||getLocal(n)||''}
function paintEl(a,n){
  var d=avOf(n);
  a.style.backgroundImage=d?'url("'+d+'")':'';
  if(d)a.textContent='';else a.textContent=(n.charAt(0)||'?').toUpperCase();
}
function applyAll(){
  var l=document.querySelectorAll('.av[data-n]');
  for(var i=0;i<l.length;i++)paintEl(l[i],l[i].getAttribute('data-n'));
  subs.forEach(function(f){f()});
}
/* split.js gọi hook này khi tạo avatar trong Chi tiêu */
window.BKKAvatar={paint:function(a,n){a.setAttribute('data-n',n);paintEl(a,n)}};
if(document.readyState!=='loading')setTimeout(applyAll,0);else document.addEventListener('DOMContentLoaded',function(){setTimeout(applyAll,0)});
setTimeout(applyAll,1500);
function connect(){
  if(!(window.claude&&window.claude.use))return;
  window.claude.use('db').then(function(d){
    if(!d)return;adb=d;
    Object.keys(pend).forEach(function(n){sync(n,pend[n])});
    var healed=false;
    d.collection('avatars').onSnapshot(function(s){
      var m={};s.docs.forEach(function(x){var o=x.data();if(o&&o.img)m[x.id]=o.img});
      AV=m;
      /* ảnh đã lưu trên máy này nhưng chưa có trên máy chủ (lần gửi trước lỗi): thu nhỏ rồi gửi lại */
      var me=curName(),loc=me&&getLocal(me);
      if(!healed&&me&&loc&&!m[avKey(me)]&&!(me in pend)){
        healed=true;
        if(loc.length<=MAXLEN)sync(me,loc);
        else{var im=new Image();im.onload=function(){var e=encode(im);try{localStorage.setItem(K+me,e)}catch(x){}AV[avKey(me)]=e;sync(me,e);applyAll()};im.src=loc}
      }
      NAMES.forEach(function(n){var d=m[avKey(n)];if(d){try{localStorage.setItem(K+n,d)}catch(e){}}});
      applyAll();
    });
  }).catch(function(){});
}

function init(){
  var bar=document.querySelector('.bar');if(!bar||bar.querySelector('.umbtn'))return;
  var hs=bar.querySelectorAll('.hsbtn'),whoBtn=hs[0]||null,histBtn=hs[1]||null,bkBtn=bar.querySelector('.bkbtn');

  function name(){
    var n=whoBtn&&whoBtn.textContent.trim();
    if(!n&&window.BKK&&window.BKK.who)n=window.BKK.who();
    return n&&n!=='?'?n:'';
  }
  function getAv(){return avOf(name())}
  function putAv(d){
    var n=name();if(!n)return false;
    try{if(d)localStorage.setItem(K+n,d);else localStorage.removeItem(K+n)}catch(e){return false}
    if(d)AV[avKey(n)]=d;else delete AV[avKey(n)];
    status=function(t){msg.textContent=t};
    sync(n,d);
    applyAll();
    return true;
  }
  function paint(a){paintEl(a,name())}
  subs.push(function(){if(typeof refresh==='function')refresh()});

  /* ---- header chip ---- */
  var chip=el('button','umbtn');chip.type='button';chip.setAttribute('aria-haspopup','dialog');
  var chipAv=el('span','umav');chipAv.setAttribute('aria-hidden','true');
  var chipName=el('span','umname');
  chip.appendChild(chipAv);chip.appendChild(chipName);
  bar.appendChild(chip);

  /* ---- menu ---- */
  var ov=el('div','um-ov');ov.hidden=true;
  var box=el('div','um-box');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Tài khoản');
  ov.appendChild(box);document.body.appendChild(ov);

  box.appendChild(el('div','um-grab'));
  var head=el('div','um-head');
  var bigAv=el('span','umav big');bigAv.setAttribute('aria-hidden','true');
  var bigName=el('div','um-name');
  var acts=el('div','um-acts');
  function mkInput(cam){
    var i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','user');i.hidden=true;
    i.addEventListener('change',function(){if(i.files&&i.files[0])fromFile(i.files[0]);i.value=''});
    return i;
  }
  var inCam=mkInput(true),inUp=mkInput(false);
  var bCam=el('button','um-act','Chụp ảnh');bCam.type='button';bCam.onclick=function(){inCam.click()};
  var bUp=el('button','um-act','Tải ảnh lên');bUp.type='button';bUp.onclick=function(){inUp.click()};
  var bDel=el('button','um-act','Xoá ảnh');bDel.type='button';bDel.onclick=function(){putAv('');refresh()};
  acts.appendChild(bCam);acts.appendChild(bUp);acts.appendChild(bDel);
  head.appendChild(bigAv);head.appendChild(bigName);head.appendChild(acts);head.appendChild(inCam);head.appendChild(inUp);
  var msg=el('div','um-msg');msg.setAttribute('role','status');
  box.appendChild(head);box.appendChild(msg);

  var list=el('div','um-list');box.appendChild(list);
  function row(label,hint,fn){
    var r=el('button','um-row');r.type='button';
    r.appendChild(el('span',null,label));
    if(hint)r.appendChild(el('small',null,hint));
    r.onclick=fn;list.appendChild(r);return r;
  }
  /* Không có 'Đổi người dùng': đã chọn là giữ nguyên. */
  if(histBtn)row('Lịch sử thay đổi','',function(){close();histBtn.click()});
  if(bkBtn)row('Sao lưu & khôi phục','',function(){close();bkBtn.click()});
  row('Tải lại trang','Lấy bản mới nhất',function(){
    var go=function(){location.reload()};
    try{if(window.caches&&caches.keys){caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}).then(go,go);return}}catch(e){}
    go();
  });
  row('Media','Kho ảnh đã tải lên',function(){close();if(window.BKKMedia)window.BKKMedia.open()});
  var sw=row('Giao diện tối','',function(){if(window.BKKTheme)window.BKKTheme.toggle();paintSw()});
  sw.setAttribute('role','switch');sw.appendChild(el('span','um-sw'));
  function paintSw(){sw.setAttribute('aria-checked',window.BKKTheme&&window.BKKTheme.current()==='dark'?'true':'false')}

  var bClose=el('button','um-close','Đóng');bClose.type='button';bClose.onclick=close;box.appendChild(bClose);

  /* ---- avatar from camera/file: crop square, 192px JPEG ---- */
  function fromFile(f){
    msg.textContent='';
    if(!/^image\//.test(f.type)){msg.textContent='Chọn một file ảnh.';return}
    var fr=new FileReader();
    fr.onerror=function(){msg.textContent='Không đọc được ảnh.'};
    fr.onload=function(){
      var im=new Image();
      im.onerror=function(){msg.textContent='Không mở được ảnh này.'};
      im.onload=function(){
        if(window.BKKMedia&&window.BKKMedia.archive)window.BKKMedia.archive(f,'avatar');
        if(!putAv(encode(im))){msg.textContent='Không lưu được ảnh (bộ nhớ trình duyệt đầy).';return}
        refresh();
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(f);
  }

  /* ---- open / close / refresh ---- */
  function refresh(){
    var n=name();
    chipName.textContent=n||'Người dùng';
    chip.setAttribute('aria-label','Tài khoản: '+(n||'chưa chọn'));
    bigName.textContent=n||'Chưa chọn người dùng';
    paint(chipAv);paint(bigAv);
    bDel.hidden=!getAv();
    paintSw();
  }
  function open(){refresh();ov.hidden=false;try{bCam.focus()}catch(e){}}
  function close(){ov.hidden=true;try{chip.focus()}catch(e){}}
  chip.onclick=open;
  ov.addEventListener('click',function(e){if(e.target===ov)close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ov.hidden)close()});

  if(whoBtn&&window.MutationObserver)new MutationObserver(refresh).observe(whoBtn,{childList:true,characterData:true,subtree:true});
  refresh();
}

function boot(){init();connect()}
if(document.querySelector('.bar'))boot();else document.addEventListener('DOMContentLoaded',boot);
})();

(function(){
var D=window.DAYS;if(!D)return;
var ov={},db=null,AS=null,ready=false,cur=null,busy=false,boxes={},MAXP=20;
var SVG='<svg viewBox="0 0 24 24" width="%S%" height="%S%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
function ic(p,s){return SVG.replace(/%S%/g,s||20)+p+'</svg>'}
var IC={
  cam:ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  img:ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>'),
  grip:ic('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>'),
  tk:ic('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',14)
};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function okId(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{4,80}$/.test(s)}
function okUrl(u){return typeof u==='string'&&u.length<500&&/^https:\/\/[^\s]+$/.test(u)}
var TIME=/^(\d{1,2})[:h](\d{2})?$/;
function key(l){
  l=String(l||'');var m=l.match(TIME);if(m)return (+m[1])*60+(+(m[2]||0));
  var t={'Sáng':540,'Sau đó':500,'Trưa':720,'Chiều':900,'Tối':1140};return t[l]!=null?t[l]:600;
}
function cls(k){return k<660?1:k<840?2:k<1080?3:4}
var SLE=['','sunrise','sun','sunset','moon'];
function lsGet(){try{var r=JSON.parse(localStorage.getItem('thai-plan')||'null');if(r&&typeof r==='object')ov=r}catch(e){}}
function lsSet(){try{localStorage.setItem('thai-plan',JSON.stringify(ov))}catch(e){}}

function itemsFor(d){
  var out=[];
  Object.keys(D).forEach(function(od){
    (D[od].items||[]).forEach(function(b,k){
      var id='d'+od+'-'+k,o=ov[id]||{};if(o.del)return;
      var day=o.day!=null?+o.day:+od;if(day!==+d)return;
      var sp=splitIc(o.text!=null?o.text:b[2]);out.push({id:id,day:day,base:true,ic:sp[0]||(o.text!=null?splitIc(b[2])[0]:''),lbl:o.lbl!=null?o.lbl:b[0],text:stripEmo(sp[1]),note:o.note!=null?o.note:(b[3]||''),tiktok:o.tiktok||'',photos:Array.isArray(o.photos)?o.photos:[],ord:k,pos:o.pos});
    });
  });
  Object.keys(ov).forEach(function(id){
    var o=ov[id];if(id.charAt(0)!=='n'||!o||+o.day!==+d||o.del)return;
    var sp2=splitIc(o.text||'');out.push({id:id,day:d,base:false,ic:sp2[0],lbl:o.lbl||'',text:stripEmo(sp2[1]),note:o.note||'',tiktok:o.tiktok||'',photos:Array.isArray(o.photos)?o.photos:[],ord:1000+(o.t||0)/1e13,pos:o.pos});
  });
  out.forEach(function(x){x.p=(typeof x.pos==='number')?x.pos:key(x.lbl)*1000+x.ord});
  out.sort(function(a,b){return a.p-b.p||a.ord-b.ord});
  return out;
}

/* status line + day boxes */
var daysEl=document.getElementById('days');
var pst=el('p','pst','Đang kết nối…');
if(daysEl)daysEl.parentNode.insertBefore(pst,daysEl);
function setStatus(m){pst.textContent=m==='db'?'Mục đi chơi đồng bộ chung: bấm vào từng mục để sửa, thêm link TikTok và ảnh kỉ niệm.':m==='local'?'Mục đi chơi chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…'}

Object.keys(D).forEach(function(d){
  var card=document.getElementById('d'+d);if(!card)return;
  var old=card.querySelector('.tl,.empty');if(old)old.remove();
  var list=el('div','pl'),add=el('button','padd','+ Thêm mục');add.type='button';
  add.addEventListener('click',function(){openPop(+d,null)});
  card.appendChild(list);card.appendChild(add);boxes[d]=list;
});

function renderDay(d){
  var L=boxes[d];if(!L)return;L.textContent='';
  var its=itemsFor(d);
  if(!its.length)L.appendChild(el('div','empty','Chưa có kế hoạch cho ngày này. Bấm "Thêm mục" để thêm.'));
  its.forEach(function(it,i){
    var k=key(it.lbl),c=cls(k);
    var w=el('div','prw');
    var sb=el('button','sw','Xoá');sb.type='button';sb.setAttribute('aria-label','Xoá mục: '+it.text);
    sb.addEventListener('click',function(ev){ev.stopPropagation();askRemove(it)});
    var r=el('div','pr');r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-label','Mở mục: '+it.text);
    var sl=el('span','slot');sl.style.setProperty('--d','var(--s'+c+')');
    var si=el('i');si.innerHTML=icoSvg(TIME.test(it.lbl)?'clock':SLE[c],14);sl.appendChild(si);sl.appendChild(document.createTextNode(it.lbl||'—'));
    var t=el('span','t');if(it.ic){var ti=el('span','tic');ti.innerHTML=icoSvg(it.ic,15);t.appendChild(ti)}t.appendChild(document.createTextNode(it.text||'(chưa đặt tên)'));
    if(it.note)t.appendChild(el('small',null,it.note));
    var px=el('span','px');
    if(okUrl(it.tiktok)){
      var a=el('a','tk');a.href=it.tiktok;a.target='_blank';a.rel='noopener noreferrer';
      a.innerHTML=IC.tk+'<span>TikTok</span>';
      a.addEventListener('click',function(ev){ev.stopPropagation()});px.appendChild(a);
    }
    var ph=it.photos.filter(okId);
    ph.slice(0,4).forEach(function(id){var im=el('img');im.src=blobUrl(id,300);im.alt='';im.loading='lazy';im.decoding='async';px.appendChild(im)});
    if(ph.length>4)px.appendChild(el('span','more','+'+(ph.length-4)));
    if(px.childNodes.length)t.appendChild(px);
    var gr=el('button','grip');gr.type='button';gr.setAttribute('aria-label','Kéo để di chuyển mục (hoặc dùng phím mũi tên lên xuống)');gr.innerHTML=IC.grip;
    r.appendChild(sl);r.appendChild(t);r.appendChild(gr);
    wire(it,i,its.length,w,r,gr);
    w.appendChild(sb);w.appendChild(r);L.appendChild(w);
  });
}
function renderAll(){Object.keys(boxes).forEach(renderDay)}

/* xoá, di chuyển, vuốt, kéo thả */
function removeItem(it){
  if(!ready)return;
  if(it.base){var o=Object.assign({},ov[it.id]||{},{day:it.day,del:true});ov[it.id]=o;persist(it.id,o)}
  else{delete ov[it.id];if(db){try{db.collection('plan').doc(it.id).delete().catch(function(){pst.textContent='Không xoá được.'})}catch(e){}}else lsSet()}
  renderAll();
}
function mdrop(ids,from,pg){return window.BKKMedia&&window.BKKMedia.dropFrom?window.BKKMedia.dropFrom(ids,from,pg):function(){}}
function askRemove(it,after){
  if(!ready)return;
  var prev=ov[it.id]?JSON.parse(JSON.stringify(ov[it.id])):null;
  BKKUX.del({title:'Xoá mục này?',text:it.text||'(chưa đặt tên)',done:'Đã xoá mục.',run:function(){
    removeItem(it);if(after)after();var rs=mdrop(it.photos||[],'lich');
    return function(){
      rs();
      if(prev){ov[it.id]=prev;persist(it.id,prev)}
      else{delete ov[it.id];if(db){try{db.collection('plan').doc(it.id).delete().catch(function(){})}catch(e){}}else lsSet()}
      renderAll();
    };
  }});
}
function saveMeta(x,patch){
  var o=Object.assign({},ov[x.id]||{});if(o.day==null)o.day=x.day;
  Object.assign(o,patch);ov[x.id]=o;persist(x.id,o);
}
function applyMove(it,day,idx){
  if(!ready)return;
  var list=itemsFor(day).filter(function(x){return x.id!==it.id});
  var b=list[idx-1],a=list[idx],np;
  if(b&&a&&a.p-b.p<1e-6){list.forEach(function(x,i){x.p=(i+1)*1000;saveMeta(x,{pos:x.p})});b=list[idx-1];a=list[idx]}
  if(b&&a)np=(b.p+a.p)/2;else if(b)np=b.p+1000;else if(a)np=a.p-1000;else np=600000;
  saveMeta(it,{day:day,pos:np});
  renderAll();
}
var openClose=null,lastSw=0;
function wire(it,i,n,w,r,gr){
  var sx=0,sy=0,dx=0,sw=false,pid=null,open=false;
  function close(){open=false;r.style.transform=''}
  r.addEventListener('click',function(){
    if(Date.now()-lastSw<350)return;
    if(open){close();if(openClose===close)openClose=null;return}
    openPop(it.day,it);
  });
  r.addEventListener('keydown',function(ev){
    if(ev.target!==r)return;
    if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();openPop(it.day,it)}
  });
  r.addEventListener('pointerdown',function(ev){
    if(ev.target.closest('.grip,.tk')||(ev.pointerType==='mouse'&&ev.button!==0))return;
    sx=ev.clientX;sy=ev.clientY;sw=false;pid=ev.pointerId;
  });
  r.addEventListener('pointermove',function(ev){
    if(ev.pointerId!==pid)return;
    var mx=ev.clientX-sx,my=ev.clientY-sy;
    if(!sw){
      if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.5&&(mx>0||open)){
        sw=true;try{r.setPointerCapture(pid)}catch(e){}
        r.classList.add('swa');if(openClose&&openClose!==close)openClose();
      }else return;
    }
    dx=Math.max(0,Math.min(88,(open?88:0)+mx));r.style.transform='translateX('+dx+'px)';
  });
  function endSw(){
    if(pid===null)return;pid=null;
    if(!sw)return;sw=false;lastSw=Date.now();
    r.classList.remove('swa');
    open=dx>44;r.style.transform=open?'translateX(88px)':'';
    openClose=open?close:(openClose===close?null:openClose);
  }
  r.addEventListener('pointerup',endSw);r.addEventListener('pointercancel',endSw);
  gr.addEventListener('pointerdown',function(ev){startDrag(ev,it,w,r,gr)});
  gr.addEventListener('click',function(ev){ev.stopPropagation()});
  gr.addEventListener('keydown',function(ev){
    if(ev.key==='ArrowUp'&&i>0){ev.preventDefault();applyMove(it,it.day,i-1)}
    else if(ev.key==='ArrowDown'&&i<n-1){ev.preventDefault();applyMove(it,it.day,i+1)}
  });
}
var drag=null;
function startDrag(ev,it,w,r,gr){
  if(drag||(ev.pointerType==='mouse'&&ev.button!==0))return;
  ev.preventDefault();ev.stopPropagation();
  var rc=w.getBoundingClientRect();
  var g=r.cloneNode(true);g.classList.add('ghost');g.removeAttribute('tabindex');g.style.transform='';
  g.style.width=rc.width+'px';g.style.left=rc.left+'px';g.style.top=rc.top+'px';
  document.body.appendChild(g);
  drag={it:it,w:w,g:g,gr:gr,off:ev.clientY-rc.top,py:ev.clientY,day:+it.day,idx:0,drop:el('div','drop'),raf:0};
  w.classList.add('dragging');
  try{gr.setPointerCapture(ev.pointerId)}catch(e){}
  gr.addEventListener('pointermove',dMove);gr.addEventListener('pointerup',dUp);gr.addEventListener('pointercancel',dUp);
  updateTarget();tick();
}
function updateTarget(){
  var y=drag.py,best=null,bd=1e9;
  Object.keys(boxes).forEach(function(d){
    var c=document.getElementById('d'+d);if(!c)return;
    var rc=c.getBoundingClientRect();if(!rc.height)return;var dist=y<rc.top?rc.top-y:y>rc.bottom?y-rc.bottom:0;
    if(dist<bd){bd=dist;best=d}
  });
  if(best==null)return;
  var L=boxes[best],rows=Array.prototype.slice.call(L.querySelectorAll('.prw:not(.dragging)')),i=0;
  rows.forEach(function(rw){var rc=rw.getBoundingClientRect();if(y>rc.top+rc.height/2)i++});
  drag.day=+best;drag.idx=i;
  if(i<rows.length)L.insertBefore(drag.drop,rows[i]);else L.appendChild(drag.drop);
  Array.prototype.forEach.call(document.querySelectorAll('.day.tgt'),function(c){c.classList.remove('tgt')});
  document.getElementById('d'+best).classList.add('tgt');
}
function tick(){
  if(!drag)return;
  var y=drag.py;
  var sc=document.getElementById('views')||document.scrollingElement,vh=sc===document.scrollingElement?window.innerHeight:sc.getBoundingClientRect().bottom;
  if(y<140)sc.scrollBy(0,-14);else if(y>vh-90)sc.scrollBy(0,14);
  updateTarget();drag.raf=requestAnimationFrame(tick);
}
function dMove(ev){
  if(!drag)return;
  drag.py=ev.clientY;drag.g.style.top=(ev.clientY-drag.off)+'px';
}
function dUp(ev){
  if(!drag)return;
  var d=drag;drag=null;cancelAnimationFrame(d.raf);
  d.gr.removeEventListener('pointermove',dMove);d.gr.removeEventListener('pointerup',dUp);d.gr.removeEventListener('pointercancel',dUp);
  d.g.remove();d.drop.remove();d.w.classList.remove('dragging');
  Array.prototype.forEach.call(document.querySelectorAll('.day.tgt'),function(c){c.classList.remove('tgt')});
  if(ev.type==='pointerup')applyMove(d.it,d.day,d.idx);else renderAll();
}

/* popup */
var pm=el('div','pm');pm.hidden=true;pm.setAttribute('role','dialog');pm.setAttribute('aria-modal','true');pm.setAttribute('aria-label','Sửa mục đi chơi');
var pc=el('div','pmc');pm.appendChild(pc);
var ph=el('div','pmh'),pt=el('b');var px0=el('button','pmx','×');px0.type='button';px0.setAttribute('aria-label','Đóng');
ph.appendChild(pt);ph.appendChild(px0);pc.appendChild(ph);
function fld(lbl,node){var l=el('label',null,lbl);pc.appendChild(l);pc.appendChild(node);l.addEventListener('click',function(){node.focus&&node.focus()});return node}
var fText=el('input');fText.type='text';fText.maxLength=120;fText.placeholder='Vd: Ăn tối ở chợ đêm';fld('Làm gì',fText);
var fLbl=el('input');fLbl.type='text';fLbl.maxLength=20;fLbl.placeholder='Sáng, Trưa, Chiều, Tối hoặc 14:30';
var dl=el('datalist');dl.id='pl-slots';['Sáng','Trưa','Chiều','Tối'].forEach(function(s){var o=el('option');o.value=s;dl.appendChild(o)});
fLbl.setAttribute('list','pl-slots');fld('Buổi hoặc giờ',fLbl);pc.appendChild(dl);
var fDay=el('select');Object.keys(D).forEach(function(k){var o=el('option',null,D[k].dow+' '+k+'/01');o.value=k;fDay.appendChild(o)});fld('Ngày',fDay);
var fNote=el('textarea');fNote.maxLength=300;fNote.placeholder='Địa chỉ, giá vé, lưu ý…';fld('Ghi chú',fNote);
var fTk=el('input');fTk.type='url';fTk.maxLength=500;fTk.placeholder='https://www.tiktok.com/…';fld('Link TikTok',fTk);
var albL=el('label',null,'Album ảnh kỉ niệm');pc.appendChild(albL);
var albBtns=el('div','rc');
var fileIn=[];
function pickBtn(svg,aria,capture){
  var b=el('button','btn2');b.innerHTML=svg;b.setAttribute('aria-label',aria);b.title=aria;b.type='button';
  var i=el('input');i.type='file';i.accept='image/*';i.hidden=true;if(capture)i.setAttribute('capture','environment');else i.multiple=true;
  b.addEventListener('click',function(){i.value='';i.click()});
  i.addEventListener('change',function(){if(i.files&&i.files.length)upload(Array.prototype.slice.call(i.files))});
  albBtns.appendChild(b);albBtns.appendChild(i);
}
pickBtn(IC.cam,'Chụp ảnh',true);pickBtn(IC.img,'Chọn ảnh từ thư viện',false);
pc.appendChild(albBtns);
var pal=el('div','pal');pc.appendChild(pal);
var pme=el('div','pme');pme.setAttribute('role','status');pc.appendChild(pme);
var pb=el('div','pmb');
var bs=el('button','btn','Lưu');bs.type='button';
var bd=el('button','btn2 dl','Xoá mục');bd.type='button';
pb.appendChild(bs);pb.appendChild(bd);pc.appendChild(pb);
document.body.appendChild(pm);

var lb=el('div','lb');lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-label','Ảnh');
var lbi=el('img');lb.appendChild(lbi);lb.appendChild(el('span',null,'Chạm để đóng'));
function closeLb(){lb.hidden=true;lbi.removeAttribute('src')}
lb.addEventListener('click',closeLb);document.body.appendChild(lb);

function paintAlbum(){
  pal.textContent='';
  cur.photos.forEach(function(id,k){
    var w=el('div','ph'),im=el('img');im.src=blobUrl(id,500);im.alt='Ảnh '+(k+1);
    im.addEventListener('click',function(){lbi.src=blobUrl(id);lb.hidden=false});
    w.appendChild(im);
    if(AS){var x=el('button','rm','×');x.type='button';x.setAttribute('aria-label','Gỡ ảnh '+(k+1));x.addEventListener('click',function(){cur.photos.splice(k,1);paintAlbum()});w.appendChild(x)}
    pal.appendChild(w);
  });
}
function openPop(d,it){
  cur={d:d,it:it,photos:it?it.photos.filter(okId):[]};
  pt.textContent=it?'Sửa mục · '+D[d].dow+' '+d+'/01':'Thêm mục · '+D[d].dow+' '+d+'/01';
  fText.value=it?it.text:'';fLbl.value=it?it.lbl:'';fDay.value=String(d);fNote.value=it?it.note:'';fTk.value=it?it.tiktok:'';
  pme.textContent='';bd.hidden=!it;bd.textContent='Xoá mục';bd.className='btn2 dl';askDel=false;
  albL.hidden=albBtns.hidden=!AS;
  paintAlbum();pm.hidden=false;document.body.style.overflow='hidden';
  setTimeout(function(){try{fText.focus()}catch(e){}},30);
}
function closePop(){pm.hidden=true;cur=null;document.body.style.overflow=''}
px0.addEventListener('click',closePop);
pm.addEventListener('click',function(ev){if(ev.target===pm)closePop()});
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape')return;
  if(!lb.hidden)closeLb();else if(!pm.hidden)closePop();
});

function shrink(file){return new Promise(function(res,rej){
  var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){
    var m=1100,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    c.toBlob(function(b){b?res(b):rej(new Error('blob'))},'image/jpeg',0.7)};
  im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};
  im.src=u})}
function pasteImgs(ev){var it=(ev.clipboardData&&ev.clipboardData.items)||[],fs=[];for(var i=0;i<it.length;i++){if(it[i].kind==='file'&&/^image\//.test(it[i].type)){var f=it[i].getAsFile();if(f)fs.push(f)}}return fs}
document.addEventListener('paste',function(ev){if(pm.hidden||!cur||busy)return;var fs=pasteImgs(ev);if(!fs.length)return;ev.preventDefault();upload(fs)});
async function upload(files){
  if(!AS||!cur)return;
  var me=cur,fail=0,over=0;busy=true;pme.textContent='Đang tải ảnh…';
  for(var k=0;k<files.length;k++){
    if(me.photos.length>=MAXP){over++;continue}
    try{var b=await shrink(files[k]);var r=await AS.upload(b,{from:'lich'});me.photos.push(r.id);if(cur===me)paintAlbum()}
    catch(e){fail++}
  }
  busy=false;
  if(cur===me)pme.textContent=fail?'Có '+fail+' ảnh không tải được.':over?'Tối đa '+MAXP+' ảnh mỗi mục.':'';
}

function persist(id,o){
  if(db){
    try{db.collection('plan').doc(id).set(o).catch(function(){pst.textContent='Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.'})}
    catch(e){pst.textContent='Không lưu được.'}
  }else lsSet();
}
bs.addEventListener('click',function(){
  if(!cur)return;
  var text=fText.value.trim(),tk=fTk.value.trim();
  if(!text){pme.textContent='Nhập nội dung mục này.';fText.focus();return}
  if(tk&&!okUrl(tk)){pme.textContent='Link phải bắt đầu bằng https://';return}
  if(busy){pme.textContent='Ảnh đang tải, đợi vài giây.';return}
  if(!ready){pme.textContent='Đang kết nối, đợi vài giây.';return}
  var it=cur.it,id=it?it.id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  var prev=ov[id]||{};
  if(it)mdrop((it.photos||[]).filter(function(x){return cur.photos.indexOf(x)<0}),'lich');
  var nd=+fDay.value||cur.d;
  var o={day:nd,lbl:fLbl.value.trim(),text:text,note:fNote.value.trim(),tiktok:tk,photos:cur.photos.slice(),t:prev.t||Date.now()};
  if(typeof prev.pos==='number'&&nd===cur.d)o.pos=prev.pos;
  ov[id]=o;persist(id,o);renderAll();closePop();
});
var askDel=false,askT=0;
bd.addEventListener('click',function(){if(!cur||!cur.it)return;askRemove(cur.it,closePop)});

/* init */
renderAll();
setTimeout(function(){if(!ready){lsGet();ready=true;setStatus('local');renderAll()}},8000);
(async function(){
  try{if(window.claude&&window.claude.use)AS=await window.claude.use('assets')}catch(e){}
})();
(async function(){
  var d=null;
  try{if(window.claude&&window.claude.use)d=await window.claude.use('db')}catch(e){}
  if(!d){if(!ready){lsGet();ready=true;setStatus('local');renderAll()}return}
  db=d;ready=true;ov={};setStatus('db');renderAll();
  try{
    db.collection('plan').onSnapshot(function(snap){
      var m={};snap.docs.forEach(function(x){m[x.id]=x.data()});ov=m;renderAll();
    });
  }catch(e){setStatus('local')}
})();
})();

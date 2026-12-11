(function(){
var M=['Lâm','Mai','Công','Tiên','Bảo','Jen'];
var COL=['#7c5cbf','#14a38b','#c9783c','#46557a','#b8643f','#a0587c'];
var DEFSEL=[0,1,2,3,4];
var S={exp:[],rate:780,db:null,mode:'wait',sel:[0,1,2,3,4]};
/* nhóm chi tiêu: thứ tự hiển thị; PIN = luôn hiện ngoài, còn lại giấu sau nút "Thêm". 'visa' chỉ giữ để khoản cũ vẫn hiện đúng tên. */
var BASE=[['cf','coffee','Cà phê'],['an','utensils','Ăn uống'],['dc','car','Di chuyển'],['ve','ticket','Vé tham quan'],['vc','umbrella','Giải trí'],['ms','bag','Mua sắm'],['bay','plane','Vé máy bay'],['ls','bed','Lưu trú'],['sim','wifi','Sim & internet'],['khac','receipt','Khác']];
var PIN={cf:1,an:1,dc:1,vc:1};
var XC=[],CATS=[],CM={};
function rebuildCats(){CATS=BASE.concat(XC.map(function(c){return [c.id,'tag',c.n]}));CM={visa:{i:'shield',n:'Visa & bảo hiểm'}};CATS.forEach(function(c){CM[c[0]]={i:c[1],n:c[2]}})}
function okXc(a){return Array.isArray(a)?a.filter(function(c){return c&&typeof c.id==='string'&&/^x[a-z0-9]{3,16}$/.test(c.id)&&typeof c.n==='string'&&c.n.trim()&&c.n.length<=24}).map(function(c){return {id:c.id,n:c.n.trim()}}):[]}
try{XC=okXc(JSON.parse(localStorage.getItem('bkk-xcats')||'[]'))}catch(e){XC=[]}
rebuildCats();
function ci(k,sz){var e=document.createElement('span');e.className='ci';e.innerHTML=icoSvg(k,sz||16);return e}
function ownOf(e){var a=Array.isArray(e&&e.own)?e.own:[],r=[];a.forEach(function(i){if(Number.isInteger(i)&&i>=0&&i<M.length&&r.indexOf(i)<0)r.push(i)});return r}
function payOk(e){return !!e&&Number.isInteger(e.pay)&&e.pay>=0&&e.pay<M.length}
function catOf(e){return CM[e&&e.cat]?e.cat:'khac'}
S.cat='an';S.view='day';S.xo={};
var root=document.getElementById('split-root');
if(!root)return;

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function av(i){var a=el('span','av',M[i].charAt(0));a.style.background=COL[i];a.setAttribute('data-n',M[i]);if(window.BKKAvatar)window.BKKAvatar.paint(a,M[i]);return a}
function vnd(n){return Math.round(n).toLocaleString('vi-VN')+' ₫'}
function fmt(n,c){return c==='THB'?(Math.round(n*100)/100).toLocaleString('vi-VN')+' ฿':vnd(n)}
function toV(e){return e.cur==='THB'?e.amt*S.rate:e.amt}
function lsGet(){try{var r=JSON.parse(localStorage.getItem('thai-split')||'null');if(r){S.exp=r.exp||[];if(r.rate>0)S.rate=r.rate}}catch(e){}}
function lsSet(){try{localStorage.setItem('thai-split',JSON.stringify({exp:S.exp,rate:S.rate}))}catch(e){}}

var box=el('div','sp');
var st=el('p','sp-st','Đang kết nối…');
box.appendChild(st);
var segc=el('div','segc');segc.setAttribute('role','tablist');
var p1=el('div'),p3=el('div'),p2=el('div'),panes=[p1,p2,p3],segb=[];
['Khoản chi','Thống kê','Chia tiền'].forEach(function(n,i){
  var b=el('button',null,n);b.type='button';b.setAttribute('role','tab');
  b.addEventListener('click',function(){showPane(i,true)});segb.push(b);segc.appendChild(b);
});
/* điểm neo ngay trên thanh tab: bấm tab thì nội dung bắt đầu từ thanh này, không kéo về đầu trang */
panes.forEach(function(p){p.style.minHeight='calc(100vh - 60px)'});/* đủ dài để thanh tab luôn cuộn lên được tới đầu */
var segAnc=el('div');segAnc.style.cssText='height:0;margin:0;padding:0';segAnc.setAttribute('aria-hidden','true');
function showPane(i,fromBar){
  panes.forEach(function(p,k){p.hidden=k!==i});
  segb.forEach(function(b,k){b.className=k===i?'on':'';b.setAttribute('aria-selected',k===i)});
  var vs=document.getElementById('views');
  if(vs){
    if(fromBar&&segAnc.isConnected){var y=segAnc.getBoundingClientRect().top-vs.getBoundingClientRect().top+vs.scrollTop;var t=Math.max(0,y-8);if(Math.abs(vs.scrollTop-t)>1){window.__segSkip=1;vs.scrollTop=t}segc.classList.remove('segh')}
    else vs.scrollTop=0;
  }
  curPane=i;updFab();
}
var curPane=0;
var fab=el('button','fab');fab.type='button';fab.setAttribute('aria-label','Thêm khoản chi');
fab.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
fab.hidden=true;/* nút + nổi đã chuyển vào thanh dưới (.tabadd) */
function updFab(){var v=document.getElementById('v-tien');fab.hidden=!v||v.hidden}
fab.addEventListener('click',function(){if(S.edit)resetForm();openSheet()});
var tadd=document.querySelector('.tabadd');if(tadd)tadd.addEventListener('click',function(){if(S.edit)resetForm();openSheet()});
window.addEventListener('hashchange',updFab);
var vtn=document.getElementById('v-tien');
if(vtn&&window.MutationObserver)new MutationObserver(updFab).observe(vtn,{attributes:true,attributeFilter:['hidden']});
var hero=el('div','sph');
var hl=el('div','sphl','Tổng chi cả nhóm'),hv=el('div','sphv','0 ₫'),hs=el('div','sphs');
var hav=el('div','sphav'),hsel=-1,hOwe=[],hPaid=[],hTr=[],hinfo=el('div','sphi');hinfo.hidden=true;hinfo.setAttribute('aria-live','polite');
function showWho(){
  var bs=hav.children;for(var k=0;k<bs.length;k++){bs[k].classList.toggle('on',k===hsel);bs[k].setAttribute('aria-pressed',k===hsel?'true':'false')}
  if(hsel<0){hinfo.hidden=true;return}
  var o=hOwe[hsel]||0,p=hPaid[hsel]||0;hinfo.hidden=false;hinfo.textContent='';
  function stat(k,v,cls){var d=el('div','sphs2'+(cls?' '+cls:''));d.appendChild(el('span','k',k));d.appendChild(el('b',null,v));return d}
  var g=el('div','sphg');g.appendChild(stat('Đã tiêu',vnd(o)));g.appendChild(stat('Đã ứng trả',vnd(p)));hinfo.appendChild(g);
  var out=hTr.filter(function(q){return q[0]===hsel}),inn=hTr.filter(function(q){return q[1]===hsel});
  var rows=out.length?out:inn,isOut=out.length>0;
  if(!rows.length){hinfo.appendChild(el('div','sphn','Đã cân bằng, không nợ ai'));return}
  hinfo.appendChild(el('div','sphk',isOut?'Cần trả':'Sẽ nhận'));
  rows.forEach(function(q){var who=isOut?q[1]:q[0],r=el('div','sphr');r.appendChild(av(who));r.appendChild(el('span','n',M[who]));r.appendChild(el('b',isOut?'neg':'pos',(isOut?'−':'+')+vnd(q[2])));hinfo.appendChild(r)});
}
M.forEach(function(n,i){var hb=el('button','sphab');hb.type='button';hb.setAttribute('aria-label','Xem chi tiêu của '+n);hb.appendChild(av(i));
  hb.addEventListener('click',function(ev){ev.stopPropagation();hsel=hsel===i?-1:i;hm.hidden=true;hero.setAttribute('aria-expanded','false');showWho()});hav.appendChild(hb)});
hero.appendChild(hl);hero.appendChild(hv);hero.appendChild(hs);hero.appendChild(hav);hero.appendChild(hinfo);
box.appendChild(hero);

/* đổi tiền nhanh baht ⇄ đồng theo tỉ giá chung (S.rate) */
var cvDir=0,cvBox=el('div','cv');
var cvTop=el('div','cv-r'),cvBot=el('div','cv-r cv-b');
var cvT1=el('div','cv-t','฿'),cvT2=el('div','cv-t','₫');
var cvP1=el('label','cv-p'),cvP2=el('div','cv-p');
cvP1.appendChild(el('span','cv-l','Từ'));
var cvIn=el('input','cv-in');cvIn.type='text';cvIn.inputMode='decimal';cvIn.placeholder='0';cvIn.autocomplete='off';cvIn.setAttribute('aria-label','Số tiền cần đổi');
cvP1.appendChild(cvIn);
var cvClr=el('button','cv-x');cvClr.type='button';cvClr.hidden=true;cvClr.setAttribute('aria-label','Xoá số');
cvClr.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
cvClr.addEventListener('mousedown',function(e){e.preventDefault()});
cvClr.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();cvIn.value='';paintConv();cvIn.focus()});
cvP1.appendChild(cvClr);
cvP2.appendChild(el('span','cv-l','Sang'));
var cvOut=el('output','cv-out','0');cvOut.setAttribute('aria-live','polite');
var cvCol=el('div','cv-col'),cvSp=el('div','cv-sp'),cvN=5;try{var cn0=+localStorage.getItem('bkk-cvn');if(cn0>=2&&cn0<=12)cvN=cn0}catch(e){}
var cvSn=el('button','cv-sn');cvSn.type='button';cvSn.title='Chạm để đổi số người chia';
var cvSv=el('span','cv-sv');cvSp.appendChild(cvSn);cvSp.appendChild(el('span',null,' = '));cvSp.appendChild(cvSv);
cvSn.addEventListener('click',function(e){
  e.preventDefault();
  var ov=el('div','plsh'),bx=el('div','plsb');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Chọn số người chia');
  bx.appendChild(el('h3',null,'Chia cho bao nhiêu người?'));
  function close(){ov.remove()}
  for(var n=2;n<=12;n++)(function(n){
    var b=el('button','plso'+(n===cvN?' on':''));b.type='button';b.appendChild(el('b',null,n+' người'));
    b.addEventListener('click',function(){cvN=n;try{localStorage.setItem('bkk-cvn',String(cvN))}catch(x){}paintConv();close()});
    bx.appendChild(b);
  })(n);
  ov.appendChild(bx);ov.addEventListener('click',function(ev){if(ev.target===ov)close()});
  document.body.appendChild(ov);
  var on=bx.querySelector('.on');if(on)on.scrollIntoView({block:'center'});
});
cvCol.appendChild(cvOut);cvCol.appendChild(cvSp);cvP2.appendChild(cvCol);
cvTop.appendChild(cvT1);cvTop.appendChild(cvP1);cvBot.appendChild(cvT2);cvBot.appendChild(cvP2);
var cvSw=el('button','cv-sw');cvSw.type='button';cvSw.setAttribute('aria-label','Đổi chiều quy đổi');
cvSw.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"/></svg>';
var cvNote=el('div','cv-n');
cvBox.appendChild(cvTop);cvBox.appendChild(cvBot);cvBox.appendChild(cvSw);cvBox.appendChild(cvNote);
function cvNum(){var v=parseFloat(String(cvIn.value).replace(/\./g,'').replace(',','.'));return v>0?v:0}
function paintConv(){
  cvT1.textContent=cvDir?'₫':'฿';cvT2.textContent=cvDir?'฿':'₫';
  var a=cvNum(),r=S.rate>0?S.rate:780;
  cvOut.textContent=a?(cvDir?fmt(a/r,'THB'):vnd(a*r)):'0';
  cvClr.hidden=!cvIn.value;
  cvSp.hidden=!a;cvSn.textContent='Chia '+cvN;
  if(a){var each=(cvDir?a/r:a*r)/cvN;cvSv.textContent=(cvDir?fmt(each,'THB'):vnd(each))+'/người'}
  cvNote.textContent='1 ฿ = '+r.toLocaleString('vi-VN')+' ₫';
}
cvIn.addEventListener('input',paintConv);
cvSw.addEventListener('click',function(){
  var a=cvNum(),r=S.rate>0?S.rate:780,res=a?(cvDir?a/r:a*r):0;
  cvDir=cvDir?0:1;cvIn.value=res?String(Math.round(res*100)/100):'';paintConv();
});
window.__cvPaint=paintConv;box.appendChild(cvBox);paintConv();
/* bàn phím mở: ẩn thanh menu dưới (iOS làm nó đè lên ô nhập) và cuộn ô nhập vào giữa màn hình */
box.addEventListener('focusin',function(e){
  if(e.target.tagName!=='INPUT')return;
  document.body.classList.add('kb');
  var t=e.target;setTimeout(function(){try{t.scrollIntoView({block:'center',behavior:'smooth'})}catch(x){t.scrollIntoView()}},350);
});
box.addEventListener('focusout',function(e){
  if(e.target.tagName!=='INPUT')return;
  setTimeout(function(){var ae=document.activeElement;if(!(ae&&ae.tagName==='INPUT'&&box.contains(ae)))document.body.classList.remove('kb')},120);
});
hero.setAttribute('role','button');hero.tabIndex=0;hero.setAttribute('aria-expanded','false');
var hm=el('div','sphm');hm.hidden=true;
[['Thống kê',1],['Chia tiền',2]].forEach(function(o){var mb=el('button','sphb',o[0]);mb.type='button';mb.addEventListener('click',function(ev){ev.stopPropagation();hm.hidden=true;hero.setAttribute('aria-expanded','false');showPane(o[1]);segc.scrollIntoView({block:'start',behavior:'smooth'})});hm.appendChild(mb)});
hero.insertBefore(hm,hs);
function togHero(){if(hm.hidden&&hsel>=0){hsel=-1;showWho()}hm.hidden=!hm.hidden;hero.setAttribute('aria-expanded',hm.hidden?'false':'true')}
hero.addEventListener('click',togHero);
document.addEventListener('click',function(ev){if(!hm.hidden&&!hero.contains(ev.target)){hm.hidden=true;hero.setAttribute('aria-expanded','false')}},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!hm.hidden){hm.hidden=true;hero.setAttribute('aria-expanded','false');hero.focus()}});
hero.addEventListener('keydown',function(ev){if(ev.target===hero&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();togHero()}});
p2.className='spp';p3.className='spp';box.appendChild(segAnc);box.appendChild(segc);box.appendChild(p1);box.appendChild(p2);box.appendChild(p3);

var rr=el('div','sp-rate');
rr.appendChild(el('span',null,'Tỉ giá: 1 ฿ ='));
var ri=el('input');ri.type='number';ri.inputMode='decimal';ri.min='0';ri.step='any';ri.value=S.rate;ri.setAttribute('aria-label','Tỉ giá 1 baht bằng bao nhiêu đồng');
rr.appendChild(ri);rr.appendChild(el('span',null,'₫ (tự chỉnh theo tỉ giá thực tế)'));
p3.appendChild(rr);

var f=el('div','sp-form');
function field(lbl,node,full){var w=el('div',full?'full':null);var l=el('label',null,lbl);w.appendChild(l);w.appendChild(node);f.appendChild(w);return node}
var fd=el('input');fd.type='text';fd.placeholder='Vd: Taxi ra Pattaya';fd.maxLength=80;field('Khoản chi',fd,true);
var fa=el('input');fa.type='number';fa.inputMode='decimal';fa.min='0';fa.step='any';fa.placeholder='0';field('Số tiền',fa);
var fc=el('select');['VND','THB'].forEach(function(c){var o=el('option',null,c);o.value=c;fc.appendChild(o)});field('Tiền tệ',fc);
var cw=el('div','full');cw.appendChild(el('label',null,'Nhóm chi tiêu'));
var cg=el('div','cats');cg.setAttribute('role','radiogroup');cg.setAttribute('aria-label','Nhóm chi tiêu');
var cbs=[],catsOpen=false;
var cmore=el('button','catmore');cmore.type='button';cmore.setAttribute('aria-expanded','false');
var cnw=el('div','cnew');cnw.hidden=true;
var cni=el('input');cni.type='text';cni.maxLength=24;cni.placeholder='Tên nhóm mới';cni.setAttribute('aria-label','Tên nhóm chi tiêu mới');
var cnok=el('button','btn2 cnok','Thêm');cnok.type='button';
var cnx=el('button','btn2','Huỷ');cnx.type='button';
cnw.appendChild(cni);cnw.appendChild(cnok);cnw.appendChild(cnx);
var cadd=el('button','catmore');cadd.type='button';cadd.appendChild(ci('plus',16));cadd.appendChild(document.createTextNode('Tạo nhóm'));
function buildCats(){
  cg.textContent='';cbs=[];
  CATS.forEach(function(c){
    var b=el('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('data-k',c[0]);
    b.appendChild(ci(c[1],16));b.appendChild(document.createTextNode(c[2]));
    b.addEventListener('click',function(){S.cat=c[0];paintCats()});cg.appendChild(b);cbs.push(b)});
  cg.appendChild(cadd);cg.appendChild(cmore);
}
function paintCats(){
  cbs.forEach(function(b,i){var k=CATS[i][0],on=k===S.cat;b.className=on?'on':'';b.setAttribute('aria-checked',on);b.style.display=(catsOpen||PIN[k]||on)?'':'none'});
  cadd.style.display=catsOpen?'':'none';
  cmore.textContent=catsOpen?'Thu gọn':'⋯ Thêm';cmore.setAttribute('aria-expanded',catsOpen?'true':'false');
  if(!catsOpen)cnw.hidden=true;
}
cmore.addEventListener('click',function(){catsOpen=!catsOpen;paintCats()});
cadd.addEventListener('click',function(){cnw.hidden=false;cni.value='';cni.focus()});
cnx.addEventListener('click',function(){cnw.hidden=true});
function xcSave(){
  try{localStorage.setItem('bkk-xcats',JSON.stringify(XC))}catch(e){}
  if(S.db){try{S.db.doc('settings/cats').set({list:XC}).catch(function(){})}catch(e){}}
}
function xcAdd(){
  var n=cni.value.trim().replace(/\s+/g,' ');
  if(!n){cni.focus();return}
  var dup=CATS.some(function(c){return c[2].toLowerCase()===n.toLowerCase()});
  if(dup){rs.textContent='Đã có nhóm tên "'+n+'".';rs.style.color='';return}
  var id='x'+Date.now().toString(36).slice(-6)+Math.floor(Math.random()*36).toString(36);
  XC.push({id:id,n:n});rebuildCats();xcSave();buildCats();S.cat=id;cnw.hidden=true;paintCats();rs.textContent='';
}
cnok.addEventListener('click',xcAdd);
cni.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();xcAdd()}if(ev.key==='Escape'){ev.stopPropagation();cnw.hidden=true}});
cw.appendChild(cg);cw.appendChild(cnw);f.appendChild(cw);buildCats();paintCats();
function isoD(n){var p=function(x){return (x<10?'0':'')+x};return n.getFullYear()+'-'+p(n.getMonth()+1)+'-'+p(n.getDate())}
function defDate(){return isoD(new Date())}
function okDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)}
function dOf(e){if(okDate(e.date))return e.date;return e.t>0?isoD(new Date(e.t)):''}
var fdt=el('input');fdt.type='date';fdt.value=defDate();fdt.setAttribute('aria-label','Ngày chi');
var dw=el('div','dtw'),dsp=el('div','dts');dw.appendChild(dsp);dw.appendChild(fdt);
function fmtD(v){return okDate(v)?v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(2,4):'Chọn ngày'}
function paintD(){dsp.textContent=fmtD(fdt.value)}
fdt.addEventListener('click',function(){try{if(fdt.showPicker)fdt.showPicker()}catch(e){}});fdt.addEventListener('input',paintD);fdt.addEventListener('change',paintD);paintD();
field('Ngày chi',dw);
var fp=el('select');M.forEach(function(n,i){var o=el('option',null,n);o.value=i;fp.appendChild(o)});field('Ai trả',fp);
var wrap=el('div','full');wrap.appendChild(el('label',null,'Chia cho'));
var who=el('div','who');
var chips=M.map(function(n,i){
  var b=el('button');b.type='button';b.appendChild(av(i));b.appendChild(document.createTextNode(n));
  b.addEventListener('click',function(){
    var k=S.sel.indexOf(i);if(k<0)S.sel.push(i);else S.sel.splice(k,1);paintChips()
  });who.appendChild(b);return b});
wrap.appendChild(who);f.appendChild(wrap);

var AS=null,upBusy=false;
var rw=el('div','full');rw.hidden=true;rw.appendChild(el('label',null,'Hoá đơn (tuỳ chọn)'));
var rb=el('div','rc');
var IC={cam:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',img:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/></svg>'};
function pickBtn(svg,aria,capture,ai){
  var b=el('button',ai?'btn2 aib':'btn2');b.innerHTML=svg;if(ai)b.appendChild(el('span',null,'AI tự điền'));b.setAttribute('aria-label',aria);b.title=aria;b.type='button';
  var i=el('input');i.type='file';i.accept='image/*';if(capture)i.setAttribute('capture','environment');i.hidden=true;
  b.addEventListener('click',function(){i.value='';i.click()});
  i.multiple=!capture;
  i.addEventListener('change',function(){if(i.files&&i.files.length)upload(Array.prototype.slice.call(i.files),ai)});
  if(ai&&!window.aiReceipt)b.style.display='none';
  rb.appendChild(b);rb.appendChild(i);
}
pickBtn(IC.cam,'Chụp ảnh hoá đơn',true);pickBtn(IC.img,'Chọn ảnh từ thư viện',false);
pickBtn('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>','Chọn ảnh hoá đơn, AI tự điền',false,true);
var rp=el('div','rp');rp.hidden=true;
var rs=el('span','sp-err');
rw.appendChild(rb);rw.appendChild(rp);rw.appendChild(rs);f.appendChild(rw);
S.rcs=[];var MAXI=8;
function imgsOf(e){var a=Array.isArray(e.imgs)?e.imgs:(e.img?[e.img]:[]);return a.filter(okId)}
function okId(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{4,80}$/.test(s)}
function paintRc(){
  rp.textContent='';
  S.rcs.forEach(function(id,k){
    var w=el('div','rpi');var im=el('img');im.src=blobUrl(id,300);im.alt='Ảnh hoá đơn '+(k+1);
    var x=el('button','rpx','×');x.type='button';x.setAttribute('aria-label','Gỡ ảnh '+(k+1));
    x.addEventListener('click',function(){S.rcs.splice(k,1);paintRc()});
    w.appendChild(im);w.appendChild(x);rp.appendChild(w);
  });
  rp.hidden=!S.rcs.length;
}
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
document.addEventListener('paste',function(ev){if(!AS)return;var fs;if(!sh.hidden){if(upBusy)return;fs=pasteImgs(ev);if(!fs.length)return;ev.preventDefault();upload(fs);return}if(!dv.hidden||qBusy||qcam.offsetParent===null)return;fs=pasteImgs(ev);if(!fs.length)return;ev.preventDefault();qUpload(fs)});
/* AI đọc hoá đơn: điền sẵn khoản chi, số tiền, tiền tệ, nhóm; người dùng xem và sửa trước khi lưu */
async function aiRead(id){
  try{
    var r=await window.aiReceipt(id);
    if(!r||!r.ok)throw new Error((r&&r.err)||'ai');
    if(r.desc)fd.value=r.desc;
    if(r.amt>0)fa.value=String(r.amt);
    if(r.cur==='VND'||r.cur==='THB')fc.value=r.cur;
    if(CM[r.cat]){S.cat=r.cat;paintCats()}
    if(okDate(r.date)&&r.date<=defDate()){fdt.value=r.date;paintD()}
    syncFx();
    return r.amt>0?'AI đã điền, cậu kiểm lại rồi bấm lưu.':'AI không đọc được số tiền, nhập tay nhé.';
  }catch(x){
    var m=String(x&&x.message||x);
    return m==='nokey'?'Chưa cài khoá AI trong Apps Script.':m==='limit'?'Hết lượt AI hôm nay.':'AI không đọc được, nhập tay nhé.';
  }
}
async function upload(files,ai){
  if(!AS)return;
  upBusy=true;rs.textContent='Đang tải ảnh…';
  var fail=0,over=0,aiMsg='',aiDone=false;
  for(var k=0;k<files.length;k++){
    if(S.rcs.length>=MAXI){over++;continue}
    try{var b=await shrink(files[k]);var r=await AS.upload(b,{from:'chitieu'});S.rcs.push(r.id);paintRc();if(ai&&!aiDone){aiDone=true;rs.textContent='AI đang đọc hoá đơn…';aiMsg=await aiRead(r.id)}}
    catch(e){fail++}
  }
  rs.textContent=fail?'Có '+fail+' ảnh không tải được.':over?'Tối đa '+MAXI+' ảnh mỗi khoản.':aiMsg;
  rs.style.color=(!fail&&!over&&/đã điền/.test(aiMsg))?'var(--ink)':'';
  upBusy=false;paintRc();
}
var lb=el('div','lb');lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-label','Hoá đơn');
var lbi=el('img');lb.appendChild(lbi);lb.appendChild(el('span',null,'Chạm để đóng'));
lb.addEventListener('click',function(){lb.hidden=true;lbi.removeAttribute('src')});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!lb.hidden){lb.hidden=true;lbi.removeAttribute('src')}});
document.body.appendChild(lb);
function showImg(id){if(!okId(id))return;lbi.src=blobUrl(id);lb.hidden=false}

var ft=el('div','ft','Thêm khoản chi');
var rh=el('div','sp-hint full');rh.hidden=true;f.appendChild(rh);
function updHint(){rh.hidden=fc.value!=='THB';rh.textContent='Quy đổi theo tỉ giá 1 ฿ = '+S.rate.toLocaleString('vi-VN')+' ₫ (chỉnh ở tab Chia tiền).'}
/* tiền baht: hiện nhỏ bên dưới ô tiền tệ số tiền quy ra đồng */
var fx=el('div','sp-fx');fx.hidden=true;fc.parentNode.appendChild(fx);
function paintFx(){var a=parseFloat(fa.value);var on=fc.value==='THB'&&a>0;fx.hidden=!on;fx.textContent=on?'≈ '+vnd(a*S.rate):''}
function syncFx(){updHint();paintFx()}
fc.addEventListener('change',syncFx);fa.addEventListener('input',paintFx);
var ar=el('div','full ar');
var add=el('button','btn','Thêm khoản chi');add.type='button';
var cn=el('button','btn2','Huỷ');cn.type='button';
var dx=el('button','btn2 dlx','Xoá khoản chi');dx.type='button';dx.hidden=true;
/* Huỷ nằm ở nút × trên đầu bảng; dưới cùng chỉ còn Xoá (khi sửa khoản chi) */
ar.appendChild(dx);f.appendChild(ar);
var er=el('div','sp-err');er.setAttribute('role','status');
var sh=el('div','pm sp shp');sh.hidden=true;sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','Khoản chi');
var shc=el('div','pmc');
var shx=el('button','pmx','×');shx.type='button';shx.setAttribute('aria-label','Đóng');
var shh=el('div','shh'),shr0=el('div','shh-r'),shb=el('div','shb');
add.textContent='Lưu';shr0.appendChild(ft);shr0.appendChild(add);shr0.appendChild(shx);shh.appendChild(shr0);shh.appendChild(er);
shb.appendChild(f);shc.appendChild(el('div','grab'));shc.appendChild(shh);shc.appendChild(shb);sh.appendChild(shc);document.body.appendChild(sh);
function openSheet(){sh.hidden=false}
function closeSheet(){sh.hidden=true;if(S.edit)resetForm()}
shx.addEventListener('click',closeSheet);
sh.addEventListener('click',function(ev){if(ev.target===sh)closeSheet()});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&lb.hidden&&!sh.hidden)closeSheet()});
var dCur=null,dAsk=false,dAskT=0;
var dv=el('div','pm sp dvp');dv.hidden=true;dv.setAttribute('role','dialog');dv.setAttribute('aria-modal','true');dv.setAttribute('aria-label','Chi tiết khoản chi');
var dvc=el('div','pmc'),dvh=el('div','dvh'),dvx=el('button','pmx','×');dvx.type='button';dvx.setAttribute('aria-label','Đóng');
dvh.appendChild(el('span','dvh-t','Chi tiết khoản chi'));dvh.appendChild(dvx);
var dvb=el('div','dvb'),dva=el('div','ar dvf');
var dEdit=el('button','btn','Sửa');dEdit.type='button';
var dDel=el('button','btn2 dlx','Xoá');dDel.type='button';
dva.appendChild(dDel);dva.appendChild(dEdit);
dvc.appendChild(el('div','grab'));dvc.appendChild(dvh);dvc.appendChild(dvb);dvc.appendChild(dva);dv.appendChild(dvc);document.body.appendChild(dv);
function closeDetail(){dv.hidden=true;dCur=null;dAsk=false;dDel.textContent='Xoá';dDel.className='btn2 dlx'}
dvx.addEventListener('click',closeDetail);
dv.addEventListener('click',function(ev){if(ev.target===dv)closeDetail()});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&lb.hidden&&!dv.hidden)closeDetail()});
dEdit.addEventListener('click',function(){var e=dCur;closeDetail();if(e)loadEdit(e)});
dDel.addEventListener('click',function(){if(!dCur)return;askDelExp(dCur.id,closeDetail)});
var ICAL='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
function who1(i,extra){var w=el('span','who1');w.appendChild(av(i));w.appendChild(el('span','wn',M[i]));if(extra)w.appendChild(el('span','wtag',extra));return w}
function sec(t,n){var h=el('div','dsec');h.appendChild(el('span',null,t));if(n!=null)h.appendChild(el('span','dn',String(n)));dvb.appendChild(h)}
function tile(k,node){var c=el('div','dtile');c.appendChild(el('span','dk',k));var v=el('div','dvv');v.appendChild(node);c.appendChild(v);return c}
function openDetail(e){
  dCur=e;dvb.textContent='';dvb.scrollTop=0;
  var v=toV(e),o=ownOf(e);
  dvb.appendChild(el('h2','dv-t',e.desc));
  var cc=el('span','dcat');cc.appendChild(ci(CM[catOf(e)].i,14));cc.appendChild(document.createTextNode(CM[catOf(e)].n));dvb.appendChild(cc);
  var hero=el('div','dv-hero');
  hero.appendChild(el('div','dv-a',fmt(e.amt,e.cur)));
  if(e.cur==='THB')hero.appendChild(el('div','dv-s','≈ '+vnd(v)+' · 1 ฿ = '+S.rate.toLocaleString('vi-VN')+' ₫'));
  dvb.appendChild(hero);
  var d=dOf(e),meta=el('div','dmeta');
  var dn=el('span','dvd');var ic=el('span','dic');ic.innerHTML=ICAL;dn.appendChild(ic);dn.appendChild(document.createTextNode(d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4):'Chưa có ngày'));
  meta.appendChild(tile('Ngày chi',dn));
  if(payOk(e))meta.appendChild(tile('Người trả',who1(e.pay)));
  dvb.appendChild(meta);
  if(o.length){
    sec('Chia đều',o.length+' người');
    var box2=el('div','sh');
    o.forEach(function(i){var r=el('div','shr');r.appendChild(who1(i,i===e.pay?'đã trả':''));r.appendChild(el('span','amt',vnd(v/o.length)));box2.appendChild(r)});
    dvb.appendChild(box2);
  }
  var im=imgsOf(e);
  if(im.length){
    sec('Hoá đơn',im.length);
    var gal=el('div','pal dgal');
    im.forEach(function(id,k){var w=el('div','ph'),i2=el('img');i2.src=blobUrl(id,600);i2.alt='Hoá đơn '+(k+1);i2.addEventListener('click',function(){showImg(id)});w.appendChild(i2);gal.appendChild(w)});
    dvb.appendChild(gal);
  }
  dv.hidden=false;
}
dx.addEventListener('click',function(){if(!S.edit)return;askDelExp(S.edit,function(){sh.hidden=true})});
function paintChips(){chips.forEach(function(b,i){var on=S.sel.indexOf(i)>=0;b.className=on?'on':'';b.setAttribute('aria-pressed',on)})}
paintChips();

var qf=el('form','qa'),qd=el('input'),qa=el('input'),qc=el('select'),qk=el('select'),qp=el('select'),qb=el('button','qb'),qe=el('div','qe');
qd.type='text';qd.placeholder='Nội dung';qd.maxLength=80;qd.setAttribute('aria-label','Tên khoản chi');qd.autocomplete='off';
qa.type='number';qa.inputMode='decimal';qa.min='0';qa.step='any';qa.placeholder='Số tiền';qa.setAttribute('aria-label','Số tiền');
['VND','THB'].forEach(function(c){var o=el('option',null,c);o.value=c;qc.appendChild(o)});qc.setAttribute('aria-label','Tiền tệ');
CATS.forEach(function(c){var o=el('option',null,c[2]);o.value=c[0];qk.appendChild(o)});qk.value='an';qk.setAttribute('aria-label','Nhóm chi tiêu');
M.forEach(function(n,i){var o=el('option',null,n+' trả');o.value=String(i);qp.appendChild(o)});qp.setAttribute('aria-label','Người trả');
try{var lp=localStorage.getItem('thai-payer');if(lp!=null&&+lp>=0&&+lp<M.length)qp.value=lp}catch(x){}
qb.type='submit';qb.setAttribute('aria-label','Thêm khoản chi');qb.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
var qr1=el('div','qr1'),qr2=el('div','qr2');
qr1.appendChild(qd);qr1.appendChild(qa);qr1.appendChild(qc);var qcam=el('button','qcam');qcam.type='button';qcam.hidden=true;qcam.setAttribute('aria-label','Chụp ảnh hoá đơn');qcam.title='Chụp ảnh hoá đơn';qcam.innerHTML=IC.cam;
var qbd=el('span','qbd');qbd.hidden=true;qcam.appendChild(qbd);
var qfi=el('input');qfi.type='file';qfi.accept='image/*';qfi.setAttribute('capture','environment');qfi.hidden=true;
var QR=[],qBusy=false,qAI=false;
function paintQR(){qbd.hidden=!QR.length;qbd.textContent=String(QR.length);qcam.className='qcam'+(QR.length?' has':'')}
/* menu nút máy ảnh: chụp / chọn từ thư viện / đọc bằng AI (sắp có) */
var qcm=el('div','qcm');qcm.hidden=true;qcm.setAttribute('role','menu');
function qcItem(svg,label,fn,soon){var b=el('button','qci');b.type='button';b.setAttribute('role','menuitem');b.innerHTML=svg;b.appendChild(el('span','qct',label));
  if(soon){b.disabled=true;b.appendChild(el('span','qcs','Sắp có'))}else b.addEventListener('click',function(ev){ev.stopPropagation();qcClose();fn()});qcm.appendChild(b)}
function qcClose(){qcm.hidden=true;qcam.setAttribute('aria-expanded','false')}
function qcPick(cap,ai){if(qBusy)return;qAI=!!ai;if(cap)qfi.setAttribute('capture','environment');else qfi.removeAttribute('capture');qfi.value='';qfi.click()}
qcItem(IC.cam,'Chụp ảnh hoá đơn',function(){qcPick(true)});
qcItem(IC.img,'Tải ảnh lên từ thư viện',function(){qcPick(false)});
qcItem('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>','Chụp, AI tự điền',function(){qcPick(true,true)},!window.aiReceipt);
qcItem('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>','Tải ảnh lên, AI tự điền',function(){qcPick(false,true)},!window.aiReceipt);
qcam.setAttribute('aria-haspopup','menu');qcam.setAttribute('aria-expanded','false');
qcam.addEventListener('click',function(ev){ev.stopPropagation();if(qBusy)return;
  if(!qcm.hidden){qcClose();return}
  var fr=qf.getBoundingClientRect(),br=qcam.getBoundingClientRect();qcm.style.top=(br.bottom-fr.top+6)+'px';qcm.hidden=false;qcam.setAttribute('aria-expanded','true')});
document.addEventListener('click',function(ev){if(!qcm.hidden&&!qcm.contains(ev.target))qcClose()},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!qcm.hidden){qcClose();qcam.focus()}});
/* AI đọc hoá đơn: điền sẵn nội dung, số tiền, tiền tệ, nhóm; người dùng xem và sửa trước khi thêm */
async function qRead(id){
  try{
    var r=await window.aiReceipt(id);
    if(!r||!r.ok)throw new Error((r&&r.err)||'ai');
    if(r.desc)qd.value=r.desc;
    if(r.amt>0)qa.value=String(r.amt);
    if(r.cur==='VND'||r.cur==='THB')qc.value=r.cur;
    if(CM[r.cat]){qk.value=r.cat;qkPaint()}
    qe.textContent=r.amt>0?'AI đã điền, cậu kiểm lại rồi bấm +.':'AI không đọc được số tiền, nhập tay nhé.';
  }catch(x){
    var m=String(x&&x.message||x);
    qe.textContent=m==='nokey'?'Chưa cài khoá AI trong Apps Script.':m==='limit'?'Hết lượt AI hôm nay.':'AI không đọc được, nhập tay nhé.';
  }
}
async function qUpload(fl){
  if(!fl.length||!AS)return;
  var ai=qAI,aiDone=false;qAI=false;
  qBusy=true;qcam.classList.add('busy');qe.textContent='Đang tải ảnh…';
  var fail=0;
  for(var k=0;k<fl.length;k++){
    if(QR.length>=MAXI){qe.textContent='Tối đa '+MAXI+' ảnh mỗi khoản.';break}
    try{var bl=await shrink(fl[k]);var rr2=await AS.upload(bl,{from:'chitieu'});QR.push(rr2.id);paintQR();if(ai&&!aiDone){aiDone=true;qe.textContent='AI đang đọc hoá đơn…';await qRead(rr2.id)}}catch(x){fail++}
  }
  qBusy=false;qcam.classList.remove('busy');
  if(fail)qe.textContent='Có '+fail+' ảnh không tải được.';else if(qe.textContent==='Đang tải ảnh…')qe.textContent='';
  paintQR();
}
qfi.addEventListener('change',function(){qUpload(Array.prototype.slice.call(qfi.files||[]))});
/* chọn nhóm bằng menu riêng có icon (select gốc của iPhone không hiện icon được) */
var qkw=el('div','qkw'),qkb=el('button','qkb'),qkm=el('div','qkm');qkb.type='button';qkb.setAttribute('aria-haspopup','listbox');qkb.setAttribute('aria-expanded','false');qkb.setAttribute('aria-label','Nhóm chi tiêu');qkm.hidden=true;qkm.setAttribute('role','listbox');
function qkPaint(){qkb.textContent='';qkb.appendChild(ci(CM[qk.value].i,18));qkb.appendChild(el('span','qkt',CM[qk.value].n));var ch=el('span','qkc');ch.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';qkb.appendChild(ch);
  [].forEach.call(qkm.children,function(b){var on=b.getAttribute('data-k')===qk.value;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false')})}
function qkClose(){qkm.hidden=true;qkb.setAttribute('aria-expanded','false')}
CATS.forEach(function(c){var b=el('button','qko');b.type='button';b.setAttribute('role','option');b.setAttribute('data-k',c[0]);b.appendChild(ci(c[1],20));b.appendChild(el('span','qkt',c[2]));
  b.addEventListener('click',function(ev){ev.stopPropagation();qk.value=c[0];qkPaint();qkClose();qkb.focus()});qkm.appendChild(b)});
qkb.addEventListener('click',function(ev){ev.stopPropagation();var o=qkm.hidden;qkm.hidden=!o;qkb.setAttribute('aria-expanded',o?'true':'false');if(o){var on=qkm.querySelector('.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest'})}});
document.addEventListener('click',function(ev){if(!qkm.hidden&&!qkw.contains(ev.target))qkClose()},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!qkm.hidden){qkClose();qkb.focus()}});
qkPaint();qkw.appendChild(qkb);qkw.appendChild(qkm);
qr2.appendChild(qkw);qr2.appendChild(qp);qr2.appendChild(qcam);qr2.appendChild(qfi);qr2.appendChild(qb);
var QS=DEFSEL.slice(),qw=el('div','who qwho');qw.setAttribute('role','group');qw.setAttribute('aria-label','Chia cho ai');
var qch=M.map(function(n,i){var b=el('button');b.type='button';b.appendChild(av(i));b.appendChild(document.createTextNode(n));
  b.addEventListener('click',function(){var k=QS.indexOf(i);if(k>=0)QS.splice(k,1);else QS.push(i);paintQ()});qw.appendChild(b);return b});
function paintQ(){qch.forEach(function(b,i){var on=QS.indexOf(i)>=0;b.className=on?'on':'';b.setAttribute('aria-pressed',on)})}
paintQ();
var ql=el('div','qlb','Chia đều cho');
qf.appendChild(qr1);qf.appendChild(qr2);qf.appendChild(qcm);qf.appendChild(ql);qf.appendChild(qw);qf.appendChild(qe);
qf.addEventListener('submit',function(ev){
  ev.preventDefault();
  if(S.mode==='wait'){qe.textContent='Đang kết nối, đợi vài giây.';return}
  var d=qd.value.trim(),a=parseFloat(qa.value);
  if(!d){qe.textContent='Nhập tên khoản chi.';qd.focus();return}
  if(!(a>0)){qe.textContent='Nhập số tiền lớn hơn 0.';qa.focus();return}
  if(qBusy){qe.textContent='Ảnh đang tải, đợi vài giây.';return}
  if(!QS.length){qe.textContent='Chọn ít nhất 1 người cùng chia.';return}
  qe.textContent='';
  var e={id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),desc:d,amt:a,cur:qc.value,date:defDate(),cat:qk.value,pay:+qp.value,own:QS.slice().sort(function(a,b){return a-b}),t:Date.now(),imgs:QR.slice()};
  try{localStorage.setItem('thai-payer',qp.value)}catch(x){}
  S.exp.push(e);
  if(S.db){try{S.db.collection('expenses').doc(e.id).set(e).catch(function(){qe.textContent='Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.'})}catch(x){qe.textContent='Không lưu được.'}}
  else lsSet();
  qd.value='';qa.value='';QR=[];paintQR();qd.focus();render();
});
/* form nhanh trên trang đã bỏ: thêm khoản chi qua nút + ở thanh dưới */
var L=el('div');p1.appendChild(L);
var TT=el('div','tt');p3.insertBefore(TT,p3.firstChild);
var bh=el('div','bkh');bh.appendChild(el('h3',null,'Chi tiêu theo'));
var bseg=el('div','segc bsg');var bb=[];
[['day','Ngày'],['cat','Nhóm']].forEach(function(x){var b=el('button',null,x[1]);b.type='button';b.addEventListener('click',function(){S.view=x[0];render()});bb.push([x[0],b]);bseg.appendChild(b)});
var TTx=el('div','tot top');p2.appendChild(TTx);
bh.appendChild(bseg);p2.appendChild(bh);
var BK=el('div','bk');p2.appendChild(BK);
var CH=el('div','chs');p2.appendChild(CH);
p3.appendChild(el('h3',null,'Mỗi người'));
var P=el('div');p3.appendChild(P);
p3.appendChild(el('h3',null,'Cách thanh toán gọn nhất'));
var T=el('div');p3.appendChild(T);
p3.appendChild(el('h3',null,'Xếp hạng chi tiêu mỗi người'));
var PS=el('div','pst2');p3.appendChild(PS);
p3.appendChild(el('p','sp-fn','Chia đều cho những người được chọn ở mỗi khoản. Khoản bằng baht được quy đổi sang đồng theo tỉ giá ở trên.'));
root.appendChild(box);
/* thanh tab dính đầu trang: cuộn xuống thì ẩn, kéo ngược lên thì hiện */
(function(){
  segc.classList.add('segs');
  var vw=document.getElementById('views');if(!vw)return;
  var last=vw.scrollTop,acc=0;
  vw.addEventListener('scroll',function(){
    var cur=vw.scrollTop,d=cur-last;last=cur;
    if(window.__segSkip){window.__segSkip=0;acc=0;segc.classList.remove('segh');return}
    if(d*acc<0)acc=0;acc+=d;
    var stuck=segc.getBoundingClientRect().top-vw.getBoundingClientRect().top<=14;
    if(!stuck||cur<=0||acc<-10){segc.classList.remove('segh');if(acc<-10)acc=0}
    else if(acc>12)segc.classList.add('segh');
  },{passive:true});
})();
showPane(0);updFab();

function err(m){er.textContent=m||''}
function resetForm(){
  fd.value='';fa.value='';fc.value='VND';syncFx();fdt.value=defDate();paintD();S.sel=DEFSEL.slice();paintChips();S.cat='an';paintCats();S.rcs=[];paintRc();
  S.edit=null;ft.textContent='Thêm khoản chi';add.textContent='Lưu';dx.hidden=true;err('');rs.textContent='';render();
}
function loadEdit(e){
  fd.value=e.desc||'';fa.value=e.amt;fc.value=e.cur==='THB'?'THB':'VND';syncFx();fp.value=e.pay;fdt.value=dOf(e)||defDate();paintD();
  S.sel=ownOf(e);paintChips();S.cat=catOf(e);paintCats();
  S.rcs=imgsOf(e);paintRc();rs.textContent='';err('');
  S.edit=e.id;ft.textContent='Sửa khoản chi';add.textContent='Lưu';dx.hidden=false;
  openSheet();render();
}
cn.addEventListener('click',closeSheet);
function setMode(m){
  S.mode=m;
  st.textContent=m==='db'?'':m==='local'?'Chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…';
  st.hidden=m==='db';
  add.setAttribute('aria-disabled',m==='wait'?'true':'false');
}
setMode('wait');

function addExp(){
  if(S.mode==='wait'){err('Đang kết nối, đợi vài giây.');return}
  var d=fd.value.trim(),a=parseFloat(fa.value);
  if(!d){err('Nhập nội dung khoản chi.');return}
  if(!(a>0)){err('Nhập số tiền lớn hơn 0.');return}
  if(!okDate(fdt.value)){err('Chọn ngày chi.');return}
  if(!S.sel.length){err('Chọn ít nhất 1 người cùng chia.');return}
  if(upBusy){err('Ảnh đang tải, đợi vài giây.');return}
  err('');
  var old=S.edit?S.exp.filter(function(x){return x.id===S.edit})[0]:null;
  var e={id:old?old.id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),desc:d,amt:a,cur:fc.value,date:fdt.value,cat:S.cat,pay:+fp.value,own:S.sel.slice(),t:old?(old.t||Date.now()):Date.now(),imgs:S.rcs.slice()};
  if(old)mdrop(imgsOf(old).filter(function(x){return e.imgs.indexOf(x)<0}),'chitieu');
  if(old){S.exp=S.exp.map(function(x){return x.id===e.id?e:x})}else S.exp.push(e);
  if(S.db){
    try{S.db.collection('expenses').doc(e.id).set(e).catch(function(){err('Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.')})}
    catch(x){err('Không lưu được.')}
  }else lsSet();
  resetForm();sh.hidden=true;showPane(0);
}
add.addEventListener('click',addExp);
[fd,fa].forEach(function(i){i.addEventListener('keydown',function(ev){if(ev.key==='Enter')addExp()})});

function mdrop(ids,from,pg){return window.BKKMedia&&window.BKKMedia.dropFrom?window.BKKMedia.dropFrom(ids,from,pg):function(){}}
function askDelExp(id,after){
  var e=S.exp.filter(function(x){return x.id===id})[0];if(!e)return;
  var snap=JSON.parse(JSON.stringify(e));
  BKKUX.del({title:'Xoá khoản chi?',text:e.desc+' · '+vnd(e.amt),done:'Đã xoá khoản chi.',run:function(){
    delExp(id);if(after)after();var rs=mdrop(imgsOf(snap),'chitieu');
    return function(){
      rs();S.exp.push(snap);
      if(S.db){try{S.db.collection('expenses').doc(snap.id).set(snap).catch(function(){err('Không khôi phục được.')})}catch(x){}}else lsSet();
      render();
    };
  }});
}
function delExp(id){
  if(S.edit===id)resetForm();
  S.exp=S.exp.filter(function(e){return e.id!==id});
  if(S.db){try{S.db.collection('expenses').doc(id).delete().catch(function(){err('Không xoá được.')})}catch(x){}}
  else lsSet();
  render();
}

ri.addEventListener('change',function(){
  var v=parseFloat(ri.value);if(!(v>0)){ri.value=S.rate;return}
  S.rate=v;
  if(S.db){try{S.db.doc('settings/rate').set({v:v}).catch(function(){err('Không lưu được tỉ giá.')})}catch(x){}}
  else lsSet();
  render();
});

var ICPEN='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
var exOpen=null,lastSwX=0;
function wireSwipe(r,e){
  var sx=0,sy=0,sw=false,pid=null,open=false,dx=0,W=88;
  function close(){open=false;r.style.transform=''}
  function click(){
    if(Date.now()-lastSwX<350)return;
    if(open){close();exOpen=null;return}
    if(exOpen){exOpen();exOpen=null}
    openDetail(e);
  }
  r.addEventListener('click',click);
  r.addEventListener('keydown',function(ev){if(ev.target!==r)return;if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();openDetail(e)}});
  r.addEventListener('pointerdown',function(ev){
    if(ev.target.closest('.pen,.th')||(ev.pointerType==='mouse'&&ev.button!==0))return;
    sx=ev.clientX;sy=ev.clientY;sw=false;pid=ev.pointerId;
  });
  r.addEventListener('pointermove',function(ev){
    if(ev.pointerId!==pid)return;
    var mx=ev.clientX-sx,my=ev.clientY-sy;
    if(!sw){
      if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.5&&(mx<0||open)){
        sw=true;try{r.setPointerCapture(pid)}catch(x){}
        r.classList.add('swa');if(exOpen&&exOpen!==close)exOpen();
      }else return;
    }
    dx=Math.max(-W,Math.min(0,(open?-W:0)+mx));r.style.transform='translateX('+dx+'px)';
  });
  function endSw(){
    if(pid===null)return;pid=null;
    if(!sw)return;sw=false;lastSwX=Date.now();
    r.classList.remove('swa');
    open=dx<-W/2;r.style.transform=open?'translateX(-'+W+'px)':'';
    exOpen=open?close:(exOpen===close?null:exOpen);
  }
  r.addEventListener('pointerup',endSw);r.addEventListener('pointercancel',endSw);
}
var NS='http://www.w3.org/2000/svg',PAL=['#7c5cbf','#14a38b','#b8643f','#d9a441','#46557a','#a0587c','#8aa05a','#5f8fa8','#c9783c','#9a8f7a','#b5aa94'];
function sv(t,at,tx){var e=document.createElementNS(NS,t);for(var k in at)e.setAttribute(k,at[k]);if(tx!=null)e.textContent=tx;return e}
function fmtM(v){return v>=1e6?(Math.round(v/1e5)/10).toString().replace('.',',')+'tr':v>=1e3?Math.round(v/1e3)+'k':String(Math.round(v))}
/* chạm hạng mục ở biểu đồ tròn: chuyển sang xem theo Nhóm, bung hạng mục đó để bấm xem chi tiết từng khoản */
function goCat(k){
  S.view='cat';S.xo={};S.xo['c'+k]=true;render();
  var row=BK.querySelector('.bki[data-id="c'+k+'"]'),vs=document.getElementById('views');
  if(row&&vs){var y=row.getBoundingClientRect().top-vs.getBoundingClientRect().top+vs.scrollTop-84;window.__segSkip=1;vs.scrollTo({top:Math.max(0,y),behavior:'smooth'});setTimeout(function(){window.__segSkip=0},900)}
}
function drawCharts(byD,byC,tot){
  if(!(tot>0))return;
  var days=Object.keys(byD).sort();
  CH.appendChild(el('h3',null,'Chi tiêu theo ngày'));
  var W=340,H=190,pl=6,pr=6,pt=22,pb=26,n=days.length,mx=0;
  days.forEach(function(k){if(byD[k]>mx)mx=byD[k]});
  var bw=Math.min(44,(W-pl-pr)/n*0.6),gap=(W-pl-pr)/n;
  var s1=sv('svg',{viewBox:'0 0 '+W+' '+H,width:'100%',role:'img','aria-label':'Biểu đồ cột chi tiêu theo ngày'});
  s1.setAttribute('class','chart');
  s1.appendChild(sv('line',{x1:pl,x2:W-pr,y1:H-pb,y2:H-pb,stroke:'var(--line)','stroke-width':1}));
  days.forEach(function(k,i){
    var h=Math.max(2,byD[k]/mx*(H-pb-pt)),x=pl+gap*i+(gap-bw)/2,y=H-pb-h;
    s1.appendChild(sv('rect',{x:x,y:y,width:bw,height:h,rx:5,fill:'var(--bkk)'}));
    s1.appendChild(sv('text',{x:x+bw/2,y:y-6,'text-anchor':'middle','font-size':10,'font-weight':600,fill:'var(--ink)'},fmtM(byD[k])));
    s1.appendChild(sv('text',{x:x+bw/2,y:H-pb+15,'text-anchor':'middle','font-size':10,fill:'var(--mut)'},k==='-'?'?':k.slice(8,10)+'/'+k.slice(5,7)));
  });
  CH.appendChild(s1);

  var cats=Object.keys(byC).map(function(k){return {k:k,v:byC[k]}}).sort(function(a,b){return b.v-a.v});
  CH.appendChild(el('h3',null,'Tỉ trọng theo hạng mục'));
  var wrap=el('div','donut'),R=62,C=2*Math.PI*R,off=0;
  var s2=sv('svg',{viewBox:'0 0 180 180',width:'180',height:'180',role:'img','aria-label':'Biểu đồ tròn chi tiêu theo hạng mục'});
  s2.appendChild(sv('circle',{cx:90,cy:90,r:R,fill:'none',stroke:'var(--bg)','stroke-width':28}));
  cats.forEach(function(c,i){
    var len=c.v/tot*C;
    var sl=sv('circle',{cx:90,cy:90,r:R,fill:'none',stroke:PAL[i%PAL.length],'stroke-width':28,'stroke-dasharray':Math.max(0,len-(cats.length>1?1.5:0))+' '+C,'stroke-dashoffset':-off,transform:'rotate(-90 90 90)'});
    sl.style.cursor='pointer';sl.addEventListener('click',function(){goCat(c.k)});s2.appendChild(sl);
    off+=len;
  });
  s2.appendChild(sv('text',{x:90,y:86,'text-anchor':'middle','font-size':11,fill:'var(--mut)'},'Tổng chi'));
  s2.appendChild(sv('text',{x:90,y:106,'text-anchor':'middle','font-size':18,'font-weight':700,fill:'var(--ink)'},fmtM(tot)));
  wrap.appendChild(s2);CH.appendChild(wrap);
  var lg=el('div','lgd');
  cats.forEach(function(c,i){
    var r=el('div','lgr'),d=el('i');d.style.background=PAL[i%PAL.length];
    var nm=el('span','lgn');nm.appendChild(d);nm.appendChild(document.createTextNode(CM[c.k].n));
    var rt=el('span','lgv');rt.appendChild(document.createTextNode(vnd(c.v)));rt.appendChild(el('em',null,Math.round(c.v/tot*100)+'%'));
    r.appendChild(nm);r.appendChild(rt);lg.appendChild(r);
    r.classList.add('lgc');r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-label','Xem chi tiết '+CM[c.k].n);
    r.addEventListener('click',function(){goCat(c.k)});r.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();goCat(c.k)}});
  });
  CH.appendChild(lg);
}
function render(){updHint();if(window.__cvPaint)window.__cvPaint();
  L.textContent='';P.textContent='';T.textContent='';BK.textContent='';PS.textContent='';CH.textContent='';
  var ex=S.exp.slice().sort(function(a,b){var da=dOf(a),db=dOf(b);if(!da!==!db)return da?-1:1;return db.localeCompare(da)||(b.t||0)-(a.t||0)});
  var dsum={},grp=null,gk=null;ex.forEach(function(e){var v=toV(e);if(v>0&&ownOf(e).length&&payOk(e)){var k=dOf(e)||'-';dsum[k]=(dsum[k]||0)+v}});
  var paid=M.map(function(){return 0}),owe=M.map(function(){return 0}),tot=0,cntOk=0,byC={},byD={};
  if(!ex.length)L.appendChild(el('div','none','Chưa có khoản chi nào.'));
  ex.forEach(function(e){
    var v=toV(e);if(!(v>0))return;
    var o=ownOf(e);
    if(!o.length||!payOk(e))return;
    cntOk++;tot+=v;byC[catOf(e)]=(byC[catOf(e)]||0)+v;var dk=dOf(e)||'-';byD[dk]=(byD[dk]||0)+v;paid[e.pay]+=v;o.forEach(function(i){owe[i]+=v/o.length});
    var r=el('div','ex'+(S.edit===e.id?' editing':''));
    var ti0=el('span','exi');ti0.appendChild(ci(CM[catOf(e)].i,20));r.appendChild(ti0);var tb=el('b',null,e.desc);r.appendChild(tb);
    var am=el('div','amt',fmt(e.amt,e.cur));
    if(e.cur==='THB'){am.appendChild(document.createElement('br'));var s=el('span','meta','≈ '+vnd(v));am.appendChild(s)}
    r.appendChild(am);
    var m=el('div','meta');m.appendChild(av(e.pay));m.appendChild(document.createTextNode(M[e.pay]+' trả · chia '));
    o.forEach(function(i){m.appendChild(av(i))});
    imgsOf(e).forEach(function(id,k){
      var th=el('button','th');th.type='button';th.setAttribute('aria-label','Xem hoá đơn '+(k+1));
      var ti=el('img');ti.src=blobUrl(id,240);ti.alt='';ti.loading='lazy';ti.decoding='async';th.appendChild(ti);
      th.addEventListener('click',function(ev){ev.stopPropagation();showImg(id)});m.appendChild(th);
    });
    r.appendChild(m);
    var pe=el('button','pen');pe.type='button';pe.setAttribute('aria-label','Sửa '+e.desc);pe.innerHTML=ICPEN;
    pe.addEventListener('click',function(ev){ev.stopPropagation();loadEdit(e)});
    pe.addEventListener('pointerdown',function(ev){ev.stopPropagation()});
    r.insertBefore(pe,r.children[2]||null);
    var dv0=dOf(e),dd=!!dv0;
    r.appendChild(el('div','dt2'+(dd?'':' nd'),dd?dv0.slice(8,10)+'/'+dv0.slice(5,7)+'/'+dv0.slice(2,4):'Chưa có ngày'));
    r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-label','Xem chi tiết: '+e.desc);
    var wx=el('div','exw'),sb=el('button','exsw','Xoá');sb.type='button';sb.setAttribute('aria-label','Xoá '+e.desc);
    sb.addEventListener('click',function(){if(exOpen){exOpen();exOpen=null}askDelExp(e.id)});
    wx.appendChild(sb);wx.appendChild(r);
    wireSwipe(r,e);
    var k0=dOf(e)||'-';
    if(!grp||gk!==k0){gk=k0;grp=el('section','tlg');var gh=el('div','tlh');gh.appendChild(el('span','tld'));var gt=el('span','tlt');
      if(k0==='-'){gt.textContent='Chưa có ngày'}else{var dp=k0.split('-'),dw=new Date(+dp[0],+dp[1]-1,+dp[2]),WD=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'],td=new Date(),tk=td.getFullYear()+'-'+('0'+(td.getMonth()+1)).slice(-2)+'-'+('0'+td.getDate()).slice(-2),yd=new Date(td.getTime()-864e5),yk=yd.getFullYear()+'-'+('0'+(yd.getMonth()+1)).slice(-2)+'-'+('0'+yd.getDate()).slice(-2);
        gt.textContent=(k0===tk?'Hôm nay':k0===yk?'Hôm qua':WD[dw.getDay()])+' · '+dp[2]+'/'+dp[1]+'/'+dp[0]}
      gh.appendChild(gt);gh.appendChild(el('span','tls',vnd(dsum[k0]||0)));grp.appendChild(gh);L.appendChild(grp)}
    grp.appendChild(wx);
  });
  TT.textContent='';TT.appendChild(el('span','l','Tổng chi cả nhóm'));TT.appendChild(el('b',null,vnd(tot)));
  hOwe=owe;hPaid=paid;showWho();
  hv.textContent=vnd(tot);hs.textContent=cntOk?'':'Chưa có khoản chi nào';hs.hidden=!!cntOk;
  if(tot>0){var t=el('div','tot top');t.appendChild(el('span',null,'Tổng chi'));t.appendChild(el('span',null,vnd(tot)));L.insertBefore(t,L.firstChild)}

  TTx.textContent='';TTx.appendChild(el('span',null,'Tổng chi · '+cntOk+' khoản'));TTx.appendChild(el('span',null,vnd(tot)));
  bb.forEach(function(x){var on=x[0]===S.view;x[1].className=on?'on':'';x[1].setAttribute('aria-pressed',on)});
  var rows=[];
  var vl=ex.filter(function(e){var o=ownOf(e);return toV(e)>0&&o.length&&payOk(e)});
  if(S.view==='cat'){
    Object.keys(byC).forEach(function(k){rows.push({id:'c'+k,k:CM[k].i,n:CM[k].n,v:byC[k],it:vl.filter(function(e){return catOf(e)===k})})});
    rows.sort(function(a,b){return b.v-a.v});
  }else{
    Object.keys(byD).sort().forEach(function(k){rows.push({id:'d'+k,k:'',n:k==='-'?'Chưa có ngày':k.slice(8,10)+'/'+k.slice(5,7)+'/'+k.slice(2,4),v:byD[k],it:vl.filter(function(e){return (dOf(e)||'-')===k})})});
  }
  var mx=0;rows.forEach(function(r){if(r.v>mx)mx=r.v});
  if(!rows.length)BK.appendChild(el('div','none','Chưa có khoản chi nào.'));
  rows.forEach(function(r){
    var w=el('div','bki'),h=el('div','bkt'),l=el('span','bkl');w.setAttribute('data-id',r.id);
    var open=!!S.xo[r.id];
    var tg=el('button','bkx');tg.type='button';tg.setAttribute('aria-expanded',open);tg.setAttribute('aria-label',(open?'Thu gọn ':'Xem chi tiết ')+r.n);
    tg.innerHTML=icoSvg(open?'minus':'plus',16);
    var tgl=function(){S.xo[r.id]=!S.xo[r.id];render()};
    tg.addEventListener('click',function(ev){ev.stopPropagation();tgl()});
    l.appendChild(tg);
    if(r.k)l.appendChild(ci(r.k,16));l.appendChild(document.createTextNode(r.n));
    h.appendChild(l);var rt=el('span','bkv');rt.appendChild(document.createTextNode(vnd(r.v)));rt.appendChild(el('em',null,Math.round(r.v/tot*100)+'%'));h.appendChild(rt);
    var tr0=el('div','bkb'),fl=el('i');fl.style.width=Math.max(2,r.v/mx*100)+'%';tr0.appendChild(fl);
    w.appendChild(h);w.appendChild(tr0);
    h.classList.add('bkc');tr0.classList.add('bkc');h.addEventListener('click',tgl);tr0.addEventListener('click',tgl);
    if(open){
      var sub=el('div','bks');
      r.it.forEach(function(e){
        var q=el('button','bsr');q.type='button';
        var nm=el('span','bsn');
        if(S.view==='day')nm.appendChild(ci(CM[catOf(e)].i,15));
        var tt=el('span','bst');tt.appendChild(el('span',null,e.desc));
        if(S.view==='cat'){var dd=dOf(e);if(dd)tt.appendChild(el('small',null,dd.slice(8,10)+'/'+dd.slice(5,7)+'/'+dd.slice(2,4)))}
        nm.appendChild(tt);
        q.appendChild(nm);q.appendChild(el('span','bsa',vnd(toV(e))));
        q.addEventListener('click',function(){openDetail(e)});
        sub.appendChild(q);
      });
      w.appendChild(sub);
    }
    BK.appendChild(w);
  });

  drawCharts(byD,byC,tot);

  var bal=[];
  M.forEach(function(n,i){
    var b=paid[i]-owe[i];bal.push(b);
    var r=el('div','pp');r.appendChild(av(i));r.appendChild(el('div','nm',n));
    var c=el('div','bal '+(b>0.5?'pos':b<-0.5?'neg':'zero'),b>0.5?'+'+vnd(b)+' nhận':b<-0.5?'−'+vnd(-b)+' trả':'Hết nợ');
    r.appendChild(el('div','dt','Đã trả '+vnd(paid[i])+' · Phần chia '+vnd(owe[i])));
    r.appendChild(c);P.appendChild(r);
  });

  var mxo=0,sumo=0;owe.forEach(function(v){sumo+=v;if(v>mxo)mxo=v});
  M.map(function(n,i){return i}).sort(function(x,y){return owe[y]-owe[x]||x-y}).forEach(function(i,k){
    var w=el('div','bki'),h=el('div','bkt'),l=el('span','bkl');
    l.appendChild(el('span','rk',String(k+1)));l.appendChild(av(i));l.appendChild(document.createTextNode(M[i]));
    var rt=el('span','bkv');rt.appendChild(document.createTextNode(vnd(owe[i])));
    h.appendChild(l);h.appendChild(rt);
    var tr1=el('div','bkb'),fl=el('i');fl.style.width=mxo>0?Math.max(owe[i]>0?2:0,owe[i]/mxo*100)+'%':'0%';tr1.appendChild(fl);
    w.appendChild(h);w.appendChild(tr1);PS.appendChild(w);
  });
  var ts=el('div','tot top ptot');ts.appendChild(el('span',null,'Tổng chi cả nhóm'));ts.appendChild(el('span',null,vnd(sumo)));PS.appendChild(ts);

  var cr=[],dr=[],tr=[];
  bal.forEach(function(b,i){if(b>0.5)cr.push({i:i,v:b});else if(b<-0.5)dr.push({i:i,v:-b})});
  var desc=function(a,b){return b.v-a.v};cr.sort(desc);dr.sort(desc);
  var a=0,b=0;
  while(a<cr.length&&b<dr.length){
    var x=Math.min(cr[a].v,dr[b].v);tr.push([dr[b].i,cr[a].i,x]);
    cr[a].v-=x;dr[b].v-=x;if(cr[a].v<0.5)a++;if(dr[b].v<0.5)b++;
  }
  hTr=tr;showWho();
  if(!tr.length)T.appendChild(el('div','none',ex.length?'Không ai nợ ai.':'Thêm khoản chi để xem ai chuyển cho ai.'));
  tr.forEach(function(q){
    var r=el('div','tr');r.appendChild(av(q[0]));r.appendChild(el('span',null,M[q[0]]));
    r.appendChild(el('span',null,'chuyển cho'));r.appendChild(av(q[1]));r.appendChild(el('span',null,M[q[1]]));
    r.appendChild(el('span','a',vnd(q[2])));T.appendChild(r);
  });
}

lsGet();ri.value=S.rate;render();

(async function(){
  try{if(window.claude&&window.claude.use)AS=await window.claude.use('assets')}catch(e){}
  if(AS){rw.hidden=false;qcam.hidden=false}
})();

var done=false;
setTimeout(function(){if(!done&&S.mode==='wait'){S.exp=[];lsGet();ri.value=S.rate;setMode('local');render()}},8000);
(async function(){
  var db=null;
  try{if(window.claude&&window.claude.use)db=await window.claude.use('db')}catch(e){}
  done=true;
  if(!db){if(S.mode==='wait'){setMode('local')}render();return}
  S.db=db;S.exp=[];setMode('db');render();
  try{
    db.collection('expenses').onSnapshot(function(snap){
      S.exp=snap.docs.map(function(x){var o=x.data();return Object.assign({},o,{id:o.id||x.id})});render();
    });
    db.doc('settings/cats').onSnapshot(function(s){
      if(s.exists){XC=okXc(s.data().list);try{localStorage.setItem('bkk-xcats',JSON.stringify(XC))}catch(e){}rebuildCats();buildCats();paintCats();render()}
    });
    db.doc('settings/rate').onSnapshot(function(s){
      if(s.exists){var v=s.data().v;if(v>0){S.rate=v;ri.value=v;render()}}
    });
  }catch(e){setMode('local')}
})();
})();
;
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

var DEFTY=[{id:'cafe',n:'Cafe & Sống ảo',c:'#c2762b'},{id:'nite',n:'Tụ điểm & Bar',c:'#7b4fd6'},{id:'food',n:'Ăn uống',c:'#e0a526'},{id:'shop',n:'Shopping',c:'#d6457a'},{id:'mv',n:'Di chuyển',c:'#b0301a'},{id:'tour',n:'Tham quan',c:'#2f8f6b'},{id:'fun',n:'Giải trí',c:'#2e7fd0'}];
function okCol(c){return typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)}
function getTypes(){
  var l=ov.types&&Array.isArray(ov.types.list)?ov.types.list.filter(function(x){return x&&typeof x.id==='string'&&/^[a-z0-9]{1,12}$/.test(x.id)&&typeof x.n==='string'&&okCol(x.c)}):null;
  if(!l)return DEFTY;
  var nm=function(x){return x.n.trim().toLowerCase()},seen={},out=[];tyAlias={};
  l.forEach(function(x){var k=nm(x);if(seen[k]){tyAlias[x.id]=seen[k]}else{seen[k]=x.id;out.push(x)}});
  if(ov.types.v!==2)DEFTY.slice(-2).forEach(function(d){var k=nm(d);if(seen[k])tyAlias[d.id]=seen[k];else if(!out.some(function(x){return x.id===d.id})){seen[k]=d.id;out.push(d)}});
  return out}
var tyAlias={};
function canonTy(id){getTypes();return tyAlias[id]||id}
function typeInfo(id){if(!id)return null;id=canonTy(id);var l=getTypes();for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null}
var TMAP={move:'mv',bar:'nite'};
function typeOf(o,b){if(o&&typeof o.type==='string')return canonTy(o.type);var m=b&&b[4]&&b[4].t;return m?canonTy(TMAP[m]||m):''}
var BADGE={hot:'🔥 Hot Spot',photo:'📸 Sống ảo',cafe:'☕ Cafe Hopping',night:'🌙 Nightlife'};
function pu(id,w){return String(id).indexOf('st_')===0?'img/places/'+String(id).slice(3)+'.webp':blobUrl(id,w)}
function itemsFor(d){
  var out=[];
  Object.keys(D).forEach(function(od){
    (D[od].items||[]).forEach(function(b,k){
      var id='p'+od+'-'+k,o=ov[id]||{};if(o.del)return;
      var day=o.day!=null?+o.day:+od;if(day!==+d)return;
      var sp=splitIc(o.text!=null?o.text:b[2]);out.push({id:id,day:day,base:true,meta:b[4]||null,type:typeOf(o,b),ic:sp[0]||(o.text!=null?splitIc(b[2])[0]:''),lbl:o.lbl!=null?o.lbl:b[0],text:stripEmo(sp[1]),note:o.note!=null?o.note:(b[3]||''),tiktok:o.tiktok||'',gmaps:o.gmaps||'',photos:Array.isArray(o.photos)?o.photos:[],pm:(o.pm&&typeof o.pm==='object')?o.pm:{},area:(typeof o.area==='string'&&o.area)?o.area:((b[4]&&b[4].a)||''),cn:(b[4]&&b[4].n)||0,img:o.nodef?'':((b[4]&&b[4].i)||''),tag:(b[4]&&b[4].g)||'',ord:k,pos:o.pos,done:!!o.done});
    });
  });
  Object.keys(ov).forEach(function(id){
    var o=ov[id];if(id.charAt(0)!=='n'||!o||+o.day!==+d||o.del)return;
    var sp2=splitIc(o.text||'');out.push({id:id,day:d,base:false,type:typeOf(o,null),ic:sp2[0],lbl:o.lbl||'',text:stripEmo(sp2[1]),note:o.note||'',tiktok:o.tiktok||'',gmaps:o.gmaps||'',photos:Array.isArray(o.photos)?o.photos:[],pm:(o.pm&&typeof o.pm==='object')?o.pm:{},area:typeof o.area==='string'?o.area:'',ord:1000+(o.t||0)/1e13,pos:o.pos,done:!!o.done});
  });
  out.forEach(function(x){x.p=(typeof x.pos==='number')?x.pos:key(x.lbl)*1000+x.ord});
  out.sort(function(a,b){return a.p-b.p||a.ord-b.ord});
  return out;
}

/* status line + day boxes */
var daysEl=document.getElementById('days');
var pst=el('p','pst','Đang kết nối…');
if(daysEl)daysEl.parentNode.insertBefore(pst,daysEl);
function setStatus(m){pst.textContent=m==='db'?'':m==='local'?'Mục đi chơi chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…';pst.hidden=!pst.textContent}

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
    var tyN=typeInfo(it.type);
    if(tyN){w.dataset.ty=tyN.id;var tg0=el('span','ty',tyN.n);tg0.style.setProperty('--k',tyN.c);t.appendChild(tg0)}
    var mt=it.meta;
    if(mt){
      if(mt.h&&mt.h.length){var bg=el('span','bdg');mt.h.forEach(function(k){var B=BADGE[k];if(B)bg.appendChild(el('span','bd '+k,B))});if(bg.childNodes.length)t.appendChild(bg)}
      if(mt.q&&mt.q.length){var mp=el('span','mps');mt.q.forEach(function(q){
        var a=el('a','mp');a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q[1]);a.target='_blank';a.rel='noopener noreferrer';
        a.innerHTML=ic('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',14)+'<span></span>';a.lastChild.textContent=mt.q.length>1?q[0]:'Mở GMaps';a.setAttribute('aria-label','Mở GMaps: '+q[0]);
        ['click','pointerdown'].forEach(function(e){a.addEventListener(e,function(ev){ev.stopPropagation()})});mp.appendChild(a)});t.appendChild(mp)}
    }
    if(okUrl(it.gmaps)){
      var mp2=t.querySelector('.mps');if(!mp2){mp2=el('span','mps');t.appendChild(mp2)}
      var ga=el('a','mp');ga.href=it.gmaps;ga.target='_blank';ga.rel='noopener noreferrer';
      ga.innerHTML=ic('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',14)+'<span>Mở GMaps</span>';ga.setAttribute('aria-label','Mở GMaps: '+it.text);
      ['click','pointerdown'].forEach(function(e){ga.addEventListener(e,function(ev){ev.stopPropagation()})});
      mp2.textContent='';mp2.appendChild(ga);   /* link tự nhập thay các gợi ý mặc định */
    }
    var px=el('span','px');
    if(okUrl(it.tiktok)){
      var a=el('a','tk');a.href=it.tiktok;a.target='_blank';a.rel='noopener noreferrer';
      a.innerHTML=IC.tk+'<span>TikTok</span>';
      a.addEventListener('click',function(ev){ev.stopPropagation()});px.appendChild(a);
    }
    var ph=it.photos.filter(okId);
    if(px.childNodes.length)t.appendChild(px);
    var gr=el('button','grip');gr.type='button';gr.setAttribute('aria-label','Kéo để di chuyển mục (hoặc dùng phím mũi tên lên xuống)');gr.innerHTML=IC.grip;
    var ck=el('button','pck'+(it.done?' on':''));ck.type='button';ck.setAttribute('aria-pressed',it.done?'true':'false');ck.setAttribute('aria-label',(it.done?'Bỏ đánh dấu xong: ':'Đánh dấu đã xong: ')+it.text);
    ck.innerHTML=ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>',16);
    ck.addEventListener('click',function(ev){ev.stopPropagation();toggleDone(it)});
    ck.addEventListener('pointerdown',function(ev){ev.stopPropagation()});
    if(it.done)w.classList.add('dn');
    var pa=el('div','pacts');pa.appendChild(gr);
    var pbr=el('div','pbar');
    ph.slice(0,3).forEach(function(id,k){
      var im=el('img','pth');im.src=blobUrl(id,200);im.alt='Ảnh '+(k+1)+' của mục';im.loading='lazy';im.decoding='async';
      ['pointerdown','keydown'].forEach(function(e){im.addEventListener(e,function(ev){ev.stopPropagation()})});
      im.addEventListener('click',function(ev){ev.stopPropagation();lbi.src=blobUrl(id);lb.hidden=false});
      pbr.appendChild(im)});
    if(ph.length>3)pbr.appendChild(el('span','pmore','+'+(ph.length-3)));
    if(AS){
      var qa=el('button','qadd');qa.type='button';qa.setAttribute('aria-label','Thêm ảnh kỉ niệm cho mục: '+it.text);qa.title='Thêm ảnh';qa.innerHTML=IC.cam;
      ['click','pointerdown','keydown'].forEach(function(e){qa.addEventListener(e,function(ev){ev.stopPropagation()})});
      qa.addEventListener('click',function(){quickMenu(qa,it)});
      pbr.appendChild(qa);
    }
    r.appendChild(ck);r.appendChild(t);r.appendChild(pa);if(pbr.childNodes.length)r.appendChild(pbr);
    var tt=el('div','tlt');tt.appendChild(sl);
    var rl=el('div','tlr');
    w.style.setProperty('--dot',tyN?tyN.c:'var(--bkk)');
    var cw=el('div','cw');
    wire(it,i,its.length,w,r,gr);
    cw.appendChild(sb);cw.appendChild(r);w.appendChild(tt);w.appendChild(rl);w.appendChild(cw);L.appendChild(w);
  });
}
function shortOf(it){
  var s=it.meta&&it.meta.s;if(!s)s=it.text.split(/\s+/).slice(0,3).map(function(w){return w.length>9?w.slice(0,8)+'…':w}).join(' ');
  return s.replace(/→/g,'→\u200B');
}
function paintHome(){
  var lg=document.querySelector('.legend');
  if(lg){lg.textContent='';getTypes().forEach(function(x){var s=el('span'),i=el('i');i.style.background=x.c;s.appendChild(i);s.appendChild(document.createTextNode(x.n));lg.appendChild(s)})}
  [].forEach.call(document.querySelectorAll('.cell.on[data-d]'),function(c){
    var d=+c.dataset.d,its=itemsFor(d);if(!its.length)return;
    [].forEach.call(c.querySelectorAll('.chip'),function(x){x.remove()});
    its.slice(0,4).forEach(function(it){
      var s=el('span','chip'),ti=typeInfo(it.type);if(ti)s.style.setProperty('--k',ti.c);
      var nm=shortOf(it);
      s.innerHTML=(it.ic&&window.icoSvg?window.icoSvg(it.ic,12)+' ':'')+'<span></span>';s.lastChild.textContent=nm;
      s.title=it.text;c.appendChild(s)});
  });
}
function renderAll(){Object.keys(boxes).forEach(renderDay);try{renderPlaces()}catch(e){}if(typeof planner==='function')planner();try{paintHome()}catch(e){}try{document.dispatchEvent(new Event('bkk-plan'))}catch(e){}}


/* ---------- xem theo Địa điểm: cùng dữ liệu với Timeline (mọi sửa ở một bên hiện ở bên kia) ---------- */
var plc=el('div','plc');plc.id='places';
if(daysEl&&daysEl.parentNode)daysEl.parentNode.insertBefore(plc,daysEl.nextSibling);
var SHD={'Thứ Hai':'T2','Thứ Ba':'T3','Thứ Tư':'T4','Thứ Năm':'T5','Thứ Sáu':'T6','Thứ Bảy':'T7','Chủ Nhật':'CN'};
function mapLinks(it){
  var L=[];
  if(it.meta&&it.meta.q)it.meta.q.forEach(function(q){L.push({n:q[0],u:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q[1])})});
  if(okUrl(it.gmaps))L.push({n:'Mở Google Maps',u:it.gmaps});
  return L;
}
function placeCard(it){
  var c=el('article','plcd'+(it.done?' done':''));
  c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label','Sửa mục: '+(it.text||'(chưa đặt tên)'));
  var pic=el('div','plp'),ph=it.photos.filter(okId);
  if(ph.length>1){
    pic.classList.add('multi');
    var car=el('div','plcar');car.setAttribute('aria-label','Ảnh của địa điểm, vuốt để xem');
    ph.forEach(function(id,k){var im=el('img');im.alt='Ảnh '+(k+1)+'/'+ph.length;im.loading='lazy';im.decoding='async';im.draggable=false;im.src=blobUrl(id,600);if(k===0){var fit=function(){if(im.naturalWidth&&im.naturalHeight)pic.style.aspectRatio=Math.max(.5,Math.min(2,im.naturalWidth/im.naturalHeight)).toFixed(4)};im.addEventListener('load',fit);if(im.complete)fit()}car.appendChild(im)});
    pic.appendChild(car);
    var dots=el('div','pldots');ph.forEach(function(){dots.appendChild(el('i'))});dots.children[0].classList.add('on');pic.appendChild(dots);
    car.addEventListener('scroll',function(){var i=Math.round(car.scrollLeft/(car.clientWidth||1));[].forEach.call(dots.children,function(d,k){d.classList.toggle('on',k===i)})},{passive:true});
    var autoT=null;
    function nextPic(){var i=Math.round(car.scrollLeft/(car.clientWidth||1));car.scrollTo({left:((i+1)%ph.length)*car.clientWidth,behavior:'smooth'})}
    pic.addEventListener('mouseenter',function(){if(autoT)return;autoT=setInterval(nextPic,3000)});
    pic.addEventListener('mouseleave',function(){clearInterval(autoT);autoT=null});
  }
  else if(ph.length){var im=el('img');im.alt='';im.loading='lazy';im.src=blobUrl(ph[0],600);pic.appendChild(im)}
  else if(/^[a-z0-9-]+\.webp$/.test(it.img||'')){var im2=el('img');im2.alt='';im2.loading='lazy';im2.src='img/places/'+it.img;pic.appendChild(im2)}
  else{var pl=el('div','plph');pl.innerHTML=ic('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',34);pic.appendChild(pl)}
  var dw=D[it.day]?SHD[D[it.day].dow]:'';
  pic.appendChild(el('span','plcap',(dw?dw+' ':'')+it.day+'/01'+(it.lbl?' · '+it.lbl:'')));
  if(it.done)pic.appendChild(el('span','pldone','✓'));
  c.appendChild(pic);
  var b=el('div','plb'),tyN=typeInfo(it.type);
  if(tyN||it.tag){var tg=el('span','ty',it.tag||tyN.n);tg.style.setProperty('--k',tyN?tyN.c:'#c2762b');b.appendChild(tg)}
  b.appendChild(el('h3',null,it.text||'(chưa đặt tên)'));
  if(it.note)b.appendChild(el('p',/^⚠/.test(it.note)?'plw':null,it.note));
  var ml=mapLinks(it),f=el('div','plf');
  function ib(cls,href,label,svg){
    var a=el(href?'a':'span','plbtn '+cls);a.setAttribute('aria-label',label);a.title=label;a.innerHTML=ic(svg,18);
    if(href){a.href=href;a.target='_blank';a.rel='noopener noreferrer';['click','pointerdown'].forEach(function(e){a.addEventListener(e,function(ev){ev.stopPropagation()})})}
    else a.setAttribute('aria-disabled','true');
    return a;
  }
  var mu=okUrl(it.gmaps)?it.gmaps:(ml.length?ml[0].u:'');
  f.appendChild(ib('plmap',mu,'Mở Google Maps'+(mu?'':' (chưa có)'),'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'));
  if(okUrl(it.tiktok))f.appendChild(ib('pllnk',it.tiktok,'Mở link','<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 4 5.6 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.6-4-9s1.4-6.4 4-9z"/>'));
  b.appendChild(f);
  c.appendChild(b);
  var open=function(){if(ready)openPop(it.day,it)};
  /* bấm vào ảnh: xem ảnh; bấm chỗ khác trên thẻ: mở chi tiết */
  var vids=ph.length?ph.slice():(/^[a-z0-9-]+\.webp$/.test(it.img||'')?['st_'+it.img.replace(/\.webp$/,'')]:[]);
  pic.addEventListener('click',function(e){
    if(!vids.length||e.target.closest('button,a'))return;
    e.stopPropagation();
    var im=pic.querySelector('.plcar'),i=im?Math.round(im.scrollLeft/(im.clientWidth||1)):0;
    if(window.BKKGallery&&BKKGallery.viewPhotos)BKKGallery.viewPhotos(vids.map(function(id){var m=(it.pm&&it.pm[id])||{};return {id:id,title:m.t||it.text||'',sub:m.s||''}}),i,function(id,w){return pu(id,w)});
  });
  c.addEventListener('click',open);
  c.addEventListener('keydown',function(e){if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open()}});
  return c;
}
var plSel=[],plTy=[],plDay=[],plSt='',plQ='';
function plNorm(x){return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
function plTyOf(it){return it.type&&typeInfo(it.type)?it.type:'none'}
var plShs=[];
function plMenu(title,rows,opt){
  var ov2=el('div','plsh');ov2.hidden=true;
  var bx=el('div','plsb');bx.setAttribute('role','dialog');bx.setAttribute('aria-label',title);
  bx.appendChild(el('h3',null,title));
  var cur=opt.multi?opt.sel.slice():null,btns=[],done=null;
  var sq=null,items=[];
  if(rows.length>=6){var sw=el('label','plq pss'),si=el('input');si.type='search';si.placeholder='Tìm nhanh';si.autocomplete='off';si.setAttribute('aria-label','Tìm trong danh sách');sw.appendChild(si);bx.appendChild(sw);sq=si}
  function apply(){ov2.hidden=true;opt.onApply(opt.multi?cur.slice():null)}
  var allB=null;
  function sync(){btns.forEach(function(x){var on=cur.indexOf(x.v)>=0;x.b.classList.toggle('on',on);x.b.setAttribute('aria-checked',on?'true':'false')});
    if(allB){var vis=btns.filter(function(x){return !x.b.hidden}),n=vis.filter(function(x){return cur.indexOf(x.v)>=0}).length,full=vis.length>0&&n===vis.length;allB.classList.toggle('on',full);allB.classList.toggle('part',n>0&&!full);allB.setAttribute('aria-checked',full?'true':n>0?'mixed':'false')}
    if(done)done.textContent=cur.length?'Xong · '+cur.length+' đã chọn':'Xong'}
  if(opt.multi){
    allB=el('button','plso ck plall');allB.type='button';allB.setAttribute('role','checkbox');
    var ack=el('span','plck');ack.innerHTML=ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>',14);allB.appendChild(ack);
    var atx=el('span','plsx');atx.appendChild(el('b',null,'Chọn tất cả'));allB.appendChild(atx);
    allB.addEventListener('click',function(){
      var vis=btns.filter(function(x){return !x.b.hidden}),allOn=vis.length>0&&vis.every(function(x){return cur.indexOf(x.v)>=0});
      vis.forEach(function(x){var k=cur.indexOf(x.v);if(allOn){if(k>=0)cur.splice(k,1)}else if(k<0)cur.push(x.v)});sync();
    });
    bx.appendChild(allB);
  }
  rows.forEach(function(r){
    if(opt.multi&&r.val==='')return;
    var b=el('button','plso'+(opt.multi?' ck':'')+(!opt.multi&&r.on?' on':''));b.type='button';
    if(opt.multi){b.setAttribute('role','checkbox');var bxs=el('span','plck');bxs.innerHTML=ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>',14);b.appendChild(bxs)}
    var tx=el('span','plsx');tx.appendChild(el('b',null,r.label));if(r.sub)tx.appendChild(el('small',null,r.sub));b.appendChild(tx);b.appendChild(el('i',null,String(r.n)));
    b.addEventListener('click',function(){
      if(!opt.multi){ov2.hidden=true;opt.onApply(r.val);return}
      var k=cur.indexOf(r.val);if(k>=0)cur.splice(k,1);else cur.push(r.val);sync();
    });
    btns.push({v:r.val,b:b});items.push({b:b,t:plNorm(r.label+' '+(r.sub||''))});bx.appendChild(b);
  });
  if(sq)sq.addEventListener('input',function(){var q=plNorm(sq.value.trim());items.forEach(function(x){x.b.hidden=!!q&&x.t.indexOf(q)<0});sync()});
  if(opt.multi){
    var ft=el('div','plft'),clr=el('button','plfc','Xoá chọn');clr.type='button';clr.addEventListener('click',function(){cur=[];sync()});
    done=el('button','plfd','Xong');done.type='button';done.addEventListener('click',apply);
    ft.appendChild(clr);ft.appendChild(done);bx.appendChild(ft);sync();
  }
  ov2.appendChild(bx);
  ov2.addEventListener('click',function(e){if(e.target===ov2){if(opt.multi)apply();else ov2.hidden=true}});
  return ov2;
}
function renderPlaces(){
  if(!pall&&!plc.childNodes.length&&!ready){return}
  plc.textContent='';
  var groups=[],gi={},all=[];
  Object.keys(D).sort(function(a,b){return a-b}).forEach(function(d){
    itemsFor(+d).forEach(function(it){
      if(it.type==='mv'&&!it.area)return;
      var g=(it.area&&it.area.trim())||(D[it.day]&&D[it.day].area)||'Khác';
      if(!(g in gi)){gi[g]=groups.length;groups.push({n:g,k:99,items:[]})}
      groups[gi[g]].items.push(it);all.push(it);if(it.cn&&it.cn<groups[gi[g]].k)groups[gi[g]].k=it.cn;
    });
  });
  groups.sort(function(a,b){return a.k-b.k});
  areaDl.textContent='';groups.forEach(function(g){var o=el('option');o.value=g.n;areaDl.appendChild(o)});
  if(!all.length){plc.appendChild(el('div','empty','Chưa có địa điểm nào. Thêm mục ở Timeline để hiện ở đây.'));return}
  plSel=plSel.filter(function(n){return n in gi});
  var qn=plNorm(plQ.trim());
  function match(it,skip){
    if(skip!=='ty'&&plTy.length&&plTy.indexOf(plTyOf(it))<0)return false;
    if(skip!=='day'&&plDay.length&&plDay.indexOf(String(it.day))<0)return false;
    if(skip!=='st'&&plSt&&(plSt==='done')!==!!it.done)return false;
    if(skip!=='q'&&qn&&plNorm(it.text+' '+it.note+' '+(it.tag||'')+' '+(it.area||'')).indexOf(qn)<0)return false;
    return true;
  }
  function cnt(skip,extra){return all.filter(function(it){return match(it,skip)&&(!extra||extra(it))}).length}
  var any=!!(plTy.length||plDay.length||plSt||qn);
  /* thanh trên: cụm + thêm, rồi hàng bộ lọc */
  var bar=el('div','plbar'),r1=el('div','plrow1'),sb=el('button','plsel');sb.type='button';sb.setAttribute('aria-haspopup','dialog');
  sb.innerHTML=ic('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',16)+'<span></span><em></em>'+ic('<path d="M6 9l6 6 6-6"/>',16);
  sb.children[1].textContent=plSel.length===0?'Tất cả cụm':plSel.length===1?((groups.findIndex(function(g){return g.n===plSel[0]})+1)+' · '+plSel[0]):plSel.length+' cụm';
  var crow=[];
  groups.forEach(function(g,i){crow.push({val:g.n,label:(i+1)+' · '+g.n,sub:(window.AREAS&&window.AREAS[g.n])||'',n:g.items.filter(function(it){return match(it)}).length})});
  var shC=plMenu('Chọn cụm (chọn được nhiều)',crow,{multi:true,sel:plSel,onApply:function(v){plSel=v;renderPlaces();var t=plc.querySelector('.plbar');if(t)t.scrollIntoView({block:'start'})}});
  sb.addEventListener('click',function(){shC.hidden=false});
  var ab=el('button','pladd');ab.type='button';ab.setAttribute('aria-label','Thêm địa điểm');ab.innerHTML=ic('<path d="M12 5v14M5 12h14"/>',18)+'<span>Thêm</span>';
  ab.addEventListener('click',function(){if(ready)openPop(curDayN(),null,plSel.length===1?plSel[0]:'')});
  r1.appendChild(sb);r1.appendChild(ab);bar.appendChild(r1);
  var r2=el('div','plchips');
  var qw=el('label','plq');qw.innerHTML=ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',15);
  var qi=el('input');qi.type='search';qi.placeholder='Tìm địa điểm';qi.value=plQ;qi.setAttribute('aria-label','Tìm địa điểm');qi.autocomplete='off';qw.appendChild(qi);r2.appendChild(qw);
  function chip(label,on,fn){var c=el('button','plchip'+(on?' on':''),label);c.type='button';c.addEventListener('click',fn);r2.appendChild(c);return c}
  var tyRows=[];
  getTypes().forEach(function(t){var n=cnt('ty',function(it){return plTyOf(it)===t.id});if(n||plTy.indexOf(t.id)>=0)tyRows.push({val:t.id,label:t.n,n:n})});
  var nn=cnt('ty',function(it){return plTyOf(it)==='none'});if(nn||plTy.indexOf('none')>=0)tyRows.push({val:'none',label:'Chưa phân loại',n:nn});
  function tyName(v){return v==='none'?'Chưa phân loại':(typeInfo(v)||{}).n||v}
  var shT=plMenu('Lọc theo loại',tyRows,{multi:true,sel:plTy,onApply:function(v){plTy=v;renderPlaces()}});
  chip(plTy.length===0?'Loại':plTy.length===1?tyName(plTy[0]):plTy.length+' loại',plTy.length>0,function(){shT.hidden=false});
  var dRows=[];
  function dLab(d){return (SHD[D[d].dow]||'')+' '+d+'/01'}
  Object.keys(D).sort(function(a,b){return a-b}).forEach(function(d){var n=cnt('day',function(it){return String(it.day)===d});if(n||plDay.indexOf(d)>=0)dRows.push({val:d,label:dLab(d),sub:D[d].title,n:n})});
  var shD=plMenu('Lọc theo ngày',dRows,{multi:true,sel:plDay,onApply:function(v){plDay=v;renderPlaces()}});
  chip(plDay.length===0?'Ngày':plDay.length===1&&D[plDay[0]]?dLab(plDay[0]):plDay.length+' ngày',plDay.length>0,function(){shD.hidden=false});
  var sRows=[{val:'',label:'Tất cả',n:cnt('st'),on:!plSt},{val:'todo',label:'Chưa đi',n:cnt('st',function(it){return !it.done}),on:plSt==='todo'},{val:'done',label:'Đã xong',n:cnt('st',function(it){return !!it.done}),on:plSt==='done'}];
  var shS=plMenu('Lọc theo trạng thái',sRows,{multi:false,onApply:function(v){plSt=v;renderPlaces()}});
  chip(plSt==='todo'?'Chưa đi':plSt==='done'?'Đã xong':'Trạng thái',!!plSt,function(){shS.hidden=false});
  if(any){var cl=chip('Xoá lọc ✕',false,function(){plTy=[];plDay=[];plSt='';plQ='';renderPlaces()});cl.classList.add('clr')}
  bar.appendChild(r2);
  plc.appendChild(bar);
  /* bảng chọn gắn vào body để nằm trên cả thanh tab dưới */
  plShs.forEach(function(x){x.remove()});plShs=[shC,shT,shD,shS];plShs.forEach(function(x){document.body.appendChild(x)});
  var body=el('div','plbody');plc.appendChild(body);
  function paint(){
    body.textContent='';var shown=0;
    groups.forEach(function(g,i){
      if(plSel.length&&plSel.indexOf(g.n)<0)return;
      var its=g.items.filter(function(it){return match(it)});if(!its.length)return;shown+=its.length;
      var sec=el('section','plg');sec.id='plg'+i;
      sec.appendChild(el('h2',null,'📍 '+g.n));
      var days={};its.forEach(function(it){days[it.day]=1});
      sec.appendChild(el('p','plsub',((window.AREAS&&window.AREAS[g.n])?window.AREAS[g.n]+' · ':'')+its.length+' mục · ngày '+Object.keys(days).join(', ')+'/01'));
      var gr=el('div','plgrid');its.forEach(function(it){gr.appendChild(placeCard(it))});
      sec.appendChild(gr);body.appendChild(sec);
    });
    if(!shown)body.appendChild(el('div','empty','Không có địa điểm nào khớp bộ lọc.'));
    sb.children[2].textContent=String(shown);
  }
  qi.addEventListener('input',function(){plQ=qi.value;qn=plNorm(plQ.trim());paint()});
  paint();
}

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
  var patch={day:day,pos:np},nl=fitLbl(it,list,idx);
  saveMeta(it,patch);
  renderAll();
  if(nl)askTime(it,nl).then(function(v){if(v){saveMeta(it,{lbl:v});renderAll()}});
}
function askTime(it,sug){
  return new Promise(function(res){
    var ov=el('div','ux-ov'),box=el('div','ux-box');box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Đổi giờ');
    box.appendChild(el('h2','ux-t','Đổi giờ cho hợp thứ tự?'));
    box.appendChild(el('p','ux-p','"'+it.text+'" đang là '+it.lbl+' nhưng nằm lệch so với các mục quanh nó. Chọn giờ mới (gợi ý '+sug+'):'));
    var inp=el('input','ux-in');inp.type='time';inp.value=sug;inp.setAttribute('aria-label','Giờ mới');box.appendChild(inp);
    var row=el('div','ux-row'),no=el('button','ux-b','Giữ '+it.lbl),yes=el('button','ux-b ux-y','Lưu giờ');no.type='button';yes.type='button';
    row.appendChild(no);row.appendChild(yes);box.appendChild(row);ov.appendChild(box);
    var done=false;
    function fin(v){if(done)return;done=true;document.removeEventListener('keydown',kd,true);ov.remove();res(v)}
    function kd(ev){if(ev.key==='Escape'){ev.stopPropagation();fin(null)}else if(ev.key==='Enter'&&ev.target===inp){ev.preventDefault();yes.click()}}
    document.addEventListener('keydown',kd,true);
    no.addEventListener('click',function(){fin(null)});
    yes.addEventListener('click',function(){var v=inp.value;if(!/^\d{2}:\d{2}$/.test(v)){inp.focus();return}fin(v)});
    ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
    ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)fin(null)});
    document.body.appendChild(ov);inp.focus();
  });
}
function fitLbl(it,list,idx){
  if(!it.lbl)return '';
  var r=key(it.lbl),pk=null,nk=null,i;
  for(i=idx-1;i>=0;i--)if(list[i].lbl){pk=key(list[i].lbl);break}
  for(i=idx;i<list.length;i++)if(list[i].lbl){nk=key(list[i].lbl);break}
  if(!((pk!=null&&r<pk)||(nk!=null&&r>nk)))return '';
  var m;
  if(pk!=null&&nk!=null)m=nk>pk?Math.round((pk+nk)/2/15)*15:pk;
  else if(pk!=null)m=Math.min(pk+30,1425);
  else m=Math.max(nk-30,360);
  m=Math.max(0,Math.min(1439,m));
  return ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2);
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
      if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.5&&(mx<0||open)){
        sw=true;try{r.setPointerCapture(pid)}catch(e){}
        r.classList.add('swa');if(openClose&&openClose!==close)openClose();
      }else return;
    }
    dx=Math.min(0,Math.max(-88,(open?-88:0)+mx));r.style.transform='translateX('+dx+'px)';
  });
  function endSw(){
    if(pid===null)return;pid=null;
    if(!sw)return;sw=false;lastSw=Date.now();
    r.classList.remove('swa');
    open=dx<-44;r.style.transform=open?'translateX(-88px)':'';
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
  var rc=(r.parentNode||w).getBoundingClientRect();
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
var fLbl=el('input');fLbl.type='text';fLbl.maxLength=20;fLbl.placeholder='14:30';fLbl.setAttribute('inputmode','numeric');fLbl.setAttribute('autocomplete','off');
fld('Giờ',fLbl);
/* tự điền giờ: gõ 1430 / 930 / 9 → 14:30 / 09:30 / 09:00 (chữ khác như "Sáng" của mục cũ giữ nguyên) */
function fmtTime(){
  var v=fLbl.value.trim();
  if(!/^[\d:hH]+$/.test(v))return;
  var d=v.replace(/\D/g,''),h,m;
  if(d.length<=2){h=d;m='00'}else if(d.length===3){h=d.slice(0,1);m=d.slice(1)}else{h=d.slice(0,2);m=d.slice(2,4)}
  if(+h>23||+m>59)return;
  fLbl.value=('0'+h).slice(-2)+':'+m;
}
fLbl.addEventListener('input',function(){if(/^\d{4}$/.test(fLbl.value.trim()))fmtTime();tsync()});
fLbl.addEventListener('blur',function(){fmtTime();tsync()});
/* bánh xe chọn giờ kiểu iOS: cột giờ + cột phút, vuốt để chọn */
var tdd=el('div','tdd');tdd.hidden=true;tdd.setAttribute('role','group');tdd.setAttribute('aria-label','Chọn giờ');
var twh=el('div','tww'),twA=el('div','twc'),twB=el('div','twc'),twIn=false,twT=0;
twA.setAttribute('aria-label','Giờ');twB.setAttribute('aria-label','Phút');
function twFill(col,n){for(var i=0;i<n;i++){var b=el('div','twi',('0'+i).slice(-2));b.dataset.i=i;col.appendChild(b)}}
twFill(twA,24);twFill(twB,60);
var twBand=el('i','twband');
twh.appendChild(twA);twh.appendChild(el('span','twcol',':'));twh.appendChild(twB);twh.appendChild(twBand);
var twBar=el('div','twbar'),twClr=el('button','twb','Bỏ giờ'),twOk=el('button','twb twok','Xong');
twClr.type='button';twOk.type='button';twBar.appendChild(twClr);twBar.appendChild(twOk);
tdd.appendChild(twh);tdd.appendChild(twBar);
var TWH=40;
function twMark(col){var i=Math.round(col.scrollTop/TWH);[].forEach.call(col.children,function(c,k){c.classList.toggle('on',k===i)});return i}
function twRead(){
  var h=twMark(twA),m=twMark(twB);
  fLbl.value=('0'+h).slice(-2)+':'+('0'+m).slice(-2);tsync();
}
function twSet(v){
  var m=TIME.exec(String(v||'').trim()),h=m?+m[1]:7,mm=m?+(m[2]||0):0;
  if(h>23)h=7;if(mm>59)mm=0;
  twA.scrollTop=h*TWH;twB.scrollTop=mm*TWH;twMark(twA);twMark(twB);
}
[twA,twB].forEach(function(col){
  col.addEventListener('scroll',function(){twMark(col);if(!twIn)return;clearTimeout(twT);twT=setTimeout(twRead,140)},{passive:true});
  col.addEventListener('click',function(ev){var t=ev.target;if(t&&t.dataset&&t.dataset.i!=null){twIn=true;col.scrollTo({top:t.dataset.i*TWH,behavior:'smooth'});setTimeout(function(){twRead()},260)}});
  ['pointerdown','touchstart','wheel'].forEach(function(e){col.addEventListener(e,function(){twIn=true},{passive:true})});
});
twClr.addEventListener('click',function(){fLbl.value='';tddClose();tsync()});
twOk.addEventListener('click',function(){twRead();tddClose()});
tdd.addEventListener('pointerdown',function(e){e.stopPropagation()});
/* điện thoại/máy cảm ứng: dùng luôn bánh xe giờ gốc của hệ điều hành (ô giờ trong suốt phủ lên ô Giờ) */
var tNat=null,tfw=el('div','tfw'),tfc=el('button','tfc');
if(window.matchMedia&&matchMedia('(pointer:coarse)').matches){
  tNat=el('input','tnat');tNat.type='time';tNat.step=60;tNat.setAttribute('aria-label','Chọn giờ');
  tNat.addEventListener('change',function(){fLbl.value=tNat.value||'';tsync()});
  tfc.type='button';tfc.textContent='×';tfc.setAttribute('aria-label','Bỏ giờ');tfc.addEventListener('click',function(){fLbl.value='';tsync()});
}
function tddOpen(){
  if(tNat)return;
  if(!tdd.hidden)return;tdd.hidden=false;twIn=false;
  twSet(fLbl.value);
  try{tdd.scrollIntoView({block:'nearest'})}catch(e){}
}
function tddClose(){tdd.hidden=true;twIn=false}
fLbl.setAttribute('inputmode','none');
fLbl.addEventListener('focus',tddOpen);fLbl.addEventListener('click',tddOpen);
document.addEventListener('pointerdown',function(e){if(!tdd.hidden&&!tdd.contains(e.target)&&e.target!==fLbl)tddClose()},true);
fLbl.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!tdd.hidden){ev.stopPropagation();tddClose()}else if(ev.key==='Enter'){tddClose()}});
var tq=el('div','tq');
for(var hh=0,HRS=[];hh<24;hh++)HRS.push(('0'+hh).slice(-2)+':00');
HRS.forEach(function(h){var b=el('button','tqb',h);b.type='button';b.addEventListener('click',function(){fLbl.value=fLbl.value.trim()===h?'':h;tsync()});tq.appendChild(b)});
function tsync(){
  var v=fLbl.value.trim();
  if(tNat){var mn=TIME.exec(v);tNat.value=mn?('0'+mn[1]).slice(-2)+':'+(mn[2]||'00'):'';tfc.hidden=!v}
  var on=null;Array.prototype.forEach.call(tq.children,function(b){var f=b.textContent===v;b.classList.toggle('on',f);if(f)on=b});
  /* cuộn hàng giờ để ô đang chọn (hoặc 07:00 nếu chưa chọn) hiện ra */
  var tgt=on||tq.children[7];if(tgt&&tq.clientWidth){var l=tgt.offsetLeft-tq.offsetLeft-(tq.clientWidth-tgt.offsetWidth)/2;tq.scrollLeft=Math.max(0,l)}
}
var fTyL=el('label',null,'Loại');pc.appendChild(fTyL);
var tyBox=el('div','tyb'),curType='',tyEdit=null;
var tyEd=el('div','tyed');tyEd.hidden=true;
var tyNm=el('input');tyNm.type='text';tyNm.maxLength=20;tyNm.placeholder='Tên loại';tyNm.setAttribute('aria-label','Tên loại');
var tyCol='#c2762b',tySw=el('div','tysw'),tyPick=el('input','typk');tyPick.type='color';tyPick.setAttribute('aria-label','Chọn màu khác');
['#c2762b','#7b4fd6','#e0a526','#d6457a','#b0301a','#1f9d6b','#2f7fd1','#6b7280'].forEach(function(c){var b=el('button','tysb');b.type='button';b.style.background=c;b.setAttribute('aria-label','Màu '+c);b.addEventListener('click',function(){setCol(c)});tySw.appendChild(b)});
tyPick.addEventListener('input',function(){setCol(tyPick.value)});
function setCol(c){tyCol=c;tyPick.value=c;var hit=false;[].forEach.call(tySw.children,function(b){if(b===tyPick)return;var on=!!b.style.background&&rgbHex(b.style.background)===c.toLowerCase();if(on)hit=true;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});tyPick.classList.toggle('on',!hit);if(typeof tyPv!=='undefined')tyPv.style.setProperty('--k',c)}
function rgbHex(s){var m=s.match(/\d+/g);return m&&m.length>=3?'#'+m.slice(0,3).map(function(x){return ('0'+(+x).toString(16)).slice(-2)}).join(''):s}
var tyAct=el('div','tyact');
var tyOk=el('button','btn','Lưu loại');tyOk.type='button';var tyDel=el('button','btn2 dl','Xoá loại');tyDel.type='button';var tyNo=el('button','btn2','Huỷ');tyNo.type='button';
tyAct.appendChild(tyOk);tyAct.appendChild(tyNo);tyAct.appendChild(tyDel);
var tyMsg=el('div','pme');
var tyHd=el('div','tyhd',''),tyPv=el('span','tyc on typv','Tên loại');
tyHd.appendChild(el('b','tyht','Loại mới'));tyHd.appendChild(tyPv);
tySw.appendChild(tyPick);
tyNm.addEventListener('input',function(){tyPv.textContent=tyNm.value.trim()||'Tên loại'});
tyEd.appendChild(tyHd);tyEd.appendChild(tyNm);tyEd.appendChild(tySw);tyEd.appendChild(tyMsg);tyEd.appendChild(tyAct);
function saveTypes(list){var o={list:list,v:2,t:Date.now()};ov.types=o;persist('types',o)}
function openTyEd(x){
  if(!ready){tyMsg.textContent='Đang kết nối, thử lại sau vài giây.';tyEd.hidden=false;return}
  tyEdit=x||null;tyNm.value=x?x.n:'';setCol(x?x.c:'#2f7fd1');tyDel.hidden=!x;tyMsg.textContent='';tyOk.textContent=x?'Lưu loại':'Thêm loại';tyHd.firstChild.textContent=x?'Sửa loại':'Loại mới';tyPv.textContent=tyNm.value.trim()||'Tên loại';tyEd.hidden=false;
  try{tyEd.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}tyNm.focus({preventScroll:true});
}
tyNo.addEventListener('click',function(){tyEd.hidden=true});
tyOk.addEventListener('click',function(){
  var n=tyNm.value.trim();if(!n){tyMsg.textContent='Nhập tên loại.';tyNm.focus();return}
  if(!okCol(tyCol)){tyMsg.textContent='Màu không hợp lệ.';return}
  var l=getTypes().map(function(x){return {id:x.id,n:x.n,c:x.c}});
  if(tyEdit){l.forEach(function(x){if(x.id===tyEdit.id){x.n=n;x.c=tyCol}})}
  else{if(l.length>=12){tyMsg.textContent='Tối đa 12 loại.';return}var id='x'+Date.now().toString(36).slice(-6);l.push({id:id,n:n,c:tyCol});curType=id}
  saveTypes(l);tyEd.hidden=true;buildTypes();renderAll();
});
tyDel.addEventListener('click',function(){
  if(!tyEdit)return;var id=tyEdit.id,l=getTypes().filter(function(x){return x.id!==id}).map(function(x){return {id:x.id,n:x.n,c:x.c}});
  saveTypes(l);if(curType===id)curType='';tyEd.hidden=true;buildTypes();renderAll();
});
function buildTypes(){
  tyBox.textContent='';
  getTypes().forEach(function(x){
    var b=el('button','tyc'+(x.id===curType?' on':''),x.n);b.type='button';b.style.setProperty('--k',x.c);b.setAttribute('aria-pressed',x.id===curType?'true':'false');
    b.addEventListener('click',function(){curType=curType===x.id?'':x.id;buildTypes()});
    var ed=el('span','tye');ed.setAttribute('role','button');ed.setAttribute('aria-label','Sửa loại '+x.n);ed.tabIndex=0;ed.innerHTML=ic('<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',13);
    ed.addEventListener('click',function(ev){ev.stopPropagation();openTyEd(x)});
    ed.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();openTyEd(x)}});
    b.appendChild(ed);tyBox.appendChild(b)});
  var add=el('button','tyc tyadd','+ Thêm loại');add.type='button';add.addEventListener('click',function(){openTyEd(null)});tyBox.appendChild(add);
}
function tySync(){buildTypes()}
pc.appendChild(tyBox);pc.appendChild(tyEd);
var fDay=el('select');Object.keys(D).forEach(function(k){var o=el('option',null,D[k].dow+' '+k+'/01');o.value=k;fDay.appendChild(o)});fld('Ngày',fDay);
var fArea=el('input');fArea.type='text';fArea.maxLength=80;fArea.placeholder='Mặc định theo ngày';fArea.setAttribute('list','plan-areas');fld('Khu vực (nhóm trong Địa điểm)',fArea);
var areaDl=el('datalist');areaDl.id='plan-areas';document.body.appendChild(areaDl);
var fNote=el('textarea');fNote.maxLength=300;fNote.placeholder='Địa chỉ, giá vé, lưu ý…';fld('Ghi chú',fNote);
var fTk=el('input');fTk.type='url';fTk.maxLength=500;fTk.placeholder='https://www.tiktok.com/…';fld('Link',fTk);
var fGm=el('input');fGm.type='url';fGm.maxLength=500;fGm.placeholder='Dán link Google Maps';fld('Địa điểm',fGm);
var pal=el('div','pal');pc.appendChild(pal);
var albL=null;
var pme=el('div','pme');pme.setAttribute('role','status');pc.appendChild(pme);
var pb=el('div','pmb');
var bs=el('button','btn','Lưu');bs.type='button';
var bd=el('button','btn2 dl','Xoá mục');bd.type='button';
pb.appendChild(bs);pb.appendChild(bd);pc.appendChild(pb);
/* bố cục popup: đầu cố định / thân cuộn theo nhóm / chân cố định (Lưu, Xoá) */
var pmBody=el('div','pmbody');
(function(){
  function lab(n){var l=n.previousSibling;return l&&l.tagName==='LABEL'?l:null}
  function sec(title,nodes,cls){
    var d=el('section','pms'+(cls?' '+cls:''));
    if(title)d.appendChild(el('h3','pmt',title));
    nodes.forEach(function(n){if(n)d.appendChild(n)});
    pmBody.appendChild(d);return d;
  }
  var lText=lab(fText),lLbl=lab(fLbl),lDay=lab(fDay),lNote=lab(fNote),lTk=lab(fTk),lGm=lab(fGm),lArea=lab(fArea);
  [lText,fTyL].forEach(function(l){if(l&&l.parentNode)l.parentNode.removeChild(l)});
  var phr=el('div','phrow');phr.appendChild(pal);
  sec('Làm gì',[fText]);
  var pg=el('div','pgrid'),c1=el('div','pcol'),c2=el('div','pcol');
  tfw.appendChild(fLbl);if(tNat){tfw.appendChild(tNat);tfw.appendChild(tfc)}c1.appendChild(lLbl);c1.appendChild(tfw);c1.appendChild(tdd);c2.appendChild(lGm);c2.appendChild(fGm);pg.appendChild(c1);pg.appendChild(c2);
  sec('Giờ & địa điểm',[pg]);
  sec('Loại',[tyBox,tyEd]);
  sec('Album',[phr]);
  sec('Chi tiết',[lDay,fDay,lArea,fArea,lNote,fNote,lTk,fTk]);
  var aiW=el('div','aiw0'),aiB=el('button','aibtn');aiB.type='button';aiB.innerHTML=ic('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',16)+'<span>Nhập bằng AI</span>';aiB.addEventListener('click',aiOpen);aiW.appendChild(aiB);pmBody.insertBefore(aiW,pmBody.firstChild);
  pc.insertBefore(pmBody,pme);
  pb.insertBefore(pme,bs.parentNode.firstChild);
})();
document.body.appendChild(pm);

var lb=el('div','lb');lb.hidden=true;lb.setAttribute('role','dialog');lb.setAttribute('aria-label','Ảnh');
var lbi=el('img');lb.appendChild(lbi);lb.appendChild(el('span',null,'Chạm để đóng'));
function closeLb(){lb.hidden=true;lbi.removeAttribute('src')}
lb.addEventListener('click',closeLb);document.body.appendChild(lb);

/* album ảnh của mục: dùng chung thành phần với album trang chủ (BKKGallery.photoList) */
var alb=null;
function paintAlbum(){
  if(!alb&&window.BKKGallery&&BKKGallery.photoList){
    alb=BKKGallery.photoList({
      key:function(){return cur},
      get:function(){return cur?cur.photos.map(function(id){var m=cur.pm[id]||{};return {id:id,title:m.t||'',sub:m.s||'',pos:m.p||'50% 50%'}}):[]},
      set:function(l){
        if(!cur)return;var pm={};
        l.forEach(function(x){if(x.title||x.sub||(x.pos&&x.pos!=='50% 50%'))pm[x.id]={t:x.title||'',s:x.sub||'',p:x.pos||'50% 50%'}});
        cur.photos=l.map(function(x){return x.id});cur.pm=pm;
      },
      url:function(id,w){return pu(id,w)},
      upload:function(files){upload(files)},
      replace:function(blob){return upRetry(blob).then(function(r){return r.id})}
    });
    pal.appendChild(alb.node);
  }
  if(alb)alb.paint();
}
/* ---------- nhập bằng AI: lời nhắc + dán kết quả ----------
   Không gọi dịch vụ ngoài và không lưu khoá API: app soạn lời nhắc (kèm lịch trình hiện tại),
   người dùng dán vào AI có tìm kiếm web (Claude, ChatGPT, Gemini…), rồi dán JSON trả về để app điền form. */
var aiMode='maps';
function aiNrm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim()}
function aiContext(){
  var lines=[];
  Object.keys(D).forEach(function(k){
    var its=itemsFor(+k).filter(function(x){return !(x.type==='mv'&&!x.area)}).map(function(x){return (x.lbl||'--:--')+' '+x.text+(x.area?' ['+x.area+']':'')});
    lines.push('- Ngày '+k+'/01/2027 ('+D[k].dow+', '+D[k].title+'): '+(its.length?its.join('; '):'(chưa có mục)'));
  });
  var ar=window.AREAS||{},cl=Object.keys(ar).map(function(n,i){return (i+1)+'. '+n+' ('+ar[n]+')'});
  return {days:lines.join('\n'),areas:cl.join('\n'),types:getTypes().map(function(x){return x.n}).join(' | ')};
}
function aiPrompt(mode,input){
  var c=aiContext();
  var head=mode==='maps'?'ĐẦU VÀO: link Google Maps của địa điểm cần thêm:\n'+(input||'(chưa dán link)')
    :mode==='image'?'ĐẦU VÀO: tôi đính kèm ảnh (ảnh chụp địa điểm, bảng hiệu, menu hoặc bài đăng mạng xã hội). Hãy nhận diện đúng địa điểm trong ảnh (đọc chữ trên ảnh, đối chiếu logo, kiến trúc, vị trí) rồi tìm lại bằng web để xác nhận.'+(input?'\nGhi chú thêm của tôi: '+input:'')
    :'ĐẦU VÀO: mô tả của tôi về địa điểm cần thêm:\n'+(input||'(chưa nhập mô tả)');
  return [
'Bạn là trợ lý lên lịch du lịch Bangkok. Nhiệm vụ: nhận diện một địa điểm, TỰ TÌM KIẾM TRÊN WEB để lấy thông tin chính xác, xếp nó vào đúng ngày, đúng giờ, đúng cụm trong lịch trình của tôi, rồi trả về DUY NHẤT một khối JSON.',
'',
head,
'',
'BỐI CẢNH CHUYẾN ĐI: 6 người, Thái Lan 12–18/01/2027 (Bangkok, ngày 14–15 ở đảo Koh Larn). Lịch hiện tại:',
c.days,
'',
'CÁC CỤM (khu vực) HIỆN CÓ:',
c.areas,
'',
'CÁC LOẠI HIỆN CÓ: '+c.types,
'',
'CÁCH LÀM (bắt buộc làm theo thứ tự):',
'1. Xác định chính xác địa điểm (tên gốc + tên thường gọi). Nếu có nhiều chi nhánh, chọn chi nhánh hợp với lịch trình và nói rõ trong "warnings".',
'2. Tìm kiếm web để lấy: địa chỉ, giờ mở cửa THEO TỪNG NGÀY TRONG TUẦN (chú ý ngày nghỉ), giá/mức chi, đặc điểm nổi bật, cần đặt chỗ hay không. Đối chiếu ít nhất 2 nguồn độc lập (Google Maps và trang chính thức/báo uy tín/Wikipedia). Không bịa; không chắc thì để chuỗi rỗng và ghi vào "warnings".',
'3. Chọn ngày, giờ, cụm phù hợp nhất: (a) địa điểm phải đang mở vào ngày đó (ngày 12/01/2027 là Thứ Ba, 13 Thứ Tư, 14 Thứ Năm, 15 Thứ Sáu, 16 Thứ Bảy, 17 Chủ Nhật, 18 Thứ Hai); (b) cùng khu vực địa lý với các mục sẵn có của ngày đó để đi lại thuận tiện; (c) giờ không trùng và còn đủ thời gian di chuyển so với mục liền trước/sau; (d) hợp tính chất (cafe/ăn sáng buổi sáng, ngắm hoàng hôn khoảng 17:30, chợ đêm/bar buổi tối); (e) tránh dồn quá nhiều mục vào một ngày. Ưu tiên chọn một cụm có sẵn, ghi đúng nguyên văn tên cụm; chỉ tạo tên cụm mới khi thật sự không cụm nào hợp.',
'4. Tìm 1–3 ảnh đẹp, rõ, đúng địa điểm (ưu tiên ảnh chính thức của địa điểm, Wikimedia Commons, trang Google Maps/Google Images). Chỉ lấy link TRỰC TIẾP tới file ảnh (kết thúc .jpg/.jpeg/.png/.webp hoặc link ảnh công khai), dùng https, mở được không cần đăng nhập. Ảnh đầu tiên là ảnh đại diện, nên đẹp và có bố cục dọc hoặc vuông vừa phải.',
'5. TỰ KIỂM TRA LẠI toàn bộ trước khi trả lời: tên có đúng chính tả không, địa chỉ khớp bản đồ không, giờ mở cửa có khớp ngày đã chọn không, link Maps có đúng địa điểm không, ảnh có đúng nơi này không, cụm và ngày có hợp lý không. Sửa nếu sai rồi mới trả lời.',
'',
'ĐỊNH DẠNG TRẢ VỀ: chỉ một khối ```json ... ``` hợp lệ, không thêm chữ nào ngoài khối đó. Mọi giá trị là chuỗi (trừ day là số, images/warnings/adjust là mảng). Viết tiếng Việt có dấu, giữ nguyên tên riêng tiếng Anh/Thái.',
'{',
'  "name": "Tên hiển thị ngắn, ví dụ: Brown Matcha House",',
'  "type": "một trong các LOẠI HIỆN CÓ ở trên, đúng nguyên văn; không hợp thì để rỗng",',
'  "day": 13,',
'  "time": "HH:MM (24 giờ)",',
'  "area": "tên cụm, đúng nguyên văn một cụm hiện có (không kèm số thứ tự), hoặc tên cụm mới",',
'  "note": "tối đa 280 ký tự: giờ mở cửa · địa chỉ · mức giá · lưu ý (đặt chỗ, ngày nghỉ)",',
'  "gmaps": "link Google Maps của đúng địa điểm",',
'  "link": "website/Instagram/TikTok chính thức nếu có, không có thì rỗng",',
'  "images": ["https://…/anh1.jpg", "https://…/anh2.jpg"],',
'  "reasoning": "tối đa 200 ký tự: vì sao chọn ngày, giờ, cụm này",',
'  "adjust": [ {"item": "tên mục đang có trong lịch", "day": 13, "time": "HH:MM", "reason": "chỉ khi việc chèn mục mới đòi hỏi dời mục đó; thường để mảng rỗng"} ],',
'  "checks": [ {"field": "giờ mở cửa", "ok": true, "source": "link nguồn"} ],',
'  "confidence": "high | medium | low",',
'  "warnings": ["những điều chưa chắc chắn hoặc cần tôi kiểm tra lại"]',
'}'
  ].join('\n');
}
function aiParse(txt){
  var t=String(txt||'').trim(),m=t.match(/```(?:json)?\s*([\s\S]*?)```/i);if(m)t=m[1].trim();
  var a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<=a)throw new Error('Không thấy JSON trong nội dung đã dán.');
  var o=JSON.parse(t.slice(a,b+1).replace(/[\u201c\u201d]/g,'"'));
  if(!o||typeof o!=='object')throw new Error('JSON không hợp lệ.');return o;
}
function aiHttps(u){u=String(u||'').trim();return /^https:\/\/[^\s]+$/i.test(u)&&u.length<=500?u:''}
function aiOpen(){
  var shs=el('div','plsh'),bx=el('div','plsb aib');shs.setAttribute('role','dialog');shs.setAttribute('aria-modal','true');shs.setAttribute('aria-label','Nhập bằng AI');
  var hd=el('div','aih');hd.appendChild(el('h3',null,'✨ Nhập bằng AI'));var x=el('button','pmx','×');x.type='button';x.setAttribute('aria-label','Đóng');hd.appendChild(x);bx.appendChild(hd);
  bx.appendChild(el('p','aid','Làm 3 bước: (1) chọn cách nhập, (2) sao chép lời nhắc dán vào AI có tìm kiếm web, (3) dán kết quả về đây. App không gửi dữ liệu đi đâu và không cần khoá API.'));
  var tabs=el('div','aitabs'),inW=el('div','aiin'),inp=null,tb={};
  [['maps','Link Google Maps'],['image','Ảnh'],['text','Mô tả']].forEach(function(t){var b=el('button','aitab'+(t[0]===aiMode?' on':''),t[1]);b.type='button';tb[t[0]]=b;b.addEventListener('click',function(){aiMode=t[0];Object.keys(tb).forEach(function(k){tb[k].classList.toggle('on',k===aiMode)});drawIn()});tabs.appendChild(b)});
  bx.appendChild(tabs);bx.appendChild(inW);
  var keep={maps:'',image:'',text:''};
  function drawIn(){
    if(inp)keep[inp.dataset.m]=inp.value;inW.textContent='';
    if(aiMode==='maps'){inp=el('input');inp.type='url';inp.placeholder='Dán link Google Maps (maps.app.goo.gl/… hoặc google.com/maps/…)'}
    else if(aiMode==='image'){inp=el('textarea');inp.placeholder='Ghi chú thêm (không bắt buộc), ví dụ: quán trong ảnh ở khu Ari';inp.rows=2;inW.appendChild(el('p','aid','Sao chép lời nhắc, dán vào khung chat của AI rồi ĐÍNH KÈM ẢNH vào cùng tin nhắn đó (ảnh không đi qua app).'))}
    else{inp=el('textarea');inp.placeholder='Mô tả địa điểm: tên, khu vực, loại hình… ví dụ: quán matcha nhỏ gần Ari có đồ tráng miệng nhật';inp.rows=3}
    inp.dataset.m=aiMode;inp.value=keep[aiMode]||'';inp.maxLength=600;inp.addEventListener('input',function(){pv.hidden=true});inW.appendChild(inp);
  }
  var cp=el('button','btn','Sao chép lời nhắc');cp.type='button';
  var pv=el('textarea','aipv');pv.readOnly=true;pv.hidden=true;pv.rows=6;
  var lk=el('div','ailinks');lk.appendChild(el('span',null,'Mở AI: '));[['Claude','https://claude.ai/new'],['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/app']].forEach(function(l){var a=el('a',null,l[0]);a.href=l[1];a.target='_blank';a.rel='noopener noreferrer';lk.appendChild(a)});
  cp.addEventListener('click',function(){
    var v=inp.value.trim();
    if(aiMode==='maps'&&!/^https?:\/\//i.test(v)){res.textContent='Dán link Google Maps trước.';return}
    if(aiMode==='text'&&!v){res.textContent='Nhập mô tả địa điểm trước.';return}
    var p=aiPrompt(aiMode,v);pv.value=p;pv.hidden=false;res.textContent='';
    var ok=function(){res.textContent='Đã sao chép lời nhắc. Dán vào AI'+(aiMode==='image'?', đính kèm ảnh,':'')+' rồi gửi.'};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(p).then(ok,function(){pv.select();res.textContent='Không tự sao chép được, bấm giữ khung dưới và chọn Sao chép.'});
    else{pv.select();try{document.execCommand('copy');ok()}catch(e){res.textContent='Chọn toàn bộ khung dưới rồi sao chép.'}}
  });
  bx.appendChild(cp);bx.appendChild(lk);bx.appendChild(pv);
  bx.appendChild(el('h4','ais','Dán kết quả AI trả về'));
  var ta=el('textarea','aires');ta.rows=5;ta.placeholder='Dán khối JSON mà AI trả về…';bx.appendChild(ta);
  var go=el('button','btn','Điền vào form');go.type='button';bx.appendChild(go);
  var res=el('div','aimsg');res.setAttribute('role','status');bx.appendChild(res);
  var rep=el('div','airep');bx.appendChild(rep);
  function close(){shs.remove()}
  x.addEventListener('click',close);shs.addEventListener('click',function(e){if(e.target===shs)close()});
  go.addEventListener('click',function(){
    var o;try{o=aiParse(ta.value)}catch(e){res.textContent=e.message||'Không đọc được JSON.';return}
    var r=aiFill(o);res.textContent=r.msg;rep.textContent='';
    r.notes.forEach(function(n){rep.appendChild(el('p',n.w?'aiw':'aik',n.t))});
    if(r.imgs.length)aiImages(r.imgs,rep,res);
    if(r.ok)setTimeout(close,r.notes.length||r.imgs.length?4000:600);
  });
  shs.appendChild(bx);document.body.appendChild(shs);drawIn();
}
function aiFill(o){
  var notes=[],name=String(o.name||'').trim().slice(0,120);
  if(!name)return {ok:false,msg:'Kết quả thiếu tên địa điểm.',notes:[],imgs:[]};
  fText.value=name;
  var dn=+o.day;if(D[dn]){fDay.value=String(dn)}else{dn=+fDay.value;notes.push({w:1,t:'AI không chọn ngày hợp lệ, giữ ngày đang chọn.'})}
  var tm=String(o.time||'').trim().match(/^(\d{1,2})[:h](\d{2})$/);if(tm&&+tm[1]<24&&+tm[2]<60){fLbl.value=('0'+tm[1]).slice(-2)+':'+tm[2]}else if(o.time)notes.push({w:1,t:'Giờ AI trả về không đọc được: "'+String(o.time).slice(0,20)+'".'});
  tsync();
  var an=String(o.area||'').replace(/^\s*\d+\s*[·.\-)]\s*/,'').trim().slice(0,80);
  if(an){var ex=Object.keys(window.AREAS||{}).filter(function(k){return aiNrm(k)===aiNrm(an)})[0]||Object.keys(window.AREAS||{}).filter(function(k){return aiNrm(k).indexOf(aiNrm(an))>=0||aiNrm(an).indexOf(aiNrm(k))>=0})[0];
    if(ex){fArea.value=ex}else{fArea.value=an;notes.push({w:1,t:'Cụm "'+an+'" chưa có, sẽ tạo cụm mới khi lưu.'})}}
  var tn=aiNrm(o.type),ty=getTypes().filter(function(x){return aiNrm(x.n)===tn})[0]||getTypes().filter(function(x){return tn&&(aiNrm(x.n).indexOf(tn)>=0||tn.indexOf(aiNrm(x.n))>=0)})[0];
  if(ty){curType=ty.id}else if(o.type)notes.push({w:1,t:'Loại "'+String(o.type).slice(0,30)+'" chưa có, hãy chọn loại thủ công.'});
  tySync();
  fNote.value=String(o.note||'').trim().slice(0,300);
  var gm=aiHttps(o.gmaps);if(gm)fGm.value=gm;else notes.push({w:1,t:'Thiếu link Google Maps hợp lệ.'});
  var lk=aiHttps(o.link);if(lk)fTk.value=lk;
  if(o.reasoning)notes.push({t:'Lý do xếp lịch: '+String(o.reasoning).slice(0,240)});
  if(o.confidence)notes.push({w:/low|thap|thấp/i.test(o.confidence),t:'Độ tin cậy: '+String(o.confidence).slice(0,20)});
  (Array.isArray(o.warnings)?o.warnings:[]).slice(0,6).forEach(function(w){notes.push({w:1,t:'⚠ '+String(w).slice(0,200)})});
  (Array.isArray(o.adjust)?o.adjust:[]).slice(0,4).forEach(function(a){if(a&&a.item)notes.push({t:'Gợi ý chỉnh lịch (chưa áp dụng): dời "'+String(a.item).slice(0,60)+'" sang ngày '+(+a.day||'?')+(a.time?' lúc '+String(a.time).slice(0,6):'')+(a.reason?' — '+String(a.reason).slice(0,120):'')})});
  var imgs=(Array.isArray(o.images)?o.images:[]).map(aiHttps).filter(Boolean).slice(0,3);
  notes.push({t:'Hãy kiểm tra lại các ô rồi bấm Lưu.'});
  return {ok:true,msg:'Đã điền form.',notes:notes,imgs:imgs};
}
async function aiImages(urls,rep,res){
  if(!AS||!cur){urls.forEach(function(u){var a=el('a',null,u);a.href=u;a.target='_blank';a.rel='noopener noreferrer';var p=el('p','aik','Ảnh gợi ý: ');p.appendChild(a);rep.appendChild(p)});return}
  var ok=0,bad=[];res.textContent='Đang tải ảnh gợi ý…';
  for(var i=0;i<urls.length;i++){
    try{
      var r=await fetch(urls[i],{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw new Error('http');
      var bl=await r.blob();if(!/^image\//.test(bl.type)||bl.size>12e6)throw new Error('type');
      await upload([new File([bl],'ai-'+i+'.jpg',{type:bl.type})]);ok++;
    }catch(e){bad.push(urls[i])}
  }
  res.textContent=ok?'Đã thêm '+ok+' ảnh vào Album.':'Chưa tự tải được ảnh.';
  bad.forEach(function(u){var a=el('a',null,u.length>60?u.slice(0,57)+'…':u);a.href=u;a.target='_blank';a.rel='noopener noreferrer';var p=el('p','aiw','Trang web chặn tải tự động, mở ảnh rồi lưu/dán vào Album: ');p.appendChild(a);rep.appendChild(p)});
}

function openPop(d,it,area){
  cur={d:d,it:it,photos:it?it.photos.filter(okId):[],pm:it&&it.pm?JSON.parse(JSON.stringify(it.pm)):{}};
  if(it&&!cur.photos.length&&/^[a-z0-9-]+\.webp$/.test(it.img||'')){cur.photos=['st_'+it.img.replace(/\.webp$/,'')];cur.seeded=1}
  pt.textContent=it?'Sửa mục · '+D[d].dow+' '+d+'/01':'Thêm mục · '+D[d].dow+' '+d+'/01';
  fText.value=it?it.text:'';fLbl.value=it?it.lbl:'';tsync();fDay.value=String(d);fNote.value=it?it.note:'';fArea.value=it?it.area||'':(area||'');fArea.placeholder=(D[d]&&D[d].area)||'Mặc định theo ngày';fTk.value=it?it.tiktok:'';fGm.value=it?it.gmaps:'';curType=it?(it.type||''):'';tySync();
  pme.textContent='';bd.hidden=!it;bd.textContent='Xoá mục';bd.className='btn2 dl';askDel=false;
  pal.hidden=!AS;
  paintAlbum();pm.hidden=false;pmBody.scrollTop=0;tsync();document.body.style.overflow='hidden';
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
    if(cur===me)pme.textContent='Đang tải ảnh '+(k+1)+'/'+files.length+'…';
    try{var r=await upRetry(files[k]);me.photos.push(r.id);if(cur===me)paintAlbum()}
    catch(e){fail++}
  }
  busy=false;
  if(cur===me)pme.textContent=fail?'Có '+fail+' ảnh không tải được.':over?'Tối đa '+MAXP+' ảnh mỗi mục.':'';
}

/* tải một ảnh, thử lại tối đa 3 lần (mạng yếu / Apps Script bận khi tải nhiều ảnh) */
async function upRetry(file){
  var b=await shrink(file),last=null;
  for(var t=0;t<3;t++){
    try{var r=await AS.upload(b,{from:'lich'});if(r&&r.id)return r;last=new Error('noid')}catch(e){last=e}
    await new Promise(function(res){setTimeout(res,700*(t+1))});
  }
  throw last||new Error('upload');
}
/* thêm nhanh ảnh vào mục ngay trên thẻ: menu nhỏ Chụp / Thư viện */
var qm=el('div','qpm');qm.hidden=true;qm.setAttribute('role','menu');
var qIt=null,qBusy=false;
var qCam=el('input');qCam.type='file';qCam.accept='image/*';qCam.setAttribute('capture','environment');qCam.hidden=true;
var qLib=el('input');qLib.type='file';qLib.accept='image/*';qLib.multiple=true;qLib.hidden=true;
var qPick=null;
function qItem(label,svg,inp){var b=el('button','qpi');b.type='button';b.setAttribute('role','menuitem');b.innerHTML=svg+'<span></span>';b.lastChild.textContent=label;b.addEventListener('click',function(){qPick=qIt;qClose();inp.value='';inp.click()});return b}
qm.appendChild(qItem('Chụp ảnh',IC.cam,qCam));qm.appendChild(qItem('Chọn từ thư viện',IC.img,qLib));
document.body.appendChild(qm);document.body.appendChild(qCam);document.body.appendChild(qLib);
function qClose(){qm.hidden=true;qIt=null}
function quickMenu(btn,it){
  if(!qm.hidden&&qIt&&qIt.id===it.id){qClose();return}
  if(!ready){say('Đang kết nối, thử lại sau vài giây.');return}
  qIt=it;qm.hidden=false;
  var r=btn.getBoundingClientRect(),w=qm.offsetWidth||190,h=qm.offsetHeight||96;
  var left=Math.max(8,Math.min(innerWidth-w-8,r.right-w)),top=r.top-h-8;if(top<8)top=r.bottom+8;
  qm.style.left=left+'px';qm.style.top=top+'px';
}
document.addEventListener('pointerdown',function(ev){if(!qm.hidden&&!qm.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('.qadd')))qClose()},true);
document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!qm.hidden)qClose()});
window.addEventListener('scroll',function(){if(!qm.hidden)qClose()},true);
async function quickUpload(it,files){
  if(!AS||!it)return;
  if(qBusy){say('Đang tải ảnh khác, đợi xong rồi thêm tiếp.');return}
  qBusy=true;var ok=0,fail=0,over=0,total=files.length;
  /* giữ danh sách ảnh cục bộ suốt lượt tải: không đọc lại từ dữ liệu đồng bộ giữa chừng (có thể bị ghi đè) */
  var base=(itemsFor(it.day).filter(function(x){return x.id===it.id})[0]||it),ids=(base.photos||[]).filter(okId).slice();
  for(var k=0;k<total;k++){
    if(ids.length>=MAXP){over=total-k;break}
    say('Đang tải ảnh '+(k+1)+'/'+total+'…');
    try{var r=await upRetry(files[k]);ids.push(r.id);saveMeta(base,{photos:ids.slice()});ok++;renderAll()}
    catch(e){fail++}
  }
  qBusy=false;
  say(fail?('Đã thêm '+ok+'/'+total+' ảnh, '+fail+' ảnh không tải được.'):over?'Đã thêm '+ok+' ảnh, tối đa '+MAXP+' ảnh mỗi mục.':'Đã thêm '+ok+'/'+total+' ảnh vào mục.');
}
[qCam,qLib].forEach(function(i){i.addEventListener('change',function(){var t=qPick;qPick=null;if(t&&i.files&&i.files.length)quickUpload(t,Array.prototype.slice.call(i.files))})});

function persist(id,o){
  if(db){
    try{db.collection('plan').doc(id).set(o).catch(function(){pst.textContent='Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.'})}
    catch(e){pst.textContent='Không lưu được.'}
  }else lsSet();
}
bs.addEventListener('click',function(){
  if(!cur)return;
  var text=fText.value.trim(),tk=fTk.value.trim(),gm=fGm.value.trim();
  if(!text){pme.textContent='Nhập nội dung mục này.';fText.focus();return}
  if(tk&&!okUrl(tk)){pme.textContent='Link phải bắt đầu bằng https://';fTk.focus();return}
  if(gm&&!okUrl(gm)){pme.textContent='Link GMaps phải bắt đầu bằng https://';fGm.focus();return}
  if(busy){pme.textContent='Ảnh đang tải, đợi vài giây.';return}
  if(!ready){pme.textContent='Đang kết nối, đợi vài giây.';return}
  var it=cur.it,id=it?it.id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  var prev=ov[id]||{};
  if(it)mdrop((it.photos||[]).filter(function(x){return cur.photos.indexOf(x)<0}),'lich');
  var nd=+fDay.value||cur.d;
  var o={day:nd,lbl:fLbl.value.trim(),text:text,note:fNote.value.trim(),tiktok:tk,gmaps:gm,type:curType,photos:cur.photos.filter(function(x){return x.indexOf('st_')!==0}),t:prev.t||Date.now()};
  if(it&&it.base&&!o.photos.length&&((cur.seeded&&!cur.photos.length)||(prev.nodef&&!cur.photos.length)))o.nodef=1;
  Object.keys(cur.pm).forEach(function(k){if(k.indexOf('st_')===0)delete cur.pm[k]});
  if(Object.keys(cur.pm).length)o.pm=cur.pm;
  o.area=fArea.value.trim();
  if(okId(prev.ref))o.ref=prev.ref;   /* giữ nguyên dữ liệu ảnh tham khảo cũ (nếu có), không hiển thị nữa */
  var lblChg=it&&String(it.lbl||'')!==o.lbl;
  if(typeof prev.pos==='number'&&nd===cur.d&&!lblChg)o.pos=prev.pos;
  if(prev.done)o.done=1;
  ov[id]=o;persist(id,o);
  /* đổi giờ: xếp lại cả ngày theo giờ (bỏ thứ tự kéo thả thủ công của ngày đó) */
  if(lblChg&&nd===cur.d)itemsFor(nd).forEach(function(x){if(x.id!==id&&typeof x.pos==='number')saveMeta(x,{pos:null})});
  renderAll();closePop();
});
var askDel=false,askT=0;
bd.addEventListener('click',function(){if(!cur||!cur.it)return;askRemove(cur.it,closePop)});


/* ---------- giao diện kiểu planner: tiêu đề, thanh tuần, banner "tiếp theo", tiến độ ---------- */
var vN=document.getElementById('v-ngay'),stripEl=document.getElementById('strip');
var BG=['bangkok','thailand','golden','hoang-hon','song','sawasdee','cho-mau'],skipN={},pall=false;
function curDayN(){var m=(location.hash||'').match(/^#ngay-(\d{1,2})$/);return m&&D[+m[1]]?+m[1]:+Object.keys(D)[0]}
function toggleDone(it){if(!ready)return;saveMeta(it,{done:it.done?0:1});renderAll()}
var ph2=el('div','ph2'),phT=el('h2',null,'Lịch'),phS=el('p','phs'),phTg=el('div','pseg');
phTg.setAttribute('role','tablist');
['Timeline','Địa điểm'].forEach(function(n,i){var b=el('button',i===0?'on':'',n);b.type='button';b.setAttribute('role','tab');b.addEventListener('click',function(){pall=i===1;[].forEach.call(phTg.children,function(x,j){x.classList.toggle('on',j===i);x.setAttribute('aria-selected',j===i?'true':'false')});vN.classList.toggle('pall',pall);renderPlaces();planner()});b.setAttribute('aria-selected',i===0?'true':'false');phTg.appendChild(b)});
var phA=el('p','pha');phA.hidden=true;
var phL=el('div','phl');phL.appendChild(phT);phL.appendChild(phS);phL.appendChild(phA);ph2.appendChild(phL);ph2.appendChild(phTg);
var hero=el('section','phero'),sum=el('div','psum');
if(vN&&stripEl){vN.insertBefore(ph2,stripEl);stripEl.parentNode.insertBefore(hero,pst);stripEl.parentNode.insertBefore(sum,pst)}
function dayDate(d){return new Date(2027,0,+d)}
function cdText(d){var t=new Date();t=new Date(t.getFullYear(),t.getMonth(),t.getDate());var n=Math.round((dayDate(d)-t)/864e5);return n>0?'Còn '+n+' ngày':n===0?'Hôm nay':'Đã qua'}
function planner(){
  if(!vN||!hero)return;
  var d=curDayN(),Dd=D[d],its=itemsFor(d),pend=its.filter(function(x){return !x.done}),done=its.length-pend.length;
  phS.hidden=true;
  if(pall){phS.textContent='Bangkok – Koh Larn · 12–18/01/2027';if(phA){phA.hidden=false;phA.textContent='Nhóm theo khu vực, cùng dữ liệu với Timeline'}}
  else{phS.textContent=Dd.dow+', '+d+'/01/2027 · '+Dd.title;
  if(phA){phA.hidden=!Dd.area;phA.textContent=Dd.area?'Trục: '+Dd.area:''}}
  /* banner */
  hero.textContent='';hero.hidden=pall;sum.hidden=pall;if(pall)return;
  var img=null,cvd=ov['cv'+d];if(cvd&&okId(cvd.cover))img=blobUrl(cvd.cover,900);
  /* banner độc lập: chỉ dùng ảnh bìa đã chọn, không tự lấy ảnh trong các mục */
  var bi=el('img','pbg');bi.alt='';bi.decoding='async';bi.src=img||('img/'+BG[(d-12+BG.length*3)%BG.length]+'.webp');hero.appendChild(bi);hero.appendChild(el('span','pshade'));
  var nx=pend.length?pend[(skipN[d]||0)%pend.length]:null;
  var top=el('div','ptop'),chs=el('span','pchip',nx?'Tiếp theo':'Đã xong hết');top.appendChild(chs);
  if(nx&&nx.lbl)top.appendChild(el('span','pchip',nx.lbl));
  if(nx&&(skipN[d]||0)>0){var bk=el('button','pchip pback');bk.type='button';bk.innerHTML=ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',14)+'<span>Quay lại mục trước</span>';bk.addEventListener('click',function(){skipN[d]=Math.max(0,(skipN[d]||0)-1);planner()});top.appendChild(bk)}
  var ce=el('button','pchip pcd pcv');ce.type='button';ce.setAttribute('aria-haspopup','menu');ce.setAttribute('aria-expanded','false');
  ce.innerHTML=ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',14)+'<span>Sửa ảnh bìa</span>';
  top.appendChild(ce);
  var cm=el('div','pcm');cm.hidden=true;cm.setAttribute('role','menu');
  function cmClose(){cm.hidden=true;ce.setAttribute('aria-expanded','false')}
  function cmItem(svg,label,fn){var b=el('button','qci');b.type='button';b.setAttribute('role','menuitem');b.innerHTML=ic(svg,20);b.appendChild(el('span','qct',label));b.addEventListener('click',function(ev){ev.stopPropagation();cmClose();fn()});cm.appendChild(b)}
  cmItem('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>','Chụp ảnh bìa',function(){pickCover(d,true)});
  cmItem('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>','Chọn ảnh từ thư viện',function(){pickCover(d,false)});
  cmItem('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="8" r="1.5"/>','Chọn từ Media',function(){coverFromMedia(d)});
  if(cvd&&okId(cvd.cover))cmItem('<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>','Dùng lại ảnh mặc định',function(){resetCover(d)});
  ce.addEventListener('click',function(ev){ev.stopPropagation();var o=cm.hidden;cm.hidden=!o;ce.setAttribute('aria-expanded',o?'true':'false')});
  cm.addEventListener('click',function(ev){ev.stopPropagation()});
  hero.addEventListener('click',function(ev){if(!cm.hidden&&!cm.contains(ev.target)&&ev.target!==ce&&!ce.contains(ev.target))cmClose()});
  hero.appendChild(cm);hero.appendChild(top);
  var tx=el('div','ptx');
  tx.appendChild(el('h3',null,nx?(nx.text||'(chưa đặt tên)'):'Cả ngày đã xong'));
  tx.appendChild(el('p',null,nx?(nx.note||Dd.loc):Dd.title+' · '+Dd.loc));
  var bt=el('div','pbt');
  function pb(cls,label,svg,fn){var b=el('button',cls);b.type='button';b.innerHTML=(svg?ic(svg,16):'')+'<span>'+label+'</span>';b.addEventListener('click',fn);bt.appendChild(b);return b}
  if(nx){
    pb('pb1','Xong','<path d="M5 12.5l4.5 4.5L19 7.5"/>',function(){skipN[d]=0;toggleDone(nx)});
    pb('pb2','Chi tiết','<path d="M9 5l7 7-7 7"/>',function(){openPop(d,nx)});
    if(pend.length>1)pb('pb3','Bỏ qua','<path d="M5 5l7 7-7 7M13 5l7 7-7 7"/>',function(){
      var prev=skipN[d]||0,name=nx.text||'mục này';
      var go=function(){skipN[d]=prev+1;planner();if(window.BKKUX&&BKKUX.toast)BKKUX.toast('Đã bỏ qua "'+name+'".',function(){skipN[d]=prev;planner()})};
      if(window.BKKUX&&BKKUX.confirm)BKKUX.confirm({title:'Bỏ qua mục này?',text:'"'+name+'" sẽ chuyển xuống cuối hàng chờ, chưa bị xoá. Cậu có thể hoàn tác ngay sau đó.',ok:'Bỏ qua',danger:false}).then(function(yes){if(yes)go()});
      else go()});
  }else{
    pb('pb2','Thêm mục','<path d="M12 5v14M5 12h14"/>',function(){openPop(d,null)});
    if(its.length)pb('pb3','Làm lại','<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',function(){if(!ready)return;its.forEach(function(x){if(x.done)saveMeta(x,{done:0})});renderAll()});
  }
  tx.appendChild(bt);hero.appendChild(tx);
  /* tiến độ */
  sum.textContent='';
  var l=el('span','psl',its.length?('Xong '+done+'/'+its.length+' mục'):'Chưa có mục nào'),pr=el('span','psb'),pf=el('i');pf.style.width=(its.length?Math.round(done/its.length*100):0)+'%';pr.appendChild(pf);
  var np=its.filter(function(x){return x.photos.filter(okId).length}).length;
  sum.appendChild(l);sum.appendChild(pr);sum.appendChild(el('span','psp',np?np+' có ảnh':''));
}
/* ảnh bìa mỗi ngày: lưu ở plan/cv<ngày> = {day,cover:<id ảnh>} */
var cvIn=el('input');cvIn.type='file';cvIn.accept='image/*';cvIn.hidden=true;document.body.appendChild(cvIn);
var cvDay=0,cvBusy=false;
function pickCover(d,cap){if(cvBusy)return;if(!ready||!AS){say('Chưa sẵn sàng tải ảnh, thử lại sau vài giây.');return}cvDay=d;if(cap)cvIn.setAttribute('capture','environment');else cvIn.removeAttribute('capture');cvIn.value='';cvIn.click()}
function say(m){if(window.BKKUX&&BKKUX.toast)BKKUX.toast(m,null,4000);else pst.textContent=m}
cvIn.addEventListener('change',async function(){
  var f=cvIn.files&&cvIn.files[0];if(!f||!AS||cvBusy)return;
  var d=cvDay,id='cv'+d,prev=ov[id]?Object.assign({},ov[id]):null;cvBusy=true;say('Đang tải ảnh bìa…');
  try{
    var b=await shrink(f),r=await AS.upload(b,{from:'lich'});
    var o={day:d,cover:r.id,t:Date.now()};ov[id]=o;persist(id,o);planner();
    if(prev&&prev.cover&&!prev.pick)mdrop([prev.cover],'lich');
    if(window.BKKUX&&BKKUX.toast)BKKUX.toast('Đã đổi ảnh bìa.',function(){if(prev){ov[id]=prev;persist(id,prev)}else{delete ov[id];dropDoc(id)}planner()});
  }catch(e){say('Không tải được ảnh bìa.')}
  cvBusy=false;
});
/* chọn ảnh bìa từ ảnh đã có trong Media (không tải lại, không xoá ảnh cũ khỏi Media) */
function coverFromMedia(d){
  var M=window.BKKMedia;if(!M||!M.list){say('Chưa mở được Media.');return}
  var imgs=M.list(),ov2=el('div','cpk'),bx=el('div','cpkb'),hd=el('div','cpkh');
  ov2.setAttribute('role','dialog');ov2.setAttribute('aria-modal','true');ov2.setAttribute('aria-label','Chọn ảnh bìa từ Media');
  hd.appendChild(el('b',null,'Chọn ảnh bìa'));var x=el('button','pmx','×');x.type='button';x.setAttribute('aria-label','Đóng');hd.appendChild(x);
  var gr=el('div','cpkg');
  function close(){ov2.remove();document.removeEventListener('keydown',esc,true)}
  function esc(e){if(e.key==='Escape'){e.stopPropagation();close()}}
  document.addEventListener('keydown',esc,true);
  x.addEventListener('click',close);ov2.addEventListener('click',function(e){if(e.target===ov2)close()});
  if(!imgs.length)gr.appendChild(el('p','cpke','Chưa có ảnh nào trong Media.'));
  imgs.forEach(function(o,k){
    var b=el('button','cpkt');b.type='button';b.setAttribute('aria-label','Ảnh '+(k+1));
    var im=el('img');im.src=M.thumb(o.img);im.alt='';im.loading='lazy';im.decoding='async';b.appendChild(im);
    b.addEventListener('click',function(){close();setCoverPick(d,o.img)});gr.appendChild(b)});
  bx.appendChild(hd);bx.appendChild(gr);ov2.appendChild(bx);document.body.appendChild(ov2);
}
function setCoverPick(d,id){
  if(!ready){say('Đang kết nối, thử lại sau vài giây.');return}
  var k='cv'+d,prev=ov[k]?Object.assign({},ov[k]):null;
  var o={day:d,cover:id,pick:1,t:Date.now()};ov[k]=o;persist(k,o);planner();
  if(prev&&prev.cover&&!prev.pick&&prev.cover!==id)mdrop([prev.cover],'lich');
  if(window.BKKUX&&BKKUX.toast)BKKUX.toast('Đã đổi ảnh bìa.',function(){if(prev){ov[k]=prev;persist(k,prev)}else{delete ov[k];dropDoc(k)}planner()});
}
function dropDoc(id){if(db){try{db.collection('plan').doc(id).delete().catch(function(){})}catch(e){}}else lsSet()}
function resetCover(d){
  var id='cv'+d,prev=ov[id];if(!prev)return;
  delete ov[id];dropDoc(id);planner();
  if(window.BKKUX&&BKKUX.toast)BKKUX.toast('Đã dùng lại ảnh mặc định.',function(){ov[id]=prev;persist(id,prev);planner()});
}
window.addEventListener('hashchange',function(){skipN={};planner()});
/* cho trang chủ dùng lại dữ liệu kế hoạch */
window.BKKPlan={items:itemsFor,toggle:function(it){if(!ready)return false;toggleDone(it);return true},open:function(d,it){openPop(+d,it||null)},isReady:function(){return ready},
  slotIc:function(it){var k=key(it.lbl);return TIME.test(it.lbl)?'clock':SLE[cls(k)]}};
/* init */
renderAll();
setTimeout(function(){if(!ready){lsGet();ready=true;setStatus('local');renderAll()}},8000);
(async function(){
  try{if(window.claude&&window.claude.use)AS=await window.claude.use('assets')}catch(e){}
  if(AS&&ready)renderAll();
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
;
/* todo.js — tab "To do" kiểu Trello: cột, thẻ kéo thả, popup chi tiết (nhãn, thành viên, hạn, mô tả, checklist, ảnh, bình luận, lưu trữ).
   Dữ liệu ở collection 'todo' (đồng bộ nhóm): thẻ cũ b0.. / n.. giữ nguyên và được bổ sung trường mới; 'cfg' = cột + tên nhãn; 'm..' = bình luận.
   Mỗi thẻ gửi lên máy chủ qua URL nên giới hạn dung lượng (LIM); bình luận lưu riêng từng doc nên không tính vào giới hạn. */
(function(){
var root=document.getElementById('todo');if(!root)return;
var BASE=['Vé bay HCM → BKK sáng 12/01 và BKK → HCM 18/01 (giờ bay)','Khách sạn Bangkok: 12→14/01 và 15→18/01 (cùng hoặc khác khách sạn)','Khách sạn Koh Larn đêm 14/01','Taxi BKK → Pattaya và giờ tàu ra Koh Larn (đến trưa 14/01)','Giờ tàu Koh Larn → Pattaya ngày 15/01 và cách về BKK','Kế hoạch cho 13/01, 16/01, 17/01'];
var M=['Lâm','Mai','Công','Tiên','Bảo','Jen'],COL=['#7c5cbf','#14a38b','#c9783c','#46557a','#b8643f','#a0587c'];
var LC=['#F5B5A8','#F8CFA0','#F6E08B','#BFE3A8','#A6E3D4','#B3D3F5','#D3C4F0','#F2BCD8'];
var LN0=['Quan trọng','Đặt vé','Chỗ ở','Ăn uống','Di chuyển','Vui chơi','Giấy tờ','Khác'];
var LS0=[['l1','Cần làm'],['l2','Đang làm'],['l3','Đã chốt']],DONE='l3';
var LIM=3000,K='thai-todo3';
var ov={},pend={},wt={},db=null,AS=null,ready=false,pop=null,dragging=false,showArch=false,flt={q:'',me:false,lb:-1},addIn=null,renameL=null;

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function btn(c,x,fn){var b=el('button',c,x);b.type='button';if(fn)b.onclick=fn;return b}
function svg(p,s){return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',list:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',msg:'<path d="M4 5h16v11H9l-5 4z"/>',img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>',desc:'<path d="M4 7h16M4 12h16M4 17h10"/>'};
function me(){return (window.BKK&&window.BKK.who&&window.BKK.who())||''}
function meIdx(){return M.indexOf(me())}
function av(i){var a=el('span','av',M[i].charAt(0));a.style.background=COL[i];a.setAttribute('data-n',M[i]);if(window.BKKAvatar)window.BKKAvatar.paint(a,M[i]);return a}
var st=document.getElementById('todo-st'),stBase='',stT=null;
function setSt(m){stBase=m==='db'?'Đồng bộ chung: cả nhóm cùng thấy và chỉnh sửa.':m==='local'?'Chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…';if(st)st.textContent=stBase}
function flash(t){if(!st)return;st.textContent=t;clearTimeout(stT);stT=setTimeout(function(){st.textContent=stBase},5000)}
function twoStep(b,label,fn){var armed=false,tm=null,t0=b.textContent;b.onclick=function(){if(!armed){armed=true;b.textContent=label;b.classList.add('arm');tm=setTimeout(function(){armed=false;b.textContent=t0;b.classList.remove('arm')},3500);return}clearTimeout(tm);fn()}}

/* ---------- dữ liệu ---------- */
function lsGet(){try{var r=JSON.parse(localStorage.getItem(K)||'null');if(r&&typeof r==='object'){ov=r;return}}catch(e){}
  try{var o=JSON.parse(localStorage.getItem('thai-todo2')||'null');if(o&&typeof o==='object'&&!Array.isArray(o))ov=o}catch(e){}}
function lsSet(){try{localStorage.setItem(K,JSON.stringify(ov))}catch(e){}}
function cfg(){var c=ov.cfg||{};var ls=Array.isArray(c.ls)&&c.ls.length?c.ls:LS0;if(!ls.some(function(l){return l[0]===DONE}))ls=ls.concat([[DONE,'Đã chốt']]);
  var lb=LN0.map(function(n,i){return (c.lb&&c.lb[i])||n});return {ls:ls,lb:lb}}
function listOk(id){return cfg().ls.some(function(l){return l[0]===id})}
function cards(){
  var out=[],mx={};
  function mk(id,o,i,t){
    var ls=o.ls&&listOk(o.ls)?o.ls:(o.done?DONE:'l1');
    return {id:id,text:o.text!=null?String(o.text):(t||''),desc:o.desc||'',ls:ls,lb:o.lb||[],mb:o.mb||[],du:o.du||'',cv:o.cv==null?-1:o.cv,ck:o.ck||[],im:o.im||[],ar:!!o.ar,
      o:typeof o.o==='number'?o.o:(i!=null?i*10:1000+(o.t||0)/1e10),by:o.by||'',t:o.t||0};
  }
  BASE.forEach(function(t,i){var id='b'+i,o=ov[id]||{};if(o.del)return;out.push(mk(id,o,i,t))});
  Object.keys(ov).forEach(function(id){var o=ov[id];if(id.charAt(0)!=='n'||!o||o.del||!o.text)return;out.push(mk(id,o))});
  return out;
}
function comments(){var m={};Object.keys(ov).forEach(function(id){var o=ov[id];if(id.charAt(0)==='m'&&o&&o.c){(m[o.c]=m[o.c]||[]).push({id:id,w:o.w,x:o.x,t:o.t||0})}});Object.keys(m).forEach(function(k){m[k].sort(function(a,b){return b.t-a.t})});return m}
function byId(id){return cards().filter(function(c){return c.id===id})[0]}
function writeDoc(id,doc){
  if(db){try{var r=db.collection('todo').doc(id).set(doc);if(r&&r.catch)r.catch(function(){flash('Chưa lưu được lên máy chủ. Thử lại sau.')})}catch(e){}}else lsSet();
}
function flushId(id){clearTimeout(wt[id]);delete wt[id];if(pend[id]){var d=pend[id];delete pend[id];writeDoc(id,d)}}
function flushAll(){Object.keys(pend).forEach(flushId)}
/* sửa thẻ: p = các trường đổi; defer = gom lại, gửi sau 0,7 giây (gõ chữ) */
function patch(id,p,defer){
  var cur=pend[id]||ov[id]||{},n={};for(var k in cur)n[k]=cur[k];for(var k2 in p)n[k2]=p[k2];
  if(p.ls!==undefined)n.done=(p.ls===DONE);
  if(id.charAt(0)==='n'&&!n.t)n.t=Date.now();
  if(id.charAt(0)==='b'&&n.text==null){var bi=+id.slice(1);n.text=BASE[bi]}
  if(encodeURIComponent(JSON.stringify(n)).length>LIM){flash('Thẻ đã đầy dung lượng lưu. Rút gọn mô tả hoặc bớt mục checklist.');return false}
  ov[id]=n;pend[id]=n;
  clearTimeout(wt[id]);
  if(defer)wt[id]=setTimeout(function(){flushId(id)},700);else flushId(id);
  render();return true;
}
function saveCfg(c){ov.cfg=c;writeDoc('cfg',c);render()}
function newId(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function nextOrd(ls){var m=0;cards().forEach(function(c){if(c.ls===ls&&c.o>m)m=c.o});return m+10}
function addCard(ls,text){
  text=String(text||'').trim().slice(0,120);if(!text)return false;
  var id=newId('n');
  return patch(id,{text:text,ls:ls,o:nextOrd(ls),by:me(),t:Date.now()});
}
function delCard(c){
  if(c.id.charAt(0)==='n'){
    delete ov[c.id];delete pend[c.id];
    if(db){try{db.collection('todo').doc(c.id).delete().catch(function(){})}catch(e){}}else lsSet();
  }else patch(c.id,{del:1});
  Object.keys(ov).forEach(function(k){var o=ov[k];if(k.charAt(0)==='m'&&o&&o.c===c.id){delete ov[k];if(db){try{db.collection('todo').doc(k).delete().catch(function(){})}catch(e){}}}});
  if(!db)lsSet();
  render();
}
/* xoá có hộp xác nhận + thông báo hoàn tác */
function mdrop(ids,from,pg){return window.BKKMedia&&window.BKKMedia.dropFrom?window.BKKMedia.dropFrom(ids,from,pg):function(){}}
function askDelCard(c){
  var snap=ov[c.id]?JSON.parse(JSON.stringify(ov[c.id])):null,cms={};
  Object.keys(ov).forEach(function(k){var o=ov[k];if(k.charAt(0)==='m'&&o&&o.c===c.id)cms[k]=JSON.parse(JSON.stringify(o))});
  return BKKUX.del({title:'Xoá việc này?',text:c.text,done:'Đã xoá việc.',run:function(){
    if(pop&&pop.id===c.id)closePop();
    delCard(c);var rs=mdrop(c.im||[],'cancho');
    return function(){
      rs();
      if(c.id.charAt(0)==='n'){if(snap){ov[c.id]=snap;writeDoc(c.id,snap)}}else patch(c.id,{del:0});
      Object.keys(cms).forEach(function(k){ov[k]=cms[k];writeDoc(k,cms[k])});
      if(!db)lsSet();render();if(pop)buildPop();
    };
  }});
}
function askDelComment(m){
  var snap=JSON.parse(JSON.stringify(ov[m.id]||m));
  return BKKUX.del({title:'Xoá bình luận?',text:(m.x||'').slice(0,80),done:'Đã xoá bình luận.',run:function(){
    delComment(m.id);
    return function(){ov[m.id]=snap;writeDoc(m.id,snap);if(!db)lsSet();render();if(pop)buildPop()};
  }});
}
function addComment(cid,text){
  text=String(text||'').trim().slice(0,300);if(!text)return;
  var id=newId('m'),o={c:cid,w:me()||'?',x:text,t:Date.now()};ov[id]=o;writeDoc(id,o);render();if(pop)buildPop();
}
function delComment(id){delete ov[id];if(db){try{db.collection('todo').doc(id).delete().catch(function(){})}catch(e){}}else lsSet();render();if(pop)buildPop()}

/* ---------- ngày hạn ---------- */
function dueInfo(c){
  if(!c.du)return null;var p=c.du.split('-');if(p.length<3)return null;
  var d=new Date(+p[0],+p[1]-1,+p[2]),t=new Date();t.setHours(0,0,0,0);
  var diff=Math.round((d-t)/864e5),cls=c.ls===DONE?'ok':diff<0?'late':diff<=1?'soon':'';
  return {txt:(+p[2])+'/'+(+p[1]),cls:cls,diff:diff};
}
/* biến URL trong văn bản thành liên kết bấm được (chỉ http/https) */
function linkify(txt,into){
  var re=/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi,last=0,m;txt=String(txt||'');
  while((m=re.exec(txt))){
    var u=m[0],tail='';
    while(/[.,;:!?)\]}]$/.test(u)){tail=u.slice(-1)+tail;u=u.slice(0,-1)}
    if(m.index>last)into.appendChild(document.createTextNode(txt.slice(last,m.index)));
    var a=document.createElement('a');a.className='td-a';a.textContent=u;a.href=/^www\./i.test(u)?'https://'+u:u;a.target='_blank';a.rel='noopener noreferrer';
    a.addEventListener('click',function(e){e.stopPropagation()});
    into.appendChild(a);if(tail)into.appendChild(document.createTextNode(tail));
    last=m.index+m[0].length;
  }
  if(last<txt.length)into.appendChild(document.createTextNode(txt.slice(last)));
  return into;
}
function ago(t){if(!t)return '';var s=(Date.now()-t)/1000;if(s<60)return 'vừa xong';if(s<3600)return Math.floor(s/60)+' phút trước';if(s<86400)return Math.floor(s/3600)+' giờ trước';var d=new Date(t);return d.getDate()+'/'+(d.getMonth()+1)}

/* ---------- bảng ---------- */
var bar=el('div','td-bar'),sum=el('div','td-sum'),board=el('div','td-list'),arch=el('div','td-arch');
root.textContent='';root.appendChild(bar);root.appendChild(sum);root.appendChild(board);root.appendChild(arch);
bar.hidden=true;/* bỏ thanh tìm thẻ / Của tôi / lọc nhãn */
var qa=el('form','td-qa'),qi=document.createElement('input');qi.className='td-q';qi.type='text';qi.maxLength=120;qi.placeholder='Thêm việc mới…';qi.setAttribute('aria-label','Việc mới');qi.autocomplete='off';
var qb=el('button','td-ab','Thêm');qb.type='submit';qa.appendChild(qi);qa.appendChild(qb);
qa.addEventListener('submit',function(e){e.preventDefault();if(addCard('l1',qi.value)){qi.value='';qi.focus()}});
root.insertBefore(qa,bar);
function render(){if(dragging)return;renderBoard();renderArch();if(pop&&!typing())buildPop()}
function typing(){var a=document.activeElement;return pop&&a&&pop.ov.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName)}
function pass(c){
  if(flt.me){var mi=meIdx();if(mi<0||c.mb.indexOf(mi)<0)return false}
  if(flt.lb>=0&&c.lb.indexOf(flt.lb)<0)return false;
  if(flt.q){var s=(c.text+' '+c.desc+' '+c.ck.map(function(x){return x[0]}).join(' ')).toLowerCase();if(s.indexOf(flt.q)<0)return false}
  return true;
}
function renderBoard(){
  var C=cfg(),all=cards(),live=all.filter(function(c){return !c.ar}),cm=comments();
  var done=live.filter(function(c){return c.ls===DONE}).length;
  sum.textContent=live.length?done+'/'+live.length+' việc đã xong':'';
  board.textContent='';
  var shown=live.filter(pass).sort(function(a,b){return ((a.ls===DONE)-(b.ls===DONE))||(a.o-b.o)});
  shown.forEach(function(c){board.appendChild(cardEl(c,cm[c.id]||[],C))});
  if(!shown.length)board.appendChild(el('div','td-empty',live.length?'Không có việc khớp.':'Chưa có việc nào. Thêm ở ô phía trên.'));
}
function cardEl(c,cm,C){
  var d=el('div','td-card'+(c.ls===DONE?' dn':''));d.setAttribute('data-id',c.id);d.tabIndex=0;d.setAttribute('role','button');d.setAttribute('aria-label','Mở '+c.text);
  if(c.cv>=0)d.style.borderLeft='6px solid '+LC[c.cv];
  var ck=btn('td-ck0',null,function(e){e.stopPropagation();var nl=c.ls===DONE?'l1':DONE;patch(c.id,{ls:nl,o:nextOrd(nl)})});
  ck.setAttribute('role','checkbox');ck.setAttribute('aria-checked',c.ls===DONE);ck.setAttribute('aria-label','Đã xong: '+c.text);if(c.ls===DONE)ck.innerHTML=svg(IC.check,16);
  ck.addEventListener('pointerdown',function(e){e.stopPropagation()});
  d.appendChild(ck);
  var mn=el('div','td-main');
  if(c.lb.length){var ll=el('div','td-ls');c.lb.forEach(function(i){var s=el('span','td-lb',C.lb[i]);s.style.background=LC[i];ll.appendChild(s)});mn.appendChild(ll)}
  mn.appendChild(el('div','td-ct',c.text));
  var bd=el('div','td-bd'),di=dueInfo(c);
  if(di){var b=el('span','td-bg '+di.cls);b.innerHTML=svg(IC.clock,13);b.appendChild(document.createTextNode(di.txt));bd.appendChild(b)}
  if(c.desc){var b2=el('span','td-bg');b2.innerHTML=svg(IC.desc,13);b2.setAttribute('aria-label','Có mô tả');bd.appendChild(b2)}
  if(c.ck.length){var dn=c.ck.filter(function(x){return x[1]}).length,b3=el('span','td-bg'+(dn===c.ck.length?' ok':''));b3.innerHTML=svg(IC.list,13);b3.appendChild(document.createTextNode(dn+'/'+c.ck.length));bd.appendChild(b3)}
  if(cm.length){var b4=el('span','td-bg');b4.innerHTML=svg(IC.msg,13);b4.appendChild(document.createTextNode(cm.length));bd.appendChild(b4)}
  if(c.im.length){var b5=el('span','td-bg');b5.innerHTML=svg(IC.img,13);b5.appendChild(document.createTextNode(c.im.length));bd.appendChild(b5)}
  if(c.mb.length){var mm=el('span','td-mb');c.mb.slice(0,4).forEach(function(i){mm.appendChild(av(i))});if(c.mb.length>4)mm.appendChild(el('span','td-more','+'+(c.mb.length-4)));bd.appendChild(mm)}
  if(bd.children.length)mn.appendChild(bd);
  d.appendChild(mn);
  d.addEventListener('click',function(){if(d._moved){d._moved=false;return}openPop(c.id)});
  d.addEventListener('keydown',function(e){if(e.target===d&&e.key==='Enter'){e.preventDefault();openPop(c.id)}});
  dragInit(d);
  BKKUX.swipe(d,{onDelete:function(){return askDelCard(c)}});
  return d;
}
function renderArch(){
  arch.textContent='';
  var a=cards().filter(function(c){return c.ar});
  if(!a.length)return;
  var h=btn('td-chip','Thẻ đã lưu trữ ('+a.length+')',function(){showArch=!showArch;renderArch()});h.setAttribute('aria-expanded',showArch);arch.appendChild(h);
  if(!showArch)return;
  a.forEach(function(c){
    var r=el('div','td-ar-row');r.appendChild(el('span','td-art',c.text));
    r.appendChild(btn('td-chip','Khôi phục',function(){patch(c.id,{ar:0})}));
    r.appendChild(btn('td-chip','Mở',function(){openPop(c.id)}));
    arch.appendChild(r);
  });
}

/* ---------- kéo thả thẻ ---------- */
function dragInit(card){
  var s=null;
  function lift(){s.on=true;card._moved=true;dragging=true;card.classList.add('lift');if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}}
  card.addEventListener('pointerdown',function(e){
    if(e.button>0)return;
    var r=card.getBoundingClientRect(),touch=e.pointerType==='touch';
    s={x:e.clientX,y:e.clientY,gx:e.clientX-r.left,gy:e.clientY-r.top,on:false,touch:touch,id:e.pointerId,tm:null};card._moved=false;
    if(touch)s.tm=setTimeout(function(){if(s&&!s.on){try{card.setPointerCapture(s.id)}catch(x){}lift()}},300);
    else{try{card.setPointerCapture(e.pointerId)}catch(x){}}
  });
  card.addEventListener('touchmove',function(e){if(s&&s.on&&e.cancelable)e.preventDefault()},{passive:false});
  card.addEventListener('pointermove',function(e){
    if(!s)return;
    if(!s.on){var d=Math.hypot(e.clientX-s.x,e.clientY-s.y);if(s.touch){if(d>8){clearTimeout(s.tm);s=null}return}if(d<6)return;lift()}
    var kids=[].slice.call(board.querySelectorAll('.td-card')).filter(function(k){return k!==card}),before=null;
    for(var j=0;j<kids.length;j++){var kr=kids[j].getBoundingClientRect();if(e.clientY<kr.top+kr.height/2){before=kids[j];break}}
    if(before){if(card.nextSibling!==before)board.insertBefore(card,before)}else if(card.nextSibling)board.appendChild(card);
    card.style.transform='none';var r=card.getBoundingClientRect();
    card.style.transform='translate(0,'+(e.clientY-s.gy-r.top)+'px)';
    if(e.clientY<70)window.scrollBy(0,-14);else if(e.clientY>innerHeight-110)window.scrollBy(0,14);
  });
  function end(){
    if(!s)return;clearTimeout(s.tm);var was=s.on;s=null;
    card.classList.remove('lift');card.style.transform='';
    if(!was)return;
    dragging=false;
    var sib=[].slice.call(board.querySelectorAll('.td-card')),i=sib.indexOf(card);
    function ordOf(n){var c=byId(n.getAttribute('data-id'));return c?c.o:null}
    var prev=i>0?ordOf(sib[i-1]):null,next=i<sib.length-1?ordOf(sib[i+1]):null,o;
    if(prev!=null&&next!=null)o=(prev+next)/2;else if(prev!=null)o=prev+10;else if(next!=null)o=next-10;else o=10;
    if(prev!=null&&next!=null&&Math.abs(next-prev)<1e-6)o=prev+1e-4;
    patch(card.getAttribute('data-id'),{o:o});
    setTimeout(function(){card._moved=false},60);
  }
  card.addEventListener('pointerup',end);card.addEventListener('pointercancel',end);
  card.addEventListener('contextmenu',function(e){e.preventDefault()});
}

/* ---------- popup chi tiết thẻ ---------- */
var STK=[];
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&STK.length){e.stopPropagation();STK[STK.length-1]()}},true);
function openPop(id){
  closePop();
  var ov2=el('div','td-ov'),box=el('div','td-pop');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Chi tiết thẻ');
  ov2.appendChild(box);
  var prev=document.activeElement;
  pop={id:id,ov:ov2,box:box,edit:null,prev:prev};
  ov2.addEventListener('pointerdown',function(e){ov2._d=e.target===ov2});
  ov2.addEventListener('click',function(e){if(e.target===ov2&&ov2._d)closePop()});
  document.body.appendChild(ov2);document.documentElement.classList.add('gl-lock');
  STK.push(closePop);
  buildPop();
}
function closePop(){
  if(!pop)return;flushId(pop.id);
  var p=pop;pop=null;STK=STK.filter(function(f){return f!==closePop});
  p.ov.remove();document.documentElement.classList.remove('gl-lock');
  try{p.prev&&p.prev.isConnected&&p.prev.focus()}catch(e){}
  render();
}
function buildPop(){
  if(!pop)return;
  var c=byId(pop.id);if(!c){closePop();return}
  var C=cfg(),box=pop.box,sc=box.scrollTop;box.textContent='';
  if(c.cv>=0){var cv=el('div','td-pcv');cv.style.background=LC[c.cv];box.appendChild(cv)}
  var hd=el('div','td-ph');
  var ti=document.createElement('textarea');ti.className='td-pt';ti.rows=1;ti.maxLength=120;ti.value=c.text;ti.setAttribute('aria-label','Tên thẻ');
  function grow(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
  ti.addEventListener('input',function(){grow(ti);var v=ti.value.replace(/\n/g,' ');if(v.trim())patch(c.id,{text:v.slice(0,120)},true)});
  ti.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();ti.blur()}});
  ti.addEventListener('blur',function(){flushId(c.id)});
  var x=btn('td-px','',closePop);x.innerHTML=svg(IC.x,18);x.setAttribute('aria-label','Đóng');
  hd.appendChild(ti);hd.appendChild(x);box.appendChild(hd);
  var sub=el('div','td-psub');
  var dnb=btn('td-chip'+(c.ls===DONE?' on':''),c.ls===DONE?'✓ Đã xong':'Đánh dấu đã xong',function(){var nl=c.ls===DONE?'l1':DONE;patch(c.id,{ls:nl,o:nextOrd(nl)});buildPop()});dnb.setAttribute('aria-pressed',c.ls===DONE);
  sub.appendChild(dnb);if(c.by)sub.appendChild(el('span','td-by','tạo bởi '+c.by));box.appendChild(sub);

  /* hàng nút thêm vào thẻ */
  var ac=el('div','td-acts');
  function act(k,label){var b=btn('td-chip'+(pop.edit===k?' on':''),label,function(){pop.edit=pop.edit===k?null:k;buildPop()});b.setAttribute('aria-expanded',pop.edit===k);ac.appendChild(b)}
  act('lb','Nhãn');act('mb','Thành viên');act('du','Hạn');act('cv','Bìa');
  ac.appendChild(btn('td-chip','Checklist',function(){if(!c.ck.length){if(patch(c.id,{ck:[['',0]]})){pop.focusCk=0;buildPop()}}else{var e=box.querySelector('.td-cki');if(e)e.focus()}}));
  ac.appendChild(btn('td-chip','Ảnh',function(){var f=box.querySelector('.td-file');if(f)f.click()}));
  box.appendChild(ac);

  /* trình chỉnh nội tuyến */
  if(pop.edit==='lb'){
    var e1=el('div','td-ed');e1.appendChild(el('div','td-el','Chọn nhãn (bấm bút để đổi tên)'));
    C.lb.forEach(function(n,i){
      var r=el('div','td-lr'),on=c.lb.indexOf(i)>=0;
      var b=btn('td-lbtn'+(on?' on':''),null,function(){var a=c.lb.slice(),k=a.indexOf(i);if(k>=0)a.splice(k,1);else a.push(i);patch(c.id,{lb:a});buildPop()});
      b.style.background=LC[i];b.setAttribute('aria-pressed',on);b.appendChild(el('span',null,n));if(on){var ck=el('i');ck.innerHTML=svg(IC.check,16);b.appendChild(ck)}
      var pe=btn('td-lpe','✎',function(){
        var inp=document.createElement('input');inp.className='td-in';inp.value=n;inp.maxLength=16;inp.setAttribute('aria-label','Tên nhãn');
        r.textContent='';r.appendChild(inp);inp.focus();inp.select();
        function fin(){var v=inp.value.trim();if(v&&v!==n){var lbs=(ov.cfg&&ov.cfg.lb||[]).slice();while(lbs.length<8)lbs.push('');lbs[i]=v;saveCfg({ls:C.ls,lb:lbs})}buildPop()}
        inp.addEventListener('keydown',function(ev){if(ev.key==='Enter')fin();else if(ev.key==='Escape')buildPop()});inp.addEventListener('blur',fin);
      });pe.setAttribute('aria-label','Đổi tên nhãn '+n);
      r.appendChild(b);r.appendChild(pe);e1.appendChild(r);
    });
    box.appendChild(e1);
  }else if(pop.edit==='mb'){
    var e2=el('div','td-ed');e2.appendChild(el('div','td-el','Thành viên tham gia'));var g=el('div','td-mg');
    M.forEach(function(n,i){var on=c.mb.indexOf(i)>=0,b=btn('td-mbtn'+(on?' on':''),null,function(){var a=c.mb.slice(),k=a.indexOf(i);if(k>=0)a.splice(k,1);else a.push(i);patch(c.id,{mb:a});buildPop()});
      b.setAttribute('aria-pressed',on);b.appendChild(av(i));b.appendChild(el('span',null,n));g.appendChild(b)});
    e2.appendChild(g);box.appendChild(e2);
  }else if(pop.edit==='du'){
    var e3=el('div','td-ed');e3.appendChild(el('div','td-el','Ngày hạn'));
    var di=document.createElement('input');di.type='date';di.className='td-in';di.value=c.du;di.setAttribute('aria-label','Ngày hạn');
    di.onchange=function(){patch(c.id,{du:di.value});buildPop()};e3.appendChild(di);
    if(c.du)e3.appendChild(btn('td-chip','Bỏ hạn',function(){patch(c.id,{du:''});buildPop()}));
    box.appendChild(e3);
  }else if(pop.edit==='cv'){
    var e4=el('div','td-ed');e4.appendChild(el('div','td-el','Màu bìa'));var g2=el('div','td-cg');
    g2.appendChild(btn('td-cs td-cn0'+(c.cv<0?' on':''),'Không',function(){patch(c.id,{cv:-1});buildPop()}));
    LC.forEach(function(col,i){var b=btn('td-cs'+(c.cv===i?' on':''),'',function(){patch(c.id,{cv:i});buildPop()});b.style.background=col;b.setAttribute('aria-label','Bìa '+C.lb[i]);b.setAttribute('aria-pressed',c.cv===i);g2.appendChild(b)});
    e4.appendChild(g2);box.appendChild(e4);
  }

  /* tóm tắt nhãn / thành viên / hạn */
  if(c.lb.length||c.mb.length||c.du){
    var sm=el('div','td-sm');
    if(c.lb.length){var l1=el('div','td-ls');c.lb.forEach(function(i){var s=el('span','td-lb',C.lb[i]);s.style.background=LC[i];l1.appendChild(s)});sm.appendChild(l1)}
    if(c.mb.length){var m1=el('div','td-mb');c.mb.forEach(function(i){var w=el('span','td-mw');w.appendChild(av(i));w.appendChild(el('span',null,M[i]));m1.appendChild(w)});sm.appendChild(m1)}
    var di2=dueInfo(c);if(di2){var d1=el('span','td-bg big '+di2.cls);d1.innerHTML=svg(IC.clock,15);d1.appendChild(document.createTextNode(' Hạn '+di2.txt+(di2.cls==='late'?' · quá hạn':di2.cls==='soon'?(di2.diff===0?' · hôm nay':' · ngày mai'):'')));sm.appendChild(d1)}
    box.appendChild(sm);
  }

  /* mô tả */
  box.appendChild(el('div','td-sec','Mô tả'));
  var ds=document.createElement('textarea');ds.className='td-ds';ds.rows=3;ds.maxLength=1000;ds.placeholder='Thêm mô tả chi tiết…';ds.value=c.desc;ds.setAttribute('aria-label','Mô tả');
  var dsv=el('div','td-dsv');dsv.tabIndex=0;dsv.setAttribute('role','button');dsv.setAttribute('aria-label','Sửa mô tả');
  function showEdit(){dsv.hidden=true;ds.hidden=false;grow(ds);ds.focus();ds.setSelectionRange(ds.value.length,ds.value.length)}
  function showView(){linkify(ds.value,(dsv.textContent='',dsv));dsv.hidden=false;ds.hidden=true}
  ds.addEventListener('input',function(){grow(ds);patch(c.id,{desc:ds.value},true)});
  ds.addEventListener('blur',function(){flushId(c.id);if(ds.value.trim())showView()});
  dsv.addEventListener('click',function(e){if(e.target.closest('a'))return;showEdit()});
  dsv.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target===dsv){e.preventDefault();showEdit()}});
  box.appendChild(dsv);box.appendChild(ds);
  if(c.desc.trim())showView();else{dsv.hidden=true}

  /* checklist */
  if(c.ck.length){
    var dn=c.ck.filter(function(x){return x[1]}).length,pct=Math.round(dn/c.ck.length*100);
    var sh=el('div','td-sec','Checklist');var pc=el('span','td-pct',pct+'%');sh.appendChild(pc);box.appendChild(sh);
    var pr=el('div','td-prog');pr.setAttribute('role','progressbar');pr.setAttribute('aria-valuenow',pct);pr.setAttribute('aria-valuemin',0);pr.setAttribute('aria-valuemax',100);
    var pf=el('div','td-pf');pf.style.width=pct+'%';if(pct===100)pf.classList.add('full');pr.appendChild(pf);box.appendChild(pr);
    c.ck.forEach(function(it,k){
      var r=el('div','td-ck'+(it[1]?' dn':''));
      var cb=btn('td-cb2',null,function(){var a=c.ck.map(function(z){return z.slice()});a[k][1]=a[k][1]?0:1;patch(c.id,{ck:a});buildPop()});
      cb.setAttribute('role','checkbox');cb.setAttribute('aria-checked',!!it[1]);cb.setAttribute('aria-label',it[0]||'Mục '+(k+1));if(it[1])cb.innerHTML=svg(IC.check,14);
      var ti2=document.createElement('input');ti2.className='td-cki';ti2.value=it[0];ti2.maxLength=80;ti2.placeholder='Nội dung…';ti2.setAttribute('aria-label','Mục checklist '+(k+1));
      ti2.addEventListener('input',function(){var a=c.ck.map(function(z){return z.slice()});a[k][0]=ti2.value;c.ck=a;patch(c.id,{ck:a},true)});
      ti2.addEventListener('blur',function(){flushId(c.id)});
      ti2.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();addCk()}});
      var rm=btn('td-rm','',function(){var old=c.ck.map(function(z){return z.slice()}),a=c.ck.filter(function(z,j){return j!==k});BKKUX.del({title:'Xoá mục checklist?',text:it[0],done:'Đã xoá mục.',run:function(){patch(c.id,{ck:a});if(pop)buildPop();return function(){patch(c.id,{ck:old});if(pop)buildPop()}}})});rm.innerHTML=svg(IC.x,14);rm.setAttribute('aria-label','Xoá mục');
      r.appendChild(cb);r.appendChild(ti2);r.appendChild(rm);box.appendChild(r);
      if(pop.focusCk===k){setTimeout(function(){ti2.focus()},0);pop.focusCk=null}
    });
    function addCk(){if(c.ck.length>=30){flash('Tối đa 30 mục.');return}var a=c.ck.map(function(z){return z.slice()});a.push(['',0]);if(patch(c.id,{ck:a})){pop.focusCk=a.length-1;buildPop()}}
    var rowb=el('div','td-row');rowb.appendChild(btn('td-chip','＋ Thêm mục',addCk));
    var delck=btn('td-chip','Xoá checklist',function(){var old=c.ck.map(function(z){return z.slice()});BKKUX.del({title:'Xoá cả checklist?',text:old.length+' mục sẽ bị xoá.',done:'Đã xoá checklist.',run:function(){patch(c.id,{ck:[]});if(pop)buildPop();return function(){patch(c.id,{ck:old});if(pop)buildPop()}}})});rowb.appendChild(delck);box.appendChild(rowb);
  }

  /* ảnh */
  box.appendChild(el('div','td-sec','Ảnh đính kèm'));
  var ph=el('div','td-ph2');
  c.im.forEach(function(iid,k){
    var w=el('div','td-th'),im=el('img');im.src=window.blobUrl?window.blobUrl(iid,300):'';im.alt='Ảnh '+(k+1);im.loading='lazy';
    var o=btn('td-tho',null,function(){bigImg(iid)});o.setAttribute('aria-label','Xem ảnh '+(k+1));
    var rm=btn('td-rm','',function(){var old=c.im.slice();BKKUX.del({title:'Gỡ ảnh khỏi việc này?',text:'Ảnh cũng sẽ mất khỏi Media.',ok:'Gỡ',done:'Đã gỡ ảnh.',run:function(){patch(c.id,{im:old.filter(function(z,j){return j!==k})});var rs=mdrop([iid],'cancho');if(pop)buildPop();return function(){rs();patch(c.id,{im:old});if(pop)buildPop()}}})});rm.innerHTML=svg(IC.x,14);rm.setAttribute('aria-label','Gỡ ảnh '+(k+1));
    w.appendChild(im);w.appendChild(o);w.appendChild(rm);ph.appendChild(w);
  });
  var up=document.createElement('input');up.type='file';up.accept='image/*';up.multiple=true;up.hidden=true;up.className='td-file';
  var cam=document.createElement('input');cam.type='file';cam.accept='image/*';cam.setAttribute('capture','environment');cam.hidden=true;
  var um=el('div','td-um');um.setAttribute('role','status');
  function onFiles(fs){
    fs=[].slice.call(fs||[]);if(!fs.length)return;
    if(!AS){um.textContent='Cần kết nối máy chủ để tải ảnh.';return}
    (async function(){
      var fail=0;
      for(var k=0;k<fs.length;k++){
        var cur=byId(c.id);if(!cur)return;
        if(cur.im.length>=6){um.textContent='Tối đa 6 ảnh mỗi thẻ.';break}
        um.textContent='Đang tải ảnh '+(k+1)+'/'+fs.length+'…';
        try{var b=await shrink(fs[k]);var r=await AS.upload(b,{from:'cancho'});if(!patch(c.id,{im:cur.im.concat([r.id])}))break;if(pop&&pop.id===c.id)buildPop()}catch(e){fail++}
      }
      if(pop&&pop.id===c.id){var u2=pop.box.querySelector('.td-um');if(u2)u2.textContent=fail?('Có '+fail+' ảnh không tải được.'):''}
    })();
  }
  up.onchange=function(){var f=up.files;onFiles(f);up.value=''};cam.onchange=function(){var f=cam.files;onFiles(f);cam.value=''};
  ph.appendChild(up);ph.appendChild(cam);
  box.appendChild(ph);
  var rowa=el('div','td-row');rowa.appendChild(btn('td-chip','＋ Tải ảnh lên',function(){up.click()}));rowa.appendChild(btn('td-chip','Chụp ảnh',function(){cam.click()}));box.appendChild(rowa);box.appendChild(um);

  /* bình luận */
  box.appendChild(el('div','td-sec','Bình luận'));
  var cf=el('form','td-cf2'),ci=document.createElement('textarea');ci.className='td-ci';ci.rows=2;ci.maxLength=300;ci.placeholder='Viết bình luận…';ci.setAttribute('aria-label','Bình luận');
  var cs=el('button','td-chip on','Gửi');cs.type='submit';
  cf.appendChild(ci);cf.appendChild(cs);
  cf.addEventListener('submit',function(e){e.preventDefault();addComment(c.id,ci.value)});
  ci.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();addComment(c.id,ci.value)}});
  box.appendChild(cf);
  (comments()[c.id]||[]).forEach(function(m){
    var r=el('div','td-cm'),wi=M.indexOf(m.w);
    if(wi>=0)r.appendChild(av(wi));else r.appendChild(el('span','av','?'));
    var b=el('div','td-cmb'),h=el('div','td-cmh');h.appendChild(el('b',null,m.w));h.appendChild(el('small',null,ago(m.t)));b.appendChild(h);b.appendChild(linkify(m.x,el('div','td-cmt')));
    if(m.w===me()||me()==='Lâm'){var d=btn('td-link','Xoá',function(){askDelComment(m)});b.appendChild(d)}
    r.appendChild(b);box.appendChild(r);
  });

  /* cuối: lưu trữ, xoá */
  var ft=el('div','td-pf2');
  var ar=btn('td-chip',c.ar?'Khôi phục thẻ':'Lưu trữ thẻ',function(){patch(c.id,{ar:c.ar?0:1});if(!c.ar)closePop();else buildPop()});
  var dl=btn('td-chip td-danger','Xoá thẻ',function(){askDelCard(c)});
  ft.appendChild(ar);ft.appendChild(dl);box.appendChild(ft);
  box.scrollTop=sc;
  setTimeout(function(){grow(ti);grow(ds)},0);
}
function bigImg(id){
  var v=el('div','td-lb2'),im=el('img');im.src=window.blobUrl?window.blobUrl(id,1200):'';im.alt='Ảnh đính kèm';
  var x=btn('td-px','',null);x.innerHTML=svg(IC.x,18);x.setAttribute('aria-label','Đóng ảnh');
  function close(){v.remove();STK=STK.filter(function(f){return f!==close})}
  x.onclick=close;v.addEventListener('click',function(e){if(e.target===v)close()});
  v.appendChild(im);v.appendChild(x);document.body.appendChild(v);STK.push(close);x.focus();
}
function shrink(file){return new Promise(function(res,rej){
  var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){var m=1100,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    c.toBlob(function(b){b?res(b):rej(new Error('blob'))},'image/jpeg',0.7)};
  im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}

/* ---------- khởi động ---------- */
setSt('wait');render();
setTimeout(function(){if(!ready){lsGet();ready=true;setSt('local');render()}},8000);
(async function(){
  var d=null;
  try{if(window.claude&&window.claude.use){d=await window.claude.use('db');try{AS=await window.claude.use('assets')}catch(e){}}}catch(e){}
  if(!d){if(!ready){lsGet();ready=true;setSt('local');render()}return}
  db=d;ready=true;ov={};setSt('db');render();
  try{db.collection('todo').onSnapshot(function(snap){
    var m={};snap.docs.forEach(function(x){m[x.id]=x.data()});
    Object.keys(pend).forEach(function(id){m[id]=pend[id]});
    ov=m;render();
  })}catch(e){setSt('local')}
})();
window.addEventListener('pagehide',flushAll);
document.addEventListener('visibilitychange',function(){if(document.hidden)flushAll()});
})();
;
/* Sao lưu / khôi phục toàn bộ: chi tiêu, lịch, việc cần chốt, tỉ giá và ảnh. File .json tải về máy. */
(function(){
var COLS=['expenses','plan','todo'];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var btn=el('button','bkbtn','Sao lưu');btn.type='button';
var bar=document.querySelector('.bar');if(!bar)return;
bar.appendChild(btn);
var ov=el('div','bkov');ov.hidden=true;
var box=el('div','bkbox');
var h=el('b',null,'Sao lưu & khôi phục');
var msg=el('p','bkmsg','');
var b1=el('button','bkact','Tải bản sao lưu (kèm ảnh)');b1.type='button';
var b2=el('button','bkact alt','Khôi phục từ file');b2.type='button';
var fi=el('input');fi.type='file';fi.accept='application/json,.json';fi.hidden=true;
var cl=el('button','bkcl','Đóng');cl.type='button';
var ta=el('textarea','bkta');ta.rows=3;ta.placeholder='Nội dung sao lưu hiện ở đây. Để khôi phục: dán nội dung vào đây rồi bấm Khôi phục từ nội dung dán.';
var b3=el('button','bkact alt','Sao chép nội dung');b3.type='button';
var b4=el('button','bkact alt','Khôi phục từ nội dung dán');b4.type='button';
var b5=el('button','bkact','Đẩy sang web mới (kèm ảnh)');b5.type='button';b5.hidden=!!window.STANDALONE;
var note=el('p','bknote','Khôi phục sẽ ghi đè các mục trùng mã và thêm mục mới, không xoá mục đang có. Ảnh được tải lên lại.');
box.append(h,msg,b5,b1,b3,ta,b4,b2,fi,note,cl);ov.appendChild(box);document.body.appendChild(ov);
btn.addEventListener('click',function(){msg.textContent='';ov.hidden=false});
cl.addEventListener('click',function(){ov.hidden=true});
ov.addEventListener('click',function(e){if(e.target===ov)ov.hidden=true});
function say(t){msg.textContent=t}
function getDb(){return window.claude&&window.claude.use?window.claude.use('db'):Promise.resolve(null)}
function getAs(){return window.claude&&window.claude.use?window.claude.use('assets'):Promise.resolve(null)}
function once(db,c){return new Promise(function(res,rej){var done=false;var to=setTimeout(function(){if(!done)rej(new Error('timeout'))},15000);
  var u=db.collection(c).onSnapshot(function(s){if(done)return;done=true;clearTimeout(to);res(s.docs.map(function(d){return {id:d.id,data:d.data()}}));try{if(typeof u==='function')u()}catch(e){}})})}
function onceDoc(db,p){return new Promise(function(res,rej){var done=false;var to=setTimeout(function(){if(!done)rej(new Error('timeout'))},15000);
  var u=db.doc(p).onSnapshot(function(s){if(done)return;done=true;clearTimeout(to);res(s.exists?s.data():null);try{if(typeof u==='function')u()}catch(e){}})})}
function okId(id){return typeof id==='string'&&/^[A-Za-z0-9_-]{8,128}$/.test(id)}
function photoIds(o,out){
  if(!o||typeof o!=='object')return;
  ['imgs','photos'].forEach(function(k){if(Array.isArray(o[k]))o[k].forEach(function(x){if(okId(x)&&out.indexOf(x)<0)out.push(x)})});
}
function b64(blob){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=rej;r.readAsDataURL(blob)})}
async function fetchPhoto(id){
  if(window.fetchPhotoB64)return window.fetchPhotoB64(id);
  var r=await fetch(window.blobUrl(id));if(!r.ok)throw new Error('http');
  var bl=await r.blob();return {mime:bl.type||'image/jpeg',b64:await b64(bl)};
}
async function doExport(){
  b1.disabled=b2.disabled=true;
  try{
    var db=await getDb();
    if(!db){say('Đang chạy chế độ lưu trên máy, chưa có dữ liệu chung để sao lưu.');return}
    say('Đang đọc dữ liệu...');
    var out={app:'bkk-trip',version:1,exported:new Date().toISOString(),cols:{},rate:null,photos:{}};
    for(var i=0;i<COLS.length;i++){out.cols[COLS[i]]={};(await once(db,COLS[i])).forEach(function(d){out.cols[COLS[i]][d.id]=d.data})}
    out.rate=await onceDoc(db,'settings/rate');
    var ids=[];COLS.forEach(function(c){Object.keys(out.cols[c]).forEach(function(k){photoIds(out.cols[c][k],ids)})});
    var fail=0;
    for(var j=0;j<ids.length;j++){say('Đang lấy ảnh '+(j+1)+'/'+ids.length+'...');
      try{out.photos[ids[j]]=await fetchPhoto(ids[j])}catch(e){fail++}}
    var txt=JSON.stringify(out);ta.value=txt;var blob=new Blob([txt],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);
    var d=new Date();a.download='bkk-trip-backup-'+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'.json';
    document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);
    say('Xong, bấm Sao chép nội dung (hoặc file đã tải nếu máy cho phép): '+Object.keys(out.cols.expenses).length+' khoản chi, '+Object.keys(out.photos).length+' ảnh'+(fail?(' ('+fail+' ảnh không lấy được)'):'')+'.');
  }catch(e){say('Lỗi sao lưu: '+(e&&e.message||e))}
  finally{b1.disabled=b2.disabled=false}
}
function remap(o,map){
  var c=JSON.parse(JSON.stringify(o));
  ['imgs','photos'].forEach(function(k){if(Array.isArray(c[k]))c[k]=c[k].map(function(x){return map[x]!==undefined?map[x]:x}).filter(okId)});
  return c;
}
async function doImport(text){
  b1.disabled=b2.disabled=true;
  try{
    var j=JSON.parse(text);
    if(!j||j.app!=='bkk-trip'||!j.cols)throw new Error('File không đúng định dạng');
    var db=await getDb(),as=await getAs();
    if(!db){say('Chưa kết nối nơi lưu chung, không khôi phục được.'+(window.BACKEND_ERR?' Lý do: '+window.BACKEND_ERR:(window.STANDALONE?' (chưa đọc được config.js, thử Ctrl+F5)':' (trang này không phải bản github.io)')));return}
    var map={},ids=Object.keys(j.photos||{});
    if(ids.length&&!as){say('Không có chỗ tải ảnh lên, sẽ khôi phục dữ liệu không kèm ảnh.')}
    if(as){for(var k=0;k<ids.length;k++){say('Đang tải ảnh '+(k+1)+'/'+ids.length+'...');
      try{var p=j.photos[ids[k]];var bin=atob(p.b64),u=new Uint8Array(bin.length);for(var q=0;q<bin.length;q++)u[q]=bin.charCodeAt(q);
        var r=await as.upload(new Blob([u],{type:p.mime||'image/jpeg'}));map[ids[k]]=r.id}catch(e){}}}
    var n=0;
    for(var c=0;c<COLS.length;c++){var col=j.cols[COLS[c]]||{};var keys=Object.keys(col);
      for(var m=0;m<keys.length;m++){if(!/^[A-Za-z0-9_-]{1,80}$/.test(keys[m]))continue;
        say('Đang ghi '+COLS[c]+' '+(m+1)+'/'+keys.length+'...');
        await db.collection(COLS[c]).doc(keys[m]).set(remap(col[keys[m]],map));n++}}
    if(j.rate&&j.rate.v>0)await db.doc('settings/rate').set({v:Number(j.rate.v)});
    say('Đã khôi phục '+n+' mục, '+Object.keys(map).length+' ảnh. Tải lại trang nếu chưa thấy.');
  }catch(e){say('Lỗi khôi phục: '+(e&&e.message||e))}
  finally{b1.disabled=b2.disabled=false;fi.value=''}
}
b1.addEventListener('click',doExport);
b2.addEventListener('click',function(){fi.click()});
fi.addEventListener('change',function(){if(fi.files&&fi.files[0])fi.files[0].text().then(doImport)});
b3.addEventListener('click',function(){
  if(!ta.value){say('Bấm Tải bản sao lưu trước.');return}
  ta.focus();ta.select();var ok=false;
  try{ok=document.execCommand('copy')}catch(e){}
  if(!ok&&navigator.clipboard){navigator.clipboard.writeText(ta.value).then(function(){say('Đã sao chép.')},function(){say('Không tự sao chép được: nhấn giữ vào ô, chọn Chọn tất cả rồi Sao chép.')});return}
  say(ok?'Đã sao chép '+Math.round(ta.value.length/1024)+' KB.':'Không tự sao chép được: nhấn giữ vào ô, chọn Chọn tất cả rồi Sao chép.');
});
b4.addEventListener('click',function(){var t=ta.value.trim();if(!t){say('Dán nội dung sao lưu vào ô trước.');return}doImport(t)});

/* Chỉ dùng trong artifact: đẩy toàn bộ dữ liệu và ảnh sang Google Drive của web mới. */
var NEW_URL=String((window.APP_CONFIG||{}).scriptUrl||'');
function jp(qs){return new Promise(function(res,rej){
  var n='mg'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),s=document.createElement('script'),fin=false;
  var to=setTimeout(function(){end();rej(new Error('timeout'))},25000);
  function end(){fin=true;clearTimeout(to);try{delete window[n]}catch(e){}if(s.parentNode)s.parentNode.removeChild(s)}
  window[n]=function(r){if(fin)return;end();res(r)};s.onerror=function(){if(fin)return;end();rej(new Error('network'))};
  s.src=NEW_URL+'?'+qs+'&callback='+n;document.head.appendChild(s)})}
function up(mime,data){return new Promise(function(res,rej){
  var tok='t'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
  var ifr=document.createElement('iframe');ifr.name='f'+tok;ifr.style.display='none';
  var f=document.createElement('form');f.method='POST';f.action=NEW_URL;f.target=ifr.name;f.style.display='none';
  [['a','up'],['mime',mime],['b64',data],['tok',tok]].forEach(function(p){var i=document.createElement('input');i.type='hidden';i.name=p[0];i.value=p[1];f.appendChild(i)});
  var to=setTimeout(function(){cl();rej(new Error('timeout'))},60000);
  function cl(){clearTimeout(to);window.removeEventListener('message',om);if(f.parentNode)f.parentNode.removeChild(f);if(ifr.parentNode)ifr.parentNode.removeChild(ifr)}
  function om(ev){var d=ev.data;if(!d||d.bkk!==tok)return;cl();if(d.r&&d.r.ok)res(d.r);else rej(new Error((d.r&&d.r.err)||'fail'))}
  window.addEventListener('message',om);document.body.appendChild(ifr);document.body.appendChild(f);f.submit()})}
async function doMigrate(){
  b1.disabled=b2.disabled=b5.disabled=true;
  try{
    if(!NEW_URL){say('Thiếu địa chỉ script trong config.js.');return}
    var db=await getDb();if(!db){say('Không đọc được dữ liệu artifact.');return}
    say('Đang đọc dữ liệu...');
    var cols={},ids=[];
    for(var i=0;i<COLS.length;i++){cols[COLS[i]]={};(await once(db,COLS[i])).forEach(function(d){cols[COLS[i]][d.id]=d.data;photoIds(d.data,ids)})}
    var rate=await onceDoc(db,'settings/rate');
    var map={},bad=0,sent=[],lastErr='';
    for(var k=0;k<ids.length;k++){say('Đang chuyển ảnh '+(k+1)+'/'+ids.length+'...');
      try{var r=await fetch('/_blob/'+ids[k]);if(!r.ok)throw new Error('blob');var bl=await r.blob();
        var bm=await createImageBitmap(bl),sc=Math.min(1,1400/Math.max(bm.width,bm.height)),cv=document.createElement('canvas');cv.width=Math.round(bm.width*sc);cv.height=Math.round(bm.height*sc);cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height);
        var jb=await new Promise(function(o){cv.toBlob(o,'image/jpeg',0.8)});
        var d64=(await b64(jb)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
        var nm='mig'+ids[k].slice(0,12),CH=3000,tot=Math.ceil(d64.length/CH);
        for(var ci=0;ci<tot;ci+=4){var ps=[];for(var cj=ci;cj<Math.min(tot,ci+4);cj++)ps.push(jp('action=chunk&nm='+nm+'&i='+cj+'&p='+d64.slice(cj*CH,(cj+1)*CH)));
          var rs=await Promise.all(ps);rs.forEach(function(x){if(!x||!x.ok)throw new Error('chunk')});say('Ảnh '+(k+1)+'/'+ids.length+': '+Math.min(tot,ci+4)+'/'+tot)}
        var fr=await jp('action=fin&nm='+nm+'&n='+tot+'&mime=image%2Fjpeg');if(!fr||!fr.ok)throw new Error(fr&&fr.err||'fin');
        map[ids[k]]=fr.id;sent.push(ids[k])}catch(e){bad++;lastErr=e&&e.message}}
    var n=0;
    for(var c=0;c<COLS.length;c++){var keys=Object.keys(cols[COLS[c]]);
      for(var m=0;m<keys.length;m++){say('Đang ghi '+COLS[c]+' '+(m+1)+'/'+keys.length+'...');
        var rr=await jp('action=set&col='+encodeURIComponent(COLS[c])+'&id='+encodeURIComponent(keys[m])+'&d='+encodeURIComponent(JSON.stringify(remap(cols[COLS[c]][keys[m]],map))));
        if(!rr||!rr.ok)throw new Error((rr&&rr.err)||'ghi lỗi');n++}}
    if(rate&&rate.v>0){var r2=await jp('action=set&col=settings&id=rate&d='+encodeURIComponent(JSON.stringify({v:Number(rate.v)})));}
    say('Xong: '+n+' mục, đã gửi '+sent.length+'/'+ids.length+' ảnh'+(bad?(', '+bad+' ảnh lỗi '+lastErr):'')+'.');
  }catch(e){say('Lỗi: '+(e&&e.message||e))}
  finally{b1.disabled=b2.disabled=b5.disabled=false}
}
b5.addEventListener('click',doMigrate);
})();
;
/* Lịch sử thay đổi: ai thêm/sửa/xoá gì, lúc nào; hoàn tác từ nhật ký. Chỉ chạy ở bản web có nhật ký (window.BKK). */
(function(){
var bar=document.querySelector('.bar');if(!bar||!window.claude)return;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var st=document.createElement('style');
st.textContent='.hsbtn{margin-left:8px;border:1px solid var(--line,#e3dccd);background:var(--card,#fff);border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer}.hsov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center}.hsov[hidden]{display:none}.hsbox{background:#fffdf8;width:100%;max-width:560px;max-height:85vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px}.hsrow{border-bottom:1px solid #eee7d8;padding:10px 0;font-size:14px}.hsrow small{color:#7a756a;display:block}.hsrow button{margin-top:6px;border:1px solid #d9d1bf;background:#fff;border-radius:8px;padding:4px 10px;font-size:13px;cursor:pointer}';
document.head.appendChild(st);
var btn=el('button','hsbtn','Lịch sử');btn.type='button';
var who=el('button','hsbtn','');who.type='button';
var wrap=el('span');wrap.appendChild(who);wrap.appendChild(btn);
var dt=bar.querySelector('.dt');(dt?dt:bar).insertAdjacentElement(dt?'afterend':'beforeend',wrap);
function showWho(){who.textContent=(window.BKK&&BKK.who())||'?'}
who.onclick=function(){if(window.BKK)BKK.changeWho().then(showWho)};
var ov=el('div','hsov');ov.hidden=true;var box=el('div','hsbox');ov.appendChild(box);document.body.appendChild(ov);
ov.addEventListener('click',function(e){if(e.target===ov)ov.hidden=true});
var LBL={expenses:'Chi tiêu',plan:'Lịch',todo:'To do',settings:'Cài đặt'};
var OP={add:'thêm',edit:'sửa',del:'xoá',undo:'hoàn tác'};
function title(o){if(!o)return '';var k=['name','title','text','label','desc','note','what'];for(var j=0;j<k.length;j++)if(typeof o[k[j]]==='string'&&o[k[j]])return o[k[j]].slice(0,60);return ''}
function fmt(t){var d=new Date(t),p=function(n){return ('0'+n).slice(-2)};return p(d.getHours())+':'+p(d.getMinutes())+' '+p(d.getDate())+'/'+p(d.getMonth()+1)}
var db=null,logs=[];
function render(){
  box.textContent='';
  var me=(window.BKK&&BKK.who&&BKK.who())||'',admin=me==='Lâm';
  var view=admin?logs:logs.filter(function(e){return e.who===me});
  var h=el('b',null,admin?'Lịch sử thay đổi (tất cả)':'Lịch sử của bạn');h.style.fontSize='17px';box.appendChild(h);
  if(!view.length)box.appendChild(el('div','hsrow','Chưa có thay đổi nào.'));
  view.forEach(function(e){
    var r=el('div','hsrow');
    var t=title(e.after)||title(e.before)||e.i;
    r.appendChild(el('span',null,e.who+' '+(OP[e.op]||e.op)+' '+(LBL[e.c]||e.c)+': '+t));
    r.appendChild(el('small',null,fmt(e.t)));
    if(admin&&e.op!=='undo'&&(e.c!=='log')){
      var b=el('button',null,e.op==='add'?'Hoàn tác (xoá khoản này)':'Hoàn tác (khôi phục bản cũ)');b.type='button';
      b.onclick=function(){
        BKKUX.confirm({title:'Hoàn tác thao tác này?',ok:'Hoàn tác',danger:false}).then(function(yes){
          if(!yes)return;
          var d=db.collection(e.c).doc(e.i);
          (e.op==='add'?d.delete():d.set(e.before)).then(function(){},function(){});
          ov.hidden=true;
        });
      };
      r.appendChild(b);
    }
    box.appendChild(r);
  });
  var c=el('button',null,'Đóng');c.type='button';c.style.marginTop='12px';c.onclick=function(){ov.hidden=true};box.appendChild(c);
}
btn.onclick=function(){ov.hidden=false;render()};
window.claude.use('db').then(function(d){
  if(!d)return;db=d;showWho();
  d.collection('log').onSnapshot(function(s){
    logs=s.docs.map(function(x){return x.data()}).sort(function(a,b){return b.t-a.t}).slice(0,100);
    showWho();if(!ov.hidden)render();
  });
});
})();
;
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
  function rowBtn(label,btn,fn){
    var r=el('div','um-row');r.appendChild(el('span',null,label));btn.type='button';btn.onclick=fn;r.appendChild(btn);list.appendChild(r);return r;
  }
  /* Không có 'Đổi người dùng': đã chọn là giữ nguyên. */
  /* công tắc sáng/tối dạng viên thuốc: TỐI | SÁNG, nửa đang chọn tô đen */
  var thr=el('div','um-row um-themerow');thr.appendChild(el('span',null,'Giao diện'));
  var seg=el('div','um-seg');seg.setAttribute('role','radiogroup');seg.setAttribute('aria-label','Giao diện');
  function segBtn(mode,label,ico){
    var b=el('button','um-sb');b.type='button';b.setAttribute('role','radio');b.setAttribute('data-m',mode);
    var i=el('span','um-sbi');i.innerHTML=window.icoSvg?window.icoSvg(ico,16):'';b.appendChild(i);b.appendChild(el('span',null,label));
    b.onclick=function(){if(window.BKKTheme)window.BKKTheme.set(mode);paintSw()};seg.appendChild(b);return b;
  }
  segBtn('dark','TỐI','moon');segBtn('light','SÁNG','sun');
  thr.appendChild(seg);list.appendChild(thr);
  function paintSw(){var c=window.BKKTheme?window.BKKTheme.current():'light';[].forEach.call(seg.children,function(b){var on=b.getAttribute('data-m')===c;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')})}
  var gr=el('div','um-row');gr.appendChild(el('span',null,'Ảnh màn khoá'));
  var gb=el('button','um-pill','Sửa album');gb.type='button';gb.setAttribute('aria-label','Sửa album ảnh màn khoá');
  gb.onclick=function(){close();if(window.BKKGallery)window.BKKGallery.open('v-khoa')};gr.appendChild(gb);list.appendChild(gr);
  var mb=el('button','um-pill','Xem ảnh');mb.setAttribute('aria-label','Xem ảnh trong Media');
  rowBtn('Media',mb,function(){close();if(window.BKKMedia)window.BKKMedia.open()});
  if(histBtn)row('Lịch sử thay đổi','',function(){close();histBtn.click()});
  var rb=el('button','um-pill um-ic');rb.setAttribute('aria-label','Tải bản mới nhất: xoá bộ nhớ đệm app, giữ nguyên dữ liệu');rb.title='Xoá bộ nhớ đệm app, giữ nguyên dữ liệu';
  rb.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
  rowBtn('Tải bản mới nhất',rb,function(){
    close();if(window.BKKUX&&BKKUX.hardReload)BKKUX.hardReload();else location.reload();
  });
  row('Tốc độ tải','Đo thời gian mở app',function(){
    close();
    var n=(performance.getEntriesByType('navigation')[0])||{},rs=performance.getEntriesByType('resource');
    var ms=function(x){return x?Math.round(x)+' ms':'—'};
    var gas=rs.filter(function(r){return /script\.google\.com/.test(r.name)}).map(function(r){return r.responseEnd-r.startTime}).filter(function(x){return x>0});
    var st=rs.filter(function(r){return r.name.indexOf(location.origin)===0}).sort(function(a,b){return (b.responseEnd-b.startTime)-(a.responseEnd-a.startTime)})[0];
    var L=['Chạy nền (nhanh): '+(navigator.serviceWorker&&navigator.serviceWorker.controller?'có':'chưa'),
      'Trang trả lời: '+ms(n.responseStart),'Giao diện sẵn sàng: '+ms(n.domContentLoadedEventEnd),'Tải xong hết: '+ms(n.loadEventEnd),
      'Máy chủ dữ liệu (lần đầu): '+(gas.length?ms(gas[0]):'—')+(gas.length>1?', trung bình '+ms(gas.reduce(function(a,b){return a+b},0)/gas.length):''),
      'File app chậm nhất: '+(st?st.name.split('/').pop().slice(0,24)+' '+ms(st.responseEnd-st.startTime):'—')];
    if(window.BKKUX)BKKUX.confirm({title:'Tốc độ tải',text:L.join('\n'),ok:'Đóng',cancel:'Sao chép',danger:false}).then(function(y){if(!y&&navigator.clipboard)try{navigator.clipboard.writeText(L.join('\n'))}catch(e){}});
  });

  if(bkBtn)row('Sao lưu & khôi phục','',function(){close();bkBtn.click()});
  /* thứ tự hàng trong menu */
  ['Giao diện','Media','Ảnh màn khoá','Tải bản mới nhất','Lịch sử thay đổi','Sao lưu & khôi phục','Tốc độ tải'].forEach(function(t){
    var r=[].filter.call(list.children,function(x){var s=x.firstChild;return s&&s.textContent===t})[0];if(r)list.appendChild(r);
  });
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
;
/* gallery.js — album ảnh trang trí, MỖI TRANG MỘT ALBUM RIÊNG (Trang chủ, Lịch, Chi tiêu, Cần chốt).
   - Đầu mỗi trang: carousel tự chạy 3 giây (Trang chủ cao, các trang khác thấp). Bấm vào ảnh để mở album của trang đó.
   - Album: xem lưới, thêm (chụp / tải nhiều ảnh), sửa, xoá, sắp xếp thứ tự (kéo thả hoặc nút ‹ ›).
   - Sửa ảnh: tiêu đề, mô tả, kéo để chọn vùng hiển thị, đổi ảnh, xoá.
   Dữ liệu ở collection 'gallery' (đồng bộ mọi máy): {pg, img, title, sub, pos, ord, t}. File ảnh upload lên kho ảnh chung (assets).
   Ảnh mẫu trong img/ là mục mặc định của từng trang, sửa/xoá/đổi thứ tự được lưu dạng ghi đè cùng collection. */
(function(){
var PG=[['v-lich','Trang chủ'],['v-ngay','Lịch'],['v-tien','Chi tiêu'],['v-chot','To do'],['v-khoa','Màn khoá']];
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
 'v-khoa':[
  {id:'k1',f:'img/stamp-chua.webp',title:'Bangkok',sub:'',pos:'50% 50%',fit:'contain',bg:'#FFCB5E',alt:'Tem bưu chính vẽ ngôi chùa Thái mái đỏ trên nền vàng'},
  {id:'k2',f:'img/stamp-bangkok.webp',title:'Tuk-tuk',sub:'',pos:'50% 50%',fit:'contain',bg:'#432E4C',alt:'Tem bưu chính vẽ xe tuk-tuk trước đường chân trời Bangkok trên nền tím'},
  {id:'k3',f:'img/stamp-angkor.webp',title:'Angkor Wat',sub:'',pos:'50% 50%',fit:'contain',bg:'#D05C5C',alt:'Tem bưu chính vẽ đền Angkor Wat dưới mặt trời vàng trên nền đỏ'}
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
        fit:d.fit,bg:d.bg,title:o.title!=null?o.title:d.title,sub:o.sub!=null?o.sub:d.sub,pos:o.pos||d.pos,ord:o.ord!=null?o.ord:i*10});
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
      var m={};s.docs.forEach(function(x){m[x.id]=x.data()});DOCS=m;GOT=true;compute();rebuild();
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
  var HINT='Giữ và kéo ảnh để đổi thứ tự',tbh=el('span','gl-tbh',HINT);tbh.setAttribute('role','status');
  /* hai nút ngay trên album: chụp ảnh / tải lên (chọn nhiều ảnh) */
  var camIn=fileInput(true,false,function(f){
    tbh.textContent='Đang xử lý ảnh…';
    shrink(f[0]).then(function(b){return blobToData(b).then(function(d){tbh.textContent=HINT;openEdit(pg,null,{blob:b,data:d})})})
      .catch(function(){tbh.textContent='Không mở được ảnh này.'});
  });
  var upIn=fileInput(false,true,function(files){bulkAdd(pg,files,tbh,{close:function(){tbh.textContent=HINT}})});
  var add=btn('gl-btn gl-pri','Chụp ảnh',function(){camIn.click()});
  var add2=btn('gl-btn gl-pri','Tải lên',function(){upIn.click()});
  tb.appendChild(add);tb.appendChild(add2);tb.appendChild(camIn);tb.appendChild(upIn);tb.appendChild(tbh);
  pasteWire(box,function(files){bulkAdd(pg,files,tbh,{close:function(){tbh.textContent=HINT}})});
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
    var em=el('div','gl-empty');em.appendChild(el('b',null,'Album trống'));em.appendChild(el('small',null,'Bấm “Chụp ảnh” hoặc “Tải lên” ở trên để thêm ảnh.'));g.appendChild(em);return;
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
  {
    var x=btn('gl-tx','✕',function(){
      var prev=DOCS[it.id]?JSON.parse(JSON.stringify(DOCS[it.id])):null;
      BKKUX.del({title:'Xoá ảnh này khỏi album?',text:'Ảnh tải lên từ album này cũng sẽ mất khỏi Media.',done:'Đã xoá ảnh khỏi album.',run:function(){
        return drop(it).then(function(){var rs=mdrop([it.img],'album',it.pg);return function(){rs();return put(it.id,it.def?Object.assign({},prev||{},{del:0}):prev)}});
      }});
    });
    x.setAttribute('aria-label','Xoá ảnh '+(it.title||i+1));t.appendChild(x);
  }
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
function dragify(t,pg,cb){
  var st=null;
  function lift(e){st.on=true;t._moved=true;t.classList.add('lift');if(navigator.vibrate)try{navigator.vibrate(15)}catch(x){}}
  t.addEventListener('pointerdown',function(e){
    if(e.target.closest('.gl-te,.gl-tx'))return;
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
    var sc=t.closest('.gl-bd')||t.closest('.pmbody')||document.scrollingElement,sr=sc.getBoundingClientRect?sc.getBoundingClientRect():{top:0,bottom:innerHeight};
    if(e.clientY<sr.top+56)sc.scrollTop-=14;else if(e.clientY>sr.bottom-56)sc.scrollTop+=14;
  });
  function end(){
    if(!st)return;clearTimeout(st.tm);var was=st.on,grid=t.parentNode;st=null;
    t.classList.remove('lift');t.style.transform='';
    if(was){
      var ids=[].slice.call(grid.querySelectorAll('.gl-tile')).map(function(n){return n.getAttribute('data-id')});
      if(cb)cb(ids);else reorder(pg,ids);setTimeout(function(){t._moved=false},50);
    }
  }
  t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
  t.addEventListener('contextmenu',function(e){e.preventDefault()});
}


/* ---------- album ảnh dùng chung (mục Lịch): cùng giao diện và thao tác như album trang chủ ---------- */
/* dán ảnh từ clipboard: sự kiện paste (Ctrl/Cmd+V) khi album đang mở */
function pasteWire(root,onfiles){
  function h(e){
    if(!root.isConnected){document.removeEventListener('paste',h,true);return}
    if(!root.offsetParent)return;
    var fl=[].filter.call((e.clipboardData&&e.clipboardData.files)||[],function(f){return /^image\//.test(f.type)});
    if(!fl.length)return;
    e.preventDefault();onfiles(fl);
  }
  document.addEventListener('paste',h,true);
}
function photoList(cfg){
  var root=el('div','gl-pl'),tb=el('div','gl-tb'),grid=el('div','gl-grid'),tbh=el('span','gl-tbh','Giữ và kéo ảnh để đổi thứ tự');
  grid.setAttribute('role','list');
  var camIn=fileInput(true,false,function(f){cfg.upload(f)}),upIn=fileInput(false,true,function(f){cfg.upload(f)});
  tb.appendChild(btn('gl-btn gl-pri','Chụp ảnh',function(){camIn.click()}));
  tb.appendChild(btn('gl-btn gl-pri','Tải lên',function(){upIn.click()}));
  tb.appendChild(camIn);tb.appendChild(upIn);tb.appendChild(tbh);
  root.appendChild(tb);root.appendChild(grid);pasteWire(root,function(f){cfg.upload(f)});
  function list(){return cfg.get().map(function(x){return {id:x.id,title:x.title||'',sub:x.sub||'',pos:x.pos||'50% 50%'}})}
  function find(l,id){for(var i=0;i<l.length;i++)if(l[i].id===id)return i;return -1}
  function commit(l){cfg.set(l);paint()}
  function paint(){
    grid.textContent='';var l=list();
    l.forEach(function(it,i){grid.appendChild(tile(it,i))});
    tbh.hidden=l.length<2;
    if(!l.length){var em=el('div','gl-empty');em.appendChild(el('b',null,'Chưa có ảnh'));em.appendChild(el('small',null,'Bấm “Chụp ảnh” hoặc “Tải lên” ở trên để thêm ảnh.'));grid.appendChild(em)}
  }
  function tile(it,i){
    var t=el('div','gl-tile');t.setAttribute('role','listitem');t.setAttribute('data-id',it.id);
    var im=el('img');im.src=cfg.url(it.id,500);im.alt='';im.loading='lazy';im.draggable=false;im.style.objectPosition=it.pos;t.appendChild(im);
    t.appendChild(el('span','gl-no',String(i+1)));
    var cap=el('div','gl-tc');cap.appendChild(el('b',null,it.title||'Chưa đặt tên'));t.appendChild(cap);
    var m=btn('gl-tm',null,function(){if(t._moved){t._moved=false;return}viewAt(find(list(),it.id))});m.setAttribute('aria-label','Xem ảnh '+(it.title||i+1));t.appendChild(m);
    var e=btn('gl-te','✎',function(){editAt(it.id)});e.setAttribute('aria-label','Sửa ảnh '+(it.title||i+1));t.appendChild(e);
    var x=btn('gl-tx','✕',function(){removeAt(it.id)});x.setAttribute('aria-label','Gỡ ảnh '+(it.title||i+1));t.appendChild(x);
    dragify(t,null,function(ids){
      var l=list(),out=[];ids.forEach(function(id){var k=find(l,id);if(k>=0)out.push(l[k])});
      if(out.length===l.length)commit(out);else paint();
    });
    return t;
  }
  function removeAt(id){
    var key=cfg.key&&cfg.key();
    BKKUX.del({title:'Gỡ ảnh này khỏi album?',text:'Ảnh sẽ bị gỡ khỏi mục khi cậu bấm Lưu. Có thể hoàn tác ngay sau khi gỡ.',ok:'Gỡ ảnh',done:'Đã gỡ ảnh.',run:function(){
      var l=list(),k=find(l,id);if(k<0)return null;var it=l[k];l.splice(k,1);commit(l);
      return function(){
        if(cfg.key&&cfg.key()!==key)return;
        var c=list();if(find(c,it.id)<0){c.splice(Math.min(k,c.length),0,it);commit(c)}
      };
    }});
  }
  function editAt(id){
    var l=list(),k=find(l,id);if(k<0)return;var it=l[k];
    var s=sheet('Sửa ảnh'),st={pos:it.pos},repl=null,busy=false;
    var fr=posFrame('1 / 1',cfg.url(it.id,900),st.pos,function(p){st.pos=p},'');
    s.bd.appendChild(fr);
    s.bd.appendChild(el('p','gl-tip','Kéo ảnh để chọn phần hiển thị. Dùng phím mũi tên để nhích từng chút.'));
    var f1=field('Tiêu đề',it.title,40),f2=field('Mô tả ngắn',it.sub,80);
    s.bd.appendChild(f1.l);s.bd.appendChild(f2.l);
    s.bd.appendChild(el('div','gl-sec','Đổi ảnh'));
    var msg=el('div','gl-msg');msg.setAttribute('role','status');
    var mkR=function(cam){return fileInput(cam,false,function(f){
      msg.textContent='Đang xử lý ảnh…';busy=true;
      shrink(f[0]).then(function(b){return blobToData(b).then(function(d){
        repl=b;busy=false;fr.querySelector('img').src=d;msg.textContent='Đã chọn ảnh mới. Bấm Lưu để thay.';
      })}).catch(function(){busy=false;msg.textContent='Không mở được ảnh này.'});
    })};
    var row=el('div','gl-row'),rc=mkR(true),ru=mkR(false);
    row.appendChild(btn('gl-btn gl-sm','Chụp ảnh mới',function(){rc.click()}));
    row.appendChild(btn('gl-btn gl-sm','Chọn ảnh khác',function(){ru.click()}));
    row.appendChild(rc);row.appendChild(ru);s.bd.appendChild(row);s.bd.appendChild(msg);
    s.bd.appendChild(btn('gl-danger','Xoá ảnh này',function(){s.close();removeAt(it.id)}));
    s.ft.appendChild(btn('gl-btn','Huỷ',s.close));
    var save=btn('gl-btn gl-pri','Lưu');s.ft.appendChild(save);
    save.onclick=function(){
      if(busy){msg.textContent='Đợi xử lý ảnh xong rồi bấm Lưu.';return}
      save.disabled=true;msg.textContent=repl?'Đang tải ảnh lên…':'Đang lưu…';
      var base={title:f1.i.value.trim(),sub:f2.i.value.trim(),pos:st.pos};
      Promise.resolve(repl?cfg.replace(repl):it.id).then(function(nid){
        var c=list(),j=find(c,it.id);if(j<0){s.close();return}
        c[j]=Object.assign({},base,{id:nid});commit(c);s.close();
      },function(){save.disabled=false;msg.textContent='Chưa lưu được. Thử lại.'});
    };
    f1.i.focus();
  }
  /* xem ảnh lớn */
  var VG=null;
  function paintVG(){
    if(!VG)return;var l=list(),it=l[VG.i];if(!it){VG.L.close();return}
    var n=VG.node;n.querySelector('.gl-vi').src=cfg.url(it.id,1400);
    n.querySelector('.gl-vt').textContent=it.title||'Ảnh '+(VG.i+1);
    n.querySelector('.gl-vs').textContent=it.sub||'';
    n.querySelector('.gl-vc').textContent=(VG.i+1)+' / '+l.length;
    var many=l.length>1;n.querySelector('.gl-prev').hidden=!many;n.querySelector('.gl-next').hidden=!many;
  }
  function stepVG(d){var n=list().length;if(!n)return;VG.i=(VG.i+d+n)%n;paintVG()}
  function viewAt(i){
    if(i<0||VG)return;
    var v=el('div','gl-view');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Xem ảnh');
    var im=el('img','gl-vi');im.draggable=false;v.appendChild(im);
    var top=el('div','gl-vtop'),tt=el('div','gl-vtt');tt.appendChild(el('b','gl-vt'));tt.appendChild(el('small','gl-vs'));top.appendChild(tt);
    top.appendChild(el('span','gl-vc'));
    var ed=btn('gl-vb','Sửa',function(){var it=list()[VG.i];if(it)editAt(it.id)}),cl=btn('gl-vb gl-vx','Đóng');
    if(cfg.readonly)ed.hidden=true;
    top.appendChild(ed);top.appendChild(cl);v.appendChild(top);
    var pv=btn('gl-nav gl-prev','‹',function(){stepVG(-1)}),nx=btn('gl-nav gl-next','›',function(){stepVG(1)});
    pv.setAttribute('aria-label','Ảnh trước');nx.setAttribute('aria-label','Ảnh sau');v.appendChild(pv);v.appendChild(nx);
    var x0=null;
    v.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;x0=e.clientX});
    v.addEventListener('pointerup',function(e){if(x0==null)return;var d=e.clientX-x0;x0=null;if(Math.abs(d)>50)stepVG(d<0?1:-1);else if(e.target===v||e.target===im)VG.L.close()});
    v.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')stepVG(-1);else if(e.key==='ArrowRight')stepVG(1)});
    var L=layer(v,function(){VG=null},cfg.readonly?cl:ed);cl.onclick=L.close;VG={i:i,node:v,L:L};paintVG();
  }
  return {node:root,paint:paint,view:viewAt};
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
    var im=el('img');im.src=src(s);im.alt=s.alt||s.title;im.decoding='async';if(i>0||compact)im.loading='lazy';im.draggable=false;im.style.objectPosition=s.pos;if(s.fit){im.style.objectFit=s.fit;sl.style.background=s.bg||'#222'}sl.appendChild(im);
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

/* ---------- nhớ đệm album "Màn khoá" trên máy: chỉ lưu danh sách (id ảnh Drive), cập nhật ngay mỗi lần album đổi.
   Màn khoá tự dựng URL ảnh từ id nên không phải tải ảnh về trước. ---------- */
var GOT=false;
function syncGate(){
  var G=window.BKKGate;if(!G||!GOT)return;
  var out=[];
  (ITEMS['v-khoa']||[]).slice(0,20).forEach(function(it){
    if(it.f){out.push({id:it.id,f:it.f,bg:it.bg,fit:it.fit});return}
    var v=String(it.img||'');
    if(/^data:image\//.test(v)){if(v.length<250000)out.push({id:it.id,u:v,bg:'#1b1b1b',fit:'cover'});return}
    if(/^[\w-]{10,}$/.test(v))out.push({id:it.id,d:v,bg:'#1b1b1b',fit:'cover'});
  });
  G.save(out);
}
function rebuild(){
  timers.forEach(clearInterval);timers=[];
  [].forEach.call(document.querySelectorAll('.hero,.ban'),function(n){n.remove()});
  PG.forEach(function(p){if(p[0]!=='v-lich')return;var host=document.getElementById(p[0]);if(host)carousel(host,p[0])});
  if(AL)paintAlbum();
  if(VIEW)paintView();
  syncGate();
}
window.BKKGallery={
  open:function(pg){openAlbum(pg)},
  photoList:photoList,
  /* xem ảnh toàn màn hình (chỉ xem): items [{id,title,sub}], i = ảnh bắt đầu, url(id,w) */
  viewPhotos:function(items,i,url){var v=photoList({key:function(){return 'view'},get:function(){return items.map(function(x){return {id:x.id,title:x.title||'',sub:x.sub||'',pos:'50% 50%'}})},set:function(){},url:url,upload:function(){},replace:function(){return Promise.reject(new Error('ro'))},readonly:true});v.view(i||0)},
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
;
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
    var t=el('div','gl-tile md-t'+(o.cap?' has-cap':''));
    var im=el('img');im.src=thumb(o.img);im.alt='';im.loading='lazy';im.draggable=false;t.appendChild(im);
    if(o.cap){var cap=el('div','md-cap');cap.appendChild(el('span',null,o.cap));t.appendChild(cap)}
    if(UI.folder==='all')t.appendChild(el('span','md-tag',FN[folderOf(o)]));
    var on=!!UI.sel[o.img];
    if(UI.selMode){t.classList.toggle('md-on',on);var ck=el('span','md-ck',on?'✓':'');t.appendChild(ck)}
    else{var dx=btn('md-x',null,function(e){e.stopPropagation();removeDocs([o])});dx.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>';dx.setAttribute('aria-label','Xoá ảnh khỏi Media');t.appendChild(dx)}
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
  box.appendChild(hd);box.appendChild(tb);box.appendChild(fl);box.appendChild(bd);ov.appendChild(box);
  ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
  ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)close()});
  document.body.appendChild(ov);document.documentElement.classList.add('gl-lock');
  UI={ov:ov,grid:grid,sub:sb,fl:fl,folder:'all',sel:{},selMode:false,selBtn:selBtn,delBtn:delBtn};
  selBtn.onclick=function(){UI.selMode=!UI.selMode;UI.sel={};paint()};
  delBtn.onclick=function(){var arr=Object.keys(UI.sel).map(function(k){return DOCS[k]}).filter(Boolean);removeDocs(arr,function(){UI.sel={};UI.selMode=false;paint()})};
  paint();backfill();paint();add.focus();
}

window.BKKMedia={open:open,register:register,archive:archive,dropFrom:dropFrom,list:list,thumb:thumb};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect);else connect();
})();
;
/* map.js — bản đồ chuyến đi ở Trang chủ: nhúng Google My Maps (bản đồ riêng "BKK Trip 01/27") ghim 3 điểm lưu trú.
   Kéo/zoom như Google Maps; mỗi chỗ ở có nút mở thẳng bằng Google Maps. Không cần API key. */
(function(){
var root=document.getElementById('trip-map');if(!root)return;
var MID='1OGT8T9jyuL9RBjX2B5k53EPxJZ92rks';
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var STAYS=[
  {n:'Renova Residence',d:'12 – 14/01 · 2 đêm',lat:13.7455951,lng:100.5494682,cid:'17866712909900302143',c:'b'},
  {n:'STAY Standard HOTEL (Koh Larn)',d:'14 – 15/01 · 1 đêm',lat:12.9236045,lng:100.7883561,cid:'7237165933327213185',c:'k'},
  {n:'Marvin Suites',d:'15 – 18/01 · 3 đêm',lat:13.7185607,lng:100.5267135,cid:'17579281297168369155',c:'b'}
];
function gmaps(p){return 'https://maps.google.com/?cid='+p.cid}
var h=el('div','tm-h');h.appendChild(el('b',null,'Bản đồ lưu trú'));
root.appendChild(h);
var box=el('div','tm-map');box.setAttribute('role','region');box.setAttribute('aria-label','Bản đồ các điểm lưu trú');
box.appendChild(el('div','tm-load','Đang tải bản đồ…'));root.appendChild(box);
var list=el('div','tm-list'),frame=null;
function embed(ll,z){return 'https://www.google.com/maps/d/embed?mid='+MID+'&ehbc=2E312F'+(ll?'&ll='+ll+'&z='+z:'')}
STAYS.forEach(function(s,i){
  var row=el('div','tm-row');
  var b=el('button','tm-it');b.type='button';
  b.appendChild(el('span','tm-pin tm-'+s.c,String(i+1)));
  var t=el('span','tm-t');t.appendChild(el('b',null,s.n));t.appendChild(el('small',null,s.d));b.appendChild(t);
  b.setAttribute('aria-expanded','false');
  b.addEventListener('click',function(){
    var was=row.classList.contains('on');
    Array.prototype.forEach.call(list.children,function(r){r.classList.remove('on');r.firstChild.setAttribute('aria-expanded','false')});
    if(was)return;
    row.classList.add('on');b.setAttribute('aria-expanded','true');
    if(frame)frame.src=embed(s.lat+','+s.lng,18);box.scrollIntoView({block:'nearest',behavior:'smooth'})});
  var g=el('a','tm-g','Mở GMaps');g.href=gmaps(s);g.target='_blank';g.rel='noopener noreferrer';g.setAttribute('aria-label','Mở '+s.n+' bằng Google Maps');
  row.appendChild(b);row.appendChild(g);list.appendChild(row);
});
root.appendChild(list);
var started=false;
function start(){
  if(started)return;started=true;
  var f=document.createElement('iframe');
  f.src=embed();frame=f;
  f.title='Bản đồ lưu trú BKK Trip 01/27';f.loading='lazy';f.referrerPolicy='no-referrer-when-downgrade';f.allowFullscreen=true;
  f.addEventListener('load',function(){var l=box.querySelector('.tm-load');if(l)l.remove()});
  box.appendChild(f);
}
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting})){io.disconnect();start()}},{rootMargin:'200px'});io.observe(root)}else start();
window.BKKMap={stays:STAYS,gmaps:gmaps,mid:MID};
})();

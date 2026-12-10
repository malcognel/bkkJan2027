(function(){
var M=['Lâm','Mai','Công','Tiên','Bảo','Jen'];
var COL=['#7c5cbf','#14a38b','#c9783c','#46557a','#b8643f','#a0587c'];
var DEFSEL=[0,1,2,3,4];
var S={exp:[],rate:780,db:null,mode:'wait',sel:[0,1,2,3,4],fcat:'',fpay:-1,bud:{},paid:{},pinh:'',justPaid:''};
var CATS=[['an','utensils','Ăn uống'],['cf','coffee','Cafe & đồ uống'],['dc','car','Di chuyển'],['bay','plane','Vé máy bay'],['ls','bed','Lưu trú'],['ve','ticket','Vé tham quan'],['vc','umbrella','Biển & vui chơi'],['ms','bag','Mua sắm'],['sim','wifi','Sim & internet'],['visa','shield','Visa & bảo hiểm'],['khac','receipt','Khác']];
var CM={};CATS.forEach(function(c){CM[c[0]]={i:c[1],n:c[2]}});
function ci(k,sz){var e=document.createElement('span');e.className='ci';e.innerHTML=icoSvg(k,sz||16);return e}
function ownOf(e){var a=Array.isArray(e&&e.own)?e.own:[],r=[];a.forEach(function(i){if(Number.isInteger(i)&&i>=0&&i<M.length&&r.indexOf(i)<0)r.push(i)});return r}
function payOk(e){return !!e&&Number.isInteger(e.pay)&&e.pay>=0&&e.pay<M.length}
function catOf(e){return CM[e&&e.cat]?e.cat:'khac'}
S.cat='khac';S.view='day';S.xo={};
var root=document.getElementById('split-root');
if(!root)return;

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function av(i){var a=el('span','av',M[i].charAt(0));a.style.background=COL[i];return a}
function vnd(n){return Math.round(n).toLocaleString('vi-VN')+' ₫'}
function fmt(n,c){return c==='THB'?(Math.round(n*100)/100).toLocaleString('vi-VN')+' ฿':vnd(n)}
function toV(e){return e.cur==='THB'?e.amt*S.rate:e.amt}
function lsGet(){try{var r=JSON.parse(localStorage.getItem('thai-split')||'null');if(r){S.exp=r.exp||[];if(r.rate>0)S.rate=r.rate}}catch(e){}}
function lsSet(){try{localStorage.setItem('thai-split',JSON.stringify({exp:S.exp,rate:S.rate}))}catch(e){}}

function xLoad(){try{var r=JSON.parse(localStorage.getItem('thai-split-x')||'null');if(r){S.bud=r.b||{};S.paid=r.p||{};S.pinh=r.h||''}}catch(e){}}
function xSave(k){
  if(S.db){try{var d=k==='bud'?S.db.doc('settings/budget').set({b:S.bud}):k==='paid'?S.db.doc('settings/paid').set({ok:S.paid}):S.db.doc('settings/pin').set({h:S.pinh});if(d&&d.catch)d.catch(function(){})}catch(e){}}
  else{try{localStorage.setItem('thai-split-x',JSON.stringify({b:S.bud,p:S.paid,h:S.pinh}))}catch(e){}}
}
xLoad();
var box=el('div','sp');
var st=el('p','sp-st','Đang kết nối…');
box.appendChild(st);
var segc=el('div','segc');segc.setAttribute('role','tablist');
var p1=el('div','pane p-list'),p3=el('div','pane p-sum'),p2=el('div','pane p-stat'),panes=[p1,p2,p3],segb=[];
['Khoản chi','Thống kê','Tổng kết'].forEach(function(n,i){
  var b=el('button',null,n);b.type='button';b.setAttribute('role','tab');
  b.addEventListener('click',function(){showPane(i)});segb.push(b);segc.appendChild(b);
});
function showPane(i){
  panes.forEach(function(p,k){p.hidden=k!==i});
  segb.forEach(function(b,k){b.className=k===i?'on':'';b.setAttribute('aria-selected',k===i)});
  var vs=document.getElementById('views');if(vs)vs.scrollTop=0;
  curPane=i;updFab();
}
var curPane=0;
var fab=el('button','fab');fab.type='button';fab.setAttribute('aria-label','Thêm khoản chi');
fab.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
fab.hidden=true;document.body.appendChild(fab);
function updFab(){var v=document.getElementById('v-tien');fab.hidden=!v||v.hidden}
fab.addEventListener('click',function(){if(S.edit)resetForm();openSheet();try{fd.focus()}catch(e){}});
window.addEventListener('hashchange',updFab);
var vtn=document.getElementById('v-tien');
if(vtn&&window.MutationObserver)new MutationObserver(updFab).observe(vtn,{attributes:true,attributeFilter:['hidden']});
box.appendChild(segc);box.appendChild(p1);box.appendChild(p2);box.appendChild(p3);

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
var cbs=CATS.map(function(c){
  var b=el('button');b.type='button';b.setAttribute('role','radio');
  b.appendChild(ci(c[1],16));b.appendChild(document.createTextNode(c[2]));
  b.addEventListener('click',function(){S.cat=c[0];paintCats()});cg.appendChild(b);return b});
function paintCats(){cbs.forEach(function(b,i){var on=CATS[i][0]===S.cat;b.className=on?'on':'';b.setAttribute('aria-checked',on)})}
cw.appendChild(cg);f.appendChild(cw);paintCats();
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
function pickBtn(svg,aria,capture){
  var b=el('button','btn2');b.innerHTML=svg;b.setAttribute('aria-label',aria);b.title=aria;b.type='button';
  var i=el('input');i.type='file';i.accept='image/*';if(capture)i.setAttribute('capture','environment');i.hidden=true;
  b.addEventListener('click',function(){i.value='';i.click()});
  i.multiple=!capture;
  i.addEventListener('change',function(){if(i.files&&i.files.length)upload(Array.prototype.slice.call(i.files))});
  rb.appendChild(b);rb.appendChild(i);
}
pickBtn(IC.cam,'Chụp ảnh hoá đơn',true);pickBtn(IC.img,'Chọn ảnh từ thư viện',false);
var rp=el('div','rp');rp.hidden=true;
var rs=el('span','sp-err');
rw.appendChild(rb);rw.appendChild(rp);rw.appendChild(rs);f.appendChild(rw);
S.rcs=[];var MAXI=8;
function imgsOf(e){var a=Array.isArray(e.imgs)?e.imgs:(e.img?[e.img]:[]);return a.filter(okId)}
function okId(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{4,80}$/.test(s)}
function paintRc(){
  rp.textContent='';
  S.rcs.forEach(function(id,k){
    var w=el('div','rpi');var im=el('img');im.src=blobUrl(id);im.alt='Ảnh hoá đơn '+(k+1);
    var x=el('button','rpx','×');x.type='button';x.setAttribute('aria-label','Gỡ ảnh '+(k+1));
    x.addEventListener('click',function(){S.rcs.splice(k,1);paintRc()});
    w.appendChild(im);w.appendChild(x);rp.appendChild(w);
  });
  rp.hidden=!S.rcs.length;
}
function shrink(file){return new Promise(function(res,rej){
  var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){
    var m=1280,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    c.toBlob(function(b){b?res(b):rej(new Error('blob'))},'image/jpeg',0.75)};
  im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('img'))};
  im.src=u})}
function pasteImgs(ev){var it=(ev.clipboardData&&ev.clipboardData.items)||[],fs=[];for(var i=0;i<it.length;i++){if(it[i].kind==='file'&&/^image\//.test(it[i].type)){var f=it[i].getAsFile();if(f)fs.push(f)}}return fs}
document.addEventListener('paste',function(ev){if(!AS)return;var fs;if(!sh.hidden){if(upBusy)return;fs=pasteImgs(ev);if(!fs.length)return;ev.preventDefault();upload(fs);return}if(!dv.hidden||qBusy||qcam.offsetParent===null)return;fs=pasteImgs(ev);if(!fs.length)return;ev.preventDefault();qUpload(fs)});
async function upload(files){
  if(!AS)return;
  upBusy=true;rs.textContent='Đang tải ảnh…';
  var fail=0,over=0;
  for(var k=0;k<files.length;k++){
    if(S.rcs.length>=MAXI){over++;continue}
    try{var b=await shrink(files[k]);var r=await AS.upload(b);S.rcs.push(r.id);paintRc()}
    catch(e){fail++}
  }
  rs.textContent=fail?'Có '+fail+' ảnh không tải được.':over?'Tối đa '+MAXI+' ảnh mỗi khoản.':'';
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
function updHint(){rh.hidden=fc.value!=='THB';rh.textContent='Quy đổi theo tỉ giá 1 ฿ = '+S.rate.toLocaleString('vi-VN')+' ₫ (chỉnh ở tab Tổng kết).'}
fc.addEventListener('change',updHint);
var ar=el('div','full ar');
var add=el('button','btn','Thêm khoản chi');add.type='button';
var cn=el('button','btn2','Huỷ');cn.type='button';
var dx=el('button','btn2 dlx','Xoá');dx.type='button';dx.hidden=true;
ar.appendChild(cn);ar.appendChild(dx);f.appendChild(ar);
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
dDel.addEventListener('click',function(){
  if(!dCur)return;
  if(!dAsk){dAsk=true;dDel.textContent='Chắc chắn xoá?';dDel.className='btn2 dlx ask';clearTimeout(dAskT);dAskT=setTimeout(function(){dAsk=false;dDel.textContent='Xoá';dDel.className='btn2 dlx'},3000);return}
  var id=dCur.id;closeDetail();delExp(id);
});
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
    im.forEach(function(id,k){var w=el('div','ph'),i2=el('img');i2.src=blobUrl(id);i2.alt='Hoá đơn '+(k+1);i2.addEventListener('click',function(){showImg(id)});w.appendChild(i2);gal.appendChild(w)});
    dvb.appendChild(gal);
  }
  dv.hidden=false;
}
var askD=false,askDT=0;
dx.addEventListener('click',function(){
  if(!S.edit)return;
  if(!askD){askD=true;dx.textContent='Chắc chắn xoá?';dx.className='btn2 dlx ask';clearTimeout(askDT);askDT=setTimeout(function(){askD=false;dx.textContent='Xoá';dx.className='btn2 dlx'},3000);return}
  askD=false;dx.textContent='Xoá';dx.className='btn2 dlx';
  var id=S.edit;delExp(id);sh.hidden=true;
});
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
var QR=[],qBusy=false;
function paintQR(){qbd.hidden=!QR.length;qbd.textContent=String(QR.length);qcam.className='qcam'+(QR.length?' has':'')}
qcam.addEventListener('click',function(){if(qBusy)return;qfi.value='';qfi.click()});
async function qUpload(fl){
  if(!fl.length||!AS)return;
  qBusy=true;qcam.classList.add('busy');qe.textContent='Đang tải ảnh…';
  var fail=0;
  for(var k=0;k<fl.length;k++){
    if(QR.length>=MAXI){qe.textContent='Tối đa '+MAXI+' ảnh mỗi khoản.';break}
    try{var bl=await shrink(fl[k]);var rr2=await AS.upload(bl);QR.push(rr2.id);paintQR()}catch(x){fail++}
  }
  qBusy=false;qcam.classList.remove('busy');
  if(fail)qe.textContent='Có '+fail+' ảnh không tải được.';else if(qe.textContent==='Đang tải ảnh…')qe.textContent='';
  paintQR();
}
qfi.addEventListener('change',function(){qUpload(Array.prototype.slice.call(qfi.files||[]))});
qr2.appendChild(qk);qr2.appendChild(qp);qr2.appendChild(qcam);qr2.appendChild(qfi);qr2.appendChild(qb);
var QS=DEFSEL.slice(),qw=el('div','who qwho');qw.setAttribute('role','group');qw.setAttribute('aria-label','Chia cho ai');
var qch=M.map(function(n,i){var b=el('button');b.type='button';b.appendChild(av(i));b.appendChild(document.createTextNode(n));
  b.addEventListener('click',function(){var k=QS.indexOf(i);if(k>=0)QS.splice(k,1);else QS.push(i);paintQ()});qw.appendChild(b);return b});
function paintQ(){qch.forEach(function(b,i){var on=QS.indexOf(i)>=0;b.className=on?'on':'';b.setAttribute('aria-pressed',on)})}
paintQ();
var ql=el('div','qlb','Chia đều cho');
qf.appendChild(qr1);qf.appendChild(qr2);qf.appendChild(ql);qf.appendChild(qw);qf.appendChild(qe);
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
p1.appendChild(qf);
var HB=el('div','hero'),HBl=el('span','hl','Tổng chi cả nhóm'),HBn=el('div','hn','0 ₫'),HBs=el('div','hs'),HBb=el('div','hb');
HB.appendChild(HBl);HB.appendChild(HBn);HB.appendChild(HBs);HB.appendChild(HBb);p1.appendChild(HB);
var FB=el('div','fchips');FB.setAttribute('role','group');FB.setAttribute('aria-label','Lọc khoản chi');p1.appendChild(FB);
var L=el('div');p1.appendChild(L);
var TT=el('div','tt');p3.insertBefore(TT,p3.firstChild);
var bh=el('div','bkh');bh.appendChild(el('h3',null,'Chi tiêu theo'));
var bseg=el('div','segc bsg');var bb=[];
[['day','Ngày'],['cat','Nhóm']].forEach(function(x){var b=el('button',null,x[1]);b.type='button';b.addEventListener('click',function(){S.view=x[0];render()});bb.push([x[0],b]);bseg.appendChild(b)});
var TTx=el('div','tot top');p2.appendChild(TTx);
bh.appendChild(bseg);p2.appendChild(bh);
var BG=el('div','bud');p2.insertBefore(BG,bh);
var BK=el('div','bk');p2.appendChild(BK);
var CH=el('div','chs');p2.appendChild(CH);
p3.appendChild(el('h3',null,'Mỗi người'));
var P=el('div');p3.appendChild(P);
p3.appendChild(el('h3',null,'Cách thanh toán gọn nhất'));
var PMsg=el('div','sp-err');PMsg.setAttribute('role','status');p3.appendChild(PMsg);
var T=el('div','scs');p3.appendChild(T);
p3.appendChild(el('h3',null,'Xếp hạng chi tiêu mỗi người'));
var PS=el('div','pst2');p3.appendChild(PS);
p3.appendChild(el('p','sp-fn','Chia đều cho những người được chọn ở mỗi khoản. Khoản bằng baht được quy đổi sang đồng theo tỉ giá ở trên.'));
p1.insertBefore(HB,p1.firstChild);
root.appendChild(box);
showPane(0);updFab();

function err(m){er.textContent=m||''}
function resetForm(){
  fd.value='';fa.value='';fc.value='VND';fdt.value=defDate();paintD();S.sel=DEFSEL.slice();paintChips();S.cat='khac';paintCats();S.rcs=[];paintRc();
  S.edit=null;ft.textContent='Thêm khoản chi';add.textContent='Lưu';dx.hidden=true;err('');rs.textContent='';render();
}
function loadEdit(e){
  fd.value=e.desc||'';fa.value=e.amt;fc.value=e.cur==='THB'?'THB':'VND';fp.value=e.pay;fdt.value=dOf(e)||defDate();paintD();
  S.sel=ownOf(e);paintChips();S.cat=catOf(e);paintCats();
  S.rcs=imgsOf(e);paintRc();rs.textContent='';err('');
  S.edit=e.id;ft.textContent='Sửa khoản chi';add.textContent='Lưu';dx.hidden=false;
  openSheet();render();
}
cn.addEventListener('click',closeSheet);
function setMode(m){
  S.mode=m;
  st.textContent=m==='db'?'Đồng bộ chung: cả nhóm cùng thấy và cùng nhập được.':m==='local'?'Chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…';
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
  if(old){S.exp=S.exp.map(function(x){return x.id===e.id?e:x})}else S.exp.push(e);
  if(S.db){
    try{S.db.collection('expenses').doc(e.id).set(e).catch(function(){err('Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.')})}
    catch(x){err('Không lưu được.')}
  }else lsSet();
  resetForm();sh.hidden=true;showPane(0);
}
add.addEventListener('click',addExp);
[fd,fa].forEach(function(i){i.addEventListener('keydown',function(ev){if(ev.key==='Enter')addExp()})});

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
    s2.appendChild(sv('circle',{cx:90,cy:90,r:R,fill:'none',stroke:PAL[i%PAL.length],'stroke-width':28,'stroke-dasharray':Math.max(0,len-(cats.length>1?1.5:0))+' '+C,'stroke-dashoffset':-off,transform:'rotate(-90 90 90)'}));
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
  });
  CH.appendChild(lg);
}
function countTo(n,to){var from=n._v||0;n._v=to;
  if(from===to||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)){n.textContent=vnd(to);return}
  var t0=performance.now(),d=650;
  function f(t){var k=Math.min(1,(t-t0)/d);k=1-Math.pow(1-k,3);n.textContent=vnd(from+(to-from)*k);if(k<1&&n._v===to)requestAnimationFrame(f)}
  requestAnimationFrame(f)}
function passF(e){return (!S.fcat||catOf(e)===S.fcat)&&(S.fpay<0||e.pay===S.fpay)}
function hbar(p){var b=el('div','hbar'),i=el('i');i.style.width=Math.min(100,Math.max(p>0?3:0,p))+'%';i.className=p>100?'over':p>=85?'warn':'ok';b.appendChild(i);return b}
function note(spent,bud){var p=spent/bud*100;return p>100?'Vượt '+vnd(spent-bud)+', cân nhắc giảm các khoản sau':p>=85?'Sắp chạm ngân sách, còn '+vnd(bud-spent):p>=60?'Đang ổn, còn '+vnd(bud-spent):'Còn thoải mái, còn '+vnd(bud-spent)}
function paintFilters(ex,byC){
  FB.textContent='';
  function chip(txt,on,fn,ic){var b=el('button','fc'+(on?' on':''));b.type='button';b.setAttribute('aria-pressed',on);if(ic)b.appendChild(ci(ic,14));b.appendChild(document.createTextNode(txt));b.addEventListener('click',fn);FB.appendChild(b)}
  chip('Tất cả',!S.fcat&&S.fpay<0,function(){S.fcat='';S.fpay=-1;render()});
  CATS.forEach(function(c){if(byC[c[0]]>0)chip(c[2],S.fcat===c[0],function(){S.fcat=S.fcat===c[0]?'':c[0];render()},c[1])});
  var pays={};ex.forEach(function(e){if(payOk(e))pays[e.pay]=1});
  Object.keys(pays).forEach(function(k){k=+k;var b=el('button','fc fp'+(S.fpay===k?' on':''));b.type='button';b.setAttribute('aria-pressed',S.fpay===k);b.appendChild(av(k));b.appendChild(document.createTextNode(M[k]+' trả'));b.addEventListener('click',function(){S.fpay=S.fpay===k?-1:k;render()});FB.appendChild(b)});
}
function paintHero(tot,cnt,byC){
  countTo(HBn,tot);
  HBs.textContent=cnt?cnt+' khoản · trung bình '+vnd(tot/M.length)+' mỗi người':'Chưa có khoản chi nào';
  HBb.textContent='';
  var sb=0,sp=0;CATS.forEach(function(c){var b=+S.bud[c[0]]||0;if(b>0){sb+=b;sp+=byC[c[0]]||0}});
  if(sb>0){HBb.appendChild(el('div','hbl','Ngân sách đã đặt: '+vnd(sp)+' / '+vnd(sb)));HBb.appendChild(hbar(sp/sb*100));HBb.appendChild(el('div','hbn',note(sp,sb)))}
}
function paintBudget(byC){
  BG.textContent='';BG.appendChild(el('h3',null,'Ngân sách theo hạng mục'));
  var any=false;
  CATS.forEach(function(c){
    var k=c[0],sp=byC[k]||0,bd=+S.bud[k]||0;
    var w=el('div','bgi'),h=el('div','bgh'),l=el('span','bgl');l.appendChild(ci(c[1],16));l.appendChild(document.createTextNode(c[2]));
    var r=el('span','bgr');r.appendChild(el('span','bgv',bd>0?vnd(sp)+' / '+vnd(bd):vnd(sp)));
    var eb=el('button','bge',bd>0?'Sửa':'Đặt');eb.type='button';eb.setAttribute('aria-label',(bd>0?'Sửa':'Đặt')+' ngân sách '+c[2]);
    eb.addEventListener('click',function(){
      var inp=el('input');inp.type='number';inp.inputMode='numeric';inp.min='0';inp.placeholder='Ngân sách (₫)';inp.value=bd>0?bd:'';inp.setAttribute('aria-label','Ngân sách '+c[2]);
      r.textContent='';r.appendChild(inp);inp.focus();
      var fin=false;function save(){if(fin)return;fin=true;var v=Math.round(parseFloat(inp.value));if(v>0)S.bud[k]=v;else delete S.bud[k];xSave('bud');render()}
      inp.addEventListener('keydown',function(ev){if(ev.key==='Enter')save();if(ev.key==='Escape'){fin=true;render()}});inp.addEventListener('blur',save);
    });
    r.appendChild(eb);h.appendChild(l);h.appendChild(r);w.appendChild(h);
    if(bd>0){w.appendChild(hbar(sp/bd*100));w.appendChild(el('div','hbn',note(sp,bd)))}
    if(bd>0||sp>0){BG.appendChild(w);any=true}
  });
  if(!any)BG.appendChild(el('div','none','Chưa có khoản chi. Thêm khoản chi rồi đặt ngân sách cho từng hạng mục.'));
}
async function hashPin(p){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bkk27|'+p));return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')}
async function askPin(ok){
  PMsg.textContent='';
  var p=window.prompt(S.pinh?'Nhập mã PIN để xác nhận (chỉ người chốt sổ biết):':'Chưa có mã PIN. Đặt mã PIN 4 đến 8 số, chỉ người chốt sổ biết:');
  if(p===null)return;p=p.trim();
  if(!/^\d{4,8}$/.test(p)){PMsg.textContent='Mã PIN gồm 4 đến 8 chữ số.';return}
  var h;try{h=await hashPin(p)}catch(e){PMsg.textContent='Trình duyệt không hỗ trợ xác nhận PIN.';return}
  if(!S.pinh){S.pinh=h;xSave('pin');ok();return}
  if(h!==S.pinh){PMsg.textContent='Sai mã PIN.';return}
  ok();
}
function render(){updHint();
  L.textContent='';P.textContent='';T.textContent='';BK.textContent='';PS.textContent='';CH.textContent='';
  var ex=S.exp.slice().sort(function(a,b){return dOf(a).localeCompare(dOf(b))||(a.t||0)-(b.t||0)});
  var paid=M.map(function(){return 0}),owe=M.map(function(){return 0}),tot=0,cntOk=0,byC={},byD={};
  if(!ex.length)L.appendChild(el('div','none','Chưa có khoản chi nào.'));
  ex.forEach(function(e){
    var v=toV(e);if(!(v>0))return;
    var o=ownOf(e);
    if(!o.length||!payOk(e))return;
    cntOk++;tot+=v;byC[catOf(e)]=(byC[catOf(e)]||0)+v;var dk=dOf(e)||'-';byD[dk]=(byD[dk]||0)+v;paid[e.pay]+=v;o.forEach(function(i){owe[i]+=v/o.length});
    var r=el('div','ex'+(S.edit===e.id?' editing':''));
    var tb=el('b');tb.appendChild(ci(CM[catOf(e)].i,15));tb.appendChild(document.createTextNode(' '+e.desc));r.appendChild(tb);
    var am=el('div','amt',fmt(e.amt,e.cur));
    if(e.cur==='THB'){am.appendChild(document.createElement('br'));var s=el('span','meta','≈ '+vnd(v));am.appendChild(s)}
    r.appendChild(am);
    var m=el('div','meta');m.appendChild(av(e.pay));m.appendChild(document.createTextNode(M[e.pay]+' trả · chia '));
    o.forEach(function(i){m.appendChild(av(i))});
    imgsOf(e).forEach(function(id,k){
      var th=el('button','th');th.type='button';th.setAttribute('aria-label','Xem hoá đơn '+(k+1));
      var ti=el('img');ti.src=blobUrl(id);ti.alt='';ti.loading='lazy';th.appendChild(ti);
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
    sb.addEventListener('click',function(){exOpen=null;delExp(e.id)});
    wx.appendChild(sb);wx.appendChild(r);
    wireSwipe(r,e);
    if(passF(e))L.appendChild(wx);
  });
  if(ex.length&&!L.children.length)L.appendChild(el('div','none','Không có khoản nào khớp bộ lọc.'));
  TT.textContent='';TT.appendChild(el('span','l','Tổng chi cả nhóm'));TT.appendChild(el('b',null,vnd(tot)));
  paintFilters(ex,byC);paintHero(tot,cntOk,byC);paintBudget(byC);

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
    var w=el('div','bki'),h=el('div','bkt'),l=el('span','bkl');
    var open=!!S.xo[r.id];
    var tg=el('button','bkx');tg.type='button';tg.setAttribute('aria-expanded',open);tg.setAttribute('aria-label',(open?'Thu gọn ':'Xem chi tiết ')+r.n);
    tg.innerHTML=icoSvg(open?'minus':'plus',16);
    tg.addEventListener('click',function(){S.xo[r.id]=!S.xo[r.id];render()});
    l.appendChild(tg);
    if(r.k)l.appendChild(ci(r.k,16));l.appendChild(document.createTextNode(r.n));
    h.appendChild(l);var rt=el('span','bkv');rt.appendChild(document.createTextNode(vnd(r.v)));rt.appendChild(el('em',null,Math.round(r.v/tot*100)+'%'));h.appendChild(rt);
    var tr0=el('div','bkb'),fl=el('i');fl.style.width=Math.max(2,r.v/mx*100)+'%';tr0.appendChild(fl);
    w.appendChild(h);w.appendChild(tr0);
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
    var r=el('div','pp');r.appendChild(av(i));var nmE=el('div','nm',n);nmE.appendChild(el('span','bdg '+(b>0.5?'b-own':b<-0.5?'b-pay':'b-ok'),b>0.5?'Chủ chi':b<-0.5?'Cần thanh toán':'Đã cấn trừ xong'));r.appendChild(nmE);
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
  if(!tr.length)T.appendChild(el('div','none',ex.length?'Không ai nợ ai.':'Thêm khoản chi để xem ai chuyển cho ai.'));
  var nPaid=0;
  tr.forEach(function(q){var kk=q[0]+'>'+q[1]+'@'+Math.round(q[2]);if(S.paid[kk])nPaid++});
  if(tr.length)T.appendChild(el('div','sprog','Đã chốt '+nPaid+'/'+tr.length+' khoản chuyển'));
  tr.forEach(function(q){
    var key=q[0]+'>'+q[1]+'@'+Math.round(q[2]),done=!!S.paid[key];
    var r=el('div','scard'+(done?' done':'')+(S.justPaid===key?' pop':''));
    var top=el('div','sct');top.appendChild(av(q[0]));top.appendChild(el('span','scn',M[q[0]]));top.appendChild(el('span','sca','→'));top.appendChild(av(q[1]));top.appendChild(el('span','scn',M[q[1]]));
    r.appendChild(top);
    r.appendChild(el('div','scm',vnd(q[2])));
    var bt=el('button','scb'+(done?' undo':''),done?'✓ Đã trả · Hoàn tác':'Đã trả');bt.type='button';
    bt.setAttribute('aria-label',(done?'Hoàn tác đã trả ':'Đánh dấu đã trả ')+M[q[0]]+' chuyển '+M[q[1]]);
    bt.addEventListener('click',function(){askPin(function(){if(done){delete S.paid[key];S.justPaid=''}else{S.paid[key]=1;S.justPaid=key}xSave('paid');render()})});
    r.appendChild(bt);T.appendChild(r);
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
    db.doc('settings/budget').onSnapshot(function(s){if(s.exists){S.bud=s.data().b||{};render()}});
    db.doc('settings/paid').onSnapshot(function(s){if(s.exists){S.paid=s.data().ok||{};render()}});
    db.doc('settings/pin').onSnapshot(function(s){if(s.exists){S.pinh=s.data().h||''}});
    db.doc('settings/rate').onSnapshot(function(s){
      if(s.exists){var v=s.data().v;if(v>0){S.rate=v;ri.value=v;render()}}
    });
  }catch(e){setMode('local')}
})();
})();

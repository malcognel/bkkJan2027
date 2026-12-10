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
var note=el('p','bknote','Khôi phục sẽ ghi đè các mục trùng mã và thêm mục mới, không xoá mục đang có. Ảnh được tải lên lại.');
box.append(h,msg,b1,b3,ta,b4,b2,fi,note,cl);ov.appendChild(box);document.body.appendChild(ov);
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
  ['imgs','photos'].forEach(function(k){if(Array.isArray(c[k]))c[k]=c[k].map(function(x){return map[x]||x}).filter(okId)});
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
})();

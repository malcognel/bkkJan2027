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

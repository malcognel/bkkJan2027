/* Lớp lưu dữ liệu cho bản chạy độc lập (ngoài Claude).
   Trong artifact của Claude thì window.claude đã có sẵn, file này không làm gì.
   Ngoài artifact: nếu config.js có scriptUrl thì dữ liệu và ảnh lưu trên Google Drive
   qua Google Apps Script (apps-script/Code.gs), ai có link đều dùng chung được. */
(function(){
if(window.claude&&window.claude.use)return;
var cfg=window.APP_CONFIG||{},URL=String(cfg.scriptUrl||'').trim();
window.STANDALONE=true;
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(URL))return;   // không cấu hình: chế độ lưu trên máy
window.blobUrl=function(id,w){return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+(w||1200)};

window.fetchPhotoB64=function(id){return api('?action=img&id='+encodeURIComponent(id)).then(function(r){if(!r||!r.ok)throw new Error('img');return {mime:r.mime,b64:r.b64}})};
var KEY='';try{KEY=localStorage.getItem('bkk-key')||''}catch(e){}
var data={},ver='',inflight=0,lastWrite=0,ls={},ds={},started=false,timer=null,CK='bkk-cache',hasCache=false,svT=null;
/* bộ nhớ đệm: mở app là có dữ liệu ngay, bản mới từ máy chủ về sau thì cập nhật đè lên */
try{var cc=JSON.parse(localStorage.getItem(CK)||'null');if(cc&&cc.data&&KEY){data=cc.data;ver=String(cc.ver||'');hasCache=true}}catch(e){}
function saveCache(){clearTimeout(svT);svT=setTimeout(function(){try{localStorage.setItem(CK,JSON.stringify({ver:ver,data:data}))}catch(e){}},600)}
function jsonp(qs){
  return new Promise(function(res,rej){
    var name='bkkcb'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
    var s=document.createElement('script'),done=false;
    var to=setTimeout(function(){fin();rej(new Error('timeout'))},25000);
    function fin(){done=true;clearTimeout(to);try{delete window[name]}catch(e){window[name]=undefined}if(s.parentNode)s.parentNode.removeChild(s)}
    window[name]=function(r){if(done)return;fin();res(r)};
    s.onerror=function(){if(done)return;fin();rej(new Error('network'))};
    s.src=URL+'?'+qs+(KEY?'&k='+encodeURIComponent(KEY):'')+'&callback='+name;
    document.head.appendChild(s);
  });
}

function sha(pw){return crypto.subtle.digest('SHA-256',new TextEncoder().encode('bkk27|'+pw)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return ('0'+x.toString(16)).slice(-2)}).join('')})}
function unlock(){
  return jsonp('action=chk').then(function(r){
    if(r&&r.ok)return;
    if(!r||r.err!=='auth')throw new Error((r&&r.err)||'bad');
    return new Promise(function(res){
      var o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99999;background:#f6f2ea;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif';
      o.innerHTML='<form style="background:#fffdf8;border:1px solid #e3dccd;border-radius:18px;padding:24px;max-width:340px;width:100%;text-align:center"><div style="font-size:18px;font-weight:700;margin-bottom:6px;color:#2b2a26">BKK TRIP 01/27</div><div style="font-size:13.5px;color:#7a756a;margin-bottom:14px">Nhập mật khẩu của nhóm để mở</div><input type="password" autocomplete="current-password" placeholder="Mật khẩu" style="width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #e3dccd;border-radius:12px;margin-bottom:10px"><button type="submit" style="width:100%;font-size:15px;font-weight:700;padding:12px;border:0;border-radius:12px;background:#2b2a26;color:#fffdf8;cursor:pointer">Mở khoá</button><div class="e" style="color:#b8643f;font-size:13px;min-height:18px;margin-top:8px"></div></form>';
      document.body.appendChild(o);
      var f=o.querySelector('form'),i=o.querySelector('input'),e=o.querySelector('.e');i.focus();
      f.addEventListener('submit',function(ev){ev.preventDefault();e.textContent='Đang kiểm tra...';
        sha(i.value.trim()).then(function(h){KEY=h;return jsonp('action=chk')}).then(function(r2){
          if(r2&&r2.ok){try{localStorage.setItem('bkk-key',KEY)}catch(x){}o.remove();res()}
          else{KEY='';e.textContent='Sai mật khẩu.';i.select()}
        }).catch(function(){KEY='';e.textContent='Không kết nối được, thử lại.'});
      });
    });
  });
}
var WHO='';try{WHO=localStorage.getItem('bkk-who')||''}catch(e){}
var NAMES=['Lâm','Mai','Công','Tiên','Bảo','Jen'];
function askWho(force){
  if(WHO&&!force)return Promise.resolve();
  return new Promise(function(res){
    var o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99999;background:#f6f2ea;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif';
    o.innerHTML='<div style="background:#fffdf8;border:1px solid #e3dccd;border-radius:18px;padding:24px;max-width:340px;width:100%;text-align:center"><div style="font-size:18px;font-weight:700;margin-bottom:6px;color:#2b2a26">Bạn là ai?</div><div style="font-size:13.5px;color:#7a756a;margin-bottom:14px">Để lịch sử ghi đúng người thêm, sửa, xoá</div><div class="n" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div></div>';
    var g=o.querySelector('.n');
    NAMES.forEach(function(n){var b=document.createElement('button');b.type='button';b.textContent=n;b.style.cssText='font-size:16px;font-weight:600;padding:12px;border:1px solid #e3dccd;border-radius:12px;background:#fff;color:#2b2a26;cursor:pointer';b.onclick=function(){WHO=n;try{localStorage.setItem('bkk-who',n)}catch(x){}o.remove();res()};g.appendChild(b)});
    document.body.appendChild(o);
  });
}
function logOp(op,c,i,before,after){
  if(c==='log'||c==='avatars'||c==='gallery'||c==='media'||(c==='todo'&&(i==='cfg'||String(i).charAt(0)==='m')))return;
  var id='L'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
  var e={t:Date.now(),who:WHO||'?',op:op,c:c,i:i};
  if(before!==undefined)e.before=before;if(after!==undefined)e.after=after;
  localSet('log',id,e);
  inflight++;jsonp('action=set&col=log&id='+encodeURIComponent(id)+'&d='+encodeURIComponent(JSON.stringify(e))).then(function(){inflight--;lastWrite=Date.now()},function(){inflight--});
  var ks=Object.keys(data.log||{});
  if(ks.length>340){ks.sort();ks.slice(0,ks.length-300).forEach(function(k){localDel('log',k);jsonp('action=del&col=log&id='+encodeURIComponent(k)).catch(function(){})})}
}
window.BKK={who:function(){return WHO},changeWho:function(){return askWho(true)}};
function api(path){return jsonp(path.replace(/^\?/,''))}
function post(body){
  inflight++;
  var q;
  if(body.a==='set')q='action=set&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i)+'&d='+encodeURIComponent(JSON.stringify(body.d));
  else q='action=del&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i);
  return jsonp(q).then(function(r){inflight--;lastWrite=Date.now();if(!r||!r.ok)throw new Error((r&&r.err)||'fail');if(r.ver)ver=r.ver;return r},function(e){inflight--;throw e});
}
function upload(mime,b64){
  var d=b64.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),CH=7500,tot=Math.ceil(d.length/CH);
  var nm='u'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36),i=0;
  function next(){
    if(i>=tot)return jsonp('action=fin&nm='+nm+'&n='+tot+'&mime='+encodeURIComponent(mime)).then(function(r){if(!r||!r.ok)throw new Error((r&&r.err)||'fin');return r});
    var ps=[];for(var j=i;j<Math.min(tot,i+12);j++)ps.push(jsonp('action=chunk&nm='+nm+'&i='+j+'&p='+d.slice(j*CH,(j+1)*CH)));
    i+=12;
    return Promise.all(ps).then(function(rs){rs.forEach(function(r){if(!r||!r.ok)throw new Error('chunk')});return next()});
  }
  return next();
}
function docsOf(c){return Object.keys(data[c]||{}).map(function(id){var o=data[c][id];return {id:id,data:function(){return o},exists:true}})}
function fire(c){
  (ls[c]||[]).forEach(function(cb){try{cb({docs:docsOf(c)})}catch(e){}});
  Object.keys(ds).forEach(function(p){
    var pc=p.split('/')[0],pi=p.split('/')[1];if(pc!==c)return;
    var o=(data[c]||{})[pi];
    ds[p].forEach(function(cb){try{cb(o?{exists:true,data:function(){return o}}:{exists:false,data:function(){return undefined}})}catch(e){}});
  });
}
function apply(next){
  var cols={};Object.keys(data).forEach(function(c){cols[c]=1});Object.keys(next).forEach(function(c){cols[c]=1});
  var old=data;data=next;saveCache();
  Object.keys(cols).forEach(function(c){if(JSON.stringify(old[c]||{})!==JSON.stringify(next[c]||{}))fire(c)});
}
function poll(first){
  if(inflight||Date.now()-lastWrite<3000)return Promise.resolve();
  return api('?action=list&v='+encodeURIComponent(first?'':ver)+'&_='+Date.now()).then(function(r){
    if(!r||!r.ok)throw new Error('bad');
    if(r.same)return;
    if(inflight||Date.now()-lastWrite<3000)return;
    ver=r.ver||'';apply(r.data||{});
  });
}
function start(){
  if(started)return;started=true;
  timer=setInterval(function(){if(!document.hidden)poll(false).catch(function(){})},6000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)poll(false).catch(function(){})});
  window.addEventListener('online',function(){poll(false).catch(function(){})});
}
function localSet(c,i,o){data[c]=data[c]||{};data[c][i]=o;saveCache();fire(c)}
function localDel(c,i){if(data[c]&&data[c][i]!==undefined){delete data[c][i];saveCache();fire(c)}}
var db={
  collection:function(c){return {
    doc:function(i){return {
      set:function(o){var copy=JSON.parse(JSON.stringify(o)),b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localSet(c,i,copy);logOp(b===undefined?'add':'edit',c,i,b,copy);return post({a:'set',c:c,i:i,d:copy})},
      delete:function(){var b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localDel(c,i);logOp('del',c,i,b);return post({a:'del',c:c,i:i})}
    }},
    onSnapshot:function(cb){(ls[c]=ls[c]||[]).push(cb);setTimeout(function(){try{cb({docs:docsOf(c)})}catch(e){}},0);
      return function(){ls[c]=(ls[c]||[]).filter(function(x){return x!==cb})}}
  }},
  doc:function(p){var c=p.split('/')[0],i=p.split('/')[1];return {
    set:function(o){var copy=JSON.parse(JSON.stringify(o)),b=(data[c]||{})[i];b=b===undefined?undefined:JSON.parse(JSON.stringify(b));localSet(c,i,copy);logOp(b===undefined?'add':'edit',c,i,b,copy);return post({a:'set',c:c,i:i,d:copy})},
    onSnapshot:function(cb){(ds[p]=ds[p]||[]).push(cb);var o=(data[c]||{})[i];
      setTimeout(function(){try{cb(o?{exists:true,data:function(){return o}}:{exists:false,data:function(){return undefined}})}catch(e){}},0);
      return function(){ds[p]=(ds[p]||[]).filter(function(x){return x!==cb})}}
  }}
};
function blobToB64(b){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=function(){rej(new Error('read'))};r.readAsDataURL(b)})}
var assets={upload:function(b,meta){
  return blobToB64(b).then(function(b64){inflight++;return upload(b.type||'image/jpeg',b64).then(function(r){inflight--;lastWrite=Date.now();if(r&&r.id){try{if(window.BKKMedia)window.BKKMedia.register(r.id,meta||{from:'khac'})}catch(e){}}return r},function(e){inflight--;throw e})}).then(function(r){if(!r.id)throw new Error('noid');return {id:r.id}});
}};
var ready=null;
window.claude={use:function(k){
  if(k==='assets')return Promise.resolve(assets);
  if(k!=='db')return Promise.resolve(null);
  if(!ready){
    /* đã có bản lưu trên máy: hiện ngay, đồng bộ nền; chưa có: hỏi mật khẩu nếu cần rồi tải */
    var load0=function(){
      return api('?action=list&v='+encodeURIComponent(ver)+'&_='+Date.now()).then(function(r){
        if(r&&r.err==='auth')return unlock().then(load0);
        if(!r||!r.ok)throw new Error((r&&r.err)||'bad');
        if(r.same)return;
        ver=r.ver||'';apply(r.data||{});
      });
    };
    if(hasCache)ready=askWho().then(function(){start();load0().catch(function(e){window.BACKEND_ERR=String(e&&e.message||e)});return db});
    else ready=load0().then(function(){return askWho()}).then(function(){start();return db},function(e){window.BACKEND_ERR=String(e&&e.message||e);return null});
  }
  return ready;
}};
})();

/* Lớp lưu dữ liệu cho bản chạy độc lập (ngoài Claude).
   Trong artifact của Claude thì window.claude đã có sẵn, file này không làm gì.
   Ngoài artifact: nếu config.js có scriptUrl thì dữ liệu và ảnh lưu trên Google Drive
   qua Google Apps Script (apps-script/Code.gs), ai có link đều dùng chung được. */
(function(){
if(window.claude&&window.claude.use)return;
var cfg=window.APP_CONFIG||{},URL=String(cfg.scriptUrl||'').trim();
window.STANDALONE=true;
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(URL))return;   // không cấu hình: chế độ lưu trên máy
window.blobUrl=function(id){return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w1200'};

window.fetchPhotoB64=function(id){return api('?action=img&id='+encodeURIComponent(id)).then(function(r){if(!r||!r.ok)throw new Error('img');return {mime:r.mime,b64:r.b64}})};
var data={},ver='',inflight=0,lastWrite=0,ls={},ds={},started=false,timer=null;
function jsonp(qs){
  return new Promise(function(res,rej){
    var name='bkkcb'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
    var s=document.createElement('script'),done=false;
    var to=setTimeout(function(){fin();rej(new Error('timeout'))},25000);
    function fin(){done=true;clearTimeout(to);try{delete window[name]}catch(e){window[name]=undefined}if(s.parentNode)s.parentNode.removeChild(s)}
    window[name]=function(r){if(done)return;fin();res(r)};
    s.onerror=function(){if(done)return;fin();rej(new Error('network'))};
    s.src=URL+'?'+qs+'&callback='+name;
    document.head.appendChild(s);
  });
}
function api(path){return jsonp(path.replace(/^\?/,''))}
function post(body){
  inflight++;
  var q;
  if(body.a==='set')q='action=set&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i)+'&d='+encodeURIComponent(JSON.stringify(body.d));
  else q='action=del&col='+encodeURIComponent(body.c)+'&id='+encodeURIComponent(body.i);
  return jsonp(q).then(function(r){inflight--;lastWrite=Date.now();if(!r||!r.ok)throw new Error((r&&r.err)||'fail');if(r.ver)ver=r.ver;return r},function(e){inflight--;throw e});
}
function upload(mime,b64){
  return new Promise(function(res,rej){
    var tok='t'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
    var ifr=document.createElement('iframe');ifr.name='f'+tok;ifr.style.display='none';
    var f=document.createElement('form');f.method='POST';f.action=URL;f.target=ifr.name;f.style.display='none';
    [['a','up'],['mime',mime],['b64',b64],['tok',tok]].forEach(function(p){var i=document.createElement('input');i.type='hidden';i.name=p[0];i.value=p[1];f.appendChild(i)});
    var to=setTimeout(function(){cl();rej(new Error('timeout'))},60000);
    function cl(){clearTimeout(to);window.removeEventListener('message',onm);if(f.parentNode)f.parentNode.removeChild(f);if(ifr.parentNode)ifr.parentNode.removeChild(ifr)}
    function onm(ev){var d=ev.data;if(!d||d.bkk!==tok)return;cl();if(d.r&&d.r.ok)res(d.r);else rej(new Error((d.r&&d.r.err)||'fail'))}
    window.addEventListener('message',onm);
    document.body.appendChild(ifr);document.body.appendChild(f);f.submit();
  });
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
  var old=data;data=next;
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
function localSet(c,i,o){data[c]=data[c]||{};data[c][i]=o;fire(c)}
function localDel(c,i){if(data[c]&&data[c][i]!==undefined){delete data[c][i];fire(c)}}
var db={
  collection:function(c){return {
    doc:function(i){return {
      set:function(o){var copy=JSON.parse(JSON.stringify(o));localSet(c,i,copy);return post({a:'set',c:c,i:i,d:copy})},
      delete:function(){localDel(c,i);return post({a:'del',c:c,i:i})}
    }},
    onSnapshot:function(cb){(ls[c]=ls[c]||[]).push(cb);setTimeout(function(){try{cb({docs:docsOf(c)})}catch(e){}},0);
      return function(){ls[c]=(ls[c]||[]).filter(function(x){return x!==cb})}}
  }},
  doc:function(p){var c=p.split('/')[0],i=p.split('/')[1];return {
    set:function(o){var copy=JSON.parse(JSON.stringify(o));localSet(c,i,copy);return post({a:'set',c:c,i:i,d:copy})},
    onSnapshot:function(cb){(ds[p]=ds[p]||[]).push(cb);var o=(data[c]||{})[i];
      setTimeout(function(){try{cb(o?{exists:true,data:function(){return o}}:{exists:false,data:function(){return undefined}})}catch(e){}},0);
      return function(){ds[p]=(ds[p]||[]).filter(function(x){return x!==cb})}}
  }}
};
function blobToB64(b){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(String(r.result).split(',')[1]||'')};r.onerror=function(){rej(new Error('read'))};r.readAsDataURL(b)})}
var assets={upload:function(b){
  return blobToB64(b).then(function(b64){inflight++;return upload(b.type||'image/jpeg',b64).then(function(r){inflight--;lastWrite=Date.now();return r},function(e){inflight--;throw e})}).then(function(r){if(!r.id)throw new Error('noid');return {id:r.id}});
}};
var ready=null;
window.claude={use:function(k){
  if(k==='assets')return Promise.resolve(assets);
  if(k!=='db')return Promise.resolve(null);
  if(!ready)ready=poll(true).then(function(){start();return db},function(e){window.BACKEND_ERR=String(e&&e.message||e);return null});
  return ready;
}};
})();

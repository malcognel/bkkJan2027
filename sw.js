/* sw.js — mở app gần như tức thì, kể cả sau khi đã cập nhật.
   - File có ?v= (app.css, boot.js, app.js...) không đổi nội dung theo URL: lấy từ máy, không hỏi mạng.
   - Trang chính (index.html) và ảnh: lấy từ máy ngay, tải bản mới ở nền; có bản mới thì báo "Cập nhật".
   - Chỉ file cùng nguồn; Apps Script, Drive, font đi thẳng ra mạng.
   - Trang gửi danh sách file đang dùng để lưu sẵn cho lần mở sau. */
var C='bkk-shell-v3';
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
function tell(){self.clients.matchAll({type:'window'}).then(function(cs){cs.forEach(function(c){c.postMessage('bkk-update')})})}
self.addEventListener('message',function(e){
  var d=e.data;if(!d||!Array.isArray(d.cache))return;
  e.waitUntil(caches.open(C).then(function(c){
    var keep={};d.cache.forEach(function(u){try{var x=new URL(u,self.location.href);if(x.origin===self.location.origin)keep[x.href]=1}catch(_){}});
    return Promise.all(Object.keys(keep).map(function(u){return c.match(u).then(function(h){return h||c.add(u).catch(function(){})})})).then(function(){
      /* bỏ bản cũ của file có ?v= khi đã có bản mới */
      return c.keys().then(function(ks){return Promise.all(ks.map(function(k){
        var x=new URL(k.url);if(x.search.indexOf('v=')<0||keep[x.href])return;
        var same=Object.keys(keep).some(function(u){var y=new URL(u);return y.pathname===x.pathname&&y.search.indexOf('v=')>=0});
        return same?c.delete(k):null;
      }))});
    });
  }));
});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  if(r.mode==='navigate'){
    /* trang chính: lấy bản mới từ mạng trước (bỏ qua cache HTTP); chậm >3s hoặc mất mạng thì dùng bản đã lưu */
    e.respondWith(caches.open(C).then(function(c){
      return new Promise(function(ok){
        var done=false,t=setTimeout(function(){c.match(r).then(function(h){if(h&&!done){done=true;ok(h)}})},3000);
        fetch(r.url,{cache:'no-cache'}).then(function(res){
          if(res&&res.ok)c.put(r,res.clone());
          clearTimeout(t);if(!done){done=true;ok(res)}
        }).catch(function(){clearTimeout(t);c.match(r).then(function(h){if(!done){done=true;ok(h||Response.error())}})});
      });
    }));
    return;
  }
  var fixed=u.search.indexOf('v=')>=0;
  e.respondWith(caches.open(C).then(function(c){
    return c.match(r).then(function(hit){
      if(hit&&fixed)return hit;
      var net=fetch(r).then(function(res){
        if(res&&res.ok){
          var copy=res.clone();
          if(hit&&r.mode==='navigate'){Promise.all([hit.clone().text(),res.clone().text()]).then(function(t){
            if(t[0]===t[1])return;
            /* bản mới: tải sẵn các gói mới vào máy rồi mới báo, để bấm Cập nhật là mở ngay */
            var ls=[],re=/(?:src|href)="([^"]+\?v=[^"]+)"/g,m;while((m=re.exec(t[1])))ls.push(new URL(m[1],u.href).href);
            return Promise.all(ls.map(function(x){return c.match(x).then(function(h){return h||c.add(x).catch(function(){})})})).then(tell);
          })}
          c.put(r,copy);
        }
        return res;
      }).catch(function(){return hit});
      return hit||net;
    });
  }));
});

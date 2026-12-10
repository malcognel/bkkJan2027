/* sw.js — mở lại trang gần như tức thì: file của app lấy từ bộ nhớ máy trước, tải bản mới ở nền.
   Chỉ xử lý file cùng nguồn (html/css/js/ảnh); Apps Script, Drive, font đi thẳng ra mạng.
   Có bản mới thì báo trang để hiện nút "Cập nhật". */
var C='bkk-shell-v1';
self.addEventListener('install',function(){self.skipWaiting()});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
function tell(){self.clients.matchAll({type:'window'}).then(function(cs){cs.forEach(function(c){c.postMessage('bkk-update')})})}
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  e.respondWith(caches.open(C).then(function(c){
    return c.match(r).then(function(hit){
      var net=fetch(r).then(function(res){
        if(res&&res.ok){
          var copy=res.clone();
          if(hit&&r.mode==='navigate'){Promise.all([hit.clone().text(),res.clone().text()]).then(function(t){if(t[0]!==t[1])tell()})}
          c.put(r,copy);
        }
        return res;
      }).catch(function(){return hit});
      return hit||net;
    });
  }));
});

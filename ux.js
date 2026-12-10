/* ux.js — quy ước chung cho mọi trang:
   - Mọi thao tác xoá: hộp xác nhận (BKKUX.del) rồi thông báo "Hoàn tác" 8 giây.
   - Vuốt trái để xoá trên các thẻ dạng danh sách (BKKUX.swipe, chỉ cảm ứng).
   - Esc hoặc bấm ra ngoài thì đóng hộp thoại (hộp xác nhận ưu tiên đóng trước; lịch sử, sao lưu cũng đóng bằng Esc).
   Nạp trước các file khác để xử lý Esc ở pha capture chạy đầu tiên. */
(function(){
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var CF=null,TO=null;

/* ---------- hộp xác nhận ---------- */
function confirmBox(o){
  o=o||{};
  return new Promise(function(res){
    if(CF)CF.finish(false);
    var prev=document.activeElement,ov=el('div','ux-ov'),box=el('div','ux-box');
    box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',o.title||'Xác nhận');
    box.appendChild(el('h2','ux-t',o.title||'Xác nhận?'));
    if(o.text)box.appendChild(el('p','ux-p',o.text));
    var row=el('div','ux-row'),no=el('button','ux-b',o.cancel||'Huỷ'),yes=el('button','ux-b ux-y'+(o.danger===false?'':' ux-d'),o.ok||'Xoá');
    no.type='button';yes.type='button';row.appendChild(no);row.appendChild(yes);box.appendChild(row);ov.appendChild(box);
    var done=false;
    function finish(v){
      if(done)return;done=true;CF=null;ov.remove();
      try{prev&&prev.isConnected&&prev.focus&&prev.focus()}catch(e){}
      res(v);
    }
    CF={finish:finish};
    no.onclick=function(){finish(false)};yes.onclick=function(){finish(true)};
    ov.addEventListener('pointerdown',function(e){ov._d=e.target===ov});
    ov.addEventListener('click',function(e){if(e.target===ov&&ov._d)finish(false)});
    document.body.appendChild(ov);no.focus();
  });
}

/* ---------- thông báo hoàn tác ---------- */
function toast(msg,undo,ms){
  if(TO)TO.close();
  var t=el('div','ux-toast');t.setAttribute('role','status');
  t.appendChild(el('span','ux-tm',msg));
  var tm=null,done=false;
  function close(){if(done)return;done=true;clearTimeout(tm);t.remove();TO=null}
  if(undo){
    var b=el('button','ux-ub','Hoàn tác');b.type='button';
    b.onclick=function(){close();var r;try{r=undo()}catch(e){r=null}Promise.resolve(r).then(function(){toast('Đã hoàn tác.',null,2500)},function(){toast('Chưa hoàn tác được.',null,3500)})};
    t.appendChild(b);
  }
  document.body.appendChild(t);TO={close:close};
  tm=setTimeout(close,ms||8000);
}

/* ---------- xoá có xác nhận + hoàn tác ----------
   run() thực hiện việc xoá và trả về hàm hoàn tác (hoặc Promise của nó). */
function del(o){
  return confirmBox({title:o.title||'Xoá mục này?',text:o.text,ok:o.ok||'Xoá'}).then(function(yes){
    if(!yes)return false;
    return Promise.resolve(o.run()).then(function(undo){toast(o.done||'Đã xoá.',typeof undo==='function'?undo:null);return true});
  });
}

/* ---------- vuốt trái để xoá (cảm ứng) ---------- */
function swipe(node,o){
  o=o||{};
  node.style.touchAction='pan-y';
  var s=null,bg=null,sw=false,LIM=-130,TH=-88;
  var zPrev='';
  function start(){
    var p=node.parentNode,cs=getComputedStyle(node);
    if(getComputedStyle(p).position==='static')p.style.position='relative';
    if(cs.position==='static')node.style.position='relative';
    zPrev=node.style.zIndex;node.style.zIndex='1';node.style.transition='none';
    document.documentElement.style.overflowX='hidden';
    bg=el('span','ux-swbg','Xoá');bg.setAttribute('aria-hidden','true');
    bg.style.cssText='left:'+node.offsetLeft+'px;top:'+node.offsetTop+'px;width:'+node.offsetWidth+'px;height:'+node.offsetHeight+'px;border-radius:'+cs.borderRadius;
    p.insertBefore(bg,node);
  }
  function put(x){node.style.transform=x?'translateX('+x+'px)':''}
  function back(){
    node.style.transition='transform .2s ease';put(0);
    setTimeout(function(){if(bg){bg.remove();bg=null}node.style.transition='';node.style.zIndex=zPrev;document.documentElement.style.overflowX=''},220);
  }
  node.addEventListener('pointerdown',function(e){
    if(e.pointerType!=='touch'||e.target.closest('input,textarea,select,a'))return;
    s={x:e.clientX,y:e.clientY,on:false,id:e.pointerId};
  });
  node.addEventListener('pointermove',function(e){
    if(!s||e.pointerId!==s.id)return;
    var dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(!s.on){
      if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){s=null;return}
      if(dx<-14&&Math.abs(dx)>Math.abs(dy)*1.4){s.on=true;sw=true;try{node.setPointerCapture(s.id)}catch(x){}start()}else return;
    }
    var v=Math.max(LIM,Math.min(0,dx));
    put(v);
  });
  node.addEventListener('touchmove',function(e){if(s&&s.on&&e.cancelable)e.preventDefault()},{passive:false});
  function end(e){
    if(!s)return;var on=s.on,dx=e&&e.clientX!=null?e.clientX-s.x:0;s=null;
    if(!on)return;
    setTimeout(function(){sw=false},120);
    if(dx<TH){
      node.style.transition='transform .15s ease';put(-100);
      var reset=function(){back()};
      Promise.resolve(o.onDelete(reset)).then(function(r){document.documentElement.style.overflowX='';if(r===false)back()},back);
    }else back();
  }
  node.addEventListener('pointerup',end);node.addEventListener('pointercancel',function(){if(s&&s.on)back();s=null});
  node.addEventListener('click',function(e){if(sw){e.stopPropagation();e.preventDefault()}},true);
}

/* ---------- Esc ---------- */
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  if(CF){e.stopImmediatePropagation();e.preventDefault();CF.finish(false);return}
},true);
/* hộp thoại cũ (lịch sử, sao lưu) chưa có Esc */
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var o=document.querySelector('.hsov:not([hidden]),.bkov:not([hidden])');
  if(o){o.hidden=true}
});

window.BKKUX={confirm:confirmBox,toast:toast,del:del,swipe:swipe};
})();

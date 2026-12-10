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
(function buildBar(){
  var q=document.createElement('input');q.type='search';q.className='td-q';q.placeholder='Tìm thẻ…';q.setAttribute('aria-label','Tìm thẻ');q.autocomplete='off';
  q.addEventListener('input',function(){flt.q=q.value.trim().toLowerCase();renderBoard()});
  var mineB=btn('td-chip','Của tôi',function(){flt.me=!flt.me;mineB.setAttribute('aria-pressed',flt.me);mineB.classList.toggle('on',flt.me);renderBoard()});mineB.setAttribute('aria-pressed','false');
  bar.appendChild(q);bar.appendChild(mineB);
  var dots=el('div','td-fl');dots.setAttribute('role','group');dots.setAttribute('aria-label','Lọc theo nhãn');
  LC.forEach(function(c,i){var b=btn('td-dot','',function(){flt.lb=flt.lb===i?-1:i;[].forEach.call(dots.children,function(d,j){d.classList.toggle('on',j===flt.lb);d.setAttribute('aria-pressed',j===flt.lb)});renderBoard()});
    b.style.background=c;b.title=cfg().lb[i];b.setAttribute('aria-label','Lọc nhãn '+cfg().lb[i]);b.setAttribute('aria-pressed','false');dots.appendChild(b)});
  bar.appendChild(dots);
})();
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

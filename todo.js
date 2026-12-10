(function(){
var root=document.getElementById('todo');if(!root)return;
var BASE=['Vé bay HCM → BKK sáng 12/01 và BKK → HCM 18/01 (giờ bay)','Khách sạn Bangkok: 12→14/01 và 15→18/01 (cùng hoặc khác khách sạn)','Khách sạn Koh Larn đêm 14/01','Taxi BKK → Pattaya và giờ tàu ra Koh Larn (đến trưa 14/01)','Giờ tàu Koh Larn → Pattaya ngày 15/01 và cách về BKK','Kế hoạch cho 13/01, 16/01, 17/01'];
var ov={},db=null,ready=false,K='thai-todo2',editId=null,editVal='';
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function svg(p,s){return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
var st=document.getElementById('todo-st');
function setSt(m){if(st)st.textContent=m==='db'?'Đồng bộ chung: cả nhóm cùng thấy, tick và thêm được.':m==='local'?'Chỉ lưu trên máy này, chưa đồng bộ với mọi người.':'Đang kết nối…'}
function lsGet(){
  try{var r=JSON.parse(localStorage.getItem(K)||'null');if(r&&typeof r==='object'&&!Array.isArray(r)){ov=r;return}}catch(e){}
  try{var o=JSON.parse(localStorage.getItem('thai-todo')||'[]');if(Array.isArray(o))o.forEach(function(b,i){if(b)ov['b'+i]={done:true}})}catch(e){}
}
function lsSet(){try{localStorage.setItem(K,JSON.stringify(ov))}catch(e){}}
function items(){
  var out=[];
  BASE.forEach(function(t,i){var id='b'+i,o=ov[id]||{};if(o.del)return;out.push({id:id,text:o.text||t,done:!!o.done,ord:i})});
  Object.keys(ov).forEach(function(id){var o=ov[id];if(id.charAt(0)!=='n'||!o||o.del||!o.text)return;out.push({id:id,text:String(o.text),done:!!o.done,ord:1000+(o.t||0)/1e13})});
  out.sort(function(a,b){return (a.done-b.done)||(a.ord-b.ord)});
  return out;
}
function save(it,patch){
  var o=ov[it.id]||{};var n={};for(var k in o)n[k]=o[k];for(var k2 in patch)n[k2]=patch[k2];
  if(it.id.charAt(0)==='n'){n.text=patch.text!=null?patch.text:it.text;n.t=n.t||o.t||Date.now()}
  ov[it.id]=n;
  if(db){try{db.collection('todo').doc(it.id).set(n).catch(function(){setSt('err')})}catch(e){}}else lsSet();
  render();
}
function add(text){
  text=String(text||'').trim().slice(0,200);if(!text)return false;
  var id='n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  var o={text:text,done:false,t:Date.now()};ov[id]=o;
  if(db){try{db.collection('todo').doc(id).set(o).catch(function(){st.textContent='Không lưu được. Có thể bạn chưa có quyền ghi: nhờ chủ lịch cấp quyền Contributor.'})}catch(e){}}else lsSet();
  render();return true;
}
var form=el('form','tdf'),inp=el('input','tdi'),btn=el('button','tdb','Thêm');
inp.type='text';inp.placeholder='Thêm việc cần chốt…';inp.maxLength=200;inp.setAttribute('aria-label','Việc cần chốt mới');inp.autocomplete='off';
btn.type='submit';
form.appendChild(inp);form.appendChild(btn);
form.addEventListener('submit',function(ev){ev.preventDefault();if(add(inp.value)){inp.value='';inp.focus()}});
var cnt=el('div','tdc'),list=el('div','tdl');
root.textContent='';root.appendChild(form);root.appendChild(cnt);root.appendChild(list);
function render(){
  var its=items(),dn=its.filter(function(x){return x.done}).length;
  cnt.textContent=its.length?dn+'/'+its.length+' đã chốt':'';
  list.textContent='';
  if(!its.length)list.appendChild(el('div','tdn','Chưa có việc nào. Thêm ở ô phía trên.'));
  its.forEach(function(it){
    if(editId===it.id){
      var er=el('form','tdr tde'),ei=el('input','tdi');ei.type='text';ei.maxLength=200;ei.value=editVal;ei.setAttribute('aria-label','Sửa việc cần chốt');ei.autocomplete='off';
      ei.addEventListener('input',function(){editVal=ei.value});
      ei.addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.preventDefault();editId=null;render()}});
      var sv=el('button','tdb','Lưu');sv.type='submit';
      var cn=el('button','tdx');cn.type='button';cn.setAttribute('aria-label','Huỷ sửa');cn.innerHTML=svg('<path d="M6 6l12 12M18 6L6 18"/>',16);
      cn.addEventListener('click',function(){editId=null;render()});
      er.addEventListener('submit',function(ev){ev.preventDefault();var v=ei.value.trim().slice(0,200);if(!v){ei.focus();return}editId=null;save(it,{text:v})});
      er.appendChild(ei);er.appendChild(sv);er.appendChild(cn);list.appendChild(er);
      setTimeout(function(){ei.focus();ei.setSelectionRange(ei.value.length,ei.value.length)},0);
      return;
    }
    var r=el('div','tdr'+(it.done?' dn':'')),cb=el('button','tdk');cb.type='button';
    cb.setAttribute('role','checkbox');cb.setAttribute('aria-checked',it.done);cb.setAttribute('aria-label',it.text);
    cb.innerHTML=it.done?svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>',16):'';
    cb.addEventListener('click',function(){save(it,{done:!it.done})});
    var tx=el('span','tdt',it.text);tx.addEventListener('click',function(){editId=it.id;editVal=it.text;render()});tx.setAttribute('role','button');tx.tabIndex=0;tx.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();editId=it.id;editVal=it.text;render()}});
    var pe=el('button','tdx');pe.type='button';pe.setAttribute('aria-label','Sửa '+it.text);
    pe.innerHTML=svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',16);
    pe.addEventListener('click',function(){editId=it.id;editVal=it.text;render()});
    var dl=el('button','tdx');dl.type='button';dl.setAttribute('aria-label','Xoá '+it.text);dl.innerHTML=svg('<path d="M6 6l12 12M18 6L6 18"/>',16);
    dl.addEventListener('click',function(){
      if(it.id.charAt(0)==='n'){delete ov[it.id];if(db){try{db.collection('todo').doc(it.id).delete().catch(function(){setSt('err')})}catch(e){}}else lsSet();render()}
      else save(it,{del:true});
    });
    r.appendChild(cb);r.appendChild(tx);r.appendChild(pe);r.appendChild(dl);list.appendChild(r);
  });
}
setSt('wait');render();
setTimeout(function(){if(!ready){lsGet();ready=true;setSt('local');render()}},8000);
(async function(){
  var d=null;
  try{if(window.claude&&window.claude.use)d=await window.claude.use('db')}catch(e){}
  if(!d){if(!ready){lsGet();ready=true;setSt('local');render()}return}
  db=d;ready=true;ov={};setSt('db');render();
  try{db.collection('todo').onSnapshot(function(snap){var m={};snap.docs.forEach(function(x){m[x.id]=x.data()});ov=m;render()})}catch(e){setSt('local')}
})();
})();

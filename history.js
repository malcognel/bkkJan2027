/* Lịch sử thay đổi: ai thêm/sửa/xoá gì, lúc nào; hoàn tác từ nhật ký. Chỉ chạy ở bản web có nhật ký (window.BKK). */
(function(){
var bar=document.querySelector('.bar');if(!bar||!window.claude)return;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
var st=document.createElement('style');
st.textContent='.hsbtn{margin-left:8px;border:1px solid var(--line,#e3dccd);background:var(--card,#fff);border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer}.hsov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center}.hsov[hidden]{display:none}.hsbox{background:#fffdf8;width:100%;max-width:560px;max-height:85vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px}.hsrow{border-bottom:1px solid #eee7d8;padding:10px 0;font-size:14px}.hsrow small{color:#7a756a;display:block}.hsrow button{margin-top:6px;border:1px solid #d9d1bf;background:#fff;border-radius:8px;padding:4px 10px;font-size:13px;cursor:pointer}';
document.head.appendChild(st);
var btn=el('button','hsbtn','Lịch sử');btn.type='button';
var who=el('button','hsbtn','');who.type='button';
var wrap=el('span');wrap.appendChild(who);wrap.appendChild(btn);
var dt=bar.querySelector('.dt');(dt?dt:bar).insertAdjacentElement(dt?'afterend':'beforeend',wrap);
function showWho(){who.textContent=(window.BKK&&BKK.who())||'?'}
who.onclick=function(){if(window.BKK)BKK.changeWho().then(showWho)};
var ov=el('div','hsov');ov.hidden=true;var box=el('div','hsbox');ov.appendChild(box);document.body.appendChild(ov);
ov.addEventListener('click',function(e){if(e.target===ov)ov.hidden=true});
var LBL={expenses:'Chi tiêu',plan:'Lịch',todo:'To do',settings:'Cài đặt'};
var OP={add:'thêm',edit:'sửa',del:'xoá',undo:'hoàn tác'};
function title(o){if(!o)return '';var k=['name','title','text','label','desc','note','what'];for(var j=0;j<k.length;j++)if(typeof o[k[j]]==='string'&&o[k[j]])return o[k[j]].slice(0,60);return ''}
function fmt(t){var d=new Date(t),p=function(n){return ('0'+n).slice(-2)};return p(d.getHours())+':'+p(d.getMinutes())+' '+p(d.getDate())+'/'+p(d.getMonth()+1)}
var db=null,logs=[];
function render(){
  box.textContent='';
  var me=(window.BKK&&BKK.who&&BKK.who())||'',admin=me==='Lâm';
  var view=admin?logs:logs.filter(function(e){return e.who===me});
  var h=el('b',null,admin?'Lịch sử thay đổi (tất cả)':'Lịch sử của bạn');h.style.fontSize='17px';box.appendChild(h);
  if(!view.length)box.appendChild(el('div','hsrow','Chưa có thay đổi nào.'));
  view.forEach(function(e){
    var r=el('div','hsrow');
    var t=title(e.after)||title(e.before)||e.i;
    r.appendChild(el('span',null,e.who+' '+(OP[e.op]||e.op)+' '+(LBL[e.c]||e.c)+': '+t));
    r.appendChild(el('small',null,fmt(e.t)));
    if(admin&&e.op!=='undo'&&(e.c!=='log')){
      var b=el('button',null,e.op==='add'?'Hoàn tác (xoá khoản này)':'Hoàn tác (khôi phục bản cũ)');b.type='button';
      b.onclick=function(){
        BKKUX.confirm({title:'Hoàn tác thao tác này?',ok:'Hoàn tác',danger:false}).then(function(yes){
          if(!yes)return;
          var d=db.collection(e.c).doc(e.i);
          (e.op==='add'?d.delete():d.set(e.before)).then(function(){},function(){});
          ov.hidden=true;
        });
      };
      r.appendChild(b);
    }
    box.appendChild(r);
  });
  var c=el('button',null,'Đóng');c.type='button';c.style.marginTop='12px';c.onclick=function(){ov.hidden=true};box.appendChild(c);
}
btn.onclick=function(){ov.hidden=false;render()};
window.claude.use('db').then(function(d){
  if(!d)return;db=d;showWho();
  d.collection('log').onSnapshot(function(s){
    logs=s.docs.map(function(x){return x.data()}).sort(function(a,b){return b.t-a.t}).slice(0,100);
    showWho();if(!ov.hidden)render();
  });
});
})();

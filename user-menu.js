/* user-menu.js — gộp tên, ảnh đại diện, đổi người dùng, lịch sử, sao lưu, giao diện vào 1 menu người dùng.
   Không sửa history.js / backup.js / backend.js: các nút cũ bị ẩn bằng CSS và được bấm bằng mã từ menu này.
   Ảnh đại diện lưu trong localStorage của trình duyệt (theo tên người dùng), chưa đồng bộ giữa các máy. */
(function(){
var K='bkk-avatar:';
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}

function init(){
  var bar=document.querySelector('.bar');if(!bar||bar.querySelector('.umbtn'))return;
  var hs=bar.querySelectorAll('.hsbtn'),whoBtn=hs[0]||null,histBtn=hs[1]||null,bkBtn=bar.querySelector('.bkbtn');

  function name(){
    var n=whoBtn&&whoBtn.textContent.trim();
    if(!n&&window.BKK&&window.BKK.who)n=window.BKK.who();
    return n&&n!=='?'?n:'';
  }
  function getAv(){try{return localStorage.getItem(K+name())||''}catch(e){return ''}}
  function putAv(d){
    try{if(d)localStorage.setItem(K+name(),d);else localStorage.removeItem(K+name());return true}
    catch(e){return false}
  }
  function paint(a){
    var d=getAv();
    a.style.backgroundImage=d?'url("'+d+'")':'';
    a.textContent=d?'':(name().charAt(0)||'?').toUpperCase();
  }

  /* ---- header chip ---- */
  var chip=el('button','umbtn');chip.type='button';chip.setAttribute('aria-haspopup','dialog');
  var chipAv=el('span','umav');chipAv.setAttribute('aria-hidden','true');
  var chipName=el('span','umname');
  chip.appendChild(chipAv);chip.appendChild(chipName);
  bar.appendChild(chip);

  /* ---- menu ---- */
  var ov=el('div','um-ov');ov.hidden=true;
  var box=el('div','um-box');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Tài khoản');
  ov.appendChild(box);document.body.appendChild(ov);

  box.appendChild(el('div','um-grab'));
  var head=el('div','um-head');
  var bigAv=el('span','umav big');bigAv.setAttribute('aria-hidden','true');
  var bigName=el('div','um-name');
  var acts=el('div','um-acts');
  function mkInput(cam){
    var i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','user');i.hidden=true;
    i.addEventListener('change',function(){if(i.files&&i.files[0])fromFile(i.files[0]);i.value=''});
    return i;
  }
  var inCam=mkInput(true),inUp=mkInput(false);
  var bCam=el('button','um-act','Chụp ảnh');bCam.type='button';bCam.onclick=function(){inCam.click()};
  var bUp=el('button','um-act','Tải ảnh lên');bUp.type='button';bUp.onclick=function(){inUp.click()};
  var bDel=el('button','um-act','Xoá ảnh');bDel.type='button';bDel.onclick=function(){putAv('');refresh()};
  acts.appendChild(bCam);acts.appendChild(bUp);acts.appendChild(bDel);
  head.appendChild(bigAv);head.appendChild(bigName);head.appendChild(acts);head.appendChild(inCam);head.appendChild(inUp);
  var msg=el('div','um-msg');msg.setAttribute('role','status');
  box.appendChild(head);box.appendChild(msg);

  var list=el('div','um-list');box.appendChild(list);
  function row(label,hint,fn){
    var r=el('button','um-row');r.type='button';
    r.appendChild(el('span',null,label));
    if(hint)r.appendChild(el('small',null,hint));
    r.onclick=fn;list.appendChild(r);return r;
  }
  if(whoBtn)row('Đổi người dùng','',function(){close();whoBtn.click()});
  if(histBtn)row('Lịch sử thay đổi','',function(){close();histBtn.click()});
  if(bkBtn)row('Sao lưu & khôi phục','',function(){close();bkBtn.click()});
  var sw=row('Giao diện tối','',function(){if(window.BKKTheme)window.BKKTheme.toggle();paintSw()});
  sw.setAttribute('role','switch');sw.appendChild(el('span','um-sw'));
  function paintSw(){sw.setAttribute('aria-checked',window.BKKTheme&&window.BKKTheme.current()==='dark'?'true':'false')}

  var bClose=el('button','um-close','Đóng');bClose.type='button';bClose.onclick=close;box.appendChild(bClose);

  /* ---- avatar from camera/file: crop square, 192px JPEG ---- */
  function fromFile(f){
    msg.textContent='';
    if(!/^image\//.test(f.type)){msg.textContent='Chọn một file ảnh.';return}
    var fr=new FileReader();
    fr.onerror=function(){msg.textContent='Không đọc được ảnh.'};
    fr.onload=function(){
      var im=new Image();
      im.onerror=function(){msg.textContent='Không mở được ảnh này.'};
      im.onload=function(){
        var s=Math.min(im.width,im.height),sx=(im.width-s)/2,sy=(im.height-s)/2,N=192;
        var c=document.createElement('canvas');c.width=c.height=N;
        c.getContext('2d').drawImage(im,sx,sy,s,s,0,0,N,N);
        if(!putAv(c.toDataURL('image/jpeg',.82))){msg.textContent='Không lưu được ảnh (bộ nhớ trình duyệt đầy).';return}
        refresh();
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(f);
  }

  /* ---- open / close / refresh ---- */
  function refresh(){
    var n=name();
    chipName.textContent=n||'Người dùng';
    chip.setAttribute('aria-label','Tài khoản: '+(n||'chưa chọn'));
    bigName.textContent=n||'Chưa chọn người dùng';
    paint(chipAv);paint(bigAv);
    bDel.hidden=!getAv();
    paintSw();
  }
  function open(){refresh();ov.hidden=false;try{bCam.focus()}catch(e){}}
  function close(){ov.hidden=true;try{chip.focus()}catch(e){}}
  chip.onclick=open;
  ov.addEventListener('click',function(e){if(e.target===ov)close()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!ov.hidden)close()});

  if(whoBtn&&window.MutationObserver)new MutationObserver(refresh).observe(whoBtn,{childList:true,characterData:true,subtree:true});
  refresh();
}

if(document.querySelector('.bar'))init();else document.addEventListener('DOMContentLoaded',init);
})();

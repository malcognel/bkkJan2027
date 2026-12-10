(function(){
var P={
plane:'<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 2H4l-1 1 3 2 2 3 1-1v-3l2-2 3.3 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
bed:'<path d="M3 20V6M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="12" r="1.6"/>',
coffee:'<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2.5v2.5M12 2.5v2.5"/>',
utensils:'<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1-4 4-4 8 0 2 1.5 3 4 3"/>',
car:'<path d="M4 17v-5l2-5h12l2 5v5M4 17h16M4 17v2h3v-2M17 17v2h3v-2M4 12h16"/>',
boat:'<path d="M2 19c1.5 1.4 3 1.4 4.5 0s3-1.4 4.5 0 3 1.4 4.5 0 3-1.4 4.5 0M12 3v11M12 4l7 9h-7M12 8l-5 6h5"/>',
umbrella:'<path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v7a2 2 0 0 0 4 0"/>',
bag:'<path d="M5 8h14v12H5zM9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M9 12v4M15 12v4"/>',
bowl:'<path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3M16 7c0-1.5 1-1.5 1-3"/>',
ticket:'<path d="M3 8v3a2 2 0 0 1 0 4v3h18v-3a2 2 0 0 1 0-4V8zM14 8v10"/>',
wifi:'<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',
receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
sunrise:'<path d="M12 8V3M9.5 5.5L12 3l2.5 2.5M3 17h18M8 17a4 4 0 0 1 8 0M7 20h10"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
sunset:'<path d="M12 3v5M9.5 5.5L12 8l2.5-2.5M3 17h18M8 17a4 4 0 0 1 8 0M7 20h10"/>',
moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
minus:'<path d="M5 12h14"/>'
};
var EMO={'✈':'plane','🏨':'bed','☕':'coffee','🍽':'utensils','🍜':'utensils','🚕':'car','🚤':'boat','🏖':'umbrella','🍳':'bowl','🧳':'bag','🎟':'ticket','🛍':'bag','📶':'wifi','🛂':'shield','🧾':'receipt','🌅':'sunrise','☀':'sun','🌇':'sunset','🌙':'moon','⏰':'clock'};
function svg(k,s){return '<svg class="ic" viewBox="0 0 24 24" width="'+(s||16)+'" height="'+(s||16)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(P[k]||'')+'</svg>'}
window.icoSvg=svg;
window.blobUrl=function(id){return '/_blob/'+id};
window.icon=function(k,s){var e=document.createElement('span');e.className='ico';e.innerHTML=svg(k,s);return e};
window.splitIc=function(t){
  t=String(t==null?'':t).replace(/️/g,'');
  var m=t.match(/^\{(\w+)\}\s*/);if(m&&P[m[1]])return[m[1],t.slice(m[0].length)];
  for(var e in EMO)if(t.indexOf(e)===0)return[EMO[e],t.slice(e.length).replace(/^\s+/,'')];
  return['',t];
};
window.stripEmo=function(t){return String(t==null?'':t).replace(/[\u{1F300}-\u{1FAFF}☀-➿⬀-⯿️‍]/gu,'').replace(/\s{2,}/g,' ').trim()};
})();

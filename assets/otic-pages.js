(function(){var d=document,q=function(s){return [].slice.call(d.querySelectorAll(s))},ar=d.documentElement.lang==='ar';
var b=d.getElementById('burger'),m=d.getElementById('mnav'),h=d.getElementById('hdr');
if(b&&m){var set=function(o){m.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};b.addEventListener('click',function(){set(!m.classList.contains('open'))});m.addEventListener('click',function(e){if(e.target.closest('a'))set(false)});d.addEventListener('keydown',function(e){if(e.key==='Escape')set(false)})}
if(h){var s=function(){h.classList.toggle('scrolled',scrollY>8)};addEventListener('scroll',s,{passive:true});s()}
var n=new Date(Date.now()+108e5),day=n.getUTCDay(),t=n.getUTCHours(),open=day!==5&&t>=10&&t<20;
q('.openStatus').forEach(function(e){e.textContent=open?(ar?'\u0645\u0641\u062a\u0648\u062d \u0627\u0644\u0622\u0646':'Open now \u00b7 until 8 PM'):(ar?'\u0645\u063a\u0644\u0642 \u0627\u0644\u0622\u0646':'Closed now')});
q('.open-dot').forEach(function(e){e.classList.toggle('closed',!open)});
q('.lang a').forEach(function(a){a.addEventListener('click',function(){try{localStorage.setItem('otic-lang',a.lang)}catch(e){}})});
d.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var u=a.getAttribute('href')||'',v=/wa\.me/.test(u)?'whatsapp_click':/^tel:/.test(u)?'call_click':/#book/.test(u)?'book_click':/google\.com\/maps/.test(u)?'directions_click':'';if(v){window.dataLayer=window.dataLayer||[];(window.gtag||function(){dataLayer.push(arguments)})('event',v)}})})();
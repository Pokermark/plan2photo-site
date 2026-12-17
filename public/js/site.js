(function(){
  var mb=document.querySelector('.menu-btn'),menu=document.getElementById('menu');
  if(mb&&menu){mb.addEventListener('click',function(){var o=menu.classList.toggle('open');mb.setAttribute('aria-expanded',o?'true':'false');});}
  // before/after sliders
  document.querySelectorAll('.ba').forEach(function(ba){
    var r=ba.querySelector('input[type=range]'),bw=ba.querySelector('.before-wrap'),h=ba.querySelector('.handle'),bi=bw.querySelector('img');
    function size(){bi.style.width=ba.clientWidth+'px';}
    function upd(){bw.style.width=r.value+'%';h.style.left=r.value+'%';}
    r.addEventListener('input',upd);window.addEventListener('resize',size);size();upd();
    if('ResizeObserver' in window){new ResizeObserver(size).observe(ba);}
  });
  // gallery filter + lightbox
  var tabs=document.querySelectorAll('.tabs button');
  tabs.forEach(function(t){t.addEventListener('click',function(){
    tabs.forEach(function(x){x.setAttribute('aria-pressed',x===t?'true':'false');});
    var f=t.dataset.filter;
    document.querySelectorAll('.group').forEach(function(g){g.hidden=!(f==='all'||g.dataset.group===f);});
  });});
  var lb=document.getElementById('lb');
  if(lb){
    var tiles=[].slice.call(document.querySelectorAll('.tile')),idx=0,img=lb.querySelector('img'),cap=lb.querySelector('figcaption'),src=lb.querySelector('source'),last=null;
    function show(i){var vis=tiles.filter(function(t){return !t.closest('.group').hidden;});idx=(i+vis.length)%vis.length;var t=vis[idx];
      src.srcset=t.dataset.full.replace(/\.jpg$/,'.webp');img.src=t.dataset.full;img.alt=t.dataset.caption;cap.textContent=t.dataset.caption;lb._vis=vis;}
    tiles.forEach(function(t){t.addEventListener('click',function(){var vis=tiles.filter(function(x){return !x.closest('.group').hidden;});last=t;show(vis.indexOf(t));lb.showModal();});});
    lb.querySelector('.close').onclick=function(){lb.close();};
    lb.querySelector('.prev').onclick=function(){show(lb._vis.indexOf(lb._vis[idx])-1);};
    lb.querySelector('.next').onclick=function(){show(idx+1);};
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1);});
    lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
    lb.addEventListener('close',function(){if(last)last.focus();});
  }
  // waitlist form
  var f=document.getElementById('waitlist-form');
  if(f){f.addEventListener('submit',function(e){e.preventDefault();var msg=document.getElementById('form-msg'),btn=f.querySelector('button[type=submit]');
    var data={name:f.name.value.trim(),email:f.email.value.trim(),role:f.role.value,message:f.message.value.trim(),website:f.website.value};
    msg.hidden=true;btn.disabled=true;btn.textContent='Sending…';
    fetch('/api/waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){msg.hidden=false;if(res.ok){msg.className='form-msg ok';msg.textContent='Thank you! You’re on the waiting list. We’ll let you know when Plan2Photo opens to everyone.';f.reset();}
        else{msg.className='form-msg err';msg.textContent=res.j.error||'Something went wrong. Please try again.';}})
      .catch(function(){msg.hidden=false;msg.className='form-msg err';msg.textContent='Could not send. Please check your connection and try again.';})
      .finally(function(){btn.disabled=false;btn.textContent='Join the waiting list';});
  });}
})();
// "Try it free" buttons: destination comes from one config value (js/config.js)
(function(){
  var url = window.P2P_TRY_URL || '/pricing?try=soon#waitlist';
  var soon = /[?&]try=soon\b/.test(url) || /#waitlist$/.test(url);
  document.querySelectorAll('[data-try]').forEach(function(a){ a.setAttribute('href', url); if(soon) a.setAttribute('title','Free tryout opening soon'); });
  document.querySelectorAll('[data-try-note]').forEach(function(n){ n.hidden = !soon; });
  var banner = document.getElementById('try-soon');
  if(banner && soon && /[?&]try=soon\b/.test(location.search)) banner.hidden = false;
})();

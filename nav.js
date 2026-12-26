/* Single source for the site header + bottom navigation.
   Usage in a page:  <script src="nav.js" data-part="hdr"></script>  (where the header goes)
                     <script src="nav.js" data-part="nav"></script>  (end of body)          */
(function(){
  var me=document.currentScript,part=me&&me.getAttribute('data-part');
  var file=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  var cur={'index.html':'home','':'home','lectures.html':'lectures','watch.html':'lectures','community.html':'lectures','material.html':'material','notes.html':'material','mock.html':'mock','test.html':'mock','doubts.html':'doubts','focus.html':'focus','studio.html':'studio'}[file];
  /* ---- dark / light theme (saved in localStorage as es_theme) ---- */
  var TK='es_theme',root=document.documentElement;
  function savedTheme(){try{var t=localStorage.getItem(TK);if(t==='light'||t==='dark')return t}catch(e){}return 'dark'}
  function applyTheme(t,save){root.setAttribute('data-theme',t);if(save){try{localStorage.setItem(TK,t)}catch(e){}}
    var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#F7F8FC':'#000000');
    var b=document.querySelector('.th-toggle');if(b)b.setAttribute('aria-label',t==='light'?'Switch to dark theme':'Switch to light theme')}
  if(part==='hdr'&&!root.getAttribute('data-theme'))applyTheme(savedTheme(),false);
  var ic=function(p){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>'};
  var fill=function(p){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">'+p+'</svg>'};
  var items=[
    ['home','index.html','Home',ic('<path d="M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z"/>')],
    ['lectures','lectures.html','Lectures',ic('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/>')],
    ['material','material.html','Material',ic('<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/>')],
    ['mock','mock.html','Mock Test',ic('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>')],
    ['doubts','doubts.html','Doubts',ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>')],
    ['ask','#','Ask',ic('<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/>')]
  ];
  var html;
  if(part==='hdr'){
    html='<header class="hdr"><a href="index.html" class="hdr-logo"><img src="logo-icon.png" alt="">Emerging Sciences</a><div class="hdr-r">'
     +'<a class="hdr-soc" href="https://youtube.com/@EmergingSciences-msc" target="_blank" rel="noopener noreferrer" aria-label="YouTube">'+fill('<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>')+'</a>'
     +'<a class="hdr-soc" href="https://t.me/emer816" target="_blank" rel="noopener noreferrer" aria-label="Telegram">'+fill('<path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.14-.26.26-.534.26l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.831.941z"/>')+'</a>'
     +'<a class="hdr-soc" href="https://x.com/emergingsc28041" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)">'+fill('<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>')+'</a>'
     +'<a class="hdr-soc" href="https://www.instagram.com/emergingsciences/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">'+ic('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8" fill="currentColor"/>')+'</a>'
     +'<a class="hdr-soc" href="https://www.facebook.com/emergingsciences.in" target="_blank" rel="noopener noreferrer" aria-label="Facebook">'+fill('<path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>')+'</a>'
     +'<button type="button" class="tools-btn'+(['focus.html','graph.html','calculator.html'].indexOf(file)>=0?' on':'')+'" id="esToolsBtn" aria-label="Tools and links" aria-haspopup="dialog" aria-expanded="false">'+ic('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>')+'</button>'
     +'<a href="search.html" aria-label="Search">'+ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')+'</a><button type="button" class="th-toggle" aria-label="Switch to light theme">'
     +ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>').replace('<svg ','<svg class="th-sun" ')
     +ic('<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>').replace('<svg ','<svg class="th-moon" ')
     +'</button></div></header>';
  }else{
    html='<div class="bnav" role="navigation" aria-label="Main navigation">'+items.map(function(i){
      var ask=i[0]==='ask';
      return '<a href="'+i[1]+'"'+(i[0]===cur?' class="on" aria-current="page"':'')+(ask?' role="button" onclick="if(typeof openChat===\'function\'){openChat(event)}else{event.preventDefault();location.href=\'doubts.html\'}"':'')+'>'+i[3]+'<span>'+i[2]+'</span></a>';
    }).join('')+'</div>';
  }
  me.insertAdjacentHTML('beforebegin',html);
  if(part==='hdr'){var tb=me.previousElementSibling&&me.previousElementSibling.querySelector('.th-toggle');
    if(tb){applyTheme(root.getAttribute('data-theme')==='light'?'light':'dark',false);
      tb.addEventListener('click',function(){applyTheme(root.getAttribute('data-theme')==='light'?'dark':'light',true)})}}

  /* ---- Tools menu ----------------------------------------------------------------------------
     Focus / Studio / Cut / Graph / Calculator live in ONE header icon, so the header stays on a
     single row on phones. On phones (<= 560px) the YouTube / Telegram / X icons also move into
     this menu ("Follow" row) - on bigger screens they stay in the header.
     To add another tool later: add one line to TOOLS below.                                       */
  if(part==='hdr'){
    var TOOLS=[
      {href:'assistant.html',t:'AI Assistant',d:'Ask by voice or text, in Hindi or English',isNew:1,
       i:ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3M9 21h6"/>')},
      {href:'graph.html',t:'Graph Plotter',d:'Plot f(x) and sequences, zoom, sliders',isNew:1,
       i:ic('<path d="M4 4v16h16"/><path d="M7 15.5c2.2-8 4.3-8 5.6-3.5 1 3.2 3 2.6 5.4-6"/><circle cx="8.6" cy="12.6" r=".6" fill="currentColor"/><circle cx="15.2" cy="14.6" r=".6" fill="currentColor"/>')},
      {href:'calculator.html',t:'Scientific Calculator',d:'DEG/RAD, log, nCr, memory, history',isNew:1,
       i:ic('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>')},
      {href:'focus.html',t:'Focus Mode',d:'Study timer, daily goal and streak',
       i:ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>')},
      {href:'studio/',t:'Studio',d:'Emerging Sciences Studio',
       i:ic('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 12l3-3 3 3 4-4"/>')},
      {href:'emergingcut/',t:'Emerging Cut',d:'Free video editor',
       i:ic('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/>')}
    ];
    var FOLLOW=[['YouTube','https://youtube.com/@EmergingSciences-msc'],['Telegram','https://t.me/emer816'],['X','https://x.com/emergingsc28041'],['Instagram','https://www.instagram.com/emergingsciences/'],['Facebook','https://www.facebook.com/emergingsciences.in']];
    if(!document.getElementById('es-tools-css')){
      var st=document.createElement('style');st.id='es-tools-css';
      st.textContent='.tools-btn{position:relative;background:none;border:0;cursor:pointer;color:var(--text);padding:8px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;min-width:36px;min-height:36px;font:inherit}'
      +'.tools-btn:hover,.tools-btn[aria-expanded="true"]{background:var(--blue-light)}.tools-btn.on{color:var(--blue)}.tools-btn svg{display:block}'
      +'.tools-btn.dot::after{content:"";position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:#D9B96A;box-shadow:0 0 0 2px var(--bg,#06070d)}'
      +'.tm-back{position:fixed;inset:0;z-index:190;background:rgba(0,0,0,.35);opacity:0;transition:opacity .15s}.tm-back.open{opacity:1}'
      +'.tm{position:fixed;z-index:191;width:340px;max-width:calc(100vw - 20px);background:var(--surface,#0d0f1a);border:1px solid var(--border-strong,rgba(255,255,255,.16));border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.55);padding:8px;opacity:0;transform:translateY(-6px) scale(.98);transform-origin:top right;transition:opacity .15s,transform .15s;overflow-y:auto;overscroll-behavior:contain}'
      +'.tm.open{opacity:1;transform:none}'
      +'.tm h2{margin:6px 10px 6px;font:600 12.5px "Space Grotesk",system-ui,sans-serif;color:var(--text3)}'
      +'.tm a.tm-i{display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:12px;color:var(--text);text-decoration:none}'
      +'.tm a.tm-i:hover,.tm a.tm-i:focus-visible,.tm a.tm-i.cur{background:var(--blue-light)}.tm a.tm-i:focus-visible{outline:2px solid var(--blue);outline-offset:-2px}'
      +'.tm-ic{flex:0 0 auto;width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--surface2,#131625);border:1px solid var(--border,rgba(255,255,255,.08));color:var(--blue)}'
      +'.tm-tx{min-width:0;display:flex;flex-direction:column}.tm-tx b{font-weight:600;font-size:14.5px;display:flex;align-items:center;gap:7px}'
      +'.tm-tx span{font-size:12.5px;color:var(--text2);line-height:1.3}'
      +'.tm-new{font-size:10px;font-weight:700;letter-spacing:.3px;padding:1px 7px;border-radius:99px;background:rgba(217,185,106,.16);color:#D9B96A}'
      +'html[data-theme="light"] .tm-new{color:#8a6d1c;background:rgba(138,109,28,.12)}'
      +'.tm-fsep{display:none;height:1px;background:var(--border);margin:6px 8px}'
      +'.tm-follow{display:none;flex-wrap:wrap;gap:8px;padding:6px 8px 4px}'
      +'.tm-follow a{flex:1 1 28%;display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 10px;border-radius:11px;border:1px solid var(--border-strong);color:var(--text);font-size:13.5px;font-weight:600;text-decoration:none}'
      +'.tm-follow a:hover{background:var(--blue-light)}'
      +'@media (max-width:700px){.hdr-r .hdr-soc{display:none}.tm-fsep{display:block}.tm-follow{display:flex}.tm{left:10px!important;right:10px!important;width:auto;max-width:none;transform-origin:top center}}'
      +'@media (max-width:400px){.hdr{padding-left:12px!important;padding-right:12px!important}.hdr-r{gap:2px!important}}'
      +'@media (max-width:350px){.hdr-r>*{min-width:32px!important;min-height:34px!important;padding:6px!important}.hdr-logo{font-size:14.5px!important;gap:6px!important}.hdr-logo img{width:26px!important;height:26px!important}}'
      +'@media (max-width:330px){.hdr-logo{font-size:13px!important;gap:5px!important}.hdr-r>*{min-width:30px!important;padding:5px!important}}'
      +'@media (prefers-reduced-motion:reduce){.tm,.tm-back{transition:none}}';
      document.head.appendChild(st);
    }
    var hdrEl=me.previousElementSibling,tbtn=hdrEl&&hdrEl.querySelector('#esToolsBtn'),tmenu=null,tback=null;
    try{if(tbtn&&!localStorage.getItem('es_tools_seen'))tbtn.classList.add('dot')}catch(e){}
    var closeTools=function(focusBack){
      if(!tmenu)return;var m=tmenu,b=tback;tmenu=tback=null;
      m.classList.remove('open');b.classList.remove('open');tbtn.setAttribute('aria-expanded','false');
      setTimeout(function(){m.remove();b.remove()},160);
      document.removeEventListener('keydown',onToolsKey,true);window.removeEventListener('resize',onToolsResize);
      if(focusBack)tbtn.focus();
    };
    var onToolsResize=function(){closeTools(false)};
    var onToolsKey=function(e){
      if(e.key==='Escape'){e.preventDefault();closeTools(true);return}
      if(e.key==='Tab'&&tmenu){var l=[].slice.call(tmenu.querySelectorAll('a')),f=l[0],z=l[l.length-1];
        if(e.shiftKey&&document.activeElement===f){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();f.focus()}}
    };
    var openTools=function(){
      if(tmenu){closeTools(true);return}
      try{localStorage.setItem('es_tools_seen','1')}catch(e){}tbtn.classList.remove('dot');
      tback=document.createElement('div');tback.className='tm-back';tback.addEventListener('click',function(){closeTools(false)});
      tmenu=document.createElement('div');tmenu.className='tm';tmenu.setAttribute('role','dialog');tmenu.setAttribute('aria-label','Tools and links');
      var h='<h2>Free tools</h2>';
      TOOLS.forEach(function(t){
        var cur=file===t.href;
        h+='<a class="tm-i'+(cur?' cur':'')+'" href="'+t.href+'"'+(cur?' aria-current="page"':'')+'><span class="tm-ic">'+t.i+'</span><span class="tm-tx"><b>'+t.t+(t.isNew?'<em class="tm-new">NEW</em>':'')+'</b><span>'+t.d+'</span></span></a>';
      });
      h+='<div class="tm-fsep"></div><div class="tm-follow">'+FOLLOW.map(function(f){return '<a href="'+f[1]+'" target="_blank" rel="noopener noreferrer">'+f[0]+'</a>'}).join('')+'</div>';
      tmenu.innerHTML=h;
      document.body.appendChild(tback);document.body.appendChild(tmenu);
      var rb=tbtn.getBoundingClientRect(),phone=window.matchMedia&&window.matchMedia('(max-width:560px)').matches;
      if(phone){var top=Math.round(hdrEl.getBoundingClientRect().bottom+6);tmenu.style.top=top+'px';tmenu.style.maxHeight='calc(100vh - '+(top+84)+'px)'}
      else{tmenu.style.top=Math.round(rb.bottom+8)+'px';tmenu.style.right=Math.max(10,Math.round(window.innerWidth-rb.right))+'px'}
      requestAnimationFrame(function(){if(!tmenu)return;tmenu.classList.add('open');tback.classList.add('open');var a=tmenu.querySelector('a');if(a)a.focus({preventScroll:true})});
      tbtn.setAttribute('aria-expanded','true');
      document.addEventListener('keydown',onToolsKey,true);window.addEventListener('resize',onToolsResize);
    };
    if(tbtn)tbtn.addEventListener('click',openTools);
  }

  /* notification bell (notify.js) on EVERY page that has the header, not only on the app pages */
  if(part==='hdr'){var hd=me.previousElementSibling;
    setTimeout(function(){try{if(hd&&getComputedStyle(hd).display!=='none'&&!document.querySelector('script[src^="notify.js"]')){var nm=document.createElement('script');nm.type='module';nm.src='notify.js';document.body.appendChild(nm)}}catch(e){}},300)}
  if(part==='nav'&&!window.__esgc&&!document.querySelector('script[src^="analytics.js"]')){var an=document.createElement('script');an.src='analytics.js';document.body.appendChild(an)}
  if(part==='nav'&&!window.ESFocus&&!document.querySelector('script[src^="focus-bar.js"]')){var fb=document.createElement('script');fb.src='focus-bar.js';document.body.appendChild(fb)}
})();

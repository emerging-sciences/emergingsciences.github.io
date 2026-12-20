/* Emerging Cut CANVA LOOK - add-on. Load LAST (after emerging-cut-voice.js):
   <script src="emerging-cut-canva.js"></script>
   Only the interface: left tool rail + side panels, File / Resize / Export menus, Preview, toasts, shortcuts help, drag-and-drop overlay.
   All editing logic stays in index.html and the other add-ons. */
(()=>{
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];

/* ---------- toast (mirrors every status message) ---------- */
const tz=Q('#toast');let tt;
const toast=t=>{if(!t)return;tz.textContent=t;tz.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>tz.classList.remove('on'),3400)};
new MutationObserver(()=>{if(!Q('#mx').classList.contains('open'))toast(Q('#msg').textContent)}).observe(Q('#msg'),{childList:true,characterData:true,subtree:true});

/* ---------- side panels: split the settings column into Canva-style tabs ---------- */
const st=Q('#settings'),map={'Text and images':'text','Auto subtitles':'captions','Voice cleaner':'voice','Edit':'adjust'},G={clip:Q('#s_clip')};
let g=null;
[...st.children].forEach(k=>{
  if(k.tagName=='H2'&&map[k.textContent.trim()]){const key=map[k.textContent.trim()];g=document.createElement('div');g.className='grp';g.dataset.g=key;st.insertBefore(g,k);G[key]=g}
  if(g)g.appendChild(k)});
G.clip.classList.add('grp');G.clip.dataset.g='clip';
const mf=Q('#mus').closest('.f'),mg=document.createElement('div');mg.className='grp';mg.dataset.g='music';
mg.innerHTML='<h2>Music</h2>';mg.appendChild(mf);st.appendChild(mg);G.music=mg;
const ren=(k,t)=>{const h=G[k]&&G[k].querySelector('h2');if(h)h.textContent=t};
ren('text','Text & images');ren('captions','Auto captions');ren('voice','Voice cleaner');ren('adjust','Adjust & canvas');
function go(k){
  Object.keys(G).forEach(x=>G[x].classList.toggle('on',x==k));
  QA('.rail button').forEach(b=>b.classList.toggle('on',b.dataset.g==k));
  Q('#vid').classList.remove('collapsed');Q('#drawer').scrollTop=0}
QA('.rail button').forEach(b=>b.onclick=()=>go(b.dataset.g));
go('clip');
Q('#dtoggle').onclick=()=>Q('#vid').classList.toggle('collapsed');
Q('#upl').onclick=()=>Q('#file').click();
['#addt','#addt2','#addi','#addi2'].forEach(s=>Q(s).addEventListener('click',()=>go('text')));
Q('#tl').addEventListener('click',e=>{if(e.target.closest('.ob'))go('text');else if(e.target.closest('.tile'))go('clip')});

/* ---------- menus ---------- */
QA('.menu>[data-m]').forEach(b=>b.addEventListener('click',e=>{
  e.stopPropagation();const m=b.parentElement,o=m.classList.contains('open');
  QA('.menu.open').forEach(x=>x.classList.remove('open'));if(!o)m.classList.add('open')}));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))QA('.menu.open').forEach(x=>x.classList.remove('open'))});
document.addEventListener('keydown',e=>{if(e.key=='Escape')QA('.menu.open').forEach(x=>x.classList.remove('open'))});
Q('.top').addEventListener('click',e=>{const it=e.target.closest('.it');if(it)it.closest('.menu').classList.remove('open')});

const fresh=()=>{if((!clips.length&&!O.length)||confirm('Start a new project? Your current edit will be cleared.'))location.reload()};
const act={fresh,frame(){Q('#shot').click()},srt(){Q('#srt').click()},clear(){Q('#clr').click()}};
QA('[data-a]').forEach(b=>b.addEventListener('click',()=>act[b.dataset.a]&&act[b.dataset.a]()));
Q('#homebtn').onclick=fresh;

/* Resize menu is built from the canvas-size list */
const ar=Q('#ar'),rm=Q('#m_resize'),SW={'16:9':'9:16','9:16':'16:9','4:5':'5:4','5:4':'4:5','1:1':'1:1'};
function rsz(){rm.innerHTML=[...ar.options].map(o=>`<button class="it" data-v="${o.value}"><span>${o.textContent}</span><span class="k">${o.value==ar.value?'\u2713':''}</span></button>`).join('')+'<hr><button class="it" data-v="swap"><span>\u21c4 Switch landscape / portrait</span></button>'}
rsz();ar.addEventListener('change',rsz);
rm.addEventListener('click',e=>{const b=e.target.closest('.it');if(!b)return;const v=b.dataset.v;ar.value=v=='swap'?(SW[ar.value]||ar.value):v;ar.dispatchEvent(new Event('change'))});

/* ---------- preview (fullscreen + play) ---------- */
Q('#prev').onclick=()=>{
  if(!clips.length)return toast('Pehle koi video add karo, phir Preview chalega.');
  const w=Q('#cw');if(w.requestFullscreen)w.requestFullscreen().catch(()=>{});
  if(!playing)Q('#play').click()};

/* ---------- small live details ---------- */
const pl=Q('#play');
new MutationObserver(()=>{pl.dataset.s=pl.textContent.trim()=='Pause'?'p':''}).observe(pl,{childList:true,characterData:true,subtree:true});
const zm=Q('#zm'),zl=Q('#zl'),zu=()=>zl.textContent=Math.round(zm.value/20*100)+'%';zm.addEventListener('input',zu);zu();
const ttl=Q('#ttl');ttl.addEventListener('focus',()=>ttl.select());
Q('#tv').addEventListener('click',()=>document.body.classList.remove('pdfmode'));
Q('#tp').addEventListener('click',()=>document.body.classList.add('pdfmode'));

/* ---------- drop overlay ---------- */
let dc=0;const dz=Q('#dz');
addEventListener('dragenter',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){dc++;dz.firstElementChild.textContent=document.body.classList.contains('pdfmode')?'Drop files to add':'Drop videos to add';dz.classList.add('on')}});
addEventListener('dragleave',()=>{dc=Math.max(0,dc-1);if(!dc)dz.classList.remove('on')});
addEventListener('drop',()=>{dc=0;dz.classList.remove('on')},true);
})();

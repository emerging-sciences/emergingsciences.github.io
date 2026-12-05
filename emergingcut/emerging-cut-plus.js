/* Emerging Cut PLUS - add-on. Load AFTER the main <script> (just before </body>):
   <script src="emerging-cut-plus.js"></script>
   Adds: 1) Trim video panel  2) 1920x1080 <-> 1080x1920 canvas  3) Text fonts / colors / size / outline / background */
(()=>{
/* ---------- styles + Google fonts ---------- */
const css=document.createElement('style');css.textContent=`
.trim{position:relative;height:46px;margin-top:8px;border-radius:6px;background:#111 center/cover;border:1px solid var(--ln);overflow:hidden;touch-action:none;cursor:pointer;user-select:none}
.tr-sel{position:absolute;top:0;bottom:0;border-top:2px solid var(--g);border-bottom:2px solid var(--g);box-shadow:0 0 0 2000px rgba(0,0,0,.66);pointer-events:none}
.tr-h{position:absolute;top:0;bottom:0;width:12px;background:var(--g);cursor:ew-resize;pointer-events:auto;touch-action:none}
.tr-h:after{content:"";position:absolute;left:5px;top:30%;bottom:30%;width:2px;background:#1a1405}
.tr-ph{position:absolute;top:0;bottom:0;width:2px;background:var(--c);pointer-events:none}
.tt{display:flex;gap:6px;margin:8px 0 2px}.tt input{text-align:center}
.sw{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px}.sw i{width:22px;height:22px;border-radius:50%;border:1.5px solid var(--ln);cursor:pointer}.sw i:hover{border-color:var(--g)}
.cr{display:flex;gap:8px;align-items:center}
input[type=color]{width:42px;height:28px;padding:0;border:1px solid var(--ln);background:none;border-radius:6px;cursor:pointer;flex:none}
textarea{background:var(--bg);border:1px solid var(--ln);color:var(--t);border-radius:6px;padding:5px 7px;font:inherit;width:100%;resize:vertical}`;
document.head.appendChild(css);
const lk=(r,h,x)=>{const l=document.createElement('link');l.rel=r;l.href=h;if(x)l.crossOrigin='';document.head.appendChild(l)};
lk('preconnect','https://fonts.googleapis.com');lk('preconnect','https://fonts.gstatic.com',1);
lk('stylesheet','https://fonts.googleapis.com/css2?family=Anton&family=Baloo+2:wght@400..800&family=Bebas+Neue&family=Hind:wght@400;700&family=Kalam:wght@400;700&family=Montserrat:wght@400..900&family=Mukta:wght@400;700&family=Noto+Sans+Devanagari:wght@400..900&family=Oswald:wght@400..700&family=Pacifico&family=Playfair+Display:wght@400..900&family=Poppins:wght@400;700&family=Rozha+One&family=Tiro+Devanagari+Hindi&family=Yatra+One&display=swap');

/* ---------- 1) Canvas size: 1920x1080 <-> 1080x1920 ---------- */
Object.assign(DIM,{'16:9':[1920,1080],'9:16':[1080,1920],'1:1':[1080,1080],'4:5':[1080,1350],'5:4':[1350,1080]});
const SW={'16:9':'9:16','9:16':'16:9','4:5':'5:4','5:4':'4:5','1:1':'1:1'};
$('#ar').innerHTML=[['16:9','Landscape 16:9 \u00b7 1920\u00d71080'],['9:16','Portrait 9:16 \u00b7 1080\u00d71920'],['1:1','Square 1:1 \u00b7 1080\u00d71080'],['4:5','Portrait 4:5 \u00b7 1080\u00d71350'],['5:4','Landscape 5:4 \u00b7 1350\u00d71080']].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
$('#q').innerHTML='<option value=".4444">480p (fastest)</option><option value=".6667">720p HD</option><option value="1" selected>1080p Full HD</option>';S.q=1;
const swapBtn=()=>{const b=document.createElement('button');b.className='b';b.style.marginTop='6px';b.textContent='\u21c4 Landscape / Portrait';b.title='1920\u00d71080 \u21c4 1080\u00d71920';b.onclick=()=>{const a=$('#ar');a.value=SW[a.value]||a.value;redraw()};return b};
$('#ar').after(swapBtn());$('#shot').before(swapBtn());

/* ---------- 2) Trim video ---------- */
const tf=s=>{const t=Math.round(Math.max(0,s)*10),m=Math.floor(t/600);return m+':'+((t%600)/10).toFixed(1).padStart(4,'0')};
const ps=v=>{v=String(v).trim();if(!v)return NaN;const a=v.split(':').map(Number);return a.some(isNaN)?NaN:a.reduce((x,y)=>x*60+y,0)};
function trimUpd(c){const s=$('.tr-sel');if(!s)return;
  s.style.left=c.in/c.dur*100+'%';s.style.width=(c.out-c.in)/c.dur*100+'%';
  $('#list').querySelectorAll('input[data-t]').forEach(i=>i.value=tf(c[i.dataset.t]));
  $('#tk').textContent=tf(c.out-c.in)+' of '+tf(c.dur);
  const n=$('#list .n small');if(n)n.textContent=fmt(eff(c));tm();tl()}
function setTrim(c,k,t){if(isNaN(t))return;
  if(k=='in')c.in=Math.max(0,Math.min(t,c.out-.1));else c.out=Math.min(c.dur,Math.max(t,c.in+.1));
  trimUpd(c);seekTo(c,c[k])}
const _ui=ui;
ui=function(){_ui();const c=clips[sel],a=$('#list [data-k=in]');if(!c||!a)return;
  const r1=a.closest('.row'),r2=$('#list [data-k=out]').closest('.row');
  r1.outerHTML=`<h2 style="margin:12px 0 0">Trim video</h2><div class="trim"${c.th?` style="background-image:url(${c.th})"`:''}><div class="tr-sel"><i class="tr-h" data-h="in" style="left:0"></i><i class="tr-h" data-h="out" style="right:0"></i></div><i class="tr-ph"></i></div><div class="tt"><input type="text" data-t="in" title="Start (m:ss.s)"><input type="text" data-t="out" title="End (m:ss.s)"></div><div class="row"><button class="b" data-ta="si">[ Start here</button><button class="b" data-ta="so">End here ]</button><button class="b" data-ta="rs">Reset</button></div><div class="row"><button class="b" data-ta="pv">Play trimmed</button><small id="tk"></small></div>`;
  r2.remove();trimUpd(c)};
const _tm=tm;
tm=function(){_tm();const p=$('.tr-ph'),c=clips[sel];if(p&&c){p.style.left=Math.min(100,c.v.currentTime/c.dur*100)+'%';
  const b=$('.trim');if(b&&c.th&&!b.style.backgroundImage)b.style.backgroundImage='url('+c.th+')'}};
const LS=$('#list');let dr=null;
const mv=e=>{const t=Math.max(0,Math.min(1,(e.clientX-dr.r.left)/dr.r.width))*dr.c.dur;if(dr.h)setTrim(dr.c,dr.h,t);else{seekTo(dr.c,t);tm()}};
LS.addEventListener('pointerdown',e=>{const b=e.target.closest('.trim'),c=clips[sel];if(!b||!c||rec)return;if(playing)stop();
  dr={c,h:e.target.dataset.h,r:b.getBoundingClientRect()};b.setPointerCapture(e.pointerId);e.preventDefault();if(!dr.h)mv(e)});
LS.addEventListener('pointermove',e=>{if(dr)mv(e)});
LS.addEventListener('pointerup',()=>dr=null);LS.addEventListener('pointercancel',()=>dr=null);
LS.addEventListener('click',e=>{const a=e.target.dataset.ta,c=clips[sel];if(!a||!c)return;
  if(a=='si')setTrim(c,'in',c.v.currentTime);
  if(a=='so')setTrim(c,'out',c.v.currentTime);
  if(a=='rs'){c.in=0;c.out=c.dur;trimUpd(c);seekTo(c,0)}
  if(a=='pv'&&!rec){stop();let g=0;for(let k=0;k<sel;k++)g+=eff(clips[k]);cur=sel;head=g;seekTo(c,c.in);tm();setTimeout(play,200)}});
LS.addEventListener('change',e=>{const k=e.target.dataset.t,c=clips[sel];if(!k||!c)return;const v=ps(e.target.value);
  if(isNaN(v))e.target.value=tf(c[k]);else setTrim(c,k,v)});
document.addEventListener('keydown',e=>{const c=clips[sel];if(!c||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key=='[')setTrim(c,'in',c.v.currentTime);if(e.key==']')setTrim(c,'out',c.v.currentTime)});
const hint=$('#msg');hint.textContent=hint.textContent.replace('S = split,','S = split, [ ] = trim start/end,');

/* ---------- 3) Text: font, color, size, outline, background ---------- */
const TD={f:'Calibri',b:1,it:0,oc:'#000000',ow:14,bg:'#000000',ba:0},g=(o,k)=>o[k]==null?TD[k]:o[k];
const FG=[['Hindi + English',['Noto Sans Devanagari','Hind','Poppins','Baloo 2','Mukta','Kalam','Rozha One','Yatra One','Tiro Devanagari Hindi']],
 ['English display',['Bebas Neue','Anton','Oswald','Montserrat','Playfair Display','Pacifico']],
 ['System',['Calibri','Cambria','Arial','Georgia','Verdana','Impact','Times New Roman','Courier New','Comic Sans MS']]];
const SWC=['#ffffff','#000000','#D9B96A','#5AD1E6','#FFD400','#FF4D4D','#3DDC84','#FF7AB6'];
const fontStr=(o,px)=>`${g(o,'it')?'italic ':''}${g(o,'b')?700:400} ${px}px "${g(o,'f')}","Noto Sans Devanagari","Nirmala UI",Mangal,"Segoe UI",sans-serif`;
const FL=new Set();
function loadF(o){const dev=/[\u0900-\u097F]/.test(o.text),k=g(o,'f')+g(o,'b')+g(o,'it')+dev;if(FL.has(k))return;FL.add(k);
  const w=(g(o,'it')?'italic ':'')+(g(o,'b')?700:400)+' 40px ',j=[document.fonts.load(w+'"'+g(o,'f')+'"',o.text)];
  if(dev)j.push(document.fonts.load(w+'"Noto Sans Devanagari"',o.text));
  Promise.all(j).then(()=>redraw()).catch(()=>{})}
function wrap(t,mw){const out=[];t.split('\n').forEach(p=>{const w=p.split(/\s+/).filter(Boolean);if(!w.length){out.push('');return}
  let l=w[0];for(let i=1;i<w.length;i++){const x=l+' '+w[i];if(cx.measureText(x).width<=mw)l=x;else{out.push(l);l=w[i]}}out.push(l)});return out}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
drawO=function(gt){const W=cv.width,H=cv.height;
  O.forEach(o=>{o.box=null;if(gt<o.s||gt>o.e)return;let w,h;cx.save();
    if(o.t=='text'){loadF(o);const fs=o.sz*Math.min(W,H),mw=W*.92,lh=fs*1.25,X=o.x*W;
      cx.font=fontStr(o,fs);cx.textAlign='center';cx.textBaseline='middle';
      const ln=wrap(o.text,mw),y0=o.y*H-lh*ln.length/2+lh/2;
      w=Math.min(mw,Math.max(40,...ln.map(l=>cx.measureText(l).width)));h=lh*ln.length;
      const ba=g(o,'ba');if(ba>0){const p=fs*.25;cx.globalAlpha=ba;cx.fillStyle=g(o,'bg');rr(X-w/2-p,o.y*H-h/2-p,w+2*p,h+2*p,fs*.2);cx.fill();cx.globalAlpha=1}
      if(g(o,'ow')>0){cx.lineWidth=fs*g(o,'ow')/100;cx.lineJoin='round';cx.strokeStyle=g(o,'oc');ln.forEach((l,k)=>cx.strokeText(l,X,y0+k*lh,mw))}
      cx.fillStyle=o.c;ln.forEach((l,k)=>cx.fillText(l,X,y0+k*lh,mw))}
    else{w=o.sz*W;h=w*o.im.naturalHeight/o.im.naturalWidth;cx.drawImage(o.im,o.x*W-w/2,o.y*H-h/2,w,h)}
    cx.restore();o.box=[o.x*W-w/2,o.y*H-h/2,w,h]});
  const o=O.find(o=>o.id==osel);if(o&&o.box&&!rec){const[x,y,w,h]=o.box;cx.save();cx.strokeStyle='#D9B96A';cx.lineWidth=3;cx.setLineDash([10,6]);cx.strokeRect(x,y,w,h);cx.setLineDash([]);cx.fillStyle='#D9B96A';cx.fillRect(x+w-9,y+h-9,18,18);cx.restore()}};
const _a=addO;addO=o=>_a(o.t=='text'?{...TD,...o}:o);
const sw=id=>`<div class="sw">${SWC.map(c=>`<i data-sw="${c}" data-for="${id}" style="background:${c}"></i>`).join('')}</div>`;
const _op=op;
op=function(){_op();const o=O.find(x=>x.id==osel);if(!o||o.t!='text')return;
  $('#o_text').parentElement.outerHTML=`<div class="f"><label>Text (Enter = new line)</label><textarea id="o_text" rows="2">\n${esc(o.text)}</textarea></div><div class="f"><label>Font</label><select id="o_f">${FG.map(([n,a])=>`<optgroup label="${n}">${a.map(f=>`<option value="${f}"${f==g(o,'f')?' selected':''} style="font-family:'${f}'">${f}</option>`).join('')}</optgroup>`).join('')}</select><div class="row"><button class="b ${g(o,'b')?'on':''}" id="o_b" style="font-weight:700">B</button><button class="b ${g(o,'it')?'on':''}" id="o_i" style="font-style:italic">I</button></div></div>`;
  $('#o_c').parentElement.outerHTML=`<div class="f"><label>Text color</label><input type="color" id="o_c" value="${o.c}">${sw('o_c')}</div>`;
  $('#o_sz').parentElement.insertAdjacentHTML('afterend',`<div class="f"><label>Outline (color / thickness)</label><div class="cr"><input type="color" id="o_oc" value="${g(o,'oc')}"><input type="range" id="o_ow" min="0" max="40" value="${g(o,'ow')}"></div></div><div class="f"><label>Background box (color / opacity)</label><div class="cr"><input type="color" id="o_bg" value="${g(o,'bg')}"><input type="range" id="o_ba" min="0" max="100" value="${Math.round(g(o,'ba')*100)}"></div></div>`)};
const P=$('#op');
P.addEventListener('input',e=>{const o=O.find(x=>x.id==osel);if(!o)return;const v=e.target.value,G=o.sub?O.filter(x=>x.sub):[o],
  m={o_f:['f',v],o_oc:['oc',v],o_ow:['ow',+v],o_bg:['bg',v],o_ba:['ba',v/100]}[e.target.id];
  if(m)G.forEach(x=>x[m[0]]=m[1]);redraw()});
P.addEventListener('click',e=>{const o=O.find(x=>x.id==osel),t=e.target;if(!o)return;const G=o.sub?O.filter(x=>x.sub):[o];
  if(t.id=='o_b'||t.id=='o_i'){const k=t.id=='o_b'?'b':'it',v=g(o,k)?0:1;G.forEach(x=>x[k]=v);t.classList.toggle('on',!!v);redraw()}
  if(t.dataset.sw){const el=$('#'+t.dataset.for);el.value=t.dataset.sw;el.dispatchEvent(new Event('input',{bubbles:true}))}});
redraw();
})();

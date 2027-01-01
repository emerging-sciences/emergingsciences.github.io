(function(){
const D=window.ES_DATA,P=new URLSearchParams(location.search),$=(s,r=document)=>r.querySelector(s);
const LS={g(k,d){try{const v=localStorage.getItem('es_'+k);return v?JSON.parse(v):d}catch(e){return d}},s(k,v){try{localStorage.setItem('es_'+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const day=(d=new Date())=>d.toLocaleDateString('en-CA');
const inEx=(r,id)=>!r.ex||r.ex==='all'||r.ex.indexOf(id)>-1;
const S=id=>D.subjects.find(x=>x.id==id), LECS=s=>D.lectures.filter(l=>l.s==s), LEC=id=>D.lectures.find(l=>l.id==id);
const done=()=>LS.g('done',{}), saved=()=>LS.g('saved',{}), study=()=>LS.g('study',{});
const goal=()=>(LS.g('goal',D.goalMin))*60;
function toggle(key,id){const o=LS.g(key,{});o[id]?delete o[id]:o[id]=1;LS.s(key,o);return !!o[id]}
function streak(){const st=study(),g=goal();let n=0,d=new Date();if((st[day(d)]||0)<g)d.setDate(d.getDate()-1);while((st[day(d)]||0)>=g){n++;d.setDate(d.getDate()-1)}return n}
window.addEventListener('es-study',()=>{try{dash()}catch(e){}});
function addSec(){if(window.ESFocus&&ESFocus.active())return;const st=study(),k=day();st[k]=(st[k]||0)+1;LS.s('study',st);dash()}
const EX=id=>(D.exams||[]).find(x=>x.id==id), examOf=sid=>(D.exams||[]).find(x=>x.subjects.includes(sid));
const days=e=>{const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(e.date+'T00:00:00')-t)/864e5)};
const cd=e=>{const d=days(e);return d<0&&e.end&&days({date:e.end})>=0?'<b>Now</b> · exam window open':d>0?`<b>${d}</b> day${d==1?'':'s'} left`:d==0?'<b>Today</b>':'Exam held · next date awaited'};
const pageTitle={lectures:'Lectures',material:'Study Material',mock:'Mock Tests'};
/* ---- papers: an exam with "papers" gets an extra subject step (e.g. IIT JAM -> Physics) ---- */
const DEFP='ma',PAP=id=>(D.papers||[]).find(x=>x.id==id),papersOf=e=>(e.papers||[]).map(PAP).filter(Boolean),hasP=e=>papersOf(e).length>0;
const subP=s=>s.p||DEFP,topicsOf=(ex,p)=>ex.subjects.map(S).filter(Boolean).filter(s=>!hasP(ex)||subP(s)==p);
const mockOf=(ex,sid,p)=>(D.mocks||[]).filter(m=>m.e==ex.id&&m.s==sid&&(!p||sid!='full'||(m.p||DEFP)==p));
const stepText={lectures:'Step 2 — choose a subject',material:'Step 2 — choose Syllabus, year-wise PYQs, Exam Pattern or a subject',mock:'Step 2 — choose full-length tests or a subject'},
 step3Text={lectures:'Step 3 — choose a topic',material:'Step 3 — choose Syllabus, PYQs, Exam Pattern or a topic',mock:'Step 3 — choose full-length tests or a topic'};
function dash(){const el=$('#dash');if(!el)return;const t=study()[day()]||0,g=goal(),pct=Math.min(100,t/g*100);
 const up=(D.exams||[]).filter(e=>days(e)>=0).sort((a,b)=>days(a)-days(b))[0];
 const last=LS.g('last',null);el.innerHTML=`${last&&LEC(last.id)?`<a class="a-card resume" href="watch.html?id=${esc(last.id)}"><b>▶ Continue watching</b><small>${esc(last.n)} · ${esc(last.t)}</small></a>`:''}<div class="a-card"><b>Daily goal</b><div class="bar"><i style="width:${pct}%"></i></div><small>${Math.floor(t/60)} / ${g/60} min · counts while a lecture plays</small></div>
 <div class="a-card"><b>🔥 ${streak()} days</b><small>Study streak</small></div>
 ${up?`<a class="a-card" href="#exams"><b>${days(up)} days</b><small>to ${esc(up.short)} · ${esc(up.dateText)} (${esc(up.note)})</small></a>`:''}`}
function examCard(e){return `<div class="exam-card x-card"><div class="exam-icon" style="background:${e.color}22;color:${e.color}">${e.tag}</div><div class="x-body">
 <div class="exam-name">${esc(e.name)}</div><div class="x-org">${esc(e.body)}</div><div class="exam-desc">${esc(e.desc)}</div>
 <div class="x-meta"><span class="x-cd">${cd(e)}</span><span class="x-date">📅 ${esc(e.dateText)} · ${esc(e.note)}</span></div>
 <div class="x-btns"><a class="x-go" href="lectures.html?e=${e.id}">▶ Lectures</a><a href="material.html?e=${e.id}">📄 Material</a><a href="mock.html?e=${e.id}">📝 Mock</a><a href="${e.site}" target="_blank" rel="noopener noreferrer">Official site ↗</a></div></div></div>`}
function dayBox(e){const d=days(e),on=d<0&&e.end&&days({date:e.end})>=0;return on?'<b class="word">Now</b><span>exam window</span>':d>0?`<b>${d}</b><span>day${d==1?'':'s'} left</span>`:d==0?'<b class="word">Today</b>':'<b class="word">Held</b><span>next date awaited</span>'}
function examRow(e){return `<article class="xc"><div class="xc-top"><div class="xc-days">${dayBox(e)}</div><div class="xc-body"><h3>${esc(e.name)}</h3><details><summary>About this exam</summary><p><b>${esc(e.dateText)}</b> · ${esc(e.note)}<br>${esc(e.body)}. ${esc(e.desc)}</p></details></div></div>
 <div class="xc-pills"><a href="lectures.html?e=${e.id}">Lectures</a><a href="material.html?e=${e.id}">Material</a><a href="mock.html?e=${e.id}">Mock</a><a href="${e.site}" target="_blank" rel="noopener noreferrer">Official site</a></div></article>`}
function examPick(e,page){let n=hasP(e)&&page!='mock'?papersOf(e).length+' subjects':page=='mock'?(D.mocks||[]).filter(m=>m.e==e.id).length+' test'+((D.mocks||[]).filter(m=>m.e==e.id).length==1?'':'s'):page=='material'?e.subjects.filter(i=>D.material.some(m=>m.s==i&&inEx(m,e.id))).length+' of '+e.subjects.length+' subjects with PDFs':e.subjects.filter(i=>(S(i)||{}).live&&D.lectures.some(l=>l.s==i&&inEx(l,e.id))).length+' of '+e.subjects.length+' subjects live';if(/^0 tests/.test(n))n='Tests coming soon';
 const d=days(e),dl=d>0?`<b>${d}</b><span>day${d==1?'':'s'} left</span>`:`<span>${cd(e)}</span>`;
 return `<a class="a-card pick" href="${page}.html?e=${e.id}"><div class="days">${dl}</div><h3>${esc(e.short)}</h3>${e.name!==e.short?`<small>${esc(e.name)}</small>`:''}<small>${n}</small></a>`}
const HEAD={lectures:['Find your learning path','Every exam has','a next step.','Choose your exam and explore lectures made to help you understand better.'],material:['Notes and PDFs','Learn it,','then keep it.','Choose your exam for notes, syllabus, previous year papers and exam pattern.'],mock:['Practice with purpose','Test yourself,','then improve.','Choose your exam and practise with timed mock tests.']};
function resume(){const l=LS.g('last',null),x=l&&LEC(l.id);return x?`<a class="a-row" href="watch.html?id=${esc(l.id)}" style="margin-bottom:18px"><span class="num">▶</span><span class="tt"><b>Continue watching</b><br><small>${esc(x.n)} · ${esc(x.t)}</small></span></a>`:''}
function chooser(page){const h=HEAD[page];return `<section class="section"><div class="section-inner"><p class="eyebrow">${h[0]}</p><h1 class="hx">${h[1]}<em>${h[2]}</em></h1><p style="margin-bottom:22px">${h[3]}</p>${page==='lectures'?resume():''}<div class="a-grid stage">${D.exams.map(e=>examPick(e,page)).join('')}</div>${page==='lectures'?'<a class="tray-box" href="community.html"><b>Community Lectures</b><span>Send your lectures or PDFs</span></a>':''}</div></section>`}
function crumbs(page,e,sub,pp){const cur=sub?'s':pp?'p':e?'e':'';return `<div class="crumbs"><a href="${page}.html">${pageTitle[page]}</a>${e&&cur!=='e'?` › <a href="${page}.html?e=${e.id}">${esc(e.short)}</a>`:''}${pp&&cur!=='p'?` › <a href="${page}.html?e=${e.id}&p=${pp.id}">${esc(pp.name)}</a>`:''}</div>`}
function subjCards(page,ex,p){page=page||'lectures';const d=done(),q=`?e=${ex.id}${p?'&p='+p:''}&s=`,list=topicsOf(ex,p);
 const soon=[],later=s=>(soon.push(s.name),''),full=page=='mock'?[{id:'full',name:'Full-Length Mock Tests',icon:'📝',live:true}]:[];
 const cards=(page=='material'?matExtra(ex,p):'')+full.concat(list).map(s=>{
  if(page=='mock'){const T=mockOf(ex,s.id,p);if(!T.length)return later(s);
   return `<a class="a-card" href="mock.html${q}${s.id}"><span class="ic">${s.icon}</span><h3>${s.name}</h3><small>${T.length} test${T.length==1?'':'s'}</small></a>`}
  if(page=='material'){const M=D.material.filter(m=>m.s==s.id);if(!M.length)return later(s);return `<a class="a-card" href="material.html${q}${s.id}"><span class="ic">${s.icon}</span><h3>${s.name}</h3><small>${M.length} PDF${M.length==1?'':'s'}</small></a>`}
  if(!s.live||!LECS(s.id).length)return later(s);
  const L=LECS(s.id),c=L.filter(l=>d[l.id]).length;return `<a class="a-card" href="lectures.html${q}${s.id}"><span class="ic">${s.icon}</span><h3>${s.name}</h3><small>${L.length} lectures · ${c}/${L.length} completed</small><div class="bar"><i style="width:${L.length?c/L.length*100:0}%"></i></div></a>`}).join('');
 return `<div class="a-grid stage">${cards}</div>`+(soon.length?`<p class="soon"><b>Coming soon:</b> ${soon.join(', ')}</p>`:'')}
function resolve(){const sid=P.get('s'),sub=sid=='full'?{id:'full',name:'Full-Length Mock Tests',icon:'📝',live:true}:S(sid);let ex=EX(P.get('e'));if(sub&&(!ex||(sid!='full'&&!ex.subjects.includes(sub.id))))ex=sid=='full'?ex:examOf(sub.id);let p=null;if(ex&&hasP(ex)){const ok=x=>ex.papers.includes(x)?x:ex.papers[0];if(sub&&sid!='full')p=ok(subP(sub));else{const q=P.get('p');p=ex.papers.includes(q)?q:(sub?ex.papers[0]:null)}}
 return {ex,sub:ex?sub:null,p}}
function stepView(page,ex,p){const hp=hasP(ex),c=`${cd(ex)} (${esc(ex.dateText)}, ${esc(ex.note)})`;
 if(hp&&!p)return `<section class="section"><div class="section-inner">${crumbs(page,ex)}<h1 class="a-h">${esc(ex.name)}</h1><h2 class="step">Step 2 — choose your subject · ${c}</h2>${paperCards(page,ex)}</div></section>`;
 const pp=hp?PAP(p):null;
 return `<section class="section"><div class="section-inner">${crumbs(page,ex,null,pp)}<h1 class="a-h">${pp?pp.icon+' '+esc(pp.name):esc(ex.name)}</h1><h2 class="step">${pp?step3Text[page]:stepText[page]} · ${c}</h2>${subjCards(page,ex,p)}</div></section>`}
function paperCards(page,ex){return `<div class="a-grid stage">`+papersOf(ex).map(pp=>{const T=topicsOf(ex,pp.id);let n;
  if(page=='lectures'){const k=T.reduce((a,s)=>a+LECS(s.id).length,0);n=k?k+' lectures':'Lectures coming soon'}
  else if(page=='material'){const k=T.reduce((a,s)=>a+D.material.filter(m=>m.s==s.id).length,0);n=k?k+' PDFs · Syllabus · PYQs · Pattern':'Syllabus, PYQs & Exam Pattern'}
  else{const k=(D.mocks||[]).filter(m=>m.e==ex.id&&(m.s=='full'?(m.p||DEFP)==pp.id:T.some(s=>s.id==m.s))).length;n=k?k+' test'+(k==1?'':'s'):'Tests coming soon'}
  return `<a class="a-card" href="${page}.html?e=${ex.id}&p=${pp.id}"><span class="ic">${pp.icon}</span><h3>${esc(pp.name)}</h3><small>${n}</small></a>`}).join('')+`</div>`}
function lecRow(l){const d=done(),sv=saved(),e=P.get('e');return `<a class="a-row lec" href="watch.html?id=${l.id}${e?'&e='+encodeURIComponent(e):''}" title="${esc(l.t)}"><span class="lec-th"><img loading="lazy" src="https://i.ytimg.com/vi/${encodeURIComponent(l.yt)}/mqdefault.jpg" alt=""><span class="pl" aria-hidden="true"></span></span><span class="tt"><span class="lm"><span class="ln">${esc(l.n)}</span><span class="tag">${l.k=='P'?'Practice':'Theory'}</span><span class="st">${d[l.id]?'✅':''}${sv[l.id]?'🔖':''}</span></span><span class="lt">${esc(l.t)}</span></span></a>`}
function matCard(m){const sv=saved();return `<div class="a-card"><h3>${esc(m.t)}</h3><small>${esc(m.d)}</small><div class="tags"><span class="tag">${m.k}</span><span class="tag">${S(m.s).name}</span></div>
 <div class="btns"><button onclick="ES.read('${m.id}')">📖 Read</button><a href="https://drive.google.com/uc?export=download&id=${m.drive}" target="_blank" rel="noopener">⬇ Download</a><button onclick="ES.save('${m.id}',this)">${sv[m.id]?'🔖 Saved':'🔖 Save'}</button></div></div>`}
/* ---- Syllabus + year-wise PYQs (data.js: syllabus, pyqs, pyqPortals) ---- */
const inP=(r,p)=>!p||(r.p||DEFP)==p, syEx=(id,p)=>(D.syllabus||[]).filter(r=>r.e==id&&inP(r,p)), pyEx=(id,p)=>(D.pyqs||[]).filter(r=>r.e==id&&inP(r,p)).sort((a,b)=>b.y-a.y), portal=(id,p)=>(D.pyqPortals||{})[p&&(D.pyqPortals||{})[id+'-'+p]?id+'-'+p:id];
const rng=a=>{const x=Math.min(...a),y=Math.max(...a);return x==y?''+x:x+'–'+y};
/* Exam Pattern entries (data.js: patterns). An entry with "p":[paper ids] wins over an exam-wide entry (no "p") for those papers. */
const patEx=(id,p)=>{const a=(D.patterns||[]).filter(r=>r.e==id),s=p?a.filter(r=>r.p&&r.p.indexOf(p)>-1):[];return s.length?s:a.filter(r=>!r.p||!r.p.length)};
const href=u=>/^https?:\/\//i.test(u)?esc(u):'#';
const dlink=id=>esc('https://drive.google.com/uc?export=download&id='+encodeURIComponent(id));
function fbtn(lbl,url,drv,t){
 if(drv)return `<button data-t="${esc(t)}" onclick="ES.drv('${encodeURIComponent(drv)}',this.dataset.t)">${lbl}</button><a href="${dlink(drv)}" target="_blank" rel="noopener" title="Download">⬇</a>`;
 return url?`<a href="${href(url)}" target="_blank" rel="noopener noreferrer">${lbl} ↗</a>`:''}
function synCard(r){return `<div class="a-card"><h3>${esc(r.t)}</h3><small>${esc(r.src||'')}${r.n?(r.src?' · ':'')+esc(r.n):''}</small><div class="btns">${fbtn('📄 Open',r.url,r.drive,r.t)}</div></div>`}
function pyqCard(r){return `<div class="a-card"><h3>${esc(r.y)}${r.g?' · '+esc(r.g):''}</h3><small>${esc(r.t)}${r.n?' — '+esc(r.n):''}</small><div class="btns">${fbtn('📄 Paper',r.qp,r.qpDrive,r.t+' — Paper')}${fbtn('🔑 Key',r.key,r.keyDrive,r.t+' — Key')}</div></div>`}
function portalBox(id,pid){const p=portal(id,pid);if(!p)return '';
 return `<div class="a-card"><h3>🌐 Official source</h3><small>All years and the latest papers are always on the official page.</small><div class="btns"><a href="${href(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.label||'Official page')} ↗</a>${p.more?`<a href="${href(p.more)}" target="_blank" rel="noopener noreferrer">${esc(p.moreLabel||'More')} ↗</a>`:''}</div></div>`}
function matExtra(ex,p){const q=`?e=${ex.id}${p?'&p='+p:''}&s=`,sy=syEx(ex.id,p),py=pyEx(ex.id,p),pt=portal(ex.id,p),yr=py.map(r=>+r.y),pa=patEx(ex.id,p);
 return (sy.length?`<a class="a-card" href="material.html${q}syllabus"><span class="ic">📋</span><h3>Syllabus</h3><small>${sy.length} document${sy.length==1?'':'s'}</small></a>`:`<div class="a-card dim"><span class="ic">📋</span><h3>Syllabus</h3><small>Coming soon</small></div>`)
 +(py.length||pt?`<a class="a-card" href="material.html${q}pyqs"><span class="ic">🗂️</span><h3>PYQs · Year-wise</h3><small>${py.length?py.length+' paper'+(py.length==1?'':'s')+' · '+rng(yr):'Official papers page'}</small></a>`:`<div class="a-card dim"><span class="ic">🗂️</span><h3>PYQs · Year-wise</h3><small>Coming soon</small></div>`)
 +(pa.length?`<a class="a-card" href="material.html${q}pattern"><span class="ic">📊</span><h3>Exam Pattern</h3><small>${esc(pa[0].sm||'Paper structure & marks distribution')}</small></a>`:`<div class="a-card dim"><span class="ic">📊</span><h3>Exam Pattern</h3><small>Coming soon</small></div>`)}
function patCard(r,p){const nt=((r.pn&&p&&r.pn[p])||[]).concat(r.notes||[]),rows=r.rows||[];
 return `<div class="a-card pat"><h3>${esc(r.t||'Exam pattern')}</h3>${r.ed?`<small>${esc(r.ed)}</small>`:''}
 ${(r.facts||[]).length?`<dl class="pat-facts">${r.facts.map(f=>`<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>`:''}
 ${rows.length?`<div class="pat-tbl"><table><thead><tr>${(r.cols||[]).map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>`<tr${x[0]=='Total'?' class="tot"':''}>${x.map((c,i)=>`<td data-label="${esc((r.cols||[])[i]||'')}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}
 ${nt.length?`<ul class="pat-notes">${nt.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
 ${(r.src||[]).length?`<div class="btns">${r.src.map(s=>`<a href="${href(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])} ↗</a>`).join('')}</div>`:''}</div>`}
function patView(ex,p){const pp=p?PAP(p):null,L=patEx(ex.id,p);
 return `<section class="section"><div class="section-inner">${crumbs('material',ex,'Exam Pattern',pp)}<h1 class="a-h">📊 ${esc(ex.short)}${pp?' '+esc(pp.name):''} · Exam Pattern</h1><p>${esc(ex.name)} · paper structure, marks distribution and marking scheme</p>
 ${L.map(r=>patCard(r,p)).join('')||'<p>The exam pattern for this paper is coming soon.</p>'}
 <p class="pat-foot">Checked against the official documents on ${esc(D.patternsChecked||'')}. Exam bodies can change the pattern, so always confirm it in the latest official notification.</p></div></section>`}
function sylView(ex,p){const L=syEx(ex.id,p),pp=p?PAP(p):null;
 return `<section class="section"><div class="section-inner">${crumbs('material',ex,'Syllabus',pp)}<h1 class="a-h">📋 ${esc(ex.short)}${pp?' '+esc(pp.name):''} Syllabus</h1><p>${esc(ex.name)} · ${L.length} document${L.length==1?'':'s'}</p>
 <div class="a-grid">${L.map(synCard).join('')||'<p>Syllabus for this exam is coming soon.</p>'}</div></div></section>`}
function pyqView(ex,p){const pp=p?PAP(p):null,all=pyEx(ex.id,p),gs=[...new Set(all.map(r=>r.g).filter(Boolean))],g=P.get('g')||'all',L=all.filter(r=>g=='all'||r.g==g),yr=all.map(r=>+r.y);
 return `<section class="section"><div class="section-inner">${crumbs('material',ex,'PYQs',pp)}<h1 class="a-h">🗂️ ${esc(ex.short)}${pp?' '+esc(pp.name):''} · Year-wise PYQs</h1><p>${all.length?`${all.length} paper${all.length==1?'':'s'} · ${rng(yr)} · 📄 Paper, 🔑 Answer key`:'Year-wise PDFs for this exam are being added. Use the official page below meanwhile.'}</p>
 ${gs.length>1?`<div class="chips">${['all',...gs].map(a=>`<a class="${g==a?'on':''}" href="?e=${ex.id}${p?'&p='+p:''}&s=pyqs&g=${encodeURIComponent(a)}">${a=='all'?'All':esc(a)}</a>`).join('')}</div>`:''}
 <div class="a-grid">${L.map(pyqCard).join('')}</div>
 <div class="a-grid" style="margin-top:1.2rem">${portalBox(ex.id,p)}</div></div></section>`}
window.ES={
 drv(id,t){const o=document.createElement('div');o.className='modal';o.innerHTML=`<div class="mbar"><b>${esc(t)}</b><span><button onclick="this.closest('.modal').classList.toggle('night')">🌙 Night</button><button onclick="this.closest('.modal').remove()">✕</button></span></div><iframe src="https://drive.google.com/file/d/${id}/preview" allow="autoplay"></iframe>`;document.body.appendChild(o)},
 read(id){const m=D.material.find(x=>x.id==id);const o=document.createElement('div');o.className='modal';
  o.innerHTML=`<div class="mbar"><b>${esc(m.t)}</b><span><button onclick="this.closest('.modal').classList.toggle('night')">🌙 Night</button><button onclick="this.closest('.modal').remove()">✕</button></span></div><iframe src="https://drive.google.com/file/d/${m.drive}/preview" allow="autoplay"></iframe>`;document.body.appendChild(o)},
 save(id,b){const on=toggle('saved',id);b.textContent=on?'🔖 Saved':'🔖 Save'}};
const R={
home(){
 const sb=$('#es-stats');if(sb)sb.innerHTML=[[D.lectures.length,'Lectures'],[D.material.length,'Notes & PDFs'],[(D.mocks||[]).length,'Mock Tests'],[(D.exams||[]).length,'Exams']].map(x=>`<div class="stat-box"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
 const xl=$('#exam-list');if(xl){const rank=e=>{const d=days(e);return d>=0?d:e.end&&days({date:e.end})>=0?0:1e6-d};
  xl.innerHTML=D.exams.slice().sort((a,b)=>rank(a)-rank(b)).map(examRow).join('')}
 const hl=$('#home-lectures');if(hl){const seen=new Set(),all=D.lectures.filter(l=>l.yt),first=all.filter(l=>!seen.has(l.s)&&seen.add(l.s)),pick=first.concat(all.filter(l=>!first.includes(l))).slice(0,3);
  hl.innerHTML=pick.map(l=>`<a href="watch.html?id=${encodeURIComponent(l.id)}"><img src="https://i.ytimg.com/vi/${encodeURIComponent(l.yt)}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy" decoding="async"><small>${esc((S(l.s)||{}).name||'')} · ${esc(l.n)}</small><b>${esc(l.t)}</b></a>`).join('')}},
lectures(el){const {ex,sub,p}=resolve();if(!ex){el.innerHTML=chooser('lectures');return}
 if(!sub||!sub.live){el.innerHTML=stepView('lectures',ex,p);return}
 const s=sub.id,L=LECS(s),c=L.filter(l=>done()[l.id]).length,f=P.get('f')||'all';
 el.innerHTML=`<section class="section"><div class="section-inner">${crumbs('lectures',ex,sub.name,hasP(ex)?PAP(p):null)}<h1 class="a-h">${sub.icon} ${sub.name}</h1><p>${c} of ${L.length} completed</p>
 <div class="chips">${[['all','All'],['T','Theory'],['P','Practice']].map(([k,n])=>`<a class="${f==k?'on':''}" href="?e=${ex.id}&s=${s}&f=${k}">${n}</a>`).join('')}</div>${L.filter(l=>f=='all'||l.k==f).map(lecRow).join('')}</div></section>`},
watch(el){const l=LEC(P.get('id'));if(!l){el.innerHTML=`<section class="section"><div class="section-inner">Lecture not found. <a href="lectures.html">All lectures</a></div></section>`;return}
 const L=LECS(l.s),i=L.indexOf(l),nx=L[i+1],auto=LS.g('auto',true);document.title=l.n+' '+l.t+' — Emerging Sciences';LS.s('last',{id:l.id,n:l.n,t:l.t});
 el.innerHTML=`<section class="section"><div class="section-inner"><a href="lectures.html?e=${(EX(P.get('e'))&&EX(P.get('e')).subjects.includes(l.s)?P.get('e'):(examOf(l.s)||{}).id)||''}&s=${l.s}">← ${S(l.s).name}</a><h1 class="a-h">${l.n} · ${esc(l.t)}</h1>
 <div class="vid"><div id="yt"></div></div><div class="btns"><button id="bDone"></button><button id="bSave"></button><button id="bShare">🔗 Share</button><a href="material.html?e=${(EX(P.get('e'))&&EX(P.get('e')).subjects.includes(l.s)?P.get('e'):(examOf(l.s)||{}).id)||''}&s=${l.s}">📄 Notes</a>
 ${i>0?`<a href="watch.html?id=${L[i-1].id}">⏮ Previous</a>`:''}${nx?`<a href="watch.html?id=${nx.id}">Next ⏭</a>`:''}<label><input type="checkbox" id="auto" ${auto?'checked':''}> Auto-play next</label></div><div class="chips" id="spd">${[.75,1,1.25,1.5,2].map(x=>`<a href="#" data-v="${x}">${x}x</a>`).join('')}</div>
<div id="cmts"></div><h2 class="a-h">Up next</h2>${L.slice(i+1,i+6).map(lecRow).join('')||'<p>Last lecture of this subject 🎉</p>'}</div></section>`;
 const bd=$('#bDone'),bs=$('#bSave'),paint=()=>{bd.textContent=done()[l.id]?'✅ Completed':'☐ Mark complete';bs.textContent=saved()[l.id]?'🔖 Saved':'🔖 Save'};paint();
 bd.onclick=()=>{toggle('done',l.id);paint()};bs.onclick=()=>{toggle('saved',l.id);paint()};$('#auto').onchange=e=>LS.s('auto',e.target.checked);
 $('#bShare').onclick=()=>{const u=location.href;navigator.share?navigator.share({title:l.t,url:u}).catch(()=>{}):navigator.clipboard.writeText(u).then(()=>alert('Link copied'))};
           import('./comments.js').then(m=>m.mount(l.id,$('#cmts'))).catch(()=>{});
 let pl;const mk=()=>{pl=new YT.Player('yt',{videoId:l.yt,width:'100%',height:'100%',playerVars:{rel:0,playsinline:1},events:{onStateChange:e=>{if(e.data==0){if(!done()[l.id]){toggle('done',l.id);paint()}if($('#auto').checked&&nx)location.href='watch.html?id='+nx.id}}}})};
 $('#spd').onclick=e=>{const v=e.target.dataset.v;if(v){e.preventDefault();pl&&pl.setPlaybackRate(+v)}};
 const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s);window.onYouTubeIframeAPIReady=mk;
 setInterval(()=>{if(pl&&pl.getPlayerState&&pl.getPlayerState()==1)addSec()},1000)},
material(el){const sp=P.get('s'),ex0=EX(P.get('e'));if(ex0&&(sp=='syllabus'||sp=='pyqs'||sp=='pattern')){const p0=hasP(ex0)?(ex0.papers.includes(P.get('p'))?P.get('p'):ex0.papers[0]):null;el.innerHTML=sp=='syllabus'?sylView(ex0,p0):sp=='pyqs'?pyqView(ex0,p0):patView(ex0,p0);return}
 const {ex,sub,p}=resolve();if(!ex){el.innerHTML=chooser('material');return}
 if(!sub||!sub.live&&!D.material.some(m=>m.s==sub.id)){el.innerHTML=stepView('material',ex,p);return}
 const s=sub.id,all=D.material.filter(m=>m.s==s),kinds=[...new Set(all.map(m=>m.k))],k=P.get('k')||'all';
 el.innerHTML=`<section class="section"><div class="section-inner">${crumbs('material',ex,sub.name,hasP(ex)?PAP(p):null)}<h1 class="a-h">${sub.icon} ${sub.name}</h1><p>${all.length} PDF${all.length==1?'':'s'}</p>
 ${kinds.length>1?`<div class="chips">${['all',...kinds].map(a=>`<a class="${k==a?'on':''}" href="?e=${ex.id}&s=${s}&k=${encodeURIComponent(a)}">${a=='all'?'All':esc(a)}</a>`).join('')}</div>`:''}
 <div class="a-grid">${all.filter(m=>k=='all'||m.k==k).map(matCard).join('')||'<p>PDFs for this subject are coming soon.</p>'}</div></div></section>`},
mock(el){const {ex,sub,p}=resolve();if(!ex){el.innerHTML=chooser('mock');return}
 if(!sub){el.innerHTML=stepView('mock',ex,p);return}
 const T=mockOf(ex,sub.id,p);
 el.innerHTML=`<section class="section"><div class="section-inner">${crumbs('mock',ex,sub.name,hasP(ex)?PAP(p):null)}<h1 class="a-h">${sub.icon} ${sub.name}</h1><p>${T.length} test${T.length==1?'':'s'}</p>${T.map(m=>`<a class="a-row" href="test.html?t=${m.id}"><span class="num">▶</span><span class="tt">${esc(m.t)}</span><span class="tag">${m.q} Qs · ${m.min} min</span></a>`).join('')||'<p>Tests for this subject are coming soon.</p>'}</div></section>`},
search(el){el.innerHTML=`<section class="section"><div class="section-inner"><h1 class="a-h">Search</h1><input id="q" class="a-in" placeholder="Search lectures, notes and mock tests…" value="${esc(P.get('q')||'')}"><div id="res"></div></div></section>`;
 /* mock tests: found by title, exam (JAM, GATE…), subject / topic, or the words "mock" / "test" */
 const mockTopic=m=>m.s=='full'?null:S(m.s),
  mockText=m=>{const e=EX(m.e)||{},t=mockTopic(m),pp=hasP(e)?PAP(m.s=='full'?(m.p||DEFP):subP(t||{})):null;
   return [m.t,'mock test tests full length',e.short,e.name,t&&t.name,pp&&pp.name].filter(Boolean).join(' ').toLowerCase()},
  mockRow=m=>{const e=EX(m.e)||{},t=mockTopic(m);
   return `<a class="a-row" href="test.html?t=${encodeURIComponent(m.id)}"><span class="num">▶</span><span class="tt">${esc(m.t)}<br><small>${esc([e.short||e.name,m.s=='full'?'Full-Length':(t?t.name:'')].filter(Boolean).join(' · '))}</small></span><span class="tag">${m.q} Qs · ${m.min} min</span></a>`};
 const go=()=>{const q=$('#q').value.toLowerCase().trim();if(!q){$('#res').innerHTML='';return}
  const l=D.lectures.filter(x=>(x.t+' '+x.n+' '+S(x.s).name).toLowerCase().includes(q)),m=D.material.filter(x=>(x.t+' '+x.d+' '+x.k).toLowerCase().includes(q)),
   words=q.split(/\s+/).filter(Boolean),k=(D.mocks||[]).filter(x=>{const h=mockText(x);return words.every(w=>h.includes(w))});
  $('#res').innerHTML=`<h3>Lectures (${l.length})</h3>${l.map(lecRow).join('')}<h3>Material (${m.length})</h3><div class="a-grid">${m.map(matCard).join('')}</div><h3>Mock Tests (${k.length})</h3>${k.map(mockRow).join('')}`};$('#q').oninput=go;go()},
more(el){const sv=saved(),L=D.lectures.filter(l=>sv[l.id]),M=D.material.filter(m=>sv[m.id]);
 el.innerHTML=`<section class="section"><div class="section-inner"><h1 class="a-h">More</h1><h3>🔖 Saved</h3>${L.map(lecRow).join('')}<div class="a-grid">${M.map(matCard).join('')}</div>${L.length+M.length?'':'<p>Nothing saved yet.</p>'}
 <h3>📢 Updates</h3>${D.updates.map(u=>`<p><b>${u.date}</b> — ${esc(u.text)}</p>`).join('')}
 <h3>⚙ Settings</h3><p>Daily goal (minutes): <input id="g" type="number" min="5" max="600" value="${goal()/60}" class="a-in" style="width:90px"></p>
 <div class="btns"><a href="doubts.html">💬 Doubts</a><a href="notes.html">📘 Short Notes</a><a href="community.html">🎓 Community Lectures</a><a href="about.html">About</a><a href="contact.html">Contact</a><a href="suggestion.html">Suggestions</a><a href="focus.html">Focus Mode</a><a href="graph.html">Graph Plotter</a><a href="calculator.html">Calculator</a><a href="assistant.html">AI Assistant</a><a href="studio/">Studio</a><a href="emergingcut/">Emerging Cut</a><a href="${D.links.telegram}" target="_blank">Telegram</a><a href="${D.links.youtube}" target="_blank">YouTube</a><a href="${D.links.x}" target="_blank">X</a><a href="${D.links.instagram}" target="_blank" rel="noopener">Instagram</a><a href="${D.links.facebook}" target="_blank" rel="noopener">Facebook</a>
 <button id="rst">Reset my progress</button></div><small>Progress is saved on this device only.</small></div></section>`;
 $('#g').onchange=e=>LS.s('goal',Math.max(5,+e.target.value||30));$('#rst').onclick=()=>{if(confirm('Delete progress, saved items and streak on this device?')){['done','saved','study'].forEach(k=>localStorage.removeItem('es_'+k));location.reload()}}}};


const af=document.getElementById('ask-form');
if(af){const subs=D.subjects.filter(s=>s.live).map(s=>s.name).concat(['Other / General']);
 const opt=a=>a.map(x=>`<option>${esc(x)}</option>`).join('');
 af.innerHTML=`<div class="ask"><form class="form-card" id="df" novalidate>
 <label for="dn">Your name</label><input id="dn" class="a-in" maxlength="60" autocomplete="name">
 <label for="dc">Telegram username or email (so we can reply)</label><input id="dc" class="a-in" maxlength="80">
 <label for="de">Exam</label><select id="de" class="a-in">${opt(D.exams.map(e=>e.short).concat(['Other']))}</select>
 <label for="ds">Subject</label><select id="ds" class="a-in">${opt(subs)}</select>
 <label for="dq">Your doubt</label><textarea id="dq" class="a-in" rows="6" maxlength="800" placeholder="e.g. How do I check if (2xy)dx + (x²)dy = 0 is exact?"></textarea>
 <label for="dp">Photo of the question (optional)</label><input id="dp" type="file" accept="image/*">
 <small>Do not include phone numbers or home address.</small>
 <button class="send" id="dsend">Send doubt</button><small id="dmsg" role="status" style="margin-top:10px"></small></form></div>`;
 const shrink=f=>new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const k=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.8).split(',')[1])};img.onerror=no;img.src=u});
 $('#df').onsubmit=async ev=>{ev.preventDefault();
  const v=id=>$(id).value.trim(),name=v('#dn'),contact=v('#dc'),q=v('#dq'),exam=v('#de'),subject=v('#ds'),f=$('#dp').files[0],msg=$('#dmsg'),btn=$('#dsend'),url=window.DOUBT_URL||'';
  if(!q&&!f){msg.textContent='Please write your doubt first.';return}
  if(url){if(!name||!contact||!q){msg.textContent='Please fill your name, Telegram/email and doubt.';return}
   btn.disabled=true;msg.textContent='Sending…';
   try{const image=f?await shrink(f):'';
    const r=await fetch(url,{method:'POST',body:JSON.stringify({name,contact,exam,subject,text:q,image})}),j=await r.json();
    if(!j.ok)throw new Error(j.error);
    $('#df').reset();msg.textContent='Doubt sent. We will reply on your Telegram or email.'}
   catch(e){msg.textContent=e&&e.message&&e.message.indexOf('many')>-1?e.message:'Could not send. Please try again after some time.'}
   btn.disabled=false;return}
  /* direct sending not set up yet: share / copy to Telegram */
  const text=`Doubt${name?' from '+name:''}\nExam: ${exam}\nSubject: ${subject}\n\n${q}`;
  if(f&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text});return}catch(e){if(e.name==='AbortError')return}}
  try{navigator.clipboard.writeText(text)}catch(e){}
  window.open(D.links.telegram,'_blank','noopener');
  msg.textContent='Your doubt has been copied. Paste it in Telegram to send it'+(f?' (attach the photo there)':'')+'.'}}
const dx=document.getElementById('doubt-extra');
if(dx&&D.doubtLinks&&D.doubtLinks.length)dx.innerHTML='<div style="margin-top:3rem;border-top:1px solid #ffffff22;padding-top:2rem"><div class="btns">'+D.doubtLinks.map(l=>`<a href="${l.url}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')+'</div></div>';
const el=$('#app');if(el&&R[el.dataset.page])R[el.dataset.page](el);
 /* SEO: har exam / subject page ka apna title aur canonical (static HTML me sirf main page wala hota hai) */
 (function(){const link=document.querySelector('link[rel="canonical"]');if(!link||!el||!['lectures','material','mock'].includes(el.dataset.page))return;
  const q=new URLSearchParams();['e','p','s'].forEach(k=>{if(P.get(k))q.set(k,P.get(k))});if(!q.toString())return;
  link.href=link.href.split('?')[0]+'?'+q;const h=el.querySelector('h1'),ex=EX(P.get('e'));
  if(h){const name=h.textContent.replace(/^[^A-Za-z0-9]+/,'').trim(),parts=[name];if(ex&&!name.includes(ex.short))parts.push(ex.short);document.title=parts.join(' · ')+' — '+pageTitle[el.dataset.page]+' | Emerging Sciences'}})();
 import('./notify.js').catch(()=>{});
})();

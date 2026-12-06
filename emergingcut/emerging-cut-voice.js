/* Emerging Cut VOICE CLEANER - add-on. Load AFTER emerging-cut-plus.js (just before </body>):
   <script src="emerging-cut-voice.js"></script>
   Real-time studio-style voice cleaning: adaptive spectral noise suppression (learns the noise from your pauses),
   rumble cut, voice EQ, gentle compression and a safety limiter. Noise is only reduced, never fully muted. */

/* ---------- runs inside the AudioWorklet thread ---------- */
function workletMain(){
 const N=1024,H=256,B=513,M=N-1,QM=4095,U=8,V=60;
 const win=new Float32Array(N),cs=new Float32Array(N/2),sn=new Float32Array(N/2),rev=new Uint16Array(N),LG=Math.log2(N);
 for(let i=0;i<N;i++)win[i]=Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/N));
 for(let i=0;i<N/2;i++){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=-Math.sin(2*Math.PI*i/N)}
 for(let i=0;i<N;i++){let r=0;for(let j=0;j<LG;j++)r|=((i>>j)&1)<<(LG-1-j);rev[i]=r}
 function fft(re,im){
  for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let len=2;len<=N;len<<=1){const h=len>>1,st=N/len;
   for(let i=0;i<N;i+=len)for(let j=0,k=0;j<h;j++,k+=st){
    const a=i+j,b=a+h,wr=cs[k],wi=sn[k],xr=re[b]*wr-im[b]*wi,xi=re[b]*wi+im[b]*wr;
    re[b]=re[a]-xr;im[b]=im[a]-xi;re[a]+=xr;im[a]+=xi}}}
 const mk=()=>({ib:new Float32Array(N),wi:0,cnt:0,q:new Float32Array(QM+1),qw:H,rp:0,oa:new Float32Array(N),op:0,
  ps:new Float32Array(B),first:1,cur:new Float32Array(B).fill(1e12),fc:0,
  ring:Array.from({length:U},()=>new Float32Array(B).fill(1e12)),ri:0,
  gp:new Float32Array(B).fill(1),xp:new Float32Array(B),re:new Float32Array(N),im:new Float32Array(N),
  g:new Float32Array(B),P:new Float32Array(B)});
 function frame(c,s){
  const re=c.re,im=c.im,P=c.P,ps=c.ps,cur=c.cur,g=c.g;
  for(let i=0;i<N;i++){re[i]=c.ib[(c.wi+i)&M]*win[i];im[i]=0}
  fft(re,im);
  const beta=1+2.5*s,fl=.5-.44*s;            /* strength -> over-subtraction and gain floor (never below -24 dB) */
  for(let k=0;k<B;k++){const p=re[k]*re[k]+im[k]*im[k];P[k]=p;ps[k]=c.first?p:.85*ps[k]+.15*p;if(ps[k]<cur[k])cur[k]=ps[k]}
  c.first=0;
  if(++c.fc>=V){c.ring[c.ri].set(cur);c.ri=(c.ri+1)%U;c.fc=0;cur.set(ps)}   /* minimum-statistics noise tracker (~2.6 s) */
  for(let k=0;k<B;k++){
   let m=cur[k];for(let u=0;u<U;u++){const v=c.ring[u][k];if(v<m)m=v}
   const nn=Math.max(m*1.8,1e-9),gam=P[k]/nn,xi=(.92*c.xp[k]/nn+.08*Math.max(gam-1,0))/beta;  /* decision-directed a-priori SNR */
   let G=xi/(1+xi);if(G<fl)G=fl;g[k]=G}
  for(let k=0;k<B;k++){
   const G=.25*g[k>0?k-1:0]+.5*g[k]+.25*g[k<B-1?k+1:B-1],gp=c.gp[k],Gs=G>gp?gp+(G-gp)*.75:gp+(G-gp)*.3;  /* fast attack, smooth release */
   c.gp[k]=Gs;c.xp[k]=Gs*Gs*P[k];re[k]*=Gs;im[k]*=Gs;
   if(k>0&&k<B-1){re[N-k]=re[k];im[N-k]=-im[k]}}
  im[0]=0;im[B-1]=0;
  for(let i=0;i<N;i++)im[i]=-im[i];
  fft(re,im);
  for(let i=0;i<N;i++){const j=(c.op+i)&M;c.oa[j]+=re[i]*win[i]/(2*N)}
  for(let i=0;i<H;i++){const j=(c.op+i)&M;c.q[c.qw&QM]=c.oa[j];c.qw++;c.oa[j]=0}
  c.op=(c.op+H)&M}
 class NR extends AudioWorkletProcessor{
  constructor(){super();this.s=.6;this.ch=[mk(),mk()];this.port.onmessage=e=>{if(e.data.s!=null)this.s=e.data.s}}
  process(inp,out){const I=inp[0]||[],O=out[0];
   for(let k=0;k<O.length;k++){const x=I[k]||I[0],y=O[k],c=this.ch[k];
    if(!x){y.fill(0);continue}
    for(let n=0;n<y.length;n++){c.ib[c.wi]=x[n];c.wi=(c.wi+1)&M;if(++c.cnt===H){c.cnt=0;frame(c,this.s)}y[n]=c.q[c.rp&QM];c.rp++}}
   return true}}
 registerProcessor('ec-nr',NR)}

/* ---------- main thread ---------- */
(()=>{
let vin=null,vout,hp,wn,ls,pk,hs,cp,mg,lm,ready=false;
const anchor=[...document.querySelectorAll('h2')].find(h=>h.textContent.trim()=='Edit');
anchor.insertAdjacentHTML('beforebegin',`<h2>Voice cleaner</h2>
<div class="f"><label><input type="checkbox" id="vc_on" checked> Clean voice (remove background noise)</label></div>
<div class="f"><label>Noise reduction: <span id="vc_v">60</span>%</label><input type="range" id="vc_s" min="0" max="100" value="60"></div>
<div class="f"><label><input type="checkbox" id="vc_b" checked> Voice enhance (clarity + even volume)</label></div>
<div id="vc_m" style="color:var(--m);font-size:12px;margin:-6px 0 14px">Works on the speech of your clips. Background music is not changed. Press Play to hear it; Export saves the cleaned voice.</div>`);
const $v=s=>document.querySelector(s);
const bq=(t,f,q)=>{const n=AC.createBiquadFilter();n.type=t;n.frequency.value=f;if(q)n.Q.value=q;return n};
function apply(){if(!ready)return;
 const on=$v('#vc_on').checked,s=$v('#vc_s').value/100,b=$v('#vc_b').checked;
 vin.disconnect();hp.disconnect();
 if(on){vin.connect(hp);hp.connect(s>0?wn:ls)}else vin.connect(vout);
 wn.port.postMessage({s});
 ls.gain.value=b?-2:0;pk.gain.value=b?2.5:0;hs.gain.value=b?1.5:0;
 cp.threshold.value=-26;cp.knee.value=24;cp.ratio.value=b?3:1;cp.attack.value=.004;cp.release.value=.2;
 mg.gain.value=b?1.4:1;
 lm.threshold.value=-3;lm.knee.value=0;lm.ratio.value=20;lm.attack.value=.001;lm.release.value=.08;
 $v('#vc_v').textContent=Math.round(s*100)}
function buildChain(){
 vin=AC.createGain();vout=AC.createGain();vout.connect(dest);vout.connect(mon);vin.connect(vout);   /* safe pass-through until ready */
 return Promise.resolve().then(()=>AC.audioWorklet.addModule(URL.createObjectURL(new Blob(['('+workletMain+')()'],{type:'text/javascript'})))).then(()=>{
  hp=bq('highpass',80,.707);
  wn=new AudioWorkletNode(AC,'ec-nr',{outputChannelCount:[2],channelCount:2,channelCountMode:'explicit'});
  ls=bq('lowshelf',200);pk=bq('peaking',3200,1);hs=bq('highshelf',9000);
  cp=AC.createDynamicsCompressor();mg=AC.createGain();lm=AC.createDynamicsCompressor();
  wn.connect(ls);ls.connect(pk);pk.connect(hs);hs.connect(cp);cp.connect(mg);mg.connect(lm);lm.connect(vout);
  ready=true;apply()})}
const _audio=audio;
audio=function(){const fresh=!AC;_audio();
 if(fresh&&!vin)buildChain().catch(()=>{$v('#vc_m').textContent='Voice cleaner needs a recent Chrome or Edge (AudioWorklet). Video still works normally.'})};
hook=function(c){const s=AC.createMediaElementSource(c.v);c.g=AC.createGain();s.connect(c.g);c.g.connect(vin)};
['vc_on','vc_s','vc_b'].forEach(id=>$v('#'+id).addEventListener('input',apply));
})();

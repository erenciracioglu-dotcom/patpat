// Sentez davullar + mikrofon vurus algilayici
(function(root){
const WORK=`class Vur extends AudioWorkletProcessor{
constructor(){super();this.hp=0;this.px=0;this.f=0;this.s=1e-4;this.last=-1;this.col=0;this.lp=[0,0,0,0];this.b=[0,0,0,0,0];this.pk=0;this.thr=.0015;this.nz=.003;this.sp=0;this.duck=0;this.lv=0;this.c=0;
this.port.onmessage=e=>{if(e.data.thr!==undefined)this.thr=e.data.thr;if(e.data.duck!==undefined)this.duck=Math.max(this.duck,e.data.duck);};}
process(inp){const x=inp[0]&&inp[0][0];if(!x)return true;const R=sampleRate,al=[150,400,1000,3000].map(f=>1-Math.exp(-6.283*f/R)),dd=Math.exp(-1/(R*.09)),fd=Math.exp(-1/(R*.004)),sd=1-Math.exp(-1/(R*.05));
for(let i=0;i<x.length;i++){const v=x[i];this.hp=.995*(this.hp+v-this.px);this.px=v;const a=Math.abs(this.hp);this.f=Math.max(a,this.f*fd);this.duck*=dd;
const T=currentTime+i/R;
if(this.col>0){let p=this.hp,k=0;for(;k<4;k++){this.lp[k]+=al[k]*(this.hp-this.lp[k]);}
const L=this.lp;const q=[L[0],L[1]-L[0],L[2]-L[1],L[3]-L[2],this.hp-L[3]];for(k=0;k<5;k++)this.b[k]+=q[k]*q[k];this.pk=Math.max(this.pk,a);
if(--this.col===0){this.sp=Math.max(this.sp,this.pk);this.port.postMessage({t:this.last,pk:this.pk,snr:this.pk/this.nz,b:this.b.map(Math.sqrt)});}}
else if(this.f>this.thr*(1+this.duck)&&this.f>this.nz*(3+this.duck)&&this.f>this.s*1.9&&(T-this.last>.06||(T-this.last>.02&&this.f>this.sp*3))){this.sp=this.f;this.last=T;this.col=Math.round(R*.005);this.b=[0,0,0,0,0];this.lp=[0,0,0,0];this.pk=0;}
this.s+=(this.f-this.s)*sd;this.nz+=(this.f-this.nz)*(this.f<this.nz?.0004:.000004);if(this.nz<.0002)this.nz=.0002;this.lv=Math.max(this.lv,a);}
if(++this.c%12===0){this.port.postMessage({lv:this.lv,nz:this.nz});this.lv=0;}return true;}}
registerProcessor('vur',Vur);`;
class Ses{
  constructor(){this.ctx=null;this.kit='akustik';}
  async ac(){if(this.ctx){await this.ctx.resume();return;}
    const c=this.ctx=new (root.AudioContext||root.webkitAudioContext)({latencyHint:0});
    this.ana=c.createGain();this.ana.gain.value=.8;const k=c.createDynamicsCompressor();k.threshold.value=-10;k.ratio.value=5;k.attack.value=.002;k.release.value=.12;
    this.ana.connect(k);k.connect(c.destination);this.kayit=c.createMediaStreamDestination();k.connect(this.kayit);
    // kisa oda yankisi
    const n=c.sampleRate*.5|0,b=c.createBuffer(2,n,c.sampleRate);for(let q=0;q<2;q++){const d=b.getChannelData(q);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.5);}
    const rv=c.createConvolver();rv.buffer=b;this.oda=c.createGain();this.oda.gain.value=.16;this.oda.connect(rv);rv.connect(this.ana);
    const m=c.sampleRate*2;this.gur=c.createBuffer(1,m,c.sampleRate);const g=this.gur.getChannelData(0);for(let i=0;i<m;i++)g[i]=Math.random()*2-1;
    this.met=c.createBuffer(1,m,c.sampleRate);const e=this.met.getChannelData(0),F=[317,421,533,611,797,1013,1327,1871,2417,3301,4219,5333];
    for(let i=0;i<m;i++){let v=0;for(const f of F)v+=Math.sign(Math.sin(6.2832*f*i/c.sampleRate));e[i]=v/F.length*.7+g[i]*.45;}
    await c.resume();}
  async mik(stream){const c=this.ctx;await c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORK],{type:'text/javascript'})));
    this.src=c.createMediaStreamSource(stream);this.w=new AudioWorkletNode(c,'vur',{numberOfOutputs:0});this.src.connect(this.w);
    this.w.port.onmessage=e=>{if(e.data.lv!==undefined)this.onlv&&this.onlv(e.data.lv,e.data.nz);else this.onvur&&this.onvur(e.data);};}
  gecikme(){const c=this.ctx;return c?((c.baseLatency||0)+(c.outputLatency||0))*1000:0;}
  // Astra'nin sesleri: astra/sesler.js, arka planda bir worker icinde uretilir (indirme ~20 KB)
  yukle(ilk,bitti){const c=this.ctx;this.orn={};const w=new Worker('uret.js');
    w.onmessage=e=>{const d=e.data;if(d.bitti){bitti&&bitti(d.bitti);return;}const b=c.createBuffer(2,d.L.length,c.sampleRate);b.copyToChannel(d.L,0);b.copyToChannel(d.R,1);this.orn[d.ad]=b;};
    w.onerror=()=>bitti&&bitti(null);w.postMessage({ilk,sr:c.sampleRate});}
  ornek(tur,vel){const c=this.ctx,K=this.tr||(this.tr={});K[tur]=1-(K[tur]||0);const kat=vel<.45?0:vel<.75?1:2,b=this.orn&&this.orn[`${this.kit}/${tur}/${kat}/${K[tur]}`];if(!b)return false;
    const t=c.currentTime,s=c.createBufferSource(),g=c.createGain();s.buffer=b;const alt=[.12,.45,.75][kat],ust=[.45,.75,1][kat],x=Math.max(0,Math.min(1,(vel-alt)/(ust-alt)));g.gain.value=.78+.32*x;s.connect(g);g.connect(this.ana);s.start(t);
    const kap=tur==='hihat'||tur==='openhat';if(kap&&this.acik)this.acik.gain.setTargetAtTime(0,t,.012);if(kap)this.acik=tur==='openhat'?g:null;return true;}
  cal(tur,vel=.8,hop=0){
    const c=this.ctx;if(!c)return;const t=c.currentTime,g=Math.pow(Math.max(.12,Math.min(1,vel)),1.4),K=this.kit;
    if(hop&&this.w)this.w.port.postMessage({duck:hop});
    if(this.ornek(tur,vel))return;
    const cik=(sev,oda=1)=>{const n=c.createGain();n.gain.value=sev*g;n.connect(this.ana);if(oda){const o=c.createGain();o.gain.value=oda;n.connect(o);o.connect(this.oda);}return n;};
    const ton=(f0,f1,tf,d,sev,tip='sine',oda=1)=>{const o=c.createOscillator(),n=c.createGain();o.type=tip;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+tf);n.gain.setValueAtTime(1,t);n.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(n);n.connect(cik(sev,oda));o.start(t);o.stop(t+d+.02);};
    const gur=(buf,tip,f,q,d,sev,oda=1,rate=1)=>{const s=c.createBufferSource(),fl=c.createBiquadFilter(),n=c.createGain();s.buffer=buf;s.loop=true;s.playbackRate.value=rate;fl.type=tip;fl.frequency.value=f;fl.Q.value=q;n.gain.setValueAtTime(1,t);n.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);fl.connect(n);n.connect(cik(sev,oda));s.start(t,Math.random());s.stop(t+d+.02);return n;};
    const m=K==='metal',e=K==='808';
    if(this.hh&&(tur==='hihat'||tur==='openhat')){try{this.hh.gain.cancelScheduledValues(t);this.hh.gain.setTargetAtTime(.0001,t,.01);}catch(_){}this.hh=null;}
    switch(tur){
      case 'kick':if(e)ton(130,42,.09,.75,1.1,'sine',.1);else{ton(m?190:150,m?55:48,.05,m?.2:.32,1.15,'sine',.4);gur(this.gur,'highpass',m?3500:1800,.7,.014,m?.9:.4,0);}break;
      case 'snare':if(e){ton(240,170,.03,.16,.5);gur(this.gur,'highpass',1800,.5,.2,.55);}else{ton(m?260:220,m?190:165,.03,.13,.65);gur(this.gur,'bandpass',m?3400:2600,.5,m?.2:.17,1.05,1.6);gur(this.gur,'highpass',5000,.5,.05,.4);}break;
      case 'tom1':ton(e?220:235,e?120:145,.09,e?.42:.34,.95);gur(this.gur,'bandpass',900,.8,.03,.35);break;
      case 'tom2':ton(e?140:150,e?75:88,.11,e?.55:.45,1.05);gur(this.gur,'bandpass',600,.8,.035,.35);break;
      case 'hihat':gur(this.met,'highpass',e?8500:7200,.8,e?.05:.065,.42,.5);break;
      case 'openhat':this.hh=gur(this.met,'highpass',7000,.8,.5,.4,.8);break;
      case 'ride':gur(this.met,'bandpass',5200,.9,.95,.36,.8,1.13);ton(1180,1175,.1,.35,.1,'triangle');gur(this.met,'highpass',8000,.7,.05,.22,0);break;
      case 'crash1':gur(this.met,'highpass',3600,.4,1.6,.55,1.4,.94);gur(this.gur,'bandpass',6500,.4,.5,.35);break;
      case 'crash2':gur(this.met,'highpass',2900,.4,1.9,.55,1.4,.79);gur(this.gur,'bandpass',5200,.4,.6,.35);break;
      case 'cowbell':ton(562,560,.1,.28,.3,'square',.6);ton(845,843,.1,.28,.25,'square',.6);break;
      case 'clap':for(const q of [0,1])gur(this.gur,'bandpass',1500,1.2,q?.18:.02,.7);break;
    }}
}
root.Ses=Ses;})(window);

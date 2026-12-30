// Goruntuden vurus yeri tahmini. Tarayici ve node ortak kullanir.
(function(root){
class Algi{
  constructor(w,h){this.w=w;this.h=h;this.prev=null;this.pads=[];this.hist=[];this.gw=32;this.gh=18;this.mask=new Float32Array(576).fill(1);}
  setPads(p){ // {id,x,y,rx,ry,kick} 0..1
    this.pads=p.map(q=>{
      const o={id:q.id,kick:!!q.kick,ref:q.ref||null,peak:6,slow:0,e:[],idx:[],wt:[]};
      const {w,h}=this,X=q.x*w,Y=q.y*h,A=Math.max(2,q.rx*w),B=Math.max(2,q.ry*h);let s=0;
      for(let y=Math.max(0,Y-B*1.3|0);y<Math.min(h,Y+B*1.3+1);y++)for(let x=Math.max(0,X-A*1.3|0);x<Math.min(w,X+A*1.3+1);x++){
        const d=((x-X)/A)**2+((y-Y)/B)**2;const g=Math.exp(-d*1.6);if(g>.06){o.idx.push(y*w+x);o.wt.push(g);s+=g;}}
      o.sum=s||1;return o;});
    this.hist=[];
    // ayak bolgeleri el izinden cikarilir
    this.mask=new Float32Array(this.gw*this.gh).fill(1);
    for(const q of p)if(q.kick)for(let y=0;y<this.gh;y++)for(let x=0;x<this.gw;x++){
      const d=(((x+.5)/this.gw-q.x)/(q.rx*1.7))**2+(((y+.5)/this.gh-q.y)/(q.ry*2.4))**2;
      this.mask[y*this.gw+x]*=1-Math.exp(-d);}
  }
  frame(g,t){ // g: gri Uint8/Float dizisi, t: ms
    const {w,h}=this,n=w*h;
    if(!this.prev){this.prev=Float32Array.from(g);this.d=new Float32Array(n);return 0;}
    const d=this.d,p=this.prev;let mean=0,cok=0;
    // kamera gurultusunu olc: karenin medyan farki
    const hs=new Uint32Array(64);for(let i=0;i<n;i+=3){const v=Math.abs(g[i]-p[i])|0;hs[v>63?63:v]++;}
    let c=0,med=0;const yari=n/6;while(med<63&&(c+=hs[med])<yari)med++;
    this.gur=this.gur===undefined?med:this.gur+(med-this.gur)*(med<this.gur?.2:.02);
    const es=Math.max(7,4*Math.min(this.gur,6)+3);
    for(let i=0;i<n;i++){let v=g[i]-p[i];v=v<0?-v:v;d[i]=v<es?0:v-es;if(d[i])cok++;mean+=d[i];p[i]=g[i];}
    this.isik=cok>n*.55;if(this.isik){d.fill(0);mean=0;} // isik degisimi, vurus degil
    mean/=n;
    const gw=this.gw,gh=this.gh,grid=new Float32Array(gw*gh);
    for(let y=0;y<h;y++){const gy=(y*gh/h)|0;for(let x=0;x<w;x++)grid[gy*gw+((x*gw/w)|0)]+=d[y*w+x];}
    const e=[];
    for(const o of this.pads){let s=0;for(let k=0;k<o.idx.length;k++)s+=o.wt[k]*d[o.idx[k]];s/=o.sum;
      o.slow+=(s-o.slow)*.04;o.peak=Math.max(o.peak*.9985,s,3);e.push(s);}
    let tot=0;for(let k=0;k<grid.length;k++)tot+=grid[k]*this.mask[k];
    this.hist.push({t,e,grid,tot,slow:this.pads.map(o=>o.slow)});if(this.hist.length>40)this.hist.shift();
    return mean;
  }
  sig(n=3){ // son n karenin hareket izi (normalize)
    const H=this.hist.slice(-n),gw=this.gw,gh=this.gh,N=gw*gh,out=new Float32Array(N*n);
    H.forEach((f,i)=>{const g=f.grid,m=this.mask;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let v=0,c=0;
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+b,Y=y+a;if(X<0||Y<0||X>=gw||Y>=gh)continue;const q=(a?1:2)*(b?1:2);v+=q*g[Y*gw+X];c+=q;}
      out[i*N+y*gw+x]=Math.sqrt(v/c)*m[y*gw+x]*(i===H.length-1?1.3:1);}});
    let mo=0,ms=0;for(let k=0;k<out.length;k++){const w=this.mask[k%N];mo+=out[k];ms+=w;}mo/=ms||1;for(let k=0;k<out.length;k++)out[k]-=mo*this.mask[k%N];
    let s=0;for(const v of out)s+=v*v;s=Math.sqrt(s)||1;for(let i=0;i<out.length;i++)out[i]/=s;return out;
  }
  hareket(){let m=0;for(const f of this.hist.slice(-3))m=Math.max(m,f.tot);return m;} // el bolgesindeki toplam hareket
  yerel(i){let m=0;for(const f of this.hist.slice(-4))m=Math.max(m,f.e[i]);return m;}
  scores(){ // geometri puani, davul basina
    const H=this.hist.slice(-4),W=[.35,.6,1,1.15].slice(-H.length);
    return this.pads.map((o,i)=>{let b=0;H.forEach((f,k)=>{b=Math.max(b,W[k]*(f.e[i]-.7*f.slow[i]));});return Math.max(0,b)/(o.peak*.6+6);});
  }
  tahmin(){
    const g=this.scores(),s=this.sig();let any=false;
    const r=this.pads.map((o,i)=>{let ref=0;
      if(o.ref&&o.ref.length){any=true;const c=o.ref.map(r=>{let q=0;for(let k=0;k<s.length;k++)q+=r[k]*s[k];return q;}).sort((a,b)=>b-a);ref=c.length>1?(c[0]+c[1])/2:c[0];}
      return {id:o.id,kick:o.kick,geo:g[i],ref,e:this.yerel(i)};});
    if(any){const m=Math.max(...r.map(x=>x.ref));for(const x of r)x.p=.1*x.geo+(x.ref?Math.exp((x.ref-m)*14):.15);}
    else for(const x of r)x.p=x.geo;
    return r;
  }
}
// Ses ve goruntuyu birlikte degerlendirir. Tek basina hicbiri calmaya yetmez
// (istisna: ogretirken mikrofonun duyamadigi davul, yalniz goruntuyle calisir).
const MEDYAN=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[b.length>>1]:0;};
const ENV=typeof process!=='undefined'&&process.env||{},YER=+(ENV.YER||.55),MAG=+(ENV.MAG||.5),BEN=+(ENV.BEN||.75);
class Fuzyon{
  constructor(algi){this.a=algi;this.bek=35;this.sabir=130;this.hassas=1;this.siki=1;this.kuyruk=[];this.son={};this.sonEl=-1e9;this.iz=[];}
  // p: {id,tur,kick,esik,mag,pk,ses,sagir}
  pads(p){this.p=p;}
  olay(o){this.kuyruk.push({...o,bas:o.t});if(this.kuyruk.length>8)this.kuyruk.shift();}
  gor(b){ // goruntu kaniti
    const r=this.a.tahmin(),s=b&&Fuzyon.birim(b),H=this.a.hareket();
    for(const x of r){const p=x.pad=this.p.find(q=>q.id===x.id)||{};
      if(s&&p.ses&&p.ses.length){let d=9;for(const q of p.ses){let e=0;for(let k=0;k<5;k++)e+=(q[k]-s[k])**2;d=Math.min(d,Math.sqrt(e));}x.p*=.45+.55*Math.exp(-d*.55);}
      // o davulun ustundeki hareket, ogretilen vurusun ne kadari?
      const S=this.siki;
      if(!p.ref||!p.ref.length||!p.yer){x.v=0;continue;} // ogretilmemis davul vurusla calmaz
      // bostaki kipirdanma da ogrenildiyse esik onun ustune cikar (vurusun %85'ini gecmeden)
      const yer=x.e/Math.max(2.5*S,p.yer*YER*S*(x.kick?1.3:1),Math.min((p.bos||0)*1.15*S,p.yer*.85));
      if(x.kick)x.v=Math.min(yer,x.geo/.35);
      else x.v=Math.min(yer,H/((p.mag||1)*MAG*S),x.ref/(p.esik*BEN*S));}
    const el=r.filter(x=>!x.kick).sort((a,b)=>b.p-a.p)[0],ay=r.filter(x=>x.kick).sort((a,b)=>b.v-a.v)[0];
    return {el,ay,H};}
  sesVar(o,x){const p=x.pad,k=x.v>1.15?.18:.35; // goruntu netse daha zayif ses yeter
    return p.pk?o.pk>=p.pk*k/this.hassas:o.snr>=(x.v>1.15?4:7)/this.hassas;}
  isle(t){const cal=[];
    this.kuyruk=this.kuyruk.filter(o=>{const y=t-o.bas;if(y<this.bek)return true;
      const {el,ay}=this.gor(o.b),E=el&&el.v>=1&&this.sesVar(o,el),A=ay&&ay.v>=1&&this.sesVar(o,ay);
      let e=E;if(E&&A&&!(el.ref?el.ref>=el.pad.esik:el.geo>=.3))e=false;
      if(e||A){if(e)cal.push({p:el.pad,v:o.v,neden:'ikisi'});if(A)cal.push({p:ay.pad,v:o.v,neden:'ikisi'});return false;}
      if(y>this.sabir){this.not((el&&el.v>=1)||(ay&&ay.v>=1)?'zayif':'hareketsiz',t);return false;}return true;});
    // mikrofonun duyamadigi davullar: yalniz goruntu, hareketin tepe yaptigi an
    if(this.p&&(this.hep||this.p.some(p=>p.sagir))){const {el,ay}=this.gor(null);
      for(const x of [el,ay]){if(!x||!(this.hep||x.pad.sagir))continue;const k=x.kick?'ay':'el',q=x.kick?x.geo:x.ref||x.geo,o=this['z'+k]||{q:0,q1:0};
        if(o.id===x.id&&o.v>=1.05&&o.q>q&&o.q>=o.q1&&t-(this.son[x.id]||-1e9)>150)cal.push({p:x.pad,v:.75,neden:'goruntu'});
        this['z'+k]={id:x.id,q,q1:o.q,v:x.v};}}
    const c=cal.filter(c=>t-(this.son[c.p.id]||-1e9)>65);for(const x of c){this.son[x.p.id]=t;this.not(x.neden,t);}return c;}
  not(n,t){this.iz.push({n,t});if(this.iz.length>400)this.iz.shift();this.sonNot={n,t};}
  static birim(b){const l=b.map(x=>Math.log(x+1e-4)),m=l.reduce((a,c)=>a+c)/5;return l.map(x=>x-m);}
  // ogretilen ornekleri ozetle: benzerlik esigi, hareket buyuklugu, ses duzeyi, sagirlik
  static ozet(p){const n=p.ref?p.ref.length:0;if(!n)return;
    const y=p.ref.map((a,i)=>Math.max(...p.ref.map((b,j)=>{if(i===j)return 0;let q=0;for(let k=0;k<a.length;k++)q+=a[k]*b[k];return q;})));
    p.esik=n>1?MEDYAN(y)*.9:.6;p.mag=MEDYAN(p.mags||[1]);p.yer=MEDYAN(p.yers||[]);const s=(p.pks||[]);p.sagir=s.length<n/2;p.pk=p.sagir?0:MEDYAN(s);}
}
root.Algi=Algi;root.Fuzyon=Fuzyon;if(typeof module!=='undefined')module.exports={Algi,Fuzyon};
})(typeof window!=='undefined'?window:globalThis);

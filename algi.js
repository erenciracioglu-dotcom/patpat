// Goruntuden vurus yeri tahmini. Tarayici ve node ortak kullanir.
(function(root){
class Algi{
  constructor(w,h){this.w=w;this.h=h;this.prev=null;this.pads=[];this.hist=[];this.gw=32;this.gh=18;}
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
    const d=this.d,p=this.prev;let mean=0;
    for(let i=0;i<n;i++){let v=g[i]-p[i];v=v<0?-v:v;d[i]=v<7?0:v-7;mean+=d[i];p[i]=g[i];}
    mean/=n;
    const gw=this.gw,gh=this.gh,grid=new Float32Array(gw*gh);
    for(let y=0;y<h;y++){const gy=(y*gh/h)|0;for(let x=0;x<w;x++)grid[gy*gw+((x*gw/w)|0)]+=d[y*w+x];}
    const e=[];
    for(const o of this.pads){let s=0;for(let k=0;k<o.idx.length;k++)s+=o.wt[k]*d[o.idx[k]];s/=o.sum;
      o.slow+=(s-o.slow)*.04;o.peak=Math.max(o.peak*.9985,s,3);e.push(s);}
    this.hist.push({t,e,grid,slow:this.pads.map(o=>o.slow)});if(this.hist.length>40)this.hist.shift();
    return mean;
  }
  sig(n=3){ // son n karenin hareket izi (normalize)
    const H=this.hist.slice(-n),gw=this.gw,gh=this.gh,N=gw*gh,out=new Float32Array(N*n);
    H.forEach((f,i)=>{const g=f.grid,m=this.mask;for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let v=0,c=0;
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+b,Y=y+a;if(X<0||Y<0||X>=gw||Y>=gh)continue;const q=(a?1:2)*(b?1:2);v+=q*g[Y*gw+X];c+=q;}
      out[i*N+y*gw+x]=Math.sqrt(v/c)*m[y*gw+x]*(i===H.length-1?1.3:1);}});
    let s=0;for(const v of out)s+=v*v;s=Math.sqrt(s)||1;for(let i=0;i<out.length;i++)out[i]/=s;return out;
  }
  scores(){ // geometri puani, davul basina
    const H=this.hist.slice(-4),W=[.35,.6,1,1.15].slice(-H.length);
    return this.pads.map((o,i)=>{let b=0;H.forEach((f,k)=>{b=Math.max(b,W[k]*(f.e[i]-.7*f.slow[i]));});return Math.max(0,b)/(o.peak*.6+6);});
  }
  tahmin(){
    const g=this.scores(),s=this.sig();let any=false;
    const r=this.pads.map((o,i)=>{let ref=0;
      if(o.ref&&o.ref.length){any=true;const c=o.ref.map(r=>{let q=0;for(let k=0;k<s.length;k++)q+=r[k]*s[k];return q;}).sort((a,b)=>b-a);ref=c.length>1?(c[0]+c[1])/2:c[0];}
      return {id:o.id,kick:o.kick,geo:g[i],ref};});
    if(any){const m=Math.max(...r.map(x=>x.ref));for(const x of r)x.p=.1*x.geo+(x.ref?Math.exp((x.ref-m)*14):.15);}
    else for(const x of r)x.p=x.geo;
    return r;
  }
}
root.Algi=Algi;if(typeof module!=='undefined')module.exports={Algi};
})(typeof window!=='undefined'?window:globalThis);

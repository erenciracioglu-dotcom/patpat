// Yuzey bulma (otomatik kurulum) ve kamera kayinca hizalama. Saf JS.
(function(root){
function blur(a,w,h,r){const o=new Float32Array(a.length),t=new Float32Array(a.length);
  for(let p=0;p<r;p++){for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;t[i]=(a[y*w+Math.max(0,x-1)]+2*a[i]+a[y*w+Math.min(w-1,x+1)])/4;}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;o[i]=(t[Math.max(0,y-1)*w+x]+2*t[i]+t[Math.min(h-1,y+1)*w+x])/4;}a=o.slice();}return a;}
// rgba -> yuzey adaylari [{x,y,rx,ry,alan}] 0..1, buyukten kucuge
function yuzeyler(rgba,w,h,adet=9,alan=null){
  const n=w*h,ch=[0,1,2].map(c=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=rgba[i*4+c];return blur(a,w,h,3);});
  const E=[];const df=(i,j)=>Math.hypot(ch[0][i]-ch[0][j],ch[1][i]-ch[1][j],ch[2][i]-ch[2][j]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x<w-1)E.push([df(i,i+1),i,i+1]);if(y<h-1)E.push([df(i,i+w),i,i+w]);if(x<w-1&&y<h-1)E.push([df(i,i+w+1),i,i+w+1]);if(x&&y<h-1)E.push([df(i,i+w-1),i,i+w-1]);}
  E.sort((a,b)=>a[0]-b[0]);
  const P=Int32Array.from({length:n},(_,i)=>i),S=new Int32Array(n).fill(1),I=new Float32Array(n);
  const F=i=>{while(P[i]!==i){P[i]=P[P[i]];i=P[i];}return i;};const K=90;
  for(const [d,a,b] of E){const p=F(a),q=F(b);if(p!==q&&d<=Math.min(I[p]+K/S[p],I[q]+K/S[q])){P[q]=p;S[p]+=S[q];I[p]=d;}}
  for(const [,a,b] of E){const p=F(a),q=F(b);if(p!==q&&(S[p]<60||S[q]<60)){P[q]=p;S[p]+=S[q];}}
  const lab=new Int32Array(n);for(let i=0;i<n;i++)lab[i]=F(i);
  // yuzeylerin icine sigan en buyuk elipsler (acgozlu, cakismasiz)
  const kull=new Uint8Array(n),out=[];
  if(alan)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x/w<alan.x0||x/w>alan.x1||y/h<alan.y0||y/h>alan.y1)kull[y*w+x]=1;
  for(let k=0;k<adet;k++){
    const D=new Float32Array(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;const bad=kull[i]||x===0||y===0||x===w-1||y===h-1||lab[i]!==lab[i-1]||lab[i]!==lab[i-w];
      D[i]=bad?0:Math.min(D[i-1]+1,D[i-w]+1,D[i-w-1]+1.4,x<w-1?D[i-w+1]+1.4:9e9);}
    let bi=-1,bs=0;
    for(let y=h-2;y>=0;y--)for(let x=w-2;x>=1;x--){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],D[i+1]+1,D[i+w]+1,D[i+w+1]+1.4,D[i+w-1]+1.4);
      const kenar=Math.min(x/w,1-x/w,y/h,1-y/h);const s=Math.min(D[i],h*.16)*(kenar<.08?.4:1);if(s>bs){bs=s;bi=i;}}
    if(bi<0||bs<h*.035)break;
    const X=bi%w,Y=bi/w|0,r=Math.min(D[bi],h*.15);
    out.push({x:X/w,y:Y/h,rx:Math.max(.04,r*.95/w),ry:Math.max(.05,r*.8/h)});
    const R=r*1.75;for(let y=Math.max(0,Y-R|0);y<Math.min(h,Y+R);y++)for(let x=Math.max(0,X-R|0);x<Math.min(w,X+R);x++)if((x-X)**2+(y-Y)**2<R*R)kull[y*w+x]=1;
  }
  return out;
}
// konuma gore calgi dagit
function dagit(y){
  const p=y.map(q=>({...q}));const al=(f,ad)=>{const c=p.filter(q=>!q.tur);if(!c.length)return;c.sort((a,b)=>f(a)-f(b));c[0].tur=ad;};
  al(q=>Math.hypot(q.x-.45,(q.y-.6)),'snare');
  if(p.length>3){const c=p.filter(q=>!q.tur).sort((a,b)=>b.y-a.y)[0];if(c.y>.6)c.tur='kick';}
  al(q=>q.x+q.y*.4,'hihat');al(q=>-q.x+q.y*.2,'ride');
  al(q=>Math.hypot(q.x-.45,q.y-.35),'tom1');al(q=>Math.hypot(q.x-.65,q.y-.45),'tom2');al(q=>q.y+q.x*.3,'crash1');al(q=>q.y-q.x*.3,'crash2');al(q=>q.y,'cowbell');
  return p.filter(q=>q.tur);
}
// ---- hizalama: kose + BRIEF + RANSAC benzerlik
let CIFT=null;
function kose(g,w,h){
  const b=blur(Float32Array.from(g),w,h,2),n=w*h,xx=new Float32Array(n),yy=new Float32Array(n),xy=new Float32Array(n);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,a=b[i+1]-b[i-1],c=b[i+w]-b[i-w];xx[i]=a*a;yy[i]=c*c;xy[i]=a*c;}
  const A=blur(xx,w,h,2),B=blur(yy,w,h,2),C=blur(xy,w,h,2),R=new Float32Array(n);
  for(let i=0;i<n;i++){const t=A[i]+B[i];R[i]=t/2-Math.sqrt((A[i]-B[i])**2/4+C[i]**2);}
  const K=[];const m=14;
  for(let y=m;y<h-m;y++)for(let x=m;x<w-m;x++){const i=y*w+x,v=R[i];if(v<4)continue;let ok=1;for(let a=-3;a<=3&&ok;a++)for(let c=-3;c<=3;c++)if(R[i+a*w+c]>v){ok=0;break;}if(ok)K.push([v,x,y]);}
  K.sort((a,c)=>c[0]-a[0]);
  if(!CIFT){let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const q=()=>Math.round((r()+r()+r()-1.5)*16);CIFT=Array.from({length:256},()=>[q(),q(),q(),q()].map(v=>Math.max(-13,Math.min(13,v))));}
  return K.slice(0,450).map(([,x,y])=>{const d=new Uint32Array(8);CIFT.forEach(([a,c,e,f],k)=>{if(b[(y+c)*w+x+a]<b[(y+f)*w+x+e])d[k>>5]|=1<<(k&31);});return {x,y,d};});
}
const pop=v=>{v-=(v>>>1)&0x55555555;v=(v&0x33333333)+((v>>>2)&0x33333333);return(((v+(v>>>4))&0xF0F0F0F)*0x1010101)>>>24;};
function hizala(g0,g1,w,h){ // g0'daki nokta -> g1'deki nokta donusumu
  const A=kose(g0,w,h),B=kose(g1,w,h),M=[];
  for(const a of A){let b1=999,b2=999,bb;for(const b of B){let s=0;for(let k=0;k<8;k++)s+=pop(a.d[k]^b.d[k]);if(s<b1){b2=b1;b1=s;bb=b;}else if(s<b2)b2=s;}
    if(b1<62&&b1<b2*.8)M.push([a.x,a.y,bb.x,bb.y]);}
  if(M.length<10)return null;
  const fit=L=>{let mx=0,my=0,nx=0,ny=0;for(const m of L){mx+=m[0];my+=m[1];nx+=m[2];ny+=m[3];}const n=L.length;mx/=n;my/=n;nx/=n;ny/=n;let a=0,b=0,d=0;
    for(const m of L){const x=m[0]-mx,y=m[1]-my,u=m[2]-nx,v=m[3]-ny;a+=x*u+y*v;b+=x*v-y*u;d+=x*x+y*y;}if(d<1)return null;a/=d;b/=d;return {a,b,tx:nx-a*mx+b*my,ty:ny-b*mx-a*my};};
  const inl=T=>M.filter(m=>Math.hypot(T.a*m[0]-T.b*m[1]+T.tx-m[2],T.b*m[0]+T.a*m[1]+T.ty-m[3])<3.5);
  let best=[];for(let i=0;i<800;i++){const p=M[Math.random()*M.length|0],q=M[Math.random()*M.length|0];if(Math.hypot(p[0]-q[0],p[1]-q[1])<25)continue;const T=fit([p,q]);if(!T)continue;const s=Math.hypot(T.a,T.b);if(s<.5||s>2)continue;const L=inl(T);if(L.length>best.length)best=L;}
  if(best.length<9||best.length<M.length*.2)return null;
  const T=fit(inl(fit(best)));return {...T,w,h,olcek:Math.hypot(T.a,T.b),eslesme:best.length,uygula:(x,y)=>[(T.a*x*w-T.b*y*h+T.tx)/w,(T.b*x*w+T.a*y*h+T.ty)/h]};
}
root.Goruntu={yuzeyler,dagit,hizala};if(typeof module!=='undefined')module.exports=root.Goruntu;
})(typeof window!=='undefined'?window:globalThis);

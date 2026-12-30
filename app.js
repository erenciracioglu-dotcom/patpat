'use strict';
const $=i=>document.getElementById(i);
const T={kick:['Kick','#e2674a'],snare:['Trampet','#f0b23e'],hihat:['Hi-hat','#f3e6cd'],openhat:['Açık hi-hat','#d9c79c'],tom1:['Tom','#6fc0a8'],tom2:['Alt tom','#5b9bd0'],ride:['Ride','#d98bb0'],crash1:['Crash 1','#f58f3c'],crash2:['Crash 2','#b7d063'],cowbell:['Çan','#c4a1e8'],clap:['Alkış','#f2a7a0']};
const SIRA=['snare','hihat','kick','tom1','tom2','crash1','ride','crash2','cowbell','clap','openhat'];
const W=192,H=108,N=W*H,OGR=6;
const MOBIL=matchMedia('(pointer:coarse)').matches;if(MOBIL)$('hop').value='1';
const vid=document.createElement('video');vid.muted=true;vid.playsInline=true;
const kc=document.createElement('canvas');kc.width=W;kc.height=H;const kx=kc.getContext('2d',{willReadFrequently:true});
const cv=$('cv'),cx=cv.getContext('2d'),sr=$('serit'),sx=sr.getContext('2d');
const algi=new Algi(W,H),fz=new Fuzyon(algi),ses=new Ses(),gri=new Uint8Array(N);
let pads=[],no=1,mod='kur',sec=null,akis=null,say=0,vur=[],parca=[],ref0=null,ogr=null,otoAlan=null,otoBekle=false,sonKare=0,fps=0;
let R={x:0,y:0,w:1,h:1};
const mesaj=(m,s=3500)=>{const e=$('msj');e.textContent=m;e.style.display=m?'block':'none';clearTimeout(mesaj.t);if(m&&s)mesaj.t=setTimeout(()=>e.style.display='none',s);};
const kur=()=>{pads.forEach(p=>p.kick=p.tur==='kick');algi.setPads(pads);fz.pads(pads);listele();};
function yeniPad(x,y,tur,rx=.065,ry=.085){tur=tur||SIRA.find(t=>!pads.some(p=>p.tur===t))||'snare';const p={id:no++,x,y,rx,ry,tur,ref:null,ses:null,isik:0};pads.push(p);return p;}
function listele(){const l=$('liste');l.innerHTML='';pads.forEach((p,i)=>{const d=document.createElement('div');d.className=p===sec?'sec':'';d.innerHTML=`<b style="background:${T[p.tur][1]}"></b>${T[p.tur][0]}<span>${p.ref&&p.yer?'öğrenildi':'tuş '+(i<9?i+1:'-')}</span>`;d.onclick=()=>{sec=p;ses.cal(p.tur,.8);p.isik=1;listele();};l.append(d);});}
// ---- kamera
async function ac(id,camOnly){
  if(!navigator.mediaDevices)throw new Error('Bu tarayıcı kameraya izin vermiyor, sayfayı Chrome ya da Safari ile aç');
  if(akis)akis.getTracks().forEach(t=>{if(!camOnly||t.kind==='video')t.stop();});
  const v={width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}};if(id)v.deviceId={exact:id};else if(MOBIL)v.facingMode={ideal:'environment'};
  const st=await navigator.mediaDevices.getUserMedia({video:v});akis=st;vid.srcObject=st;await vid.play();algi.prev=null;
}
async function mik(){if(ses.ms)ses.ms.getTracks().forEach(t=>t.stop());if(ses.src)ses.src.disconnect();
  ses.ms=await navigator.mediaDevices.getUserMedia({audio:{...($('micr').value?{deviceId:{exact:$('micr').value}}:{}),echoCancellation:$('hop').value==='1',noiseSuppression:false,autoGainControl:false}});await ses.mik(ses.ms);esik();}
$('ac').onclick=async()=>{const b=$('ac');b.disabled=true;
  try{await ses.ac();ses.yukle(ses.kit,k=>{if(!k)mesaj('Davul sesleri üretilemedi, basit seslerle devam.');});await ac();}catch(e){b.disabled=false;mesaj(e.name==='NotAllowedError'?'Kamera izni verilmedi. Adres çubuğundaki kamera simgesinden izin ver, sonra yeniden dene.':'Kamera açılamadı: '+e.message+'. Başka bir program kullanıyor olabilir.',0);return;}
  try{await mik();}catch(e){$('tet').value='kam';mesaj('Mikrofon açılamadı, yalnız kamerayla devam ediyorum.',6000);}
  $('kapi').remove();const hd=await navigator.mediaDevices.enumerateDevices(),d=hd.filter(x=>x.kind==='videoinput');$('micr').innerHTML='';hd.filter(x=>x.kind==='audioinput').forEach((x,i)=>$('micr').append(new Option(x.label||'Mikrofon '+(i+1),x.deviceId)));$('kam').innerHTML='';d.forEach((x,i)=>$('kam').append(new Option(x.label||'Kamera '+(i+1),x.deviceId)));
  if(MOBIL&&navigator.wakeLock)navigator.wakeLock.request('screen').catch(()=>{});
  const c=akis.getVideoTracks()[0].getSettings().deviceId;if(c)$('kam').value=c;kareDongu();requestAnimationFrame(ciz);modSec('kur');};
$('kam').onchange=()=>ac($('kam').value,true).catch(e=>mesaj('Bu kamera açılamadı: '+e.message));
$('hop').onchange=$('micr').onchange=()=>mik().catch(e=>mesaj('Mikrofon açılamadı: '+e.message));
function kareDongu(){const f=()=>{try{kare(performance.now());}finally{sonra();}};const sonra=()=>vid.requestVideoFrameCallback?vid.requestVideoFrameCallback(f):setTimeout(f,16);sonra();}
function kare(t){if(vid.readyState<2)return;kx.drawImage(vid,0,0,W,H);const d=kx.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)gri[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;
  if(sonKare)fps+=(1000/Math.max(4,t-sonKare)-fps)*.05;sonKare=t;algi.frame(gri,t);if(mod==='ogret')ogrKare(t);kararVer(t);}
// ---- tetikleme
// Karar algi.js/Fuzyon'da: ses VE goruntu birlikte
ses.onlv=(v,nz)=>{ses.nz=nz;$('mik').firstChild.style.transform=`scaleX(${Math.min(1,Math.pow(v,.4))})`;esikCiz();};
ses.onvur=m=>{if($('tet').value==='kam')return;const once=Math.max(0,(ses.ctx.currentTime-m.t)*1000),o={t:performance.now()-once,pk:m.pk,snr:m.snr,b:m.b,v:.6};
  sesT=performance.now();if(mod==='ogret'){if(ogr&&!ogr.bos&&!ogr.bekle)ogr.bekle=o;return;}if(mod!=='cal')return;
  fz.olay(o);setTimeout(()=>kararVer(performance.now()),Math.max(0,fz.bek-once)+1);};
let sesT=0;
function siddet(p,pk){const r=p.pk?pk/p.pk:Math.min(2,pk/((ses.nz||.003)*40));return Math.max(.3,Math.min(1,.62+.32*Math.log2(Math.max(.2,r))));}
function kararVer(t){if(mod!=='cal'||!pads.length)return;fz.hep=$('tet').value==='kam';const K=fz.kuyruk.slice();
  for(const c of fz.isle(t)){const o=K.length&&c.neden==='ikisi'?K.reduce((a,b)=>b.pk>a.pk?b:a):null;calPad(c.p,o?siddet(c.p,o.pk):.75);}}
const NOT={ikisi:'Ses ve vuruş birlikte: çaldım.',goruntu:'Vuruşu gördüm: çaldım.',hareketsiz:'Ses duydum ama vuruş görmedim: çalmadım.',zayif:'Vuruş gördüm ama ses çok zayıf: çalmadım.'};
setInterval(()=>{if(mod!=='cal'&&mod!=='ogret')return;const t=performance.now();$('l-ses').className=t-sesT<180?'yan':'';$('l-gor').className=algi.hist.length&&algi.hareket()>N*.02?'yan':'';
  if(mod==='cal'){const n=fz.sonNot;$('karar').textContent=n?NOT[n.n]:'Vuruş bekliyorum.';const c={};fz.iz.forEach(q=>c[q.n]=(c[q.n]||0)+1);$('sayac').textContent=`Çalınan ${(c.ikisi||0)+(c.goruntu||0)}, vuruş görülmediği için elenen ${c.hareketsiz||0}, sesi zayıf kalan ${c.zayif||0}`;}},80);
function calPad(p,v){if(!p)return;ses.cal(p.tur,v,$('hop').value==='1'?5:0);p.isik=1;p.v=v;say++;$('say').firstChild.nodeValue=say;const t=performance.now();vur.push({t,tur:p.tur,v});if(vur.length>300)vur.shift();
  for(let i=0;i<9;i++){const a=Math.random()*6.283,h=.6+Math.random()*1.4;parca.push({p,a,h,t,u:Math.random()});}if(parca.length>250)parca.splice(0,parca.length-250);}
// ---- ogretme
function ogrBasla(){const s=pads.slice();if(!s.length){mesaj('Önce 1. adımda en az iki davul yerleştir.');return;}pads.forEach(p=>{['ref','ses','mags','pks','yers','yer','bos','pk','mag','esik','sagir'].forEach(k=>p[k]=null);});kur();ogr={s,i:0,n:0};ogrYaz();}
function ogrYaz(){const o=ogr;$('oatla').hidden=!o;$('obas').textContent=o?'Baştan başla':'Başlat';
  if(!o){$('ob').textContent='Vurarak öğret';$('oy').textContent=`Her davula ${OGR} kez vuracaksın. Program elinin o vuruştaki izini ve sesini öğrenir. İsabet için en etkili adım bu.`;return;}
  if(o.bos){$('ob').textContent='Son adım: vurmadan kıpırdan';return;}
  const p=o.s[o.i];$('ob').textContent=T[p.tur][0];$('oy').textContent=`İşaretli yere ${OGR-o.n} kez daha vur. Çalarken nasıl vuracaksan öyle, aralarda yarım saniye bekle.`;}
const BOSSN=7000;
function bosKare(t){const b=ogr.bos,g=t-b.t;if(g<0){$('oy').textContent='Şimdi VURMA. Hazırlan…';return;}
  if(g<BOSSN){pads.forEach((p,i)=>b.k[i]&&b.k[i].push(algi.yerel(i)));$('oy').textContent=`Vurmadan kıpırdan: elini setin üstünde gezdir, konuş, oturuşunu değiştir. ${Math.ceil((BOSSN-g)/1000)} sn`;return;}
  pads.forEach((p,i)=>{const k=(b.k[i]||[]).sort((x,y)=>x-y);p.bos=k.length?k[k.length*.92|0]:0;});ogrBitti();}
function ogrBitti(){ogr=null;kur();ogrYaz();const sg=pads.filter(p=>p.sagir).map(p=>T[p.tur][0]);mesaj(sg.length?'Öğrendim. Mikrofon şunları duymuyor, onları görüntüyle çalacağım: '+sg.join(', '):'Öğrendim. Çalabilirsin!',7000);modSec('cal');}
function ogrKare(t){if(!ogr)return;if(ogr.bos){bosKare(t);return;}const p=ogr.s[ogr.i],i=pads.indexOf(p);if(i<0)return;ogr.bas??=t;if(t<(ogr.t||0)){ogr.bekle=null;return;}
  const o=ogr.bekle,e=algi.yerel(i);
  if(o){const y=t-o.t;if(y<fz.bek)return;if(e>2.2){ogr.bekle=null;ogrAl(p,o,t);}else if(y>fz.sabir){ogr.bekle=null;$('oy').textContent='Ses duydum ama işaretli yerde hareket görmedim, saymadım. İşaretin yeri doğru mu? Kaldı: '+(OGR-ogr.n);}return;}
  // mikrofon bu davulu hic duymuyorsa goruntuyle ogren
  if(!(p.pks&&p.pks.length)&&t-ogr.bas>4000){const h=algi.hist;if(h.length>3){const a=h[h.length-1].e[i],b=h[h.length-2].e[i],c=h[h.length-3].e[i];if(b>5&&b>a&&b>=c)ogrAl(p,null,t);}}}
function ogrAl(p,o,t){ogr.t=t+260;(p.ref??=[]).push(algi.sig());(p.mags??=[]).push(algi.hareket());(p.yers??=[]).push(algi.yerel(pads.indexOf(p)));p.pks??=[];if(o){p.pks.push(o.pk);(p.ses??=[]).push(Fuzyon.birim(o.b));}
  ses.cal(p.tur,.75,$('hop').value==='1'?5:0);p.isik=1;p.v=.75;if(++ogr.n>=OGR)ogrIleri();else ogrYaz();}
function ogrIleri(){const p=ogr.s[ogr.i];if(p.ref&&p.ref.length<3){p.ref=null;p.yer=0;}Fuzyon.ozet(p);
  ogr.bas=null;ogr.bekle=null;ogr.n=0;ogr.t=performance.now()+700;if(++ogr.i>=ogr.s.length){if(!ogr.s.some(p=>p.ref)){ogr=null;ogrYaz();mesaj('Hiç vuruş öğretilmedi.');return;}ogr.bos={t:performance.now()+1500,k:ogr.s.map(()=>[])};kur();ogrYaz();}else{listele();ogrYaz();}}
$('obas').onclick=ogrBasla;$('oatla').onclick=()=>{if(!ogr)return;if(ogr.bos)ogrBitti();else ogrIleri();};
// ---- mod
function modSec(m){if(m==='cal'&&pads.length&&!pads.some(p=>p.ref)){mesaj('Önce vurarak öğret; öğretilmemiş davul vuruşla çalmaz.',5000);m='ogret';}if(m!=='kur')kur();if(m!=='ogret')ogr=null;mod=m;otoBekle=false;$('menu').style.display='none';if(m!=='kur')sec=null;document.querySelectorAll('#adim button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a===m));
  for(const k of ['kur','ogret','cal'])$('p-'+k).hidden=k!==m;$('p-karar').hidden=m!=='cal';$('canli').hidden=m==='kur';ogrYaz();$('cy').textContent=(pads.some(p=>!p.ref)?'Öğretilmemiş davullar yalnız tuşla ve tıklayınca çalar. ':'Vur, çalsın. ')+'Boşluk tuşu kick, 1-9 davulları çalar.';if(m==='cal'){fz.kuyruk=[];fz.iz=[];fz.sonNot=null;say=0;$('say').firstChild.nodeValue=0;}listele();}
document.querySelectorAll('#adim button').forEach(b=>b.onclick=()=>modSec(b.dataset.a));
// ---- kurulum etkilesimi
const ayna=()=>$('ayna').checked;
const konum=e=>{const b=cv.getBoundingClientRect();let x=(e.clientX-b.left-R.x)/R.w,y=(e.clientY-b.top-R.y)/R.h;if(ayna())x=1-x;return [x,y];};
const tutamac=p=>[p.x+p.rx*.71,p.y+p.ry*.71];let sur=null;
cv.onpointerdown=e=>{const [x,y]=konum(e);if(mod!=='kur'){const p=pads.find(p=>((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1);if(p&&mod==='cal')calPad(p,.85);return;}
  cv.setPointerCapture(e.pointerId);if(otoBekle){otoAlan={x0:x,y0:y,x1:x,y1:y};sur={oto:1};return;}
  if(sec){const [a,b]=tutamac(sec);if(Math.hypot((x-a)*R.w,(y-b)*R.h)<16){sur={p:sec,boy:1};return;}}
  let p=pads.slice().reverse().find(p=>((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<1);if(!p&&x>0&&x<1&&y>0&&y<1){if(sec){sec=null;menu();listele();return;}p=yeniPad(x,y);ses.cal(p.tur,.7);p.isik=1;}
  sec=p||null;if(p)sur={p,dx:p.x-x,dy:p.y-y};menu();kur();};
cv.onpointermove=e=>{if(!sur)return;const [x,y]=konum(e);if(sur.oto){otoAlan.x1=x;otoAlan.y1=y;return;}const p=sur.p;p.oynadi=1;if(sur.boy){p.rx=Math.max(.02,Math.min(.3,(x-p.x)/.71));p.ry=Math.max(.025,Math.min(.35,(y-p.y)/.71));}else{p.x=Math.max(0,Math.min(1,x+sur.dx));p.y=Math.max(0,Math.min(1,y+sur.dy));}menu();};
cv.onpointerup=()=>{if(!sur)return;if(sur.oto){otoYap();}sur=null;kur();};
function menu(){const m=$('menu');if(!sec||mod!=='kur'){m.style.display='none';return;}m.style.display='flex';$('tur').value=sec.tur;const px=R.x+(ayna()?1-sec.x:sec.x)*R.w,b=cv.getBoundingClientRect();let py=R.y+(sec.y+sec.ry)*R.h+16;if(py>b.height-60)py=R.y+(sec.y-sec.ry)*R.h-66;m.style.left=Math.max(6,Math.min(b.width-210,px-90))+'px';m.style.top=Math.max(6,py)+'px';}
for(const k in T)$('tur').append(new Option(T[k][0],k));$('tur').onchange=()=>{sec.tur=$('tur').value;ses.cal(sec.tur,.8);kur();};$('sil').onclick=()=>{pads=pads.filter(p=>p!==sec);sec=null;menu();kur();};
$('tem').onclick=()=>{pads=[];sec=null;menu();kur();};
$('oto').onclick=()=>{otoBekle=true;sec=null;menu();mesaj('Vuracağın alanı '+(MOBIL?'parmağınla':'fareyle')+' çerçevele.',0);};
function otoYap(){otoBekle=false;const a=otoAlan;otoAlan=null;let al={x0:Math.min(a.x0,a.x1),x1:Math.max(a.x0,a.x1),y0:Math.min(a.y0,a.y1),y1:Math.max(a.y0,a.y1)};if(al.x1-al.x0<.08||al.y1-al.y0<.08)al=null;
  kx.drawImage(vid,0,0,W,H);const y=Goruntu.dagit(Goruntu.yuzeyler(kx.getImageData(0,0,W,H).data,W,H,8,al));if(y.length<2){mesaj('Bu alanda yeterli yüzey bulamadım. Daha geniş çerçevele ya da tıklayarak ekle.');return;}
  pads=[];y.forEach(q=>yeniPad(q.x,q.y,q.tur,q.rx,q.ry));kur();mesaj(y.length+' davul yerleştirdim. Beğenmediğini sürükle ya da tıklayıp değiştir.');}
// ---- hizalama ve kayitli setler
const HW=320,HH=180,hc=document.createElement('canvas');hc.width=HW;hc.height=HH;const hx=hc.getContext('2d',{willReadFrequently:true});
function griAl(){hx.drawImage(vid,0,0,HW,HH);const d=hx.getImageData(0,0,HW,HH).data,g=new Uint8Array(HW*HH);for(let i=0;i<g.length;i++)g[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;return g;}
function hizala(){if(!ref0){mesaj('Önce bir set sakla; hizalama o andaki görüntüyle kıyaslıyor.');return;}const y=griAl(),r=Goruntu.hizala(ref0,y,HW,HH);
  if(!r){mesaj('Görüntü çok değişmiş, hizalayamadım. Davulları elle taşı ya da yeniden kur.',6000);return;}
  let k=0;for(const p of pads){const [a,b]=r.uygula(p.x,p.y);k=Math.max(k,Math.hypot(a-p.x,b-p.y));p.x=a;p.y=b;p.rx*=r.olcek;p.ry*=r.olcek;}
  ref0=y;const cok=k>.035;if(cok)pads.forEach(p=>{p.ref=null;p.ses=null;p.esik=0;p.sagir=false;p.pk=0;});kur();mesaj(k<.004?'Kamera zaten aynı yerde.':cok?'Set yeni görüntüye oturdu. Açı değiştiği için 2. adımda yeniden öğret.':'Set hizalandı, öğrettiklerin geçerli.',6000);}
$('hiz').onclick=hizala;
const DEP='patpat.setler',oku=()=>{try{return JSON.parse(localStorage.getItem(DEP))||{};}catch(e){return {};}};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);},ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const setler=()=>{const s=$('set'),o=oku();s.innerHTML='';Object.keys(o).forEach(k=>s.append(new Option(k,k)));if(!s.length)s.append(new Option('Henüz yok',''));};
$('skay').onclick=()=>{if(!pads.length||!akis){mesaj('Saklanacak davul yok.');return;}const ad=$('sad').value.trim()||'Salon',o=oku();ref0=griAl();
  o[ad]={s:3,g:b64(ref0),p:pads.map(p=>({x:p.x,y:p.y,rx:p.rx,ry:p.ry,tur:p.tur,esik:p.esik,mag:p.mag,pk:p.pk,yer:p.yer,bos:p.bos,sagir:p.sagir,ses:p.ses,ref:p.ref&&p.ref.map(r=>{const m=Math.max(...r)||1;return [m,b64(Uint8Array.from(r,v=>v/m*255))];})}))};
  try{localStorage.setItem(DEP,JSON.stringify(o));setler();$('set').value=ad;mesaj('“'+ad+'” saklandı.');}catch(e){mesaj('Saklanamadı: yer kalmadı. Eski bir seti sil.');}};
$('syuk').onclick=()=>{const s=oku()[$('set').value];if(!s||!akis)return;pads=s.p.map(p=>({...p,id:no++,isik:0,ses:s.s===3?p.ses:null,ref:s.s===3&&p.ref&&p.ref.map(([m,b])=>Float32Array.from(ub(b),v=>v/255*m))}));ref0=ub(s.g);sec=null;menu();kur();hizala();if(s.s!==3)mesaj('Bu set eski sürümden. 2. adımda yeniden öğret.',7000);};
$('ssil').onclick=()=>{const o=oku(),k=$('set').value;if(o[k]&&confirm('“'+k+'” silinsin mi?')){delete o[k];localStorage.setItem(DEP,JSON.stringify(o));setler();}};setler();
// ---- ayarlar
function esik(){fz.hassas=Math.pow(2,(50-$('esik').value)/22);ses.w&&ses.w.port.postMessage({thr:.0015/Math.min(1.5,fz.hassas)});esikCiz();}
function esikCiz(){const k=pads.filter(p=>p.pk).map(p=>p.pk*.35/fz.hassas),v=k.length?Math.min(...k):(ses.nz||.003)*7/fz.hassas;$('mik').lastChild.style.left=Math.min(99,Math.pow(v,.4)*100)+'%';}$('esik').oninput=esik;esik();
$('bek').oninput=()=>{fz.bek=+$('bek').value;$('bekv').textContent=$('bek').value+' ms bekler';};$('bek').oninput();$('kit').onchange=()=>{ses.kit=$('kit').value;ses.cal('snare',.8);};$('vol').oninput=()=>ses.ana&&(ses.ana.gain.value=$('vol').value/100);
if(!document.documentElement.requestFullscreen)$('tam').hidden=true;
$('tam').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
let rec=null;$('kay').onclick=()=>{if(rec){rec.stop();return;}if(!akis)return;const s=cv.captureStream(60);s.addTrack(ses.kayit.stream.getAudioTracks()[0]);const c=[],tip=['video/webm;codecs=vp9,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));if(!tip){mesaj('Bu tarayıcı video kaydını desteklemiyor.');return;}rec=new MediaRecorder(s,{mimeType:tip,videoBitsPerSecond:9e6});rec.ondataavailable=e=>c.push(e.data);
  rec.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(c,{type:tip.split(';')[0]}));a.download='patpat.'+(tip.includes('mp4')?'mp4':'webm');a.click();rec=null;$('kay').textContent='Kaydet (video)';mesaj('Video İndirilenler klasörüne kaydedildi.');};rec.start(500);$('kay').textContent='Kaydı bitir';};
addEventListener('keydown',e=>{if(e.repeat||/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return;let p;if(e.code==='Space'){e.preventDefault();if(document.activeElement)document.activeElement.blur();p=pads.find(p=>p.tur==='kick');if(!p){ses.cal('kick',.9);return;}}else if(/^[1-9]$/.test(e.key))p=pads[e.key-1];else if(e.key==='Delete'&&sec)$('sil').click();if(p){if(mod==='cal')calPad(p,.85);else{ses.cal(p.tur,.85);p.isik=1;}}});
// ---- cizim
function ciz(){requestAnimationFrame(ciz);const o=Math.min(2,devicePixelRatio||1),b=cv.getBoundingClientRect();const cw=b.width*o|0,ch=b.height*o|0;if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch;}
  cx.setTransform(o,0,0,o,0,0);const VW=vid.videoWidth||16,VH=vid.videoHeight||9,s=Math.min(b.width/VW,b.height/VH);R={w:VW*s,h:VH*s};R.x=(b.width-R.w)/2;R.y=(b.height-R.h)/2;
  cx.fillStyle='#141f1b';cx.fillRect(0,0,b.width,b.height);cx.save();if(ayna()){cx.translate(R.x*2+R.w,0);cx.scale(-1,1);}cx.drawImage(vid,R.x,R.y,R.w,R.h);cx.restore();cx.fillStyle='rgba(24,38,33,.34)';cx.fillRect(R.x,R.y,R.w,R.h);
  const t=performance.now(),px=p=>R.x+(ayna()?1-p.x:p.x)*R.w,py=p=>R.y+p.y*R.h,og=ogr&&!ogr.bos&&ogr.s[ogr.i];
  for(const p of pads){const [ad,r]=T[p.tur],X=px(p),Y=py(p),A=p.rx*R.w,B=p.ry*R.h,i=p.isik;p.isik*=.86;const sol=ogr&&p!==og;cx.globalAlpha=sol?.25:1;const g=1+i*.12;
    cx.beginPath();cx.ellipse(X,Y,A*g,B*g,0,0,7);cx.fillStyle=r;cx.globalAlpha=(sol?.05:.16)+i*.6;cx.fill();cx.globalAlpha=sol?.25:1;
    // teyel dikisi
    cx.lineCap='round';cx.strokeStyle='rgba(15,25,21,.75)';cx.lineWidth=7;cx.stroke();cx.setLineDash([11,8]);cx.strokeStyle=r;cx.lineWidth=3.5+i*3;cx.stroke();
    cx.beginPath();cx.ellipse(X,Y,A*.72*g,B*.72*g,0,0,7);cx.setLineDash([3,7]);cx.lineWidth=1.6;cx.stroke();cx.setLineDash([]);
    if(p===sec){const [a,c]=tutamac(p),hx=R.x+(ayna()?1-a:a)*R.w,hy=R.y+c*R.h;cx.beginPath();cx.arc(hx,hy,8,0,7);cx.fillStyle='#f3e6cd';cx.fill();}
    if(p===og)for(let k=0;k<OGR;k++){const a=-1.57+k*6.283/OGR;cx.beginPath();cx.arc(X+Math.cos(a)*(A+18),Y+Math.sin(a)*(B+18),6,0,7);cx.fillStyle=k<ogr.n?r:'#141f1b';cx.fill();cx.lineWidth=2;cx.strokeStyle=r;cx.stroke();}
    cx.font='700 14px "Trebuchet MS",sans-serif';const w=cx.measureText(ad).width+16;cx.fillStyle=i>.3?r:'rgba(20,31,27,.88)';cx.beginPath();cx.roundRect(X-w/2,Y-12,w,24,6);cx.fill();cx.fillStyle=i>.3?'#141f1b':r;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(ad,X,Y+.5);cx.globalAlpha=1;}
  parca=parca.filter(q=>t-q.t<480);for(const q of parca){const k=(t-q.t)/480,e=1-(1-k)**2,A=q.p.rx*R.w,B=q.p.ry*R.h,d=1+e*q.h*.7,l=.12+.1*q.u;cx.globalAlpha=1-k;cx.strokeStyle=T[q.p.tur][1];cx.lineWidth=3;cx.beginPath();cx.moveTo(px(q.p)+Math.cos(q.a)*A*d,py(q.p)+Math.sin(q.a)*B*d);cx.lineTo(px(q.p)+Math.cos(q.a+.15)*A*(d+l),py(q.p)+Math.sin(q.a+.15)*B*(d+l));cx.stroke();}cx.globalAlpha=1;
  if(otoAlan){cx.setLineDash([12,8]);cx.strokeStyle='#f0b23e';cx.lineWidth=3;const m=x=>R.x+(ayna()?1-x:x)*R.w;cx.strokeRect(m(otoAlan.x0),R.y+otoAlan.y0*R.h,m(otoAlan.x1)-m(otoAlan.x0),(otoAlan.y1-otoAlan.y0)*R.h);cx.setLineDash([]);}
  seritCiz(t,o);}
function seritCiz(t,o){const b=sr.getBoundingClientRect();if(sr.width!==(b.width*o|0)){sr.width=b.width*o;sr.height=b.height*o;}sx.setTransform(o,0,0,o,0,0);sx.clearRect(0,0,b.width,b.height);
  const L=[...new Set(pads.map(p=>p.tur))],n=Math.max(1,L.length),sh=b.height/n;sx.setLineDash([2,8]);sx.strokeStyle='#48604f';sx.lineWidth=1;L.forEach((_,i)=>{sx.beginPath();sx.moveTo(0,(i+.5)*sh);sx.lineTo(b.width-120,(i+.5)*sh);sx.stroke();});sx.setLineDash([]);
  sx.lineCap='round';for(const v of vur){const x=b.width-124-(t-v.t)/7000*(b.width-124),i=L.indexOf(v.tur);if(x<0||i<0)continue;sx.strokeStyle=T[v.tur][1];sx.lineWidth=2+v.v*3;const h=Math.min(sh,18)*.45*(.4+v.v*.6);sx.beginPath();sx.moveTo(x,(i+.5)*sh-h);sx.lineTo(x,(i+.5)*sh+h);sx.stroke();}
  sx.fillStyle='#a9b5a4';sx.font='12px "Segoe UI",sans-serif';sx.textAlign='right';sx.fillText('kamera '+fps.toFixed(0)+' kare/sn',b.width,24);sx.fillText('ses çıkışı ~'+ses.gecikme().toFixed(0)+' ms',b.width,42);}

// ---- teshis kaydi: ham kamera + mikrofon + kararlar (yalniz bu bilgisayara iner)
$('tes').onclick=()=>{if(!akis||!ses.ms)return;const tip=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),c=[],b=$('tes'),t0=performance.now();b.disabled=true;
  const r=new MediaRecorder(new MediaStream([akis.getVideoTracks()[0],ses.ms.getAudioTracks()[0]]),{mimeType:tip,videoBitsPerSecond:5e6});r.ondataavailable=e=>c.push(e.data);
  const ver=(bl,ad)=>{const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=ad;a.click();};
  r.onstop=()=>{ver(new Blob(c,{type:tip.split(';')[0]}),'patpat-teshis.'+(tip.includes('mp4')?'mp4':'webm'));
    const j={ayna:$('ayna').checked,hop:$('hop').value,tet:$('tet').value,bek:fz.bek,hassas:fz.hassas,siki:fz.siki,fps,nz:ses.nz,cikis:ses.gecikme(),mik:ses.ms.getAudioTracks()[0].getSettings(),kam:akis.getVideoTracks()[0].getSettings(),pads:pads.map(({x,y,rx,ry,tur,esik,mag,pk,yer,bos,sagir})=>({x,y,rx,ry,tur,esik,mag,pk,yer,bos,sagir})),iz:fz.iz.filter(q=>q.t>t0).map(q=>({n:q.n,t:q.t-t0})),vur:vur.filter(q=>q.t>t0).map(q=>({tur:q.tur,t:q.t-t0}))};
    setTimeout(()=>ver(new Blob([JSON.stringify(j)],{type:'application/json'}),'patpat-teshis.json'),600);b.disabled=false;b.textContent='Teşhis kaydı al (20 sn)';mesaj('İki dosya indi: patpat-teshis video ve json.',7000);};
  r.start(500);let k=20;b.textContent='Kaydediyor: 20';const z=setInterval(()=>{b.textContent='Kaydediyor: '+--k;if(k<=0){clearInterval(z);r.stop();}},1000);};

// ---- aynalama ve goruntu sartlari
const ayk=()=>{$('cev').setAttribute('aria-pressed',$('ayna').checked);menu();};
try{$('ayna').checked=localStorage.getItem('patpat.ayna')==='1';}catch(e){}ayk();
$('cev').onclick=()=>{$('ayna').checked=!$('ayna').checked;try{localStorage.setItem('patpat.ayna',$('ayna').checked?'1':'0');}catch(e){}ayk();};
$('siki').oninput=()=>{fz.siki=Math.pow(2,($('siki').value-50)/60);};$('siki').oninput();

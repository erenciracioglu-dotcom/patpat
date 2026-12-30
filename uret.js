importScripts('astra/sesler.js');
onmessage=e=>{const A=self.AstraSesler,{ilk,sr}=e.data;
  for(const k of [ilk,...A.KITS.filter(x=>x!==ilk)]){for(const v of [1,2,0])for(const s of A.SOUNDS)for(const r of [0,1]){const o=A.render(k,s,v,r,sr);postMessage({ad:`${k}/${s}/${v}/${r}`,L:o.L,R:o.R},[o.L.buffer,o.R.buffer]);}postMessage({bitti:k});}
  close();};

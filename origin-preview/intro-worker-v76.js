importScripts('./intro-particles-v76.js');
let engine;self.onmessage=async({data:m})=>{try{
 if(m.type==='init'){engine=createIntroParticles(m.canvas,phase=>self.postMessage({phase}),m.reduced);engine.resize(m.w,m.h,m.dpr);self.postMessage({phase:'started'});
  let img,official=true;try{const r=await fetch(m.logo);if(!r.ok)throw Error('Original logo HTTP '+r.status);img=await createImageBitmap(await r.blob());}catch{official=false;const r=await fetch(m.backupLogo);if(!r.ok)throw Error('Logo unavailable');img=await createImageBitmap(await r.blob());}
  engine.sample(img,official);img.close?.();self.postMessage({phase:'source',official});
 }else if(m.type==='resize')engine?.resize(m.w,m.h,m.dpr);else if(m.type==='progress')engine?.progress(m.p);else if(m.type==='finish')engine?.finish();else if(m.type==='stop')engine?.stop();
}catch(e){self.postMessage({phase:'error',message:String(e)});}};

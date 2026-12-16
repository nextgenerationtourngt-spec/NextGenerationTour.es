/* V60: restore V41 particle paths and palette; keep them visible throughout loading. */
function createIntroParticles(canvas, notify, reduced=false){
 const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:true}); if(!ctx)throw Error('Canvas 2D unavailable');
 const clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 let seed=8321;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 let w=1,h=1,dpr=1,logo=null,failed=false,ready=false,done=false,progress=0,q=0,started=0,last=0,fullAt=null,exitAt=null,finishAt=null,finishQ=0,clock=0,reportedAt=-1000,reportedLogo=false;
 let buckets=Array.from({length:24},()=>[]), palette=[];
 const stars=Array.from({length:160},(_,i)=>({a:rand()*6.283,r:.12+rand()*.88,s:.08+rand()*.24,y:.35+rand()*.45,z:1.15+rand()*1.55,k:i%3}));
 const colors=['#93dded','#bd8de2','#efd29b'];
 const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame.bind(globalThis):fn=>setTimeout(()=>fn(performance.now()),16);
 function resize(width,height,ratio){w=width;h=height;dpr=Math.min(ratio,w<850?.85:1,Math.sqrt(950000/Math.max(1,w*h)));canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
 function sample(img){logo=img;const sw=w<850?160:230,sh=Math.round(sw*img.height/img.width);const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(sw,sh):Object.assign(document.createElement('canvas'),{width:sw,height:sh});const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,sw,sh);const d=g.getImageData(0,0,sw,sh).data;let candidates=[];
  for(let y=0;y<sh;y+=2)for(let x=0;x<sw;x+=2){const i=(y*sw+x)*4;if(d[i+3]<95)continue;const r=d[i],gg=d[i+1],b=d[i+2];const k=(b>r*1.18?0:r>b*1.2&&gg>r*.62?1:2)*8+Math.min(7,Math.floor(Math.max(r,gg,b)/32));candidates.push({x:(x+.5)/sw,y:(y+.5)/sh,k});}
  const limit=w<850?480:1050;for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]];}
  const hues=[[65,177,255],[255,197,105],[198,92,236]];palette=Array.from({length:24},(_,k)=>{const rgb=hues[Math.floor(k/8)],f=.70+.30*(k%8)/7;return `rgb(${rgb.map(c=>Math.round(c*f)).join(',')})`;});
  for(const p of candidates.slice(0,limit)){const a=rand()*Math.PI*2,rad=.26+rand()*.52;p.dx=Math.cos(a)*rad;p.dy=Math.sin(a)*rad*.65;p.delay=rand()*.4;p.size=1.2+rand()*1.5;p.wave=rand()*6.28;p.sinWave=Math.sin(p.wave);p.cosWave=Math.cos(p.wave);buckets[p.k].push(p);}
 }
 function frame(now){if(done)return;if(!started)started=now;const dt=Math.min(.075,Math.max(.001,(now-(last||now))/1000));last=now;clock+=dt*1000;now=clock;const t=clock/1000;
  if(logo||failed){if(ready){if(finishAt===null){finishAt=now;finishQ=q;}const dur=reduced?.22:Math.max(1.15,1.75*(1-finishQ));q=finishQ+(1-finishQ)*ease((now-finishAt)/(dur*1000));}else{ // Progress reflects completed stages, with gradual convergence between callbacks, never completes early.
    const goal=Math.min(.91,.16+.50*progress+.25*(1-Math.exp(-t/12)));q=Math.max(q,q+(goal-q)*(1-Math.exp(-dt*1.4)));}}
  if(ready&&q>=.9999&&fullAt===null)fullAt=now;
  if(fullAt!==null&&exitAt===null&&now-fullAt>=(reduced?80:200)){exitAt=now;notify('revealing');}
  const e=exitAt===null?0:clamp((now-exitAt)/(reduced?250:1200)),radius=Math.min(w,h),width=Math.min(w*.78,720,h*1.65),height=width*(logo?.height||332)/(logo?.width||838),lx=(w-width)/2,ly=(h-height)/2;
  ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
  if(!reduced){for(let k=0;k<3;k++){ctx.fillStyle=colors[k];ctx.globalAlpha=(.58+.24*(1-q))*(1-e);ctx.beginPath();for(const s of stars){if(s.k!==k)continue;const a=s.a+t*s.s,rr=radius*s.r*(1-.36*q);const x=w/2+Math.cos(a)*rr,y=h/2+Math.sin(a)*rr*s.y;ctx.rect(x,y,s.z,s.z);}ctx.fill();}}
  ctx.globalCompositeOperation='source-over';const exact=logo&&ready?ease((q-.73)/.27)*(1-ease(e/.38)):0;ctx.globalAlpha=exact;if(logo&&exact>.001)ctx.drawImage(logo,lx,ly,width,height);
  if(!reduced&&logo){ctx.globalCompositeOperation='lighter';const remain=1-ease(e),zoom=1+.10*ease(e),sx=Math.sin(t*2),cx=Math.cos(t*2),sy=Math.sin(t*1.6),cy=Math.cos(t*1.6);
   for(let k=0;k<24;k++){const arr=buckets[k];if(!arr.length)continue;ctx.fillStyle=palette[k];ctx.globalAlpha=e>0?remain*.84:(.75+.25*q)*(1-exact*.75)*Math.max(.55,ease(q/.085));ctx.beginPath();for(const p of arr){const f=ease((q-p.delay)/(1-p.delay)),inv=1-f,drift=ready?inv:Math.max(.30,inv),tx=lx+p.x*width,ty=ly+p.y*height;let x=tx+p.dx*radius*inv+(p.sinWave*cx+p.cosWave*sx)*drift*14,y=ty+p.dy*radius*inv+(p.cosWave*cy-p.sinWave*sy)*drift*11;if(e>0){const a=ease((e-p.delay*.32)/(1-p.delay*.32));x=w/2+(tx-w/2)*zoom+p.dx*radius*a;y=h/2+(ty-h/2)*zoom+p.dy*radius*a;}const sz=p.size*(1+.32*inv)*(1-.45*e);ctx.rect(x-sz*.5,y-sz*.5,sz,sz);}ctx.fill();}}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';if(logo&&!reportedLogo){reportedLogo=true;notify('painted-logo');}if(clock-reportedAt>=400){reportedAt=clock;notify('heartbeat');}if(e>=1){done=true;notify('done');return;}raf(frame);
 }
 raf(frame);return{resize,sample,fail(){failed=true},progress(p){progress=Math.max(progress,clamp(p));},finish(){ready=true;progress=1;}};
}

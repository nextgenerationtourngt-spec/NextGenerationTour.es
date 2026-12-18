/* NGT V76 — an actual spiral galaxy resolves into the official mark. One Canvas 2D, no extra WebGL context. */
function createIntroParticles(canvas,notify,reduced=false){
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas 2D unavailable');
  const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
  let seed=0x2ca6de81;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const gauss=()=>Math.sqrt(-2*Math.log(Math.max(.00001,rand())))*Math.cos(TAU*rand());
  const make=(w,h)=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h});
  let w=1,h=1,dpr=1,logo=null,nebula=null,stars=[],dust=[],targets=[],progress=0,ready=false,done=false,failed=false,clock=0,last=0,finishAt=null,formed=false,formedAt=0,exitSent=false,painted=false,lastDraw=0,frameId=0;
  const colors=['#5b8cff','#93dded','#b181ff','#d776e9','#ffe1a0','#eef5ff'];
  const sprites=colors.map(color=>{const a=make(48,48),g=a.getContext('2d'),r=g.createRadialGradient(24,24,0,24,24,24);r.addColorStop(0,color);r.addColorStop(.11,color);r.addColorStop(.25,color+'85');r.addColorStop(.52,color+'22');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,48,48);return a});
  function armPoint(i,r,spread,phase=0){const theta=i*TAU/3+1.95*Math.log(r+.15)+spread+phase;return [Math.cos(theta)*r,Math.sin(theta)*r*.58];}
  function buildNebula(){
    const a=make(760,440),g=a.getContext('2d'),cx=380,cy=220;
    g.globalCompositeOperation='lighter';
    for(let i=0;i<520;i++){
      const r=.07+Math.pow(rand(),.78)*.93,arm=i%3,spread=gauss()*(.14+.27*r),[x,y]=armPoint(arm,r,spread);
      const xx=cx+x*310,yy=cy+y*290,sz=18+rand()*58*(1-r*.5);
      g.globalAlpha=(.027+rand()*.045)*(1-r*.42);g.drawImage(sprites[(arm===0?i%2:arm===1?2+i%2:i%5)],xx-sz/2,yy-sz/2,sz,sz);
    }
    const core=g.createRadialGradient(cx,cy,0,cx,cy,103);core.addColorStop(0,'rgba(255,218,167,.24)');core.addColorStop(.19,'rgba(192,159,255,.12)');core.addColorStop(.55,'rgba(91,95,220,.045)');core.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=1;g.fillStyle=core;g.fillRect(0,0,760,440);
    return a;
  }
  function resize(width,height,ratio){
    w=Math.max(1,width);h=Math.max(1,height);dpr=Math.min(Math.max(1,ratio||1),1.5,Math.sqrt(3200000/(w*h)));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!nebula)nebula=buildNebula();
    if(!stars.length){stars=Array.from({length:240},(_,i)=>({x:rand(),y:rand(),size:.35+Math.pow(rand(),3)*1.45,phase:rand()*TAU,k:i%6,a:.2+rand()*.65}));
      const n=w<850?800:1500;dust=Array.from({length:n},(_,i)=>({arm:i%3,r:.045+Math.pow(rand(),.77)*.96,spread:gauss()*(.11+rand()*.24),k:i%3===0?i%2:i%3===1?2+i%2:i%5,sz:.45+Math.pow(rand(),2)*1.35,glow:rand()<.13,phase:rand()*TAU,delay:rand()*.28}));
    }
  }
  function sample(img,official=true){
    // The original is a 1536x1024 composition with the mark at its centre. Crop its margins only.
    const sx=official?Math.round(img.width*.185):0,sy=official?Math.round(img.height*.252):0,sw=official?Math.round(img.width*.637):img.width,sh=official?Math.round(img.height*.418):img.height;
    const a=make(sw,sh),g=a.getContext('2d',{willReadFrequently:true});g.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
    const data=g.getImageData(0,0,sw,sh),p=data.data;
    // Preserve RGB from the exact original. Attenuate only its neutral photographic background and feather the crop margins.
    if(official){for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const i=(y*sw+x)*4,hi=Math.max(p[i],p[i+1],p[i+2]),lo=Math.min(p[i],p[i+1],p[i+2]),chroma=hi-lo;const border=ease(Math.min(x/(sw*.075),(sw-1-x)/(sw*.075),y/(sh*.13),(sh-1-y)/(sh*.13)));const keep=Math.max(ease((chroma-9)/47),ease((hi-107)/105));p[i+3]=Math.round(p[i+3]*border*keep);}g.putImageData(data,0,0);}
    logo=a;
    const mw=340,mh=Math.max(1,Math.round(mw*sh/sw)),map=make(mw,mh),m=map.getContext('2d',{willReadFrequently:true});m.drawImage(logo,0,0,mw,mh);const q=m.getImageData(0,0,mw,mh).data, pool=[];
    for(let y=1;y<mh-1;y++)for(let x=1;x<mw-1;x++){const i=(y*mw+x)*4,r=q[i],b=q[i+2],gg=q[i+1],alpha=q[i+3]/255,hi=Math.max(r,gg,b),lo=Math.min(r,gg,b);
      if(alpha<.48||hi<42)continue;
      const edge=Math.abs(q[i+3]-q[i-1])+Math.abs(q[i+3]-q[i+7])+Math.abs(r-q[i-4])+Math.abs(b-q[i+4])+Math.abs(gg-q[i+mw*4]);
      const weight=clamp(.1+(hi-lo)/210+edge/140+(hi>165?.23:0),.1,1);
      if(rand()>weight)continue;
      const k=r>130&&gg>r*.64&&b<gg*.86?4:b>r*1.28?(hi>170?1:0):r>b*.82&&b>gg*1.12?3:hi>205?5:2;
      pool.push({x:(x+.5)/mw-.5,y:(y+.5)/mh-.5,k});
    }
    for(let i=pool.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    const n=Math.min(pool.length,w<850?1450:2500);targets=pool.slice(0,n).map((p,i)=>({...p,arm:i%3,r:.09+Math.pow(rand(),.75)*.91,spread:gauss()*.18,delay:rand()*.31,sz:.42+Math.pow(rand(),2)*1.15,glow:rand()<.17,phase:rand()*TAU}));
    if(targets.length<100)throw Error('Official logo pixel sampling insufficient');
    notify('sampled-logo');
  }
  function draw(now){
    if(done)return;
    const dt=last?Math.min(.085,Math.max(0,(now-last)/1000)):0;last=now;clock+=dt;
    // Idle galaxy at up to 30fps; formation is rendered on every available animation frame.
    if(!ready&&now-lastDraw<31){schedule();return;}lastDraw=now;
    if(ready&&(logo||failed)&&finishAt===null&&clock>=1.1)finishAt=clock;
    const age=finishAt===null?Math.min(1.65,clock*.12+progress*.95):Math.max(0,clock-finishAt)+1.65,form=ease(age/2.25),hold=ready&&age>=2.25,exit=ready&&finishAt!==null?clamp((age-3.22)/.95):0;
    if(hold&&!formed){formed=true;formedAt=clock;notify('formed-logo');}
    if(exit>0&&!exitSent){exitSent=true;notify('revealing');}
    const fade=1-ease(exit),appear=ease(clock/.9),size=Math.min(w*.84,h*1.52,980),lw=Math.min(w*.78,h*1.75,850),lh=logo?lw*logo.height/logo.width:lw*.42;
    const cx=w/2,cy=h*.48,theta=-.29+clock*.085,cos=Math.cos(theta),sin=Math.sin(theta),compress=1-.10*progress;
    ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='source-over';
    for(let k=0;k<6;k++){ctx.fillStyle=colors[k];ctx.globalAlpha=.64*fade;ctx.beginPath();for(const s of stars){if(s.k!==k)continue;const twinkle=.72+.28*Math.sin(clock*.7+s.phase),r=s.size*twinkle;ctx.moveTo(s.x*w+r,s.y*h);ctx.arc(s.x*w,s.y*h,r,0,TAU);}ctx.fill();}
    if(!reduced){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(theta);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=appear*fade*(1-.77*form);ctx.drawImage(nebula,-size*.60,-size*.35,size*1.20,size*.70);ctx.restore();
      const galaxyFade=appear*fade*(1-.93*form);
      // Small round stars with a cached optical glow; no geometry for rings or orbit trails.
      for(let k=0;k<6;k++){ctx.globalCompositeOperation='lighter';ctx.fillStyle=colors[k];ctx.globalAlpha=.60*galaxyFade;ctx.beginPath();for(const p of dust){if(p.k!==k||p.glow)continue;const r=p.r*compress,[ax,ay]=armPoint(p.arm,r,p.spread,clock*.045/(p.r+.35));const x=cx+(ax*cos-ay*sin)*size*.53,y=cy+(ax*sin+ay*cos)*size*.53,rr=p.sz;ctx.moveTo(x+rr,y);ctx.arc(x,y,rr,0,TAU);}ctx.fill();}
      ctx.globalAlpha=galaxyFade*.78;for(const p of dust){if(!p.glow)continue;const [ax,ay]=armPoint(p.arm,p.r*compress,p.spread,clock*.045/(p.r+.35)),x=cx+(ax*cos-ay*sin)*size*.53,y=cy+(ax*sin+ay*cos)*size*.53,s=5+p.sz*5;ctx.drawImage(sprites[p.k],x-s/2,y-s/2,s,s);}
      if(logo){
        const opacity=fade*ease(age/.32)*(1-ease((age-1.75)/.55))*.94;
        for(let k=0;k<6;k++){ctx.fillStyle=colors[k];ctx.globalAlpha=opacity;ctx.beginPath();for(const p of targets){if(p.k!==k||p.glow)continue;const f=ease((age/2.25-p.delay)/(1-p.delay)),[ax,ay]=armPoint(p.arm,p.r*compress*(1-.20*f),p.spread,clock*.045/(p.r+.35)+f*.45),x=mix(cx+(ax*cos-ay*sin)*size*.53,cx+p.x*lw,f),y=mix(cy+(ax*sin+ay*cos)*size*.53,cy+p.y*lh,f),rr=p.sz*(1-.25*f);ctx.moveTo(x+rr,y);ctx.arc(x,y,rr,0,TAU);}ctx.fill();}
        ctx.globalAlpha=opacity*.92;for(const p of targets){if(!p.glow)continue;const f=ease((age/2.25-p.delay)/(1-p.delay)),[ax,ay]=armPoint(p.arm,p.r*compress*(1-.20*f),p.spread,clock*.045/(p.r+.35)+f*.45),x=mix(cx+(ax*cos-ay*sin)*size*.53,cx+p.x*lw,f),y=mix(cy+(ax*sin+ay*cos)*size*.53,cy+p.y*lh,f),s=4+p.sz*3;ctx.drawImage(sprites[p.k],x-s/2,y-s/2,s,s);}
      }
    }
    if(logo){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade*(reduced?1:(ready?ease((age-1.65)/.60):0));ctx.drawImage(logo,cx-lw/2,cy-lh/2,lw,lh);if(!painted&&ctx.globalAlpha>.05){painted=true;notify('painted-logo');}}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(exit>=1){done=true;notify('done');return;}schedule();
  }
  const raf=typeof requestAnimationFrame==='function'?requestAnimationFrame.bind(globalThis):f=>setTimeout(()=>f(performance.now()),16);
  const cancel=typeof cancelAnimationFrame==='function'?cancelAnimationFrame.bind(globalThis):clearTimeout;
  function schedule(){if(!done)frameId=raf(draw);}
  schedule();return{resize,sample,progress(p){progress=Math.max(progress,clamp(p));},finish(){ready=true;progress=1;},fail(){failed=true;},stop(){done=true;cancel(frameId);}};
}

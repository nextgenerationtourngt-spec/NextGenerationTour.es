// V57.1 — golden light corridor, screen-facing perspective, driven only by scroll.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const wrap=(x,n)=>((x%n)+n)%n;

export function createPortalLightCorridor({world,mobile}){
 const canvas=document.createElement('canvas');
 canvas.id='portal-light-corridor';
 canvas.setAttribute('aria-hidden','true');
 Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',zIndex:'2',pointerEvents:'none',display:'none',mixBlendMode:'screen'});
 document.body.appendChild(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx){canvas.remove();return {update(){},hide(){}};}
 const near=.48,depth=5.6,far=near+depth;
 let width=0,height=0,ratio=1,particles=[],glow=null,shown=false,lastProgress=-1,lastOpacity=-1;
 let seed=48177;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function prepare(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
  if(w===width&&h===height)return false;
  width=w;height=h;ratio=Math.min(devicePixelRatio||1,mobile()?1:1.35,Math.sqrt((mobile()?480000:850000)/(w*h)));
  canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  seed=48177;particles=[];
  const count=mobile()?190:360;
  for(let i=0;i<count;i++){
   const angle=random()*Math.PI*2,r=.11+Math.sqrt(random())*2.55;
   particles.push({x:Math.cos(angle)*r,y:Math.sin(angle)*r,z:random()*depth,speed:.65+random()*.9,tail:.06+random()*.48,group:Math.floor(random()*3),size:.35+random()*1.15});
  }
  glow=document.createElement('canvas');glow.width=glow.height=192;
  const g=glow.getContext('2d');
  if(g){const rg=g.createRadialGradient(96,96,0,96,96,96);rg.addColorStop(0,'rgba(255,250,195,0.95)');rg.addColorStop(.055,'rgba(255,226,86,0.78)');rg.addColorStop(.24,'rgba(255,175,24,0.19)');rg.addColorStop(1,'rgba(255,150,10,0)');g.fillStyle=rg;g.fillRect(0,0,192,192);}
  lastProgress=-1;return true;
 }
 function hide(){
  if(!shown)return;shown=false;canvas.style.display='none';lastProgress=-1;lastOpacity=-1;world.dataset.portalLight='off';
 }
 function update(y,layout,active=true){
  if(!active||document.documentElement.classList.contains('static')||!Number.isFinite(layout?.umbral)||!Number.isFinite(layout?.gafas)){hide();return;}
  const start=layout.umbral-layout.H*.65,end=layout.gafas,progress=(y-start)/Math.max(1,end-start);
  // Begin as the camera approaches the portal; release before the glasses chapter.
  if(progress<=.08||progress>=.985){hide();return;}
  const opacity=smooth((progress-.08)/.20)*(1-smooth((progress-.79)/.195));
  if(opacity<.001){hide();return;}
  const resized=prepare();
  if(!shown){shown=true;canvas.style.display='block';world.dataset.portalLight='on';}
  const a=Math.round(opacity*1000)/1000;
  if(lastOpacity!==a){canvas.style.opacity=String(a);lastOpacity=a;}
  // Nothing is redrawn when scroll is stationary. The same scroll coordinate
  // always gives the same image, including when the visitor scrolls backwards.
  if(!resized&&Math.abs(progress-lastProgress)<.00012)return;
  lastProgress=progress;
  world.dataset.portalLightProgress=progress.toFixed(3);
  ctx.clearRect(0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  const cx=width*.5,cy=height*.5,scale=Math.min(width,height)*.72;
  if(glow){const size=Math.min(width,height)*.78;ctx.globalAlpha=.65;ctx.drawImage(glow,cx-size*.5,cy-size*.5,size,size);ctx.globalAlpha=1;}
  const travel=progress*8.4;
  const colors=['rgba(196,112,19,.34)','rgba(255,185,49,.60)','rgba(255,224,132,.86)'];
  const heads=['rgba(255,176,43,.65)','rgba(255,217,102,.84)','rgba(255,247,208,.95)'];
  for(let group=0;group<3;group++){
   ctx.beginPath();
   for(const p of particles){
    if(p.group!==group)continue;
    const z=near+wrap(p.z-travel*p.speed,depth),back=Math.min(far,z+p.tail*(.65+progress*.9));
    const x=cx+p.x*scale/z,y0=cy+p.y*scale/z,tx=cx+p.x*scale/back,ty=cy+p.y*scale/back;
    if((x<0&&tx<0)||(x>width&&tx>width)||(y0<0&&ty<0)||(y0>height&&ty>height))continue;
    ctx.moveTo(tx,ty);ctx.lineTo(x,y0);
   }
   ctx.lineWidth=[.55,.85,1.15][group];ctx.strokeStyle=colors[group];ctx.stroke();
   ctx.beginPath();
   for(const p of particles){
    if(p.group!==group)continue;
    const z=near+wrap(p.z-travel*p.speed,depth),x=cx+p.x*scale/z,y0=cy+p.y*scale/z;
    if(x<0||x>width||y0<0||y0>height)continue;
    const r=Math.min(2.1,p.size*(.65+1.25/z));ctx.moveTo(x+r,y0);ctx.arc(x,y0,r,0,Math.PI*2);
   }
   ctx.fillStyle=heads[group];ctx.fill();
  }
  ctx.globalCompositeOperation='source-over';
 }
 return {update,hide};
}

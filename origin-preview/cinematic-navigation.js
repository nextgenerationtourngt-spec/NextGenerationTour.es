// V37: one render clock drives both scroll and camera. No pauses, no buffer resizing.
export function planNavigation(from,to,H,stops={},kind='menu'){
 const distance=Math.abs(to-from);if(distance<=1)return [];
 const reference=Math.max(H,stops.catalogue+H*.35 || H*7);
 const pace=6600/reference;
 const ms=kind==='discover'?6600:kind==='select'?Math.min(1950,Math.max(1250,distance/H*950)):Math.max(kind==='return'?1250:1000,distance*pace);
 return [{start:from,end:to,ms,hold:0}];
}
export function routePosition(s,elapsed){const t=Math.max(0,Math.min(1,elapsed/s.ms)),r=.13;
 // Integral of smoothstep velocity: zero acceleration at joins and constant cruise.
 const integral=x=>r*(x*x*x-.5*x*x*x*x);
 const area=t<r?integral(t/r):t>1-r?1-r-integral((1-t)/r):t-r*.5;
 return s.start+(s.end-s.start)*area/(1-r);
}
export function installCinematicNavigation({reduced,force,onState=()=>{},getLayout,canNavigate=()=>true,nativeMobile=()=>false}){
 let route=null,active=false,last=null,elapsed=0,manualY=null,manualTarget=null,manualWritten=null,manualTime=null,snapPending=false;
 function cancel(){route=null;last=null;if(active){active=false;onState(false);}}
 for(const e of ['wheel','touchstart','pointerdown'])window.addEventListener(e,cancel,{passive:true});
 window.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Escape'].includes(e.key))cancel();});
 function fastHome(){cancel();snapPending=true;manualY=manualTarget=manualWritten=0;manualTime=null;window.scrollTo({top:0,behavior:'instant'});}
 function goTo(target,kind='menu'){
  cancel();manualY=manualTarget=manualWritten=null;const l=getLayout(),H=l.H;target=Math.max(0,Math.min(l.limit,target));
  if(reduced.matches&&!force){window.scrollTo({top:target,behavior:'instant'});return;}
  const segments=planNavigation(window.scrollY,target,H,{catalogue:l.catalogo},kind);if(!segments.length)return;
  route=segments[0];last=null;elapsed=0;active=true;onState(true);
 }
 function go(id,kind){if(!canNavigate(id))return;const l=getLayout();if(Number.isFinite(l[id]))goTo(l[id]+(id==='catalogo'?l.H*.35:0),kind);}
 function step(now,ceiling=Infinity){if(snapPending){snapPending=false;manualY=manualTarget=manualWritten=0;manualTime=now;window.scrollTo({top:0,behavior:'instant'});return 0;}if(!route){
 const l=getLayout(),actual=window.scrollY,dt=manualTime===null?16:Math.min(40,Math.max(1,now-manualTime));manualTime=now;
 // Keep native touch inertia; only intervene when an unloaded chapter is reached.
 if(nativeMobile()){const y=Math.min(actual,ceiling);if(actual>y+1)window.scrollTo({top:y,behavior:'instant'});manualY=manualTarget=manualWritten=y;return y;}
 if(manualY===null){manualY=actual;manualTarget=actual;manualWritten=actual;}
 if(Math.abs(actual-manualWritten)>1)manualTarget=Math.max(0,Math.min(l.limit,manualTarget+actual-manualWritten));
 const reachable=Math.min(ceiling,manualTarget);
 const lo=Math.min(manualY,reachable),hi=Math.max(manualY,reachable),H=l.H;
 const boundary=l.experiencia-H*.20;
 const protectedRange=hi>=boundary&&lo<l.construccion;
 const inside=manualY>=boundary&&manualY<l.construccion;
 const finalRange=manualY>=l.construccion||reachable>=l.construccion;
 const max=protectedRange?Math.min(H*dt/1000*(inside?1.45:3.8),!inside&&manualY<boundary&&reachable>manualY?Math.max(1,boundary-manualY):Infinity):H*dt/1000*(finalRange?2.1:3.8);
 const distance=reachable-manualY,follow=finalRange?Math.max(.5,Math.abs(distance)*(1-Math.exp(-dt/75))):Math.abs(distance);
 manualY+=Math.sign(distance)*Math.min(Math.abs(distance),max,follow);
 manualY=Math.min(ceiling,manualY);
 if(Math.abs(actual-manualY)>1)window.scrollTo({top:manualY,behavior:'instant'});
 manualWritten=window.scrollY;return manualY;
 }
  // Bound recovery after a long missed frame so the camera never teleports.
  const dt=last===null?0:Math.min(40,Math.max(0,now-last));last=now;const l=getLayout(),pos=routePosition(route,elapsed),slow=pos>=l.construccion-l.H*.80&&pos<l.construccion?.95:pos>=l.construccion?.95:1;const next=elapsed+dt*slow;const candidate=routePosition(route,next);if(route.end>route.start&&candidate>ceiling){window.scrollTo({top:ceiling,behavior:'instant'});return ceiling;}elapsed=next;
  const y=routePosition(route,elapsed);window.scrollTo({top:y,behavior:'instant'});
  manualY=manualTarget=manualWritten=y;manualTime=now;if(elapsed>=route.ms){cancel();}return y;
 }
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);if(!['origen','mision','catalogo','empresas','contact','que-hacemos'].includes(id))return;e.preventDefault();if(a.id==='quick-return-origin'){fastHome();return;}if(a.getAttribute('aria-disabled')==='true'||!canNavigate(id))return;go(id,a.id==='discover-experiences'?'discover':'menu');});
 return {cancel,step,goTo,go,get snapPending(){return snapPending;},get active(){return active;}};
}

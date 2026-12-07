// V37: one render clock drives both scroll and camera. No pauses, no buffer resizing.
export function planNavigation(from,to,H,stops={},kind='menu'){
 const distance=Math.abs(to-from);if(distance<=1)return [];
 const reference=Math.max(H,stops.catalogue+H*.35 || H*7);
 const pace=6600/reference;
 const ms=kind==='discover'?6600:Math.max(kind==='select'||kind==='return'?1300:1000,distance*pace);
 return [{start:from,end:to,ms,hold:0}];
}
export function routePosition(s,elapsed){const t=Math.max(0,Math.min(1,elapsed/s.ms)),r=.13;
 // Integral of smoothstep velocity: zero acceleration at joins and constant cruise.
 const integral=x=>r*(x*x*x-.5*x*x*x*x);
 const area=t<r?integral(t/r):t>1-r?1-r-integral((1-t)/r):t-r*.5;
 return s.start+(s.end-s.start)*area/(1-r);
}
export function installCinematicNavigation({reduced,force,onState=()=>{},getLayout}){
 let route=null,active=false,last=null,elapsed=0;
 function cancel(){route=null;last=null;if(active){active=false;onState(false);}}
 for(const e of ['wheel','touchstart','pointerdown'])window.addEventListener(e,cancel,{passive:true});
 window.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Escape'].includes(e.key))cancel();});
 function goTo(target,kind='menu'){
  cancel();const l=getLayout(),H=l.H;target=Math.max(0,Math.min(l.limit,target));
  if(reduced.matches&&!force){window.scrollTo({top:target,behavior:'instant'});return;}
  const segments=planNavigation(window.scrollY,target,H,{catalogue:l.catalogo},kind);if(!segments.length)return;
  route=segments[0];last=null;elapsed=0;active=true;onState(true);
 }
 function go(id,kind){const l=getLayout();if(Number.isFinite(l[id]))goTo(l[id]+(id==='catalogo'?l.H*.35:0),kind);}
 function step(now,ceiling=Infinity){if(!route)return window.scrollY;
  // Bound recovery after a long missed frame so the camera never teleports.
  const dt=last===null?0:Math.min(40,Math.max(0,now-last));last=now;const next=elapsed+dt;const candidate=routePosition(route,next);if(route.end>route.start&&candidate>ceiling){window.scrollTo({top:ceiling,behavior:'instant'});return ceiling;}elapsed=next;
  const y=routePosition(route,elapsed);window.scrollTo({top:y,behavior:'instant'});
  if(elapsed>=route.ms){cancel();}return y;
 }
 document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);if(!['origen','mision','catalogo','empresas','contact','que-hacemos'].includes(id))return;e.preventDefault();go(id,a.id==='discover-experiences'?'discover':'menu');});
 return {cancel,step,goTo,go,get active(){return active;}};
}

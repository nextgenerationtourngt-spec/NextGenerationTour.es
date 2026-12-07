/* Sigilo Vivo — a lightweight, non-intercepting pointer, desktop only. */
(()=>{
 const fine=matchMedia('(any-pointer:fine) and (any-hover:hover)');
 if(!fine.matches||!window.PointerEvent||matchMedia('(forced-colors:active)').matches)return;
 const root=document.documentElement;
 const style=document.createElement('style');
 style.textContent=`
 html.sigilo-active,html.sigilo-active *{cursor:none!important}
 #sigilo-pointer{position:fixed;left:0;top:0;width:80px;height:80px;z-index:2147483646;pointer-events:none!important;visibility:hidden;transform:translate3d(-160px,-160px,0);will-change:transform;contain:layout style;user-select:none}
 html.sigilo-active #sigilo-pointer{visibility:visible}
 #sigilo-pointer svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}
 #sigilo-pointer .sig-body{transform-origin:10px 10px;transition:transform .18s ease}
 #sigilo-pointer .sig-halo,#sigilo-pointer .sig-trail,#sigilo-pointer .sig-loading,#sigilo-pointer .sig-burst{opacity:0;transition:opacity .18s ease}
 #sigilo-pointer .sig-halo,#sigilo-pointer .sig-loading{transform-origin:38px 38px}
 #sigilo-pointer[data-state=hover] .sig-halo,#sigilo-pointer[data-state=drag] .sig-halo{opacity:.86}
 #sigilo-pointer[data-state=hover] .sig-rune{animation:sigilo-pulse 1.3s ease-in-out infinite}
 #sigilo-pointer[data-state=drag] .sig-trail{opacity:1}
 #sigilo-pointer[data-state=drag] .sig-trail path{animation:sigilo-stream .72s linear infinite}
 #sigilo-pointer[data-state=loading] .sig-loading{opacity:1;animation:sigilo-spin 2.2s linear infinite}
 #sigilo-pointer[data-state=loading] .sig-body{transform:scale(.86)}
 #sigilo-pointer.sig-click .sig-burst{animation:sigilo-burst .46s ease-out both}
 #sigilo-pointer .sig-burst{transform-origin:10px 10px}
 @keyframes sigilo-spin{to{transform:rotate(360deg)}}
 @keyframes sigilo-pulse{0%,100%{opacity:.82}50%{opacity:1}}
 @keyframes sigilo-stream{to{stroke-dashoffset:-28}}
 @keyframes sigilo-burst{0%{opacity:1;transform:scale(.22)}38%{opacity:.95}100%{opacity:0;transform:scale(1.2)}}
 @media(prefers-reduced-motion:reduce){#sigilo-pointer *,#sigilo-pointer{animation:none!important;transition:none!important}#sigilo-pointer.sig-click .sig-burst{opacity:.8}}
 @media(forced-colors:active){html.sigilo-active,html.sigilo-active *{cursor:auto!important}#sigilo-pointer{display:none!important}}
 `;
 document.head.append(style);
 const node=document.createElement('div');node.id='sigilo-pointer';node.setAttribute('aria-hidden','true');node.dataset.state='normal';
 node.innerHTML=`<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="sig-stone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c6b8cb"/><stop offset=".19" stop-color="#4c435e"/><stop offset=".48" stop-color="#171322"/><stop offset=".73" stop-color="#090b17"/><stop offset="1" stop-color="#62516f"/></linearGradient>
 <linearGradient id="sig-edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0e8"/><stop offset=".25" stop-color="#f2b6ff"/><stop offset=".57" stop-color="#8046ac"/><stop offset=".82" stop-color="#bc67fc"/><stop offset="1" stop-color="#83dfff"/></linearGradient>
 <linearGradient id="sig-energy" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0ff"/><stop offset=".45" stop-color="#d580ff"/><stop offset="1" stop-color="#8a31ff"/></linearGradient>
 </defs>
 <g class="sig-trail" fill="none" stroke-linecap="round"><path d="M36 44 Q55 55 79 78 T100 99" stroke="#9638ed" stroke-width="5" opacity=".22"/><path d="M35 44 Q56 58 79 79 T100 99" stroke="#c275ff" stroke-width="1.5" stroke-dasharray="9 5"/><path d="M40 46 Q67 49 90 84" stroke="#59dfff" stroke-width="1.2" stroke-dasharray="4 10"/></g>
 <g class="sig-halo" fill="none" stroke="#c36aff"><circle cx="38" cy="38" r="34" stroke-width=".7" stroke-dasharray="22 8 3 8" opacity=".7"/><circle cx="38" cy="38" r="29" stroke-width=".55" opacity=".45"/><path d="M38 1 l3 5 -3 5 -3 -5z M75 38 l-5 3 -5 -3 5 -3z M38 75 l-3 -5 3 -5 3 5z M1 38 l5 -3 5 3 -5 3z" stroke="#e6b5ff" stroke-width="1"/><path d="M62 11 l4 4 -4 4 -4 -4z M14 60 l4 4 -4 4 -4 -4z" stroke="#67d7ff"/></g>
 <g class="sig-loading" fill="none"><circle cx="38" cy="38" r="34" stroke="#7937aa" opacity=".45" stroke-width="2"/><path d="M38 4 A34 34 0 0 1 72 38" stroke="#e5a8ff" stroke-width="2.7" stroke-linecap="round"/><path d="M38 72 A34 34 0 0 1 4 38" stroke="#6be5ff" stroke-width="2.2" stroke-linecap="round"/><path d="M38 2 l3 4 -3 4 -3 -4z M38 74 l-3 -4 3 -4 3 4z" fill="#edc6ff"/></g>
 <g class="sig-body">
 <path d="M10 10 L65 35 L48 41 L65 65 L44 55 L34 68 Z" fill="#080611" stroke="#692d9b" stroke-width="5" opacity=".38" stroke-linejoin="round"/>
 <path d="M10 10 L65 35 L48 41 L65 65 L44 55 L34 68 Z" fill="url(#sig-stone)" stroke="#100e1b" stroke-width="2.2" stroke-linejoin="round"/>
 <path d="M10 10 L65 35 L48 41 L65 65 L44 55 L34 68 Z" fill="none" stroke="url(#sig-edge)" stroke-width="1.5" stroke-linejoin="round"/>
 <path d="M10 10 L20 20 L36 56 L34 68 Z" fill="#a99bb3" opacity=".85"/><path d="M10 10 L65 35 L48 41 L21 20 Z" fill="#6f5d86" opacity=".85"/><path d="M21 20 L48 41 L44 55 L36 56 Z" fill="#191124"/><path d="M48 41 L65 65 L44 55 Z" fill="#33203f"/>
 <path d="M21 20 L36 56 M21 20 L48 41 M44 55 L48 41 M29 27 l-3 7 6 6 M51 31 l-5 2 M38 59 l4 -4" fill="none" stroke="#e3acff" stroke-width=".75" opacity=".65"/>
 <g class="sig-rune"><path d="M27 27 L43 34 L48 47 L33 40 Z" fill="#a535f6" opacity=".32" stroke="#ae4bfa" stroke-width="5" stroke-linejoin="round"/><path d="M27 27 L43 34 L48 47 L33 40 Z M27 27 L48 47 M43 34 L36 36 L33 40" fill="none" stroke="url(#sig-energy)" stroke-width="2.3" stroke-linejoin="round"/><path d="M27 27 L43 34 L48 47" fill="none" stroke="#f9e9ff" stroke-width=".65"/></g>
 <path d="M10 10 L18 14 M34 68 L39 60 M65 65 L60 58" stroke="#e6d9e9" stroke-width="1.3" stroke-linecap="round"/>
 </g>
 <g class="sig-burst" fill="none" stroke-linejoin="round"><circle cx="10" cy="10" r="19" stroke="#dd9cff" stroke-width="1.5"/><circle cx="10" cy="10" r="30" stroke="#75dfff" stroke-width=".9" stroke-dasharray="5 8"/><path d="M10 -23 l3 6 -3 6 -3 -6z M34 -8 l5 1 -1 5 -5 -1z M40 18 l4 4 -5 3 -2 -4z M18 39 l2 6 -5 -3z M-17 31 l-5 1 2 -6z M-24 2 l5 -3 1 6z M-8 -17 l-1 -6 5 4z" fill="#d88bff" stroke="#f2d6ff" stroke-width=".6"/></g>
 </svg>`;
 document.body.append(node);
 let x=0,y=0,raf=0,lastTarget=null,down=null,drag=false,shown=false,clickTimer=0;
 const status=document.getElementById('status');
 const interactive='a[href],button:not(:disabled),summary,label[for],[role="button"],[role="link"],input[type="checkbox"],input[type="radio"],input[type="range"],.xp-carousel-viewport';
 const native='textarea,input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="button"]):not([type="submit"]):not([type="reset"]),select,[contenteditable]:not([contenteditable="false"]),iframe,video[controls],audio[controls]';
 function update(){
  if(!shown)return;
  const loading=root.classList.contains('intro-running')||status?.classList.contains('chapter-loading');
  const mode=drag?'drag':loading?'loading':lastTarget?.closest?.(interactive)?'hover':'normal';
  if(node.dataset.state!==mode)node.dataset.state=mode;
 }
 function paint(){raf=0;node.style.transform='translate3d('+(x-8)+'px,'+(y-8)+'px,0)';update();}
 function hide(){shown=false;root.classList.remove('sigilo-active');down=null;drag=false;node.classList.remove('sig-click');if(raf){cancelAnimationFrame(raf);raf=0;}}
 function move(e){
  if(e.pointerType!=='mouse'||!fine.matches||e.clientX<0||e.clientY<0||e.clientX>=root.clientWidth||e.clientY>=root.clientHeight||e.target?.closest?.(native)){hide();return;}
  x=e.clientX;y=e.clientY;lastTarget=e.target;
  if(down&&!(e.buttons&1)){down=null;drag=false;}
  if(down&&!drag&&Math.hypot(x-down.x,y-down.y)>5)drag=true;
  if(!shown){shown=true;node.style.transform='translate3d('+(x-8)+'px,'+(y-8)+'px,0)';root.classList.add('sigilo-active');}
  if(!raf)raf=requestAnimationFrame(paint);
 }
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;move(e);if(!shown)return;down={x:e.clientX,y:e.clientY};drag=false;node.classList.add('sig-click');clearTimeout(clickTimer);clickTimer=setTimeout(()=>node.classList.remove('sig-click'),460);update();},{passive:true});
 window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){down=null;drag=false;update();}},{passive:true});
 window.addEventListener('pointercancel',hide,{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide();},{passive:true});
 window.addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 fine.addEventListener?.('change',()=>{if(!fine.matches)hide();});
 const observer=new MutationObserver(update);observer.observe(root,{attributes:true,attributeFilter:['class']});if(status)observer.observe(status,{attributes:true,attributeFilter:['class']});
})();

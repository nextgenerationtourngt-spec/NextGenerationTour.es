/* Sigilo Vivo — a lightweight, non-intercepting pointer, desktop only. */
(()=>{
 const fine=matchMedia('(any-pointer:fine) and (any-hover:hover)');
 if(!fine.matches||!window.PointerEvent||matchMedia('(forced-colors:active)').matches)return;
 const root=document.documentElement;
 const style=document.createElement('style');
 style.textContent=`
 html.sigilo-active,html.sigilo-active *{cursor:none!important}
 #sigilo-pointer{position:fixed;left:0;top:0;width:35.8436px;height:35.8436px;z-index:2147483646;pointer-events:none!important;visibility:hidden;transform:translate3d(-160px,-160px,0);will-change:transform;contain:layout style;user-select:none}
 html.sigilo-active #sigilo-pointer{visibility:visible}
 #sigilo-pointer svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none}
 #sigilo-pointer .sig-halo{transform-origin:38px 38px}
 #sigilo-pointer[data-state=hover] .sig-halo{animation:sigilo-spin 12s linear infinite}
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
 <linearGradient id="sig-bevel" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff1e6"/><stop offset=".15" stop-color="#bdb0c8"/><stop offset=".37" stop-color="#50445c"/><stop offset=".64" stop-color="#b9a2c9"/><stop offset="1" stop-color="#452651"/></linearGradient>
 <radialGradient id="sig-core"><stop stop-color="#f8d7ff" stop-opacity=".95"/><stop offset=".32" stop-color="#c24aff" stop-opacity=".75"/><stop offset="1" stop-color="#8a18fa" stop-opacity="0"/></radialGradient>
 <linearGradient id="sig-energy" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0ff"/><stop offset=".45" stop-color="#d580ff"/><stop offset="1" stop-color="#8a31ff"/></linearGradient>
 </defs>
 <g class="sig-trail" fill="none" stroke-linecap="round"><path d="M36 44 Q55 55 79 78 T100 99" stroke="#9638ed" stroke-width="5" opacity=".22"/><path d="M35 44 Q56 58 79 79 T100 99" stroke="#c275ff" stroke-width="1.5" stroke-dasharray="9 5"/><path d="M40 46 Q67 49 90 84" stroke="#59dfff" stroke-width="1.2" stroke-dasharray="4 10"/></g>
 <g class="sig-halo" fill="none" stroke="#c36aff"><circle cx="38" cy="38" r="34" stroke-width=".7" stroke-dasharray="22 8 3 8" opacity=".7"/><circle cx="38" cy="38" r="29" stroke-width=".55" opacity=".65"/><circle cx="38" cy="38" r="39" stroke-width=".7" stroke-dasharray="2 12"/><path d="M22 7 l2 5 4 -2 -2 5 M54 7 l-2 5 4 2 -4 3 M68 23 l-5 2 2 4 -5 -2 M68 55 l-5 -2 1 5 -4 -3 M53 68 l-2 -5 -4 2 1 -5 M22 68 l2 -5 -4 -2 4 -2 M7 53 l5 -2 -2 -4 5 1 M7 22 l5 2 2 -4 2 5" stroke="#e9a7ff" stroke-width="1.3"/><path d="M38 1 l3 5 -3 5 -3 -5z M75 38 l-5 3 -5 -3 5 -3z M38 75 l-3 -5 3 -5 3 5z M1 38 l5 -3 5 3 -5 3z" stroke="#e6b5ff" stroke-width="1"/><path d="M62 11 l4 4 -4 4 -4 -4z M14 60 l4 4 -4 4 -4 -4z" stroke="#67d7ff"/></g>
 <g class="sig-loading" fill="none"><circle cx="38" cy="38" r="34" stroke="#7937aa" opacity=".45" stroke-width="2"/><path d="M38 8 C68 9 74 46 48 56 C22 68 10 34 27 23 C44 12 57 37 44 45 C34 52 26 38 38 33" stroke="#d779ff" stroke-width="2.8" opacity=".8"/><path d="M38 68 C8 67 2 30 28 20 C54 8 66 42 49 53 C32 64 19 39 32 31" stroke="#75dfff" stroke-width="1.5" opacity=".65"/><path d="M38 4 A34 34 0 0 1 72 38" stroke="#e5a8ff" stroke-width="2.7" stroke-linecap="round"/><path d="M38 72 A34 34 0 0 1 4 38" stroke="#6be5ff" stroke-width="2.2" stroke-linecap="round"/><path d="M38 2 l3 4 -3 4 -3 -4z M38 74 l-3 -4 3 -4 3 4z" fill="#edc6ff"/></g>
 <g class="sig-body">
 <path d="M10 10 L72 37 L53 43 L66 69 L47 57 L33 73 Z" fill="#6e24bb" opacity=".24" stroke="#ca65ff" stroke-width="6" stroke-linejoin="round"/>
 <path d="M10 10 L72 37 L53 43 L66 69 L47 57 L33 73 Z" fill="#090713" stroke="#150b22" stroke-width="2.2"/>
 <path d="M10 10 L72 37 L62 38 L20 20 L37 61 L33 73 Z" fill="url(#sig-bevel)"/>
 <path d="M20 20 L62 38 L46 43 L47 57 L37 61 Z" fill="url(#sig-stone)" stroke="#b38ac5" stroke-width=".85"/>
 <path d="M10 10 L26 21 L20 20 L33 56 L33 73 Z" fill="#e0c8df" opacity=".8"/>
 <path d="M10 10 L72 37 L62 38 L31 23 Z" fill="#d3b5d4" opacity=".65"/>
 <path d="M62 38 L72 37 L53 43 L66 69 L57 60 L46 43 Z" fill="#30253d" stroke="#9b67b6" stroke-width=".75"/>
 <path d="M47 57 L66 69 L57 60 L45 50 Z" fill="#1e142d" stroke="#c777ff" stroke-width=".8"/>
 <path d="M37 61 L47 57 L33 73 Z" fill="#88758c"/><path d="M20 20 L39 34 L46 43 L37 61 Z" fill="#160d23"/>
 <path d="M10 10 L72 37 L53 43 L66 69 L47 57 L33 73 Z" fill="none" stroke="url(#sig-edge)" stroke-width="1.25" stroke-linejoin="round"/>
 <g fill="none" stroke-linejoin="round"><path d="M18 17 l5 8 -2 5 5 4 M25 20 l6 3 2 5 8 3 M29 43 l4 5 -1 5 5 7 M52 34 l5 5 -6 3 M57 55 l-2 4 6 5 M36 64 l4 -6" stroke="#07050f" stroke-width="1.6"/><path d="M18 17 l5 8 -2 5 5 4 M25 20 l6 3 2 5 8 3 M29 43 l4 5 -1 5 5 7 M52 34 l5 5 -6 3 M57 55 l-2 4 6 5" stroke="#e8bce5" stroke-opacity=".74" stroke-width=".55"/></g>
 <g fill="#f0d8ec" opacity=".8"><path d="M13 13 l6 3 -3 1z M27 32 l2 7 -3 -2z M35 65 l3 -6 2 2z M59 35 l6 2 -4 1z M59 61 l4 5 -2 -1z"/></g>
 <g class="sig-rune"><ellipse cx="39" cy="40" rx="19" ry="16" fill="url(#sig-core)" opacity=".84"/><path d="M28 28 L46 35 L49 48 L33 42 Z M28 28 L49 48 M46 35 L37 36 L33 42" fill="none" stroke="#8824e8" stroke-width="6" opacity=".6" stroke-linejoin="round"/><path d="M28 28 L46 35 L49 48 L33 42 Z M28 28 L49 48 M46 35 L37 36 L33 42" fill="none" stroke="#d16cff" stroke-width="3" stroke-linejoin="round"/><path d="M28 28 L46 35 L49 48 L33 42 Z M28 28 L49 48 M46 35 L37 36 L33 42" fill="none" stroke="#fff0ff" stroke-width="1.15" stroke-linejoin="round"/></g>
 <path d="M10 10 L18 14 M33 73 L37 63 M72 37 L64 35" stroke="#fff0ef" stroke-width="1.6" stroke-linecap="round"/>
 </g>
 <g class="sig-burst" fill="none" stroke-linejoin="round"><circle cx="10" cy="10" r="19" stroke="#dd9cff" stroke-width="1.5"/><circle cx="10" cy="10" r="30" stroke="#75dfff" stroke-width=".9" stroke-dasharray="5 8"/><path d="M10 -23 l3 6 -3 6 -3 -6z M34 -8 l5 1 -1 5 -5 -1z M40 18 l4 4 -5 3 -2 -4z M18 39 l2 6 -5 -3z M-17 31 l-5 1 2 -6z M-24 2 l5 -3 1 6z M-8 -17 l-1 -6 5 4z" fill="#d88bff" stroke="#f2d6ff" stroke-width=".6"/></g>
 </svg>`;
 // V52: native, static sigil while the intro renders; no per-frame JS positioning.
 const introCursor=node.querySelector('svg').cloneNode(true);
 introCursor.querySelectorAll('.sig-halo,.sig-trail,.sig-loading,.sig-burst').forEach(el=>el.remove());
 introCursor.setAttribute('width','36');introCursor.setAttribute('height','36');
 const cursorUrl='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(introCursor));
 style.textContent+='\nhtml.intro-running,html.intro-running *{cursor:url("'+cursorUrl+'") 4 4,auto!important}html.intro-running #sigilo-pointer{visibility:hidden!important}\n';
 document.body.append(node);
 let x=0,y=0,raf=0,lastTarget=null,down=null,drag=false,shown=false,clickTimer=0;
 const status=document.getElementById('status');
 const interactive='a[href],button:not(:disabled),summary,label[for],[role="button"],[role="link"],input[type="checkbox"],input[type="radio"],input[type="range"],input,textarea,select,[contenteditable]:not([contenteditable="false"]),.xp-carousel-viewport';
 const native='iframe,video[controls],audio[controls]';
 function update(){
  if(root.classList.contains('intro-running')){if(shown)hide();return;}
  if(!shown)return;
  const loading=status?.classList.contains('chapter-loading')||!!document.querySelector('form[aria-busy="true"]');
  const mode=drag?'drag':loading?'loading':lastTarget?.closest?.('[aria-disabled="true"]')?'loading':lastTarget?.closest?.(interactive)?'hover':'normal';
  if(node.dataset.state!==mode)node.dataset.state=mode;
 }
 function paint(){raf=0;node.style.transform='translate3d('+(x-3.58436)+'px,'+(y-3.58436)+'px,0)';update();}
 function hide(){shown=false;root.classList.remove('sigilo-active');down=null;drag=false;node.classList.remove('sig-click');if(raf){cancelAnimationFrame(raf);raf=0;}}
 function move(e){
  if(root.classList.contains('intro-running')){if(shown)hide();return;}
  if(e.pointerType!=='mouse'||!fine.matches||e.clientX<0||e.clientY<0||e.clientX>=root.clientWidth||e.clientY>=root.clientHeight||e.target?.closest?.(native)){hide();return;}
  x=e.clientX;y=e.clientY;lastTarget=e.target;
  if(down&&!(e.buttons&1)){down=null;drag=false;}
  if(down&&!drag&&Math.hypot(x-down.x,y-down.y)>5)drag=true;
  if(!shown){shown=true;node.style.transform='translate3d('+(x-3.58436)+'px,'+(y-3.58436)+'px,0)';root.classList.add('sigilo-active');}
  if(!raf)raf=requestAnimationFrame(paint);
 }
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;move(e);if(!shown)return;down={x:e.clientX,y:e.clientY};drag=false;node.classList.remove('sig-click');void node.offsetWidth;node.classList.add('sig-click');clearTimeout(clickTimer);clickTimer=setTimeout(()=>node.classList.remove('sig-click'),460);update();},{passive:true});
 window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){down=null;drag=false;update();}},{passive:true});
 window.addEventListener('pointercancel',hide,{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide();},{passive:true});
 window.addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
 fine.addEventListener?.('change',()=>{if(!fine.matches)hide();});
 const observer=new MutationObserver(update);const form=document.getElementById('ngt-form');if(form)observer.observe(form,{attributes:true,attributeFilter:['aria-busy']});observer.observe(root,{attributes:true,attributeFilter:['class']});document.querySelectorAll('[data-chapter-lock]').forEach(a=>observer.observe(a,{attributes:true,attributeFilter:['aria-disabled']}));if(status)observer.observe(status,{attributes:true,attributeFilter:['class']});
})();

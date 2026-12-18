/* NGT — compositor-first engraving. The WebGL loader never drives animation frames. */
(() => {
  'use strict';
  const root = document.documentElement;
  const overlay = document.getElementById('brand-intro');
  const skip = document.getElementById('intro-continue');
  if (!overlay || !skip) return;

  const scriptURL = document.currentScript.src;
  const startedAt = performance.now();
  const query = new URLSearchParams(location.search);
  const reduced = query.get('motion') === '0';
  // Respect the OS preference with a gentle straight engraving, not a static logo.
  const gentle = !reduced && query.get('motion') !== '1' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visibleSince = startedAt, finishDeferred = false;
  let phase = 'loading', progress = 0, done = false, ready = false;
  let resolvePaint, watchdog, deadline, worker, resizeObserver, workerCanvas;
  let stage, clip, inner, finalLogo, motion, style;
  const whenPainted = new Promise(resolve => { resolvePaint = resolve; });
  const api = window.brandIntro = {
    skipped: false, startedAt, whenPainted,
    get phase() { return phase; },
    setProgress(p) {
      if (Number.isFinite(p)) progress = Math.max(progress, Math.min(1, p));
    },
    progress() { return progress; },
    finish
  };

  function stopWorker() {
    resizeObserver?.disconnect();
    worker?.terminate();
    worker = null;
    workerCanvas?.remove();
    workerCanvas = null;
  }
  function end() {
    if (done) return;
    done = true;
    phase = 'done';
    clearTimeout(watchdog);
    clearTimeout(deadline);
    stopWorker();
    overlay.hidden = true;
    root.classList.remove('intro-running', 'intro-reveal');
    style?.remove();
    // Release even if the image or worker could not be initialized.
    resolvePaint();
    window.dispatchEvent(new Event('ngt-intro-ready'));
  }
  function finish(ok) {
    if (ready || done) return;
    // A warm cache must not skip the animation before it has actually appeared.
    if (ok && !reduced && performance.now() < Math.max(startedAt + 1850, visibleSince + 1450)) {
      if (!finishDeferred) {
        finishDeferred = true;
        setTimeout(() => { finishDeferred = false; finish(true); },
          Math.max(startedAt + 1850, visibleSince + 1450) - performance.now());
      }
      return;
    }
    ready = true;
    phase = 'forming';
    progress = 1;
    clearTimeout(watchdog);
    clearTimeout(deadline);
    skip.hidden = true;
    overlay.dataset.result = ok ? 'rendered' : 'fallback';
    stopWorker();
    if (!ok) {
      root.classList.add('static');
      root.classList.remove('ready');
      root.style.setProperty('--hero', '1');
      root.style.setProperty('--mission', '1');
      document.querySelectorAll('[data-chapter-lock]').forEach(a => a.removeAttribute('aria-disabled'));
      end();
      return;
    }
    if (!stage || !clip || !inner || !finalLogo) { end(); return; }
    // Freeze the compositor at its actual current position, then complete the reveal.
    // No progress report, elapsed timer, or worker can reveal 100% before this call.
    try {
      for (const el of [clip, inner]) {
        const transform = getComputedStyle(el).transform;
        el.style.animation = 'none';
        el.style.transform = transform;
      }
      motion.style.opacity = '0';
      const duration = reduced ? 0 : 620;
      // Commit the sampled transforms before starting the completion transition.
      void clip.offsetWidth;
      for (const el of [clip, inner]) {
        el.style.transition = 'transform ' + duration + 'ms cubic-bezier(.22,1,.36,1)';
        el.style.transform = 'translateX(0%)';
      }
      setTimeout(() => {
        if (done) return;
        phase = 'formed';
        // The full, original bitmap replaces the masked copy, without any filter.
        finalLogo.style.visibility = 'visible';
        if (!reduced) finalLogo.style.animation = 'ngt82Formed .95s ease both';
        clip.style.visibility = 'hidden';
        overlay.dataset.logoFormed = 'true';
        setTimeout(() => {
          if (done) return;
          phase = 'revealing';
          root.classList.add('intro-reveal');
          overlay.style.transition = 'opacity ' + (reduced ? 0 : 650) + 'ms ease';
          overlay.style.opacity = '0';
          setTimeout(end, reduced ? 30 : 700);
        }, reduced ? 0 : 320);
      }, duration + 40);
      // Independent recovery in case the completion transition is interrupted.
      setTimeout(end, 2300);
    } catch (error) {
      console.warn('NGT intro completion:', error);
      end();
    }
  }

  skip.addEventListener('click', () => { api.skipped = true; finish(false); });
  watchdog = setTimeout(() => { if (!ready) skip.hidden = false; }, 25000);
  deadline = setTimeout(() => { if (!ready) { api.skipped = true; finish(false); } }, 180000);
  // The main scene is never allowed to wait indefinitely for the intro renderer.
  setTimeout(resolvePaint, 1500);
  root.classList.add('intro-running');
  overlay.dataset.introEngine = 'engraving-v82';
  overlay.dataset.worker = 'pending';

  try {
    const make = (tag, className) => {
      const el = document.createElement(tag);
      el.className = className;
      return el;
    };
    stage = make('div', 'ngt82-stage');
    const mark = make('div', 'ngt82-mark');
    clip = make('div', 'ngt82-clip');
    inner = make('img', 'ngt82-inner');
    finalLogo = make('img', 'ngt82-final');
    inner.alt = '';
    finalLogo.alt = 'Next Generation Tour';
    finalLogo.style.visibility = 'hidden';
    motion = make('div', 'ngt82-motion');
    const chisel = make('div', 'ngt82-chisel');
    const spark = make('div', 'ngt82-spark');
    const trail = make('div', 'ngt82-trail');
    const edge = make('div', 'ngt82-edge');
    chisel.append(trail, spark, edge);
    motion.append(chisel);
    clip.append(inner);
    mark.append(clip, finalLogo, motion);
    stage.append(mark);
    stage.setAttribute('aria-hidden', 'true');
    const oldCanvas = document.getElementById('brand-intro-canvas');
    if (oldCanvas) oldCanvas.style.display = 'none';

    // All three tracks use the same time curve. The translated clipping window
    // and counter-translated image reveal the original pixels (no opaque cover).
    // CSS transforms/opacity are composited, even when JS on this thread stalls.
    const total = 60000;
    const path = t => {
      const p = .985 - .965 * Math.exp(-t / 2600);
      const y = gentle ? .50 : .47 + .155 * Math.sin(p * Math.PI * 5) + .012 * Math.sin(t / 320);
      return [p, y];
    };
    const revealFrames = [], imageFrames = [], tipFrames = [];
    for (let t = 0; t <= total; t += 125) {
      const [p, y] = path(t);
      const at = (100 * t / total).toFixed(5) + '%';
      const x = (p * 100).toFixed(4);
      const remaining = ((1 - p) * 100).toFixed(4);
      revealFrames.push(at + '{transform:translate3d(-' + remaining + '%,0,0)}');
      imageFrames.push(at + '{transform:translate3d(' + remaining + '%,0,0)}');
      tipFrames.push(at + '{transform:translate3d(' + x + '%,' + (y * 100).toFixed(4) + '%,0)}');
    }
    // Chispas/partículas: nacen donde va la punta del cincel (misma curva path)
    // y se dispersan hacia arriba con los colores de marca azul celeste/morado.
    if (!reduced && !gentle) {
      const tints = ['#93dded', '#1cb4ef', '#c788ff', '#a952aa', '#fff1b3'];
      const sparks = make('div', 'ngt82-sparks');
      const totalSparks = innerWidth < 851 ? 46 : 72;
      for (let i = 0; i < totalSparks; i++) {
        const t = 120 + (i / totalSparks) * 3600 + Math.random() * 160;
        const [px, py] = path(t);
        const dot = make('i', 'ngt82-dot');
        dot.style.left = (px * 100).toFixed(2) + '%';
        dot.style.top = (py * 100).toFixed(2) + '%';
        dot.style.setProperty('--tint', tints[i % tints.length]);
        dot.style.setProperty('--dx', ((Math.random() - .5) * 90).toFixed(0) + 'px');
        dot.style.setProperty('--dy', (-(26 + Math.random() * 74)).toFixed(0) + 'px');
        dot.style.setProperty('--sz', (2 + Math.random() * 2.6).toFixed(1) + 'px');
        dot.style.animationDelay = Math.round(t) + 'ms';
        dot.style.animationDuration = Math.round(750 + Math.random() * 650) + 'ms';
        sparks.append(dot);
      }
      mark.append(sparks);
    }
    style = make('style', '');
    style.textContent = `
      #brand-intro[data-intro-engine="engraving-v82"] {background:#050713}
      #brand-intro .ngt82-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none;
        background:radial-gradient(ellipse at 50% 47%,#17132a 0%,#090c19 43%,#03050d 82%)}
      #brand-intro .ngt82-mark{position:absolute;left:50%;top:48%;width:min(78vw,760px,150vh);
        aspect-ratio:838/332;transform:translate(-50%,-50%);overflow:visible}
      #brand-intro .ngt82-clip,#brand-intro .ngt82-inner,#brand-intro .ngt82-final,#brand-intro .ngt82-motion{
        position:absolute;inset:0;width:100%;height:100%}
      #brand-intro .ngt82-clip{overflow:hidden;contain:paint;will-change:transform;
        transform:translate3d(-98%,0,0);animation:ngt82Reveal ${total}ms linear both}
      #brand-intro .ngt82-inner,#brand-intro .ngt82-final{object-fit:contain;max-width:none;max-height:none}
      #brand-intro .ngt82-inner{will-change:transform;transform:translate3d(98%,0,0);
        animation:ngt82Image ${total}ms linear both}
      #brand-intro .ngt82-motion{will-change:transform,opacity;
        animation:ngt82Motion ${total}ms linear both;transition:opacity .25s ease}
      #brand-intro .ngt82-chisel{position:absolute;top:0;left:0;width:0;height:0}
      #brand-intro .ngt82-chisel::before{content:"";position:absolute;left:14px;top:-7px;
        width:clamp(46px,11vw,88px);height:11px;border-radius:6px;transform-origin:left center;transform:rotate(-39deg);
        background:linear-gradient(180deg,#f4d9a0 0%,#c99a52 34%,#8a5a24 62%,#5d3a12 100%);
        box-shadow:0 2px 8px rgba(0,0,0,.55),inset 0 1px 2px rgba(255,244,214,.8)}
      #brand-intro .ngt82-chisel::after{content:"";position:absolute;left:0;top:-3px;
        width:clamp(30px,7vw,52px);height:7px;filter:drop-shadow(0 0 7px rgba(147,221,237,.7));transform-origin:left center;transform:rotate(-39deg);
        background:linear-gradient(180deg,#ffffff 0%,#dff6ff 30%,#8fd8f2 52%,#3d7fc4 78%,#7a3f9e 100%);
        clip-path:polygon(0 50%,26% 0,100% 22%,100% 78%,26% 100%)}
      #brand-intro .ngt82-edge{position:absolute;left:-1px;top:-16vh;width:2px;height:32vh;
        background:linear-gradient(180deg,transparent,rgba(147,221,237,.55) 30%,#fff 50%,rgba(199,136,255,.55) 70%,transparent);
        filter:blur(.4px);opacity:.85}
      #brand-intro .ngt82-sparks{position:absolute;inset:0;overflow:visible;pointer-events:none}
      #brand-intro .ngt82-dot{position:absolute;width:var(--sz);height:var(--sz);border-radius:50%;
        background:var(--tint);box-shadow:0 0 6px var(--tint),0 0 14px var(--tint);opacity:0;
        will-change:transform,opacity;animation:ngt82Dot 1s cubic-bezier(.16,.7,.3,1) both}
      @keyframes ngt82Dot{0%{transform:translate(0,0) scale(.4);opacity:0}
        14%{opacity:1}55%{opacity:.85}
        100%{transform:translate(var(--dx),var(--dy)) scale(1.15);opacity:0}}
      @keyframes ngt82Formed{0%{filter:brightness(1.9) drop-shadow(0 0 26px rgba(147,221,237,.85))}
        55%{filter:brightness(1.25) drop-shadow(0 0 14px rgba(199,136,255,.55))}
        100%{filter:brightness(1) drop-shadow(0 0 0 rgba(0,0,0,0))}}
      #brand-intro .ngt82-spark{position:absolute;left:-32px;top:-32px;width:64px;height:64px;
        border-radius:50%;background:radial-gradient(circle,#fff 0 2%,#fff1b3 5%,#97e1ffbf 10%,#1cb4ef55 23%,#a952aa25 42%,transparent 67%);
        will-change:transform,opacity;animation:ngt82Pulse .62s ease-in-out infinite alternate}
      #brand-intro .ngt82-trail{position:absolute;width:clamp(30px,8vw,58px);height:3px;right:1px;top:-1px;
        transform-origin:right center;transform:rotate(12deg);
        background:linear-gradient(90deg,transparent,#a952aa99,#93dded,#fff5cc);
        box-shadow:0 0 10px rgba(28,180,239,.65),0 0 18px rgba(169,82,170,.35);opacity:.8;filter:blur(.4px);will-change:opacity;animation:ngt82Trail .48s ease-in-out infinite alternate}
      #brand-intro .ngt82-worker{position:absolute;left:-12%;top:-12%;width:124%;height:124%;
        pointer-events:none}
      #brand-intro .ngt82-reduced .ngt82-clip,#brand-intro .ngt82-reduced .ngt82-inner,
      #brand-intro .ngt82-reduced .ngt82-motion{animation:none}
      #brand-intro .ngt82-reduced .ngt82-clip{transform:translateX(-5%)}
      #brand-intro .ngt82-reduced .ngt82-inner{transform:translateX(5%)}
      #brand-intro .ngt82-reduced .ngt82-motion{display:none}
      #brand-intro .ngt82-gentle .ngt82-spark,#brand-intro .ngt82-gentle .ngt82-trail{animation:none}
      @keyframes ngt82Reveal{${revealFrames.join('')}}
      @keyframes ngt82Image{${imageFrames.join('')}}
      @keyframes ngt82Motion{${tipFrames.join('')}}
      @keyframes ngt82Pulse{from{transform:scale(.75);opacity:.78}to{transform:scale(1.15);opacity:1}}
      @keyframes ngt82Trail{from{opacity:.45}to{opacity:1}}
    `;
    document.head.append(style);
    if (reduced) stage.classList.add('ngt82-reduced');
    else if (gentle) stage.classList.add('ngt82-gentle');
    overlay.insertBefore(stage, skip);
    const animationEpoch = performance.timeOrigin + performance.now();
    overlay.dataset.motion = reduced ? 'off' : gentle ? 'gentle' : 'full';
    // Use the same exact logo already used in production. The original PNG is
    // only a backup for an unsuccessful network request.
    const logoURL = new URL('./intro-logo.webp?v=35', scriptURL).href;
    const backupURL = new URL('../assets/LogoWeb.png', scriptURL).href;
    let backedUp = false;
    inner.onerror = () => {
      if (backedUp) { resolvePaint(); return; }
      backedUp = true;
      inner.src = finalLogo.src = backupURL;
    };
    const painted = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      // Let the browser submit compositor layers before WebGL starts.
      visibleSince = performance.now();
      setTimeout(resolvePaint, 220);
    }));
    inner.addEventListener('load', painted, { once: true });
    inner.src = finalLogo.src = logoURL;
    if (inner.complete && inner.naturalWidth) painted();

    if (!reduced && !gentle && typeof Worker === 'function' &&
        typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function') {
      try {
        workerCanvas = make('canvas', 'ngt82-worker');
        mark.append(workerCanvas);
        const size = () => {
          const r = workerCanvas.getBoundingClientRect();
          return { width: Math.max(1, Math.round(r.width)),
            height: Math.max(1, Math.round(r.height)), dpr: Math.min(devicePixelRatio || 1, 1.5) };
        };
        const initial = size();
        const offscreen = workerCanvas.transferControlToOffscreen();
        worker = new Worker(new URL('./engraving-worker-v82.js', scriptURL));
        const failed = () => { overlay.dataset.worker = 'css-fallback'; stopWorker(); };
        worker.onerror = failed;
        worker.onmessageerror = failed;
        worker.onmessage = ({ data }) => {
          if (data === 'painted') overlay.dataset.worker = 'active';
          else if (data === 'error') failed();
        };
        worker.postMessage({ canvas: offscreen, ...initial,
          epoch: animationEpoch, logoURL }, [offscreen]);
        if ('ResizeObserver' in window) {
          resizeObserver = new ResizeObserver(() => {
            if (worker && workerCanvas) worker.postMessage({ resize: size() });
          });
          resizeObserver.observe(mark);
        }
        // A security policy or browser can reject a worker silently. CSS keeps
        // running in every case; tear down an unresponsive worker.
        setTimeout(() => {
          if (worker && overlay.dataset.worker !== 'active') failed();
        }, 3500);
      } catch (error) {
        overlay.dataset.worker = 'css-fallback';
        stopWorker();
        console.warn('NGT engraving worker unavailable:', error);
      }
    } else overlay.dataset.worker = 'css-fallback';
  } catch (error) {
    console.warn('NGT engraving initialization:', error);
    // A decorative intro must never prevent the actual web application starting.
    end();
  }
})();

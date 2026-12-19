/* NGT — nebulosa de partículas que forma el logotipo. Canvas 2D ligero;
   la carga 3D en segundo plano nunca espera a esta animación. */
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
  const gentle = !reduced && query.get('motion') !== '1' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const simple = reduced; // gentle: nebulosa suave, no suprimida
  const FORM_MS = 5800, HOLD_MS = 1000, MAX_HOLD_MS = 1300;
  let visibleSince = startedAt, finishDeferred = false, formedAt = 0, revealTimer = 0;
  let phase = 'loading', progress = 0, done = false, ready = false;
  let resolvePaint, watchdog, deadline, raf = 0;
  let stage, mark, canvas, ctx, finalLogo, style;
  let particles = [], clouds = [], sprites = [], formingAt = 0, formed = false;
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

  function end() {
    if (done) return;
    done = true;
    phase = 'done';
    clearTimeout(watchdog);
    clearTimeout(deadline);
    clearTimeout(revealTimer);
    cancelAnimationFrame(raf);
    overlay.hidden = true;
    root.classList.remove('intro-running', 'intro-reveal');
    style?.remove();
    resolvePaint();
    window.dispatchEvent(new Event('ngt-intro-ready'));
  }

  function revealPage() {
    if (done || phase === 'revealing') return;
    phase = 'revealing';
    root.classList.add('intro-reveal');
    overlay.style.transition = 'opacity ' + (reduced ? 0 : 650) + 'ms ease';
    overlay.style.opacity = '0';
    setTimeout(end, reduced ? 30 : 700);
  }

  function maybeReveal() {
    // Entrada solo cuando la escena está lista Y el logo real ya se vio ~1 s.
    if (done || !ready || !formed || revealTimer) return;
    const wait = Math.max(0, formedAt + HOLD_MS - performance.now());
    revealTimer = setTimeout(() => { if (!done) revealPage(); }, reduced ? 0 : wait);
  }

  function showFinalLogo() {
    // Fundido partículas -> imagen real en cuanto se forman, sin esperar
    // a la escena: nunca partículas congeladas; si la escena tarda,
    // el logo real se queda visible hasta entrar.
    if (formed || done) return;
    formed = true;
    formedAt = performance.now();
    phase = 'formed';
    if (finalLogo) {
      finalLogo.style.visibility = 'visible';
      finalLogo.style.opacity = '1';
      if (!reduced) finalLogo.style.animation = 'ngt82Formed .95s ease both';
    }
    if (canvas) {
      canvas.style.transition = 'opacity .55s ease';
      canvas.style.opacity = '0';
    }
    overlay.dataset.logoFormed = 'true';
    maybeReveal();
    // Tope duro: nunca más de 1,3 s con el logo puesto, aunque la
    // escena aún no avise que está lista.
    if (!reduced) setTimeout(() => { if (!done && phase === 'formed') revealPage(); }, MAX_HOLD_MS);
  }

  function finish(ok) {
    if (ready || done) return;
    if (ok && !simple && particles.length && !formed) {
      const wait = Math.max(0, visibleSince + FORM_MS - performance.now());
      if (!finishDeferred) {
        finishDeferred = true;
        setTimeout(() => { finishDeferred = false; finish(true); }, wait);
      }
      return;
    }
    ready = true;
    phase = 'forming';
    progress = 1;
    formingAt = performance.now();
    clearTimeout(watchdog);
    clearTimeout(deadline);
    skip.hidden = true;
    overlay.dataset.result = ok ? 'rendered' : 'fallback';
    if (!ok) {
      root.classList.add('static');
      root.classList.remove('ready');
      root.style.setProperty('--hero', '1');
      root.style.setProperty('--mission', '1');
      document.querySelectorAll('[data-chapter-lock]').forEach(a => a.removeAttribute('aria-disabled'));
      end();
      return;
    }
    if (!stage || !finalLogo) { end(); return; }
    showFinalLogo();
    setTimeout(end, 2600);
  }

  skip.addEventListener('click', () => { api.skipped = true; finish(false); });
  watchdog = setTimeout(() => { if (!ready) skip.hidden = false; }, 25000);
  deadline = setTimeout(() => { if (!ready) { api.skipped = true; finish(false); } }, 180000);
  setTimeout(resolvePaint, 1500);
  root.classList.add('intro-running');
  overlay.dataset.introEngine = 'nebula-v82';
  overlay.dataset.worker = 'none-nebula';

  function makeSprite(rgb) {
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.25, 'rgba(' + rgb + ',.95)');
    g.addColorStop(.6, 'rgba(' + rgb + ',.28)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return s;
  }

  function buildParticles(img) {
    const sw = 460, sh = Math.round(sw * img.naturalHeight / img.naturalWidth);
    const off = document.createElement('canvas');
    off.width = sw; off.height = sh;
    const oc = off.getContext('2d', { willReadFrequently: true });
    oc.drawImage(img, 0, 0, sw, sh);
    let data;
    try { data = oc.getImageData(0, 0, sw, sh).data; } catch (e) { return false; }
    const points = [];
    for (let y = 0; y < sh; y += 2) {
      for (let x = 0; x < sw; x += 2) {
        const i = (y * sw + x) * 4;
        if (data[i + 3] > 90) points.push([x / sw, y / sh]);
      }
    }
    if (points.length < 200) return false;
    for (let i = points.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = points[i]; points[i] = points[j]; points[j] = tmp;
    }
    const mobile = innerWidth < 851;
    const count = Math.min(points.length, (mobile ? 1150 : 2200) >> (gentle ? 1 : 0));
    const brand = ['147,221,237', '28,180,239', '199,136,255', '169,82,170'];
    sprites = brand.map(makeSprite);
    particles = [];
    for (let i = 0; i < count; i++) {
      const p = points[(i * points.length / count) | 0];
      const ang = Math.random() * Math.PI * 2;
      const rad = .25 + Math.pow(Math.random(), .6) * .95;
      particles.push({
        tx: p[0], ty: p[1],
        sx: .5 + Math.cos(ang) * rad * .62,
        sy: .5 + Math.sin(ang) * rad * .85,
        delay: Math.random() * .45,
        size: .9 + Math.random() * 2.1,
        tw: Math.random() * Math.PI * 2,
        drift: .5 + Math.random(),
        sprite: sprites[i % sprites.length]
      });
    }
    clouds = [];
    const cloudCount = mobile ? 26 : 40;
    for (let i = 0; i < cloudCount; i++) {
      clouds.push({
        x: .08 + Math.random() * .84,
        y: .05 + Math.random() * .9,
        r: .10 + Math.random() * .22,
        sprite: sprites[i % sprites.length],
        a: .05 + Math.random() * .08,
        ph: Math.random() * Math.PI * 2
      });
    }
    return true;
  }

  function draw(now) {
    if (done) return;
    raf = requestAnimationFrame(draw);
    if (!ctx || !particles.length) return;
    const rect = mark.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 851 ? 1.5 : 2);
    const W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const lx = rect.left, ly = rect.top, lw = rect.width, lh = rect.height;
    const cx = W / 2, cy = ly + lh / 2;
    const elapsed = (now - visibleSince) / 1000;
    const form = Math.min(1, elapsed / (FORM_MS / 1000));
    ctx.globalCompositeOperation = 'lighter';
    for (const c of clouds) {
      const breathe = .85 + .15 * Math.sin(now / 900 + c.ph);
      const r = c.r * Math.min(W, H) * 1.6 * breathe * (1 - form * .55);
      const edge = Math.max(0, Math.min(1, c.x * W / (W * .22), (1 - c.x) * W / (W * .22), c.y * H / (H * .22), (1 - c.y) * H / (H * .22)));
      ctx.globalAlpha = c.a * (1 - form * .7) * edge;
      ctx.drawImage(c.sprite, c.x * W - r, c.y * H - r, r * 2, r * 2);
    }
    for (const p of particles) {
      const local = Math.min(1, Math.max(0, (form - p.delay * .55) / (1 - p.delay * .55)));
      const e = 1 - Math.pow(1 - local, 3);
      const wob = (1 - e) * 7;
      const x = (cx + (p.sx - .5) * lw * 1.9) * (1 - e) + (lx + p.tx * lw) * e + Math.sin(now / 620 * p.drift + p.tw) * wob;
      const y = (cy + (p.sy - .5) * lh * 3.4) * (1 - e) + (ly + p.ty * lh) * e + Math.cos(now / 540 * p.drift + p.tw) * wob;
      const twinkle = gentle ? .92 : .72 + .28 * Math.sin(now / 260 + p.tw * 3);
      const size = p.size * (2.6 - e * 1.1) * twinkle;
      ctx.globalAlpha = Math.min(1, .25 + e * .75) * twinkle;
      ctx.drawImage(p.sprite, x - size, y - size, size * 2, size * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (form >= 1 && !formed) {
      cancelAnimationFrame(raf);
      showFinalLogo();
    }
  }

  try {
    const make = (tag, className) => {
      const el = document.createElement(tag);
      el.className = className;
      return el;
    };
    stage = make('div', 'ngt82-stage');
    mark = make('div', 'ngt82-mark');
    finalLogo = make('img', 'ngt82-final');
    finalLogo.alt = 'Next Generation Tour';
    finalLogo.style.visibility = 'hidden';
    finalLogo.style.opacity = '0';
    canvas = make('canvas', 'ngt82-nebula');
    ctx = canvas.getContext('2d');
    mark.append(finalLogo);
    stage.append(mark, canvas);
    stage.setAttribute('aria-hidden', 'true');
    const oldCanvas = document.getElementById('brand-intro-canvas');
    if (oldCanvas) oldCanvas.style.display = 'none';

    style = make('style', '');
    style.textContent = `
      #brand-intro[data-intro-engine="nebula-v82"] {background:radial-gradient(ellipse 130% 90% at 50% 47%,#17132a 0%,#090c19 45%,#050713 100%)}
      #brand-intro .ngt82-stage{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:transparent}
      #brand-intro .ngt82-mark{position:absolute;left:50%;top:48%;width:min(78vw,760px,150vh);
        aspect-ratio:838/332;transform:translate(-50%,-50%);overflow:visible}
      #brand-intro .ngt82-final{position:absolute;z-index:3;inset:0;width:100%;height:100%;
        object-fit:contain;max-width:none;max-height:none;transition:opacity .55s ease}
      #brand-intro .ngt82-nebula{position:absolute;z-index:2;inset:0;width:100%;height:100%;
        pointer-events:none}
      @keyframes ngt82Formed{0%{filter:brightness(1.9) drop-shadow(0 0 26px rgba(147,221,237,.85))}
        55%{filter:brightness(1.25) drop-shadow(0 0 14px rgba(199,136,255,.55))}
        100%{filter:brightness(1) drop-shadow(0 0 0 rgba(0,0,0,0))}}
    `;
    document.head.append(style);
    overlay.insertBefore(stage, skip);
    overlay.dataset.motion = reduced ? 'off' : gentle ? 'gentle' : 'full';

    const logoURL = new URL('./intro-logo.webp?v=35', scriptURL).href;
    const backupURL = new URL('../assets/LogoWeb.png', scriptURL).href;
    let backedUp = false;
    finalLogo.onerror = () => {
      if (backedUp) { resolvePaint(); return; }
      backedUp = true;
      finalLogo.src = backupURL;
    };
    const onLogo = () => {
      visibleSince = performance.now();
      if (!simple && ctx) {
        try {
          if (buildParticles(finalLogo)) raf = requestAnimationFrame(draw);
        } catch (error) {
          console.warn('NGT nebula sampling:', error);
          particles = [];
        }
      }
      if (simple) {
        finalLogo.style.visibility = 'visible';
        finalLogo.style.opacity = '1';
      }
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolvePaint, 220)));
    };
    finalLogo.addEventListener('load', onLogo, { once: true });
    finalLogo.src = logoURL;
    if (finalLogo.complete && finalLogo.naturalWidth) onLogo();
  } catch (error) {
    console.warn('NGT nebula initialization:', error);
    end();
  }
})();

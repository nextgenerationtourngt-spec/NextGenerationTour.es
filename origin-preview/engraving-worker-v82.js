/* NGT independent engraving/spark renderer. No main-thread animation messages. */
'use strict';
let canvas, ctx, bitmap, width, height, dpr, epoch, last = 0, particles = [], announced = false;
const colors = ['#fff2c4', '#93dded', '#1cb4ef', '#e0a6e5', '#d4ad65'];
function resize(size) {
  width = size.width; height = size.height; dpr = size.dpr;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  particles = [];
}
function path(t) {
  const p = .985 - .965 * Math.exp(-t / 4700);
  return [p, .46 + .235 * Math.sin(p * Math.PI * 7) + .032 * Math.sin(t / 240)];
}
function frame() {
  try {
    const now = performance.timeOrigin + performance.now();
    const t = Math.max(0, now - epoch);
    const dt = Math.min(.1, Math.max(.001, (now - (last || now)) / 1000));
    last = now;
    const [p, v] = path(t);
    const x = (p + .12) / 1.24 * width;
    const y = (v + .12) / 1.24 * height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // Paint the original bitmap independently of the JS/UI thread. The CSS copy
    // beneath is never removed while loading and covers a worker/GPU failure.
    const lw = width / 1.24, lh = height / 1.24;
    if (bitmap) ctx.drawImage(bitmap, 0, 0, bitmap.width * p, bitmap.height,
      lw * .12, lh * .12, lw * p, lh);
    const burst = Math.min(4, Math.max(1, Math.round(dt * 95)));
    for (let i = 0; i < burst && particles.length < 90; i++) {
      const angle = 1.3 + Math.random() * 3.0;
      const speed = 22 + Math.random() * 90;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 18,
        age: 0, life: .28 + Math.random() * .46, r: .5 + Math.random() * 1.15,
        color: colors[Math.floor(Math.random() * colors.length)] });
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = particles.length - 1; i >= 0; i--) {
      const s = particles[i];
      s.age += dt;
      if (s.age >= s.life) { particles.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 42 * dt;
      const alpha = Math.pow(1 - s.age / s.life, 1.7);
      ctx.globalAlpha = alpha * .8;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.r;
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * .025, s.y - s.vy * .025);
      ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * .65, 0, Math.PI * 2); ctx.fill();
    }
    // A tiny hot contact reinforces the composited chisel. Unlike the CSS
    // backup, these flying sparks have genuine ballistic movement.
    ctx.globalAlpha = .82;
    // A real luminous tool, not merely the spark at its contact point.
    const length = Math.min(82, Math.max(42, lw * .105));
    const ex = x + Math.cos(.68) * length, ey = y - Math.sin(.68) * length;
    const metal = ctx.createLinearGradient(x, y, ex, ey);
    metal.addColorStop(0, '#fff8dc'); metal.addColorStop(.2, '#a2efff');
    metal.addColorStop(.55, '#3887d2'); metal.addColorStop(1, '#a952aa00');
    ctx.strokeStyle = metal; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.globalAlpha = .75;
    ctx.fillStyle = '#fff8db';
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (bitmap && !announced) { announced = true; postMessage('painted'); }
    setTimeout(frame, 23);
  } catch (error) { postMessage('error'); }
}
onmessage = ({ data }) => {
  try {
    if (data.resize) { resize(data.resize); return; }
    canvas = data.canvas;
    ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!ctx) throw new Error('2D context unavailable');
    epoch = data.epoch;
    resize(data);
    // Do not wait for the source image to begin drawing the chisel.
    fetch(data.logoURL).then(r=>{if(!r.ok)throw Error('Logo HTTP '+r.status);return r.blob();})
      .then(createImageBitmap).then(im=>{bitmap=im;}).catch(()=>postMessage('error'));
    frame();
  } catch (error) { postMessage('error'); }
};

// Each region gets its own weather over the map: Kigali city lights, Volcanoes mist,
// Kivu sunset glints, Nyungwe rain and fireflies, Akagera golden seeds in the heat.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TINTS = { rwanda: ['#f7f3ea', '#e7dfcd'], kigali: ['#f9ece0', '#e9cdb6'], volcanoes: ['#e9efe9', '#c9d6cd'], kivu: ['#f6e7dc', '#c9d9e3'], nyungwe: ['#e3eee2', '#b9cfb8'], akagera: ['#f8ecd2', '#e6cf9c'] };

export function createWeather(stage, { mobile }) {
  const cv = document.createElement('canvas'); cv.className = 'weather'; cv.setAttribute('aria-hidden', 'true');
  stage.querySelector('.map').after(cv);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, mode = 'rwanda', prev = null, mix = 1, on = false, raf = 0, last = 0, t = 0;
  const size = () => { dpr = Math.min(devicePixelRatio, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  size(); addEventListener('resize', size);
  const R = Math.random, n = mobile ? .55 : 1;
  const P = {
    rwanda: Array.from({ length: 40 * n | 0 }, () => ({ x: R(), y: R(), s: R() * 2 + 1, v: R() * .01 + .004, ph: R() * 6 })),
    kigali: Array.from({ length: 46 * n | 0 }, () => ({ x: R(), y: R(), s: R() * 26 + 8, v: R() * .006 + .002, ph: R() * 6, c: R() < .7 ? '255,170,80' : '255,225,160' })),
    volcanoes: Array.from({ length: 9 }, (_, i) => ({ x: R(), y: .15 + i * .09 + R() * .05, s: R() * .4 + .35, v: R() * .01 + .006, ph: R() * 6 })),
    kivu: Array.from({ length: 70 * n | 0 }, () => ({ x: R(), y: .45 + R() * .55, s: R() * 30 + 10, v: R() * .004 + .001, ph: R() * 6 })),
    nyungwe: { rain: Array.from({ length: 160 * n | 0 }, () => ({ x: R(), y: R(), l: R() * 18 + 10, v: R() * .6 + .9 })), flies: Array.from({ length: 34 * n | 0 }, () => ({ x: R(), y: .3 + R() * .7, ph: R() * 6, s: R() * 2 + 1.5 })) },
    akagera: Array.from({ length: 70 * n | 0 }, () => ({ x: R(), y: R(), s: R() * 2.4 + 1, v: R() * .03 + .015, ph: R() * 6 }))
  };
  function paint(m, a, dt) {
    if (a <= 0) return;
    g.globalAlpha = a;
    if (m === 'rwanda') P.rwanda.forEach((d) => { d.y -= d.v * dt; if (d.y < -.05) d.y = 1.05; g.fillStyle = `rgba(214,150,60,${.35 + .25 * Math.sin(t + d.ph)})`; g.beginPath(); g.arc(d.x * W + Math.sin(t * .5 + d.ph) * 10, d.y * H, d.s, 0, 7); g.fill(); });
    if (m === 'kigali') P.kigali.forEach((d) => {
      d.y -= d.v * dt; if (d.y < -.1) d.y = 1.1;
      const x = d.x * W + Math.sin(t * .3 + d.ph) * 14, y = d.y * H, al = .2 + .12 * Math.sin(t * 1.5 + d.ph);
      const gr = g.createRadialGradient(x, y, 0, x, y, d.s); gr.addColorStop(0, `rgba(${d.c},${al * 2})`); gr.addColorStop(.6, `rgba(${d.c},${al})`); gr.addColorStop(1, `rgba(${d.c},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, d.s, 0, 7); g.fill();
    });
    if (m === 'volcanoes') P.volcanoes.forEach((d) => {
      d.x += d.v * dt; if (d.x > 1.4) d.x = -.6;
      const x = d.x * W, y = d.y * H, rx = d.s * W, ry = H * .07;
      g.save(); g.translate(x, y); g.scale(1, ry / rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
    });
    if (m === 'kivu') {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, 'rgba(255,150,90,.16)'); sky.addColorStop(.5, 'rgba(255,190,120,0)'); sky.addColorStop(1, 'rgba(70,130,170,.14)');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      P.kivu.forEach((d) => { d.x += d.v * dt; if (d.x > 1.1) d.x = -.1; const al = Math.max(0, Math.sin(t * 1.7 + d.ph)) * .85; g.fillStyle = `rgba(255,${200 + (d.ph * 8 | 0)},140,${al})`; g.fillRect(d.x * W, d.y * H, d.s, 2.2); });
    }
    if (m === 'nyungwe') {
      g.strokeStyle = 'rgba(60,100,85,.45)'; g.lineWidth = 1.3;
      g.beginPath(); P.nyungwe.rain.forEach((d) => { d.y += d.v * dt; d.x -= d.v * dt * .12; if (d.y > 1.05) { d.y = -.05; d.x = R() * 1.1; } const x = d.x * W, y = d.y * H; g.moveTo(x, y); g.lineTo(x - d.l * .12, y + d.l); }); g.stroke();
      P.nyungwe.flies.forEach((d) => { const x = (d.x + Math.sin(t * .4 + d.ph) * .03) * W, y = (d.y + Math.cos(t * .5 + d.ph) * .02) * H, al = Math.max(0, Math.sin(t * 2 + d.ph));
        const gr = g.createRadialGradient(x, y, 0, x, y, d.s * 8); gr.addColorStop(0, `rgba(230,255,140,${al * .9})`); gr.addColorStop(1, 'rgba(230,255,140,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, d.s * 8, 0, 7); g.fill(); });
    }
    if (m === 'akagera') {
      const haze = g.createLinearGradient(0, H * .5, 0, H); haze.addColorStop(0, 'rgba(255,200,90,0)'); haze.addColorStop(1, 'rgba(255,180,70,.32)'); g.fillStyle = haze; g.fillRect(0, 0, W, H);
      P.akagera.forEach((d) => { d.x += d.v * dt * .6; d.y += Math.sin(t + d.ph) * .0006; if (d.x > 1.05) d.x = -.05; g.fillStyle = `rgba(190,130,40,${.45 + .3 * Math.sin(t * 2 + d.ph)})`; g.beginPath(); g.ellipse(d.x * W, d.y * H, d.s * 3, d.s * 1.1, Math.sin(t + d.ph), 0, 7); g.fill(); });
    }
    g.globalAlpha = 1;
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    mix = Math.min(1, mix + dt * 1.2);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (prev && mix < 1) paint(prev, 1 - mix, dt);
    paint(mode, mix, dt);
    if (on) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { on = e.isIntersecting && !reduced; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(frame); } }).observe(stage);
  return {
    set(id) {
      id = id || 'rwanda'; if (id === mode) return;
      prev = mode; mode = id; mix = 0;
      const [a, b] = TINTS[id] || TINTS.rwanda;
      stage.style.setProperty('--st-a', a); stage.style.setProperty('--st-b', b);
      if (reduced) { last = performance.now(); mix = 1; frame(last); }
    }
  };
}

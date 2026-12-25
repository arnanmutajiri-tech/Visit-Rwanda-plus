// The Rwanda map as an HD picture with the depth push-in. Each stop glides the camera to a region,
// and the pins are plain buttons that follow the picture.
import { createDepthView } from './depthview.js';
import { REGIONS } from './data.js';

// where each region sits on the picture (u from the left, v from the bottom)
const AT = { kigali: [.558, .574], volcanoes: [.40, .80], kivu: [.19, .50], nyungwe: [.30, .27], akagera: [.78, .66] };

export function createMap(canvas, { mobile, onPick }) {
  const stage = canvas.parentElement;
  canvas.remove();
  const view = createDepthView(stage, { mobile, amount: .22, vignette: .1, className: 'map-dv', layers: [{ src: 'img/hd/vr-map.webp', srcM: 'img/hd/vr-map-m.webp', depth: 'img/hd/vr-map-depth.png' }] });
  const layer = document.createElement('div'); layer.className = 'map-pins'; stage.insertBefore(layer, view.canvas.nextSibling);
  const pins = REGIONS.map((r) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'map-pin'; b.style.setProperty('--c', r.color);
    b.innerHTML = '<i></i><span></span>'; b.querySelector('span').textContent = r.name; b.setAttribute('aria-label', `Go to ${r.name}`);
    b.addEventListener('click', () => onPick && onPick(r));
    layer.append(b); return { r, b, at: AT[r.id] || [.5, .5] };
  });

  // camera: focus point + zoom, solved so the chosen spot lands where we want it on screen
  const cam = { fx: .5, fy: .5, z: 0 }, goal = { fx: .5, fy: .5, z: 0 };
  const spring = .07;
  const place = (u, v, tx, ty, z) => { const s = 1 + z * (.22 + .6 * .55 * .22); return { fx: (tx - u * s) / (1 - s), fy: (ty - v * s) / (1 - s), z }; };
  function setStop(i, instant) {
    const narrow = innerWidth < 820;
    let g;
    if (i === 0) g = { fx: .5, fy: .5, z: 0 };
    else { const [u, v] = AT[REGIONS[i - 1].id] || [.5, .5]; g = narrow ? place(u, v, .42, .74, 1.1) : place(u, v, .36, .5, 1); }
    Object.assign(goal, g);
    pins.forEach((p, k) => p.b.classList.toggle('on', k === i - 1));
    stage.classList.toggle('map-over', i === 0);
    if (instant) { Object.assign(cam, g); tick(true); }
  }
  // phones: a name tag never sits on top of the opening text
  const hero = stage.querySelector('[data-hero]'); let narrow = false, textEnd = 0;
  const measure = () => { narrow = innerWidth <= 820; textEnd = hero ? hero.offsetTop + hero.offsetHeight + 16 : 0; };
  measure(); addEventListener('resize', measure);
  let raf = 0, running = false;
  function tick(once) {
    cam.fx += (goal.fx - cam.fx) * spring; cam.fy += (goal.fy - cam.fy) * spring; cam.z += (goal.z - cam.z) * spring;
    view.setCamera(cam.fx, cam.fy, cam.z);
    pins.forEach((p) => { const [x, y] = view.project(p.at[0], p.at[1]); p.b.style.transform = `translate(${x}px,${y}px)`; if (narrow) p.b.classList.toggle('under', y < textEnd || x < 0 || x > innerWidth - 60); });
    if (!once && running) raf = requestAnimationFrame(() => tick());
  }
  return {
    setStop,
    start() { if (!running) { running = true; view.start(); raf = requestAnimationFrame(() => tick()); } },
    stop() { running = false; cancelAnimationFrame(raf); view.stop(); },
    render() { tick(true); }
  };
}

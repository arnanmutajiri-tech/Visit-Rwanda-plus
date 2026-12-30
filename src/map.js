import * as THREE from 'three';
import borders from './borders.json';
import { REGIONS, PEAKS } from './data.js';

const K = 10, LON0 = 29.9, LAT0 = -1.95;
export const toXZ = (lon, lat) => [(lon - LON0) * K, -(lat - LAT0) * K];
const RW = { lon0: 28.84, lon1: 30.92, lat0: -2.86, lat1: -1.03 };
const KIVU = [[29.27, -1.68], [29.2, -1.75], [29.3, -1.95], [29.36, -2.1], [29.3, -2.3], [29.1, -2.46], [28.95, -2.46], [28.88, -2.2], [28.95, -1.95], [29.05, -1.78], [29.15, -1.66]];

function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y) { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a * vnoise(x, y); x *= 2.1; y *= 2.1; a *= .5; } return s; }

export function terrainH(lon, lat) {
  // west is high (Congo-Nile ridge), east is low savannah
  const west = THREE.MathUtils.smoothstep(30.6 - lon, 0, 1.4);
  let h = .25 + .9 * west + .55 * fbm(lon * 9, lat * 9) * (.4 + west);
  for (const p of PEAKS) { const d = Math.hypot(lon - p.lon, lat - p.lat); h += 1.7 * p.h * Math.max(0, 1 - d / .11) ** 1.4; }
  // lake basins in Akagera
  h -= .25 * Math.exp(-((lon - 30.78) ** 2 + (lat + 1.9) ** 2) / .004);
  return h;
}

function maskCanvas(rings, bbox, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath();
  rings.forEach((r) => r.forEach(([lon, lat], i) => { const x = (lon - bbox.lon0) / (bbox.lon1 - bbox.lon0) * W, y = (bbox.lat1 - lat) / (bbox.lat1 - bbox.lat0) * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }));
  g.fill('evenodd'); return c;
}

function pinSprite(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.font = '600 58px Fraunces, Georgia, serif'; const w = g.measureText(text).width + 60;
  g.fillStyle = 'rgba(20,32,24,.88)'; g.beginPath(); g.roundRect(256 - w / 2, 14, w, 88, 44); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(2.6, .65, 1); s.center.set(.5, 0); return s;
}

export function createMap(canvas, { mobile, onPick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const sharp = () => renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); sharp(); addEventListener('tvslow', sharp);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf2ede2, 40, 90);
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 200);

  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x6b7a5a, 1.4));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.4); sun.position.set(-14, 22, 10); sun.castShadow = !mobile;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); scene.add(sun);

  // neighbours as a flat paper map
  {
    const bb = { lon0: 27.9, lon1: 31.9, lat0: -3.6, lat1: -.3 }, W = 1600, H = 1320;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#e8e1d2'; g.fillRect(0, 0, W, H);
    const P = ([lon, lat]) => [(lon - bb.lon0) / (bb.lon1 - bb.lon0) * W, (bb.lat1 - lat) / (bb.lat1 - bb.lat0) * H];
    const draw = (rings, fill, stroke) => { g.beginPath(); rings.forEach((r) => r.forEach((pt, i) => { const [x, y] = P(pt); i ? g.lineTo(x, y) : g.moveTo(x, y); })); if (fill) { g.fillStyle = fill; g.fill('evenodd'); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } };
    ['cd', 'ug', 'tz', 'bi'].forEach((k) => (borders[k] || []).forEach((poly) => draw(poly, '#ddd5c3', 'rgba(90,80,60,.25)')));
    draw([KIVU], '#9cc4dc', null);
    g.font = '600 34px Inter, sans-serif'; g.fillStyle = 'rgba(90,80,60,.45)'; g.textAlign = 'center';
    [['DR CONGO', 28.4, -2.2], ['UGANDA', 30.2, -.75], ['TANZANIA', 31.45, -2.4], ['BURUNDI', 29.9, -3.25], ['LAKE KIVU', 29.12, -2.08]].forEach(([t, lon, lat]) => { const [x, y] = P([lon, lat]); g.fillText(t, x, y); });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const [x0, z0] = toXZ(bb.lon0, bb.lat1), [x1, z1] = toXZ(bb.lon1, bb.lat0);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    base.rotation.x = -Math.PI / 2; base.position.set((x0 + x1) / 2, -.6, (z0 + z1) / 2); base.receiveShadow = true; scene.add(base);
  }

  // Rwanda: solid slab plus terrain on top
  const rings = borders.rw.map((p) => p[0]);
  {
    const shape = new THREE.Shape(rings[0].map(([lon, lat]) => { const [x, z] = toXZ(lon, lat); return new THREE.Vector2(x, -z); }));
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .6, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: .9 }));
    slab.rotation.x = -Math.PI / 2; slab.position.y = -.6; slab.castShadow = true; scene.add(slab);
  }
  {
    const [x0, z0] = toXZ(RW.lon0, RW.lat1), [x1, z1] = toXZ(RW.lon1, RW.lat0);
    const sx = mobile ? 150 : 260, sz = Math.round(sx * (z1 - z0) / (x1 - x0));
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, sx, sz); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    const low = new THREE.Color(0xa9c27a), mid = new THREE.Color(0x5e9a4f), high = new THREE.Color(0x2f6a3a), rock = new THREE.Color(0x4a4639), tea = new THREE.Color(0x7fbf5a);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + (x0 + x1) / 2, z = pos.getZ(i) + (z0 + z1) / 2;
      const lon = x / K + LON0, lat = -z / K + LAT0;
      const h = terrainH(lon, lat); pos.setY(i, h);
      c.copy(low).lerp(mid, THREE.MathUtils.smoothstep(h, .3, 1)).lerp(high, THREE.MathUtils.smoothstep(h, 1, 1.8)).lerp(rock, THREE.MathUtils.smoothstep(h, 2.2, 3.2));
      if (fbm(lon * 30, lat * 30) > .62 && h < 1.6) c.lerp(tea, .5);
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const mask = new THREE.CanvasTexture(maskCanvas(rings, RW, 1024, 900));
    const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, alphaMap: mask, alphaTest: .5, flatShading: false }));
    land.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); land.castShadow = land.receiveShadow = !mobile; scene.add(land);
  }

  // region pins
  const pins = REGIONS.map((r) => {
    const [x, z] = toXZ(r.lon, r.lat), y = terrainH(r.lon, r.lat);
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x1f2a22 })); stick.position.y = .7; g.add(stick);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 24, 16), new THREE.MeshStandardMaterial({ color: r.color, roughness: .4, emissive: r.color, emissiveIntensity: .25 })); head.position.y = 1.45; head.castShadow = true; g.add(head);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.25, .32, 40), new THREE.MeshBasicMaterial({ color: r.color, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring);
    const label = pinSprite(r.name); label.position.y = 1.8; g.add(label);
    g.userData = { r, head, ring, label }; head.userData.region = r; return g;
  });

  // camera rig
  const OVER = { pos: new THREE.Vector3(-3.5, 25, 21), tgt: new THREE.Vector3(-4.6, 0, 1.2) };
  const cam = { pos: OVER.pos.clone(), tgt: OVER.tgt.clone() };
  let active = null, narrow = false;
  function stopFor(r) {
    const [x, z] = toXZ(r.lon, r.lat), y = terrainH(r.lon, r.lat);
    const off = r.id === 'kivu' ? new THREE.Vector3(7, 8, 9) : r.id === 'nyungwe' ? new THREE.Vector3(5, 9, 10) : r.id === 'volcanoes' ? new THREE.Vector3(2, 7.5, 12) : new THREE.Vector3(-4, 9, 10.5);
    if (narrow) off.multiplyScalar(1.45);
    const sideShift = narrow ? 0 : -3.6; // leave room for the panel on the right
    return { pos: new THREE.Vector3(x + off.x - sideShift, y + off.y, z + off.z), tgt: new THREE.Vector3(x - sideShift * .9, y + .4 + (narrow ? -1.2 : 0), z) };
  }
  function fly(stop, dur = 1.8) {
    gsap.to(cam.pos, { x: stop.pos.x, y: stop.pos.y, z: stop.pos.z, duration: dur, ease: 'power3.inOut', overwrite: true });
    gsap.to(cam.tgt, { x: stop.tgt.x, y: stop.tgt.y, z: stop.tgt.z, duration: dur, ease: 'power3.inOut', overwrite: true });
  }
  function setStop(i, instant) {
    active = i > 0 ? REGIONS[i - 1] : null;
    const s = active ? stopFor(active) : overview();
    if (instant) { cam.pos.copy(s.pos); cam.tgt.copy(s.tgt); } else fly(s);
  }
  function overview() { const o = { pos: OVER.pos.clone(), tgt: OVER.tgt.clone() }; if (narrow) { o.pos.set(.6, 42, 18); o.tgt.set(.6, 0, -6); } return o; }

  // picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let hover = null;
  const heads = pins.map((p) => p.userData.head);
  function pick(e) { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...heads, ...pins.map((p) => p.userData.label)])[0]; if (!hit) return null; return hit.object.userData.region || pins.find((p) => p.userData.label === hit.object)?.userData.r; }
  let mx = 0, my = 0;
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; const h = pick(e); if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : ''; } });
  canvas.addEventListener('click', (e) => { const r = pick(e); if (r && onPick) onPick(r); });

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; narrow = w < 820; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = narrow ? 50 : 36; camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);

  let running = false, raf = 0; const t0 = performance.now(); const tmp = new THREE.Vector3();
  function frame(now) {
    const t = (now - t0) / 1000;
    pins.forEach((p) => {
      const on = active === p.userData.r || hover === p.userData.r;
      const s = p.scale.x + ((on ? 1.25 : 1) - p.scale.x) * .12; p.scale.setScalar(s);
      p.userData.head.position.y = 1.45 + Math.sin(t * 2 + p.position.x) * .06;
      const rs = 1 + ((t * .8 + p.position.x * .1) % 1) * 2.2; p.userData.ring.scale.setScalar(rs); p.userData.ring.material.opacity = 1 - (rs - 1) / 2.2;
      p.userData.label.material.opacity = active && !on ? .45 : 1;
    });
    camera.position.copy(cam.pos); tmp.copy(cam.tgt);
    camera.position.x += mx * .8; camera.position.y -= my * .5;
    camera.lookAt(tmp);
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  setStop(0, true);
  return { setStop, start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }, stop() { running = false; cancelAnimationFrame(raf); }, render() { frame(performance.now()); } };
}

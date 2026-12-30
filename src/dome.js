import * as THREE from 'three';

/* Kigali after dark: a stepped glass dome that lights up band by band as you scroll,
   then cycles through blue, yellow and green. */
const COLORS = ['#00a1de', '#fad201', '#20b15a', '#ffffff'].map((c) => new THREE.Color(c));

export function createDome(canvas, { mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const sharp = () => renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.4 : 1.8)); sharp(); addEventListener('tvslow', sharp);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050913'); scene.fog = new THREE.Fog('#050913', 18, 60);
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 200);

  // sky gradient dome
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h=normalize(vP).y; vec3 c=mix(vec3(.11,.09,.2),vec3(.01,.02,.06),smoothstep(-.05,.5,h)); c+=vec3(.35,.18,.1)*smoothstep(.15,0.,abs(h-.02)); gl_FragColor=vec4(c,1.); }'
  })));

  // the dome: five stepped bands with dark glass between them
  const dome = new THREE.Group(); scene.add(dome);
  const R = 3.2, Hh = R * 1.18, bands = [], N = 5;
  const prof = (y) => R * Math.sqrt(Math.max(0, 1 - Math.pow(y / Hh, 2)));
  let capY = 0;
  for (let i = 0; i < N; i++) {
    const y0 = (i / N) * Hh * .86, y1 = ((i + .8) / N) * Hh * .86, inset = i * .06;
    const pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12, y = y0 + (y1 - y0) * t; pts.push(new THREE.Vector2(prof(y) - inset + Math.sin(t * Math.PI) * .1 + .02, y)); }
    pts.push(new THREE.Vector2(prof(y1) - inset - .18, y1));
    const mat = new THREE.MeshStandardMaterial({ color: '#141b2a', emissive: new THREE.Color(0), roughness: .4, metalness: .3 });
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 120), mat); dome.add(m); bands.push(m);
    const ny = ((i + 1) / N) * Hh * .86;
    const glass = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(prof(y1) - inset - .18, y1), new THREE.Vector2(prof(ny) - inset - .06 + .02, ny)], 120), new THREE.MeshStandardMaterial({ color: '#0a1220', emissive: '#ffd9a0', emissiveIntensity: .35, roughness: .15, metalness: .6, side: THREE.DoubleSide }));
    dome.add(glass); capY = ny;
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(prof(capY) - .3, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#141b2a', emissive: new THREE.Color(0), roughness: .3, metalness: .5 }));
  cap.scale.y = .7; cap.position.y = capY - .02; dome.add(cap); bands.push(cap);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(.02, .06, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#c9d2e0', emissive: '#ffffff', emissiveIntensity: .4 }));
  spire.position.y = cap.position.y + .85; dome.add(spire);
  // base ring with warm windows
  const win = document.createElement('canvas'); win.width = 512; win.height = 64; const wg = win.getContext('2d');
  wg.fillStyle = '#0b1320'; wg.fillRect(0, 0, 512, 64);
  for (let x = 0; x < 512; x += 16) { wg.fillStyle = `rgba(255,${205 + Math.random() * 30 | 0},150,${.35 + Math.random() * .35})`; wg.fillRect(x + 1, 14, 14, 36); }
  const wt = new THREE.CanvasTexture(win); wt.wrapS = THREE.RepeatWrapping; wt.repeat.x = 4; wt.colorSpace = THREE.SRGBColorSpace;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R + .25, R + .35, .55, 96, 1, true), new THREE.MeshStandardMaterial({ map: wt, emissiveMap: wt, emissive: '#ffffff', emissiveIntensity: .7, roughness: .4 }));
  base.position.y = -.27; dome.add(base);
  // ground + reflection-ish pool
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: '#070b14', roughness: .7, metalness: .3 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.55; scene.add(ground);
  // city lights on the hills around
  const n = mobile ? 900 : 2000, cp = new Float32Array(n * 3), cc = new Float32Array(n * 3), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = 14 + Math.random() * 35;
    const y = -.5 + Math.max(0, Math.sin(a * 3 + r * .2) * 2.5 + Math.sin(a * 7) * 1.2 + 1.5) * (r / 30);
    cp.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
    col.set(Math.random() < .8 ? '#ffc27a' : '#dfe8ff'); cc.set([col.r, col.g, col.b], i * 3);
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  scene.add(new THREE.Points(cg, new THREE.PointsMaterial({ size: .09, vertexColors: true, transparent: true, opacity: .9, depthWrite: false })));
  scene.add(new THREE.HemisphereLight('#7c8db8', '#0a0d16', .55));
  const key = new THREE.PointLight('#ffffff', 30, 30); key.position.set(4, 6, 6); scene.add(key);
  const glow = new THREE.PointLight('#00a1de', 0, 14); glow.position.set(0, 2, 0); scene.add(glow);

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);

  let p = 0, t = 0, running = false, raf = 0, last = 0;
  const tmp = new THREE.Color();
  function draw() {
    const ang = -.9 + p * 1.8, dist = (mobile ? 24 : 17) - p * 3;
    cam.position.set(Math.sin(ang) * dist, 2.2 + p * 1.5, Math.cos(ang) * dist);
    cam.lookAt(mobile ? 0 : -4.6, mobile ? 3.4 : 1.6, 0);
    // bands switch on one by one (p 0.05..0.45), then the colours cycle
    const cyc = Math.max(0, p - .45) * 8 + t * .25 * (p > .45 ? 1 : 0);
    bands.forEach((b, i) => {
      const on = Math.min(1, Math.max(0, (p - .05 - i * .07) / .06));
      const k = Math.floor(cyc + i * .5) % 4, f = (cyc + i * .5) % 1;
      tmp.copy(p > .45 ? COLORS[k] : COLORS[0]).lerp(COLORS[(k + 1) % 4], p > .45 ? f * f : 0);
      b.material.emissive.copy(tmp).multiplyScalar(on * .85);
    });
    glow.color.copy(bands[0].material.emissive); glow.intensity = 12 * Math.min(1, p * 3);
    renderer.render(scene, cam);
  }
  function frame(now) { t += Math.min(.05, (now - last) / 1000); last = now; draw(); if (running) raf = requestAnimationFrame(frame); }
  return {
    setProgress(v) { p = v; if (!running) draw(); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); }
  };
}

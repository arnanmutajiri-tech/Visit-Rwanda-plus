import * as THREE from 'three';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-110m.json';
import borders from './borders.json';

/* Scroll intro: golden sea of clouds -> night globe turning to Africa -> dive into Rwanda -> a thousand misty hills.
   Three small scenes; a cloud veil hides each cut. setProgress(p) drives everything. */

const D2R = Math.PI / 180;
const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*vn(p); p=p*2.02+vec2(1.7,9.2); a*=.5; } return v; }`;
const FULL_VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

/* ---------- A: sea of clouds at sunrise ---------- */
function cloudScene() {
  const scene = new THREE.Scene();
  const U = { uTime: { value: 0 }, uP: { value: 0 }, uAspect: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, vertexShader: FULL_VS, depthWrite: false, depthTest: false,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime, uP, uAspect; ${NOISE}
    void main(){
      vec2 uv = vUv; float hz = .52 + uP*.1;           // horizon drops as we climb
      vec3 skyT = vec3(.13,.16,.33), skyM = vec3(.96,.55,.36), skyH = vec3(1.,.82,.55);
      float sy = clamp((uv.y-hz)/(1.-hz),0.,1.);
      vec3 col = mix(skyH, skyM, smoothstep(0.,.35,sy)); col = mix(col, skyT, smoothstep(.3,1.,sy));
      vec2 sun = vec2(.62, hz+.05); vec2 d = (uv-sun)*vec2(uAspect,1.);
      col += vec3(1.,.85,.55)*(.9*exp(-length(d)*9.) + .35*exp(-length(d)*2.5));
      if (uv.y < hz) {
        float depth = (hz-uv.y);
        float z = .25/max(depth,.002);                 // perspective plane
        vec2 q = vec2((uv.x-.5)*uAspect*z, z + uTime*.35 + uP*6.);
        float n = fbm(q*.9) + .5*fbm(q*2.3 - uTime*.05);
        float lit = smoothstep(.55,1.2,n);
        vec3 shade = mix(vec3(.55,.45,.55), vec3(1.,.9,.78), lit);
        shade += vec3(1.,.7,.45)*.35*exp(-abs(uv.x-sun.x)*4.)*smoothstep(.2,0.,depth);
        float fog = smoothstep(.0,.12,depth);
        col = mix(col*vec3(1.,.95,.9), shade, fog*.95 + (1.-fog)*.5);
      }
      // a few near puffs drifting past
      for (int i=0;i<5;i++){ float fi=float(i);
        vec2 c = vec2(fract(.2+fi*.37 - uTime*.01 - uP*(.4+fi*.1)), .18+fi*.06);
        vec2 e = (uv-c)*vec2(uAspect*.7,2.2);
        float puff = smoothstep(.55,.1,length(e) - .25*fbm(uv*6.+fi));
        col = mix(col, vec3(1.,.93,.84), puff*.55); }
      gl_FragColor = vec4(col,1.);
    }`
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; scene.add(q);
  return { scene, U };
}

/* ---------- B: night globe in gold ---------- */
// transparent overlay drawn on top of the real Earth: faint borders in Africa, Rwanda in gold
function globeTexture(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
  const geo = feature(countries, countries.objects.countries);
  const ring = (r) => { let prev = null, sh = 0; r.forEach(([lon, lat], i) => { if (prev !== null) { if (lon - prev > 180) sh -= 360; else if (prev - lon > 180) sh += 360; } prev = lon; i ? g.lineTo(X(lon + sh), Y(lat)) : g.moveTo(X(lon + sh), Y(lat)); }); g.closePath(); };
  const polys = (f) => f.geometry ? (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) : [];
  geo.features.forEach((f) => {
    if (!AFRICA.has(+f.id)) return;
    g.beginPath(); polys(f).forEach((p) => p.forEach(ring));
    g.fillStyle = 'rgba(255,214,140,.14)'; g.fill();
    g.strokeStyle = 'rgba(255,236,200,.55)'; g.lineWidth = 1.3; g.stroke();
  });
  g.beginPath(); borders.rw.forEach((p) => ring(p[0]));
  g.shadowColor = '#ffcf6a'; g.shadowBlur = 16; g.fillStyle = 'rgba(255,207,106,.85)'; g.fill();
  g.shadowBlur = 0; g.strokeStyle = '#fff2c8'; g.lineWidth = 1.6; g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// ISO numeric ids of African countries (110m set)
const AFRICA = new Set([12, 24, 72, 108, 120, 140, 148, 174, 178, 180, 204, 226, 231, 232, 262, 266, 270, 288, 324, 384, 404, 426, 430, 434, 450, 454, 466, 478, 504, 508, 516, 562, 566, 624, 646, 686, 694, 706, 710, 716, 728, 729, 732, 748, 768, 788, 800, 818, 834, 854, 894]);

function globeScene(mobile) {
  const scene = new THREE.Scene();
  const tex = globeTexture(mobile ? 2048 : 4096, mobile ? 1024 : 2048);
  const L = new THREE.TextureLoader(), load = (n, srgb) => { const t = L.load(`img/earth/${n}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshPhongMaterial({
    map: load('day', true), specularMap: load('spec'), normalMap: load('normal'), normalScale: new THREE.Vector2(.6, .6),
    specular: new THREE.Color('#1c2836'), shininess: 25, emissiveMap: load('lights', true), emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: .35
  }));
  const overlay = new THREE.Mesh(new THREE.SphereGeometry(1.003, 128, 96), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .3 }));
  const spin = new THREE.Group(); spin.add(earth, overlay); scene.add(spin);
  // stars
  const N = 2500, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(30 + Math.random() * 20); sp.set([v.x, v.y, v.z], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff1d6, size: .06, transparent: true, opacity: .8, depthWrite: false })));
  const sun = new THREE.DirectionalLight(0xffffff, 3.4); sun.position.set(-1.5, 1.2, 4); scene.add(sun);
  scene.add(new THREE.AmbientLight(0x8098b8, .5));
  // Rwanda beacon
  const lat = -1.95, lon = 29.9;
  const phi = (90 - lat) * D2R, th = (lon + 180) * D2R;
  const rw = new THREE.Vector3(-Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
  const beacon = new THREE.Mesh(new THREE.CircleGeometry(.011, 32), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  beacon.position.copy(rw).multiplyScalar(1.006); beacon.lookAt(rw.clone().multiplyScalar(2)); spin.add(beacon);
  // rotation that brings Rwanda to face the camera (+z)
  const face = new THREE.Quaternion().setFromUnitVectors(rw, new THREE.Vector3(0, 0, 1));
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .12);
  const qEnd = tilt.clone().multiply(face);
  const qStart = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.25).multiply(qEnd);
  return { scene, spin, beacon, overlay, rw, qStart, qEnd };
}

/* ---------- C: a thousand hills in morning mist ---------- */
function height(x, z) {
  let h = 0, a = 1, f = .09;
  for (let i = 0; i < 5; i++) { h += a * (Math.sin(x * f + i * 1.7) * Math.cos(z * f * 1.13 - i * .9) + .5 * Math.sin((x + z) * f * .7 + i)); a *= .48; f *= 2.05; }
  return h * 2.2 + Math.sin(x * .03) * 1.5;
}
function hillsScene(mobile) {
  const scene = new THREE.Scene();
  const fogC = new THREE.Color('#f1d3a2'); scene.fog = new THREE.FogExp2(fogC, .022); scene.background = fogC;
  const seg = mobile ? 160 : 280, S = 200;
  const g = new THREE.PlaneGeometry(S, S, seg, seg); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [], c = new THREE.Color();
  const deep = new THREE.Color('#1d4a26'), mid = new THREE.Color('#3f7d34'), top = new THREE.Color('#a7b85a'), tea = new THREE.Color('#5c9a3c');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = height(x, z); pos.setY(i, y);
    const t = THREE.MathUtils.clamp((y + 3) / 7, 0, 1);
    c.copy(deep).lerp(mid, Math.min(1, t * 1.6)).lerp(top, Math.max(0, t - .6) * 1.6);
    if (Math.sin(y * 9) > .55 && t > .25 && t < .7) c.lerp(tea, .45); // terrace bands on the slopes
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })));
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ color: '#8fb3c0', roughness: .12, metalness: .55 }));
  lake.rotation.x = -Math.PI / 2; lake.position.y = -2.6; scene.add(lake);
  const sun = new THREE.DirectionalLight(0xffd59a, 2.6); sun.position.set(-20, 14, -40); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x2b4a2a, 1.1));
  // valley mist layers
  const mistU = { uTime: { value: 0 } };
  const mistM = new THREE.ShaderMaterial({
    uniforms: mistU, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vW; uniform float uTime; ${NOISE}
      void main(){ float n=fbm(vW.xz*.05+vec2(uTime*.02,0.)); float a=smoothstep(.45,.8,n)*.55;
        a*=smoothstep(.5,.35,length(vUv-.5)); gl_FragColor=vec4(vec3(1.,.95,.88),a); }`
  });
  [-1.2, -.2, .9].forEach((y, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mistM); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2 + i; scene.add(m); });
  // golden motes in the light
  const N = mobile ? 250 : 600, mp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) mp.set([(Math.random() - .5) * 40, Math.random() * 8, -Math.random() * 60 + 20], i * 3);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xffe2a0, size: .09, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  scene.add(motes);
  return { scene, mistU, motes };
}

/* ---------- cloud veil that hides each cut ---------- */
function veil() {
  const U = { uCover: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uTint: { value: new THREE.Color('#fff1dc') } };
  const scene = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: FULL_VS,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uCover, uTime, uAspect; uniform vec3 uTint; ${NOISE}
      void main(){ vec2 p=(vUv-.5)*vec2(uAspect,1.); float r=length(p);
        vec2 q=p*(2.5-uCover*1.2)+vec2(0.,uTime*.15);
        float n=fbm(q*2.)*.75 + .25*(1.-r);
        float a=smoothstep(1.-uCover*1.25, 1.15-uCover*1.25, n + uCover*.35);
        vec3 c=mix(uTint*.92, uTint, fbm(q*4.+3.));
        gl_FragColor=vec4(c, a*smoothstep(0.,.05,uCover)); }`
  }));
  m.frustumCulled = false; scene.add(m);
  return { scene, U };
}

export function createFly(canvas, { mobile, pin }) {
  const pv = new THREE.Vector3();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.3 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const cam = new THREE.PerspectiveCamera(40, 1, .05, 400);
  const A = cloudScene(), V = veil();
  // the globe and the hills are built only when needed (or when the browser is idle), so the page opens fast
  let B = null, C = null;
  const needB = () => B || (B = globeScene(mobile)), needC = () => C || (C = hillsScene(mobile));
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  setTimeout(() => idle(() => { needB(); idle(() => needC(), { timeout: 3000 }); }, { timeout: 3000 }), 1800);
  let p = 0, t = 0, running = false, raf = 0, last = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    A.U.uAspect.value = V.U.uAspect.value = w / h;
  }
  resize(); addEventListener('resize', resize);
  const q = new THREE.Quaternion();

  function draw() {
    renderer.clear();
    // veil peaks at the two cuts
    const cut1 = .24, cut2 = .6;
    const cover = Math.max(ss(p, cut1 - .08, cut1) * (1 - ss(p, cut1, cut1 + .07)), ss(p, cut2 - .08, cut2) * (1 - ss(p, cut2, cut2 + .08)));
    V.U.uCover.value = cover; V.U.uTime.value = t;
    if (p < cut1) {
      if (pin) pin.style.opacity = 0;
      A.U.uTime.value = t; A.U.uP.value = p / cut1;
      renderer.render(A.scene, ortho);
    } else if (p < cut2) {
      const k = (p - cut1) / (cut2 - cut1); needB();
      q.slerpQuaternions(B.qStart, B.qEnd, ss(k, 0, .7)); B.spin.quaternion.copy(q);
      const zoom = ss(k, .45, 1);
      cam.fov = 40; cam.updateProjectionMatrix();
      const dist = 3.6 - zoom * 2.25, ox = (mobile ? 0 : -.16) * dist, oy = (mobile ? -.13 : -.07) * dist;
      cam.position.set(ox, oy, dist); cam.lookAt(ox, oy, 0);
      B.beacon.scale.setScalar(1 + (Math.sin(t * 3) * .5 + .5) * .5);
      B.overlay.material.opacity = .3 + .7 * ss(k, .3, .75);
      renderer.render(B.scene, cam);
      if (pin) {
        pv.copy(B.rw).multiplyScalar(1.006).applyQuaternion(B.spin.quaternion).project(cam);
        const on = ss(k, .55, .78) * (1 - ss(k, .93, 1));
        pin.style.opacity = on; pin.style.transform = `translate(${(pv.x * .5 + .5) * canvas.clientWidth}px,${(-pv.y * .5 + .5) * canvas.clientHeight}px)`;
      }
    } else {
      if (pin) pin.style.opacity = 0;
      const k = (p - cut2) / (1 - cut2); needC();
      C.mistU.uTime.value = t;
      const z = 40 - k * 70, y = 5.5 + ss(k, .65, 1) * 22;
      cam.fov = 50; cam.updateProjectionMatrix();
      cam.position.set(Math.sin(k * 3) * 3, y + Math.max(0, height(0, z) * .3), z);
      cam.lookAt(Math.sin(k * 3 + .3) * 3, y - 2.5 - ss(k, .65, 1) * 22, z - 14 + ss(k, .65, 1) * 12);
      C.motes.position.z = -k * 50;
      renderer.render(C.scene, cam);
    }
    if (cover > .002) { renderer.clearDepth(); renderer.render(V.scene, ortho); }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; draw();
    if (running) raf = requestAnimationFrame(frame);
  }
  return {
    setProgress(v) { p = v; if (!running) draw(); },
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    render() { draw(); }
  };
}

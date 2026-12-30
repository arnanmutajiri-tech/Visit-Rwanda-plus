import { initKit, initFullView } from './kit.js';
import { REGIONS, SAMPLE_MENU } from './data.js';
import { createMap } from './mapimg.js';
import { createDepthView } from './depthview.js';
import { createWeather } from './weather.js';

initFullView();

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const rwf = (n) => n.toLocaleString('en-US') + ' RWF';
const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h${r ? ' ' + r + 'm' : ''}` : `${r}m`; };
gsap.registerPlugin(ScrollTrigger);

let lenis = null;
if (!reduced) { lenis = new Lenis({ lerp: .09 }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const go = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.3 }) : scrollTo(0, typeof y === 'number' ? y : y.offsetTop));
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href'); const el = id === '#top' ? 0 : $(id); if (el !== null) { e.preventDefault(); go(el); } }));
{ const nav = $('[data-nav]'); let last = 0; addEventListener('scroll', () => { const y = scrollY; nav.classList.toggle('hide', y > last && y > 300); last = y; }, { passive: true }); }

const explore = $('[data-explore]');

/* fly-in intro: clouds, globe, Rwanda, hills */
{
  const sec = $('[data-fly]');
  if (reduced) sec.hidden = true;
  else {
    // four HD photos with the depth push-in: space, Earth, down through the clouds, the volcanoes
    let fly = null; const pin = $('[data-fly-pin]');
    const hd = (n, focus, zoom, amount) => ({ src: `img/hd/${n}.webp`, srcM: `img/hd/${n}-m.webp`, depth: `img/hd/${n}-depth.png`, focus, zoom, amount });
    try { fly = createDepthView($('.fly-stage', sec), { mobile, amount: 1.1, vignette: .3, layers: [hd('vr-space', [.39, .5], 2.2, .25), hd('vr-earth', [.568, .44], 2, .5), hd('vr-clouds', [.5, .45], 1.2), hd('vr-volcanoes', [.56, .62], .8)] }); } catch (e) { console.warn(e); }
    const steps = $$('[data-fs]', sec), flash = $('[data-fly-flash]'), cue = $('.fly-cue', sec);
    const RANGES = [[0, .46], [.52, .72], [.78, .9], [.92, 1.01]];
    const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const upd = (p) => {
      fly && fly.setProgress(p, .32);
      if (fly && pin) { const k = (p - .25) / .25, on = k > 0 && k < 1 ? sm(k, .3, .55) * (1 - sm(k, .62, .72)) : 0;
        pin.style.opacity = on; if (on > 0) { const [x, y] = fly.project(.568, .44); pin.style.transform = `translate(${x}px,${y}px)`; const flip = innerWidth < 820 && x > innerWidth - 130; $$('b, small', pin).forEach((n) => n.classList.toggle('flip', flip)); } }
      steps.forEach((el, i) => { const [a, b] = RANGES[i]; const o = (i === 0 ? 1 : sm(p, a, a + .04)) * (b > 1 ? 1 : 1 - sm(p, b - .04, b));
        el.style.opacity = o; el.style.visibility = o > .01 ? 'visible' : 'hidden'; el.style.transform = `translateY(${(1 - o) * 24}px)`; });
      flash.style.opacity = sm(p, .95, 1); cue.style.opacity = 1 - sm(p, 0, .04);
    };
    upd(0);
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: (s) => upd(s.progress) });
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (s) => fly && (s.isActive ? fly.start() : fly.stop()) });
    if (fly && scrollY < sec.offsetHeight) fly.start();
  }
}
const STEPS = REGIONS.length + 1;
const stepY = (i) => explore.offsetTop + (explore.offsetHeight - innerHeight) * ((i + .5) / STEPS);
let map = null, mapTried = false;
// build the 3D map only when the explore section gets near (keeps the first load light)
const ensureMap = () => { if (mapTried) return map; mapTried = true;
  try { map = createMap($('[data-map]'), { mobile, onPick: (r) => go(stepY(REGIONS.indexOf(r) + 1)) }); map.setStop(Math.max(0, cur), true); } catch (e) { console.warn(e); }
  return map; };

const weather = createWeather($('.stage', explore), { mobile });

/* step buttons */
const stepsEl = $('[data-steps]');
['Rwanda', ...REGIONS.map((r) => r.name)].forEach((n, i) => {
  const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.textContent = n;
  b.addEventListener('click', () => go(i ? stepY(i) : explore.offsetTop)); li.append(b); stepsEl.append(li);
});

/* region panel */
let region = null, filter = 'All';
const panel = $('[data-panel]');
function renderPlaces() {
  const ul = $('[data-places]'); ul.textContent = '';
  region.places.filter((p) => filter === 'All' || (filter === 'Stay' ? p.kind === 'Stay' : p.kind !== 'Stay')).forEach((p) => {
    const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = '<span class="k"></span><span><b></b><small></small></span><span class="go">Open</span>';
    $('.k', b).textContent = p.kind; $('.k', b).classList.add(p.kind); $('b', b).textContent = p.name; $('small', b).textContent = p.area;
    b.addEventListener('click', () => openPlace(p, region));
    li.append(b); ul.append(li);
  });
  if (!ul.children.length) { const li = document.createElement('li'); li.className = 'muted'; li.textContent = 'Places to eat here are inside the lodges. Open a lodge to order dinner ahead.'; ul.append(li); }
  if (!reduced) gsap.from(ul.children, { x: 30, autoAlpha: 0, stagger: .05, duration: .5, ease: 'power3.out' });
}
$$('[data-tabs] button').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.k; $$('[data-tabs] button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); renderPlaces(); }));
function showStep(i, instant) {
  map && map.setStop(i, instant);
  weather.set(i ? REGIONS[i - 1].id : 'rwanda');
  $$('button', stepsEl).forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
  // on a phone the region buttons sit in a row above the map: show them once a region is open, with the current one in view
  stepsEl.classList.toggle('on', i > 0);
  if (mobile) { const b = $$('button', stepsEl)[i]; stepsEl.scrollTo({ left: b.offsetLeft - (stepsEl.clientWidth - b.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); }
  const hero = $('[data-hero]');
  gsap.to(hero, { autoAlpha: i ? 0 : 1, y: i ? -30 : 0, duration: instant ? 0 : .6 });
  gsap.to('[data-cue]', { autoAlpha: i ? 0 : 1, duration: .4 });
  if (!i) { gsap.to(panel, { autoAlpha: 0, x: 40, duration: instant ? 0 : .5 }); region = null; return; }
  region = REGIONS[i - 1]; filter = 'All'; $$('[data-tabs] button').forEach((x, k) => x.setAttribute('aria-pressed', k ? 'false' : 'true'));
  $('[data-r-kicker]').textContent = `${String(i).padStart(2, '0')} · ${region.kicker}`;
  $('[data-r-name]').textContent = region.name; $('[data-r-line]').textContent = region.line;
  showPhotos(region);
  $('[data-r-drive]').textContent = region.drive ? `About ${hm(region.drive)} by road from Kigali` : 'You land here, at Kigali International Airport';
  renderPlaces();
  if (instant || reduced) gsap.set(panel, { autoAlpha: 1, x: 0 });
  else gsap.fromTo(panel, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: .7, delay: .35, ease: 'power3.out' });
}
/* region photos: fade between them, auto-advance while the panel is open */
const rImg = $('[data-r-img]'), rDots = $('[data-r-dots]'); let pIdx = 0, pTimer = 0;
function setPhoto(r, i) {
  pIdx = i; const ph = r.photos[i];
  rImg.classList.add('out');
  const next = new Image(); next.src = `img/${ph.src}-s.webp`;
  const swap = () => { rImg.src = next.src; rImg.alt = ph.alt; rImg.classList.remove('out'); };
  next.decode().then(swap, swap);
  $$('button', rDots).forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
}
function showPhotos(r) {
  rDots.textContent = ''; clearInterval(pTimer);
  r.photos.forEach((ph, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Photo ${i + 1}: ${ph.alt}`);
    b.addEventListener('click', () => { clearInterval(pTimer); setPhoto(r, i); }); rDots.append(b);
  });
  setPhoto(r, 0);
  if (!reduced && r.photos.length > 1) pTimer = setInterval(() => region === r && setPhoto(r, (pIdx + 1) % r.photos.length), 4200);
}

/* reel: every region photo in one horizontal strip, scrubbed by scroll on desktop */
{
  const track = $('[data-reel-track]');
  REGIONS.forEach((r) => r.photos.forEach((ph) => {
    const f = document.createElement('figure'); f.className = 'shot';
    f.innerHTML = '<img loading="lazy" decoding="async"><figcaption><b></b><span></span></figcaption>';
    const img = $('img', f); img.src = `img/${ph.src}${mobile && !window.tvRatio ? '-s' : ''}.webp`; img.alt = ph.alt;
    $('b', f).textContent = r.name; $('span', f).textContent = ph.alt;
    f.style.setProperty('--ar', ph.ar);
    track.append(f);
  }));
  if (!reduced && !mobile) {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '[data-reel]', start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true } });
    $$('.shot img', track).forEach((img) => gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: '[data-reel]', start: 'top top', end: 'bottom bottom', scrub: true } }));
    gsap.from('.reel-head > *', { y: 50, autoAlpha: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '[data-reel]', start: 'top 70%' } });
  }
}

let cur = -1;
ScrollTrigger.create({
  trigger: explore, start: 'top top', end: 'bottom bottom',
  onUpdate: (s) => { const i = Math.min(STEPS - 1, Math.floor(s.progress * STEPS)); if (i !== cur) { cur = i; showStep(i); } }
});
ScrollTrigger.create({ trigger: explore, start: 'top 250%', end: 'bottom top', onEnter: ensureMap, onEnterBack: ensureMap });
ScrollTrigger.create({ trigger: explore, start: 'top bottom', end: 'bottom top', onToggle: (s) => { if (s.isActive) ensureMap(); map && (s.isActive ? map.start() : map.stop()); } });
showStep(0, true); cur = 0;
if (!reduced) gsap.from('[data-hero] > *', { y: 40, autoAlpha: 0, stagger: .1, duration: 1.1, ease: 'power3.out', delay: .2 });

/* place drawer + order ahead */
const drawer = $('[data-drawer]');
let place = null, placeRegion = null; const cart = new Map();
const today = new Date(); $('[data-d-date]').value = today.toISOString().slice(0, 10); $('[data-d-date]').min = today.toISOString().slice(0, 10);
function openPlace(p, r) {
  place = p; placeRegion = r; cart.clear();
  $('[data-d-kicker]').textContent = `${p.kind} · ${p.area}, ${r.name}`;
  $('[data-d-name]').textContent = p.name; $('[data-d-note]').textContent = p.note;
  const dp = $('[data-d-photo]'), ph = p.kind === 'Stay' ? r.photos[0] : { src: 'food', alt: 'Brochettes, isombe, grilled tilapia and fried plantains on a table' };
  dp.src = `img/${ph.src}-s.webp`; dp.alt = ph.alt; dp.hidden = false;
  const link = $('[data-d-link]'); if (p.url) { link.hidden = false; link.href = p.url; } else link.hidden = true;
  $('[data-d-menu-title]').textContent = p.kind === 'Stay' ? 'Book extras before you arrive' : 'Order ahead';
  const ul = $('[data-d-menu]'); ul.textContent = '';
  SAMPLE_MENU[p.kind].forEach((m) => {
    const li = document.createElement('li');
    li.innerHTML = '<span><b></b><small></small></span><span class="qty"><button type="button" aria-label="Remove one">−</button><output>0</output><button type="button" aria-label="Add one">+</button></span>';
    $('b', li).textContent = m.name; $('small', li).textContent = rwf(m.price);
    const [minus, plus] = $$('button', li), out = $('output', li);
    const set = (n) => { n = Math.max(0, Math.min(9, n)); n ? cart.set(m, n) : cart.delete(m); out.textContent = n; li.classList.toggle('has', n > 0); total(); };
    minus.addEventListener('click', () => set((cart.get(m) || 0) - 1)); plus.addEventListener('click', () => set((cart.get(m) || 0) + 1));
    ul.append(li);
  });
  $('[data-d-done]').hidden = true; total();
  drawer.showModal(); lenis && lenis.stop();
  if (!reduced) gsap.fromTo('.d-inner', { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .5, ease: 'power3.out' });
}
function total() { let t = 0; cart.forEach((n, m) => (t += n * m.price)); $('[data-d-total]').textContent = rwf(t); $('[data-d-send]').disabled = t === 0; return t; }
const close = () => { drawer.close(); };
$('[data-d-close]').addEventListener('click', close);
drawer.addEventListener('close', () => lenis && lenis.start());
drawer.addEventListener('click', (e) => { if (e.target === drawer) close(); });

/* trip */
const trip = JSON.parse(sessionStorage.getItem('trip') || '[]');
function saveTrip() { sessionStorage.setItem('trip', JSON.stringify(trip)); renderTrip(); }
function renderTrip() {
  const list = $('[data-trip]'); $$('.stop', list).forEach((n) => n.remove());
  $('[data-empty]').hidden = trip.length > 0; $('[data-copy]').disabled = !trip.length; $('[data-trip-count]').textContent = trip.length;
  const order = REGIONS.map((r) => r.id);
  trip.slice().sort((a, b) => order.indexOf(a.region) - order.indexOf(b.region) || a.date.localeCompare(b.date)).forEach((s) => {
    const d = document.createElement('article'); d.className = 'stop';
    d.innerHTML = '<p class="k"></p><h3></h3><p class="items"></p><p class="when"></p><span class="code"></span><button type="button" class="rm">Remove</button>';
    $('.k', d).textContent = `${s.regionName} · ${s.kind}`; $('h3', d).textContent = s.place;
    $('.items', d).textContent = `${s.items.join(', ')} · ${rwf(s.total)}`;
    $('.when', d).textContent = `${new Date(s.date + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} at ${s.time}, for ${s.people}`;
    $('.code', d).textContent = s.code;
    $('.rm', d).addEventListener('click', () => { trip.splice(trip.indexOf(s), 1); saveTrip(); });
    list.append(d);
  });
}
$('[data-d-send]').addEventListener('click', () => {
  const items = []; cart.forEach((n, m) => items.push(`${n}× ${m.name}`));
  const s = { place: place.name, kind: place.kind, region: placeRegion.id, regionName: placeRegion.name, items, total: total(),
    date: $('[data-d-date]').value || today.toISOString().slice(0, 10), time: $('[data-d-time]').value || '19:00', people: $('[data-d-people]').value,
    code: 'RW-' + Math.random().toString(36).slice(2, 7).toUpperCase() };
  trip.push(s); saveTrip();
  const done = $('[data-d-done]'); done.hidden = false;
  done.textContent = `Added to your trip, ${s.code}. ${place.name} would see this order before you arrive.`;
  if (!reduced) { gsap.from(done, { y: 10, autoAlpha: 0, duration: .4 }); gsap.fromTo('[data-trip-count]', { scale: 1.8 }, { scale: 1, duration: .5, ease: 'back.out(3)' }); }
  cart.clear(); $$('[data-d-menu] li').forEach((li) => { li.classList.remove('has'); $('output', li).textContent = 0; }); total();
});
$('[data-copy]').addEventListener('click', async () => {
  const text = 'My Rwanda trip\n\n' + trip.map((s) => `${s.regionName}: ${s.place} (${s.kind})\n  ${s.items.join(', ')}\n  ${s.date} ${s.time}, ${s.people} people, ${rwf(s.total)}, ref ${s.code}`).join('\n\n');
  try { await navigator.clipboard.writeText(text); $('[data-copied]').textContent = 'Copied. Paste it into WhatsApp or an email.'; } catch { $('[data-copied]').textContent = 'Could not copy on this browser.'; }
});
renderTrip();
if (!reduced) gsap.from('.trip h2', { y: 60, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.trip', start: 'top 80%' } });

/* peak kit: loader, curtain jumps, section wipes, cursor, magnetic, progress ring, F for full view */
/* Kigali after dark: lit dome + counting facts */
{
  const sec = $('[data-dome]');
  let dome = null, domeTried = false, domeP = 0;
  const ensureDome = () => { if (domeTried) return; domeTried = true; try { const cv = $('[data-dome-canvas]'); const host = cv.parentElement; cv.remove();
    const v = createDepthView(host, { mobile, amount: 1, vignette: .35, className: 'dome-canvas', layers: [{ src: 'img/hd/vr-dome-night.webp', srcM: 'img/hd/vr-dome-night-m.webp', depth: 'img/hd/vr-dome-night-depth.png', focus: [.55, .55] }] });
    dome = { setProgress: (q) => v.setImage(0, q * .85), start: () => v.start(), stop: () => v.stop() }; dome.setProgress(domeP); } catch (e) { console.warn(e); } };
  ScrollTrigger.create({ trigger: sec, start: 'top 250%', end: 'bottom top', onEnter: ensureDome, onEnterBack: ensureDome });
  const facts = $$('[data-facts] > div'), nums = $$('[data-count]');
  const sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const lede = $('.dome-copy .lede', sec), word = $('[data-dome-word]', sec);
  const upd = (p) => {
    domeP = p; dome && dome.setProgress(p);
    word.style.setProperty('--fill', (reduced ? 100 : Math.min(100, Math.max(0, (p - .04) / .24 * 100))) + '%'); word.style.opacity = reduced ? .25 : .9 - .75 * sm(p, .28, .36);
    lede.style.opacity = reduced ? 0 : 1 - sm(p, .22, .3);
    facts.forEach((f, i) => { const k = reduced ? 1 : sm(p, .3 + i * .12, .38 + i * .12); f.style.opacity = k; f.style.transform = `translateY(${(1 - k) * 30}px)`;
      nums[i].textContent = fmt(+nums[i].dataset.count * (reduced ? 1 : sm(p, .3 + i * .12, .46 + i * .12))); });
  };
  upd(reduced ? 1 : 0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', scrub: reduced ? false : .5, onUpdate: (s) => upd(reduced ? 1 : s.progress) });
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (s) => { if (s.isActive) ensureDome(); dome && !reduced && (s.isActive ? dome.start() : dome.stop()); } });
}

/* the red line: words light up as you scroll */
{
  const line = $('[data-say-line]');
  const words = line.textContent.split(' ');
  line.textContent = '';
  words.forEach((w) => { const s = document.createElement('span'); s.textContent = w + ' '; line.append(s); });
  if (!reduced) gsap.fromTo($$('span', line), { opacity: .18 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '[data-say]', start: 'top 70%', end: 'bottom 60%', scrub: true } });
}

/* base camps: a fanned photo stack for each region */
{
  const CAMPS = {
    kigali: ['Base camp in Kiyovu', 'Rooftop dinners, galleries and the Genocide Memorial. Most flights land here, so start or finish in the city.', 'City breaks, food, history'],
    volcanoes: ['Base camp in Kinigi', 'The lodges sit at the foot of the volcanoes, close to the park office where gorilla treks begin at dawn.', 'Gorillas, golden monkeys, hikes'],
    kivu: ['Base camp in Rubavu', 'A lakeside town with sandy beaches. Rest your legs after a trek, then take a boat out at sunset.', 'Beaches, boats, slow days'],
    nyungwe: ['Base camp in Gisakura', 'Tea plantations on one side and old rainforest on the other, a short drive from the canopy walk.', 'Chimps, birds, forest trails'],
    akagera: ['Base camp by Lake Ihema', 'Savanna, lakes and the Big Five. Sleep in a tented camp and hear the hippos at night.', 'Safari, Big Five, boat trips']
  };
  const host = $('[data-camps]');
  REGIONS.forEach((r, i) => {
    const c = CAMPS[r.id]; if (!c) return;
    const el = document.createElement('article'); el.className = 'camp';
    el.innerHTML = '<div class="camp-stack"></div><div class="camp-text"><p class="eyebrow"></p><h3></h3><p class="camp-line"></p><p class="camp-best"><span>Best for</span> <b></b></p><p class="camp-drive"></p></div>';
    $('.eyebrow', el).textContent = `${String(i + 1).padStart(2, '0')} · ${r.name}`;
    $('h3', el).textContent = c[0]; $('.camp-line', el).textContent = c[1]; $('b', el).textContent = c[2];
    $('.camp-drive', el).textContent = r.drive ? `About ${hm(r.drive)} by road from Kigali` : 'Kigali International Airport is 20 minutes away';
    const stack = $('.camp-stack', el);
    r.photos.slice(0, 3).forEach((ph, k) => { const im = new Image(); im.src = `img/${ph.src}-s.webp`; im.alt = ph.alt; im.loading = 'lazy'; im.decoding = 'async'; im.className = 'cs' + k; stack.append(im); });
    host.append(el);
    if (!reduced) {
      gsap.fromTo($$('img', stack), { rotate: 0, x: 0, y: 40 }, { rotate: (k) => [-7, 5, -2][k], x: (k) => [-30, 34, 0][k], y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'center 50%', scrub: true } });
      gsap.from($('.camp-text', el), { y: 50, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 75%' } });
    }
  });
}

initKit({ lenis: () => lenis, topLabel: 'Rwanda', menuExtra: [['#contact', 'Contact']] });

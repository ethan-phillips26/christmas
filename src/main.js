import './style.css';
import * as THREE from 'three';
import {
  initModels, cv, canvasTex, loadImage, imgTex, makeStudioEnv, makeDiscLabel, makeRainbowTexture,
  makeShadowTexture, buildCase, buildDisc, buildPlayer, PLAYER, DISC_SEAT,
} from './models.js';
import { TRACKS, BUY_URL, PRICE_NOTE, IMG, SPOTIFY_URL, APPLE_MUSIC_URL } from './config.js';
import { startSnow } from './snow.js';

const TAU = Math.PI * 2;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dur = (s) => (reduce ? s * 0.25 : s);
const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ page chrome */
startSnow($('snow'));

$('nowArt').src = IMG.cover;
$('spotifyLink').href = SPOTIFY_URL;
$('appleLink').href = APPLE_MUSIC_URL;

(function buildTrackList() {
  const ol = $('trackList');
  TRACKS.forEach((t, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.title;
    b.addEventListener('click', () => startTrack(i));
    li.appendChild(b);
    ol.appendChild(li);
  });
})();

(function buildBuy() {
  const a = $('buyBtn');
  if (BUY_URL) {
    a.href = BUY_URL;
    a.target = '_blank';
    a.rel = 'noopener';
  } else {
    a.removeAttribute('href');
    a.setAttribute('aria-disabled', 'true');
    a.textContent = 'CD coming soon';
  }
  $('buyFine').textContent = PRICE_NOTE;
})();

function toast(msg) {
  $('toast').textContent = msg;
}

/* ------------------------------------------------------------------ renderer */
const stageEl = $('stage');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  renderer = null;
}
if (!renderer) {
  $('loading').remove();
  const img = document.createElement('img');
  img.src = IMG.cover;
  img.alt = 'A Christmas in J Street album cover';
  img.className = 'fallback';
  stageEl.appendChild(img);
  stageEl.style.height = 'auto';
  stageEl.style.cursor = 'default';
  const { startFallback } = await import('./fallback.js');
  startFallback();
  // stop here: everything below needs WebGL
  await new Promise(() => {});
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
initModels(renderer);
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
scene.environment = makeStudioEnv(renderer);
scene.environmentIntensity = 1.15;

const key = new THREE.DirectionalLight(0xffe2b8, 1.7);
key.position.set(3, 5, 6);
scene.add(key);
const rimR = new THREE.PointLight(0xff4d4d, 10, 14);
rimR.position.set(-5, 2, -2);
scene.add(rimR);
const rimG = new THREE.PointLight(0x4dff9a, 7, 14);
rimG.position.set(5, 1.5, -3);
scene.add(rimG);

/* ------------------------------------------------------------------ audio / player state */
const audio = new Audio();
audio.preload = 'auto';
audio.volume = 0.9;
const pl = {
  index: 0,
  playing: false,
  demo: false,
  demoT: 0,
  demoDur: 24,
  loaded: false,
  startedOnce: false,
};
const curTime = () => (pl.demo ? pl.demoT : audio.currentTime || 0);
const curDur = () => (pl.demo ? pl.demoDur : Number.isFinite(audio.duration) ? audio.duration : 0);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

audio.addEventListener('ended', () => {
  if (pl.index < TRACKS.length - 1) playTrack(pl.index + 1);
  else {
    pl.playing = false;
    audio.currentTime = 0;
    syncUI();
  }
});
audio.addEventListener('error', () => {
  if (!pl.loaded) return;
  pl.demo = true;
  pl.demoT = 0;
  toast('The MP3 files aren’t added yet, so this is a silent preview.');
  pl.playing = true;
  syncUI();
});

function playTrack(i) {
  pl.index = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
  pl.demo = false;
  pl.demoT = 0;
  pl.startedOnce = true;
  toast('');
  audio.src = TRACKS[pl.index].file;
  const p = audio.play();
  pl.playing = true;
  if (p && p.catch) p.catch((err) => {
    if (err && err.name === 'NotAllowedError') {
      pl.playing = false;
      toast('Press play to start the music.');
      syncUI();
    }
  });
  syncUI();
}
function togglePlay() {
  if (!pl.loaded || busy) return;
  if (!pl.startedOnce) return playTrack(pl.index);
  if (pl.playing) {
    pl.playing = false;
    if (!pl.demo) audio.pause();
  } else {
    pl.playing = true;
    if (!pl.demo) audio.play().catch(() => {});
  }
  syncUI();
}
function stopAudio() {
  pl.playing = false;
  pl.startedOnce = false;
  pl.demo = false;
  pl.demoT = 0;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  toast('');
  syncUI();
}

/* ------------------------------------------------------------------ scene assembly (async) */
let caseObj, discObj, playerObj, shadowCase, shadowPlayer, shadowDisc;
let ready = false;

const CASE_POS = new THREE.Vector3(-2.6, 0.05, 0);
const PLAYER_POS = new THREE.Vector3(2.5, -0.32, 0);
const HELD_POS = new THREE.Vector3(-0.55, 0.15, 1.5);
const DISC_IN_CASE = new THREE.Vector3(DISC_SEAT.x, DISC_SEAT.y, DISC_SEAT.z);
const LID_OPEN_CASE = -2.1;
const LID_OPEN_PLAYER = -1.8;

const dust = (() => {
  const n = 140;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 7;
    pos[i * 3 + 2] = -2 - Math.random() * 5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = cv(64, 64);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,225,150,1)');
  g.addColorStop(0.4, 'rgba(255,200,110,.35)');
  g.addColorStop(1, 'rgba(255,200,110,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    map: canvasTex(c), size: 0.28, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(pts);
  return pts;
})();

async function init() {
  try { await document.fonts.ready; } catch (e) { /* fonts optional */ }
  const [coverImg, backImg, insertImg, discImg, spineImg, spineLeftImg] = await Promise.all([loadImage(IMG.cover), loadImage(IMG.back), loadImage(IMG.insert), loadImage(IMG.disc), loadImage(IMG.spine), loadImage(IMG.spineLeft)]);
  const coverTex = imgTex(coverImg);
  const backTex = imgTex(backImg);

  caseObj = buildCase(coverTex, backTex, spineImg, spineLeftImg, imgTex(insertImg));
  caseObj.root.position.copy(CASE_POS);
  scene.add(caseObj.root);

  discObj = buildDisc(makeDiscLabel(discImg), makeRainbowTexture());
  discObj.position.copy(DISC_IN_CASE);
  caseObj.root.add(discObj);

  playerObj = buildPlayer();
  playerObj.root.position.copy(PLAYER_POS);
  scene.add(playerObj.root);

  const shTex = makeShadowTexture();
  const mkShadow = (w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    return m;
  };
  shadowCase = mkShadow(2.6, 1.0);
  shadowPlayer = mkShadow(4.8, 1.8);
  shadowDisc = mkShadow(1.8, 0.8);
  shadowDisc.visible = false;

  // click targets
  caseObj.lid.traverse((o) => { if (o.isMesh) o.userData.click = 'caseLid'; });
  discObj.traverse((o) => { if (o.isMesh) o.userData.click = 'disc'; });
  for (const [name, b] of Object.entries(playerObj.buttons)) {
    b.group.traverse((o) => { if (o.isMesh) o.userData.click = `btn:${name}`; });
  }

  resize();
  drawLCD(true);
  ready = true;
  $('loading').classList.add('done');
  setTimeout(() => $('loading').remove(), 700);
  setState('closed');
}

/* ------------------------------------------------------------------ tweens */
const tweens = [];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tween(seconds, fn) {
  return new Promise((resolve) => {
    tweens.push({ t0: performance.now(), d: dur(seconds) * 1000, fn, resolve });
  });
}
function stepTweens(now) {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    const p = tw.d <= 0 ? 1 : Math.min(1, (now - tw.t0) / tw.d);
    tw.fn(ease(p), p);
    if (p >= 1) {
      tweens.splice(i, 1);
      tw.resolve();
    }
  }
}
function moveTo(obj, pos, quat, seconds, lift = 0) {
  const p0 = obj.position.clone();
  const q0 = obj.quaternion.clone();
  return tween(seconds, (e) => {
    obj.position.lerpVectors(p0, pos, e);
    obj.position.y += Math.sin(e * Math.PI) * lift;
    obj.quaternion.slerpQuaternions(q0, quat, e);
  });
}
function rotateProp(obj, axis, to, seconds) {
  const from = obj.rotation[axis];
  return tween(seconds, (e) => { obj.rotation[axis] = from + (to - from) * e; });
}

/* ------------------------------------------------------------------ state machine */
let state = 'closed'; // closed | open | held | loaded
let busy = false;
let view = 'case';
const Q_ID = new THREE.Quaternion();
const Q_FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

function setState(s) {
  state = s;
  for (const r of Object.values(rot)) r.user = false;
  view = s === 'closed' || s === 'open' ? 'case' : s === 'held' ? 'held' : 'player';
  renderControls();
  syncUI();
}
async function run(fn) {
  if (busy || !ready) return;
  busy = true;
  resetZoom();
  renderControls();
  try { await fn(); } finally { busy = false; renderControls(); syncUI(); }
}

const A = {
  async openCase() {
    view = 'case';
    await Promise.all([rotateProp(caseObj.lid, 'y', LID_OPEN_CASE, 1.1), spinTo('case', -0.35, 0.12, 1.1)]);
    setState('open');
  },
  async closeCase() {
    await Promise.all([rotateProp(caseObj.lid, 'y', 0, 1.0), spinTo('case', 0.2, 0.05, 1.0)]);
    setState('closed');
  },
  async takeOut() {
    // lift off the hub, then carry to the front
    await moveTo(discObj, new THREE.Vector3(DISC_IN_CASE.x, DISC_IN_CASE.y + 0.1, 0.42), Q_ID, 0.55);
    scene.attach(discObj);
    discSpinReset();
    view = 'held';
    shadowDisc.visible = true;
    setState('held');
    await moveTo(discObj, HELD_POS, Q_ID, 1.0, 0.35);
    Object.assign(rot.disc, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
  },
  async putBack() {
    view = 'case';
    caseObj.root.attach(discObj);
    shadowDisc.visible = false;
    await moveTo(discObj, new THREE.Vector3(DISC_IN_CASE.x, DISC_IN_CASE.y, 0.42), Q_ID, 0.9, 0.2);
    await moveTo(discObj, DISC_IN_CASE, Q_ID, 0.45);
    setState('open');
  },
  async load() {
    view = 'player';
    renderControls();
    const hover = playerObj.root.localToWorld(new THREE.Vector3(0, PLAYER.H / 2 + 0.75, 0.0));
    const flatWorld = playerObj.root.quaternion.clone().multiply(Q_FLAT);
    await Promise.all([
      rotateProp(playerObj.lid, 'x', LID_OPEN_PLAYER, 0.9),
      moveTo(discObj, hover, flatWorld, 1.3, 0.3),
    ]);
    shadowDisc.visible = false;
    playerObj.root.attach(discObj);
    await moveTo(discObj, new THREE.Vector3(0, PLAYER.H / 2 + 0.07, 0), Q_FLAT, 0.7);
    discSpin = 0;
    await rotateProp(playerObj.lid, 'x', 0, 0.75);
    pl.loaded = true;
    setState('loaded');
  },
  async eject() {
    stopAudio();
    pl.loaded = false;
    await rotateProp(playerObj.lid, 'x', LID_OPEN_PLAYER, 0.8);
    const hover = new THREE.Vector3(0, PLAYER.H / 2 + 0.75, 0);
    await moveTo(discObj, hover, Q_FLAT, 0.8);
    scene.attach(discObj);
    shadowDisc.visible = true;
    discSpinReset();
    view = 'held';
    setState('held');
    await Promise.all([
      moveTo(discObj, HELD_POS, Q_ID, 1.2, 0.3),
      rotateProp(playerObj.lid, 'x', 0, 1.0),
    ]);
    Object.assign(rot.disc, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
  },
};

let discSpin = 0;
let discSpinSpeed = 0;
function discSpinReset() { discSpin = 0; discSpinSpeed = 0; }

async function startTrack(i) {
  if (busy || !ready) return;
  pl.index = i;
  const sr = stageEl.getBoundingClientRect();
  if (sr.bottom < 120 || sr.top > innerHeight - 120) stageEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  await run(async () => {
    if (state === 'closed') await A.openCase();
    if (state === 'open') await A.takeOut();
    if (state === 'held') await A.load();
  });
  if (state === 'loaded') playTrack(i);
}

/* ------------------------------------------------------------------ controls UI */
function btn(label, cls, onClick, disabled) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn ${cls || ''}`.trim();
  b.textContent = label;
  if (disabled) b.disabled = true;
  b.addEventListener('click', onClick);
  return b;
}
function renderControls() {
  const box = $('actions');
  box.replaceChildren();
  const off = busy;
  if (state === 'closed') {
    box.append(btn('Open the case', 'primary', () => run(A.openCase), off));
  } else if (state === 'open') {
    box.append(
      btn('Take out the CD', 'primary', () => run(A.takeOut), off),
      btn('Close the case', '', () => run(A.closeCase), off)
    );
  } else if (state === 'held') {
    box.append(
      btn('Put it in the player', 'primary', () => run(A.load), off),
      btn('Put it back', '', () => run(A.putBack), off)
    );
  } else if (state === 'loaded') {
    box.append(btn('Eject the CD', '', () => run(A.eject), off));
  }
  $('transport').hidden = state !== 'loaded';
  document.body.classList.toggle('has-bar', state === 'loaded');
  const zoomHow = isCoarse ? 'pinch to zoom' : `${isMac ? '⌘' : 'Ctrl'} + scroll to zoom`;
  $('hint').textContent = busy ? '…' : ({
    closed: `Drag to turn, ${zoomHow}, or tap the lid.`,
    open: `Drag to look around, ${zoomHow}, or tap the disc.`,
    held: `Drag to turn the disc, ${zoomHow}.`,
    loaded: 'Press play on the deck, or use the bar below.',
  })[state];
  syncViewTools();
}

function syncUI() {
  $('tPlayIcon').innerHTML = pl.playing
    ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>'
    : '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>';
  $('tPlay').setAttribute('aria-label', pl.playing ? 'Pause' : 'Play');
  $('nowTitle').textContent = pl.startedOnce || pl.loaded ? TRACKS[pl.index].title : '—';
  document.querySelectorAll('#trackList li').forEach((li, i) => {
    li.classList.toggle('current', pl.loaded && pl.startedOnce && i === pl.index);
  });
  if (ready) {
    const b = playerObj.buttons.play.icon.material;
    b.map = pl.playing ? playerObj.iconTex.pause : playerObj.iconTex.play;
    b.needsUpdate = true;
  }
}
$('tPlay').addEventListener('click', togglePlay);
$('tNext').addEventListener('click', () => { if (pl.loaded && !busy) playTrack(pl.index + 1); });
$('tPrev').addEventListener('click', () => {
  if (!pl.loaded || busy) return;
  if (curTime() > 3) { if (pl.demo) pl.demoT = 0; else audio.currentTime = 0; } else playTrack(pl.index - 1);
});
let seeking = false;
$('tSeek').addEventListener('input', (e) => {
  seeking = true;
  const t = (e.target.value / 100) * curDur();
  if (pl.demo) pl.demoT = t; else if (curDur()) audio.currentTime = t;
});
$('tSeek').addEventListener('change', () => { seeking = false; });

/* LCD */
let lcdKey = '';
function drawLCD(force) {
  if (!ready) return;
  const status = !pl.loaded ? (state === 'held' ? 'NO DISC' : 'NO DISC') : !pl.startedOnce ? 'READY' : pl.playing ? 'PLAY' : 'PAUSE';
  const trk = pl.loaded ? `TRK ${String(pl.index + 1).padStart(2, '0')}` : 'TRK --';
  const time = pl.loaded && pl.startedOnce ? fmt(curTime()) : '--:--';
  const name = pl.loaded && pl.startedOnce ? TRACKS[pl.index].title.toUpperCase() : 'A CHRISTMAS IN J STREET';
  const k = `${status}|${trk}|${time}|${name}`;
  if (!force && k === lcdKey) return;
  lcdKey = k;
  const c = playerObj.lcdCanvas;
  const x = c.getContext('2d');
  x.fillStyle = '#06130d';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#ffd24a';
  x.shadowColor = '#ffb300';
  x.shadowBlur = 6;
  x.textBaseline = 'middle';
  x.font = '700 30px Overpass, ui-monospace, monospace';
  x.textAlign = 'left';
  x.fillText(trk, 16, 28);
  x.textAlign = 'right';
  x.fillText(time, c.width - 16, 28);
  x.textAlign = 'center';
  x.font = '700 21px Overpass, ui-monospace, monospace';
  const maxChars = 24;
  x.fillText(name.length > maxChars ? name.slice(0, maxChars - 1) + '…' : name, c.width / 2, 66);
  x.font = '700 15px Overpass, ui-monospace, monospace';
  x.textAlign = 'left';
  x.fillText(status, 16, 97);
  x.shadowBlur = 0;
  playerObj.lcdTex.needsUpdate = true;
}

/* ------------------------------------------------------------------ inspection: turn, zoom, pan */
const rot = {
  case: { yaw: 0.45, pitch: 0.06, vy: 0, vp: 0, restYaw: 0.2, restPitch: 0.05, auto: 0.35, user: false },
  disc: { yaw: 0.3, pitch: 0.18, vy: 0, vp: 0, restYaw: 0.3, restPitch: 0.18, auto: 0.45, user: false },
  player: { yaw: 0, pitch: 0, vy: 0, vp: 0, restYaw: -0.08, restPitch: 0.0, auto: 0, user: false },
};
const PITCH_MAX = 1.45;
let lastTouch = -10;
let dragging = false;
let dragKey = 'case';
function focusKey() {
  return state === 'held' ? 'disc' : state === 'loaded' ? 'player' : 'case';
}
function spinTo(k, yaw, pitch, seconds) {
  const r = rot[k];
  r.vy = r.vp = 0;
  const y0 = r.yaw, p0 = r.pitch;
  // go the short way round
  let dy = ((yaw - y0 + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return tween(seconds, (e) => { r.yaw = y0 + dy * e; r.pitch = p0 + (pitch - p0) * e; });
}

// zoom + pan sit on top of the scripted camera framing (computeView)
const ZMIN = 1, ZMAX = 5;
const cam = { zoom: 1, zoomWant: 1, pan: new THREE.Vector3(), panWant: new THREE.Vector3() };
const isCoarse = matchMedia('(pointer: coarse)').matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const canvasEl = renderer.domElement;
canvasEl.tabIndex = 0;

function camDist() { return camera.position.distanceTo(camTarget.clone().add(cam.pan)); }
function pointOnFocusPlane(cx, cy) {
  const r = canvasEl.getBoundingClientRect();
  const v = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster();
  rc.setFromCamera(v, camera);
  const centre = camTarget.clone().add(cam.panWant);
  const n = new THREE.Vector3();
  camera.getWorldDirection(n);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, centre);
  return rc.ray.intersectPlane(plane, new THREE.Vector3());
}
function clampPan() {
  const max = 0.6 + 0.45 * cam.zoomWant;
  if (cam.panWant.length() > max) cam.panWant.setLength(max);
}
function setZoom(z, at) {
  if (busy || !ready) return;
  const z0 = cam.zoomWant;
  const z1 = THREE.MathUtils.clamp(z, ZMIN, ZMAX);
  if (at && z1 !== z0) {
    // keep the point under the cursor where it is on screen
    const p = pointOnFocusPlane(at.x, at.y);
    if (p) {
      const c0 = camTarget.clone().add(cam.panWant);
      cam.panWant.add(p.sub(c0).multiplyScalar(1 - z0 / z1));
    }
  }
  cam.zoomWant = z1;
  if (z1 <= ZMIN + 1e-3) cam.panWant.set(0, 0, 0);
  clampPan();
  if (z1 > ZMIN + 1e-3) rot[focusKey()].user = true;
  syncViewTools();
}
function panBy(dx, dy) {
  if (busy) return;
  const h = canvasEl.clientHeight || 1;
  const wpp = (2 * camDist() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  cam.panWant.addScaledVector(right, -dx * wpp).addScaledVector(up, dy * wpp);
  clampPan();
  rot[focusKey()].user = true;
}
function resetZoom() { cam.zoomWant = 1; cam.panWant.set(0, 0, 0); syncViewTools(); }
function resetView() {
  if (busy) return;
  resetZoom();
  const k = focusKey(), r = rot[k];
  r.user = false;
  spinTo(k, r.restYaw, r.restPitch, 0.6);
}
function syncViewTools() {
  const zoomed = cam.zoomWant > ZMIN + 1e-3;
  stageEl.classList.toggle('zoomed', zoomed);
  $('zoomIn').disabled = busy || !ready || cam.zoomWant >= ZMAX - 1e-3;
  $('zoomOut').disabled = busy || !ready || !zoomed;
  $('resetView').disabled = busy || !ready;
}
let tipTimer = 0;
function showTip(text) {
  const el = $('zoomTip');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => el.classList.remove('show'), 1400);
}

// pointers: one = turn (or pan with right button / shift), two = pinch zoom + pan
const ptrs = new Map();
let gesture = null; // { mode: 'turn'|'pan'|'pinch', moved, sx, sy, d0, mx, my }
function pinchInfo() {
  const [a, b] = [...ptrs.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
}
canvasEl.addEventListener('contextmenu', (e) => e.preventDefault());
canvasEl.addEventListener('pointerdown', (e) => {
  if (!ready) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvasEl.setPointerCapture(e.pointerId);
  dragKey = focusKey();
  if (ptrs.size === 2) {
    const p = pinchInfo();
    gesture = { mode: 'pinch', moved: true, d0: p.d, mx: p.mx, my: p.my };
  } else if (ptrs.size === 1) {
    const pan = e.button === 2 || e.button === 1 || e.shiftKey;
    gesture = { mode: pan ? 'pan' : 'turn', moved: false, sx: e.clientX, sy: e.clientY };
  }
});
canvasEl.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) { hover(e); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!gesture) return;
  if (gesture.mode === 'pinch') {
    if (ptrs.size < 2) return;
    const q = pinchInfo();
    if (gesture.d0 > 0) setZoom(cam.zoomWant * (q.d / gesture.d0), { x: q.mx, y: q.my });
    panBy(q.mx - gesture.mx, q.my - gesture.my);
    gesture.d0 = q.d; gesture.mx = q.mx; gesture.my = q.my;
    return;
  }
  if (!gesture.moved && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > 6) {
    gesture.moved = true; dragging = true; stageEl.classList.add('dragging');
  }
  if (!gesture.moved) return;
  lastTouch = performance.now() / 1000;
  if (gesture.mode === 'pan') { panBy(dx, dy); return; }
  const r = rot[dragKey];
  // turn slower when zoomed in so fine inspection is easy
  const k = 0.011 / Math.sqrt(cam.zoom);
  r.yaw += dx * k;
  r.pitch = THREE.MathUtils.clamp(r.pitch + dy * k * 0.8, -PITCH_MAX, PITCH_MAX);
  r.vy = dx * k * 60;
  r.vp = dy * k * 0.8 * 60;
  r.user = true;
});
function endPointer(e, cancelled) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  const g = gesture;
  if (ptrs.size === 1 && g && g.mode === 'pinch') {
    // finger lifted mid-pinch: carry on turning with the one that is left, without a jump
    const [rest] = ptrs.values();
    gesture = { mode: 'turn', moved: true, sx: rest.x, sy: rest.y };
    return;
  }
  if (ptrs.size > 0) return;
  gesture = null;
  dragging = false;
  stageEl.classList.remove('dragging');
  if (!cancelled && g && g.mode === 'turn' && !g.moved) handleClick(e);
}
canvasEl.addEventListener('pointerup', (e) => endPointer(e, false));
canvasEl.addEventListener('pointercancel', (e) => endPointer(e, true));
canvasEl.addEventListener('lostpointercapture', (e) => endPointer(e, true));

canvasEl.addEventListener('wheel', (e) => {
  if (!ready) return;
  const full = !!document.fullscreenElement;
  const pinchPad = e.ctrlKey && Math.abs(e.deltaY) < 50 && e.deltaMode === 0; // trackpad pinch arrives as ctrl+wheel
  const wantZoom = e.ctrlKey || e.metaKey || full || cam.zoomWant > ZMIN + 1e-3;
  if (!wantZoom) {
    showTip(isMac ? 'Hold ⌘ and scroll to zoom' : 'Hold Ctrl and scroll to zoom');
    return; // let the page scroll
  }
  if (busy) { e.preventDefault(); return; }
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
  // zoomed all the way out with a plain wheel: hand the scroll back to the page
  if (!e.ctrlKey && !e.metaKey && !full && dy > 0 && cam.zoomWant <= ZMIN + 1e-3) return;
  e.preventDefault();
  setZoom(cam.zoomWant * Math.exp(-dy * (pinchPad ? 0.012 : 0.0016)), { x: e.clientX, y: e.clientY });
}, { passive: false });

canvasEl.addEventListener('dblclick', (e) => {
  if (busy || !ready) return;
  if (cam.zoomWant < 1.6) setZoom(2.6, { x: e.clientX, y: e.clientY });
  else resetView();
});
canvasEl.addEventListener('keydown', (e) => {
  if (!ready) return;
  const r = rot[focusKey()];
  const turn = (dy, dp) => { r.yaw += dy; r.pitch = THREE.MathUtils.clamp(r.pitch + dp, -PITCH_MAX, PITCH_MAX); r.user = true; lastTouch = performance.now() / 1000; };
  const handled = {
    ArrowLeft: () => turn(-0.15, 0),
    ArrowRight: () => turn(0.15, 0),
    ArrowUp: () => turn(0, -0.12),
    ArrowDown: () => turn(0, 0.12),
    '+': () => setZoom(cam.zoomWant * 1.4),
    '=': () => setZoom(cam.zoomWant * 1.4),
    '-': () => setZoom(cam.zoomWant / 1.4),
    '_': () => setZoom(cam.zoomWant / 1.4),
    '0': () => resetView(),
    f: () => toggleFull(),
    Enter: () => { const b = $('actions').querySelector('button:not([disabled])'); if (b) b.click(); },
  }[e.key];
  if (handled) { e.preventDefault(); handled(); }
});

$('zoomIn').addEventListener('click', () => setZoom(cam.zoomWant * 1.5));
$('zoomOut').addEventListener('click', () => setZoom(cam.zoomWant / 1.5));
$('resetView').addEventListener('click', resetView);

const wrapEl = $('stageWrap');
function toggleFull() {
  if (!document.fullscreenEnabled) return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else wrapEl.requestFullscreen().catch(() => {});
}
if (!document.fullscreenEnabled) $('fullView').hidden = true;
$('fullView').addEventListener('click', toggleFull);
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement;
  $('fullView').setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  $('fullIcon').setAttribute('d', on ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  canvasEl.focus({ preventScroll: true });
});
syncViewTools();

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pick(e) {
  const r = canvasEl.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const targets = [caseObj.lid, discObj, ...Object.values(playerObj.buttons).map((b) => b.group)];
  const hits = ray.intersectObjects(targets, true);
  for (const h of hits) {
    if (h.object.userData.click) return h.object.userData.click;
    if (h.object.isMesh && h.object.material && h.object.material.transparent && h.object.material.opacity < 0.3) continue;
  }
  return null;
}
function hover(e) {
  if (!ready) return;
  const c = pick(e);
  let ok = false;
  if (c === 'caseLid') ok = state === 'closed' || state === 'open';
  else if (c === 'disc') ok = state === 'open' || state === 'held';
  else if (c && c.startsWith('btn:')) ok = state === 'loaded';
  stageEl.classList.toggle('pointer', ok && !busy);
}
function handleClick(e) {
  if (busy) return;
  const c = pick(e);
  if (!c) return;
  if (c === 'caseLid') {
    if (state === 'closed') run(A.openCase);
    else if (state === 'open') run(A.closeCase);
  } else if (c === 'disc') {
    if (state === 'open') run(A.takeOut);
    else if (state === 'held') run(A.load);
  } else if (c.startsWith('btn:') && state === 'loaded') {
    const name = c.slice(4);
    pressButton(name);
    if (name === 'play') togglePlay();
    else if (name === 'next') $('tNext').click();
    else if (name === 'prev') $('tPrev').click();
    else if (name === 'eject') run(A.eject);
  }
}
function pressButton(name) {
  const b = playerObj.buttons[name].group;
  b.userData.press = 1;
}

/* ------------------------------------------------------------------ resize + camera */
function fitDist(width, minDist) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(minDist, ((width / 2) * 1.12) / (t * camera.aspect));
}
const camPos = new THREE.Vector3(CASE_POS.x, 0.5, 4);
const camTarget = new THREE.Vector3(CASE_POS.x, 0, 0);
const wantPos = new THREE.Vector3();
const wantTarget = new THREE.Vector3();
function computeView() {
  if (window.__forceView) { wantPos.copy(window.__forceView.pos); wantTarget.copy(window.__forceView.target); return; }
  if (view === 'case') {
    const wide = state === 'open' || busy;
    const d = fitDist(wide ? 3.3 : 2.0, wide ? 3.6 : 3.0);
    wantTarget.set(CASE_POS.x - (state === 'closed' ? 0 : 0.55), 0.05, 0);
    wantPos.set(wantTarget.x, 0.12 * d + 0.1, d);
  } else if (view === 'held') {
    const d = fitDist(2.6, 4.2);
    wantTarget.set(-0.9, 0.2, 0);
    wantPos.set(wantTarget.x, 0.1 * d + 0.2, d);
  } else {
    const d = fitDist(3.7, 4.6);
    wantTarget.set(PLAYER_POS.x, 0.05, 0);
    wantPos.set(wantTarget.x, 0.4 * d, d);
  }
}
function resize() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // lift the scene so the action dock at the bottom of the viewer doesn't cover it
  const dock = $('dock');
  const cover = dock && getComputedStyle(dock).position === 'absolute' ? dock.offsetHeight + 18 : 0;
  camera.setViewOffset(w, h, 0, Math.min(cover * 0.5, h * 0.18), w, h);
  camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize);
ro.observe(stageEl);
ro.observe($('dock'));

/* ------------------------------------------------------------------ main loop */
const clock = new THREE.Clock();
let t = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  t += dt;
  if (!ready) { renderer.render(scene, camera); return; }
  const nowS = now / 1000;
  stepTweens(now);

  // inertia / idle motion for the three inspectable things
  const fk = focusKey();
  for (const k of Object.keys(rot)) {
    const r = rot[k];
    const active = k === fk;
    // once someone has turned or zoomed this object, leave it where they put it
    const idle = nowS - lastTouch > 3 && !(active && r.user);
    if (!(dragging && dragKey === k)) {
      r.yaw += r.vy * dt;
      r.vy *= Math.exp(-3 * dt);
      r.pitch = THREE.MathUtils.clamp(r.pitch + r.vp * dt, -PITCH_MAX, PITCH_MAX);
      r.vp *= Math.exp(-4 * dt);
      if (active && r.user) continue;
      if (active && idle && r.auto && !busy) r.yaw += r.auto * dt * (reduce ? 0.3 : 1);
      if (!active || (idle && !r.auto)) {
        const f = 1 - Math.exp(-(active ? 1.2 : 2.2) * dt);
        let dy = ((r.restYaw - r.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
        if (!active || !r.auto) r.yaw += dy * f;
        r.pitch += (r.restPitch - r.pitch) * f;
      } else if (active && idle) {
        r.pitch += (r.restPitch - r.pitch) * (1 - Math.exp(-0.8 * dt));
      }
    }
  }

  // apply case
  const bob = Math.sin(t * 1.2) * 0.03;
  caseObj.root.rotation.set(rot.case.pitch, rot.case.yaw, 0, 'YXZ');
  caseObj.root.position.set(CASE_POS.x, CASE_POS.y + bob, CASE_POS.z);
  // apply player
  playerObj.root.rotation.set(rot.player.pitch, rot.player.yaw, 0, 'YXZ');

  // disc orientation
  if (state === 'held' && !busy) {
    discObj.rotation.set(rot.disc.pitch, rot.disc.yaw, 0, 'YXZ');
    discObj.position.set(HELD_POS.x, HELD_POS.y + Math.sin(t * 1.4) * 0.04, HELD_POS.z);
  } else if (state === 'held' && busy && discObj.parent === scene) {
    // carried to held position by tween; keep the user's current turn once it lands
  }
  if (state === 'loaded' && !busy) {
    const target = pl.playing ? 11 : 0;
    discSpinSpeed += (target - discSpinSpeed) * (1 - Math.exp(-2.2 * dt));
    discSpin += discSpinSpeed * dt;
    discObj.rotation.set(-Math.PI / 2, 0, discSpin);
    discObj.position.set(0, PLAYER.H / 2 + 0.07, 0);
  }

  // demo playback clock
  if (pl.demo && pl.playing) {
    pl.demoT += dt;
    if (pl.demoT >= pl.demoDur) {
      if (pl.index < TRACKS.length - 1) { pl.index++; pl.demoT = 0; syncUI(); }
      else { pl.playing = false; pl.demoT = 0; syncUI(); }
    }
  }

  // UI time
  if (state === 'loaded') {
    const d = curDur();
    $('tCur').textContent = fmt(curTime());
    $('tDur').textContent = fmt(d);
    if (!seeking) $('tSeek').value = d ? (curTime() / d) * 100 : 0;
    drawLCD();
  }

  // button press animation + LED
  for (const b of Object.values(playerObj.buttons)) {
    const u = b.group.userData;
    u.press = Math.max(0, u.press - dt * 5);
    b.group.position.z = u.baseZ - Math.sin(u.press * Math.PI) * 0.025;
  }
  for (const bl of playerObj.bulbs) bl.mat.emissiveIntensity = 0.7 + 0.6 * Math.sin(t * 2.2 + bl.phase);
  playerObj.ledMat.emissiveIntensity = pl.loaded ? (pl.playing ? 1.4 + Math.sin(t * 6) * 0.6 : 0.8) : 0.1;

  // shadows
  const floor = -1.05;
  shadowCase.position.set(caseObj.root.position.x, floor, 0);
  shadowCase.material.opacity = 0.7 - bob * 3;
  shadowPlayer.position.set(PLAYER_POS.x, floor + 0.05, 0);
  if (shadowDisc.visible) shadowDisc.position.set(discObj.position.x, floor + 0.02, discObj.position.z * 0.4);

  // dust drift
  dust.rotation.y = Math.sin(t * 0.05) * 0.05;
  dust.position.y = Math.sin(t * 0.3) * 0.1;

  // camera
  computeView();
  const f = 1 - Math.exp(-2.4 * dt);
  camPos.lerp(wantPos, f);
  camTarget.lerp(wantTarget, f);
  cam.zoom += (cam.zoomWant - cam.zoom) * (1 - Math.exp(-12 * dt));
  cam.pan.lerp(cam.panWant, 1 - Math.exp(-14 * dt));
  const look = camTarget.clone().add(cam.pan);
  camera.position.copy(camPos).sub(camTarget).divideScalar(cam.zoom).add(look);
  camera.lookAt(look);

  renderer.render(scene, camera);
}

init().then(() => {
  camPos.set(CASE_POS.x, 0.5, 6);
  requestAnimationFrame(frame);
}).catch((err) => {
  console.error(err);
  const l = $('loading');
  if (l) l.textContent = 'Could not load the album art.';
});

// a tiny hook for testing from the console
window.__album = { A, run, rot, THREE, camera, cam, setZoom, resetView, get caseObj() { return caseObj; }, get discObj() { return discObj; }, get playerObj() { return playerObj; }, CASE_POS, PLAYER_POS, get state() { return state; }, playTrack };

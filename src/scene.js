// The 3D half of the page: jewel case, disc and deck, and what you can do with them.
import * as THREE from 'three';
import {
  initModels, loadImage, imgTex, makeStudioEnv, makeDiscLabel, makeRainbowTexture,
  makeShadowTexture, buildCase, buildDisc, buildPlayer, PLAYER, DISC_SEAT,
} from './models.js';
import { TRACKS, IMG } from './config.js';
import { fmt } from './audio.js';

const TAU = Math.PI * 2;
const ORDER = ['closed', 'open', 'held', 'loaded'];

export async function createScene({ stage: stageEl, player, onState, onEject, onPlayKey, onView, onTip }) {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let hurry = false; // set while the stage is off screen: jump to the end state instead of animating
const dur = (s) => (hurry ? 0 : reduce ? s * 0.25 : s);
const pl = player.state;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.96;
initModels(renderer);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
scene.environment = makeStudioEnv(renderer);
scene.environmentIntensity = 1.05;

// light as on the street: warm string lights, a red marquee behind, a green signal off to the side
const key = new THREE.DirectionalLight(0xffe2b8, 1.6);
key.position.set(3, 5, 6);
scene.add(key);
const rimR = new THREE.PointLight(0xff5a3c, 7, 14);
rimR.position.set(-5, 2, -2);
scene.add(rimR);
const rimG = new THREE.PointLight(0x7dffb4, 2.6, 14);
rimG.position.set(5, 1.5, -3);
scene.add(rimG);

/* ------------------------------------------------------------------ scene assembly */
let caseObj, discObj, playerObj, shadowCase, shadowPlayer, shadowDisc;
let ready = false;

const CASE_POS = new THREE.Vector3(-2.6, 0.05, 0);
const PLAYER_POS = new THREE.Vector3(2.5, -0.32, 0);
const HELD_POS = new THREE.Vector3(-0.55, 0.15, 1.5);
const DISC_IN_CASE = new THREE.Vector3(DISC_SEAT.x, DISC_SEAT.y, DISC_SEAT.z);
const LID_OPEN_CASE = -2.1;
const LID_OPEN_PLAYER = -1.8;

async function init() {
  try { // the deck's printed legends and LCD are drawn to canvas, so their face has to be in first
    await Promise.all(['600', '700', '800', '900'].map((w) => document.fonts.load(`${w} 30px Overpass`)));
  } catch (e) { /* fonts optional */ }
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

  stageEl.appendChild(renderer.domElement);
  resize();
  drawLCD(true);
  await warmUp();
  ready = true;
}

// build every shader and upload every texture before the first tap, so nothing stalls halfway through a move
async function warmUp() {
  for (const t of Object.values(playerObj.iconTex)) renderer.initTexture(t);
  const culled = [];
  scene.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  shadowDisc.visible = true;
  if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera); // off the main thread where possible
  renderer.render(scene, camera); // everything is still visible here, whatever the camera sees
  shadowDisc.visible = false;
  for (const o of culled) o.frustumCulled = true;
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
let goal = null;
let view = 'case';
const Q_ID = new THREE.Quaternion();
const Q_FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

const report = () => onState(state, busy);
function setState(s) {
  state = s;
  for (const r of Object.values(rot)) r.user = false;
  view = s === 'closed' || s === 'open' ? 'case' : s === 'held' ? 'held' : 'player';
  syncUI();
  report();
}
async function run(fn) {
  if (busy || !ready) return;
  busy = true;
  resetZoom();
  report();
  try { await fn(); } finally { busy = false; syncUI(); report(); }
}

const A = {
  async openCase() {
    view = 'case';
    await Promise.all([rotateProp(caseObj.lid, 'y', LID_OPEN_CASE, 1.1), spinTo('case', -0.12, 0.1, 1.1)]);
    setState('open');
  },
  async closeCase() {
    await Promise.all([rotateProp(caseObj.lid, 'y', 0, 1.0), spinTo('case', 0.08, 0.05, 1.0)]);
    setState('closed');
  },
  async takeOut() {
    // lift off the hub, then carry to the front
    await moveTo(discObj, new THREE.Vector3(DISC_IN_CASE.x, DISC_IN_CASE.y + 0.1, 0.42), Q_ID, 0.55);
    scene.attach(discObj);
    discSpinReset();
    view = 'held';
    shadowDisc.visible = true;
    await moveTo(discObj, HELD_POS, Q_ID, 0.9, 0.35);
    Object.assign(rot.disc, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    setState('held');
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
    setState('loaded');
  },
  async eject() {
    await rotateProp(playerObj.lid, 'x', LID_OPEN_PLAYER, 0.8);
    const hover = new THREE.Vector3(0, PLAYER.H / 2 + 0.75, 0);
    await moveTo(discObj, hover, Q_FLAT, 0.8);
    scene.attach(discObj);
    shadowDisc.visible = true;
    discSpinReset();
    view = 'held';
    await Promise.all([
      moveTo(discObj, HELD_POS, Q_ID, 1.1, 0.3),
      rotateProp(playerObj.lid, 'x', 0, 0.9),
    ]);
    Object.assign(rot.disc, { yaw: 0, pitch: 0, vy: 0, vp: 0 });
    setState('held');
  },
};

let discSpin = 0;
let discSpinSpeed = 0;
function discSpinReset() { discSpin = 0; discSpinSpeed = 0; }

// walk one step at a time towards wherever the page last asked to be
const UP = { closed: 'openCase', open: 'takeOut', held: 'load' };
const DOWN = { loaded: 'eject', held: 'putBack', open: 'closeCase' };
let stageVisible = true;
async function setGoal(g) {
  goal = g;
  if (busy || !ready) return;
  while (goal && goal !== state) {
    const step = (ORDER.indexOf(goal) > ORDER.indexOf(state) ? UP : DOWN)[state];
    hurry = !stageVisible || document.hidden;
    await run(A[step]);
  }
  hurry = false;
  goal = null;
}

/* LCD */
let lcdKey = '';
function drawLCD(force) {
  if (!ready) return;
  const loaded = state === 'loaded';
  const status = !loaded ? 'NO DISC' : !pl.started ? 'READY' : pl.playing ? 'PLAY' : 'PAUSE';
  const trk = loaded ? `TRK ${String(pl.index + 1).padStart(2, '0')}` : 'TRK --';
  const time = loaded && pl.started ? fmt(player.time) : '--:--';
  const name = loaded && pl.started ? TRACKS[pl.index].title.toUpperCase() : 'A CHRISTMAS IN J STREET';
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

function syncUI() {
  if (!ready) return;
  const b = playerObj.buttons.play.icon.material;
  b.map = pl.playing ? playerObj.iconTex.pause : playerObj.iconTex.play;
  drawLCD(true);
}
player.onChange(syncUI);

/* ------------------------------------------------------------------ inspection: turn, zoom, pan */
const rot = {
  case: { yaw: 0.34, pitch: 0.05, vy: 0, vp: 0, restYaw: 0.08, restPitch: 0.04, sway: 0.42, user: false },
  disc: { yaw: 0.1, pitch: 0.16, vy: 0, vp: 0, restYaw: 0.05, restPitch: 0.14, sway: 0.45, user: false },
  player: { yaw: -0.24, pitch: 0, vy: 0, vp: 0, restYaw: -0.24, restPitch: 0.0, sway: 0.07, user: false },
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
const canvasEl = renderer.domElement;
canvasEl.tabIndex = 0;
canvasEl.setAttribute('role', 'img');
canvasEl.setAttribute('aria-label', '3D CD case and player. Drag or use the arrow keys to turn, plus and minus to zoom.');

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
let viewChanged = false;
function syncViewTools() {
  const zoomed = cam.zoomWant > ZMIN + 1e-3;
  stageEl.classList.toggle('zoomed', zoomed); // zoomed: the canvas keeps vertical swipes instead of scrolling the page
  if (zoomed !== viewChanged) { viewChanged = zoomed; onView(zoomed); }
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
  const pinchPad = e.ctrlKey && Math.abs(e.deltaY) < 50 && e.deltaMode === 0; // trackpad pinch arrives as ctrl+wheel
  if (!(e.ctrlKey || e.metaKey || cam.zoomWant > ZMIN + 1e-3)) return; // plain wheel scrolls the page
  const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
  if (!e.ctrlKey && !e.metaKey && dy > 0 && cam.zoomWant <= ZMIN + 1e-3) return;
  e.preventDefault();
  if (!busy) setZoom(cam.zoomWant * Math.exp(-dy * (pinchPad ? 0.012 : 0.0016)), { x: e.clientX, y: e.clientY });
}, { passive: false });
// two fingers are always ours (pinch), even though one finger may scroll the page
canvasEl.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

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
  }[e.key];
  if (handled) { e.preventDefault(); handled(); }
});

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
    if (state === 'closed') setGoal('open');
    else if (state === 'open') setGoal('closed');
  } else if (c === 'disc') {
    if (state === 'open') setGoal('held');
    else if (state === 'held') { player.play(0); setGoal('loaded'); }
  } else if (c.startsWith('btn:') && state === 'loaded') {
    const name = c.slice(4);
    pressButton(name);
    if (name === 'play') onPlayKey();
    else if (name === 'next') player.next();
    else if (name === 'prev') player.prev();
    else if (name === 'eject') onEject();
  }
}
function pressButton(name) {
  const b = playerObj.buttons[name].group;
  b.userData.press = 1;
}

/* ------------------------------------------------------------------ resize + camera */
// far enough back that a width x height box around the target fits the stage, whatever its shape
function fitDist(width, height) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(height / 2 / t, width / 2 / (t * camera.aspect));
}
const camPos = new THREE.Vector3(CASE_POS.x, 0.5, 4);
const camTarget = new THREE.Vector3(CASE_POS.x, 0, 0);
const wantPos = new THREE.Vector3();
const wantTarget = new THREE.Vector3();
function computeView() {
  if (window.__forceView) { wantPos.copy(window.__forceView.pos); wantTarget.copy(window.__forceView.target); return; }
  if (view === 'case') {
    const open = state === 'open' || (busy && goal !== 'closed');
    const d = open ? fitDist(2.8, 1.85) : fitDist(1.7, 1.6);
    wantTarget.set(CASE_POS.x - (open ? 0.5 : 0), 0.04, open ? 0.3 : 0);
    wantPos.set(wantTarget.x, 0.1 * d, wantTarget.z + d);
  } else if (view === 'held') {
    const d = fitDist(1.5, 1.7);
    wantTarget.set(HELD_POS.x, HELD_POS.y - 0.04, HELD_POS.z);
    wantPos.set(wantTarget.x, HELD_POS.y + 0.06 * d, HELD_POS.z + d);
  } else {
    const d = fitDist(3.25, 2.3) + 0.45; // the front face sits nearer the lens than the centre
    wantTarget.set(PLAYER_POS.x, -0.2, 0);
    wantPos.set(wantTarget.x, 0.43 * d, 0.92 * d);
  }
  // only what is on stage is drawn, so neighbouring props never peek in from the sides
  playerObj.root.visible = view === 'player' || (view === 'held' && busy);
  caseObj.root.visible = view === 'case' || busy;
  shadowPlayer.visible = playerObj.root.visible;
  shadowCase.visible = caseObj.root.visible;
}
// tell the page where the object's "ground" falls on screen, so the pool of light sits under it
const floorPoint = new THREE.Vector3();
let floorWas = -1;
let stageH = 0;
function placeFloor() {
  if (view === 'case') floorPoint.set(CASE_POS.x, -0.72, 0);
  else if (view === 'held') floorPoint.set(HELD_POS.x, HELD_POS.y - 0.72, HELD_POS.z);
  else floorPoint.set(PLAYER_POS.x, PLAYER_POS.y - 0.5, 0.75);
  camera.updateMatrixWorld();
  const y = Math.round(THREE.MathUtils.clamp((1 - floorPoint.project(camera).y) / 2, 0.3, 0.97) * stageH);
  if (y !== floorWas) { floorWas = y; stageEl.style.setProperty('--floor', `${y}px`); } // moved by translate: no relayout
}
function resize() {
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  if (!w || !h) return;
  stageH = h;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (ready) draw(0);
}
new ResizeObserver(resize).observe(stageEl);
new IntersectionObserver(([e]) => { stageVisible = e.isIntersecting; }).observe(stageEl);
canvasEl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.body.classList.remove('scene-ready'); });
canvasEl.addEventListener('webglcontextrestored', () => document.body.classList.add('scene-ready'));

/* ------------------------------------------------------------------ main loop */
let t = 0;
let last = performance.now();
// a phone that cannot hold the frame rate gets a slightly softer picture instead of a stutter
let slowSum = 0, slowCount = 0;
function keepPace(ms) {
  if (ms > 250 || document.hidden || !stageVisible) return; // a pause, not a slow frame
  slowSum += ms;
  if (++slowCount < 60) return;
  const avg = slowSum / slowCount, ratio = renderer.getPixelRatio();
  slowSum = slowCount = 0;
  if (avg > 22 && ratio > 1.25) renderer.setPixelRatio(Math.max(1.25, ratio - 0.25));
}
function frame(now) {
  requestAnimationFrame(frame);
  keepPace(now - last);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  t += dt;
  stepTweens(performance.now());
  if (stageVisible) draw(dt, now);
}
function draw(dt, now = performance.now()) {
  const nowS = now / 1000;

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
      if (active && (busy || !idle)) continue;
      // otherwise ease back to a gentle sway around the resting angle (an open case holds nearly still)
      const amp = !active || reduce ? 0 : r.sway * (k === 'case' && state === 'open' ? 0.25 : 1);
      const rest = (k === 'case' && state === 'open' ? -0.12 : r.restYaw) + Math.sin(t * 0.55) * amp;
      const f = 1 - Math.exp(-(active ? 1.4 : 2.2) * dt);
      r.yaw += (((rest - r.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI) * f;
      r.pitch += (r.restPitch - r.pitch) * f;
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

  if (state === 'loaded') drawLCD();

  // button press animation + LED
  for (const b of Object.values(playerObj.buttons)) {
    const u = b.group.userData;
    u.press = Math.max(0, u.press - dt * 5);
    b.group.position.z = u.baseZ - Math.sin(u.press * Math.PI) * 0.025;
  }
  for (const bl of playerObj.bulbs) bl.mat.emissiveIntensity = 0.7 + 0.6 * Math.sin(t * 2.2 + bl.phase);
  playerObj.ledMat.emissiveIntensity = state === 'loaded' ? (pl.playing ? 1.4 + Math.sin(t * 6) * 0.6 : 0.8) : 0.1;

  // shadows
  const floor = -1.05;
  shadowCase.position.set(caseObj.root.position.x, floor, 0);
  shadowCase.material.opacity = 0.7 - bob * 3;
  shadowPlayer.position.set(PLAYER_POS.x, floor + 0.05, 0);
  if (shadowDisc.visible) shadowDisc.position.set(discObj.position.x, floor + 0.02, discObj.position.z * 0.4);

  // camera
  computeView();
  const f = hurry ? 1 : 1 - Math.exp(-2.8 * dt);
  camPos.lerp(wantPos, f);
  camTarget.lerp(wantTarget, f);
  cam.zoom += (cam.zoomWant - cam.zoom) * (1 - Math.exp(-12 * dt));
  cam.pan.lerp(cam.panWant, 1 - Math.exp(-14 * dt));
  const look = camTarget.clone().add(cam.pan);
  camera.position.copy(camPos).sub(camTarget).divideScalar(cam.zoom).add(look);
  camera.lookAt(look);

  placeFloor();
  renderer.render(scene, camera);
}

await init();
computeView();
camPos.copy(wantPos);
camPos.z += 1.4;
camTarget.copy(wantTarget);
draw(0);
requestAnimationFrame(frame);

// a tiny hook for testing from the console
window.__album = {
  A, run, rot, THREE, camera, cam, setZoom, resetView, setGoal, player,
  get caseObj() { return caseObj; }, get discObj() { return discObj; }, get playerObj() { return playerObj; },
  CASE_POS, PLAYER_POS, get state() { return state; }, get busy() { return busy; }, playTrack: (i) => player.play(i),
};

return { setGoal, resetView, get state() { return state; } };
}

import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-500.css';
import '@fontsource/eb-garamond/latin-500-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import '@fontsource/overpass/latin-600.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-800.css';
import '@fontsource/overpass/latin-900.css';
import './style.css';
import { TRACKS, BUY_URL, PRICE_NOTE, SPOTIFY_URL, APPLE_MUSIC_URL, IMG, ALBUM } from './config.js';
import { player, fmt } from './audio.js';
import { startSnow } from './snow.js';

const $ = (id) => document.getElementById(id);
const PLAY = '<path d="M7 4.5v15l13-7.5z"/>';
const PAUSE = '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
const coarse = matchMedia('(pointer: coarse)').matches;

startSnow($('snow'));
$('spotifyLink').href = SPOTIFY_URL;
$('appleLink').href = APPLE_MUSIC_URL;
if (BUY_URL) {
  const buy = $('buyBtn');
  buy.href = BUY_URL;
  buy.target = '_blank';
  buy.rel = 'noopener';
  buy.removeAttribute('aria-disabled');
  $('buyFine').textContent = PRICE_NOTE;
}

/* ------------------------------------------------------------------ track list */
const rows = TRACKS.map((t, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button type="button"><span class="num" aria-hidden="true">${i + 1}</span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="name"></span><span class="len">${fmt(t.secs)}</span></button>`;
  li.querySelector('.name').textContent = t.title;
  li.firstChild.addEventListener('click', () => {
    const s = player.state;
    if (s.started && s.index === i) player.toggle();
    else { player.play(i); scene?.setGoal('loaded'); }
  });
  $('trackList').appendChild(li);
  return li;
});

/* ------------------------------------------------------------------ the 3D scene (loaded after the page is usable) */
let scene = null;
let sceneState = 'closed';
let sceneBusy = false;
let sceneFailed = false;

async function loadScene() {
  try {
    const { createScene } = await import('./scene.js');
    scene = await createScene({
      stage: $('stage'),
      player,
      onState(s, busy) { sceneState = s; sceneBusy = busy; render(); },
      onEject: eject,
      onPlayKey() { player.toggle(); },
      onView(changed) { $('resetView').hidden = !changed; },
      onTip: tip,
    });
    document.body.classList.add('scene-ready');
    if (player.state.started) scene.setGoal('loaded');
  } catch (err) {
    console.warn('3D unavailable', err);
    sceneFailed = true;
    document.body.classList.add('no3d');
  }
  render();
}

function eject() {
  player.stop();
  scene?.setGoal('held');
}

/* ------------------------------------------------------------------ the dock under the object */
const NEXT = {
  closed: { label: 'Open the case', goal: 'open', hint: 'Drag to spin it' },
  open: { label: 'Take out the CD', goal: 'held', hint: 'Or tap the disc', back: { label: 'Close the case', goal: 'closed' } },
  held: { label: 'Put it in the player', goal: 'loaded', hint: 'Drag to look at both sides', back: { label: 'Put it back', goal: 'open' } },
  loaded: { label: 'Play the album', goal: 'loaded', hint: 'The CD is in the player' },
};

$('primary').addEventListener('click', () => {
  if (!scene || sceneBusy) return;
  // loading the disc starts the music right here, while we still have the tap
  if (sceneState === 'held' || sceneState === 'loaded') player.play(0);
  scene.setGoal(NEXT[sceneState].goal);
});
$('secondary').addEventListener('click', () => { if (scene && !sceneBusy) scene.setGoal(NEXT[sceneState].back.goal); });
$('playAll').addEventListener('click', () => { player.play(0); scene?.setGoal('loaded'); });
$('eject').addEventListener('click', eject);
$('resetView').addEventListener('click', () => scene?.resetView());

for (const id of ['tPlay', 'miniPlay']) $(id).addEventListener('click', () => player.toggle());
for (const id of ['tNext', 'miniNext']) $(id).addEventListener('click', () => player.next());
$('tPrev').addEventListener('click', () => player.prev());

const seek = $('tSeek');
let seeking = false;
seek.addEventListener('input', () => {
  seeking = true;
  player.seek(seek.value / 1000);
});
for (const ev of ['change', 'pointerup', 'pointercancel', 'blur']) seek.addEventListener(ev, () => { seeking = false; });

// starting or ejecting changes the height of the first screen; someone reading the list must not be thrown
function setMode(mode) {
  if (document.body.dataset.mode === mode) return;
  const songs = $('trackList'); // the list itself: the heading above it changes size too
  const before = songs.getBoundingClientRect().top;
  document.body.dataset.mode = mode;
  $('invite').hidden = mode === 'now';
  $('now').hidden = mode !== 'now';
  if (before < innerHeight * 0.6) window.scrollBy({ top: songs.getBoundingClientRect().top - before, behavior: 'instant' });
}

function render() {
  const s = player.state;
  const track = TRACKS[s.index];
  setMode(s.started ? 'now' : 'invite');
  document.body.dataset.scene = sceneState;

  const n = NEXT[sceneState];
  const has3d = !!scene;
  $('primary').hidden = sceneFailed || sceneState === 'loaded';
  $('primary').disabled = !has3d || sceneBusy;
  $('primary').textContent = has3d ? n.label : 'Unwrapping…';
  $('playAll').hidden = sceneState === 'open' || sceneState === 'held';
  $('secondary').hidden = !n.back;
  if (n.back) { $('secondary').textContent = n.back.label; $('secondary').disabled = sceneBusy; }
  $('hint').textContent = sceneFailed ? 'Six songs from the J Street Apartment Gang' : sceneBusy ? ' ' : n.hint;
  $('eject').hidden = !has3d || sceneState !== 'loaded';
  $('eject').disabled = sceneBusy;

  $('nowTitle').textContent = track.title;
  $('miniTitle').textContent = track.title;
  $('nowCount').textContent = s.error || `Track ${s.index + 1} of ${TRACKS.length}`;
  $('nowCount').classList.toggle('error', !!s.error);
  for (const [btn, icon] of [['tPlay', 'tPlayIcon'], ['miniPlay', 'miniPlayIcon']]) {
    $(icon).innerHTML = s.playing ? PAUSE : PLAY;
    $(btn).setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
  }
  rows.forEach((li, i) => {
    const on = s.started && i === s.index;
    li.classList.toggle('current', on);
    li.classList.toggle('playing', on && s.playing);
    li.firstChild.setAttribute('aria-current', on ? 'true' : 'false');
  });
  showMini();
}

function renderTime() {
  const d = player.duration, t = Math.min(player.time, d);
  const f = d ? t / d : 0;
  $('tCur').textContent = fmt(t);
  $('tDur').textContent = fmt(d);
  if (!seeking) seek.value = Math.round(f * 1000);
  seek.style.setProperty('--p', `${(seeking ? seek.value / 10 : f * 100).toFixed(2)}%`);
  seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
  $('miniBar').style.transform = `scaleX(${f})`;
}

/* the small bar that follows you down the page while a song is on */
let dockVisible = true;
function showMini() {
  const on = player.state.started && !dockVisible;
  $('mini').classList.toggle('show', on);
  $('mini').inert = !on;
}
new IntersectionObserver(([e]) => { dockVisible = e.isIntersecting; showMini(); }, { threshold: 0.35 }).observe($('dock'));
$('miniOpen').addEventListener('click', () => $('hero').scrollIntoView({ behavior: 'smooth' }));

/* ------------------------------------------------------------------ share + small messages */
let tipTimer = 0;
function tip(text) {
  const el = $('tip');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => el.classList.remove('show'), 1800);
}
$('share').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({ title: ALBUM, url });
    else { await navigator.clipboard.writeText(url); tip('Link copied'); }
  } catch (e) {
    if (e.name !== 'AbortError') tip(url);
  }
});

player.onChange(render);
player.onTime(renderTime);
$('miniArt').src = IMG.art;
if (!coarse) document.body.classList.add('fine');
render();
renderTime();
loadScene();

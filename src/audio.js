// The album's audio. Deliberately independent of the 3D scene: music must start inside the tap
// (iOS and in-app browsers refuse a delayed play()) and must work when WebGL doesn't.
import { TRACKS, IMG, ALBUM } from './config.js';

export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const audio = new Audio();
audio.preload = 'none';
const listeners = new Set();
const timeListeners = new Set();
const state = { index: 0, started: false, playing: false, waiting: false, error: '' };
const emit = () => listeners.forEach((fn) => fn(state));
const tick = () => timeListeners.forEach((fn) => fn());

function start() {
  state.error = '';
  const p = audio.play();
  if (p && p.catch) p.catch((err) => {
    if (!err || err.name === 'AbortError') return; // a newer track replaced this one
    state.playing = false;
    state.waiting = false;
    state.error = err.name === 'NotAllowedError'
      ? 'Tap play to start the music.'
      : 'That song didn’t load. Check your connection and tap play.';
    emit();
  });
}

export const player = {
  state,
  onChange: (fn) => listeners.add(fn),
  onTime: (fn) => timeListeners.add(fn),
  get time() { return state.started ? audio.currentTime || 0 : 0; },
  get duration() { return Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : TRACKS[state.index].secs; },
  play(i = state.index) {
    state.index = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
    state.started = true;
    state.playing = true;
    state.waiting = true;
    audio.src = TRACKS[state.index].file;
    start();
    setMetadata();
    emit();
    tick();
  },
  toggle() {
    if (!state.started || state.error) return player.play(state.index);
    if (audio.paused) { state.playing = true; start(); } else audio.pause();
    emit();
  },
  next() { player.play(state.index + 1); },
  prev() {
    if (audio.currentTime > 3 || state.index === 0) { audio.currentTime = 0; tick(); } else player.play(state.index - 1);
  },
  seek(frac) {
    if (!state.started) return;
    if (Number.isFinite(audio.duration)) audio.currentTime = frac * audio.duration;
    tick();
  },
  stop() {
    state.started = state.playing = state.waiting = false;
    state.error = '';
    state.index = 0;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    emit();
  },
};

audio.addEventListener('playing', () => { state.playing = true; state.waiting = false; state.error = ''; emit(); });
audio.addEventListener('pause', () => { if (state.started && !audio.ended) { state.playing = false; emit(); } });
audio.addEventListener('waiting', () => { state.waiting = true; emit(); });
audio.addEventListener('timeupdate', tick);
audio.addEventListener('durationchange', tick);
audio.addEventListener('ended', () => {
  if (state.index < TRACKS.length - 1) return player.play(state.index + 1);
  state.playing = false;
  audio.currentTime = 0;
  emit();
});
audio.addEventListener('error', () => {
  if (!state.started || !audio.getAttribute('src')) return;
  state.playing = state.waiting = false;
  state.error = 'That song didn’t load. Check your connection and tap play.';
  emit();
});

/* lock-screen and headphone controls */
function setMetadata() {
  if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: TRACKS[state.index].title,
    artist: 'J Street Apartment Gang',
    album: ALBUM,
    artwork: [{ src: IMG.art, sizes: '512x512', type: 'image/jpeg' }],
  });
}
if ('mediaSession' in navigator) {
  const on = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (e) { /* unsupported action */ } };
  on('play', () => player.toggle());
  on('pause', () => audio.pause());
  on('previoustrack', () => player.prev());
  on('nexttrack', () => player.next());
  on('seekto', (d) => { audio.currentTime = d.seekTime; });
}

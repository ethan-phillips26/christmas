// Plain player for browsers without WebGL (LibreWolf, Tor Browser, some locked-down setups).
import { TRACKS } from './config.js';

export function startFallback() {
  const $ = (id) => document.getElementById(id);
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const audio = new Audio();
  audio.volume = 0.9;
  let index = 0;
  let started = false;

  $('hint').textContent = '3D isn’t available in this browser, so here’s the simple player.';
  $('actions').replaceChildren();
  $('transport').hidden = false;
  $('toast').textContent = 'Want the 3D version? Allow WebGL for this site (LibreWolf: the shield or WebGL icon in the address bar, or set webgl.disabled to false in about:config).';

  const items = [...document.querySelectorAll('#trackList li')];
  function sync() {
    $('tPlayIcon').innerHTML = !audio.paused
      ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>'
      : '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>';
    $('tPlay').setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
    $('nowTitle').textContent = started ? TRACKS[index].title : TRACKS[0].title;
    items.forEach((li, i) => li.classList.toggle('current', started && i === index));
  }
  function play(i) {
    index = (i + TRACKS.length) % TRACKS.length;
    started = true;
    audio.src = TRACKS[index].file;
    audio.play().catch(() => {});
    sync();
  }

  audio.addEventListener('error', () => {
    $('toast').textContent = 'The MP3 files haven’t been added yet.';
  });
  audio.addEventListener('ended', () => { if (index < TRACKS.length - 1) play(index + 1); else sync(); });
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  audio.addEventListener('timeupdate', () => {
    const d = Number.isFinite(audio.duration) ? audio.duration : 0;
    $('tCur').textContent = fmt(audio.currentTime);
    $('tDur').textContent = fmt(d);
    $('tSeek').value = d ? (audio.currentTime / d) * 100 : 0;
  });

  $('tPlay').addEventListener('click', () => {
    if (!started) play(index);
    else if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });
  $('tNext').addEventListener('click', () => play(index + 1));
  $('tPrev').addEventListener('click', () => (audio.currentTime > 3 ? (audio.currentTime = 0) : play(index - 1)));
  $('tSeek').addEventListener('input', (e) => {
    if (Number.isFinite(audio.duration)) audio.currentTime = (e.target.value / 100) * audio.duration;
  });

  // replace the track buttons so they drive this player instead
  items.forEach((li, i) => {
    const old = li.querySelector('button');
    const fresh = old.cloneNode(true);
    old.replaceWith(fresh);
    fresh.addEventListener('click', () => {
      play(i);
      $('transport').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  sync();
}

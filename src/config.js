const base = import.meta.env.BASE_URL;

export const ALBUM = 'A Christmas in J Street';

// Paste your Kunaki product page here, e.g.
// 'https://www.kunaki.com/Sales.asp?PID=PX00XXXXXX'
// While this is empty the order button is greyed out and says ordering opens soon.
export const BUY_URL = '';

// Optional, shown under the order button, e.g. '$12 + shipping'
export const PRICE_NOTE = '';

// Streaming links. These default to search links so they work today.
// Replace with your direct album URLs once the album is live, e.g.
// 'https://open.spotify.com/album/XXXX' and 'https://music.apple.com/us/album/XXXX'
const q = encodeURIComponent(ALBUM);
export const SPOTIFY_URL = '' || `https://open.spotify.com/search/${q}`;
export const APPLE_MUSIC_URL = '' || `https://music.apple.com/us/search?term=${q}`;

// MP3s live in public/audio/. `secs` is shown in the track list before the file loads.
export const TRACKS = [
  { title: 'Making A List',                 secs: 85,  file: `${base}audio/01-making-a-list.mp3` },
  { title: 'We Wish You A Merry Christmas', secs: 66,  file: `${base}audio/02-we-wish-you-a-merry-christmas.mp3` },
  { title: 'Deck The Halls',                secs: 65,  file: `${base}audio/03-deck-the-halls.mp3` },
  { title: 'Frosty The Snowman',            secs: 127, file: `${base}audio/04-frosty-the-snowman.mp3` },
  { title: 'Feliz Navidad',                 secs: 187, file: `${base}audio/05-feliz-navidad.mp3` },
  { title: 'Checking It Twice',             secs: 64,  file: `${base}audio/06-checking-it-twice.mp3` },
];

export const IMG = {
  cover: `${base}img/cover.webp`,
  back: `${base}img/back.webp`,
  insert: `${base}img/insert.webp`,
  disc: `${base}img/disc.webp`,
  spine: `${base}img/spine.jpg`,
  spineLeft: `${base}img/spine-left.jpg`,
  art: `${base}img/art-512.jpg`,
};

const base = import.meta.env.BASE_URL;

export const ALBUM = 'A Christmas in J Street';

// Paste your Kunaki product page here, e.g.
// 'https://www.kunaki.com/Sales.asp?PID=PX00XXXXXX'
// Leave empty to show a disabled "coming soon" button.
export const BUY_URL = '';

// Optional, shown under the order button, e.g. '$12 + shipping'
export const PRICE_NOTE = '';

// Streaming links. These default to search links so they work today.
// Replace with your direct album URLs once the album is live, e.g.
// 'https://open.spotify.com/album/XXXX' and 'https://music.apple.com/us/album/XXXX'
const q = encodeURIComponent(ALBUM);
export const SPOTIFY_URL = '' || `https://open.spotify.com/search/${q}`;
export const APPLE_MUSIC_URL = '' || `https://music.apple.com/us/search?term=${q}`;

// Drop MP3 files in public/audio/ with these names.
export const TRACKS = [
  { title: 'Making A List',             file: `${base}audio/01-making-a-list.mp3` },
  { title: 'We Wish You A Merry Christmas', file: `${base}audio/02-we-wish-you-a-merry-christmas.mp3` },
  { title: 'Deck The Halls',            file: `${base}audio/03-deck-the-halls.mp3` },
  { title: 'Frosty The Snowman',        file: `${base}audio/04-frosty-the-snowman.mp3` },
  { title: 'Feliz Navidad',             file: `${base}audio/05-feliz-navidad.mp3` },
  { title: 'Checking It Twice',         file: `${base}audio/06-checking-it-twice.mp3` },
];

export const IMG = {
  cover: `${base}img/cover.jpg`,
  back: `${base}img/back.jpg`,
  insert: `${base}img/insert.jpg`,
  disc: `${base}img/disc.jpg`,
  spine: `${base}img/spine.jpg`,
  spineLeft: `${base}img/spine-left.jpg`,
};

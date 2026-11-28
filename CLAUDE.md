# CLAUDE.md: "A Christmas in J Street" album site

Handoff notes for the next agent. Written 2026-11-28 at the end of the redesign session.
Also read [PRODUCT.md](PRODUCT.md) (product truth). The sibling album-packaging notes are in `/home/ethan/christmas images/CLAUDE.md`.

## 1. What this is

A one-page site for a friends' Christmas album (J Street Apartment Gang: Ethan Phillips, Alex Munson, Reno Ogden; produced by Ethan Phillips; recorded in J Street Studios).
Vite + three.js, no framework. `npm run dev` / `npx vite` serves it; `npx vite build` writes `dist/`.

Visitors can:
- spin a 3D jewel case, open it, take the disc out and put it in a 3D CD player
- play six tracks (Making A List, We Wish You A Merry Christmas, Deck The Halls, Frosty The Snowman, Feliz Navidad, Checking It Twice)
- open Spotify and Apple Music links, and order a physical CD (Kunaki)

## 2. Files

| File | Role |
|---|---|
| `index.html` | Page markup. Hero, stage, track list, buy and credits, fixed now-playing bar |
| `src/style.css` | The whole visual system |
| `src/main.js` | Page chrome, audio state machine (`pl`), state machine for the case/disc/player (`A.openCase/takeOut/load/eject...`), camera, LCD drawing |
| `src/models.js` | Procedural 3D: `buildCase`, `buildDisc`, `buildPlayer`, textures |
| `src/config.js` | **User-editable:** `BUY_URL`, `PRICE_NOTE`, `SPOTIFY_URL`, `APPLE_MUSIC_URL`, `TRACKS`, `IMG` paths |
| `src/snow.js`, `src/fallback.js` | Snow canvas; non-WebGL fallback |
| `public/img/` | `cover.jpg`, `back.jpg`, `disc.jpg`, `spine.jpg`, `spine-left.jpg` (all derived from the Canva/Kunaki exports, see section 5) |
| `public/audio/` | **Empty.** MP3s still to come, named like `01-making-a-list.mp3` (see `TRACKS`) |
| `backup/` | `pre-kunaki/` (original images + revert script), `pre-canva-export/` (images before the Canva import) |
| `.claude/launch.json` | Dev server config for the in-app preview |

`window.__album` exposes `A`, `run`, `rot`, `THREE`, `caseObj`, `playerObj`, `state`, `playTrack`; `window.__forceView = {pos, target}` pins the camera. They exist for debugging and screenshot scripts. Don't remove them.

## 3. Design decisions (redesign of 2026-11-28)

World: **a municipal street sign at night.** The old cream/gold/serif look is retired; do not bring it back.
- Ground `#08573a` (sign green). White legend and white inset border (`body::before`, 3px, 10px inset). Gold `#ffd24a` for small labels. Red `#c8102e` for play/primary.
- One family: **Overpass** (Highway Gothic cousin), weights 400/600/800/900, uppercase for display.
- Title ends in a white "J STREET" plate. Track list is stacked sign blades with white number tiles; the current track fills red.
- Spotify and Apple Music links are in the hero (right column). They default to **search links** (`open.spotify.com/search/...`, `music.apple.com/us/search?term=...`). Replace with direct album URLs in `config.js` when the album is live.
- **Layout (2026-11-28, split redesign):** reading column on the left (`.intro`, then `.content`: listen links, track list, buy, credits, footer); the 3D viewer (`.viewer#stageWrap`) is a framed panel pinned on the right (`position: sticky`, full viewport height). Under 1000 px it stacks: title, viewer, content. The previous single-column CSS/HTML are in `backup/style.pre-split.css`, `backup/index.pre-zoom.html`.
- The action dock (`.dock`: hint + `#actions` buttons) floats at the bottom of the viewer, so the main button is always on screen. The now-playing controls (`#transport`) live inside the dock when `state === 'loaded'`; on phones the dock goes `position: fixed` at the bottom while playing (`body.has-bar`).
- 3D manipulation: drag turns (with inertia, pitch to ±1.45), right/middle/shift-drag pans, Ctrl/⌘ + wheel or trackpad pinch zooms toward the cursor (plain wheel scrolls the page unless already zoomed), touch pinch zooms + pans, double-click zooms in / resets. Toolbar top-right: zoom out, zoom in, reset, full screen. Keys on the focused canvas: arrows, + / −, 0, F, Enter. Zoom/pan state is `cam` (`zoomWant`, `panWant`), applied on top of `computeView`; `run()` resets it before scripted moves. Once a user turns or zooms an object, idle auto-spin stops until the state changes or Reset. `camera.setViewOffset` lifts the scene above the dock.
- The user removed the crosswalk stripe divider; they read as empty buttons. Do not re-add decorative white rectangles.
- The user dislikes: decorative boxes that look like controls, anything that looks busy over bright lights.
- 3D player: rebuilt as a top-loading hi-fi deck (warm-white chassis, brushed aluminium plate, perforated speaker panels, charcoal keys, red play key, smoked lid, two dials). The interface that `main.js` depends on is unchanged: `root, lid, lcdCanvas, lcdTex, buttons{prev,play,next,eject}, iconTex, ledMat, body, lidGlass, bulbs[], knobs[]`; `PLAYER = {W:3.0, H:0.9, D:1.7}`; disc rests at `y = H/2 + 0.07`; lid pivots on x at the back. The LCD is gold Overpass on near-black green (`drawLCD` in `main.js`).
- The Impeccable skill was invoked but its full flow (init interview, concept-seed roll, decision page, finish reviewer, documenter) was **not run**. `PRODUCT.md` was written from existing site facts. There is no `DESIGN.md`. `impeccable detect` was run once; its only finding was a false positive (flat type hierarchy, because the CSS is external).

## 4. Preview artifact

A Design canvas artifact holds a static one-artboard comp of the new look: https://claude.ai/artifact/WZRFr5yeS5Ckcdioio3vH6 (private; the user has not shared it). It does **not** include later changes (player, now-playing bar, crosswalk removal). Treat the code as the truth. Update the artifact only if asked, via the Design type's `project/` files.

## 5. Images, and the open problem

Sources are the user's Canva exports in `/home/ethan/christmas images/kunaki/`: `front.jpg` (1423×1411), `tray-card.jpg` (1772×1385, includes two 74 px spines), `disc-v1.jpg`, `disc-v2.jpg` (1394×1394). Raw photos (IMG_3849 to 3922) are in the parent folder; see its CLAUDE.md. Do not edit the photos (crop only).

Current wiring:
- `cover.jpg` = `front.jpg`.
- `disc.jpg` = **`disc-v2.jpg`** (user chose v2, the "carry" version). `makeDiscLabel` draws it into the 3D disc.
- `back.jpg` = tray card cropped to the panel between spines: `magick tray-card.jpg -crop 1624x1385+74+0 +repage`.
- `spine.jpg` = right strip (`-crop 74x1385+1698+0`), shown on the case's **hinge-side edge**; `spine-left.jpg` = left strip (`+0+0`), shown on the free edge. Both are drawn by `makeSpineTexture(img)`, centred at true scale (6.25 mm strip on a 10.4 mm edge, 117.25 mm on a 125 mm side).
- The back placeholder UPC (0 12345 67890 5) is still on the card. It needs replacing before a real release.

Kunaki sizes (from kunaki.com/artwork.htm and product-cd.html; the three diagram images on that site only repeat the pixel sizes): front and inside insert 120.5×119.5 mm (1423×1411 px); tray card 150.02×117.25 mm (1772×1385 px) including two 6.25 mm (74 px) spines; disc 118 mm square (1394 px). Kunaki does **not** publish the case's outer size or how the spines fold. The model assumes a standard 142×125×10.4 mm jewel case. That is my assumption, not Kunaki's.

### 1:1 rebuild (2026-11-28, second pass)
`buildCase`/`buildDisc`/`makeDiscLabel` in `src/models.js` are now built in millimetres (`MM = 0.01`, 1 unit = 100 mm) from the constants `CASE`, `KUNAKI`, `CD`, `DISC_SEAT` at the top of the jewel-case section. `main.js` takes `DISC_IN_CASE` from `DISC_SEAT`. Previous versions: `backup/models.pre-kunaki-1to1.js`, `backup/main.pre-kunaki-1to1.js`.
- Kunaki numbers used as-is: front cover 120.50 x 119.50, tray card 150.02 x 117.25 (137.52 back panel + two 6.25 spines folded forward onto the case edges), disc art 118 mm square.
- Not published by Kunaki, so standard values are assumed: case 142 x 125 x 10.4, disc 120 mm / 15 mm hole / 1.2 mm, print area 118 outer / 23 mm inner, clear hub to 33 mm, stacking ring 33-35 mm.
- Polish pass (2026-11-28): disc seat at x = 7 mm (the 120 mm disc has to clear the tray end walls, inner faces ±67.46 mm); booklet centred over the disc; clearer glass (`glass(opacity, env)`); matte tray ribs and hub tips; seat ring stops 0.08 mm short of the disc (was z-fighting); disc edge, hole wall and clear rim darkened (the label material is emissive, so light-coloured clear areas glow). Inspection script with 12 fixed views lives in the session scratchpad (`case.cjs`); previous models.js in `backup/models.pre-polish.js`.
- Edges (2026-11-28): the tray now has matte black walls on all four edges (top, bottom, and just inside both folded spines) (as real black trays do), so the disc can't be seen through those edges; edge glass made clearer so they read black, not gray.
- Lid hinge strip (2026-11-28): the ~18 mm strip of the lid between the hinge and the cover is frosted with fine 1.2 mm vertical ridges (canvas texture, front and inside faces), as on a real case. User chose this over solid black or stretching the cover.
- The lid is now full 142 x 125 and hinges on the outer left edge, as on a real case. The old 18 mm black "hinge block" is gone: from the back the card is the only thing visible across the full width, so the "back overlays the spine" issue is resolved. Verified with Playwright (front, back, both edges, open, held).

## 6. User preferences (learned this session)

- They answer advice questions ("should we...") with a recommendation, then want it built. When they say "do X", just do it.
- They notice small visual faults and describe them briefly; take their wording literally and check the render before replying.
- They want dimensions taken from the source of truth (Kunaki), not eyeballed.
- Keep replies short and plain. Don't narrate tool use.

## 7. Verifying visually (important)

The in-app Browser pane is often hidden or tiny, which stalls animation and gives unusable thumbnails. Use Playwright instead:

- `playwright-core` is installed in the session scratchpad (`.../scratchpad/pw/`; may be cleared). If missing: `npm i playwright-core` in a scratch folder (not in the project). Cached Chromium: `~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`.
- Launch with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` so WebGL works headless. Viewport 1440×900; `deviceScaleFactor: 3` for close-ups.
- Wait for `window.__album.caseObj`, then scroll `#stage` into view and set views:
  `window.__forceView = {pos: new THREE.Vector3(-2.6,0,2.6), target: new THREE.Vector3(-2.6,0,0)}; __album.rot.case.auto = 0; __album.rot.case.yaw = Math.PI` (yaw π = back view; π±0.9 = angled to hinge/free edge; the case sits at x = -2.6; the player at x = +2.5).
- To test playback: `await a.run(a.A.openCase); await a.run(a.A.takeOut); await a.run(a.A.load); a.playTrack(0)` (MP3s don't exist, so it plays a silent demo and shows a toast).
- Dev server: `npx vite` (port 5173, auto-bumps to 5174 if busy). Read each screenshot before reporting.

## 8. Things still open

1. (Resolved) back image / hinge block, see section 5.
2. Real Spotify and Apple Music album URLs in `config.js`; Kunaki `BUY_URL` and `PRICE_NOTE`; the MP3s in `public/audio/`.
3. Replace the placeholder UPC in the tray card (Canva).
4. Mobile layout of the new design was checked once at 375 px (hero stacked correctly); the now-playing bar, player and case close-ups were not checked on a phone width.
5. Bundle is about 780 kB (three.js); Vite warns. Fine for now.
6. An update for the Impeccable skill (v4.11.1) is available; the user was told once and has not asked. Don't run `npx impeccable update` unless they ask.
7. Licensing reminder already given to the user: Frosty The Snowman and Feliz Navidad are still copyrighted; don't print their lyrics anywhere.

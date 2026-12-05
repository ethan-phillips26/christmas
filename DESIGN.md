---
name: A Christmas in J Street
description: The album cover's own night, with their string-light street, cream-gold lettering, cranberry and falling snow.
colors:
  night: "#0e0a07"
  umber: "#1d130b"
  raised: "#24170d"
  gold: "#fbe7b4"
  gold-light: "#ffeec2"
  gold-deep: "#e9c677"
  text: "#f6e7c2"
  soft: "#cdb583"
  cranberry: "#8d121d"
  cranberry-hi: "#b5202c"
  cranberry-deep: "#5c0e16"
  on-cranberry: "#fff2d6"
  ink: "#241508"
  error: "#ffb4a8"
  line: "rgba(246, 231, 194, .13)"
typography:
  display:
    fontFamily: "'Great Vibes', cursive"
    fontSize: "min(19.4vw, 10.4svh, 92px)"
    fontWeight: 400
    lineHeight: 1.12
  headline:
    fontFamily: "'Great Vibes', cursive"
    fontSize: "clamp(48px, 13vw, 64px)"
    fontWeight: 400
    lineHeight: 1.1
  subtitle:
    fontFamily: "'EB Garamond', Garamond, Georgia, serif"
    fontSize: "min(11vw, 5.8svh, 52px)"
    fontWeight: 400
    lineHeight: 0.95
  title:
    fontFamily: "'EB Garamond', Garamond, Georgia, serif"
    fontSize: "clamp(25px, 7.4vw, 32px)"
    fontWeight: 500
    lineHeight: 1.15
  body:
    fontFamily: "'EB Garamond', Garamond, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.45
  button:
    fontFamily: "'EB Garamond', Garamond, Georgia, serif"
    fontSize: "22px"
    fontWeight: 600
  label:
    fontFamily: "'EB Garamond', Garamond, Georgia, serif"
    fontSize: "16px"
    fontWeight: 400
rounded:
  art: "8px"
  print: "12px"
  row: "14px"
  bar: "18px"
  pill: "99px"
  round: "50%"
spacing:
  pad: "clamp(18px, 5vw, 28px)"
  stack: "10px"
  inline: "12px"
  section: "72px"
  signoff: "84px"
  tap: "44px"
components:
  button-gold:
    backgroundColor: "{colors.gold-deep}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "clamp(50px, 7.2svh, 60px)"
    width: "100%"
  button-cranberry:
    backgroundColor: "{colors.cranberry}"
    textColor: "{colors.on-cranberry}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "clamp(50px, 7.2svh, 60px)"
    width: "100%"
  pill-outline:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "52px"
  button-text:
    textColor: "{colors.text}"
    padding: "0 18px"
    height: "{spacing.tap}"
  transport-main:
    backgroundColor: "{colors.gold-deep}"
    textColor: "{colors.ink}"
    rounded: "{rounded.round}"
    size: "70px"
  transport-side:
    textColor: "{colors.text}"
    rounded: "{rounded.round}"
    size: "52px"
  track-row:
    textColor: "{colors.text}"
    rounded: "{rounded.row}"
    padding: "8px 12px"
    height: "60px"
  track-row-current:
    backgroundColor: "{colors.cranberry}"
    textColor: "{colors.on-cranberry}"
    rounded: "{rounded.row}"
  follow-bar:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.gold}"
    rounded: "{rounded.bar}"
    padding: "8px 8px 10px"
  toast:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
---

# Design System: A Christmas in J Street

## Overview

**Creative North Star: "The Cover's Own Night"**

The site is the street on the album cover, after dark. A near-black warm brown ground carries a defocused photograph of the lit trees, snow falls over everything, lettering is cream-gold, and cranberry marks the music. The physical object (jewel case, disc, deck) sits in a pool of warm light and leads; the interface is quiet type and round pills around it.

It is built for a phone first. One centred column, large soft targets, and a first screen that holds title, object and the two main actions together. Wide screens and a phone on its side move the words to the left and give the object the rest.

The earlier cream-paper look and the green street-sign look are both retired. The world refuses the flat link-in-bio music page.

**Key Characteristics:**
- Warm near-black ground, cream-gold type, cranberry for music
- One script for lettering, one old-style serif for everything else
- Real photographs: the lit trees behind, the night's prints below
- Light as depth: glows, soft shadows, a floor pool under the object
- Pills and circles for controls
- Falling snow over the whole page

## Colors

A candlelit palette: one warm black, a family of cream-golds and a deep cranberry.

### Primary
- **Lettering Cream-Gold** (gold): script headings, the title, the now-playing name, slider thumb, equaliser bars and the focus outline.
- **Brass Gold** (gold-deep): the lower stop of the gold button gradient, filled slider and progress, text selection, hover borders.
- **Highlight Cream** (gold-light): the upper stop of the gold gradient only.

### Secondary
- **Cranberry** (cranberry): the "Play the album" pill and the current song row.
- **Lit Cranberry** (cranberry-hi): top of the cranberry button gradient.
- **Shadowed Cranberry** (cranberry-deep): far end of the current-row gradient.

### Neutral
- **Winter Night** (night): page ground and browser theme colour.
- **Umber** (umber): placeholder behind photographs while they load.
- **Raised Umber** (raised): anything floating over the page, meaning the follow-along bar and toast.
- **Candle Text** (text): default reading colour.
- **Faded Candle** (soft): hints, durations, track numbers, credit terms, fine print.
- **Dark Ink** (ink): text and icons on gold.
- **Warm White** (on-cranberry): text on cranberry.
- **Rosy Alert** (error): the playback error line.
- **Faint Rule** (line): hairlines between songs.

### Named Rules
**The Gold Leads, Cranberry Plays Rule.** A gold fill is the main action in view (open the case, play or pause, order the CD). A cranberry fill means the music itself (play the album, the song that is on). Everything else is outlined or bare.

**The Warm Dark Rule.** Dark surfaces are brown-black (night, raised), and rules and washes are tints of the cream, not grey.

## Typography

**Display Font:** Great Vibes (with cursive); its capital A is swapped for Alex Brush, which is pointed like the A on the cover
**Body Font:** EB Garamond (with Garamond, Georgia, serif)

**Character:** The cover's flowing gold script over a bookish old-style serif. The pairing reads like a hand-lettered holiday sleeve with liner notes. Both faces are self-hosted.

### Hierarchy
- **Display** (400, see display token, 1.12): first line of the title, with a 0.6px stroke in its own colour and 0.08em word spacing. Grows to 124px cap on wide screens. The sign-off line uses the same face at clamp(54px, 15vw, 76px).
- **Headline** (400, see headline token, 1.1): section headings.
- **Subtitle** (italic 400): second line of the title, tucked up under the first.
- **Title** (italic 500): name of the song playing; one line, truncated with an ellipsis.
- **Body** (400, 19px, 1.45): reading text. Song names run clamp(17.5px, 4.75vw, 20px).
- **Button** (600, 22px): the two large pills. Outline pills are 400 at 19px.
- **Label** (400, 15px to 18px, sentence case): hints, text links, credit terms, track numbers and times; italic for hints, links, terms and numbers. Times use tabular figures.

### Named Rules
**The Script Is Lettering Rule.** Great Vibes is for the title, section headings and the sign-off, set large (about 46px and up). Controls, song names and running text are EB Garamond.

**The Sentence Case Rule.** Labels and buttons are written as phrases ("Open the case", "All six songs"). Emphasis comes from italic, not capitals or tracking.

**The Printed On The Object Rule.** Overpass appears only as canvas-drawn lettering on the 3D deck (display screen and printed legends). It is part of the device, not a page face.

## Layout

A single centred column. Side padding is the pad token. The first screen is one small-viewport-height flex stack (min 540px): title (capped at 40svh), the object stage taking the remaining room (min 190px), then a dock no wider than 430px holding hint and actions. Following sections are 640px sheets with centred headings, 72px above each; the photo sheet widens to 1040px, and the footer opens with 84px and keeps room below for the follow-along bar. Safe-area insets are honoured top and bottom.

Once a song is on, an upright phone under 900px drops the title and shrinks the stage so deck, transport, songs and streaming links share one screen. Short portrait screens (640px tall or less) drop the hint and counter. From 900px up, the first screen becomes two columns (words at minmax(400px, 42%), object spanning the rest), capped at 1500px wide. A phone on its side (landscape, 500px tall or less) uses the same split at tighter sizes.

Photographs stack in one column, then three across from 600px with one full-width frame shown uncropped.

Interactive targets are generally 44px or more; the compressed playing and short-screen layouts go down to 30px to 40px for secondary links.

## Elevation & Depth

Depth comes from light in a dark scene. At the back is the photograph of lit trees, blurred, darkened and masked so it fades into the ground, with soft dark ellipses behind the words for contrast. The stage has a warm radial glow, and under the object a dark contact shadow inside a pool of amber light that tracks the object's floor. Snow is the front layer. Page sections stay flat on the ground; only controls and floating elements cast shadows.

The 3D objects are lit to match: a warm key light, a red rim from one side and a green one from the other.

### Shadow Vocabulary
- **Gold glow** (`box-shadow: inset 0 1px #fff, 0 10px 30px rgba(255, 191, 77, .26)`): gold pill; the round play button uses the same idea at `0 8px 28px` and .3.
- **Cranberry seat** (`box-shadow: inset 0 1px rgba(255,255,255,.2), 0 10px 22px rgba(0,0,0,.5)`): cranberry pill.
- **Floating bar** (`box-shadow: 0 16px 40px rgba(0,0,0,.65)`): follow-along bar.
- **Cover drop** (`box-shadow: 0 26px 50px rgba(0,0,0,.7)`): the flat cover shown before the 3D scene is ready.
- **Title halo** (`text-shadow: 0 2px 14px #000, 0 0 5px rgba(0,0,0,.9), 0 0 34px rgba(0,0,0,.8)`): title and band name over the lights.

### Named Rules
**The Lettering Stays Readable Rule.** Text over the photograph gets a dark halo or a darkened patch behind it. The lights never compete with words or controls.

## Shapes

Controls are fully round: stadium pills (pill) and circles (round). Containers are gently rounded: song rows (row), photographs (print), the follow-along bar (bar), its thumbnail (art). Borders are rare and fine: a 1px translucent brass edge on outline pills, bar and toast, and hairlines between songs that disappear around the current one. The jewel case, disc and deck keep their real physical geometry.

## Components

### Buttons
Soft, lit and thumb-sized.
- **Gold pill:** vertical gradient from gold-light to gold-deep, ink text, full dock width, gold glow.
- **Cranberry pill:** gradient from cranberry-hi to cranberry, warm white text, optional leading play triangle.
- **Outline pill:** transparent with a brass edge (`rgba(233, 198, 119, .55)`); streaming links, share, and reset view (which adds a night backing at .82).
- **Text button:** italic, underlined in faint cream, offset 5px; secondary steps such as eject.
- **States:** hover (pointer devices only) brightens and lifts 1px or washes the outline pill in brass; press scales to .97 (.9 on circles); disabled gold or cranberry pills desaturate and dim; focus is a 2px gold outline offset 3px.

### Transport
A 70px gold circle for play and pause between two bare 52px circles for previous and next. Above it a 5px seek track filled in brass with a 17px cream thumb, and tabular times in faded candle.

### Song list
Rows divided by faint hairlines: italic number, name, duration. Hover washes the row in 7% cream. The current row fills with a cranberry gradient and swaps its number for three equaliser bars that move only while sound plays.

### Follow-along bar
Appears from the bottom when a song is on and the dock has scrolled away: cover thumbnail, italic gold song name, play and next circles, and a 2px brass progress line.

### Toast
A raised umber pill with a brass edge, centred, for short messages.

### Photo prints
Plain rounded photographs at 3:2 with a 12px gap, no frames or captions.

### The Object Stage
The signature piece: the 3D case, disc and deck on the open night with no panel or frame around them. A flat cover holds the place until the scene is ready, then crossfades. Page motion uses a long ease-out (`cubic-bezier(.16, 1, .3, 1)`); object moves ease in and out. Reduced motion removes the snow and collapses CSS transitions and animations.

### Icons
Inline SVG in the current colour: solid for transport, line (about 1.8 to 2 stroke, rounded ends) for links and share.

## Do's and Don'ts

### Do:
- **Do** keep the ground warm near-black (night) with cream-gold lettering.
- **Do** keep the object unframed and central, with light pooled under it.
- **Do** use gold for the main action and cranberry for the music.
- **Do** keep controls round and at least 44px in the default layout.
- **Do** darken or halo anything that sits over the lights.
- **Do** crop and resize the photographs only; never retouch them.

### Don't:
- **Don't** bring back the cream-paper or green street-sign looks.
- **Don't** set controls, song names or paragraphs in the script.
- **Don't** use Overpass in page UI; it belongs to the deck's printed face.
- **Don't** box the stage or add decorative shapes that look like controls.
- **Don't** place busy detail behind words or buttons.

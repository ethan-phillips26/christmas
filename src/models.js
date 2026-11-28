import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
let GL = null;
export function initModels(renderer) { GL = renderer; }

/* ------------------------------------------------------------------ canvas + texture helpers */
export function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
export function canvasTex(c, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = GL ? GL.capabilities.getMaxAnisotropy() : 4;
  return t;
}
export function loadImage(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}
export function imgTex(img) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = GL ? GL.capabilities.getMaxAnisotropy() : 4;
  t.needsUpdate = true;
  return t;
}
function rand(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/* ------------------------------------------------------------------ lighting environment */
// A little photo studio: big warm softbox above, strips on each side, dim floor bounce.
export function makeStudioEnv(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x120e0b);
  const box = (w, h, color, k, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(14, 9, 0xfff1dc, 7, [0, 9, 3]);         // top softbox
  box(5, 10, 0xffe6c8, 5, [-9, 2, 5]);        // left key strip
  box(3, 10, 0xcfe6ff, 3.2, [9, 2, 4]);       // right cool strip
  box(10, 3, 0xffffff, 3, [0, 3, 10]);        // front fill
  box(4, 9, 0xff6a5a, 2.5, [-8, 1, -7]);      // red rim
  box(4, 9, 0x6affb0, 2.0, [8, 1, -7]);       // green rim
  box(20, 20, 0x3a2a1c, 0.8, [0, -9, 0]);     // floor bounce
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.015).texture;
  pm.dispose();
  return tex;
}

/* ------------------------------------------------------------------ textures */
export function makeSpineTexture(img) {
  // Kunaki spine strip (6.25 x 117.25 mm) centred on a case side (10.4 x 125 mm), same pixel scale
  const H = Math.round(img.height * (125 / 117.25));
  const W = Math.round(H * (0.1 / 1.246));
  const c = cv(W, H);
  const x = c.getContext('2d');
  x.fillStyle = '#17110c';
  x.fillRect(0, 0, W, H);
  x.drawImage(img, Math.round((W - img.width) / 2), Math.round((H - img.height) / 2));
  return canvasTex(c);
}

export function makeInsideTexture() {
  const S = 768;
  const c = cv(S, S);
  const x = c.getContext('2d');
  x.fillStyle = '#120d08';
  x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(201,164,92,.55)';
  x.lineWidth = 3;
  x.strokeRect(40, 40, S - 80, S - 80);
  x.strokeRect(54, 54, S - 108, S - 108);
  x.fillStyle = '#ecd9ab';
  x.textAlign = 'center';
  x.font = 'italic 600 78px "Cormorant Garamond", Georgia, serif';
  x.fillText('Merry Christmas', S / 2, S / 2 - 10);
  x.fillStyle = '#bfae85';
  x.font = '500 30px Jost, sans-serif';
  x.fillText('from the J Street Apartment Gang', S / 2, S / 2 + 50);
  x.fillStyle = '#1f6a40';
  for (const s of [-1, 1]) {
    x.save();
    x.translate(S / 2, S / 2 + 150);
    x.rotate(s * 0.5);
    x.beginPath();
    x.ellipse(s * 34, 0, 36, 16, 0, 0, TAU);
    x.fill();
    x.restore();
  }
  x.fillStyle = '#b3262f';
  for (const [dx, dy] of [[-6, 4], [8, 8], [0, -6]]) {
    x.beginPath();
    x.arc(S / 2 + dx, S / 2 + 150 + dy, 9, 0, TAU);
    x.fill();
  }
  return canvasTex(c);
}

export function makeDiscLabel(discImg) {
  // Texture spans the whole 120 mm disc. Kunaki's art is a 118 mm square; their software masks it to the disc and hub.
  // Print area assumed: 118 mm outer, 23 mm inner (industry standard for replicated discs; Kunaki does not publish the hub mask).
  const S = 2048;
  const k = S / CD.D; // px per mm
  const c = cv(S, S);
  const x = c.getContext('2d');
  const C = S / 2;
  // clear hub (15 mm hole .. 23 mm print edge)
  x.beginPath();
  x.arc(C, C, (CD.printIn / 2) * k, 0, TAU);
  x.arc(C, C, (CD.hole / 2) * k, 0, TAU, true);
  x.fillStyle = 'rgba(210,222,232,.07)';
  x.fill('evenodd');
  // printed area
  x.save();
  x.beginPath();
  x.arc(C, C, (CD.printOut / 2) * k, 0, TAU);
  x.arc(C, C, (CD.printIn / 2) * k, 0, TAU, true);
  x.clip('evenodd');
  const a = CD.art * k;
  x.drawImage(discImg, C - a / 2, C - a / 2, a, a);
  x.restore();
  // 1 mm unprinted clear rim between 118 and 120 mm
  x.beginPath();
  x.arc(C, C, (CD.D / 2) * k, 0, TAU);
  x.arc(C, C, (CD.printOut / 2) * k, 0, TAU, true);
  x.fillStyle = 'rgba(70,78,86,.35)'; // label is emissive, so keep the clear rim dark or it glows
  x.fill('evenodd');
  return canvasTex(c);
}

export function makeRainbowTexture() {
  const S = 1024;
  const c = cv(S, S);
  const x = c.getContext('2d');
  const rg = x.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S / 2);
  rg.addColorStop(0, '#d5dae0');
  rg.addColorStop(0.35, '#8e949c');
  rg.addColorStop(0.7, '#b9bec6');
  rg.addColorStop(1, '#e4e7eb');
  x.fillStyle = rg;
  x.fillRect(0, 0, S, S);
  if (x.createConicGradient) {
    for (const [off, alpha, rep] of [[0.2, 0.7, 2], [1.9, 0.45, 4]]) {
      const g = x.createConicGradient(off, S / 2, S / 2);
      const n = rep * 12;
      for (let i = 0; i <= n; i++) g.addColorStop(i / n, `hsla(${(i * 30) % 360},90%,64%,${alpha})`);
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
    }
  }
  // soft light bands (like a lit disc)
  if (x.createConicGradient) {
    const g = x.createConicGradient(0.6, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.08, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,.4)');
    g.addColorStop(0.58, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,.55)');
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
  }
  // fine tracks
  x.lineWidth = 1;
  for (let r = 130; r < S / 2; r += 3) {
    x.strokeStyle = `rgba(255,255,255,${0.04 + ((r * 7) % 5) * 0.012})`;
    x.beginPath();
    x.arc(S / 2, S / 2, r, 0, TAU);
    x.stroke();
  }
  return canvasTex(c);
}

function makeIconTexture(kind) {
  const S = 128;
  const c = cv(S, S);
  const x = c.getContext('2d');
  x.fillStyle = '#f5f2e8';
  const tri = (x0, dir) => {
    x.beginPath(); x.moveTo(x0, 34); x.lineTo(x0, 94); x.lineTo(x0 + dir * 50, 64); x.closePath(); x.fill();
  };
  if (kind === 'play') { x.beginPath(); x.moveTo(42, 28); x.lineTo(42, 100); x.lineTo(100, 64); x.closePath(); x.fill(); }
  else if (kind === 'pause') { x.fillRect(38, 30, 16, 68); x.fillRect(74, 30, 16, 68); }
  else if (kind === 'prev') { x.fillRect(26, 34, 10, 60); tri(100, -1); }
  else if (kind === 'next') { x.fillRect(92, 34, 10, 60); tri(28, 1); }
  else if (kind === 'eject') {
    x.beginPath(); x.moveTo(64, 30); x.lineTo(104, 74); x.lineTo(24, 74); x.closePath(); x.fill();
    x.fillRect(24, 86, 80, 12);
  }
  return canvasTex(c);
}

export function makeShadowTexture() {
  const c = cv(128, 128);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.6)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return canvasTex(c, { srgb: false });
}

/* ------------------------------------------------------------------ material helpers */
function glass(opacity = 0.14, env = 0.9) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xdff1ec, transparent: true, opacity, roughness: 0.08, metalness: 0,
    clearcoat: 0.6, clearcoatRoughness: 0.12, depthWrite: false, envMapIntensity: env,
  });
}
function printed(map, emissive = 0.5, rough = 0.85) {
  return new THREE.MeshStandardMaterial({
    map, roughness: rough, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: emissive,
  });
}
function edgeLines(w, h, d, opacity = 0.32) {
  const l = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false })
  );
  l.renderOrder = 6;
  return l;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const zAxis = (m) => { m.rotation.x = Math.PI / 2; return m; }; // cylinder axis Y -> Z

/* ------------------------------------------------------------------ jewel case
   Everything below is in millimetres; 1 scene unit = 100 mm.
   Print sizes are Kunaki's (kunaki.com/artwork.htm): front cover 120.50 x 119.50, tray card 150.02 x 117.25
   incl. two 6.25 mm spines, disc art 118 mm square. Kunaki only says "standard retail jewel case, black tray"
   and gives no case size, so the case is the standard 142 x 125 x 10.4 mm jewel case. */
export const MM = 0.01;
export const CASE = { W: 142, H: 125, T: 10.4, wall: 1.2 };
export const KUNAKI = { coverW: 120.5, coverH: 119.5, trayW: 150.02, trayH: 117.25, spine: 6.25 };
export const CD = { D: 120, hole: 15, T: 1.2, art: 118, printOut: 118, printIn: 23, hubClear: 33, stack: [33, 35] };
// disc centre in the case (also used by main.js for DISC_IN_CASE)
// x: the 120 mm disc must sit inside the tray's end walls (inner faces at ±67.46 mm), so its centre is 7 mm right of the case centre
export const DISC_SEAT = { x: 7 * MM, y: 0, z: -1.5 * MM };

export function buildCase(coverTex, backTex, spineImg, spineLeftImg, insertTex) {
  const root = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0e0e0e, roughness: 0.6, clearcoat: 0.08, clearcoatRoughness: 0.6, envMapIntensity: 0.45 });
  const mm = (v) => v * MM;
  const box = (w, h, d, mat, x, y, z, r = 0) => mesh(
    r ? new RoundedBoxGeometry(mm(w), mm(h), mm(d), 2, mm(r)) : new THREE.BoxGeometry(mm(w), mm(h), mm(d)), mat, mm(x), mm(y), mm(z)
  );
  const { W, H, T, wall } = CASE;
  const hw = W / 2, hh = H / 2, ht = T / 2;      // 71, 62.5, 5.2
  const baseTop = 1.4;                            // base walls run z -5.2 .. +1.4, lid z +1.4 .. +5.2
  const clear = (o, ro = 2) => { o.renderOrder = ro; return o; };

  /* ---- base (clear) */
  const backMat = glass(0.06, 0.7), wallMat = glass(0.08, 0.35);
  root.add(clear(box(W, H, wall, backMat, 0, 0, -ht + wall / 2, 0.4)));
  root.add(at(edgeLines(mm(W), mm(H), mm(wall), 0.28), 0, 0, mm(-ht + wall / 2)));
  const bwH = baseTop + ht - wall, bwZ = (-ht + wall + baseTop) / 2;
  for (const sy of [-1, 1]) root.add(clear(box(W, wall, bwH, wallMat, 0, sy * (hh - wall / 2), bwZ)));
  root.add(clear(box(wall, H - 2 * wall, bwH, wallMat, hw - wall / 2, 0, bwZ)));                // free edge
  // hinge-side wall runs to the lid plate; the spine reads through it
  const hingeH = (ht - wall) - (-ht + wall);
  root.add(clear(box(wall, H, hingeH, glass(0.1, 0.35), -hw + wall / 2, 0, 0)));
  root.add(at(edgeLines(mm(W), mm(H), mm(bwH + wall), 0.2), 0, 0, mm((-ht + baseTop) / 2)));

  /* ---- tray card: 137.52 x 117.25 back panel + two 6.25 mm spines folded forward */
  const { trayW, trayH, spine } = KUNAKI;
  const panelW = trayW - 2 * spine;               // 137.52
  const cardZ = -ht + wall + 0.05;                // lies on the clear back plate
  const card = mesh(new THREE.PlaneGeometry(mm(panelW), mm(trayH)), printed(backTex, 0.55, 0.9), 0, 0, mm(cardZ));
  card.rotation.y = Math.PI;                      // printed face looks out the back
  root.add(card);
  const spineMat = (img) => { const t = new THREE.CanvasTexture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return printed(t, 0.55, 0.9); };
  const sZ = cardZ + spine / 2;
  const sR = mesh(new THREE.PlaneGeometry(mm(spine), mm(trayH)), spineMat(spineImg), mm(-panelW / 2), 0, mm(sZ));
  sR.rotation.y = -Math.PI / 2;                   // hinge edge, faces -x
  root.add(sR);
  const sL = mesh(new THREE.PlaneGeometry(mm(spine), mm(trayH)), spineMat(spineLeftImg), mm(panelW / 2), 0, mm(sZ));
  sL.rotation.y = Math.PI / 2;                    // free edge, faces +x
  root.add(sL);

  /* ---- black tray (sits in front of the card, between the spines) */
  const trayZ0 = cardZ + 0.15, trayT = 1.0;
  const trayHalfW = panelW / 2 - 0.4;             // 68.36
  const trayHalfH = hh - wall - 0.1;              // 61.2
  root.add(box(trayHalfW * 2, trayHalfH * 2, trayT, black, 0, 0, trayZ0 + trayT / 2, 0.3));
  const trayFace = trayZ0 + trayT;
  const cx = DISC_SEAT.x / MM;
  // disc well rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(mm(60.8), mm(0.45), 8, 128), black);
  rim.position.set(mm(cx), 0, mm(trayFace + 0.2));
  root.add(rim);
  // raised seat ring the disc rests on (inner clamping area, 33 mm)
  const discBack = DISC_SEAT.z / MM - CD.T / 2;
  const seatH = discBack - trayFace - 0.08;
  root.add(zAxis(mesh(new THREE.CylinderGeometry(mm(16.5), mm(17.5), mm(seatH), 64), black, mm(cx), 0, mm(trayFace + seatH / 2))));
  // hub rosette: 12 teeth gripping the 15 mm hole
  const hubH = discBack + CD.T + 0.6 - trayFace;
  root.add(zAxis(mesh(new THREE.CylinderGeometry(mm(5.2), mm(5.6), mm(hubH), 32), black, mm(cx), 0, mm(trayFace + hubH / 2))));
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8, envMapIntensity: 0.3 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const tooth = box(1.6, 1.2, hubH, black, cx + Math.cos(a) * 6.4, Math.sin(a) * 6.4, trayFace + hubH / 2);
    tooth.rotation.z = a;
    root.add(tooth);
    const tip = box(1.2, 1.0, 0.6, tipMat, cx + Math.cos(a) * 7.0, Math.sin(a) * 7.0, trayFace + hubH - 0.3);
    tip.rotation.z = a;
    root.add(tip);
  }
  // tray side walls along the top and bottom edges, as on a real black tray: they hide the disc from the edges
  const sideTop = ht - wall - 0.6;                  // stops just under the booklet when the lid is shut
  const sideH = sideTop - trayFace, sideT = 1.1;
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.85, envMapIntensity: 0.2 });
  for (const sy of [-1, 1]) {
    root.add(box(trayHalfW * 2, sideT, sideH, sideMat, 0, sy * (trayHalfH - sideT / 2), trayFace + sideH / 2, 0.25));
  }
  // and along the hinge and free edges, just inside the folded spines
  for (const sx of [-1, 1]) {
    root.add(box(0.9, trayHalfH * 2, sideH, sideMat, sx * (trayHalfW - 0.45), 0, trayFace + sideH / 2, 0.25));
  }
  // ribs on the flat hinge-side strip of the tray
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.95, envMapIntensity: 0.25 });
  for (let i = 0; i < 5; i++) root.add(box(0.6, 100, 0.4, ribMat, -64 + i * 2.2, 0, trayFace + 0.2));

  /* ---- hinge knuckles on the base corners */
  const pivot = { x: -hw + 1.5, z: ht - 1.5 };
  for (const sy of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(mm(1.6), mm(1.6), mm(6), 16), black, mm(pivot.x), mm(sy * (hh - 6)), mm(pivot.z - 0.5)));
  }

  /* ---- lid: full 142 x 125, hinged on the left edge */
  const lid = new THREE.Group();
  lid.position.set(mm(pivot.x), 0, mm(pivot.z));
  const L = (x) => x - pivot.x, Lz = (z) => z - pivot.z;   // case mm -> lid-local mm
  const lidMat = glass(0.045, 0.8), lidRim = glass(0.09, 0.35);
  lid.add(clear(box(W, H, wall, lidMat, L(0), 0, Lz(ht - wall / 2), 0.4), 4));
  const lrH = ht - wall - baseTop, lrZ = (baseTop + ht - wall) / 2;
  for (const sy of [-1, 1]) lid.add(clear(box(W - 3, wall, lrH, lidRim, L(1.5), sy * (hh - wall / 2), Lz(lrZ)), 4));
  lid.add(clear(box(wall, H - 2 * wall, lrH, lidRim, L(hw - wall / 2), 0, Lz(lrZ)), 4));
  lid.add(at(edgeLines(mm(W), mm(H), mm(T - baseTop - ht), 0.36), mm(L(0)), 0, mm(Lz((baseTop + ht) / 2))));
  // hinge pins
  for (const sy of [-1, 1]) lid.add(clear(mesh(new THREE.CylinderGeometry(mm(1.2), mm(1.2), mm(8), 16), glass(0.4), 0, mm(sy * (hh - 6)), 0), 4));
  // booklet tabs on the hinge side
  const { coverW, coverH } = KUNAKI;
  const bookX = DISC_SEAT.x / MM;                  // booklet centred over the disc, right edge just inside the free-edge rim
  for (const sy of [-1, 1]) lid.add(clear(box(1.6, 14, 0.8, glass(0.09, 0.35), L(bookX - coverW / 2 - 0.5), sy * 38, Lz(ht - wall - 0.7)), 4));
  // frosted, finely ribbed hinge strip on the lid, between the hinge and the cover (as on a real jewel case)
  {
    const x0 = -hw + wall, x1 = bookX - coverW / 2 - 1.2;      // clear rim at the edge, small gap before the booklet
    const fw = x1 - x0, fh = H - 2 * wall - 1.0;
    const c = cv(256, 16);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(232,240,238,0.34)';
    g.fillRect(0, 0, 256, 16);
    for (let i = 0; i < 4; i++) {                               // 4 ridges per tile
      const x = i * 64;
      g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(x + 4, 0, 10, 16);   // lit face
      g.fillStyle = 'rgba(20,30,28,0.10)'; g.fillRect(x + 40, 0, 12, 16);     // shaded face
    }
    const t = canvasTex(c);
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(fw / 4.8, 1);                                  // 1.2 mm ridge pitch
    const frostMat = new THREE.MeshPhysicalMaterial({
      map: t, transparent: true, roughness: 0.75, metalness: 0, depthWrite: false,
      clearcoat: 0.2, clearcoatRoughness: 0.6, envMapIntensity: 0.5,
    });
    const frost = mesh(new THREE.PlaneGeometry(mm(fw), mm(fh)), frostMat, mm(L(x0 + fw / 2)), 0, mm(Lz(ht + 0.02)));
    frost.renderOrder = 5;
    lid.add(frost);
    // same frosting seen from inside when the lid is open
    const back = mesh(new THREE.PlaneGeometry(mm(fw), mm(fh)), frostMat, mm(L(x0 + fw / 2)), 0, mm(Lz(ht - wall - 0.02)));
    back.rotation.y = Math.PI;
    back.renderOrder = 5;
    lid.add(back);
  }
  // front cover insert 120.50 x 119.50 mm (+ its inside panel)
  const bookZ = ht - wall - 0.05;
  lid.add(mesh(new THREE.PlaneGeometry(mm(coverW), mm(coverH)), printed(coverTex, 0.5, 0.8), mm(L(bookX)), 0, mm(Lz(bookZ))));
  const inside = mesh(new THREE.PlaneGeometry(mm(coverW), mm(coverH)), printed(insertTex || makeInsideTexture(), 0.4, 0.9), mm(L(bookX)), 0, mm(Lz(bookZ - 0.2)));
  inside.rotation.y = Math.PI;
  lid.add(inside);
  root.add(lid);

  return { root, lid };
}

/* ------------------------------------------------------------------ the disc
   120 mm diameter, 15 mm hole, 1.2 mm thick. Print 118 mm outer / 23 mm inner (see makeDiscLabel). */
function discRing(r0, r1, segs) {
  const g = new THREE.RingGeometry(r0, r1, segs, 1);
  const p = g.attributes.position, uv = g.attributes.uv, R = (CD.D / 2) * MM;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * R) + 0.5, p.getY(i) / (2 * R) + 0.5);
  return g;
}
export function buildDisc(labelTex, rainbowTex) {
  const R = (CD.D / 2) * MM, hole = (CD.hole / 2) * MM, t = CD.T * MM, hubR = (CD.hubClear / 2) * MM;
  const g = new THREE.Group();

  const top = new THREE.Mesh(discRing(hole, R, 192), new THREE.MeshStandardMaterial({
    map: labelTex, transparent: true, roughness: 0.5, metalness: 0,
    emissive: 0xffffff, emissiveMap: labelTex, emissiveIntensity: 0.55, envMapIntensity: 0.8,
  }));
  top.position.z = t / 2;
  g.add(top);

  // mirrored data side, 33 mm .. 118 mm
  const bottom = new THREE.Mesh(discRing(hubR, (CD.printOut / 2) * MM, 192), new THREE.MeshPhysicalMaterial({
    map: rainbowTex, emissive: 0xffffff, emissiveMap: rainbowTex, emissiveIntensity: 0.22,
    metalness: 0.85, roughness: 0.26, iridescence: 0.6, iridescenceIOR: 1.6, envMapIntensity: 1.5,
  }));
  bottom.material.iridescenceThicknessMinimum = 200;
  bottom.material.iridescenceThicknessMaximum = 700;
  bottom.rotation.y = Math.PI;
  bottom.position.z = -t / 2;
  g.add(bottom);

  // clear polycarbonate: hub (15..33 mm) and outer rim (118..120 mm) on the data side
  const pcMat = new THREE.MeshPhysicalMaterial({ color: 0xdfe8f0, transparent: true, opacity: 0.08, depthWrite: false, roughness: 0.3, envMapIntensity: 1, side: THREE.DoubleSide });
  for (const [a, b] of [[hole, hubR], [(CD.printOut / 2) * MM, R]]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 160, 1), pcMat);
    m.rotation.y = Math.PI;
    m.position.z = -t / 2;
    g.add(m);
  }

  // outer edge
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x5f676e, metalness: 0.3, roughness: 0.5, envMapIntensity: 0.45 });
  g.add(zAxis(new THREE.Mesh(new THREE.CylinderGeometry(R, R, t, 192, 1, true), rimMat)));

  // hole wall
  g.add(zAxis(new THREE.Mesh(
    new THREE.CylinderGeometry(hole, hole, t, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2c3338, roughness: 0.4, envMapIntensity: 0.4, side: THREE.BackSide })
  )));

  // stacking ring, 33..35 mm, 0.2 mm proud of the data side
  const [s0, s1] = CD.stack.map((d) => (d / 2) * MM);
  const prof = [new THREE.Vector2(s0, 0), new THREE.Vector2(s0 + 0.0002, 0.0002), new THREE.Vector2(s1 - 0.0002, 0.0002), new THREE.Vector2(s1, 0)];
  const stack = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.12, envMapIntensity: 1.0, depthWrite: false, side: THREE.DoubleSide,
  }));
  stack.rotation.x = -Math.PI / 2;
  stack.position.z = -t / 2;
  g.add(stack);

  g.userData.R = R;
  return g;
}

/* ------------------------------------------------------------------ the player
   A top-loading hi-fi deck in the Rams/Braun tradition: warm-white chassis, brushed aluminium deck plate,
   perforated speaker panels, charcoal keys with one red play key, smoked acrylic lid. */
export const PLAYER = { W: 3.0, H: 0.9, D: 1.7 };

function makeBrushedTexture() {
  const c = cv(512, 512);
  const x = c.getContext('2d');
  const r = rand(11);
  x.fillStyle = '#c4c8cc';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const y = r() * 512;
    x.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.04 + r() * 0.1})` : `rgba(40,45,55,${0.03 + r() * 0.08})`;
    x.lineWidth = 0.6 + r() * 1.2;
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(512, y + (r() - 0.5) * 3);
    x.stroke();
  }
  const t = canvasTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makePerforatedTexture() {
  const W = 512, Hh = 384;
  const c = cv(W, Hh);
  const x = c.getContext('2d');
  x.fillStyle = '#b8bcc1';
  x.fillRect(0, 0, W, Hh);
  const step = 13;
  for (let row = 0, y = 10; y < Hh - 4; y += step * 0.866, row++) {
    for (let px = (row % 2 ? step / 2 : 0) + 10; px < W - 4; px += step) {
      x.fillStyle = '#121315';
      x.beginPath();
      x.arc(px, y, 3.6, 0, TAU);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)';
      x.beginPath();
      x.arc(px - 0.9, y - 1.1, 1.1, 0, TAU);
      x.fill();
    }
  }
  return canvasTex(c);
}

function makePlatterTexture() {
  const S = 512;
  const c = cv(S, S);
  const x = c.getContext('2d');
  x.fillStyle = '#1c1e20';
  x.fillRect(0, 0, S, S);
  for (let rr = 20; rr < S / 2; rr += 5) {
    x.strokeStyle = (rr / 5) % 3 === 0 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.25)';
    x.lineWidth = 1.2;
    x.beginPath();
    x.arc(S / 2, S / 2, rr, 0, TAU);
    x.stroke();
  }
  return canvasTex(c);
}

function makeInkTexture(w, h, draw) {
  const c = cv(w, h);
  const x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  draw(x, w, h);
  return canvasTex(c);
}

export function buildPlayer() {
  const { H, D } = PLAYER;
  const root = new THREE.Group();
  const fz = D / 2; // front face

  const body = new THREE.MeshStandardMaterial({ color: 0xe9e5d8, roughness: 0.6, metalness: 0 });
  const alu = new THREE.MeshStandardMaterial({ map: makeBrushedTexture(), color: 0xffffff, metalness: 0.92, roughness: 0.36, envMapIntensity: 1.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe4e6ea, metalness: 1, roughness: 0.16, envMapIntensity: 1.6 });
  const charcoal = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.45, metalness: 0.15 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, roughness: 0.55 });
  const redKey = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.38, metalness: 0.1 });

  // chassis, top plate, reveal line
  const shell = mesh(new RoundedBoxGeometry(3.0, 0.78, D, 6, 0.08), body, 0, -0.06, 0);
  root.add(shell);
  root.add(mesh(new THREE.BoxGeometry(2.9, 0.02, 1.58), black, 0, 0.335, -0.005));
  root.add(mesh(new RoundedBoxGeometry(2.9, 0.12, 1.6, 4, 0.04), alu, 0, 0.39, -0.02));
  for (const fx of [-1.25, 1.25]) for (const fzz of [-0.62, 0.62]) {
    root.add(mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 24), black, fx, -H / 2 - 0.02, fzz));
  }

  // deck: bezel, recess, textured platter, hub, spindle
  const deckY = H / 2;
  root.add(mesh(new THREE.TorusGeometry(0.75, 0.022, 14, 120), chrome, 0, deckY + 0.004, 0).rotateX(Math.PI / 2));
  root.add(mesh(new THREE.TorusGeometry(0.705, 0.007, 8, 120), redKey, 0, deckY + 0.006, 0).rotateX(Math.PI / 2));
  root.add(mesh(new THREE.CylinderGeometry(0.73, 0.73, 0.012, 96), black, 0, deckY + 0.002, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.014, 96), new THREE.MeshStandardMaterial({ map: makePlatterTexture(), roughness: 0.7, metalness: 0.2 }), 0, deckY + 0.014, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 48), charcoal, 0, deckY + 0.02, 0));
  root.add(mesh(new THREE.BoxGeometry(0.07, 0.006, 0.52), black, 0, deckY + 0.012, 0.31));
  root.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 24), new THREE.MeshPhysicalMaterial({ color: 0x1a2a4a, roughness: 0.1, clearcoat: 1 }), 0, deckY + 0.02, 0.4));
  root.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.08, 28), chrome, 0, deckY + 0.05, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    root.add(mesh(new THREE.BoxGeometry(0.02, 0.018, 0.02), chrome, Math.cos(a) * 0.062, deckY + 0.06, Math.sin(a) * 0.062));
  }

  // printed legend on the plate
  const legend = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.075),
    new THREE.MeshStandardMaterial({
      map: makeInkTexture(1024, 52, (x, w, h) => {
        x.fillStyle = '#26292c';
        x.font = '800 30px Overpass, Arial, sans-serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        if ('letterSpacing' in x) x.letterSpacing = '7px';
        x.fillText('COMPACT DISC DIGITAL AUDIO', w / 2, h / 2 + 1);
      }),
      transparent: true, roughness: 0.5, metalness: 0.2, depthWrite: false,
    })
  );
  legend.rotation.x = -Math.PI / 2;
  legend.position.set(0, deckY + 0.003, 0.7);
  root.add(legend);

  // smoked acrylic lid, hinged at the back
  const lid = new THREE.Group();
  lid.position.set(0, H / 2 + 0.14, -0.72);
  const lidGlass = mesh(
    new RoundedBoxGeometry(1.8, 0.04, 1.5, 3, 0.018),
    new THREE.MeshPhysicalMaterial({
      color: 0x14181a, transparent: true, opacity: 0.3, roughness: 0.08, metalness: 0,
      clearcoat: 0.7, clearcoatRoughness: 0.1, depthWrite: false, envMapIntensity: 1.6,
    }),
    0, 0, 0.74
  );
  lidGlass.renderOrder = 5;
  lid.add(lidGlass);
  lid.add(mesh(new THREE.BoxGeometry(1.82, 0.046, 0.03), alu, 0, 0, 1.49));
  for (const sx of [-0.905, 0.905]) lid.add(mesh(new THREE.BoxGeometry(0.03, 0.046, 1.5), alu, sx, 0, 0.74));
  lid.add(mesh(new THREE.BoxGeometry(1.82, 0.046, 0.03), alu, 0, 0, -0.005));
  lid.add(mesh(new RoundedBoxGeometry(0.3, 0.05, 0.07, 3, 0.02), charcoal, 0, -0.012, 1.52));
  root.add(lid);
  root.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 24), chrome, 0, H / 2 + 0.14, -0.73).rotateZ(Math.PI / 2));
  for (const sx of [-0.88, 0.88]) root.add(mesh(new RoundedBoxGeometry(0.1, 0.17, 0.09, 2, 0.02), charcoal, sx, H / 2 + 0.08, -0.77));

  // speaker panels (front, left and right)
  const perf = new THREE.MeshStandardMaterial({ map: makePerforatedTexture(), metalness: 0.75, roughness: 0.42, envMapIntensity: 1.2 });
  for (const sx of [-1, 1]) {
    const cx = sx * 1.02;
    root.add(mesh(new RoundedBoxGeometry(0.88, 0.64, 0.016, 3, 0.015), black, cx, -0.06, fz + 0.002));
    root.add(mesh(new THREE.PlaneGeometry(0.84, 0.6), perf, cx, -0.06, fz + 0.0115));
  }

  // display
  const lcdCanvas = cv(360, 112);
  const lcdTex = canvasTex(lcdCanvas);
  const lcdMat = new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false });
  root.add(mesh(new RoundedBoxGeometry(0.98, 0.36, 0.014, 3, 0.012), black, 0, 0.12, fz + 0.003));
  root.add(mesh(new THREE.PlaneGeometry(0.9, 0.28), lcdMat, 0, 0.12, fz + 0.0115));

  // printed name under the keys
  const nameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.07),
    new THREE.MeshStandardMaterial({
      map: makeInkTexture(780, 70, (x, w, h) => {
        x.fillStyle = '#2a2d30';
        x.font = '900 40px Overpass, Arial, sans-serif';
        x.textAlign = 'left';
        x.textBaseline = 'middle';
        x.fillText('J STREET', 6, h / 2 + 2);
        x.font = '600 24px Overpass, Arial, sans-serif';
        x.textAlign = 'right';
        if ('letterSpacing' in x) x.letterSpacing = '4px';
        x.fillText('STEREO CD', w - 6, h / 2 + 2);
      }),
      transparent: true, roughness: 0.6, depthWrite: false,
    })
  );
  nameplate.position.set(0, -0.375, fz + 0.001);
  root.add(nameplate);

  // dials on the plate (volume, bass): knurled, with a red index
  const knobs = [];
  for (const kx of [-1.18, 1.18]) {
    const k = new THREE.Group();
    k.add(mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.075, 48), charcoal, 0, 0.0375, 0));
    k.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.006, 48), chrome, 0, 0.078, 0));
    k.add(mesh(new THREE.BoxGeometry(0.012, 0.008, 0.075), redKey, 0, 0.082, -0.03));
    k.position.set(kx, deckY, 0.42);
    k.rotation.y = kx < 0 ? 0.7 : -0.5;
    root.add(k);
    knobs.push(k);
  }

  // transport keys
  const buttons = {};
  const iconTex = { prev: makeIconTexture('prev'), play: makeIconTexture('play'), pause: makeIconTexture('pause'), next: makeIconTexture('next'), eject: makeIconTexture('eject') };
  for (const [name, bx] of [['prev', -0.33], ['play', -0.11], ['next', 0.11], ['eject', 0.33]]) {
    const b = new THREE.Group();
    b.add(mesh(new RoundedBoxGeometry(0.19, 0.13, 0.07, 3, 0.03), name === 'play' ? redKey : charcoal));
    const icon = mesh(new THREE.PlaneGeometry(0.095, 0.095), new THREE.MeshBasicMaterial({ map: iconTex[name], transparent: true, toneMapped: false }), 0, 0, 0.0365);
    b.add(icon);
    b.position.set(bx, -0.21, fz + 0.014);
    b.userData = { button: name, baseZ: b.position.z, press: 0 };
    root.add(b);
    buttons[name] = { group: b, icon };
  }

  // status LED beside the display
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x331111, emissive: 0xff2a2a, emissiveIntensity: 0.1 });
  root.add(mesh(new THREE.SphereGeometry(0.026, 16, 12), ledMat, 0.52, -0.21, fz + 0.012));


  return { root, lid, lcdCanvas, lcdTex, buttons, iconTex, ledMat, body: shell, lidGlass, bulbs: [], knobs };
}

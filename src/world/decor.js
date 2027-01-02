import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fishCanvas } from './fish.js';
import { glowTexture } from './scenery.js';

// The things you bought for the fish house. Each one is a single mesh, and only what is up exists.
// `spot` is [x, y, z, turn, scale, lean]: where its middle goes, and which way it faces.
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), INK = '#15181b';
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')]; };
const texture = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// Cloth and boards in a dim house need a little light of their own to read. Each picture gets a
// margin, PAD of its width on every side, with a soft shadow painted in it, so it hangs on the wall.
const PAD = 0.06;
const cut = (art, glow = 0.2) => {
  const p = Math.round(art.width * PAD), [cv, g] = canvas(art.width + 2 * p, art.height + 2 * p); g.shadowColor = 'rgba(8,5,3,.6)'; g.shadowBlur = p * 0.7; g.shadowOffsetY = p * 0.3; g.shadowOffsetX = p * 0.12; g.drawImage(art, p, p);
  const map = texture(cv); return new THREE.MeshLambertMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: glow, transparent: true, depthWrite: false, alphaTest: 0.02, side: THREE.DoubleSide });
};
const padded = (w, h, n = 1) => new THREE.PlaneGeometry(w * (1 + 2 * PAD), h + 2 * PAD * w, n, 1);
const path = (g, d, fill, stroke, wide = 5) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } };
const word = (g, s, x, y, size, color, wide = 999) => { const f = n => `850 ${n}px "National Park",sans-serif`; g.font = f(size); const w = g.measureText(s).width; if (w > wide) g.font = f(size * wide / w); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

// Pennants: 900 by 300, with a picture at the wide end
const football = g => { g.save(); g.translate(128, 150); g.rotate(-0.5); path(g, 'M-78 0C-50-52 50-52 78 0C50 52-50 52-78 0Z', '#8a4a22', INK, 7); path(g, 'M-34 0H34M-20-12V12M0-12V12M20-12V12', null, '#fff', 7); g.restore(); };
const baseball = g => { g.save(); g.translate(126, 150); g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fillStyle = '#fbf8ef'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); path(g, 'M-40-50C-14-22-14 22-40 50M40-50C14-22 14 22 40 50', null, '#c8213a', 6); path(g, 'M-34-26l14-6M-30-8l14-2M-30 10l14 2M-34 28l14 6M34-26l-14-6M30-8l-14-2M30 10l-14 2M34 28l-14 6', null, '#c8213a', 4); g.restore(); };
const gopher = g => { path(g, 'M46 214C46 186 210 186 210 214S46 242 46 214Z', '#d3ecf6', INK, 6); path(g, 'M70 214C70 200 186 200 186 214S70 226 70 214Z', '#1f5f85'); path(g, 'M84 212V126C84 66 172 66 172 126V212Z', '#b07a42', INK, 7); path(g, 'M92 88a14 14 0 1 1 16-14M164 88a14 14 0 1 0-16-14', '#b07a42', INK, 7); path(g, 'M104 150C104 128 152 128 152 150S104 184 104 150Z', '#f0dcb4'); path(g, 'M116 158h24v22h-24zM128 158v22', '#fff', INK, 5); path(g, 'M118 142C118 134 138 134 138 142S118 152 118 142Z', INK); for (const x of [110, 146]) { g.fillStyle = INK; g.beginPath(); g.arc(x, 116, 8, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 3, 113, 3, 0, 7); g.fill(); } };
const dog = g => { path(g, 'M54 128C44 172 66 236 128 238S212 172 202 128C196 84 60 84 54 128Z', '#f4ead6', INK, 7); path(g, 'M58 128C40 118 36 150 50 168M198 128C216 118 220 150 206 168', '#b98a55', INK, 7); path(g, 'M74 176C74 150 116 150 128 168C140 150 182 150 182 176C182 218 156 222 128 208C100 222 74 218 74 176Z', '#fff', INK, 6); path(g, 'M108 160C108 146 148 146 148 160C148 172 108 172 108 160Z', INK); path(g, 'M92 208l8-20 10 16M164 208l-8-20-10 16', '#fff', INK, 5); for (const x of [94, 162]) { g.fillStyle = INK; g.beginPath(); g.arc(x, 138, 9, 0, 7); g.fill(); } path(g, 'M78 122l28 6M178 122l-28 6', null, INK, 7); path(g, 'M60 112C64 40 192 40 196 112Z', '#7a0019', INK, 7); path(g, 'M50 102H206V126H50Z', '#fff', INK, 7); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 48, 19, 0, 7); g.fill(); g.stroke(); };
const FLAGS = {
  'flag-purple': ['#4f2683', '#ffc62f', 'NEXT YEAR!', football], 'flag-navy': ['#14284b', '#d62f45', 'APRIL YET?', baseball],
  'flag-maroon': ['#7a0019', '#ffcc33', 'GO RODENTS', gopher], 'flag-dogs': ['#ffcc33', '#7a0019', 'HILL DOGS', dog]
};
function flag(id) {
  const [cloth, trim, text, art] = FLAGS[id], [cv, g] = canvas(900, 300); g.beginPath(); g.moveTo(6, 6); g.lineTo(892, 150); g.lineTo(6, 294); g.fillStyle = cloth; g.fill(); g.save(); g.clip(); g.fillStyle = trim; g.fillRect(0, 0, 30, 300);
  g.strokeStyle = trim; g.lineWidth = 16; g.beginPath(); g.moveTo(6, 6); g.lineTo(892, 150); g.lineTo(6, 294); g.stroke(); g.restore(); g.save(); g.translate(24, 21); g.scale(0.86, 0.86); art(g); g.restore();
  // The letters shrink with the cloth
  const n = [...text]; let x = 232; n.forEach((c, i) => { const k = 1 - (x - 6) / 886, size = Math.max(26, 176 * k); g.font = `850 ${size}px "National Park",sans-serif`; const w = g.measureText(c).width; x += w / 2; g.save(); g.translate(x, 150 + size * 0.04); g.scale(1, 1.08); word(g, c, 0, 0, size, cloth === '#14284b' ? '#fff' : trim); g.restore(); x += w / 2 + 3; });
  const geo = padded(1, 1 / 3, 18), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 + 0.012 * Math.sin((p.getX(i) + 0.5) * 9)); geo.computeVertexNormals(); return new THREE.Mesh(geo, cut(cv, 0.28));
}
// A flat cutout with a picture on it, h over w
const panel = (w, h, px, draw, glow, z = 0.03) => { const [cv, g] = canvas(px, Math.round(px * h / w)); draw(g, cv.width, cv.height); return new THREE.Mesh(padded(w, h).translate(0, 0, z), cut(cv, glow)); };
const MOUTH = { x: 90, y: 230, step: 26 };       // where the jaw is on the jig thief's board, in its picture
const WALL = {
  sweater() {
    return panel(0.74, 0.74, 512, g => {
      const body = 'M182 62L112 92L22 262L108 312L140 254V474H372V254L404 312L490 262L400 92L330 62C300 100 212 100 182 62Z', red = '#a6192e', wheat = '#e8d3a2'; path(g, 'M256 60V34C256 16 280 14 280 30', null, '#9aa3a8', 7); path(g, 'M192 74C226 50 244 46 256 46S286 50 320 74', null, '#c79a5e', 13); path(g, body, '#154734'); g.save(); g.clip(new Path2D(body));
      for (const [y, h, c] of [[356, 18, wheat], [374, 44, red], [418, 18, wheat]]) { g.fillStyle = c; g.fillRect(130, y, 252, h); }
      for (const s of [1, -1]) { g.save(); if (s < 0) { g.translate(512, 0); g.scale(-1, 1); } g.translate(64, 288); g.rotate(0.51); for (const [y, h, c] of [[-86, 14, wheat], [-72, 34, red], [-38, 14, wheat]]) { g.fillStyle = c; g.fillRect(-70, y, 140, h); } g.restore(); } g.restore();
      path(g, 'M182 62C212 100 300 100 330 62L314 54C290 80 222 80 198 54Z', red, INK, 5); path(g, 'M244 92l24 26M268 92l-24 26', null, '#f4efe2', 6);
      // The crest: a pine and a north star, on a puck
      g.beginPath(); g.arc(256, 226, 78, 0, 7); g.fillStyle = wheat; g.fill(); g.lineWidth = 9; g.strokeStyle = red; g.stroke(); path(g, 'M256 172L292 222H274L302 258H266V280H246V258H210L238 222H220Z', '#154734'); path(g, 'M304 176l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z', red); path(g, body, null, INK, 7);
      path(g, 'M150 262V344M362 262V344', null, 'rgba(0,0,0,.35)', 6); path(g, 'M196 330C204 380 192 420 200 466M322 322C312 372 326 424 316 466M160 128C172 160 172 190 162 226M352 128C340 160 340 190 350 226', null, 'rgba(0,0,0,.2)', 7);
    }, 0.24);
  },
  sticks() {
    return panel(0.86, 0.78, 512, (g, W) => {
      const stick = flip => { g.save(); if (flip) { g.translate(W, 0); g.scale(-1, 1); } path(g, 'M58 20L366 380C380 398 400 404 474 392', null, INK, 34); path(g, 'M58 20L366 380C380 398 400 404 474 392', null, flip ? '#c79a5e' : '#d8b279', 24); path(g, 'M384 396C404 404 430 400 474 392', null, '#23272b', 25); path(g, 'M58 20L92 60', null, '#e9e4d6', 25); path(g, 'M190 174L214 202', null, flip ? '#a6192e' : '#2f5d9a', 25); g.restore(); }; stick(false); stick(true);
      path(g, 'M206 330C206 306 306 306 306 330V360C306 384 206 384 206 360Z', '#1c2024', '#4a5158', 5); path(g, 'M206 332C206 352 306 352 306 332', null, '#4a5158', 5);
    }, 0.22, 0.035);
  },
  singer() {
    return panel(0.78, 0.364, 720, (g, W, H) => {
      path(g, `M40 6H${W - 40}Q${W - 6} 6 ${W - 6} 40V${H - 40}Q${W - 6} ${H - 6} ${W - 40} ${H - 6}H40Q6 ${H - 6} 6 ${H - 40}V40Q6 6 40 6Z`, '#5b3820', '#2c1809', 12); path(g, `M34 26H${W - 34}V${H - 26}H34Z`, null, '#a0703f', 4);
      g.drawImage(fishCanvas('walleye'), 60, 6, W - 120, (W - 120) / 2); path(g, `M${W / 2 - 128} ${H - 72}h256v44h-256Z`, '#d8b44a', '#6b4a12', 4); word(g, 'PRESS HERE. NOPE', W / 2, H - 49, 25, '#3a2508', 236); g.fillStyle = '#c8213a'; g.beginPath(); g.arc(W - 62, H - 52, 17, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#2c1809'; g.stroke();
    }, 0.3);
  },
  bridge() {
    return panel(0.82, 0.6, 640, (g, W, H) => {
      g.fillStyle = '#3a2616'; g.fillRect(0, 0, W, H); g.fillStyle = '#8a6236'; g.fillRect(8, 8, W - 16, H - 16); g.save(); g.beginPath(); g.rect(34, 34, W - 68, H - 68); g.clip(); const s = g.createLinearGradient(0, 34, 0, 300); s.addColorStop(0, '#46568c'); s.addColorStop(0.5, '#d9718a'); s.addColorStop(1, '#ffc36a'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(456, 262, 34, 0, 7); g.fill(); path(g, 'M0 300V246C90 214 210 210 330 238S560 246 640 224V300Z', '#5d5474'); g.fillStyle = '#ffd98a'; for (let i = 0; i < 34; i++) g.fillRect(44 + i * 47 % 560, 252 + i * 29 % 36, 4, 4); g.fillStyle = '#35506b'; g.fillRect(0, 296, W, 200); for (let i = 0; i < 46; i++) { g.fillStyle = i % 3 ? 'rgba(255,196,120,.5)' : 'rgba(20,32,50,.35)'; g.fillRect((i * 83) % W, 304 + (i * 37) % 130, 30 + i % 5 * 16, 4); }
      // Two towers, the span between them, and a ship on its way in
      path(g, 'M286 316l10-22h168l22 22-14 22H306Z', '#7c2320'); g.fillStyle = '#efe6d2'; g.fillRect(428, 268, 30, 28); const iron = '#2a3440'; for (const x of [150, 500]) { path(g, `M${x} 326V92M${x + 38} 326V92`, null, iron, 9); for (let y = 92; y < 310; y += 39) path(g, `M${x} ${y}l38 39M${x + 38} ${y}l-38 39M${x} ${y}h38`, null, iron, 4); }
      path(g, 'M150 92H538M150 122H538', null, iron, 7); for (let x = 188; x < 500; x += 31.2) path(g, `M${x} 92l15.600 30 15.600-30`, null, iron, 4); path(g, 'M188 208H500M188 178H500', null, iron, 7); for (let x = 188; x < 500; x += 31.2) path(g, `M${x} 208l15.600-30 15.600 30`, null, iron, 4); path(g, 'M0 330H190V350H0ZM498 330H640V350H498Z', '#cfc6b4'); word(g, 'AUNT CAROL', 540, 418, 15, '#ffe9c0'); g.restore();
    }, 0.3);
  },
  // The pike, in the flesh, with every jig it took still hanging off its jaw
  thief(won) {
    return panel(0.98, 0.5, 900, (g, W, H) => {
      path(g, `M60 14H${W - 60}Q${W - 10} 14 ${W - 10} 64V${H - 64}Q${W - 10} ${H - 14} ${W - 60} ${H - 14}H60Q10 ${H - 14} 10 ${H - 64}V64Q10 14 60 14Z`, '#6b4526', '#2c1809', 14); path(g, `M44 42H${W - 44}V${H - 42}H44Z`, null, '#a0703f', 5);
      g.drawImage(fishCanvas('pike'), 30, -36, W - 60, (W - 60) / 2);
      const jigs = won?.jigs ?? ['waxie'], tone = { spoon: '#e8b23c', rattle: '#ff6a2b', minnow: '#9be04a', waxie: '#ff5a9a', swimmer: '#58a9d8', tungsten: '#c9b2f0', dropper: '#e0663a', tube: '#f2f4f2', blade: '#b9c6cf', lipless: '#f0b429', hook: '#dfe7ee' };
      jigs.forEach((k, i) => { const x = MOUTH.x + (i % 6) * MOUTH.step, y = MOUTH.y + (i % 3) * 24 + (i / 6 | 0) * 30; path(g, `M${x} ${MOUTH.y - 6}Q${x + 7} ${(MOUTH.y + y) / 2} ${x} ${y}`, null, '#f2f4f2', 3); path(g, `M${x} ${y}v24q0 14 13 10`, null, INK, 7); path(g, `M${x} ${y}v24q0 14 13 10`, null, '#dfe7ee', 4); g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = tone[k]; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); });
      path(g, `M${W / 2 - 170} ${H - 92}h340v56h-340Z`, '#d8b44a', '#6b4a12', 5); word(g, `THE JIG THIEF${won ? `, ${Math.floor(won.length)} INCHES` : ''}`, W / 2, H - 63, 30, '#3a2508', 316);
    }, 0.3);
  },
  // Two horns, a waist, a gold plate and a paisley or two. It is nobody's real guitar.
  guitar() {
    return panel(1.06, 0.46, 1000, g => {
      const body = 'M96 236C84 150 150 96 226 112C270 121 292 142 336 128C372 116 392 78 436 74C452 74 452 92 440 106C424 128 430 146 452 160C462 190 462 250 452 276C426 290 420 314 440 340C452 356 444 372 426 368C378 358 366 324 326 316C286 310 262 340 214 344C140 350 98 304 96 236Z', gold = '#f2c14e';
      for (const [c, w] of [[INK, 20], ['#e0ae3c', 12]]) path(g, 'M110 250C230 452 690 452 930 226', null, c, w); // the strap hangs behind it
      const s = g.createLinearGradient(90, 80, 440, 370); s.addColorStop(0, '#9a4df0'); s.addColorStop(0.45, '#6a1fc0'); s.addColorStop(1, '#3d0f7c'); path(g, body, s); g.save(); g.clip(new Path2D(body));
      for (const [x, y, k, r] of [[160, 170, 1, 0.4], [178, 300, 0.9, -0.9], [392, 128, 0.6, 1.2], [398, 322, 0.6, -0.4]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); path(g, 'M0-26C26-26 30 12 6 22C-10 28-28 16-22 0C-18-10-4-8-4 2M0-14C12-12 14 6 2 10', null, 'rgba(236,206,255,.55)', 5); g.restore(); }
      path(g, 'M112 206C122 146 176 124 224 132', null, 'rgba(255,255,255,.5)', 9); g.restore(); path(g, body, null, INK, 9);
      path(g, 'M262 176C314 168 372 164 440 170V262C392 276 330 276 270 262C286 234 282 204 262 176Z', '#f6f0fa', gold, 5);
      path(g, 'M440 196H850V240H440Z', '#2b1420', INK, 6); for (let i = 0; i < 15; i++) { const x = 846 - 392 * (1 - 0.92 ** (i + 1)) / (1 - 0.92 ** 15); path(g, `M${x} 198V238`, null, gold, 4); if ([2, 4, 6, 8, 11].includes(i)) { g.fillStyle = '#e9d6ff'; g.beginPath(); g.arc(x + 12, 218, 5, 0, 7); g.fill(); } }
      path(g, 'M848 192C880 172 936 150 962 164C982 176 966 196 944 200C962 214 958 236 936 242C906 250 872 246 848 244Z', '#6a1fc0', INK, 7); for (let i = 0; i < 6; i++) { g.fillStyle = gold; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(874 + (i % 3) * 27, i < 3 ? 184 - (i % 3) * 6 : 234, 7, 0, 7); g.fill(); g.stroke(); }
      for (const x of [308, 382]) path(g, `M${x} 184h22v68h-22Z`, '#1b1024', gold, 4); path(g, 'M224 184h26v68h-26Z', gold, INK, 5); for (let i = 0; i < 6; i++) path(g, `M238 ${200 + i * 7.200}H852`, null, i % 2 ? '#fff3cf' : '#ffd466', 1.8);
      for (const [x, y] of [[214, 294], [256, 292]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fillStyle = gold; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
    }, 0.32);
  },
  neon() {
    const [cv, g] = canvas(640, 480), tube = (d, c, w = 9) => { const p = new Path2D(d); g.lineCap = g.lineJoin = 'round'; for (const [k, a] of [[5, 0.1], [3.2, 0.2], [2, 0.35]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w * k; g.stroke(p); } g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = w; g.stroke(p); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w * 0.4; g.stroke(p); };
    g.fillStyle = '#101418'; g.beginPath(); g.roundRect(6, 6, 628, 468, 26); g.fill(); tube('M40 60C40 44 48 36 64 36H576C592 36 600 44 600 60V420C600 436 592 444 576 444H64C48 444 40 436 40 420Z', '#ff8a2a', 7);
    tube('M178 236C150 236 150 206 168 192C154 158 176 122 214 126C246 130 252 162 240 190C270 176 380 160 460 214C478 224 486 214 500 206C498 246 462 282 380 288C300 294 214 290 178 236Z', '#5fe3ff'); tube('M168 158L112 172L170 178', '#ffd34a', 8); tube('M172 206C190 220 216 222 236 210', '#fff', 6); for (const [x, y] of [[300, 210], [344, 206], [388, 212], [322, 236], [368, 238], [412, 238]]) tube(`M${x} ${y}l18 6`, '#fff', 6); g.fillStyle = '#ff4438'; g.beginPath(); g.arc(200, 158, 9, 0, 7); g.fill(); tube('M96 312C140 296 180 328 224 312S312 296 356 312S444 328 488 312S530 304 548 310', '#3f8bff', 7);
    g.font = '850 72px "National Park",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [w, a] of [[26, 0.14], [16, 0.25]]) { g.globalAlpha = a; g.strokeStyle = '#ff4f7b'; g.lineWidth = w; g.strokeText('COLD ENOUGH', 320, 382, 480); } g.globalAlpha = 1; g.fillStyle = '#ffc2d2'; g.fillText('COLD ENOUGH', 320, 382, 480); g.strokeStyle = '#ff4f7b'; g.lineWidth = 3; g.strokeText('COLD ENOUGH', 320, 382, 480);
    const face = new THREE.MeshBasicMaterial({ map: texture(cv) }), sign = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.05).translate(0, 0, 0.035), [0, 1, 2, 3, 4, 5].map(i => (i === 4 ? face : edge)));
    // Its light on the wall behind it. The old tubes dip now and then.
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.1).translate(0, 0, 0.008), new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#ff6a8c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sign.add(wash);
    sign.userData.tick = t => { const p = t % 19, k = p < 0.07 || (p > 0.16 && p < 0.21) ? 0.72 : 1; face.color.setScalar(k); wash.material.opacity = 0.7 * k; }; return sign;
  }
};
const edge = new THREE.MeshBasicMaterial({ color: '#0c0f12' });

// Bulbs on a wire that sags from hook to hook. The bulbs and the wire are one mesh.
const BULBS = { 'lights-purple': ['#a45bff', '#ffc62f'], 'lights-green': ['#35d878', '#ff4a3c'], 'lights-cabin': ['#ff5a46', '#ffc04a', '#58d88a', '#57b9ff', '#ff8ad0'], 'lights-ice': ['#8f3dff', '#f0dcff', '#b066ff', '#e04fd0'] };
function lights(id, pts) {
  const spots = [], tones = [], parts = [], color = new THREE.Color(), paint = (g, c) => { color.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([color.r, color.g, color.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g); }; let n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = V(...pts[i]), b = V(...pts[i + 1]), len = a.distanceTo(b), at = k => a.clone().lerp(b, k).add(V(0, -4 * k * (1 - k) * 0.03 * len, 0)), count = Math.max(2, Math.round(len / 0.21));
    paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => at(k / 8))), 16, 0.0045, 5), '#161c18');
    for (let k = 0; k < count; k++) { const p = at((k + 0.5) / count), list = BULBS[id]; paint(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 8).translate(p.x, p.y - 0.012, p.z), '#161c18'); const drop = id === 'lights-ice' ? [0.15, 0.08, 0.2, 0.11][n % 4] : 0; paint(drop ? new THREE.CylinderGeometry(0.013, 0.002, drop, 6).translate(p.x, p.y - 0.022 - drop / 2, p.z) : new THREE.SphereGeometry(0.019, 8, 6).scale(1, 1.35, 1).translate(p.x, p.y - 0.042, p.z), list[n++ % list.length]); spots.push(p.x, p.y - 0.042 - drop / 3, p.z); tones.push(color.r, color.g, color.b); }
  }
  // A small glow around every bulb, all drawn at once
  const glow = new THREE.BufferGeometry(); glow.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); glow.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const string = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })); string.add(new THREE.Points(glow, new THREE.PointsMaterial({ map: glowTexture(), size: 0.36, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }))); return string;
}
// Two panels, tied back, under a short valance: w and h are the glass. They hang in front of the
// frame and stop above the sill, so the wood never cuts through the cloth.
// Velvet is plain cloth with a sheen, and the valance has a gold fringe.
function curtains(w, h, velvet) {
  const [cv, g] = canvas(256, 256); g.fillStyle = velvet ? '#5a1a9a' : '#b3261e'; g.fillRect(0, 0, 256, 256);
  if (velvet) for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, 'rgba(20,0,50,.5)'); q.addColorStop(0.5, 'rgba(190,120,255,.38)'); q.addColorStop(1, 'rgba(20,0,50,.5)'); g.fillStyle = q; g.fillRect(i * 32, 0, 32, 256); } else { g.fillStyle = 'rgba(12,10,12,.62)'; for (const i of [0, 128]) { g.fillRect(i, 0, 64, 256); g.fillRect(0, i, 256, 64); } }
  const map = texture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; const parts = [], S = 0.24, cloth = (x0, x1, y0, y1, waist, lift) => {
    const W = x1 - x0, geo = new THREE.PlaneGeometry(W, y1 - y0, 22, 8), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / W + 0.5, v = p.getY(i) / (y1 - y0) + 0.5, pull = waist ? 1 - 0.36 * Math.exp(-(((v - 0.3) / 0.22) ** 2)) : 1, side = waist < 0 ? 0 : 1; uv.setXY(i, (x0 + W * u) / S, (y0 + (y1 - y0) * v) / S); p.setXYZ(i, x0 + W * (waist ? (side ? 1 - (1 - u) * pull : u * pull) : u), y0 + (y1 - y0) * v, lift + 0.014 * Math.sin(u * W * 62)); } geo.computeVertexNormals(); parts.push(geo); };
  const p = Math.min(0.26, w * 0.24); cloth(-w / 2 - 0.13, -w / 2 - 0.13 + p, -h / 2 + 0.006, h / 2 + 0.05, -1, 0.084); cloth(w / 2 + 0.13 - p, w / 2 + 0.13, -h / 2 + 0.006, h / 2 + 0.05, 1, 0.084); cloth(-w / 2 - 0.15, w / 2 + 0.15, h / 2 - 0.07, h / 2 + 0.08, 0, 0.11);
  const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: velvet ? 0.24 : 0.14, side: THREE.DoubleSide }));
  if (velvet) {
    const gold = [], wide = w + 0.3, n = Math.round(wide / 0.026); for (let i = 0; i < n; i++) gold.push(new THREE.CylinderGeometry(0.0045, 0.0075, 0.034, 5).translate((i + 0.5) / n * wide - wide / 2, h / 2 - 0.083, 0.112)); gold.push(new THREE.BoxGeometry(wide, 0.012, 0.012).translate(0, h / 2 - 0.066, 0.114));
    for (const s of [-1, 1]) gold.push(new THREE.CylinderGeometry(0.011, 0.011, p * 0.72, 8).rotateZ(PI / 2 - s * 0.12).translate(s * (w / 2 + 0.13 - p * 0.33), -h * 0.2, 0.108)); m.add(new THREE.Mesh(mergeGeometries(gold), new THREE.MeshLambertMaterial({ color: '#e0ae3c', emissive: '#5a3c08' })));
  } return m;
}

// Colored parts for one mesh, and the board a thing on the wall stands on
const pieces = () => { const parts = [], tint = new THREE.Color(); return [parts, (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3); tint.set(c); for (let i = 0; i < n; i++) a.set([tint.r, tint.g, tint.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); parts.push(q); }]; };
const board = put => { put(new THREE.BoxGeometry(0.46, 0.022, 0.18).translate(0.02, -0.011, 0), '#7a5230'); for (const x of [-0.14, 0.18]) put(new THREE.BoxGeometry(0.022, 0.09, 0.1).translate(x, -0.066, -0.035), '#7a5230'); };
// Purple boots with a tall heel, a gold zipper and cleats for the ice, one turned out a little
function boots(shelf) {
  const [parts, put] = pieces(), SUEDE = '#7429cc', DARK = '#431484', GOLD = '#eab645';
  for (const [x, z, ry] of [[-0.05, 0.035, 0.12], [0.075, -0.04, -0.3]]) {
    const at = (g, c) => put(g.rotateY(ry).translate(x, 0, z), c), s = new THREE.Shape(); s.moveTo(-0.052, 0.068); s.bezierCurveTo(-0.066, 0.12, -0.04, 0.17, -0.046, 0.245); s.lineTo(0.03, 0.245); s.bezierCurveTo(0.03, 0.18, 0.014, 0.13, 0.03, 0.095); s.bezierCurveTo(0.055, 0.062, 0.105, 0.052, 0.122, 0.022); s.lineTo(0.05, 0.02); s.bezierCurveTo(0.02, 0.024, -0.01, 0.06, -0.052, 0.068);
    at(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.015), SUEDE);
    at(new THREE.CylinderGeometry(0.021, 0.01, 0.07, 10).translate(-0.037, 0.037, 0), DARK); at(new THREE.BoxGeometry(0.082, 0.01, 0.05).translate(0.082, 0.013, 0), DARK); at(new THREE.BoxGeometry(0.094, 0.014, 0.062).translate(-0.008, 0.248, 0), '#f2ead8');
    at(new THREE.BoxGeometry(0.006, 0.13, 0.005).translate(-0.012, 0.165, 0.0285), GOLD); for (let i = 0; i < 3; i++) at(new THREE.SphereGeometry(0.0065, 8, 6).translate(0.008 + i * 0.006, 0.2 - i * 0.032, 0.029), GOLD);
    for (const u of [0.055, 0.082, 0.109]) at(new THREE.ConeGeometry(0.005, 0.01, 6).rotateX(PI).translate(u, 0.005, 0.015), '#c9d0d4');
  }
  if (shelf) board(put); return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: '#1c0a30' }));
}

// A loon carved out of basswood and painted by hand. `shelf` puts a board under it.
function loon(shelf) {
  const [parts, put] = pieces(), BLACK = '#171b1e', WHITE = '#efe9da';
  const ball = (x, y, z, a, b, c, col, rz = 0, n = 22) => put(new THREE.SphereGeometry(1, n, n > 9 ? 16 : 4).scale(a, b, c).rotateZ(rz).translate(x, y, z), col);
  ball(0, 0.062, 0, 0.165, 0.062, 0.078, BLACK, 0.05); ball(0.01, 0.045, 0, 0.158, 0.045, 0.072, WHITE); ball(-0.155, 0.078, 0, 0.05, 0.018, 0.034, BLACK, -0.35);      // body, belly, tail
  const neck = new THREE.CatmullRomCurve3([V(0.105, 0.07, 0), V(0.138, 0.115, 0), V(0.132, 0.158, 0), V(0.146, 0.186, 0)]); put(new THREE.TubeGeometry(neck, 18, 0.03, 14), BLACK); put(new THREE.TorusGeometry(0.0305, 0.0055, 8, 24).rotateX(PI / 2 - 0.1).rotateZ(-0.12).translate(0.137, 0.127, 0), WHITE);
  ball(0.156, 0.194, 0, 0.041, 0.031, 0.029, BLACK); put(new THREE.ConeGeometry(0.0125, 0.082, 12).rotateZ(-PI / 2 - 0.05).translate(0.226, 0.189, 0), '#2a2f33'); for (const s of [1, -1]) { ball(0.171, 0.2, s * 0.0245, 0.0065, 0.0065, 0.005, '#c4261d'); ball(0.173, 0.202, s * 0.0288, 0.0024, 0.0024, 0.002, '#fff'); }
  // The checkered back, one dab of the brush at a time
  for (let i = 0; i < 9; i++) for (let k = -3; k <= 3; k++) { const u = -0.115 + i * 0.026, w = k / 3.6, x = u + (k & 1) * 0.013, e = 1 - (x / 0.165) ** 2 - w * w; if (e < 0.1) continue; ball(x, 0.062 + 0.063 * Math.sqrt(e) + x * 0.05, w * 0.078, 0.0062, 0.0026, 0.0045, WHITE, 0, 6); }
  if (shelf) board(put);
  return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: '#1a1510' }));
}

// The decoy you win in Survival: a cedar fish with a burned-in pattern, copper fins and a bent copper tail, on a stand
function carved(shelf) {
  const [parts, put] = pieces(), COPPER = '#c9743a', body = new THREE.LatheGeometry([[0, 0.17], [0.018, 0.16], [0.03, 0.135], [0.039, 0.09], [0.042, 0.04], [0.038, -0.025], [0.029, -0.085], [0.017, -0.13], [0.011, -0.15], [0, -0.152]].reverse().map(p => new THREE.Vector2(...p)), 20).rotateZ(-PI / 2).scale(1, 1, 0.78).translate(0, 0.1, 0);
  put(body, '#a8703c'); const fin = (p, m) => { const s = new THREE.Shape(p.map(q => new THREE.Vector2(...q))); put(m(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false })), COPPER); };
  fin([[0, 0.006], [-0.065, 0.045], [-0.045, 0], [-0.065, -0.045], [0, -0.006]], g => g.rotateY(0.3).translate(-0.145, 0.1, 0)); fin([[0.05, 0], [0.01, 0.04], [-0.045, 0.028], [-0.04, 0]], g => g.translate(-0.005, 0.136, 0));
  for (const s of [1, -1]) { fin([[0.02, 0], [-0.03, 0.065], [-0.055, 0.055], [-0.02, 0]], g => g.rotateX(s * 1.9).translate(0.06, 0.082, s * 0.022)); put(new THREE.SphereGeometry(0.0075, 10, 8).translate(0.128, 0.11, s * 0.0205), '#e9c46a'); put(new THREE.SphereGeometry(0.0042, 8, 6).translate(0.13, 0.111, s * 0.0265), '#14100b');
    put(new THREE.TorusGeometry(0.026, 0.0022, 5, 16, 2.2).rotateZ(-1.1).translate(0.07, 0.1, s * 0.0285), '#4a2a12'); for (let i = 0; i < 5; i++) { const x = 0.065 - i * 0.034, r = [0.0405, 0.0405, 0.038, 0.032, 0.0255][i]; for (const a of [0.15, 0.62, 1.08]) put(new THREE.SphereGeometry(0.0055, 8, 6).scale(1.3, 0.8, 0.8).translate(x - a * 0.008, 0.1 + Math.sin(a) * r, s * Math.cos(a) * r * 0.78), '#4a2a12'); } }
  put(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8).translate(0.01, 0.034, 0), '#8d6a33'); put(new THREE.CylinderGeometry(0.05, 0.056, 0.014, 20).translate(0.01, 0.007, 0), '#4b2e1a');
  if (shelf) board(put); return new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#1f1408' }));
}

// `up` says what hangs in each place. `at` is where this house has room.
export function hangUp(up, at) {
  const root = new THREE.Group(), add = (m, [x, y, z, ry = 0, k = 1, rx = 0]) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.scale.setScalar(k); m.renderOrder = -18; root.add(m); if (m.userData.tick) root.userData.tick = m.userData.tick; };
  if (FLAGS[up.flag]) add(flag(up.flag), at.flag); if (WALL[up.wall]) add(WALL[up.wall](up.won), at.wall); if (BULBS[up.lights]) add(lights(up.lights, at.lights), [0, 0, 0]);
  const small = { loon, boots, carved }[up.shelf]; if (small) { const m = small(at.shelf[1] > 0.4); m.castShadow = true; add(m, at.shelf); }
  if (up.window) { const [x, y, z, w, h, ry = 0, rx = 0] = at.window; add(curtains(w, h, up.window === 'velvet'), [x, y, z, ry, 1, rx]); } return root;
}
export function takeDown(root) { root.traverse(o => { if (!o.isMesh && !o.isPoints) return; o.geometry.dispose(); for (const m of [o.material].flat()) if (m !== edge) { m.map?.dispose(); m.dispose(); } }); root.removeFromParent(); }

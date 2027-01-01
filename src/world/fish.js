import * as THREE from 'three';
import { makeRng } from '../sim/rng.js';

// Each species is a side profile plus a paint routine. The same painting wraps
// the solid body and cuts out the fins. Coordinates: x runs snout 0 to tail 1,
// y is up, both in body lengths.
const SHAPES = {
  walleye: {
    top: [[0, .0], [.03, .022], [.1, .05], [.2, .083], [.34, .102], [.5, .092], [.66, .062], [.78, .037], [.86, .032]],
    bot: [[0, -.006], [.03, -.024], [.1, -.05], [.2, -.078], [.34, -.098], [.5, -.09], [.66, -.056], [.78, -.034], [.86, -.032]], width: .58,
    back: '#4a4a22', side: '#a8892f', belly: '#efe8d2', eye: [.088, .02, .0185, '#d9dccb']
  },
  sauger: {
    top: [[0, 0], [.03, .018], [.1, .042], [.2, .07], [.34, .085], [.5, .077], [.66, .054], [.78, .033], [.86, .028]],
    bot: [[0, -.006], [.03, -.02], [.1, -.042], [.2, -.066], [.34, -.08], [.5, -.075], [.66, -.049], [.78, -.03], [.86, -.028]], width: .62,
    back: '#4b4538', side: '#8d7f5f', belly: '#eeeade', eye: [.086, .016, .0175, '#cfd4c8']
  },
  perch: {
    top: [[0, -.004], [.04, .028], [.11, .062], [.2, .108], [.32, .134], [.46, .122], [.62, .08], [.76, .044], [.85, .036]],
    bot: [[0, -.012], [.04, -.036], [.11, -.066], [.2, -.1], [.32, -.122], [.46, -.115], [.62, -.07], [.76, -.04], [.85, -.036]], width: .5,
    back: '#4d5522', side: '#c9a93a', belly: '#f3ecd4', eye: [.088, .018, .0165, '#d8b545']
  },
  pike: {
    top: [[0, .004], [.05, .012], [.12, .022], [.18, .04], [.28, .062], [.45, .07], [.62, .066], [.74, .05], [.82, .03], [.88, .027]],
    bot: [[0, -.012], [.05, -.021], [.12, -.032], [.18, -.046], [.28, -.062], [.45, -.07], [.62, -.062], [.74, -.045], [.82, -.028], [.88, -.027]], width: .68,
    back: '#2c3d1e', side: '#647a35', belly: '#ede9d0', eye: [.128, .016, .0125, '#d9b84a']
  },
  eelpout: {
    top: [[0, .0], [.04, .026], [.1, .043], [.2, .058], [.34, .06], [.5, .05], [.68, .034], [.82, .022], [.91, .016]],
    bot: [[0, -.012], [.04, -.03], [.1, -.05], [.2, -.074], [.34, -.08], [.5, -.058], [.68, -.037], [.82, -.022], [.91, -.016]], width: .82,
    back: '#4a3b22', side: '#7f6a3c', belly: '#d9cda6', eye: [.075, .022, .0105, '#8f8a5c']
  },
  whitefish: {
    top: [[0, -.012], [.03, .01], [.09, .036], [.18, .074], [.32, .102], [.46, .098], [.62, .068], [.76, .036], [.85, .029]],
    bot: [[0, -.02], [.03, -.034], [.09, -.054], [.18, -.08], [.32, -.1], [.46, -.096], [.62, -.064], [.76, -.035], [.85, -.029]], width: .54,
    back: '#56645a', side: '#aebbbc', belly: '#f4f5f0', eye: [.066, .002, .0135, '#d8d6b8']
  },
  roundwhite: {
    top: [[0, -.004], [.03, .014], [.09, .034], [.18, .06], [.32, .079], [.48, .078], [.64, .058], [.77, .033], [.86, .027]],
    bot: [[0, -.016], [.03, -.03], [.09, -.046], [.18, -.066], [.32, -.081], [.48, -.079], [.64, -.056], [.77, -.032], [.86, -.027]], width: .78,
    back: '#5a5130', side: '#b9b08a', belly: '#f6f3e6', eye: [.062, .006, .0125, '#d8cf9c']
  },
  laketrout: {
    top: [[0, .0], [.03, .022], [.1, .048], [.2, .075], [.34, .092], [.5, .088], [.66, .062], [.78, .04], [.87, .034]],
    bot: [[0, -.012], [.03, -.028], [.1, -.054], [.2, -.082], [.34, -.1], [.5, -.095], [.66, -.062], [.78, -.038], [.87, -.034]], width: .6,
    back: '#39443f', side: '#6e7a70', belly: '#e9e6da', eye: [.078, .014, .0135, '#d2bd72']
  },
  coho: {
    top: [[0, -.002], [.03, .02], [.1, .05], [.2, .082], [.34, .104], [.5, .1], [.66, .07], [.78, .043], [.87, .037]],
    bot: [[0, -.012], [.03, -.028], [.1, -.054], [.2, -.082], [.34, -.104], [.5, -.1], [.66, -.066], [.78, -.041], [.87, -.037]], width: .55,
    back: '#3c5568', side: '#b4c0c6', belly: '#f7f8f6', eye: [.074, .012, .0125, '#cfd0b4']
  },
  crappie: {
    top: [[0, .012], [.04, .034], [.1, .06], [.17, .086], [.28, .142], [.42, .162], [.58, .13], [.72, .07], [.83, .045]],
    bot: [[0, .0], [.04, -.03], [.1, -.074], [.2, -.122], [.32, -.156], [.45, -.158], [.6, -.115], [.73, -.06], [.83, -.045]], width: .36,
    back: '#4d5a48', side: '#aab5a2', belly: '#f0f1e8', eye: [.092, .022, .0215, '#d6cf9c']
  },
  bluegill: {
    top: [[0, .0], [.04, .036], [.1, .082], [.18, .13], [.3, .168], [.44, .172], [.58, .136], [.72, .068], [.82, .046]],
    bot: [[0, -.012], [.04, -.044], [.1, -.088], [.2, -.14], [.32, -.168], [.45, -.166], [.6, -.118], [.72, -.06], [.82, -.046]], width: .38,
    back: '#3d4a37', side: '#6f7d4e', belly: '#e0a03e', eye: [.1, .024, .021, '#7a4a2a']
  },
  bass: {
    top: [[0, .004], [.04, .032], [.11, .062], [.2, .096], [.34, .122], [.48, .114], [.64, .078], [.76, .05], [.85, .042]],
    bot: [[0, -.02], [.04, -.05], [.11, -.08], [.2, -.108], [.34, -.124], [.48, -.116], [.64, -.074], [.76, -.047], [.85, -.042]], width: .58,
    back: '#33421f', side: '#8c9a55', belly: '#eeeeda', eye: [.1, .028, .0155, '#b98a3a']
  },
  pumpkinseed: {
    top: [[0, .0], [.04, .038], [.1, .088], [.18, .138], [.3, .178], [.44, .18], [.58, .14], [.72, .07], [.82, .046]],
    bot: [[0, -.012], [.04, -.044], [.1, -.09], [.2, -.144], [.32, -.172], [.45, -.168], [.6, -.118], [.72, -.06], [.82, -.046]], width: .38,
    back: '#46542f', side: '#9a8b45', belly: '#e8892a', eye: [.1, .026, .02, '#8a3a22']
  },
  rockbass: {
    top: [[0, .0], [.04, .034], [.11, .074], [.2, .116], [.32, .146], [.46, .142], [.6, .108], [.73, .062], [.83, .046]],
    bot: [[0, -.016], [.04, -.046], [.11, -.082], [.2, -.118], [.32, -.14], [.46, -.136], [.6, -.098], [.73, -.056], [.83, -.046]], width: .46,
    back: '#403c22', side: '#8f7d45', belly: '#d9cfa8', eye: [.1, .026, .0245, '#c8281c']
  },
  smallmouth: {
    top: [[0, .004], [.04, .03], [.11, .06], [.2, .092], [.34, .116], [.48, .11], [.64, .077], [.76, .05], [.85, .042]],
    bot: [[0, -.016], [.04, -.042], [.11, -.072], [.2, -.1], [.34, -.116], [.48, -.11], [.64, -.072], [.76, -.047], [.85, -.042]], width: .58,
    back: '#4a3f22', side: '#8d7a42', belly: '#e9e2c6', eye: [.1, .028, .0165, '#c0442a']
  },
  muskie: {
    top: [[0, .004], [.05, .012], [.12, .021], [.18, .037], [.28, .057], [.45, .065], [.62, .062], [.74, .048], [.82, .029], [.88, .026]],
    bot: [[0, -.012], [.05, -.021], [.12, -.031], [.18, -.044], [.28, -.058], [.45, -.065], [.62, -.058], [.74, -.043], [.82, -.027], [.88, -.026]], width: .7,
    back: '#4c5236', side: '#a5a274', belly: '#f0ecd8', eye: [.128, .016, .0115, '#d9b84a']
  },
  bowfin: {
    top: [[0, .0], [.04, .026], [.1, .044], [.2, .062], [.34, .07], [.5, .068], [.68, .056], [.8, .046], [.88, .04]],
    bot: [[0, -.014], [.04, -.034], [.1, -.054], [.2, -.07], [.34, -.076], [.5, -.07], [.68, -.054], [.8, -.044], [.88, -.04]], width: .76,
    back: '#33391f', side: '#6f7140', belly: '#dcd6ae', eye: [.078, .02, .011, '#b8893a']
  },
  carp: {
    top: [[0, -.018], [.04, .014], [.1, .05], [.2, .098], [.32, .13], [.46, .126], [.62, .088], [.76, .052], [.85, .044]],
    bot: [[0, -.034], [.04, -.05], [.1, -.074], [.2, -.1], [.32, -.116], [.46, -.112], [.62, -.076], [.76, -.048], [.85, -.042]], width: .62,
    back: '#5a4820', side: '#b08a3a', belly: '#ead9a0', eye: [.088, .014, .0125, '#d9a93a']
  },
  bullhead: {
    top: [[0, -.004], [.03, .026], [.08, .048], [.16, .074], [.27, .094], [.4, .09], [.56, .072], [.72, .052], [.84, .042]],
    bot: [[0, -.022], [.03, -.046], [.08, -.064], [.16, -.082], [.28, -.1], [.42, -.1], [.56, -.078], [.72, -.05], [.84, -.04]], width: .84,
    back: '#4a4420', side: '#8f7f35', belly: '#ecd98a', eye: [.085, .022, .0095, '#a08a4a']
  },
  tullibee: {
    top: [[0, .002], [.03, .02], [.09, .04], [.18, .066], [.32, .088], [.46, .085], [.62, .06], [.76, .034], [.85, .028]],
    bot: [[0, -.012], [.03, -.028], [.09, -.05], [.18, -.074], [.32, -.092], [.46, -.088], [.62, -.06], [.76, -.034], [.85, -.028]], width: .52,
    back: '#4a6272', side: '#b8c6cc', belly: '#f6f7f4', eye: [.064, .008, .0155, '#dcdcc0']
  },
  sturgeon: {
    top: [[0, -.004], [.05, .012], [.1, .03], [.17, .048], [.28, .062], [.42, .06], [.58, .048], [.72, .034], [.84, .024], [.9, .022]],
    bot: [[0, -.016], [.05, -.024], [.1, -.034], [.17, -.05], [.28, -.06], [.42, -.06], [.58, -.046], [.72, -.03], [.84, -.018], [.9, -.012]], width: .8,
    back: '#4c4a3c', side: '#7f7a62', belly: '#e6e0ca', eye: [.112, .012, .0075, '#b9a56a']
  },
  drum: {
    top: [[0, -.012], [.03, .022], [.09, .066], [.18, .118], [.29, .148], [.42, .134], [.58, .092], [.74, .052], [.84, .036]],
    bot: [[0, -.028], [.03, -.046], [.09, -.066], [.2, -.09], [.32, -.1], [.46, -.092], [.6, -.066], [.74, -.042], [.84, -.034]], width: .5,
    back: '#5c6166', side: '#a9adac', belly: '#f1f1ec', eye: [.096, .024, .0165, '#c9b27a']
  },
  goldeye: {
    top: [[0, .004], [.04, .028], [.1, .05], [.2, .078], [.34, .096], [.48, .094], [.62, .076], [.75, .046], [.84, .034]],
    bot: [[0, -.012], [.04, -.04], [.1, -.074], [.2, -.112], [.34, -.13], [.48, -.118], [.62, -.082], [.75, -.046], [.84, -.034]], width: .38,
    back: '#54707e', side: '#c6d0d2', belly: '#f8f8f4', eye: [.07, .012, .0245, '#efb52e']
  },
  steelhead: {
    top: [[0, -.002], [.03, .02], [.1, .046], [.2, .072], [.34, .09], [.5, .087], [.66, .064], [.78, .043], [.87, .039]],
    bot: [[0, -.012], [.03, -.027], [.1, -.05], [.2, -.074], [.34, -.092], [.5, -.089], [.66, -.062], [.78, -.041], [.87, -.039]], width: .56,
    back: '#4a5f5c', side: '#bcc6c4', belly: '#f7f7f3', eye: [.072, .012, .0125, '#d6cf9e']
  },
  brooktrout: {
    top: [[0, .0], [.03, .022], [.1, .052], [.2, .086], [.34, .108], [.5, .103], [.66, .074], [.78, .049], [.87, .044]],
    bot: [[0, -.014], [.03, -.032], [.1, -.06], [.2, -.088], [.34, -.11], [.5, -.105], [.66, -.072], [.78, -.047], [.87, -.044]], width: .57,
    back: '#333d2c', side: '#75794f', belly: '#e88f4a', eye: [.078, .014, .0135, '#c9a552']
  },
  browntrout: {
    top: [[0, .0], [.03, .023], [.1, .053], [.2, .085], [.34, .105], [.5, .1], [.66, .072], [.78, .048], [.87, .043]],
    bot: [[0, -.014], [.03, -.031], [.1, -.059], [.2, -.086], [.34, -.106], [.5, -.101], [.66, -.07], [.78, -.046], [.87, -.043]], width: .57,
    back: '#4f4322', side: '#b08d48', belly: '#efdfae', eye: [.078, .014, .0125, '#cfa84a']
  },
  chinook: {
    top: [[0, -.002], [.03, .022], [.1, .056], [.2, .092], [.34, .116], [.5, .112], [.66, .078], [.78, .048], [.87, .041]],
    bot: [[0, -.014], [.03, -.031], [.1, -.06], [.2, -.092], [.34, -.116], [.5, -.111], [.66, -.074], [.78, -.046], [.87, -.041]], width: .56,
    back: '#33463f', side: '#a9b5b4', belly: '#f4f5f2', eye: [.07, .012, .0105, '#cfd0b4']
  },
  ruffe: {
    top: [[0, -.004], [.04, .032], [.11, .068], [.2, .1], [.32, .115], [.46, .1], [.62, .066], [.76, .04], [.85, .033]],
    bot: [[0, -.016], [.04, -.038], [.11, -.064], [.2, -.086], [.32, -.095], [.46, -.088], [.62, -.058], [.76, -.037], [.85, -.033]], width: .56,
    back: '#5f5836', side: '#a89a64', belly: '#ece6cc', eye: [.1, .026, .023, '#8f8fae']
  },
  goby: {
    top: [[0, .004], [.03, .038], [.08, .066], [.16, .082], [.28, .088], [.44, .076], [.62, .056], [.76, .042], [.85, .036]],
    bot: [[0, -.02], [.03, -.048], [.08, -.066], [.16, -.078], [.28, -.084], [.44, -.072], [.62, -.052], [.76, -.04], [.85, -.036]], width: .82,
    back: '#4f4a3a', side: '#8b826a', belly: '#d8d2bd', eye: [.085, .054, .019, '#b9a25a']
  },
  whitesucker: {
    top: [[0, -.012], [.03, .016], [.08, .04], [.17, .064], [.3, .08], [.44, .08], [.6, .063], [.75, .042], [.86, .035]],
    bot: [[0, -.032], [.03, -.046], [.08, -.058], [.17, -.072], [.3, -.084], [.44, -.082], [.6, -.06], [.75, -.04], [.86, -.035]], width: .72,
    back: '#55502f', side: '#b3a06a', belly: '#f6f3e8', eye: [.088, .016, .0105, '#c9a75a']
  },
  quillback: {
    top: [[0, -.02], [.04, .012], [.1, .052], [.19, .108], [.31, .146], [.45, .136], [.6, .092], [.74, .05], [.84, .038]],
    bot: [[0, -.036], [.04, -.054], [.1, -.076], [.2, -.106], [.32, -.124], [.46, -.118], [.6, -.08], [.74, -.046], [.84, -.036]], width: .44,
    back: '#6a6a50', side: '#bdb894', belly: '#f3f0e2', eye: [.084, .012, .0135, '#d8cf9c']
  }
};
const PIKES = ['pike', 'muskie'], TROUT = ['laketrout', 'coho', 'steelhead', 'browntrout', 'chinook', 'brooktrout'], SUN = ['crappie', 'bluegill', 'pumpkinseed', 'rockbass'];
const W = 1024, H = 512, X = x => x * W, Y = y => (0.25 - y) * W;     // canvas maps y in [-.25, .25]

function sample(pts, x) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const a = pts[Math.max(0, i - 2)], b = pts[i - 1], c = pts[i], d = pts[Math.min(pts.length - 1, i + 1)], t = (x - b[0]) / (c[0] - b[0]);
    const m1 = (c[1] - a[1]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m2 = (d[1] - b[1]) / (d[0] - b[0] || 1) * (c[0] - b[0]);
    const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2;
  }
  return pts.at(-1)[1];
}

// `plain` stops at the outline, for fish you have not met yet.
function paint(id, plain, seed = 4) {
  const S = SHAPES[id], cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), rng = makeRng(seed), top = x => sample(S.top, x), bot = x => sample(S.bot, x);
  // fins ------------------------------------------------------------------
  const fin = (pts, fill, rays, rayCol = 'rgba(30,24,12,.38)', from) => {
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fillStyle = fill; g.fill(); g.clip();
    g.strokeStyle = rayCol; g.lineWidth = 2.2;
    for (let i = 0; i <= rays; i++) { const t = i / rays; g.beginPath(); g.moveTo(X(from[0] + (from[2] - from[0]) * t), Y(from[1] + (from[3] - from[1]) * t)); g.lineTo(X(from[4] + (from[6] - from[4]) * t), Y(from[5] + (from[7] - from[5]) * t)); g.stroke(); }
    g.restore();
  };
  const spiny = (a, b, h, fill, n) => {        // raised spiny dorsal with scalloped edge
    const p = [[a, top(a) - .02]]; for (let i = 0; i <= n; i++) { const t = i / n, x = a + (b - a) * t, y = top(x) + h * Math.pow(Math.sin(Math.PI * Math.min(1, t * .86 + .16)), .7); p.push([x + .012, y]); if (i < n) p.push([x + (b - a) / n * .55 + .012, y - h * .13]); } p.push([b, top(b) - .02]);
    fin(p, fill, n, 'rgba(40,32,16,.55)', [a, top(a), b, top(b), a + .012, top(a) + h, b + .012, top(b) + h * .6]);
  };
  const soft = (a, b, h, fill, side = 1, rays = 14, sweep = .035) => { const f = side > 0 ? top : bot; fin([[a, f(a) - side * .02], [a + sweep * .7, f(a) + side * h], [b + sweep, f(b) + side * h * .55], [b + .006, f(b) - side * .015]], fill, rays, undefined, [a, f(a), b, f(b), a + sweep, f(a) + side * h * 1.1, b + sweep, f(b) + side * h * .7]); };
  const tail = (x0, half, h, fork, fill, round) => {
    const e = round ? [[x0, half], [x0 + .04, h * .85], [.975, h * .8], [1, 0], [.975, -h * .8], [x0 + .04, -h * .85], [x0, -half]] : [[x0 - .01, half], [x0 + .05, h * .72], [.995, h], [.985, h * .72], [1 - fork, 0], [.985, -h * .72], [.995, -h], [x0 + .05, -h * .72], [x0 - .01, -half]];
    fin(e, fill, 22, undefined, [x0, half, x0, -half, 1, h, 1, -h]);
  };
  const paired = (x, y, len, drop, fill) => fin([[x, y], [x + len * .45, y - drop], [x + len, y - drop * .75], [x + len * .5, y - .002]], fill, 8, undefined, [x, y, x + len * .35, y, x + len * .4, y - drop, x + len, y - drop * .7]);
  const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, Y(y0), 0, Y(y1)); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  // A soft dark patch that stays inside the fin
  const smudge = (x, y, rx, ry, ink, a) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(X(x), Y(y)); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, `rgba(${ink},${a})`); q.addColorStop(.45, `rgba(${ink},${a * .8})`); q.addColorStop(1, `rgba(${ink},0)`); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
  if (id === 'walleye' || id === 'sauger') {
    const wal = id === 'walleye', k = wal ? 1 : .86;
    spiny(.27, .5, .088 * k, wal ? grad(.2, .08, '#7d7038', '#a08d4c') : grad(.18, .07, '#9b8f6c', '#b5a883'), 13);
    if (wal) smudge(.462, top(.462) + .02, 46, 30, '22,20,12', .8);      // the dark blotch at the back of the first fin
    else { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(28,24,16,.8)'; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const x = .285 + i * .0175; g.beginPath(); g.arc(X(x), Y(top(x) + .018 + r * .02), 4.2, 0, 7); g.fill(); } g.restore(); }
    soft(.55, .73, .075 * k, wal ? '#8f7f42' : '#a4966f'); soft(.6, .71, .062 * k, wal ? '#c9b36a' : '#cfc4a0', -1, 11);
    tail(.855, .032 * k, .105 * k, .055, wal ? '#8c7a3c' : '#968866');
    if (wal) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#f6f3e6'; g.beginPath(); g.ellipse(X(.985), Y(-.092), 34, 22, .5, 0, 7); g.fill(); g.restore(); }
    paired(.3, bot(.3) + .012, .095, .06, wal ? '#d9c27a' : '#dcd0ab');
  } else if (id === 'perch') {
    spiny(.25, .53, .1, grad(.24, .1, '#6b6a34', '#8f8641'), 13); soft(.56, .71, .078, '#8b8440');
    soft(.58, .7, .066, '#e0762a', -1, 9); tail(.845, .036, .1, .05, '#8b7c3a'); paired(.285, bot(.28) + .012, .105, .072, '#e5701f');
  } else if (PIKES.includes(id)) {
    const mu = id === 'muskie'; soft(.7, .82, .088, mu ? '#8a6a48' : '#6b6a30', 1, 15); soft(.72, .82, .08, mu ? '#9a6a48' : '#8c6a34', -1, 13); tail(.875, .027, mu ? .116 : .108, mu ? .09 : .075, mu ? '#8a6a48' : '#75683a'); paired(.5, bot(.5) + .01, .075, .045, '#a98146'); paired(.215, bot(.21) + .014, .075, .04, '#b08d50');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,26,12,.55)'; for (let i = 0; i < 90; i++) { const x = rng.range(.69, 1), y = rng.range(-.14, .15); g.beginPath(); g.ellipse(X(x), Y(y), rng.range(4, 11), rng.range(3, 6), rng.range(0, 3), 0, 7); g.fill(); } g.restore();
  } else if (id === 'tullibee') {
    soft(.43, .53, .082, '#6f828c', 1, 11, .02); soft(.65, .75, .05, '#a7b2b6', -1, 10); soft(.725, .75, .02, '#7d8c94', 1, 2, .022);
    tail(.85, .028, .106, .095, '#65767e'); paired(.47, bot(.47) + .01, .066, .038, '#c2cacb'); paired(.2, bot(.2) + .018, .08, .03, '#b9c2c4');
  } else if (id === 'sturgeon') {    // shark's tail, fins far back, whiskers under a long nose
    soft(.72, .81, .058, '#5e5b48', 1, 14, .02); soft(.76, .82, .05, '#6f6a52', -1, 10); paired(.18, bot(.18) + .016, .1, .042, '#6f6a52'); paired(.62, bot(.62) + .01, .062, .034, '#6f6a52');
    fin([[.88, .02], [.94, .068], [1, .142], [.985, .07], [.955, .0], [.972, -.066], [.93, -.05], [.88, -.012]], '#5e5b48', 16, undefined, [.88, .02, .88, -.012, 1, .14, .972, -.066]);
    g.strokeStyle = '#8d876a'; g.lineWidth = 4; g.lineCap = 'round'; for (const a of [.05, .06, .07]) { g.beginPath(); g.moveTo(X(a), Y(-.02)); g.lineTo(X(a + .004), Y(-.058)); g.stroke(); }
  } else if (id === 'drum') {
    spiny(.27, .44, .062, '#73787a', 9); soft(.44, .76, .058, '#7c8182', 1, 26, .02); soft(.58, .66, .062, '#a3a5a0', -1, 8); tail(.835, .035, .084, 0, '#7c8182', true); paired(.3, bot(.3) + .014, .1, .056, '#dcdcd4');
  } else if (id === 'goldeye') {
    soft(.62, .7, .066, '#8fa0a6', 1, 9, .03); soft(.56, .76, .058, '#b4bec0', -1, 22, .03); tail(.835, .034, .114, .1, '#8292a0'); paired(.2, bot(.2) + .026, .1, .036, '#c3cbcc'); paired(.42, bot(.42) + .01, .055, .03, '#c3cbcc');
  } else if (id === 'quillback') {   // the first rays of its back fin reach past the rest
    soft(.38, .7, .046, '#8b8866', 1, 24, .02); fin([[.375, top(.375) - .02], [.4, top(.4) + .105], [.43, top(.43) + .1], [.45, top(.45) + .02], [.44, top(.44) - .02]], '#8b8866', 5, undefined, [.38, top(.38), .44, top(.44), .402, top(.4) + .11, .432, top(.43) + .1]);
    soft(.66, .73, .06, '#b9ae86', -1, 8); tail(.835, .037, .118, .09, '#8b8866'); paired(.26, bot(.26) + .02, .085, .046, '#c2b78e'); paired(.46, bot(.46) + .012, .07, .042, '#c2b78e');
  } else if (id === 'whitesucker') {
    soft(.42, .53, .07, '#6f683f', 1, 12, .02); soft(.7, .77, .068, '#c9a468', -1, 8); tail(.85, .03, .1, .06, '#6f683f'); paired(.19, bot(.19) + .016, .1, .036, '#cfa45c'); paired(.5, bot(.5) + .01, .07, .038, '#cfa45c');
  } else if (id === 'bullhead') {   // whiskers all around the mouth, a stub of a second back fin and a rounded tail
    soft(.31, .39, .088, '#6a5f2c', 1, 7, .02); soft(.68, .74, .034, '#6a5f2c', 1, 2, .03); soft(.52, .75, .062, '#8f7d3a', -1, 22, .02); tail(.835, .04, .088, 0, '#6a5f2c', true); paired(.2, bot(.2) + .02, .1, .046, '#7d6e34'); paired(.45, bot(.45) + .012, .07, .04, '#9a8640');
    g.lineCap = 'round'; g.lineWidth = 5; for (const [a, dx, dy, c] of [[.02, .075, .075, '#5c5226'], [.045, .03, .062, '#e6d692'], [.07, .035, .05, '#e6d692']]) { g.strokeStyle = c; g.beginPath(); g.moveTo(X(a), Y(-.034)); g.quadraticCurveTo(X(a), Y(-.034 - dy), X(a + dx), Y(-.05 - dy)); g.stroke(); }
  } else if (id === 'roundwhite') {
    soft(.43, .52, .078, '#8a7f58', 1, 11, .02); soft(.67, .75, .046, '#c79a58', -1, 9); soft(.735, .76, .02, '#8a7f58', 1, 2, .022);
    tail(.86, .027, .096, .08, '#8a7f58'); paired(.49, bot(.49) + .01, .064, .036, '#cfa05c'); paired(.19, bot(.19) + .018, .08, .032, '#cfa05c');
  } else if (id === 'whitefish') {
    soft(.42, .52, .092, '#7d8782', 1, 11, .02); soft(.64, .74, .056, '#a9aca2', -1, 10); soft(.725, .75, .02, '#87908a', 1, 2, .022);
    tail(.85, .029, .108, .085, '#6f7a78'); paired(.47, bot(.47) + .01, .07, .042, '#b9bbb0'); paired(.2, bot(.2) + .018, .085, .034, '#b5b5a4');
  } else if (TROUT.includes(id)) {
    const lt = id === 'laketrout', dark = { laketrout: '#5f6a60', coho: '#7d8b92', steelhead: '#7f8d88', browntrout: '#75623a', chinook: '#6d7d7c', brooktrout: '#5d6040' }[id], low = { laketrout: '#b07a4a', browntrout: '#c79a48', brooktrout: '#d2622c' }[id];
    soft(.42, .53, .082, dark, 1, 12, .02); soft(.66, .75, .066, lt ? '#9a8a68' : low ?? '#a9b2b4', -1, 11); soft(.735, .757, .022, dark, 1, 2, .02);
    tail(.862, .034, .112, { laketrout: .075, steelhead: .035, browntrout: .012, brooktrout: .006 }[id] ?? .045, dark); paired(.5, bot(.5) + .01, .072, .046, low ?? '#b9c0be'); paired(.2, bot(.2) + .02, .09, .042, low ?? '#aeb6b4');
    if (id === 'steelhead' || id === 'chinook') { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(16,20,18,.8)'; for (let i = 0; i < 90; i++) { const u = rng.chance(.3); g.beginPath(); g.arc(X(u ? rng.range(.43, .56) : rng.range(.87, 1)), Y(u ? rng.range(.09, .17) : rng.range(-.12, .12)), 4, 0, 7); g.fill(); } g.restore(); }
    if (id === 'brooktrout') {     // dark bars on the back fin and tail, and a white edge with a black line behind it below
      g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(20,22,14,.72)'; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const up = i < 22, x = up ? rng.range(.425, .55) : rng.range(.885, .99), y = up ? top(x) + rng.range(.01, .075) : rng.range(-.1, .1), d = rng.range(7, 13); g.lineWidth = rng.range(3.5, 6); g.beginPath(); g.moveTo(X(x) - (up ? d : 2), Y(y) + (up ? 2 : d)); g.quadraticCurveTo(X(x) + 3, Y(y), X(x) + (up ? d : 2), Y(y) - (up ? 1 : d)); g.stroke(); }
      for (const [w, c, o] of [[17, 'rgba(18,16,12,.9)', .004], [9, '#fbf7ec', 0]]) { g.strokeStyle = c; g.lineWidth = w; for (const [a, b, c2, d] of [[.2, bot(.2) + .02, .24, bot(.2) - .022], [.5, bot(.5) + .01, .532, bot(.5) - .036], [.66, bot(.66), .69, bot(.66) - .066]]) { g.beginPath(); g.moveTo(X(a + o), Y(b)); g.lineTo(X(c2 + o), Y(d)); g.stroke(); } } g.restore();
    }
    if (id === 'browntrout') {     // spots on the back fin, an orange edge on the little one, and pale front edges below
      g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(26,20,12,.72)'; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = .432 + i * .019 + (r % 2) * .009; g.beginPath(); g.ellipse(X(x + rng.range(-.003, .003)), Y(top(x) + .012 + r * .018), 4.4, 3.4, 0, 0, 7); g.fill(); }
      smudge(.765, top(.765) + .018, 26, 20, '206,92,36', .95); g.strokeStyle = 'rgba(246,238,216,.9)'; g.lineWidth = 6; for (const [a, b, c, d] of [[.5, bot(.5) + .01, .532, bot(.5) - .036], [.66, bot(.66), .69, bot(.66) - .066]]) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); } g.restore();
    }
    if (lt) {                      // white leading edges, and pale spots that run out onto the fins
      g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = '#f5f2e8'; g.lineWidth = 6; for (const [a, b, c, d] of [[.2, bot(.2) + .02, .24, bot(.2) - .022], [.5, bot(.5) + .01, .532, bot(.5) - .036], [.66, bot(.66), .69, bot(.66) - .066]]) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); }
      g.fillStyle = 'rgba(226,224,200,.6)'; for (let i = 0; i < 70; i++) { const up = rng.chance(.5); g.beginPath(); g.ellipse(X(up ? rng.range(.42, .58) : rng.range(.87, 1)), Y(up ? rng.range(.08, .17) : rng.range(-.11, .11)), 4, 3, 0, 0, 7); g.fill(); } g.restore();
    }
  } else if (SUN.includes(id)) {
    const cr = id === 'crappie', f = { crappie: '#8d9a86', bluegill: '#5c6740', pumpkinseed: '#77763c', rockbass: '#6c6238' }[id];
    spiny(cr ? .36 : .25, cr ? .5 : .52, cr ? .052 : .046, f, cr ? 7 : 10); soft(cr ? .48 : .5, .72, cr ? .082 : .066, f, 1, 15); soft(cr ? .4 : .5, .72, cr ? .078 : .062, cr ? f : { bluegill: '#7a6a3a', pumpkinseed: '#b5742c', rockbass: '#6c6238' }[id], -1, 15);
    tail(.825, .043, .108, .035, f); paired(.27, bot(.27) + .02, .1, .066, { crappie: '#aab3a0', bluegill: '#c98a3a', pumpkinseed: '#d98a30', rockbass: '#a8965a' }[id]);
    if (cr) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(24,28,22,.6)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.ellipse(X(rng.range(.36, 1)), Y(rng.range(-.24, .24)), rng.range(3, 7), rng.range(2, 4), rng.range(0, 3), 0, 7); g.fill(); } g.restore(); }
  } else if (id === 'ruffe') {       // one long back fin, spines in front and no notch
    spiny(.24, .54, .08, '#8f8455', 13); soft(.46, .7, .064, '#8f8455', 1, 12); soft(.58, .68, .055, '#a89c6c', -1, 7); tail(.845, .032, .088, .035, '#8f8455'); paired(.28, bot(.28) + .014, .1, .056, '#b8ac7c');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(26,22,10,.75)'; for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++) { const x = .27 + i * .022; g.beginPath(); g.arc(X(x), Y(top(x) + .014 + r * .018), 4, 0, 7); g.fill(); } g.restore();
  } else if (id === 'goby') {        // a black spot on the first back fin
    spiny(.27, .39, .062, '#8f866a', 6); soft(.42, .78, .056, '#8f866a', 1, 22, .015); soft(.5, .78, .046, '#a39a80', -1, 18, .015); tail(.845, .036, .074, 0, '#8f866a', true); paired(.24, bot(.24) + .04, .1, .07, '#b0a78a');
    smudge(.375, top(.375) + .022, 26, 19, '18,17,12', 1);
  } else if (id === 'bowfin') {      // one long ribbon of a fin, and a round tail with a spot
    soft(.3, .84, .05, '#4f5630', 1, 56, .01); soft(.62, .74, .05, '#5f8a4c', -1, 12); tail(.875, .04, .088, 0, '#565c34', true); paired(.2, bot(.2) + .02, .075, .044, '#5f8a4c'); paired(.46, bot(.46) + .01, .055, .036, '#5f8a4c');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#d08a2c'; g.beginPath(); g.arc(X(.905), Y(.032), 21, 0, 7); g.fill(); g.fillStyle = '#14150e'; g.beginPath(); g.arc(X(.905), Y(.032), 14, 0, 7); g.fill(); g.restore();
  } else if (id === 'carp') {        // a long dorsal fin, and whiskers
    soft(.35, .66, .068, '#7a6230', 1, 24, .02); soft(.68, .75, .062, '#a8642c', -1, 8); tail(.845, .042, .118, .085, '#a0642e'); paired(.25, bot(.25) + .02, .09, .05, '#b0743a'); paired(.45, bot(.45) + .012, .075, .046, '#b0743a');
    g.strokeStyle = '#a8823a'; g.lineWidth = 4; g.lineCap = 'round'; for (const [a, b] of [[.03, .022], [.045, .012]]) { g.beginPath(); g.moveTo(X(a), Y(-.04)); g.quadraticCurveTo(X(a + .004), Y(-.052 - b), X(a + b), Y(-.058 - b)); g.stroke(); }
  } else if (id === 'smallmouth') {
    spiny(.31, .54, .044, '#6e6034', 9); soft(.54, .7, .078, '#75673a', 1, 13); soft(.6, .71, .06, '#80703e', -1, 10); tail(.845, .041, .112, .035, '#6e6034'); paired(.3, bot(.3) + .014, .09, .052, '#a5915a');
  } else if (id === 'bass') {
    spiny(.31, .52, .056, '#66703a', 9); soft(.54, .7, .082, '#727c42', 1, 13); soft(.6, .71, .062, '#7f8450', -1, 10); tail(.845, .041, .112, .03, '#66703a'); paired(.3, bot(.3) + .014, .09, .052, '#a5a870');
  } else {
    soft(.33, .4, .036, '#5e4c2b', 1, 8, .012); soft(.42, .9, .036, '#5a4828', 1, 60, .008); soft(.5, .9, .034, '#77653c', -1, 50, .008); tail(.905, .016, .052, 0, '#5a4828', true); paired(.17, bot(.17) + .02, .05, .036, '#8d7748');
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(28,20,8,.45)'; for (let i = 0; i < 120; i++) { g.beginPath(); g.ellipse(X(rng.range(.3, 1)), Y(rng.range(-.12, .12)), rng.range(5, 15), rng.range(3, 8), rng.range(0, 3), 0, 7); g.fill(); } g.restore();
    g.strokeStyle = '#8d7748'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(.05), Y(-.03)); g.quadraticCurveTo(X(.052), Y(-.06), X(.064), Y(-.072)); g.stroke();
  }
  // body ------------------------------------------------------------------
  g.save(); g.beginPath(); g.moveTo(X(0), Y(top(0)));
  const end = S.top.at(-1)[0];
  for (let x = 0; x <= end; x += .006) g.lineTo(X(x), Y(top(x) + .004)); for (let x = end; x >= 0; x -= .006) g.lineTo(X(x), Y(bot(x) - .004)); g.closePath(); if (plain) { g.fill(); g.restore(); return cv; } g.clip();
  for (let px = 0; px < end * W + 4; px += 4) { const x = px / W, q = g.createLinearGradient(0, Y(top(x)), 0, Y(bot(x))); q.addColorStop(0, S.back); q.addColorStop(.3, S.back + 'dd'); q.addColorStop(.52, S.side); q.addColorStop(.78, S.belly); q.addColorStop(1, S.belly); g.fillStyle = S.side; g.fillRect(px, 0, 5, H); g.fillStyle = q; g.fillRect(px, 0, 5, H); }
  const blot = (x, y, a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(x), Y(y), a, b, r, 0, 7); g.fill(); };
  g.filter = 'blur(5px)';
  if (id === 'walleye') for (let i = 0; i < 7; i++) { const x = .22 + i * .095; blot(x, top(x) * .72, 26, 40, .15, 'rgba(32,30,12,.4)'); }
  if (id === 'sauger') for (const x of [.24, .43, .62, .77]) { blot(x, top(x) * .55, 40, 46, .2, 'rgba(28,22,12,.72)'); blot(x + .04, top(x) * .1, 30, 20, -.4, 'rgba(28,22,12,.5)'); }
  if (id === 'perch') for (let i = 0; i < 7; i++) { const x = .2 + i * .096, t = top(x), b = bot(x); g.fillStyle = 'rgba(34,38,12,.78)'; g.beginPath(); g.moveTo(X(x - .024), Y(t)); g.lineTo(X(x + .026), Y(t)); g.quadraticCurveTo(X(x + .014), Y(0), X(x + .001), Y(b * .72)); g.quadraticCurveTo(X(x - .012), Y(0), X(x - .024), Y(t)); g.fill(); }
  if (id === 'eelpout') for (let i = 0; i < 230; i++) { const x = rng.range(.02, .9); blot(x, rng.range(bot(x) * .6, top(x)), rng.range(6, 24), rng.range(4, 11), rng.range(-.6, .6), rng.chance(.62) ? 'rgba(34,25,10,.46)' : 'rgba(176,150,84,.34)'); }
  if (id === 'coho') for (let i = 0; i < 46; i++) { const x = rng.range(.12, .84); blot(x, top(x) * rng.range(.45, .95), rng.range(2.5, 5), rng.range(2, 4), 0, 'rgba(14,20,26,.8)'); }
  if (id === 'steelhead') { g.fillStyle = 'rgba(214,112,122,.34)'; g.beginPath(); g.ellipse(X(.46), Y(.0), 400, 24, 0, 0, 7); g.fill(); blot(.15, -.012, 44, 30, 0, 'rgba(214,112,122,.4)'); }
  if (id === 'browntrout') { for (let i = 0; i < 40; i++) { const x = .2 + i * .0168; blot(x, top(x) * .08, 26, top(x) * W * .5, 0, 'rgba(212,194,150,.3)'); } blot(.15, -.012, 40, 30, 0, 'rgba(214,160,74,.5)'); blot(.13, -.055, 60, 18, .2, 'rgba(226,170,86,.45)'); }
  if (id === 'whitesucker') for (let i = 0; i < 44; i++) { const x = .2 + i * .0155; blot(x, top(x) * .1, 24, top(x) * W * .22, 0, 'rgba(226,186,104,.3)'); }
  if (id === 'goby') for (let i = 0; i < 60; i++) { const x = rng.range(.12, .82); blot(x, rng.range(bot(x) * .5, top(x)), rng.range(12, 30), rng.range(8, 18), 0, 'rgba(38,34,24,.4)'); }
  if (id === 'ruffe') for (let i = 0; i < 170; i++) { const x = rng.range(.12, .83); blot(x, rng.range(0, top(x)), rng.range(4, 8), rng.range(3, 6), 0, 'rgba(38,34,16,.55)'); }
  if (id === 'bluegill') { for (let i = 0; i < 6; i++) { const x = .27 + i * .085; blot(x, top(x) * .3, 14, top(x) * W * .55, 0, 'rgba(26,34,20,.42)'); } blot(.13, -.06, 60, 26, .1, 'rgba(70,120,150,.6)'); blot(.24, bot(.24) * .7, 80, 38, .3, 'rgba(232,128,34,.6)'); }
  if (id === 'bass') for (let i = 0; i < 26; i++) { const x = .08 + i * .031; blot(x, .006 + rng.range(-.006, .008), rng.range(14, 24), rng.range(9, 19), rng.range(-.3, .3), 'rgba(24,32,12,.62)'); }
  if (id === 'smallmouth') for (let i = 0; i < 9; i++) { const x = .22 + i * .068; blot(x, top(x) * .12, 10, 44 - Math.abs(i - 3) * 4, rng.range(-.1, .1), 'rgba(38,30,10,.6)'); }
  if (id === 'muskie') for (let i = 0; i < 21; i++) { const x = .2 + i * .032; blot(x, top(x) * .2, rng.range(5, 8), rng.range(24, 40), rng.range(-.2, .2), 'rgba(52,48,22,.62)'); }
  if (id === 'bullhead') for (let i = 0; i < 80; i++) { const x = rng.range(.1, .82); blot(x, rng.range(0, top(x)), rng.range(10, 26), rng.range(6, 13), 0, 'rgba(48,40,14,.24)'); }
  if (id === 'sturgeon') for (let i = 0; i < 90; i++) { const x = rng.range(.05, .88); blot(x, rng.range(0, top(x)), rng.range(8, 22), rng.range(4, 9), 0, 'rgba(40,36,24,.3)'); }
  if (id === 'bowfin') for (let i = 0; i < 170; i++) { const x = rng.range(.16, .87); blot(x, rng.range(bot(x) * .4, top(x)), rng.range(8, 20), rng.range(3, 6), rng.range(-.3, .3), 'rgba(24,28,12,.4)'); }
  if (id === 'rockbass') for (const x of [.27, .4, .53, .66]) blot(x, top(x) * .55, 34, 44, .1, 'rgba(30,26,12,.4)');
  g.filter = 'none';
  if (id === 'rockbass') for (let r = 0; r < 9; r++) for (let i = 0; i < 27; i++) { const x = .23 + i * .0215, t = top(x), b = bot(x), y = t * .72 + (b - t) * r * .095; if (rng.chance(.88)) blot(x, y, 5.6, 4.2, 0, 'rgba(28,24,12,.62)'); }
  if (id === 'pumpkinseed') {
    for (let i = 0; i < 300; i++) { const x = rng.range(.2, .8), y = rng.range(bot(x) * .85, top(x) * .7); blot(x, y, rng.range(4, 8), rng.range(3, 6), 0, rng.chance(.55) ? 'rgba(232,132,36,.55)' : 'rgba(70,150,160,.42)'); }
    g.strokeStyle = 'rgba(72,178,196,.85)'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(X(.035 + i * .006), Y(-.018 - i * .017)); g.bezierCurveTo(X(.09), Y(-.002 - i * .02), X(.13), Y(-.03 - i * .02), X(.198), Y(.004 - i * .024)); g.stroke(); }
  }
  if (id === 'steelhead' || id === 'chinook') for (let i = 0; i < 190; i++) { const x = rng.range(.08, .86); blot(x, top(x) * rng.range(.2, .98), rng.range(2.5, 5), rng.range(2, 4.4), 0, 'rgba(14,20,18,.75)'); }
  if (id === 'browntrout') {        // dark spots with room between them, thick on the back and thin below, and a few red ones along the side
    const put = [], [ex, ey] = S.eye, glow = (x, y, k, c, a) => { const q = g.createRadialGradient(X(x), Y(y), k * .5, X(x), Y(y), k * 2); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.45, `rgba(${c},${a * .8})`); q.addColorStop(1, `rgba(${c},0)`); blot(x, y, k * 2, k * 2, 0, q); };
    const spot = (x, y, k, gap) => { if (Math.hypot(x - ex, y - ey) < .032 || put.some(o => Math.hypot((o[0] - x) * W, (o[1] - y) * W) < o[2] + k + gap)) return false; put.push([x, y, k]); return true; };
    for (let i = 0; i < 15; i++) { const x = .25 + i * .041 + rng.range(-.01, .01), y = top(x) * rng.range(-.12, .2), k = rng.range(3.6, 4.8); if (spot(x, y, k, 9)) { glow(x, y, k, '250,238,206', .8); blot(x, y, k, k * .9, 0, 'rgba(186,52,28,.92)'); } }
    g.filter = 'blur(.6px)';
    for (let i = 0; i < 2600; i++) {
      const x = rng.range(.05, .855), u = rng.range(-.42, .96), y = u > 0 ? top(x) * u : -bot(x) * u, head = x < .19;
      if (!rng.chance(head ? (y > -.03 ? .5 : .05) : u > .15 ? 1 : .3 + u * .7)) continue;
      const k = rng.range(3, head ? 4.6 : 5.6) * (1 - Math.max(0, x - .5) * .7) * (u > .7 ? .8 : 1); if (!spot(x, y, k, u > .55 ? 5 : 8.5)) continue;
      if (u < .6) glow(x, y, k, '246,236,208', .38);
      const ink = u > .1 ? 'rgba(24,19,14,.88)' : 'rgba(44,34,26,.74)', a = rng.range(0, 3); blot(x, y, k, k * rng.range(.72, .95), a, ink); if (!head && rng.chance(.55)) blot(x + k * .5 / W * Math.cos(a), y + k * .5 / W * Math.sin(a), k * .66, k * .5, a + 1, ink);
    }
    g.filter = 'none';
  }
  if (id === 'brooktrout') {        // pale worm tracks on the back, pale spots on the side, and a few red ones ringed in blue
    const put = [], room = (x, y, k) => { if (Math.hypot(x - S.eye[0], y - S.eye[1]) < .034 || put.some(o => Math.hypot((o[0] - x) * W, (o[1] - y) * W) < o[2] + k)) return false; put.push([x, y, k]); return true; };
    for (let i = 0; i < 17; i++) { const x = .24 + i * .037 + rng.range(-.01, .01), y = top(x) * rng.range(-.3, .2); if (room(x, y, 15)) { blot(x, y, 8.6, 8, 0, 'rgba(128,156,190,.58)'); blot(x, y, 4.4, 4.2, 0, '#cf3a22'); } }
    for (let i = 0; i < 900; i++) { const x = rng.range(.2, .85), u = rng.range(-.55, .5), y = u > 0 ? top(x) * u : -bot(x) * u, k = rng.range(3.4, 6.6) * (1 - Math.max(0, x - .5) * .6); if (room(x, y, k + 4)) blot(x, y, k, k * rng.range(.75, .95), rng.range(0, 3), `rgba(226,214,138,${u < -.25 ? .5 : .78})`); }
    g.strokeStyle = 'rgba(206,204,132,.72)'; g.lineCap = 'round'; for (let i = 0; i < 330; i++) { const x = rng.range(.05, .855), y = top(x) * rng.range(.5, .97), a = rng.range(-.5, .5), d = rng.range(5, 11), b = rng.range(-6, 6); if (!room(x, y, 5.5)) continue; g.lineWidth = rng.range(2.4, 3.6); g.beginPath(); g.moveTo(X(x) - d * Math.cos(a), Y(y) - d * Math.sin(a)); g.quadraticCurveTo(X(x), Y(y) + b, X(x) + d * Math.cos(a), Y(y) + d * Math.sin(a)); g.stroke(); }
  }
  if (id === 'crappie') for (let i = 0; i < 420; i++) { const x = rng.range(.1, .82), y = rng.range(bot(x) * .75, top(x)); if (rng.chance(.35 + .65 * Math.sin(x * 40 + 1) ** 2)) blot(x, y, rng.range(3, 9), rng.range(3, 7), rng.range(0, 3), 'rgba(22,28,22,.62)'); }
  if (id === 'laketrout') for (let i = 0; i < 430; i++) { const x = rng.range(.03, .86), y = rng.range(bot(x) * .55, top(x)); blot(x, y, rng.range(2.5, 6), rng.range(2, 4.5), rng.range(0, 3), 'rgba(226,224,200,.62)'); }
  if (id === 'pike') { g.filter = 'blur(1px)'; for (let r = 0; r < 8; r++) for (let i = 0; i < 24; i++) { const x = .2 + i * .028 + (r % 2) * .014 + rng.range(-.005, .005), t = top(x), b = bot(x), y = t * .84 + (b - t) * r * .098; blot(x, y, rng.range(8, 13), rng.range(3.2, 5), rng.range(-.15, .15), 'rgba(232,226,160,.74)'); } g.filter = 'none'; }
  else if (id === 'sturgeon') {                 // bony plates in rows, and no scales
    for (const [n, f, w] of [[13, x => top(x) - .008, 15], [30, x => top(x) * .22, 9], [11, x => bot(x) + .012, 12]]) for (let i = 0; i < n; i++) { const x = .2 + i * (.67 / n), y = f(x), k = w * (1 - x * .45); g.fillStyle = '#a59f82'; g.strokeStyle = 'rgba(40,36,22,.75)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(x) - k, Y(y)); g.lineTo(X(x), Y(y) - k * .75); g.lineTo(X(x) + k, Y(y)); g.lineTo(X(x), Y(y) + k * .75); g.closePath(); g.fill(); g.stroke(); }
  } else if (id === 'carp') {                     // big scales, each with a dark edge
    for (let ix = .2, n = 0; ix < end; ix += .026, n++) for (let y = bot(ix) + (n % 2) * .0125; y < top(ix); y += .025) { g.fillStyle = 'rgba(244,206,110,.2)'; g.beginPath(); g.arc(X(ix) - 3, Y(y), 11, 0, 7); g.fill(); g.strokeStyle = 'rgba(54,36,8,.5)'; g.lineWidth = 2.4; g.beginPath(); g.arc(X(ix), Y(y), 13, -1.2, 1.2); g.stroke(); }
  } else if (id !== 'eelpout' && id !== 'bullhead') {                  // scales
    const rows = new Path2D();        // one path for all of them: thousands of strokes took seconds on a phone
    for (let ix = .17; ix < end; ix += .0098) for (let k = 0, y = bot(ix); y < top(ix); y += .0078, k++) { const x = ix + (k % 2) * .0049; rows.moveTo(X(x) + 5 * Math.cos(1.2), Y(y) - 5 * Math.sin(1.2)); rows.arc(X(x), Y(y), 5, -1.2, 1.2); if (rng.chance(id === 'walleye' ? .5 : .3) && y > bot(ix) * .55) { g.fillStyle = ['whitefish', 'roundwhite', 'coho', 'steelhead', 'chinook', 'tullibee', 'goldeye', 'drum'].includes(id) ? 'rgba(255,255,255,.5)' : id === 'walleye' ? 'rgba(246,208,92,.4)' : 'rgba(255,240,190,.2)'; g.fillRect(X(x) - 2, Y(y) - 1.5, 4, 3); } }
    g.strokeStyle = 'rgba(20,18,8,.2)'; g.lineWidth = 1; g.stroke(rows);
  }
  g.strokeStyle = 'rgba(30,26,12,.4)'; g.lineWidth = 2; g.beginPath(); for (let x = .2; x < end; x += .01) { const y = top(x) * .34 + bot(x) * .02; x === .2 ? g.moveTo(X(x), Y(y)) : g.lineTo(X(x), Y(y)); } g.stroke();
  // head: gill plate, mouth
  const gx = PIKES.includes(id) ? .205 : id === 'eelpout' ? .17 : id === 'roundwhite' ? .165 : SUN.includes(id) ? .215 : .2;
  if (id === 'bluegill') { g.fillStyle = '#10141c'; g.beginPath(); g.ellipse(X(gx + .022), Y(.034), 19, 13, .25, 0, 7); g.fill(); }
  if (id === 'pumpkinseed') { blot(gx + .03, .032, 17, 14, .2, '#f0ead0'); blot(gx + .034, .03, 9, 10, 0, '#d8301c'); blot(gx + .018, .034, 15, 13, .2, '#10141c'); }
  g.strokeStyle = 'rgba(24,20,8,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(gx - .035), Y(top(gx) * .72)); g.quadraticCurveTo(X(gx + .025), Y(top(gx) * .1), X(gx - .028), Y(bot(gx) * .82)); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,.22)'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(gx - .044), Y(top(gx) * .66)); g.quadraticCurveTo(X(gx + .014), Y(top(gx) * .1), X(gx - .037), Y(bot(gx) * .76)); g.stroke();
  g.strokeStyle = 'rgba(24,20,8,.28)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(gx - .06), Y(top(gx) * .4)); g.quadraticCurveTo(X(gx - .035), Y(0), X(gx - .062), Y(bot(gx) * .6)); g.stroke();
  const mx = { whitefish: .034, roundwhite: .024, bullhead: .07, pike: .105, muskie: .11, smallmouth: .098, bowfin: .1, carp: .036, ruffe: .07, goby: .075, browntrout: .11, brooktrout: .115, tullibee: .045, sturgeon: .0, drum: .045, goldeye: .062, quillback: .026, perch: .062, bluegill: .03, pumpkinseed: .03, rockbass: .085, crappie: .07, bass: .135, laketrout: .1 }[id] ?? .09;
  if (id === 'whitesucker') { blot(.03, -.04, 20, 9, .32, '#8d6a48'); blot(.031, -.036, 18, 5.5, .32, '#e3bd9c'); blot(.034, -.047, 15, 4.5, .36, '#d9ab88'); }   // soft lips under the snout
  else { g.strokeStyle = 'rgba(18,14,8,.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X(0), Y(top(0) - .006)); g.quadraticCurveTo(X(mx * .6), Y(-.006), X(mx), Y(PIKES.includes(id) ? -.012 : ['carp', 'quillback', 'drum'].includes(id) ? -.04 : -.026)); g.stroke(); }
  const [ex, ey, er, ec] = S.eye; blot(ex, ey, er * W * 1.18, er * W * 1.18, 0, 'rgba(22,18,8,.55)'); blot(ex, ey, er * W, er * W, 0, ec); const q = g.createRadialGradient(X(ex), Y(ey), 1, X(ex), Y(ey), er * W); q.addColorStop(0, id === 'walleye' || id === 'sauger' ? '#8fb0a4' : '#0a0a08'); q.addColorStop(.5, id === 'walleye' || id === 'sauger' ? '#aebfae' : '#14120a'); q.addColorStop(.62, ec); q.addColorStop(1, ec); g.fillStyle = q; g.beginPath(); g.arc(X(ex), Y(ey), er * W, 0, 7); g.fill(); blot(ex - er * .3, ey + er * .35, 3.4, 3.4, 0, '#fff');
  g.restore();
  // Bleed body colour past the outline so edges of the solid never show empty pixels.
  return cv;
}

const cache = {};
export function fishCanvas(id) { return (cache[id] ??= paint(id)); }
export const fishOutline = id => paint(id, true);
export const painted = id => !!cache[id];

// The body at local x, as an upright oval: its middle, half its height, half its width.
function oval(id, x) {
  const S = SHAPES[id], s = Math.max(0, Math.min(S.top.at(-1)[0], 0.5 - x)), t = sample(S.top, s), b = sample(S.bot, s), h = (t - b) / 2;
  return { mid: (t + b) / 2, h, w: h * S.width * (s < .12 && PIKES.includes(id) ? 1.5 : 1) };
}

export function makeFish(id) {
  const S = SHAPES[id], tex = new THREE.CanvasTexture(fishCanvas(id)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const uni = { uBend: { value: 0.1 }, uPhase: { value: 0 }, uCurl: { value: 0 }, uHold: { value: new THREE.Vector3(9, 9, 0) } };
  const flex = (m, folds) => {
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBend,uPhase,uCurl;')
        .replace('#include <begin_vertex>', `vec3 transformed=position; float bx=.5-position.x;
          transformed.z+=uBend*(.12+bx*bx)*sin(uPhase-bx*4.2)+uCurl*(position.x*position.x-.08); transformed.y-=abs(uCurl)*.0;`);
      // Fins under the belly fold away where a mitt holds the fish: uHold is hand, hand, half a hand's width.
      if (folds) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHold;').replace('#include <map_fragment>', '#include <map_fragment>\n{float hx=.5-vMapUv.x;if(vMapUv.y<.5&&min(abs(hx-uHold.x),abs(hx-uHold.y))<uHold.z)discard;}');
    }; m.customProgramCacheKey = () => 'fish' + !!folds; return m;
  };
  const N = 48, A = 18, pos = [], uv = [], idx = [], end = S.top.at(-1)[0];
  for (let i = 0; i <= N; i++) {
    const x = Math.pow(i / N, 1.15) * end, t = sample(S.top, x), b = sample(S.bot, x), c = (t + b) / 2, h = (t - b) / 2;
    const w = h * S.width * (x < .12 && PIKES.includes(id) ? 1.5 : 1);
    for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, y = c + Math.cos(a) * h * .985; pos.push(.5 - x, y, Math.sin(a) * w); uv.push(x, y / .5 + .5); if (i < N && j < A) { const p = i * (A + 1) + j; idx.push(p, p + 1, p + A + 1, p + 1, p + A + 2, p + A + 1); } }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
  const grp = new THREE.Group();
  const body = new THREE.Mesh(bg, flex(new THREE.MeshPhysicalMaterial({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0, roughness: .34, clearcoat: .7, clearcoatRoughness: .25, side: THREE.DoubleSide })));
  const fg = new THREE.PlaneGeometry(1, .5, 24, 1), fuv = fg.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setX(i, 1 - fuv.getX(i));
  const fins = new THREE.Mesh(fg, flex(new THREE.MeshStandardMaterial({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0, alphaTest: .4, side: THREE.DoubleSide, roughness: .5, transparent: false }), true));
  grp.add(body, fins); grp.userData = { uni, oval: x => oval(id, x),
    // How far the bend in the shader moves the body sideways at local x.
    sway: x => { const bx = .5 - x; return uni.uBend.value * (.12 + bx * bx) * Math.sin(uni.uPhase.value - bx * 4.2) + uni.uCurl.value * (x * x - .08); },
    mats: [body.material, fins.material], tint: c => { body.material.color.set(c); fins.material.color.set(c); } };
  for (const m of [body, fins]) { m.frustumCulled = false; }
  return grp;                                   // head points +x, one unit long
}

import * as THREE from 'three';
import { atmo } from './atmo.js';

// Things the angler carries while walking the event, fixed to the camera: the contest
// ticket on a string around the neck, and a pail with a live fish in it.
const FONT = '"National Park",sans-serif';
export function makeTote(cam) {
  const root = new THREE.Group(), std = (color, o = {}) => atmo(new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o })); cam.add(root);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 340; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const tag = new THREE.Group(), card = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.12), atmo(new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }))), cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.9, 5), std('#c8472b')); card.position.y = -0.06; cord.position.set(0.036, 0.445, 0); cord.rotation.z = -0.08; const cord2 = cord.clone(); cord2.position.x = -0.036; cord2.rotation.z = 0.08; tag.add(card, cord, cord2); root.add(tag);
  const pail = new THREE.Group(), skin = std('#e2e4e0', { side: THREE.DoubleSide }), water = new THREE.Mesh(new THREE.CircleGeometry(0.118, 26).rotateX(-Math.PI / 2), std('#2b5a72', { roughness: 0.15 })), tail = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14, -0.9, 1.8), std('#7d7a4a', { side: THREE.DoubleSide }));
  pail.add(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.25, 30, 1, true), skin), new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.005, 6, 30).rotateX(Math.PI / 2).translate(0, 0.125, 0), skin), water, tail); water.position.y = 0.07; root.add(pail);
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.003, 6, 26, Math.PI), std('#30363b')); bail.position.y = 0.11; pail.add(bail); let shown = '';
  return {
    root, paint(c) { if (c) skin.color.set(c); },
    // o: { ticket: { n, year, section, color }, fish: 0 to 1 how lively }
    update(dt, t, o, portrait, pace, step) {
      const sway = Math.sin(step) * 0.05 * pace, T = o.ticket; tag.visible = !!T; if (T && shown !== T.n + T.sub) {
        shown = T.n + T.sub; const g = cv.getContext('2d'); g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, 256, 340); g.fillStyle = T.color; g.fillRect(0, 0, 256, 74); g.fillRect(0, 290, 256, 50); g.textAlign = 'center'; const w = (s, y, z, c, k = 800) => { g.font = `${k} ${z}px ${FONT}`; g.fillStyle = c; g.fillText(s, 128, y, 236); };
        w(T.head ?? 'CONTESTANT', 48, 36, '#fff'); w(T.n, 184, String(T.n).length > 5 ? 74 : 104, '#1b2a38', 850); w(T.sub, 244, 30, '#1b2a38', 650); w(T.foot, 325, 28, '#fff'); g.fillStyle = '#5b6570'; g.beginPath(); g.arc(128, 86, 7, 0, 7); g.fill(); map.needsUpdate = true;
      }
      tag.position.set(portrait ? -0.11 : -0.3, portrait ? -0.245 : -0.2, -0.5); tag.rotation.set(-0.12, 0.22, sway * 1.6 + Math.sin(t * 0.9) * 0.015);
      const k = o.fish; pail.visible = k != null; if (k != null) { pail.position.set(portrait ? 0.1 : 0.3, (portrait ? -0.46 : -0.38) + Math.abs(sway) * 0.12, -0.66); pail.rotation.set(0.5, 0, sway * 1.4); const beat = k > 0 ? 2 + k * 9 : 0; tail.position.set(Math.sin(t * 0.7) * 0.03, 0.085, 0.01); tail.rotation.set(0.2, Math.sin(t * beat) * (0.25 + 0.6 * k) * (k > 0 ? 1 : 0), 1.57 + (k > 0 ? 0 : 1.2)); }
    }
  };
}

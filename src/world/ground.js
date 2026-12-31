import * as THREE from 'three';
import { atmo, sky, WIND_GLSL } from './atmo.js';
import { makeRng } from '../sim/rng.js';

export const HOLE_R = 0.15, WINDOW_R = 1.02;
// Where the second hole is, from the hole you sit at.
export const SECOND = { x: -0.55, z: -2.4 };

let waves = 1;          // 0 where thousands of boots have packed the snow flat
export function snowHeight(x, z) {
  const r = Math.hypot(x, z + 1.62);
  const k = Math.min(1, Math.max(0, (r - 1.0) / 3));
  const d = Math.sin(x * 0.55 + z * 0.21 + 1.1) * Math.sin(z * 0.38 - x * 0.12) * 0.09
    + Math.sin(x * 1.7 + z * 0.6) * Math.sin(z * 1.25 + 0.6) * 0.03;
  // The bank of cleared snow is dug away around the other hole, which is on one side of you or the other.
  const other = Math.min(Math.hypot(x - SECOND.x, z - SECOND.z), Math.hypot(x + SECOND.x, z + 3.24 + SECOND.z));
  const lip = 0.05 * Math.exp(-(((r - 1.12) / 0.16) ** 2)) * Math.min(1, Math.max(0, (other - 0.24) / 0.2));
  return (d * waves + 0.05) * k + lip + 0.012;
}

// The same surface on the graphics chip, for flat things that lie on it. In flag up mode the lake
// slides under the snow, so they have to find their height where they are drawn.
export const SNOW_GLSL = `uniform float uWaves;float snowAt(vec2 p){float r=length(p+vec2(0.,1.62)),k=clamp((r-1.)/3.,0.,1.);
  float d=sin(p.x*.55+p.y*.21+1.1)*sin(p.y*.38-p.x*.12)*.09+sin(p.x*1.7+p.y*.6)*sin(p.y*1.25+.6)*.03;return r>200.?0.:(d*uWaves+.05)*k+.012;}`;

let iceTex; const paneTexture = () => (iceTex ??= iceTexture());
// The same ice with edges that fade to nothing, for patches laid over snow.
export function iceDecal() {
  const src = paneTexture().image, S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.drawImage(src, 180, 180, 664, 664, 0, 0, S, S);
  g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(256, 256, 120, 256, 256, 254); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function iceTexture() {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true }), rng = makeRng(5);
  g.fillStyle = 'rgba(38,76,96,.56)'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 130; i++) {              // trapped bubbles and frost clouds
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(20, 130), a = rng.range(0.02, 0.1);
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(170,205,220,${a})`); q.addColorStop(1, 'rgba(170,205,220,0)');
    g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(215,235,245,${rng.range(0.08, 0.4)})`;
    g.beginPath(); g.arc(rng.next() * S, rng.next() * S, rng.range(0.8, 4), 0, 7); g.fill();
  }
  const crack = (x, y, a, len, w) => {
    for (let k = 0; k < len; k++) {
      const nx = x + Math.cos(a) * 16, ny = y + Math.sin(a) * 16;
      g.strokeStyle = `rgba(200,228,240,${0.5 * w / 3})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      g.strokeStyle = `rgba(170,210,228,${0.1 * w / 3})`; g.lineWidth = w * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(nx + 6, ny + 9); g.stroke();
      x = nx; y = ny; a += rng.range(-0.24, 0.24);
      if (rng.chance(0.06) && w > 1) crack(x, y, a + rng.range(-1.2, 1.2), len * 0.5 | 0, w * 0.6);
    }
  };
  for (let i = 0; i < 6; i++) crack(rng.next() * S, rng.chance(0.5) ? 0 : S * rng.next(), rng.range(0.3, 2.8), 60, 2.8);
  // Snow blown over the rim. The clear part ends raggedly.
  const im = g.getImageData(0, 0, S, S), px = im.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x - S / 2) / (S / 2), dy = (y - S / 2) / (S / 2), r = Math.hypot(dx, dy); if (r < 0.53) continue; const t = Math.atan2(dy, dx);
    const edge = 0.8 + 0.07 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 7 + 2) + 0.022 * Math.sin(t * 13 + r * 9);
    const s = Math.min(1, Math.max(0, (r - edge + 0.12) / 0.26)), k = (y * S + x) * 4;
    if (s > 0) for (const [c, v] of [[0, 224], [1, 232], [2, 243], [3, 255]]) px[k + c] += (v - px[k + c]) * s;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function makeGround() {
  const group = new THREE.Group();
  // Polar grid around the hole. Rings spread out with distance.
  const R = 96, A = 120, pos = [], idx = [];
  for (let i = 0; i <= R; i++) {
    const r = WINDOW_R * 0.93 * Math.pow(1500 / WINDOW_R, (i / R) ** 1.12);
    for (let j = 0; j < A; j++) {
      const t = j / A * Math.PI * 2, x = Math.cos(t) * r, z = Math.sin(t) * r - 1.62;
      pos.push(x, i === 0 ? 0 : snowHeight(x, z) * (r > 200 ? 0 : 1), z);
      if (i < R) { const a = i * A + j, b = i * A + (j + 1) % A; idx.push(a, b, a + A, b, b + A, a + A); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const { uNoise } = sky, uDrift = { value: 0 }, uBlown = { value: 0 }, uSparkle = { value: 1 }, uOff = { value: new THREE.Vector2() }, uAmb = { value: new THREE.Color() }, uBare = { value: 0 }, uBlack = { value: 0 }, uWet = { value: 0 };
  const snow = atmo(new THREE.MeshLambertMaterial({ color: '#f3f6fa' })   /* covers most of the screen: keep it cheap */, sh => {
    Object.assign(sh.uniforms, { uNoise, uDrift, uBlown, uSparkle, uAmb, uOff, uBare, uBlack, uWet });
    // Low sun: the snow toward it shines through, and the crests glitter in a path. High sun throws
    // the shadows of the clouds, which slide over the lake. Both only change the sun's own light, so
    // shaded snow stays dark. They change slowly, so they are worked out per vertex.
    sh.vertexShader = sh.vertexShader.replace('void main() {', `uniform sampler2D uNoise;uniform vec2 uOff;varying vec2 vLit;${WIND_GLSL}\nvoid main() {`).replace('#include <project_vertex>', `#include <project_vertex>
      vec3 vd=vWp-cameraPosition; float gv=length(vd), to=max(dot(normalize(vd.xz+1e-4),normalize(uSun.xz+1e-4)),0.);
      vLit=vec2((1.-smoothstep(.1,.5,uSun.y))*pow(to,12.)*smoothstep(1.5,9.,gv)*(1.-smoothstep(150.,300.,gv)),
        uDisc>.05&&uSun.y>.2&&uStars<.01?min(uCloud,.6)*.62*smoothstep(.5,.68,texture2D(uNoise,(vWp.xz+uOff)*.0034-uRoll*WIND).b):0.);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `uniform sampler2D uNoise;uniform float uDrift,uBlown,uSparkle,uBare,uBlack,uWet;uniform vec3 uGlow;varying vec2 vLit;uniform vec3 uAmb;uniform vec2 uOff;${WIND_GLSL}\nvoid main() {`)
      .replace('#include <normal_fragment_maps>', `
        float gd=length(vWp-cameraPosition);
        vec2 p=vWp.xz+uOff, pw=vec2(dot(p,WIND),p.y*WIND.x-p.x*WIND.y); vec2 sas=pw*vec2(.57,1.53);      // along the wind and across it: ridges and blown snow run with it
        vec4 n1=vec4(.502,.502,.5,0.); if(gd<30.) n1=texture2D(uNoise,p*.55); vec4 n2b=texture2D(uNoise,sas*.13),n3=texture2D(uNoise,sas*.021+.3);
        vec2 sl=(n1.rg-.502)*.42*exp(-gd*.07)+(n2b.rg-.502)*.34*exp(-gd*.02)+(n3.rg-.502)*.3;
        normal=normalize(normal+(viewMatrix*vec4(-sl.x,0.,-sl.y,0.)).xyz);
        diffuseColor.rgb*=.9+.13*n2b.b+.07*n1.b;
        if(uBare>0.){ float ib=uBare*smoothstep(.47-.05*uBlack,.6-.08*uBlack,n3.b*.72+n2b.b*.28)*smoothstep(1.2,3.,length(vWp.xz-vec2(0.,-1.62)));      // wind-scoured blue ice, black when it is thin and new
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.4,.5),vec3(.05,.12,.17),uBlack)*(.8+.4*n1.b),ib*.8*(1.-uWet)); normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,ib*.7));
          if(uWet>0.){ float w=n3.b*.72+n2b.b*.28,near=smoothstep(1.2,3.,length(vWp.xz-vec2(0.,-1.62))); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.89,.92),uWet);      // March: gray, rotten ice, and water standing in the low places
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.5,.55)*(.75+.5*n1.b),uWet*near*.75*smoothstep(.44,.56,w)); float pool=uWet*near*smoothstep(.565,.58,w);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.32,.43),pool*.85); normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pool)); } }`)
      .replace('#include <opaque_fragment>', `
        if(gd<7.){ vec2 cell=floor(p*230.); float hs=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
        vec3 vv=normalize(vWp-cameraPosition);
        float tw=fract(hs*91.7+dot(vv,vec3(37.,19.,53.)));
        float sp=step(.988,hs)*smoothstep(.86,1.,tw)*smoothstep(7.,1.,gd);
                outgoingLight+=sp*uSparkle*reflectedLight.directDiffuse*3.2; }
        outgoingLight+=reflectedLight.directDiffuse*(uGlow*vLit.x*(.3+1.9*smoothstep(.5,.72,n2b.b*.6+n1.b*.4))-vLit.y);
        outgoingLight+=diffuseColor.rgb*uAmb;
        if(uDrift>.1&&gd>3.){
          float dr=texture2D(uNoise,vec2(pw.x*.035+uBlown,pw.y*.16)).b*(.35+.4*n2b.b);
          outgoingLight=mix(outgoingLight,outgoingLight*(.9+.38*smoothstep(.2,.42,dr))+.035*smoothstep(.2,.42,dr),uDrift*smoothstep(3.,14.,gd));
        }
        #include <opaque_fragment>`);
  });
  const mesh = new THREE.Mesh(geo, snow); mesh.receiveShadow = true; group.add(mesh); const cover = new THREE.Mesh(new THREE.CircleGeometry(5, 40).rotateX(-Math.PI / 2).translate(0, 0.066, -1.62), snow); cover.visible = false; cover.receiveShadow = true; group.add(cover);

  // Clear ice you can see down through.
  const ice = atmo(new THREE.MeshStandardMaterial({ map: paneTexture(), transparent: true, roughness: 0.16, metalness: 0, envMapIntensity: 1 }));
  const flat = (ri, ro) => { const g = new THREE.RingGeometry(ri, ro, 72, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / WINDOW_R / 2, 0.5 - p.getZ(i) / WINDOW_R / 2); return g; };
  const pane = new THREE.Mesh(flat(HOLE_R, WINDOW_R), ice); pane.position.set(0, 0.004, -1.62); pane.receiveShadow = true; pane.renderOrder = 3; group.add(pane);
  const plug = new THREE.Mesh(flat(0.0001, HOLE_R + 0.001), ice); plug.position.copy(pane.position); plug.receiveShadow = true; plug.renderOrder = 3; group.add(plug);

  const deep = new THREE.Mesh(new THREE.CircleGeometry(1.4, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#04141d' }));
  deep.position.set(0, -1.1, -1.62); group.add(deep);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 1.1, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#0a2430', side: THREE.BackSide }));
  skirt.position.set(0, -0.56, -1.62); group.add(skirt);

  // Hole wall, water and slush
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(HOLE_R, HOLE_R, 0.24, 40, 6, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uLight: { value: 1 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP;uniform float uLight;void main(){float h=(vP.y+.12)/.24;float a=atan(vP.z,vP.x);
      float g=.9+.1*sin(vP.y*230.+a);vec3 c=mix(vec3(.02,.12,.17),vec3(.52,.74,.82),pow(h,1.6))*g;
      gl_FragColor=vec4(c*uLight,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
  }));
  wall.position.set(0, -0.12, -1.62); wall.visible = false; group.add(wall);
  const uRip = { value: 0 }, uTint = { value: new THREE.Color('#fff') }, uT = { value: 0 };
  const water = new THREE.Mesh(new THREE.CircleGeometry(HOLE_R, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: { uRip, uTint, uT },
    vertexShader: 'varying vec2 vP;varying vec3 vW;void main(){vP=position.xz;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec2 vP;varying vec3 vW;uniform float uRip,uT;uniform vec3 uTint;
      void main(){float r=length(vP);float w=sin(r*150.-uT*11.)*uRip+.35*sin(vP.x*60.+uT*1.3)*sin(vP.y*52.-uT);
      vec3 v=normalize(cameraPosition-vW);vec3 n=normalize(vec3(vP.x*w*2.5,1.,vP.y*w*2.5+w*.09));
      float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);float gl=smoothstep(.35,.9,w)*.25;
      gl_FragColor=vec4(mix(vec3(.004,.03,.045),uTint,clamp(f+gl,0.,1.)),mix(.55,.97,f+uRip*.4));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`
  }));
  water.position.set(0, -0.05, -1.62); water.visible = false; water.renderOrder = 2; group.add(water);

  const slushMat = atmo(new THREE.MeshStandardMaterial({ color: '#cfdfe9', roughness: 0.45, flatShading: true }));
  const chunk = new THREE.DodecahedronGeometry(1, 0), N = 620, rng = makeRng(9);
  const slush = new THREE.InstancedMesh(chunk, slushMat, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const bits = Array.from({ length: N }, () => {
    const t = rng.range(0, 7), d = HOLE_R + 0.012 + Math.abs(rng.normal()) * 0.07, s = rng.range(0.005, 0.016) * (1.25 - Math.min(1, (d - HOLE_R) * 3));
    return { x: Math.cos(t) * d, z: Math.sin(t) * d, y: Math.max(0, 0.042 - (d - HOLE_R) * 0.22) * rng.next() + 0.006, s, r: rng.range(0, 6) };
  });
  const setSlush = k => {
    bits.forEach((b, i) => { const on = i / N < k ? 1 : 0; M.compose(new THREE.Vector3(b.x, b.y, b.z - 1.62), Q.setFromEuler(E.set(b.r, b.r * 2, 0)), new THREE.Vector3(b.s * 1.3 * on, b.s * on, b.s * on)); slush.setMatrixAt(i, M); });
    slush.instanceMatrix.needsUpdate = true;
  };
  slush.receiveShadow = true; slush.frustumCulled = false; setSlush(0); group.add(slush);
  // Floating slush the angler skims off
  const F = 90, float = new THREE.InstancedMesh(chunk, slushMat, F);
  const fb = Array.from({ length: F }, () => { const t = rng.range(0, 7), d = Math.sqrt(rng.next()) * (HOLE_R - 0.02); return { x: Math.cos(t) * d, z: Math.sin(t) * d, s: rng.range(0.012, 0.03), r: rng.range(0, 6) }; });
  const setFloat = k => { fb.forEach((b, i) => { const on = i / F < k ? 1 : 0; M.compose(new THREE.Vector3(b.x, -0.045, b.z - 1.62), Q.setFromEuler(E.set(b.r, b.r * 2, 0)), new THREE.Vector3(b.s * on, b.s * 0.55 * on, b.s * on)); float.setMatrixAt(i, M); }); float.instanceMatrix.needsUpdate = true; };
  float.frustumCulled = false; setFloat(0); group.add(float);

  let iceLen = 0.24;
  return {
    get iceLen() { return iceLen; },
    // Thin ice is dark and clear. Thick ice goes milky, and the hole gets deeper.
    setIce(inches) {
      iceLen = 0.05 + inches * 0.0088; wall.scale.y = iceLen / 0.24; wall.position.y = -iceLen / 2;
      const k = Math.min(1, Math.max(0, (inches - 9) / 25)); ice.color.setRGB(0.62 + 0.75 * k, 0.72 + 0.62 * k, 0.8 + 0.5 * k); ice.opacity = 0.86 + 0.14 * k;
    },
    // Pack the snow flat, or let it drift again.
    setFlat(on) { if (waves === (on ? 0 : 1)) return; waves = sky.uWaves.value = on ? 0 : 1; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, i < A ? 0 : snowHeight(x, z) * (Math.hypot(x, z + 1.62) > 200 ? 0 : 1)); } p.needsUpdate = true; geo.computeVertexNormals(); },
    group, uDrift, uBlown, uSparkle, uAmb, uOff, uBare, uBlack, uWet, setSlush, setFloat,
    // Snow over the hole, for a ride where the ground goes along with you
    setOpen(on) { cover.visible = on; pane.visible = deep.visible = skirt.visible = !on; if (on) plug.visible = false; else group.position.set(0, 0, 0); this.setFlat(on); },
    setDrilled(on) { plug.visible = !on; wall.visible = water.visible = on; if (!on) { setSlush(0); setFloat(0); } },
    light(level, tint) { wall.material.uniforms.uLight.value = level; uTint.value.copy(tint); deep.material.color.set('#04141d').multiplyScalar(0.25 + level); skirt.material.color.set('#0a2430').multiplyScalar(0.25 + level); },
    ripple(a) { uRip.value = Math.max(uRip.value, a); },
    update(dt, t) { uT.value = t; uRip.value *= Math.exp(-dt * 1.4); }
  };
}

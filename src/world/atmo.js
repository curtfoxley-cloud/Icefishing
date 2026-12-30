import * as THREE from 'three';
import { clouds, noise } from './noise.js';

// One set of uniforms and one sky function, shared by the sky dome and by the
// distance haze on every object. Haze always matches the sky behind it.
const c = h => new THREE.Color(h);
export const sky = {
  uZenith: { value: c('#000') }, uMid: { value: c('#000') }, uHorizon: { value: c('#000') },
  uGlow: { value: c('#000') }, uGlowPower: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uDisc: { value: 0 }, uHalo: { value: 0 }, uCloud: { value: 0 }, uCloudColor: { value: c('#fff') },
  uStars: { value: 0 }, uAurora: { value: 0 }, uFog: { value: 0.002 }, uMist: { value: 0 }, uTime: { value: 0 }, uRoll: { value: 0 }, uVeil: { value: 0 },
  uNoise: { value: noise }, uClouds: { value: clouds }, uShade: { value: 1 }, uWaves: { value: 1 }
};

// The one wind. Falling snow, snow running over the ice, clouds and their shadows, and chimney smoke
// all go this way: across the view to the right, and a little away from you.
export const WIND = { x: 0.97, z: -0.243 }, WIND_GLSL = `const vec2 WIND=vec2(${WIND.x},${WIND.z});`;

export const SKY_GLSL = /* glsl */`
uniform vec3 uZenith,uMid,uHorizon,uGlow,uSun,uCloudColor;
uniform float uGlowPower,uDisc,uHalo,uCloud,uStars,uAurora,uFog,uMist,uTime,uRoll;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.);
  vec3 col=mix(uHorizon,uMid,smoothstep(0.,.24,h));
  col=mix(col,uZenith,smoothstep(.12,.85,h));
  float s=max(dot(d,uSun),0.);
  col+=uGlow*uGlowPower*(.34*pow(s,5.)+.5*pow(s,38.));
  float away=max(dot(normalize(vec3(d.x,0.,d.z)),-normalize(vec3(uSun.x,0.,uSun.z))),0.);
  col=mix(col,mix(uMid,uZenith,.35),away*.45*(1.-smoothstep(0.,.4,h))*uGlowPower);
  return col;
}
vec4 hazeAt(vec3 wp){
  vec3 v=wp-cameraPosition; float dist=length(v); vec3 d=v/dist;
  float f=1.-exp(-dist*uFog);
  f=max(f,uMist*(1.-exp(-dist*.012))*exp(-max(wp.y,0.)*.16)*.85);
  return vec4(skyBase(normalize(vec3(d.x,max(d.y,.012),d.z))),clamp(f,0.,1.));
}
vec3 haze(vec3 col,vec3 wp){vec4 h=hazeAt(wp);return mix(col,h.rgb,h.a);}`;

// Patch a built-in material so its haze comes from the sky function. The haze is
// worked out per vertex: it changes slowly, and per pixel it cost more than the snow.
export function atmo(mat, extra) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, sky);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp;varying vec4 vHz;\n${SKY_GLSL}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wpA=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wpA=instanceMatrix*wpA;
        #endif
        vWp=(modelMatrix*wpA).xyz; vHz=hazeAt(vWp);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;varying vec4 vHz;uniform float uTime;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vHz.rgb,vHz.a);');
    extra?.(sh);
  };
  mat.customProgramCacheKey = () => (extra ? extra.toString() : 'atmo');
  return mat;
}

// Things that stand out in the weather hold snow on whatever faces up. One mesh does it, and the
// snow follows the shape.
const settled = sh => {
  sh.vertexShader = sh.vertexShader.replace('varying vec3 vWp;', 'varying vec3 vWp;varying float vUp;').replace('#include <project_vertex>', `#include <project_vertex>
    vec3 upN=objectNormal;
    #ifdef USE_INSTANCING
    upN=mat3(instanceMatrix)*upN;
    #endif
    vUp=normalize(mat3(modelMatrix)*upN).y;`);
  sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vWp;', 'varying vec3 vWp;varying float vUp;')
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.9,.95),smoothstep(.42,.68,vUp));');
};
export const snowy = mat => atmo(mat, settled);

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: sky, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: /* glsl */`
varying vec3 vD;
${WIND_GLSL}
${SKY_GLSL}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
uniform sampler2D uNoise,uClouds;
vec3 curtain(float az,float y,float base,float seed,float t){
  float w=base+.05*sin(az*2.3+t*.11+seed)+.028*sin(az*5.7-t*.17+seed*2.)+.05*n2(vec2(az*2.2+seed,t*.05));
  float up=y-w;
  float rays=.35+.65*n2(vec2(az*34.+seed*9.+sin(t*.2+az*4.)*1.2,t*.22));
  float tall=.13+.2*rays;
  float i=smoothstep(-.012,.014,up)*exp(-max(up,0.)/tall)*rays;
  i*=smoothstep(.3,.75,n2(vec2(az*1.4+seed*3.,t*.045)));
  return i*mix(vec3(.10,.95,.48),vec3(.42,.22,.75),smoothstep(.05,.42,up));
}
void main(){
  vec3 d=normalize(vD); float y=d.y;
  vec3 col=skyBase(normalize(vec3(d.x,max(y,.0),d.z)));
  float s=dot(d,uSun);
  if(uCloud>.06&&y>.012){
    vec3 cl=texture2D(uClouds,(d.xz/(y+.13)*vec2(.7,1.25)-uRoll*1.3*WIND)*.085).rgb;
    float n=cl.r, lo=mix(.53,.36,uCloud), c=smoothstep(lo,lo+.2,n)*smoothstep(.0,.16,y); vec2 slope=cl.gb-.502;
    float lit=clamp(.5-dot(slope,normalize(uSun.xz+1e-4))*2.2,0.,1.), thick=smoothstep(lo+.06,lo+.34,n);
    vec3 cc=mix(uCloudColor,uGlow,.55*pow(max(s,0.),4.)*uGlowPower);
    cc*=mix(1.,.74+.3*lit,thick); cc=mix(cc,uMid,thick*(1.-lit)*.3);
    cc+=uGlow*uGlowPower*pow(max(s,0.),10.)*(1.-thick)*.7;                    // thin edges light up near the sun
    col=mix(col,cc,c*min(1.,uCloud*1.25));
  }
  if(uStars>.01&&y>0.){
    float az=atan(d.x,-d.z);
    vec3 a=abs(d); vec2 q=(a.y>.6?d.xz/a.y:vec2(az*1.6,y*1.9))*95.;
    vec2 id=floor(q); float r=h2(id+3.); vec2 o=vec2(h2(id+11.),h2(id+23.))*.6+.2;
    float far=length(fract(q)-o), m=smoothstep(.17+.1*r,.02,far)*step(.9,r);
    float mg=h2(id+31.);m*=.12+.95*mg*mg*mg; m*=.8+.2*sin(uTime*(2.+3.*r)+r*90.);
    col+=mix(vec3(1.,.86,.7),vec3(.74,.86,1.),h2(id+47.))*m*uStars*smoothstep(.02,.2,y)*1.35;
    vec2 bq=q*.16; id=floor(bq); r=h2(id+5.); o=vec2(h2(id+17.),h2(id+29.))*.5+.25; far=length(fract(bq)-o);      // a few big ones, with a glow
    col+=mix(vec3(1.,.82,.62),vec3(.7,.84,1.),h2(id+41.))*step(.86,r)*(smoothstep(.034,.008,far)*1.5+.1*smoothstep(.16,.0,far))*uStars*smoothstep(.05,.25,y)*(.85+.15*sin(uTime*1.7+r*300.));
    float mw=d.x*.55+d.y*.5-.25+d.z*.35;                                 // the Milky Way, with its dark lane
    if(abs(mw)<.45){ float dust=texture2D(uNoise,d.xz*.42+.1).b*.62+texture2D(uNoise,d.xz*1.7+.3).b*.38;
    float band=exp(-pow(mw*4.4,2.))*(.25+1.3*smoothstep(.38,.64,dust))*(1.-.75*exp(-pow((mw+(dust-.5)*.22)*15.,2.)));
    col+=mix(vec3(.13,.17,.27),vec3(.25,.21,.25),band*.6)*band*.2*uStars*smoothstep(.05,.3,y); }
    if(uAurora>.01){
    float t=uTime*.7;
    vec3 au=curtain(az,y,.075,1.7,t)+.75*curtain(az*1.15+.8,y,.2,5.2,t*.8)+.4*curtain(az*.9-1.6,y,.38,8.9,t*1.1);
    float front=smoothstep(2.1,.5,abs(az-.15));
    col+=au*uAurora*front*.5;
    col+=vec3(.02,.13,.08)*uAurora*front*exp(-y*4.5)*.16;
    }
  }
  float ang=acos(clamp(s,-1.,1.));
  if(uStars>.01){                                                                // the moon, with its gray seas
    if(s>.999){
    vec3 mx=normalize(cross(uSun,vec3(0.,1.,0.))), my=cross(mx,uSun); vec2 mp=vec2(dot(d,mx),dot(d,my))/.0235;
    float seas=smoothstep(.44,.56,texture2D(uNoise,mp*.11+vec2(.31,.62),1.).b), face=smoothstep(1.,.93,length(mp))*step(0.,s);
    col=mix(col,vec3(.93,.95,1.)*(1.05-.5*seas)*(1.-.22*dot(mp,mp)),face*min(1.,uDisc*2.2)); }
    col+=uGlow*uDisc*(.2*exp(-ang*24.)+.1*exp(-ang*6.));
  } else col+=uGlow*uDisc*(smoothstep(.0125,.0085,ang)*9.+.55*exp(-ang*26.));
  float ring=exp(-pow((ang-.384)/.013,2.))+.35*exp(-pow((ang-.41)/.03,2.));
  float level=exp(-pow((y-uSun.y)/.045,2.));
  col+=mix(uGlow,vec3(1.),.45)*uHalo*ring*(.16+.95*level)*step(0.,y);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false; m.renderOrder = 50;         // last of the solids, so hidden sky is never shaded
  return m;
}

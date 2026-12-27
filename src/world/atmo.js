import * as THREE from 'three';

// One set of uniforms and one sky function, shared by the sky dome and by the
// distance haze on every object. Haze always matches the sky behind it.
const c = h => new THREE.Color(h);
export const sky = {
  uZenith: { value: c('#000') }, uMid: { value: c('#000') }, uHorizon: { value: c('#000') },
  uGlow: { value: c('#000') }, uGlowPower: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
  uDisc: { value: 0 }, uHalo: { value: 0 }, uCloud: { value: 0 }, uCloudColor: { value: c('#fff') },
  uStars: { value: 0 }, uAurora: { value: 0 }, uFog: { value: 0.002 }, uMist: { value: 0 }, uTime: { value: 0 }, uRoll: { value: 0 }, uVeil: { value: 0 }
};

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

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: sky, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: /* glsl */`
varying vec3 vD;
${SKY_GLSL}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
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
  if(uCloud>.02&&y>0.){
    vec2 p=d.xz/(y+.13)*vec2(.7,1.7)+uRoll;
    float c=smoothstep(.46,.86,fbm(p+fbm(p*.6)*1.2))*smoothstep(.0,.16,y);
    vec3 cc=mix(uCloudColor,uGlow,.55*pow(max(s,0.),4.)*uGlowPower);
    col=mix(col,cc,c*uCloud);
  }
  if(uStars>.01&&y>0.){
    float az=atan(d.x,-d.z);
    vec3 a=abs(d); vec2 q=(a.y>.6?d.xz/a.y:vec2(az*1.6,y*1.9))*95.;
    vec2 id=floor(q); float r=h2(id+3.); vec2 o=vec2(h2(id+11.),h2(id+23.))*.6+.2;
    float m=smoothstep(.13+.1*r,.0,length(fract(q)-o))*step(.9,r);
    float mg=h2(id+31.);m*=.12+.95*mg*mg*mg; m*=.8+.2*sin(uTime*(2.+3.*r)+r*90.);
    float band=exp(-pow((d.x*.55+d.y*.5-.25+d.z*.35)*3.2,2.));
    col+=vec3(.85,.92,1.)*m*uStars*smoothstep(.02,.2,y)*1.3;
    col+=vec3(.16,.19,.28)*band*fbm(d.xz*4.+2.)*.22*uStars*smoothstep(.05,.3,y);
    float t=uTime*.7;
    vec3 au=curtain(az,y,.075,1.7,t)+.75*curtain(az*1.15+.8,y,.2,5.2,t*.8)+.4*curtain(az*.9-1.6,y,.38,8.9,t*1.1);
    float front=smoothstep(2.1,.5,abs(az-.15));
    col+=au*uAurora*front*.5;
    col+=vec3(.02,.13,.08)*uAurora*front*exp(-y*4.5)*.16;
  }
  float ang=acos(clamp(s,-1.,1.));
  col+=uGlow*uDisc*(smoothstep(.0125,.0085,ang)*9.+.55*exp(-ang*26.));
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

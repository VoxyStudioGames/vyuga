import * as THREE from 'three';
const VS = `attribute float aS; attribute vec3 aR; uniform float uT,uD,uPx; varying float vA;
void main(){
  vec3 p=position;
  p.y=mod(p.y-uT*aR.x,16.);
  p.x=mod(p.x+uD*aR.y+sin(uT*.7+aR.z*6.28)*.4,36.)-18.;
  p.z=mod(p.z+uD*.12*aR.y+cos(uT*.5+aR.z*6.28)*.3,40.)-40.3;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_PointSize=clamp(aS*uPx/-mv.z,1.5,26.);
  vA=clamp(1.-(-mv.z)/38.,0.,1.)*(.35+.65*aR.z)*smoothstep(0.,1.,p.y)*smoothstep(16.,14.,p.y);
  gl_Position=projectionMatrix*mv;
}`;
const FS = `varying float vA; void main(){
  float d=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.84,.92,1.,smoothstep(.5,.08,d)*vA);
}`;
const LAYERS = [
  { f: .5,  s: [.015, .03], v: [.8, 1.4] },
  { f: .35, s: [.03, .055], v: [1.2, 2.0] },
  { f: .15, s: [.055, .1], v: [1.8, 2.8] },
];
const rnd = (a, b) => a + Math.random() * (b - a);

export function createSnow(maxTotal) {
  const group = new THREE.Group(), mats = [], geos = [];
  for (const L of LAYERS) {
    const n = Math.floor(maxTotal * L.f);
    const pos = new Float32Array(n * 3), aS = new Float32Array(n), aR = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos.set([rnd(0, 36), rnd(0, 16), rnd(0, 40)], i * 3);
      aS[i] = rnd(...L.s);
      aR.set([rnd(...L.v), rnd(.6, 1.4), Math.random()], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
    g.setAttribute('aR', new THREE.BufferAttribute(aR, 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uD: { value: 0 }, uPx: { value: 1000 } },
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    group.add(pts); mats.push(m); geos.push({ g, n });
  }
  return {
    group,
    update(t, drift) { mats.forEach(m => { m.uniforms.uT.value = t; m.uniforms.uD.value = drift; }); },
    setPx(px) { mats.forEach(m => m.uniforms.uPx.value = px); },
    setDensity(k) { geos.forEach(({ g, n }) => g.setDrawRange(0, Math.floor(n * k))); },
  };
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createSnow } from './snow.js';
import { settings } from './settings.js';

export function woodTexture(base, rx, ry) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,200,140'},${Math.random() * .07})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 90, 1 + Math.random());
  }
  x.fillStyle = 'rgba(0,0,0,.55)';
  for (let i = 0; i < 256; i += 32) x.fillRect(0, i, 256, 3);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createScene(canvas, env) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const FOG = 0x0d1721;
  scene.background = new THREE.Color(FOG);
  scene.fog = new THREE.FogExp2(FOG, 0.032);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 120);
  scene.add(new THREE.HemisphereLight(0x6b8cb5, 0x10151c, .45));

  // --- Комната ---
  const wt = woodTexture('#3a2a1d', 3, 3), wallMat = new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 2, roughness: .92 });
  const floorMat = new THREE.MeshStandardMaterial({ map: woodTexture('#2b1f16', 4, 4), roughness: .85 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f1610, roughness: .8 });
  const box = (w, h, d, x, y, z, m = wallMat) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o;
  };
  box(2.1, 3, .3, -1.95, 1.5, -.15); box(2.1, 3, .3, 1.95, 1.5, -.15);
  box(1.8, 1, .3, 0, .5, -.15);      box(1.8, .8, .3, 0, 2.6, -.15);
  box(.3, 3, 5, -3.15, 1.5, 2.5);    box(.3, 3, 5, 3.15, 1.5, 2.5);
  box(6.6, .3, 5, 0, 3.15, 2.5);     box(6.6, .3, 5.3, 0, -.15, 2.35, floorMat);
  box(6.6, 3, .3, 0, 1.5, 5.15);
  // рама, переплёт и подоконник
  box(.08, 1.2, .12, -.86, 1.6, -.05, frameMat); box(.08, 1.2, .12, .86, 1.6, -.05, frameMat);
  box(1.8, .08, .12, 0, 2.16, -.05, frameMat);   box(1.8, .08, .12, 0, 1.04, -.05, frameMat);
  box(.04, 1.2, .08, 0, 1.6, -.05, frameMat);    box(1.8, .04, .08, 0, 1.6, -.05, frameMat);
  box(2.3, .07, .4, 0, 1.0, .12, frameMat);

  // --- Лампа ---
  const lamp = new THREE.Group(); lamp.position.set(-.55, 1.035, .2); scene.add(lamp);
  const metal = new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: .5, metalness: .6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xffb25e, emissive: 0xff9a3c, emissiveIntensity: 1.6, transparent: true, opacity: .75 });
  const part = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; lamp.add(o); };
  part(new THREE.CylinderGeometry(.075, .085, .05, 16), metal, .025);
  part(new THREE.CylinderGeometry(.05, .05, .15, 16), glass, .125);
  part(new THREE.CylinderGeometry(.04, .075, .04, 16), metal, .22);
  const light = new THREE.PointLight(0xffa24a, 12, 12, 1.7);
  light.position.set(-.55, 1.2, .2); light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.002;
  scene.add(light);

  // --- Улица ---
  const canvas2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 });
  { // небо с луной за облаками
    const cv = canvas2(512, 256), x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#050a12'); g.addColorStop(.6, '#13202f'); g.addColorStop(1, '#2a3e55');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    const m = x.createRadialGradient(330, 70, 2, 330, 70, 120);
    m.addColorStop(0, 'rgba(220,235,255,.85)'); m.addColorStop(.06, 'rgba(170,200,235,.3)'); m.addColorStop(1, 'rgba(90,130,180,0)');
    x.fillStyle = m; x.fillRect(0, 0, 512, 256);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.MeshBasicMaterial({ map: tex(cv), fog: false, depthWrite: false }));
    p.position.set(0, 35, -100); scene.add(p);
  }
  [[-92, 0x0b1520, 0], [-84, 0x08101a, 3]].forEach(([z, col, s]) => {
    const sh = new THREE.Shape(); sh.moveTo(-160, -6);
    for (let px = -160; px <= 160; px += 3) sh.lineTo(px, 7 + 11 * Math.abs(Math.sin(px * .045 + s)) + 5 * Math.sin(px * .15 + s * 2) + Math.random() * 1.5);
    sh.lineTo(160, -6);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, fog: false }));
    m.position.z = z; scene.add(m);
  });
  const gg = new THREE.PlaneGeometry(200, 95, 100, 48); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position, gc = new Float32Array(gp.count * 3);
  for (let i = 0; i < gp.count; i++) {
    const gx = gp.getX(i), lz = gp.getZ(i), k = Math.min(1, Math.max(0, (47.8 - lz - .5) / 8));
    const h = k * (.45 * Math.sin(gx * .13) * Math.cos(lz * .11) + .25 * Math.sin(gx * .31 + lz * .17));
    gp.setY(i, h); const sh = .8 + h * .9; gc.set([.025 * sh, .04 * sh, .075 * sh], i * 3);
  }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const ground = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ vertexColors: true }));
  ground.position.set(0, -.02, -47.8); scene.add(ground);
  const cone = (r, h, y) => { const g = new THREE.ConeGeometry(r, h, 7); g.translate(0, y, 0); return g; };
  const treeGeo = mergeGeometries([cone(1.3, 2.6, 1.6), cone(1, 2.4, 3), cone(.7, 2.2, 4.4), cone(.4, 1.6, 5.6)]);
  const forest = [[-6, -16, 60, 0x0a1219], [-16, -28, 110, 0x0b1520], [-28, -46, 180, 0x0d1824]].map(([z0, z1, n, col]) => {
    const g = new THREE.Group(), m = new THREE.InstancedMesh(treeGeo, new THREE.MeshBasicMaterial(), n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const s = .8 + Math.random() * 1.1;
      d.position.set((Math.random() - .5) * 70, 0, z0 + Math.random() * (z1 - z0));
      d.scale.set(s, s * (.9 + Math.random() * .3), s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, new THREE.Color(col).multiplyScalar(.8 + Math.random() * .5));
    }
    g.add(m); g.matrixAutoUpdate = false; scene.add(g); return g;
  });

  // --- Детали сторожки ---
  { // иней на стекле
    const w = 512, h = 320, cv = canvas2(w, h), x = cv.getContext('2d');
    const g = x.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, w * .62);
    g.addColorStop(0, 'rgba(200,225,255,0)'); g.addColorStop(1, 'rgba(200,225,255,.6)');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(225,240,255,.4)';
    for (let i = 0; i < 260; i++) {
      let px, py;
      if (Math.random() < .5) { px = Math.random() < .5 ? 0 : w; py = Math.random() * h; } else { px = Math.random() * w; py = Math.random() < .5 ? 0 : h; }
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 14; k++) { px += (w / 2 - px) * .04 + (Math.random() - .5) * 14; py += (h / 2 - py) * .04 + (Math.random() - .5) * 14; x.lineTo(px, py); }
      x.stroke();
    }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.12), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, color: 0x9db4cc }));
    p.position.set(0, 1.6, -.06); scene.add(p);
  }
  { // календарь: декабрь 1956
    const cv = canvas2(256, 360), x = cv.getContext('2d');
    x.fillStyle = '#cfc4a8'; x.fillRect(0, 0, 256, 360); x.fillStyle = '#7a2a22'; x.fillRect(0, 0, 256, 90);
    x.textAlign = 'center'; x.fillStyle = '#e9dcc0'; x.font = 'bold 40px "Courier New"'; x.fillText('1956', 128, 58);
    x.fillStyle = '#2b2620'; x.font = 'bold 26px "Courier New"'; x.fillText('ДЕКАБРЬ', 128, 130);
    x.font = '18px "Courier New"'; x.strokeStyle = '#7a2a22'; x.lineWidth = 3;
    for (let i = 0; i < 31; i++) {
      const cx = 26 + (i % 7) * 34, cy = 170 + Math.floor(i / 7) * 36; x.fillText(String(i + 1), cx, cy);
      if (i < 20) { x.beginPath(); x.moveTo(cx - 12, cy - 17); x.lineTo(cx + 12, cy + 3); x.stroke(); }
    }
    const c = new THREE.Mesh(new THREE.PlaneGeometry(.34, .48), new THREE.MeshStandardMaterial({ map: tex(cv), roughness: .9 }));
    c.position.set(1.55, 1.9, .012); c.rotation.z = .04; scene.add(c);
  }
  box(.9, .04, .22, -2, 1.7, .11, frameMat);
  box(.045, .2, .15, -1.75, 1.82, .1, mat(0x4a2a1a)); box(.04, .17, .14, -1.7, 1.805, .1, mat(0x2b3a4a));
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .22, 12), new THREE.MeshStandardMaterial({ color: 0x14301f, roughness: .2 }));
  bottle.position.set(-2.25, 1.83, .1); bottle.castShadow = true; scene.add(bottle);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(.04, .035, .08, 16), new THREE.MeshStandardMaterial({ color: 0x7b8794, roughness: .4 }));
  mug.position.set(-.05, 1.075, .22); mug.castShadow = true; scene.add(mug);
  { // ружьё над окном
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.1, 8).rotateZ(Math.PI / 2), metal);
    bar.position.set(.1, 2.52, .07); bar.castShadow = true; scene.add(bar);
    box(.5, .07, .045, -.7, 2.5, .07, mat(0x3a2414)); box(.03, .06, .07, -.5, 2.46, .05, frameMat); box(.03, .06, .07, .45, 2.46, .05, frameMat);
  }
  const dN = 140, dp = new Float32Array(dN * 3);
  for (let i = 0; i < dN; i++) dp.set([-2 + Math.random() * 3.5, .8 + Math.random() * 2, .1 + Math.random() * 3], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffd9a8, size: .012, transparent: true, opacity: .6, depthWrite: false })));
  const gcv = canvas2(128, 128), gx2 = gcv.getContext('2d'), gr = gx2.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,190,110,.9)'); gr.addColorStop(.25, 'rgba(255,150,60,.3)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
  gx2.fillStyle = gr; gx2.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gcv), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(1.1); glow.position.set(-.55, 1.16, .2); scene.add(glow);
  const snow = createSnow(18000); scene.add(snow.group);

  // --- Дрейфующий туман ---
  const fcv = canvas2(128, 128), fx = fcv.getContext('2d'), fgr = fx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fgr.addColorStop(0, 'rgba(255,255,255,.9)'); fgr.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = fgr; fx.fillRect(0, 0, 128, 128);
  const fogTex = new THREE.CanvasTexture(fcv);
  const fogS = Array.from({ length: 7 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, transparent: true, opacity: .16, depthWrite: false, color: 0x9ab4d0 }));
    s.scale.set(16, 8, 1); s.position.set(-30 + i * 9, 3 + Math.random() * 3, -5 - Math.random() * 20); scene.add(s); return s;
  });

  // --- Тот, кто стучит ---
  const bc = canvas2(512, 320), bx = bc.getContext('2d');
  const bloodMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false, opacity: 0 });
  const bpane = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.12), bloodMat); bpane.position.set(0, 1.6, -.055); scene.add(bpane);
  const print = (wx, wy) => {
    const x = (wx + .86) / 1.72 * 512, y = (2.16 - wy) / 1.12 * 320;
    bx.save(); bx.translate(x, y); bx.rotate((Math.random() - .5) * .3); bx.fillStyle = 'rgba(105,6,6,.88)';
    bx.beginPath(); bx.ellipse(0, 0, 26, 31, 0, 0, 6.3); bx.fill();
    [[-27, 30], [-13, 40], [0, 44], [13, 39], [27, 28]].forEach(([fx2, len]) => { bx.beginPath(); bx.ellipse(fx2, -26 - len / 2, 6, len / 2, 0, 0, 6.3); bx.fill(); });
    bx.beginPath(); bx.ellipse(-37, 6, 8, 20, -.9, 0, 6.3); bx.fill();
    for (let i = 0; i < 7; i++) {
      const dx = (Math.random() - .5) * 52, len = 40 + Math.random() * 120, g = bx.createLinearGradient(0, 20, 0, 20 + len);
      g.addColorStop(0, 'rgba(105,6,6,.8)'); g.addColorStop(1, 'rgba(105,6,6,0)'); bx.strokeStyle = g; bx.lineWidth = 2 + Math.random() * 3;
      bx.beginPath(); bx.moveTo(dx, 20); bx.lineTo(dx + (Math.random() - .5) * 6, 20 + len); bx.stroke();
    }
    bx.restore(); bloodMat.map.needsUpdate = true;
  };
  const sm = new THREE.MeshBasicMaterial({ color: 0x010203, side: THREE.DoubleSide }), em = new THREE.MeshBasicMaterial({ color: 0xff1a12, fog: false });
  const st = new THREE.Group(); st.visible = false; scene.add(st);
  const sadd = (geo, m, x, y, z, par = st) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; };
  sadd(new THREE.CapsuleGeometry(.2, .6, 4, 12), sm, 0, 1.15, 0).scale.z = .55;
  sadd(new THREE.CapsuleGeometry(.07, .5, 4, 8), sm, 0, 1.52, 0).rotation.z = Math.PI / 2;
  sadd(new THREE.CylinderGeometry(.045, .06, .14, 8), sm, 0, 1.64, 0);
  sadd(new THREE.CylinderGeometry(.2, .42, .95, 12, 1, true), sm, 0, .52, 0);
  const head = new THREE.Group(); head.position.set(0, 1.78, .03); st.add(head);
  sadd(new THREE.SphereGeometry(.115, 18, 14), sm, 0, .02, 0, head).scale.set(.85, 1.15, .95);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; sadd(new THREE.ConeGeometry(.01, .3 + Math.random() * .25, 4), sm, Math.sin(a) * .1, -.1, Math.cos(a) * .1 - .02, head).rotation.x = Math.PI; }
  const eyes = [-.045, .045].map(x => sadd(new THREE.SphereGeometry(.013, 8, 6), em, x, .03, .105, head));
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * .3, 1.52, 0); st.add(p);
    sadd(new THREE.CapsuleGeometry(.045, .42, 4, 8), sm, 0, -.26, 0, p); sadd(new THREE.CapsuleGeometry(.04, .38, 4, 8), sm, 0, -.66, 0, p);
    sadd(new THREE.BoxGeometry(.09, .1, .03), sm, 0, -.93, 0, p);
    for (let i = 0; i < 4; i++) sadd(new THREE.CapsuleGeometry(.008, .13, 3, 5), sm, -.03 + i * .02, -1.05, 0, p);
    sadd(new THREE.CapsuleGeometry(.009, .08, 3, 5), sm, -s * .06, -.93, 0, p).rotation.z = s * .8;
    return p;
  });
  let ph = 'idle', pt = 8, s2 = false;
  function stalk(dt, t) {
    const e = t - pt;
    if (ph === 'idle' && e > 0) { ph = 'walk'; pt = t; st.visible = true; head.rotation.z = 0; eyes.forEach(o => o.visible = false); arms.forEach(a => a.rotation.x = .12); }
    else if (ph === 'walk') {
      const k = Math.min(1, e / 9); st.position.set(.1 + Math.sin(t * .9) * .06, Math.abs(Math.sin(t * 1.8)) * .03, -12 + 8.8 * k);
      if (k >= 1) { ph = 'stare'; pt = t; eyes.forEach(o => o.visible = true); }
    } else if (ph === 'stare') {
      head.rotation.z = Math.sin(e * 1.3) * .18; if (e > 2.8) { ph = 'slam'; pt = t; s2 = false; st.position.set(.1, 0, -1.2); head.rotation.z = 0; arms.forEach(a => a.rotation.x = -1.45); print(st.position.x - .3, 1.5); bloodMat.opacity = 1; shake = 1; dip = .3; env.onSlam && env.onSlam(); }
    } else if (ph === 'slam') {
      if (e > .42 && !s2) { s2 = true; print(st.position.x + .3, 1.55); shake = .8; dip = .2; env.onSlam && env.onSlam(); }
      if (e > 1.2) { st.visible = false; ph = 'fade'; pt = t; }
    } else if (ph === 'fade') {
      bloodMat.opacity = Math.max(0, 1 - (e - 1) / 9);
      if (e > 10) { bx.clearRect(0, 0, 512, 320); bloodMat.map.needsUpdate = true; ph = 'idle'; pt = t + 14 + Math.random() * 14; }
    }
    if (shake > .001) { camera.position.x += (Math.random() - .5) * shake * .05; camera.position.y += (Math.random() - .5) * shake * .04; shake *= Math.pow(.003, dt); }
    if (dip > 0) { dip -= dt; light.intensity *= .2; }
  }

  // --- Камера и цикл ---
  const mouse = { x: 0, y: 0 }, view = { x: 0, y: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
  function resize() {
    const dpr = Math.min(devicePixelRatio, [1, 1.5, 2][settings.quality]) * scale;
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    snow.setPx(innerHeight * dpr * .96);
  }
  addEventListener('resize', resize);
  let drift = 0, fl = 1, rv = null, hook = null, scale = 1, frame = 0, shake = 0, dip = 0;
  return {
    renderer,
    setHook(f) { hook = f; },
    setScale(k) { scale = k; },
    reveal() { rv = -1; },
    setQuality(q) { snow.setDensity([.28, .55, 1][q]); light.castShadow = q > 0; resize(); },
    update(dt, t) {
      if (hook) return hook(dt, t);
      renderer.shadowMap.needsUpdate = frame++ % 4 === 0;
      drift += (.4 + env.wind * 2.6) * dt;
      snow.update(t, drift);
      forest.forEach((g, i) => {
        g.matrix.set(1, Math.sin(t * .6 + i * 2) * .012 * (.3 + env.wind * 2), 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
        g.matrixWorldNeedsUpdate = true;
      });
      fl += ((.88 + Math.random() * .24) - fl) * .25;
      light.intensity = 12 * fl * (Math.random() < .004 ? .6 : 1);
      light.position.x = -.55 + Math.sin(t * 9) * .004 * fl;
      glass.emissiveIntensity = 1.2 + fl * .5;
      const k = settings.sens / 50;
      view.x += (mouse.x * k - view.x) * .04; view.y += (mouse.y * k - view.y) * .04;
      for (let i = 0; i < dN; i++) { dp[i * 3] += Math.cos(t * .3 + i * 1.7) * .0004; dp[i * 3 + 1] += Math.sin(t * .4 + i) * .0003; }
      dg.attributes.position.needsUpdate = true; glow.material.opacity = .45 * fl;
      if (rv === -1) rv = t;
      const k0 = rv === null ? 1 : 1 - Math.min((t - rv) / 7, 1), dolly = 1.1 * k0 * k0;
      camera.position.set(-.35 + view.x * .12, 1.6 + Math.sin(t * 1.1) * .006 - view.y * .03, 2.2 + dolly + Math.sin(t * .55) * .01);
      camera.rotation.set(-view.y * .05 + Math.sin(t * .8) * .004, -.06 - view.x * .1, Math.sin(t * .5) * .002, 'YXZ');
      stalk(dt, t); fogS.forEach(s => { s.position.x += (1 + env.wind * 4) * dt; if (s.position.x > 32) s.position.x = -32; });
      renderer.render(scene, camera);
    },
  };
}

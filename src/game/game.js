import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { woodTexture } from '../scene.js';
import { createSnow } from '../snow.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { settings } from '../settings.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ease = k => k * k * (3 - 2 * k), L = (a, b, k) => a + (b - a) * k;
const dAng = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const H = 2.6, R = .3;

export function startGame({ world, audio, clear, net }) {
  const canvas = world.renderer.domElement;
  const scene = new THREE.Scene(), FOG = 0x0a1017;
  scene.background = new THREE.Color(FOG); scene.fog = new THREE.FogExp2(FOG, .07);
  const cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .05, 60); scene.add(cam);
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
  scene.add(new THREE.HemisphereLight(0x6b8cb5, 0x10151c, .22));
  world.renderer.shadowMap.type = THREE.PCFSoftShadowMap; world.renderer.shadowMap.autoUpdate = false;
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(world.renderer, rt), rp = new RenderPass(scene, cam);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .6, .9);
  comp.addPass(rp); comp.addPass(bloom); comp.addPass(new OutputPass());
  const fitComp = () => { comp.setPixelRatio(world.renderer.getPixelRatio()); comp.setSize(innerWidth, innerHeight); }; fitComp(); addEventListener('resize', fitComp);
  const lightCam = new THREE.PointLight(0xffd0a0, .5, 2.5, 2); lightCam.position.set(0, -.1, -.2); cam.add(lightCam);

  // --- Материалы и геометрия ---
  const wt = woodTexture('#3a2a1d', 3, 2), ft = woodTexture('#2b1f16', 5, 4);
  const mat = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const M = { w: new THREE.MeshStandardMaterial({ map: wt, bumpMap: wt, bumpScale: 1.5, roughness: .9 }), t: mat(0x4d5a60, .45),
    f: new THREE.MeshStandardMaterial({ map: ft, bumpMap: ft, roughness: .8 }), d: mat(0x1f1610) };
  const solids = [];
  const box = (x0, x1, y0, y1, z0, z1, m = M.w, solid = true) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; scene.add(o);
    if (solid) solids.push([x0, x1, z0, z1]); return o;
  };
  [[-4.2, -4, -4.2, .2, 'w'], [-4, .2, 0, .2, 'w'], [-4, .2, -4.2, -4, 'w'], [0, .2, -4, -2.5, 'w'], [0, .2, -1.5, 0, 'w'],
   [.2, 8.2, -1.4, -1.2, 'w'], [.2, 4, -2.8, -2.6, 'w'], [5, 8.2, -2.8, -2.6, 'w'], [8, 8.2, -6.2, -2.8, 'w'], [8, 8.2, -1.2, .2, 'w'], [8.2, 15.2, 0, .2, 'w'], [8.2, 9, -6.2, -6, 'w'], [10.4, 15.2, -6.2, -6, 'w'], [15.2, 22.2, -6.2, -6, 'w'], [8, 8.2, -16.2, -6.2, 'w'], [8.2, 22.2, -16.2, -16, 'w'], [22, 22.2, -16, -6.2, 'w'], [15, 15.2, -6, 0, 'w'],
   [2.8, 3, -5.8, -2.8, 't'], [6, 6.2, -5.8, -2.8, 't'], [3, 6, -5.8, -5.6, 't']]
    .forEach(([a, b, c, d, m]) => box(a, b, 0, H, c, d, M[m]));
  box(-4.2, 15.2, -.1, 0, -6.2, .2, M.f, false); box(-4.2, 15.2, H, H + .1, -6.2, .2, M.w, false); box(3, 6, 0, .01, -5.6, -2.6, M.t, false);
  box(8, 22.2, -.1, 0, -16.2, -6.2, M.f, false); box(8, 22.2, H, H + .1, -16.2, -6.2, M.w, false); box(9, 10.4, 2.1, H, -6.2, -6, M.w, false);
  box(12, 17, .75, .82, -12, -10.8, M.d, false); box(12.2, 16.8, 0, .75, -11.9, -10.9, M.d);
  for (let i = 0; i < 5; i++) [-12.5, -10.3].forEach(z => box(12.4 + i * 1, 12.8 + i * 1, 0, .5, z - .2, z + .2, M.d, false));
  box(9, 16, 0, .9, -16, -15.3, M.t); box(16.5, 17.5, 0, .9, -16, -15.3, mat(0x222222, .4)); box(18, 19, 0, 1.9, -16, -15.2, mat(0xc8ccd0, .3));
  box(21.4, 22, 0, 2, -15, -8, M.d); box(21.85, 22, 0, 2.1, -7.6, -6.6, mat(0x2a1a10), false);
  [[12, -11], [17, -11], [20, -8]].forEach(([x, z]) => { const l = new THREE.PointLight(0xffa860, 3, 9, 1.8); l.position.set(x, 2.3, z); scene.add(l); });
  box(0, .2, 2.1, H, -2.5, -1.5, M.w, false); box(4, 5, 2.1, H, -2.8, -2.6, M.w, false); box(8, 8.2, 2.1, H, -2.6, -1.4, M.w, false);

  // спальня
  box(-3.95, -1.85, 0, .4, -3.95, -2.65, M.d); box(-3.9, -1.9, .4, .62, -3.9, -2.7, mat(0x8a8274), false);
  box(-3.8, -3.25, .62, .75, -3.7, -3, mat(0xa9a396), false); box(-3.2, -1.9, .62, .7, -3.9, -2.7, mat(0x3a4650), false);
  box(-1.75, -1.25, 0, .5, -3.95, -3.45, M.d);
  const lamp = new THREE.PointLight(0xffa24a, 9, 10, 1.7); lamp.position.set(-1.5, .85, -3.7); lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -.003; scene.add(lamp);
  const lg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .15, 12), new THREE.MeshStandardMaterial({ color: 0xffb25e, emissive: 0xff9a3c, emissiveIntensity: 1.6 }));
  lg.position.set(-1.5, .58, -3.7); scene.add(lg);
  const shoes = [-2.7, -2.5].map((x, i) => box(x - .05, x + .05, 0, .1, -2.45 + i * .04, -2.17 + i * .04, mat(0x1a1512, .5), false));
  box(-3.99, -3.93, 2.05, 2.12, -2.36, -1.24, M.d, false); box(-3.99, -3.93, 1, 1.05, -2.36, -1.24, M.d, false);
  box(-3.99, -3.93, 1, 2.12, -2.36, -2.3, M.d, false); box(-3.99, -3.93, 1, 2.12, -1.3, -1.24, M.d, false);
  box(-3.99, -3.93, 1.05, 2.05, -1.82, -1.78, M.d, false); box(-3.99, -3.93, 1.53, 1.57, -2.3, -1.3, M.d, false);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x35506e }));
  pane.rotation.y = Math.PI / 2; pane.position.set(-3.985, 1.55, -1.8); scene.add(pane);
  const moon = new THREE.PointLight(0x5d7fa8, 2.5, 6, 1.5); moon.position.set(-3.3, 1.6, -1.8); scene.add(moon);

  // коридор и ванная
  [2, 6].forEach(x => { const l = new THREE.PointLight(0xffa860, 4, 7, 1.8); l.position.set(x, 2.3, -2); scene.add(l); });
  const door2 = new THREE.PointLight(0xff9a50, 2.5, 5, 1.8); door2.position.set(7.6, .5, -2); scene.add(door2);
  const bath = new THREE.PointLight(0xdfe8ff, 5, 7, 1.8); bath.position.set(4.5, 2.3, -4.2); scene.add(bath);
  box(4.2, 4.8, .8, .9, -5.5, -5.1, M.t, false); box(4.3, 4.7, 0, .8, -5.5, -5.2, M.t); box(5.2, 5.95, 0, .55, -4.6, -3, mat(0xb8c0c4, .3));
  const mirror = new Reflector(new THREE.PlaneGeometry(1, .8), { textureWidth: 512, textureHeight: 512, color: 0x7d8c94, clipBias: .003 });
  mirror.position.set(4.5, 1.6, -5.59); scene.add(mirror);
  box(3.95, 5.05, 1.15, 1.2, -5.6, -5.52, M.d, false); box(3.95, 5.05, 2, 2.05, -5.6, -5.52, M.d, false);
  box(3.95, 4, 1.15, 2.05, -5.6, -5.52, M.d, false); box(5, 5.05, 1.15, 2.05, -5.6, -5.52, M.d, false);

  // главный зал
  box(10.1, 11.35, 0, .45, -4.2, -1.8, mat(0x5a3d2c)); box(10.1, 10.45, .45, 1.05, -4.2, -1.8, mat(0x4a3326), false);
  box(10.45, 11.35, .45, .7, -4.2, -4, mat(0x4a3326), false); box(10.45, 11.35, .45, .7, -2, -1.8, mat(0x4a3326), false);
  box(12.3, 13.4, .4, .45, -3.6, -2.4, M.d, false); box(12.35, 13.35, 0, .4, -3.55, -2.45, M.d);
  const remote = box(12.8, 12.9, .45, .475, -3.15, -2.95, mat(0x111111, .4), false);
  box(14.2, 15, 0, .5, -4, -2, M.d); box(14.7, 14.95, .55, 1.25, -3.85, -2.15, mat(0x0a0a0a, .4), false);
  const tvc = document.createElement('canvas'); tvc.width = 256; tvc.height = 144;
  const tx = tvc.getContext('2d'), tvTex = new THREE.CanvasTexture(tvc); tvTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .7), new THREE.MeshBasicMaterial({ map: tvTex }));
  screen.rotation.y = -Math.PI / 2; screen.position.set(14.69, .9, -3); scene.add(screen);
  const tvLight = new THREE.PointLight(0x88aaff, 0, 6, 1.6); tvLight.position.set(14, 1, -3); scene.add(tvLight);
  let tvOn = false, tvT = 0, tick = 0;
  const tvOff = () => { tx.fillStyle = '#050607'; tx.fillRect(0, 0, 256, 144); tvTex.needsUpdate = true; }; tvOff();
  function drawTV(t) {
    tx.fillStyle = '#0a2a48'; tx.fillRect(0, 0, 256, 144); tx.fillStyle = '#1b4a78'; tx.fillRect(0, 100, 256, 44);
    tx.fillStyle = '#31424f'; tx.beginPath(); tx.arc(70, 52, 20, 0, 6.3); tx.fill(); tx.fillRect(40, 74, 60, 40);
    tx.fillStyle = '#b3201f'; tx.fillRect(0, 8, 170, 22); tx.fillStyle = '#fff'; tx.font = 'bold 15px Arial'; tx.fillText('СРОЧНЫЕ НОВОСТИ', 8, 24);
    tx.fillStyle = '#e8e8e8'; tx.fillRect(0, 118, 256, 20); tx.fillStyle = '#111'; tx.font = '13px Arial';
    tx.fillText('ЗИМА НЕ ЗАКАНЧИВАЕТСЯ. ОСТАВАЙТЕСЬ ДОМА. НЕ ВЫХОДИТЕ БЕЗ НУЖДЫ.   ЗИМА НЕ ЗАКАНЧИВАЕТСЯ.', 256 - (t * 40) % 560, 133);
    for (let i = 0; i < 40; i++) { tx.fillStyle = `rgba(255,255,255,${Math.random() * .12})`; tx.fillRect(0, Math.random() * 144, 256, 1 + Math.random() * 2); }
    tvTex.needsUpdate = true;
  }
  box(11.4, 13.2, 0, 1.3, -6, -5.45, mat(0x5a5a5a, .9));
  const fireM = new THREE.Mesh(new THREE.PlaneGeometry(.7, .45), new THREE.MeshBasicMaterial({ color: 0xff6a1a })); fireM.position.set(12.3, .3, -5.44); scene.add(fireM);
  const fire = new THREE.PointLight(0xff7a30, 6, 9, 1.7); fire.position.set(12.3, .6, -5.2); scene.add(fire);
  const hl2 = new THREE.PointLight(0xffa860, 4, 9, 1.8); hl2.position.set(11.7, 2.3, -3); scene.add(hl2);
  box(13.2, 14, 0, 2.1, -.1, 0, M.d, false);
  box(13.2, 14, 0, .015, -.4, 0, new THREE.MeshBasicMaterial({ color: 0x9db6e0 }), false);
  const storm = new THREE.PointLight(0x9fb8ff, 2, 4, 1.6); storm.position.set(13.6, .3, -.4); scene.add(storm);

  // --- Руки ---
  const hands = new THREE.Group(); cam.add(hands);
  const skin = mat(0xb28a73, .7);
  const hand = s => {
    const g = new THREE.Group(), add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); };
    add(new THREE.CylinderGeometry(.05, .055, .3, 10), mat(0x3b4a3a, .9), 0, 0, .1, Math.PI / 2);
    add(new THREE.CylinderGeometry(.034, .04, .12, 10), skin, 0, 0, -.1, Math.PI / 2);
    add(new THREE.BoxGeometry(.085, .035, .09), skin, 0, 0, -.2);
    for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(.0085, .06, 3, 6), skin, -.03 + i * .02, 0, -.27, Math.PI / 2);
    add(new THREE.CapsuleGeometry(.01, .05, 3, 6), skin, -.05 * s, -.01, -.2, Math.PI / 2.6);
    g.userData.s = s; return g;
  };
  const hl = hand(-1), hr = hand(1); hands.add(hl, hr); hands.visible = false;
  const pose = (h, x, y, z, rx = 0) => { h.position.set(h.userData.s * x, y, z); h.rotation.set(rx, 0, 0); };

  // --- Тело героя (видно только в зеркале) ---
  const body = new THREE.Group(); body.visible = false; scene.add(body);
  const wool = mat(0x3b4a3a, .9), jeans = mat(0x1c2733, .9), hairM = mat(0x2a1c14, .8), dark = mat(0x111111, .5);
  const bp = (geo, m, x, y, z, par = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; };
  bp(new THREE.CapsuleGeometry(.17, .36, 4, 12), wool, 0, 1.15, 0).scale.z = .65;
  bp(new THREE.CylinderGeometry(.05, .06, .1, 10), skin, 0, 1.45, 0);
  bp(new THREE.SphereGeometry(.11, 20, 14), skin, 0, 1.6, 0).scale.set(.9, 1.1, 1);
  bp(new THREE.SphereGeometry(.118, 20, 12, 0, Math.PI * 2, 0, Math.PI * .58), hairM, 0, 1.62, .015);
  bp(new THREE.SphereGeometry(.013, 8, 6), dark, -.04, 1.61, -.1); bp(new THREE.SphereGeometry(.013, 8, 6), dark, .04, 1.61, -.1);
  bp(new THREE.BoxGeometry(.02, .04, .03), skin, 0, 1.58, -.11);
  const arm = s => { const p = new THREE.Group(); p.position.set(s * .22, 1.38, 0); body.add(p);
    bp(new THREE.CapsuleGeometry(.05, .4, 4, 8), wool, 0, -.25, 0, p); bp(new THREE.SphereGeometry(.05, 10, 8), skin, 0, -.52, 0, p); return p; };
  const armR = arm(1); arm(-1);
  [-1, 1].forEach(s => { bp(new THREE.CapsuleGeometry(.075, .62, 4, 8), jeans, s * .09, .48, 0); bp(new THREE.BoxGeometry(.1, .08, .26), dark, s * .09, .04, -.05); });
  const watchers = [], _f = new THREE.Vector3(), _d = new THREE.Vector3(); let hw = null, mirrorOn = false;
  function watcher() {
    const g = new THREE.Group(), b = new THREE.MeshBasicMaterial({ color: 0, fog: false }), e = new THREE.MeshBasicMaterial({ color: 0xff1a12, fog: false });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.CapsuleGeometry(.2, .7, 4, 10), b, 0, 1.15, 0).scale.z = .6; add(new THREE.SphereGeometry(.13, 14, 10), b, 0, 1.78, 0);
    add(new THREE.CapsuleGeometry(.055, .6, 3, 6), b, -.28, 1.05, 0); add(new THREE.CapsuleGeometry(.055, .6, 3, 6), b, .28, 1.05, 0);
    add(new THREE.CapsuleGeometry(.09, .75, 3, 8), b, -.1, .4, 0); add(new THREE.CapsuleGeometry(.09, .75, 3, 8), b, .1, .4, 0);
    add(new THREE.SphereGeometry(.014, 8, 6), e, -.05, 1.8, .115); add(new THREE.SphereGeometry(.014, 8, 6), e, .05, 1.8, .115);
    return g;
  }
  const mw = watcher(); mw.position.set(4.5, 0, -3.3); mw.visible = false; scene.add(mw);
  const rb = mirror.onBeforeRender;
  mirror.onBeforeRender = (...a) => { const hv = hands.visible; hands.visible = false; body.visible = true; mw.visible = mirrorOn; rb.apply(mirror, a); body.visible = false; mw.visible = false; hands.visible = hv; };
  // предметы в руках и хотбар
  const inv = [false, false, false, false], SLOT = ['flash', 'remote', 'can', null], NAMES = ['Фонарик', 'Пульт', 'Канистра', '']; let sel = -1, flOn = false;
  const items = {}, R2 = Math.PI / 2, steel = new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: .35, metalness: .8 });
  const rm = new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: .35, metalness: .25 }), rm2 = mat(0x8f1d17, .5), bk = mat(0x15171a, .5);
  const it = (name, parts) => {
    const g = new THREE.Group(); g.visible = false; g.position.set(0, .02, -.22);
    parts.forEach(([geo, m, x, y, z, rx = 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); });
    hr.add(g); items[name] = g;
  };
  it('flash', [[new THREE.CylinderGeometry(.018, .018, .17, 14), steel, 0, 0, 0, R2], [new THREE.CylinderGeometry(.027, .02, .05, 14), steel, 0, 0, -.1, R2],
    [new THREE.CylinderGeometry(.023, .023, .006, 14), new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xfff2cc, emissiveIntensity: 1.5 }), 0, 0, -.126, R2]]);
  it('remote', [[new THREE.BoxGeometry(.05, .016, .17), bk, 0, 0, 0], [new THREE.BoxGeometry(.012, .005, .012), mat(0xcc2222, .5), 0, .01, -.06], [new THREE.BoxGeometry(.034, .005, .06), mat(0x333333, .5), 0, .01, .01]]);
  it('can', [[new THREE.BoxGeometry(.27, .34, .12), rm, 0, 0, 0], [new THREE.BoxGeometry(.2, .26, .006), rm2, 0, 0, .062], [new THREE.BoxGeometry(.2, .02, .008), rm, 0, 0, .064],
    [new THREE.BoxGeometry(.03, .07, .09), rm, -.08, .2, 0], [new THREE.BoxGeometry(.03, .07, .09), rm, .02, .2, 0], [new THREE.BoxGeometry(.13, .025, .09), rm, -.03, .24, 0],
    [new THREE.CylinderGeometry(.03, .03, .05, 14), mat(0xe0b020, .4), .09, .195, 0], [new THREE.CylinderGeometry(.012, .012, .06, 8), steel, .09, .24, 0]]);
  items.can.scale.setScalar(.7);
  const setHeld = n => Object.keys(items).forEach(k => items[k].visible = k === n);
  const have = i => i === 2 ? cans > 0 : !!inv[i];
  const renderHot = () => [...$('#hotbar').children].forEach((e, i) => { e.className = 'slot' + (i === sel ? ' sel' : '') + (have(i) ? '' : ' off'); e.innerHTML = `<b>${i + 1}</b>${have(i) ? NAMES[i] + (i === 2 ? ' ×' + cans : '') : ''}`; });
  const spot = new THREE.SpotLight(0xfff0d8, 0, 26, .36, .5, 1.5); spot.position.set(.1, -.08, -.1); spot.target.position.set(.1, -.08, -10);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0005; cam.add(spot, spot.target);

  // --- Состояние, анимации, управление ---
  const P = { pos: new THREE.Vector3(-3.2, .8, -3.3), yaw: Math.PI, pitch: 1.45 };
  let ctl = false, busy = false, anim = null, bobT = 0, stepT = 0, target = null;
  const done = {}, keys = {};
  const play = (dur, fn) => new Promise(res => { anim = { t: 0, dur: dur / 1000, fn, res }; });
  const lid = (a, b) => { const e = $('#lid'); e.style.opacity = 1; e.style.background = `rgba(0,0,0,${a})`; e.style.backdropFilter = `blur(${b}px)`; };
  const say = async (txt, ms = 3200) => { const e = $('#sub'); e.textContent = txt; e.style.opacity = 1; await sleep(ms); if (e.textContent === txt) e.style.opacity = 0; };
  const objective = t => { $('#obj').textContent = t; };

  const things = [
    { p: [-1.5, .5, -3.7], r: 1.7, label: 'Взять фонарик', on: () => !inv[0], go: () => { inv[0] = true; sel = 0; renderHot(); audio.key(false); say('Тяжёлый, холодный. Клавиша F или клик — включить.', 4000); } },
    { p: [21.8, 1, -7.1], r: 1.6, label: 'Дверь в подвал', go: () => say('Заперто. Ключа нет.') },
    { p: [14.5, .9, -11.4], r: 1.7, label: 'Включить рацию', on: () => genOn && !done.radio, go: () => radio() },
    { p: [12, .95, -15.6], r: 1.7, label: 'Взять консервы', on: () => done.radio && !done.s1, go: () => supply('s1', 'Консервы. Тяжёлые и ледяные.') },
    { p: [21.2, 1, -12], r: 1.7, label: 'Взять спички', on: () => done.radio && !done.s2, go: () => supply('s2', 'Спички. Сухие, это главное.') },
    { p: [18.5, 1, -15.2], r: 1.8, label: 'Взять аптечку', on: () => done.radio && !done.s3, go: () => supply('s3', 'Аптечка. Пригодится.') },
    { w: 1, p: [74, 1.3, 3], r: 4, label: 'Идти к метеостанции', on: () => sup >= 3, go: () => finish('Трос уходит в белую мглу.\nГде-то впереди горит огонёк метеостанции.') },
    { p: [-3.7, 1.55, -1.8], r: 1.5, label: 'Выглянуть в окно', go: () => say('Метель не унимается. За стеклом ничего не разглядеть.') },
    { p: [4.5, 1.6, -5.4], r: 1.4, label: 'Посмотреть в зеркало', go: () => mirrorScene() },
    { p: [12.85, .5, -3], r: 1.4, label: 'Взять пульт', on: () => !done.remote, go: () => { done.remote = true; inv[1] = true; renderHot(); remote.visible = false; audio.key(false); say('Пульт. Весь в пыли.'); objective('Цель: сесть на диван и включить телевизор'); } },
    { p: [10.9, .5, -3], r: 1.5, label: 'Сесть на диван', on: () => done.remote && !done.tv, go: () => tvScene() },
    { p: [13.6, 1.3, -.2], r: 1.6, label: 'Выйти на улицу', go: () => outside() },
    { w: 1, p: [13.6, 1.3, 1], r: 1.5, label: 'Войти в дом', go: () => enterHome() },
    { w: 1, p: [69, 1.3, 4], r: 2.2, label: 'Купить канистру (150 ₽)', on: () => cans < 2, go: () => buy() },
    { w: 1, p: [19.1, .5, 1.8], r: 1.9, label: 'Заправить генератор', on: () => !genOn, go: () => refuel() },
  ];
  addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Enter' && !ctl) skip = true; if (e.code === 'KeyE' && ctl && !busy && target) target.go();
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (n >= 0 && ctl && have(n)) { sel = sel === n ? -1 : n; renderHot(); audio.key(false); }
    if (e.code === 'KeyF' && ctl && sel === 0) { flOn = !flOn; audio.key(false); } });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('mousemove', e => {
    if (!ctl || document.pointerLockElement !== canvas) return;
    look.x += e.movementX; look.y += e.movementY;
  });
  addEventListener('click', () => { if (ctl && !document.pointerLockElement) canvas.requestPointerLock(); });
  addEventListener('mousedown', () => { if (ctl && document.pointerLockElement && sel === 0) { flOn = !flOn; audio.key(false); } });
  const hit = (x, z) => S.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R);
  const step = (dx, dz) => { if (!hit(P.pos.x + dx, P.pos.z + dz)) { P.pos.x += dx; P.pos.z += dz; } };
  const vel = { x: 0, z: 0 }, look = { x: 0, y: 0 }, joy = { x: 0, y: 0 }, remotes = new Map(), isTouch = matchMedia('(pointer:coarse)').matches;
  let fr = 0, netT = 0;
  function move(dt) {
    const cl = v => Math.max(-1, Math.min(1, v));
    const f = cl((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y), s = cl((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x);
    const l = Math.hypot(f, s); let tx = 0, tz = 0;
    if (l > .05) {
      const k = Math.min(1, l) / l, sp = (keys.ShiftLeft || Math.hypot(joy.x, joy.y) > .92 ? 2.6 : 1.7) * (cur === out ? .75 : 1);
      tx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * k * sp; tz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * k * sp;
    }
    const a = Math.min(1, dt * (l > .05 ? 9 : 12)); vel.x += (tx - vel.x) * a; vel.z += (tz - vel.z) * a;
    step(vel.x * dt, 0); step(0, vel.z * dt); return Math.hypot(vel.x, vel.z) > .4;
  }
  if (isTouch) {
    $('#touch').style.display = 'block'; $('#hotbar').style.pointerEvents = 'auto';
    const knob = $('#joy').firstElementChild; let jid = null, o = null, lk = null, lx = 0, ly = 0;
    $('#joy').addEventListener('touchstart', e => { const t = e.changedTouches[0]; jid = t.identifier; o = { x: t.clientX, y: t.clientY }; e.preventDefault(); }, { passive: false });
    $('#lookz').addEventListener('touchstart', e => { const t = e.changedTouches[0]; lk = t.identifier; lx = t.clientX; ly = t.clientY; e.preventDefault(); }, { passive: false });
    addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === jid) { joy.x = Math.max(-1, Math.min(1, (t.clientX - o.x) / 50)); joy.y = Math.max(-1, Math.min(1, (t.clientY - o.y) / 50)); knob.style.transform = `translate(${joy.x * 35}px,${joy.y * 35}px)`; }
        else if (t.identifier === lk) { look.x += (t.clientX - lx) * 1.6; look.y += (t.clientY - ly) * 1.6; lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } if (t.identifier === lk) lk = null; } };
    addEventListener('touchend', end); addEventListener('touchcancel', end);
    const tap = (id, fn) => $(id).addEventListener('touchstart', e => { e.preventDefault(); fn(); }, { passive: false });
    tap('#bE', () => { if (ctl && !busy && target) target.go(); });
    tap('#bF', () => { if (ctl && sel === 0) { flOn = !flOn; audio.key(false); } });
    tap('#bS', () => { if (!ctl) skip = true; });
    [...$('#hotbar').children].forEach((e, i) => e.addEventListener('touchstart', ev => { ev.preventDefault(); if (ctl && have(i)) { sel = sel === i ? -1 : i; renderHot(); audio.key(false); } }, { passive: false }));
  }
  const wool2 = mat(0x3b4a3a, .9), jeans2 = mat(0x1c2733, .9);
  function avatar(id) {
    const g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.CapsuleGeometry(.17, .36, 4, 12), wool2, 0, 1.15, 0).scale.z = .65; add(new THREE.SphereGeometry(.11, 16, 12), skin, 0, 1.6, 0);
    add(new THREE.SphereGeometry(.118, 16, 10, 0, 6.3, 0, 1.8), mat(0x2a1c14, .8), 0, 1.62, .015);
    [-1, 1].forEach(s => { add(new THREE.CapsuleGeometry(.075, .62, 4, 8), jeans2, s * .09, .48, 0); add(new THREE.CapsuleGeometry(.05, .4, 4, 8), wool2, s * .22, 1.13, 0); });
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = '#d9e6f2'; c.font = '36px "Courier New"'; c.textAlign = 'center'; c.fillText('Игрок ' + id, 128, 44);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(1, .25, 1); sp.position.y = 2.05; g.add(sp);
    const l2 = new THREE.PointLight(0xfff0d8, 0, 8, 1.6); l2.position.set(0, 1.4, -.3); g.add(l2); g.userData = { l2 }; return g;
  }
  if (net) net.onmsg = m => {
    if (m.t === 'l') { const r = remotes.get(m.id); if (r) { r.g.parent && r.g.parent.remove(r.g); remotes.delete(m.id); } return; }
    if (m.t !== 's') return;
    let r = remotes.get(m.id); if (!r) { r = { g: avatar(m.id) }; r.g.position.set(m.x, 0, m.z); remotes.set(m.id, r); }
    Object.assign(r, { x: m.x, z: m.z, yaw: m.y, w: m.w, f: m.f });
  };

  // --- Сцены ---
  async function wake() {
    lid(1, 12); await sleep(1500);
    await play(1100, k => lid(L(1, .6, ease(k)), L(12, 9, k))); await play(500, k => lid(L(.6, 1, k), 10)); await sleep(400);
    await play(1900, k => lid(L(1, 0, ease(k)), L(10, 2.5, ease(k))));
    hands.visible = true;
    await play(800, k => { const e = ease(k); [hl, hr].forEach(h => pose(h, L(.15, .1, e), L(-.5, -.06, e), L(-.1, -.12, e), L(0, .6, e))); });
    await play(1500, k => [hl, hr].forEach(h => pose(h, .1 + Math.sin(k * 36) * .02, -.06 + Math.sin(k * 30) * .015, -.12, .6)));
    await play(900, k => { const e = ease(k); lid(0, L(2.5, 0, e)); [hl, hr].forEach(h => pose(h, L(.1, .15, e), L(-.06, -.5, e), -.12, L(.6, 0, e))); });
    hands.visible = false; say('Голова тяжёлая…', 2600);
    const p0 = P.pos.clone(), p1 = new THREE.Vector3(-2.6, 1.1, -2.9); audio.creak();
    await play(2300, k => { const e = ease(k); P.pos.lerpVectors(p0, p1, e); P.pitch = L(1.45, -.1, e); });
    await play(1200, k => { P.pitch = L(-.1, -.9, ease(k)); });
    hands.visible = true; audio.thump(.12, 60);
    await play(2000, k => {
      pose(hl, .12, L(-.5, -.3, Math.min(1, k * 3)), -.2 - Math.sin(k * 14) * .03, -.5); pose(hr, .12, L(-.5, -.3, Math.min(1, k * 3)), -.2 + Math.sin(k * 14) * .03, -.5);
      if (k > .5) shoes.forEach(s => s.visible = false); P.pos.x = -2.6 + Math.sin(k * 14) * .01;
    });
    audio.thump(.14, 55); hands.visible = false; await sleep(300);
    const q0 = P.pos.clone(), q1 = new THREE.Vector3(-2.5, 1.6, -2.1), y0 = P.yaw, dy = dAng(y0, -Math.PI / 2);
    await play(1800, k => { const e = ease(k); P.pos.lerpVectors(q0, q1, e); P.pitch = L(-.9, 0, e); P.yaw = y0 + dy * e; });
    skip = false; ctl = true; objective('Цель: умыться в ванной'); say('Нужно умыться.');
  }
  async function mirrorScene() {
    busy = true; ctl = false; document.exitPointerLock();
    const p0 = P.pos.clone(), y0 = P.yaw, q0 = P.pitch, p1 = new THREE.Vector3(4.5, 1.6, -4.55); hl.visible = true;
    await play(1000, k => { const e = ease(k); P.pos.lerpVectors(p0, p1, e); P.yaw = y0 + dAng(y0, 0) * e; P.pitch = L(q0, .05, e); });
    await sleep(900); hands.visible = true;
    await play(2400, k => { const e = Math.min(1, k * 4); [hl, hr].forEach((h, i) => pose(h, .12 + Math.sin(k * 18 + i) * .06, L(-.5, .04, e), -.15, L(0, 1.1, e))); armR.rotation.x = L(0, 2.5, e) + Math.sin(k * 18) * .15; });
    hands.visible = false; armR.rotation.x = 0; await sleep(500);
    mirrorOn = true; audio.thump(.25, 45); audio.tone('sawtooth', 240, 50, 1.4, .1, 600); await sleep(2400); mirrorOn = false; await sleep(400); say('Показалось…', 2500);
    await play(1000, k => { const e = ease(k); P.pos.lerpVectors(p1, p0, e); P.yaw = dAng(0, y0) * e + 0; P.pitch = L(.05, q0, e); });
    P.yaw = y0; done.mirror = true; skip = false; busy = false; ctl = true; objective('Цель: найти в зале пульт от телевизора'); say('Ну, хоть на человека похож.');
  }
  const NEWS = ['Срочное сообщение. Метеослужба подтверждает: зима не закончится.', 'Температура продолжает падать. Учёные называют это бесконечной зимой.',
    'Жителям не рекомендуется покидать дома без крайней необходимости.', 'На улицах замечены дикие звери. Есть сообщения о существах, которых мы не можем объяснить.',
    'Оставайтесь дома. Берегите топливо для генераторов.'];
  async function tvScene() {
    busy = true; ctl = false; document.exitPointerLock();
    const p0 = P.pos.clone(), y0 = P.yaw, q0 = P.pitch, p1 = new THREE.Vector3(10.95, 1.15, -3); hl.visible = false;
    await play(1500, k => { const e = ease(k); P.pos.lerpVectors(p0, p1, e); P.yaw = y0 + dAng(y0, -Math.PI / 2) * e; P.pitch = L(q0, -.05, e); });
    audio.thump(.2, 55); audio.creak(); await sleep(500); hands.visible = true;
    setHeld('remote'); await play(1200, k => pose(hr, .2, L(-.5, -.2, ease(k)), -.3, .35));
    audio.key(false); tvOn = true; audio.hiss(.05); await sleep(300); hands.visible = false; setHeld(null);
    skippable = true;
    for (const l of NEWS) { if (skip) break; const ms = Math.max(4200, l.length * 85); say(l, ms); await wait(ms); }
    skippable = false; $('#sub').style.opacity = 0;
    tvOn = false; tvOff(); tvLight.intensity = 0; audio.hiss(0); audio.thump(.15, 50); await sleep(1200);
    const y1 = P.yaw;
    await play(1500, k => { const e = ease(k); P.pos.lerpVectors(p1, p0, e); P.yaw = y1 + dAng(y1, y0) * e; P.pitch = L(-.05, q0, e); });
    done.tv = true; skip = false; busy = false; ctl = true;
    objective('Цель: заправить генератор. Канистры — в магазине городка'); say('Генератор на последнем топливе. Придётся идти в магазин.');
  }
  let skip = false, skippable = false, out = null, cur = scene, S = solids, drift = 0, snow, genLight;
  let cash = 450, cans = 0, genOn = false, sup = 0; const oSolids = [];
  const wait = ms => new Promise(r => { const t0 = Date.now(), i = setInterval(() => { if (skip || Date.now() - t0 >= ms) { clearInterval(i); r(); } }, 50); });
  const hud = () => objective(`Деньги: ${cash} ₽   Канистры: ${cans}/2   ${cans < 2 ? 'Цель: купить канистры в магазине (на востоке)' : 'Цель: заправить генератор'}`);
  const finish = async txt => {
    const f = $('#fade'); f.style.whiteSpace = 'pre-line'; f.textContent = txt; f.classList.add('on');
    await sleep(3500); f.textContent = txt + '\n\nПродолжение следует. Нажмите любую клавишу, чтобы вернуться в меню.';
    addEventListener('keydown', () => location.reload(), { once: true });
  };
  function buildOut() {
    out = new THREE.Scene(); const OF = 0x16202b;
    out.background = new THREE.Color(OF); out.fog = new THREE.FogExp2(OF, .07); out.add(new THREE.HemisphereLight(0x8aa6c8, 0x20303f, .9));
    const ob = (x0, x1, y0, y1, z0, z1, m, solid = true) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); out.add(o); if (solid) oSolids.push([x0, x1, z0, z1]); return o;
    };
    const glow = (x, y, z, w, h, c = 0xffc070) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, fog: false })); p.position.set(x, y, z); p.rotation.y = Math.PI; out.add(p); };
    const lit = (x, y, z, i, d) => { const l = new THREE.PointLight(0xffb060, i, d, 1.6); l.position.set(x, y, z); out.add(l); return l; };
    const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb4c3d3, roughness: 1 }));
    g.position.set(40, 0, 10); out.add(g);
    const wallM = mat(0x2b2018, .9), snowM = mat(0xdfe8f2, 1);
    ob(-4.2, 15.2, 0, 3, -6.2, .2, wallM); ob(-4.6, 15.6, 3, 3.4, -6.6, .6, snowM, false);
    ob(13.2, 14, 0, 2.1, .2, .3, M.d, false); lit(13.6, 2.4, 1.2, 6, 9);
    [28, 44].forEach(x => { ob(x, x + 10, 0, 3, 6, 13, wallM); ob(x - .4, x + 10.4, 3, 3.4, 5.6, 13.4, snowM, false);
      glow(x + 3, 1.6, 5.98, 1.2, 1); glow(x + 7, 1.6, 5.98, 1.2, 1); lit(x + 5, 1.8, 4.5, 8, 12); });
    ob(62, 76, 0, 3.4, 5, 13, mat(0x3b2a1f, .9)); ob(61.6, 76.4, 3.4, 3.8, 4.6, 13.4, snowM, false);
    glow(69, 1.05, 4.97, 1.4, 2.1, 0xffd080); lit(69, 2, 3, 12, 14);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = '#6a1a16'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#f2e6c8'; x.font = 'bold 72px "Courier New"'; x.textAlign = 'center'; x.fillText('МАГАЗИН', 256, 90);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), fog: false })); sg.position.set(69, 2.9, 4.95); sg.rotation.y = Math.PI; out.add(sg);
    ob(18.5, 19.7, 0, .7, 1.4, 2.1, mat(0x8a1f1a, .5)); ob(18.8, 19.0, .7, 1.1, 1.6, 1.8, dark, false);
    genLight = new THREE.PointLight(0xff5030, 1.2, 6, 1.6); genLight.position.set(19.1, 1, 1.2); out.add(genLight);
    snow = createSnow(14000); snow.setPx(innerHeight * Math.min(devicePixelRatio, 2) * .96); out.add(snow.group);
    ob(8, 22.2, 0, 3, -16.2, -6.2, wallM); ob(7.6, 22.6, 3, 3.4, -16.6, -5.8, snowM, false);
    const ww = watcher(); ww.scale.setScalar(.55); ww.position.set(31, .62, 5.9); ww.rotation.y = Math.PI; out.add(ww); watchers.push({ g: ww, sc: out, bust: true });
  }
  function switchTo(w) {
    cur = w ? out : scene; cur.add(cam); S = w ? oSolids : solids;
    P.pos.set(13.6, 1.6, w ? 1.3 : -.9); P.yaw = w ? Math.PI : 0; P.pitch = 0; lightCam.intensity = w ? 1.4 : .5;
  }
  async function door(w, txt) {
    busy = true; ctl = false; document.exitPointerLock(); audio.creak();
    const f = $('#fade'); f.style.whiteSpace = 'pre-line'; f.textContent = txt; f.classList.add('on'); await sleep(2200);
    if (w && !out) buildOut(); switchTo(w); await sleep(500); f.classList.remove('on'); f.textContent = ''; busy = false; ctl = true; skip = false;
  }
  async function outside() {
    if (!done.tv) return say('Сначала надо узнать, что творится снаружи.');
    await door(1, 'Улица. Ветер сбивает с ног.'); hud(); say('Метель такая, что дальше пары шагов ничего не видно. Магазин — вдоль дороги на восток.', 5000);
  }
  async function enterHome() { await door(0, ''); if (!hw) { hw = watcher(); hw.position.set(14.2, 0, -4.9); scene.add(hw); watchers.push({ g: hw, sc: scene }); audio.thump(.25, 45); } objective(genOn ? 'Дом снова тёплый' : 'Цель: вернуться к генератору с канистрами'); }
  async function radio() {
    busy = true; ctl = false; document.exitPointerLock(); audio.key(false); audio.hiss(.07); await sleep(1500);
    for (const l of ['…приём… кто-нибудь, ответьте…', 'Мы на метеостанции за перевалом. Есть тепло и еда.', 'Идите вдоль троса. Свет их прогоняет — не выходите без фонаря.', 'Берите еду, спички, аптечку. И не оглядывайтесь на окна.']) { say(l, 4200); await wait(4200); }
    audio.hiss(0); done.radio = true; busy = false; ctl = true; skip = false; objective('Припасы: 0/3 (кухня и столовая)');
  }
  function supply(k, msg) {
    done[k] = true; sup++; audio.key(false); say(msg);
    objective(sup >= 3 ? 'Цель: идти к метеостанции (на восток по дороге)' : `Припасы: ${sup}/3`);
    if (sup === 3) { const w = watcher(); w.position.set(21, 0, -8.5); scene.add(w); watchers.push({ g: w, sc: scene }); audio.thump(.25, 45); }
  }
  function buy() {
    if (cash < 150) return say('Не хватает денег.');
    cash -= 150; cans++; renderHot(); audio.key(true); audio.thump(.15, 70); hud(); say(cans < 2 ? 'Одна есть. Нужна ещё одна.' : 'Две канистры. Теперь к генератору.');
  }
  async function refuel() {
    if (cans < 2) return say('Нужно две канистры. Магазин — на востоке, за соседними домами.');
    busy = true; ctl = false; document.exitPointerLock(); cans = 0; renderHot(); if (sel === 2) sel = -1; audio.thump(.2, 60); await sleep(1200); audio.key(false); await sleep(1500);
    genOn = true; audio.engine(true); say('Завёлся. В доме снова будет тепло.', 4000); await sleep(4500);
    busy = false; ctl = true; objective('Цель: включить рацию в столовой'); say('Свет горит. В доме должна быть рация.', 4000);
  }

  // --- Кадр ---
  world.setHook((dt, t) => {
    if (anim) { anim.t += skip ? 9 : dt; const k = Math.min(1, anim.t / anim.dur); anim.fn(k); if (k >= 1) { const r = anim.res; anim = null; r(); } }
    { const a = 1 - Math.pow(.0008, dt), s = .0022 * settings.sens / 50;
      if (ctl) { P.yaw -= look.x * a * s; P.pitch = Math.max(-1.3, Math.min(1.3, P.pitch - look.y * a * s)); } else { look.x = look.y = 0; vel.x = vel.z = 0; }
      look.x *= 1 - a; look.y *= 1 - a; }
    world.renderer.shadowMap.needsUpdate = spot.intensity > 0 || fr++ % 3 === 0;
    for (const r of remotes.values()) {
      const sc = r.w ? out : scene; if (!sc) continue; if (r.g.parent !== sc) sc.add(r.g);
      const k = Math.min(1, dt * 10); r.g.position.x += (r.x - r.g.position.x) * k; r.g.position.z += (r.z - r.g.position.z) * k;
      r.g.rotation.y += dAng(r.g.rotation.y, r.yaw) * k; r.g.userData.l2.intensity = r.f ? 25 : 0;
    }
    if (net && (netT += dt) > .066) { netT = 0; net.send({ t: 's', x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), y: +P.yaw.toFixed(2), w: cur === out ? 1 : 0, f: spot.intensity > 0 ? 1 : 0 }); }
    if (ctl && move(dt)) {
      bobT += dt * (keys.ShiftLeft ? 9 : 6.5); stepT -= dt;
      if (stepT <= 0) { audio.step(); if (Math.random() < .12) audio.creak(); stepT = keys.ShiftLeft ? .33 : .5; }
    }
    body.position.set(P.pos.x, 0, P.pos.z); body.rotation.y = P.yaw;
    if (tvOn) { tvLight.intensity = 3 * (.8 + Math.random() * .4); if ((tvT += dt) > .06) { tvT = 0; drawTV(t); } }
    fire.intensity = 6 * (.8 + Math.random() * .4);
    if (cur === scene && P.pos.x > 8.3 && Math.random() < dt * 6) audio.crackle();
    if ((tick += dt) > 1) { tick = 0; if (cur === scene && P.pos.x > 8.3) audio.tick(); }
    if (P.pos.z < -2.8 && P.pos.x > 3 && P.pos.x < 6 && Math.random() < dt * .5) audio.drip();
    cam.position.copy(P.pos); if (ctl) cam.position.y += Math.sin(bobT) * .025 * settings.bob / 50;
    cam.rotation.set(P.pitch + Math.sin(t * 1.1) * .004 + (cur === out ? (Math.random() - .5) * .007 : 0), P.yaw, 0, 'YXZ');
    lamp.intensity = 9 * (.9 + .1 * Math.sin(t * 17) * Math.sin(t * 5)); bath.intensity = Math.random() < .015 ? 3.5 : 5;
    if (ctl) {
      const held = sel >= 0 && have(sel) ? SLOT[sel] : null; setHeld(held); hl.visible = false; hands.visible = !!held;
      if (held) pose(hr, .22, -.26 + Math.abs(Math.sin(bobT)) * .012 * settings.bob / 50, held === 'can' ? -.34 : -.4, held === 'can' ? .1 : .3);
    }
    spot.intensity = ctl && sel === 0 && flOn ? 80 : 0; cam.getWorldDirection(_f);
    for (const w of watchers) {
      w.g.visible = w.sc === cur && !w.gone; if (!w.g.visible) continue;
      if (!w.bust) w.g.lookAt(cam.position.x, w.g.position.y, cam.position.z);
      _d.set(w.g.position.x, w.g.position.y + (w.bust ? .9 : 1.3), w.g.position.z).sub(cam.position); const dist = _d.length();
      if (spot.intensity && dist < 14 && _d.normalize().dot(_f) > .93) { w.gone = true; w.g.visible = false; audio.thump(.3, 40); audio.tone('sawtooth', 300, 50, .7, .14, 700); say('Исчезло…', 2000); }
    }
    target = null; const hint = $('#hint');
    if (ctl) {
      const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
      for (const th of things) {
        const dx = th.p[0] - P.pos.x, dz = th.p[2] - P.pos.z, d = Math.hypot(dx, dz);
        if ((th.w | 0) === (cur === out ? 1 : 0) && (!th.on || th.on()) && d < th.r && (dx * fx + dz * fz) / d > .55) { target = th; break; }
      }
    }
    hint.textContent = skippable ? 'Enter — пропустить' : target && !busy ? `[E] ${target.label}` : ctl && !isTouch && !document.pointerLockElement ? 'Кликните, чтобы управлять мышью' : '';
    hint.style.opacity = hint.textContent ? 1 : 0;
    if (cur === out) {
      audio.env.wind = 1; drift += 6 * dt; snow.update(t, drift); snow.group.position.set(P.pos.x, 0, P.pos.z + 20);
      P.pos.x = Math.max(-8, Math.min(80, P.pos.x)); P.pos.z = Math.max(-12, Math.min(24, P.pos.z));
      genLight.intensity = genOn ? 5 * (.8 + Math.random() * .4) : 1.2;
    }
    rp.scene = cur; bloom.enabled = settings.bloom > 0 && settings.quality > 0; bloom.strength = settings.bloom / 100;
    if (cam.fov !== settings.fov) { cam.fov = settings.fov; cam.updateProjectionMatrix(); }
    comp.render();
  });
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  lid(1, 12); $('#fade').textContent = ''; $('#hotbar').style.display = 'flex'; renderHot(); clear();
  scene.children.forEach(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
  wake();
}

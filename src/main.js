import '@fontsource/cormorant-sc/600.css';
import './style.css';
import * as THREE from 'three';
import { createScene } from './scene.js';
import { AudioEngine } from './audio.js';
import { initUI } from './ui.js';
import { onChange } from './settings.js';
import { playIntro } from './intro.js';
import { startGame } from './game/game.js';
import { joinRoom } from './net.js';

// Общее состояние среды: ветер читают и снег, и деревья, и звук.
const env = { wind: .4 };
const windAt = t => {
  const base = .35 + .2 * Math.sin(t * .21) + .12 * Math.sin(t * .67 + 1.3);
  const gust = Math.max(0, Math.sin(t * .11) * Math.sin(t * .37 + 2)) ** 2;
  return Math.min(1, base + gust * .6);
};

const canvas = document.getElementById('c');
const world = createScene(canvas, env);
const audio = new AudioEngine(env);
initUI(audio, (clear, net) => startGame({ world, audio, clear, net }), joinRoom);
onChange(s => {
  const st = document.documentElement.style; st.setProperty('--grain', s.grain / 100 * .18); st.setProperty('--vig', Math.min(1, s.vig / 60)); audio.setAmb(s.wind / 70);
  canvas.style.filter = `brightness(${s.brightness / 100})`;
  world.setQuality(s.quality);
});

document.getElementById('gate').addEventListener('click', async e => {
  audio.start();
  if (matchMedia('(pointer:coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {});
  e.currentTarget.classList.add('gone');
  await playIntro(audio, () => { world.reveal(); audio.reveal(); });
  document.getElementById('menu').classList.remove('hidden');
  document.getElementById('foot').classList.remove('hidden');
}, { once: true });

env.onSlam = () => {
  audio.slam(); const m = document.getElementById('menu');
  m.classList.add('shake'); setTimeout(() => m.classList.remove('shake'), 380);
};

// Адаптивное разрешение: держим плавность, снижая/повышая масштаб рендера.
const clock = new THREE.Clock();
let acc = 0, n = 0, scale = 1;
(function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
  env.wind = windAt(t);
  world.update(dt, t);
  audio.update();
  acc += dt;
  if (++n === 90) {
    const avg = acc / 90; acc = n = 0;
    const ns = avg > .026 ? Math.max(.6, scale - .1) : avg < .014 ? Math.min(1, scale + .05) : scale;
    if (ns !== scale) { scale = ns; world.setScale(scale); dispatchEvent(new Event('resize')); }
  }
})();

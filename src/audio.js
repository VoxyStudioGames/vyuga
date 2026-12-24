import { onChange } from './settings.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export class AudioEngine {
  constructor(env) { this.env = env; this.ctx = null; }
  start() {
    const c = this.ctx = new AudioContext();
    this.master = c.createGain(); this.master.connect(c.destination);
    this.amb = c.createGain(); this.amb.gain.value = 0; this.amb.connect(this.master);
    const w = c.createBuffer(1, c.sampleRate * .5, c.sampleRate), wd = w.getChannelData(0);
    for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
    this.wn = w;
    onChange(s => this.master.gain.setTargetAtTime(s.volume / 100 * .9, c.currentTime, .05));
    const b = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    this.buf = b;
    const chain = (type, freq, q) => {
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0; s.start(0, Math.random() * 5);
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(this.amb);
      return { f, g };
    };
    this.body = chain('bandpass', 400, .7);
    this.rumble = chain('lowpass', 120, .5);
    this.whistle = chain('bandpass', 900, 22);
    const hum = c.createOscillator(), hg = c.createGain();
    hum.frequency.value = 50; hg.gain.value = .008; hum.connect(hg).connect(this.amb); hum.start();
    const events = () => {
      Math.random() < .55 ? this.creak() : this.thump(rnd(.05, .12), rnd(45, 70));
      setTimeout(events, rnd(5000, 13000));
    };
    this.events = events;
  }
  update() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, w = this.env.wind;
    this.body.f.frequency.setTargetAtTime(220 + w * 800, t, .15);
    this.body.g.gain.setTargetAtTime(.12 + w * .55, t, .15);
    this.rumble.g.gain.setTargetAtTime(.25 + w * .5, t, .3);
    this.whistle.f.frequency.setTargetAtTime(700 + w * 500, t, .2);
    this.whistle.g.gain.setTargetAtTime(w * w * w * .09, t, .2);
  }
  env_(g, t, a, dur, peak) {
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  }
  tone(type, f0, f1, dur, peak, cutoff = 600) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.type = 'lowpass'; f.frequency.value = cutoff;
    this.env_(g, t, .01, dur, peak);
    o.connect(f).connect(g).connect(this.master); o.start(t); o.stop(t + dur + .05);
  }
  thump(peak, f) { this.tone('sine', f * 1.6, f * .6, .5, peak, 300); }
  creak() { this.tone('sawtooth', rnd(60, 90), rnd(110, 160), rnd(.5, 1.1), .025, 380); }
  setAmb(v) { this.ambLevel = v; if (this.revealed) this.amb.gain.setTargetAtTime(v, this.ctx.currentTime, .2); }
  reveal() { this.revealed = true; this.amb.gain.setTargetAtTime(this.ambLevel ?? 1, this.ctx.currentTime, 1.8); setTimeout(this.events, 4000); }
  key(big) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.wn; f.type = 'bandpass'; f.frequency.value = big ? 1400 : rnd(2200, 3400); f.Q.value = 1.2;
    this.env_(g, t, .002, .08, big ? .9 : rnd(.55, .8));
    s.connect(f).connect(g).connect(this.master); s.start(t, rnd(0, .35), .1);
    this.tone('square', big ? 140 : rnd(170, 230), 60, .09, big ? .35 : .22, 900);
  }
  step() { this.tone('triangle', 110, 55, .12, .18, 300); }
  noise(peak, freq, dur) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.wn; f.type = 'bandpass'; f.frequency.value = freq; this.env_(g, t, .002, dur, peak);
    s.connect(f).connect(g).connect(this.master); s.start(t, rnd(0, .3), dur + .02);
  }
  crackle() { this.noise(rnd(.03, .1), rnd(1500, 4500), rnd(.02, .06)); }
  tick() { this.tone('square', 1800, 1500, .02, .04, 2500); }
  drip() { this.tone('sine', rnd(900, 1300), 400, .12, .05, 2000); }
  hiss(v) {
    if (!this.ctx) return;
    if (!this.hs) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.wn; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = .3; g.gain.value = 0;
      s.connect(f).connect(g).connect(this.master); s.start(); this.hs = g;
    }
    this.hs.gain.setTargetAtTime(v, this.ctx.currentTime, .1);
  }
  engine(on) {
    if (!this.ctx) return;
    if (!this.eng) {
      const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = 42; f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0;
      l.frequency.value = 9; lg.gain.value = 6; l.connect(lg).connect(o.frequency); o.connect(f).connect(g).connect(this.master); o.start(); l.start(); this.eng = g;
    }
    this.eng.gain.setTargetAtTime(on ? .12 : 0, this.ctx.currentTime, .8);
  }
  slam() { this.thump(.7, 42); this.noise(.3, 2800, .3); this.tone('square', 90, 38, .35, .2, 300); }
  hover() { this.tone('sine', 120, 85, .14, .08, 350); }
  click() { this.thump(.28, 70); this.tone('triangle', 200, 90, .2, .05, 500); }
}

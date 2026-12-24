const KEY = 'vyuga.settings';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
export const settings = { volume: 70, sens: 50, brightness: 100, quality: 2, fov: 70, bob: 50, grain: 50, vig: 60, bloom: 50, wind: 70, ...saved };
const subs = [];
export function onChange(fn) { subs.push(fn); fn(settings); }
export function set(k, v) {
  settings[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  subs.forEach(fn => fn(settings));
}

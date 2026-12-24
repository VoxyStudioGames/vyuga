import { settings, set } from './settings.js';
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const QUALITY = ['Низкое', 'Среднее', 'Высокое'];

export function initUI(audio, onStart, onMulti) {
  const menu = $('#menu'), fade = $('#fade');
  const screens = [menu, $('#settings'), $('#info'), $('#mp')];
  const show = el => screens.forEach(s => s.classList.toggle('hidden', s !== el));
  const info = (title, text) => { $('#info h2').textContent = title; $('#info p').textContent = text; show($('#info')); };
  const blackout = async (text, ms) => {
    fade.textContent = text; fade.classList.add('on'); await sleep(ms);
    return () => { fade.classList.remove('on'); };
  };
  const acts = {
    back: () => show(menu),
    settings: () => show($('#settings')),
    load: () => info('Загрузка', 'Сохранений нет. Начните новую игру — метель только набирает силу.'),
    multi: () => show($('#mp')),
    new: async () => {
      show(null); $('#foot').classList.add('hidden');
      onStart(await blackout('Дверь за вами закрывается…', 3200));
    },
    quit: async () => {
      show(null); const clear = await blackout('Ветер стихает. Вы уходите в темноту.', 3200);
      window.close(); clear();
      info('Выход', 'Вкладку закрывает сам игрок. В десктопной сборке здесь будет app.quit().');
    },
  };
  $('#mpgo').addEventListener('click', async () => {
    audio.click(); const st = $('#mpst'); st.textContent = 'Подключение…';
    try {
      const net = await onMulti($('#room').value.trim() || 'main');
      show(null); $('#foot').classList.add('hidden'); onStart(await blackout('Вы входите в метель не одни…', 2800), net);
    } catch (e) { st.textContent = e.message; }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    audio.click(); acts[b.dataset.act]?.();
  });
  document.addEventListener('mouseover', e => { if (e.target.matches('button')) audio.hover(); });

  document.querySelectorAll('input[data-k]').forEach(inp => {
    const k = inp.dataset.k, out = inp.nextElementSibling;
    const paint = () => out.textContent = k === 'quality' ? QUALITY[settings[k]] : settings[k] + (k === 'brightness' ? '%' : k === 'fov' ? '°' : '');
    inp.value = settings[k]; paint();
    inp.addEventListener('input', () => { set(k, +inp.value); paint(); });
  });
}

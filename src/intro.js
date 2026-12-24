const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function playIntro(audio, onReveal) {
  const el = document.getElementById('intro'), tx = document.getElementById('typed');
  el.classList.add('on');
  const type = async (text, cls, speed) => {
    tx.className = cls; tx.textContent = '';
    for (const ch of text) {
      tx.textContent += ch; audio.key(ch === ' ');
      tx.style.transform = `translate(${(Math.random() - .5) * 5}px,${(Math.random() - .5) * 4}px)`;
      await sleep((ch === ' ' ? 1.6 : 1) * speed + Math.random() * speed * .9);
    }
    tx.style.transform = '';
  };
  await sleep(1000);
  await type('VOX Studio', 'mono', 150); await sleep(1600); tx.textContent = ''; await sleep(800);
  await type('1956', 'mono', 260); await sleep(1800); tx.textContent = ''; await sleep(1000);
  await type('ВЬЮГА', 'title', 340); await sleep(1600);
  el.classList.add('out'); onReveal();
  await sleep(2600);
}

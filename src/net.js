// Клиент мультиплеера: подключение к серверу комнат (server/server.js, порт 8080).
export function joinRoom(room) {
  return new Promise((resolve, reject) => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    // В режиме разработки (порт 5173) сервер на :8080, иначе игра и сервер на одном адресе (в т.ч. через туннель).
    const host = location.port === '5173' ? `${location.hostname}:8080` : location.host;
    const ws = new WebSocket(`${proto}://${host}`);
    const conn = { id: 0, onmsg: null, send: o => ws.readyState === 1 && ws.send(JSON.stringify(o)), close: () => ws.close() };
    const timer = setTimeout(() => { ws.close(); reject(new Error('Сервер не отвечает. Запущен ли npm run server?')); }, 4000);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room }));
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'hi') { clearTimeout(timer); conn.id = m.id; resolve(conn); } else conn.onmsg && conn.onmsg(m);
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error('Нет связи с сервером. Запустите npm run server.')); };
    ws.onclose = () => { clearTimeout(timer); };
  });
}

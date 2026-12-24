// Один сервер: раздаёт собранную игру (dist/) и принимает игроков по WebSocket на том же порту.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const PORT = +process.env.PORT || 8080, MAX = 6;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^([/\\]*\.\.[/\\])+/, '');
  let f = path.join(root, rel === path.sep || rel === '.' ? 'index.html' : rel);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) return fs.readFile(path.join(root, 'index.html'), (e2, d2) => {
      if (e2) { res.writeHead(404); return res.end('Сначала выполните: npm run build'); }
      res.writeHead(200, { 'Content-Type': types['.html'] }); res.end(d2);
    });
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d);
  });
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });
const rooms = new Map(); let nid = 1;
const relay = (ws, m) => rooms.get(ws.room)?.forEach(c => { if (c !== ws && c.readyState === 1) c.send(JSON.stringify(m)); });
wss.on('connection', ws => {
  ws.id = nid++;
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (m.t === 'join' && !ws.room) {
      const room = String(m.room || 'main').slice(0, 16), set = rooms.get(room) ?? new Set();
      if (set.size >= MAX) { ws.close(); return; }
      rooms.set(room, set); ws.room = room; set.add(ws);
      ws.send(JSON.stringify({ t: 'hi', id: ws.id, peers: [...set].filter(c => c !== ws).map(c => c.id) }));
    } else if (ws.room && m.t === 's') relay(ws, { ...m, id: ws.id });
  });
  ws.on('close', () => { const s = rooms.get(ws.room); if (!s) return; s.delete(ws); relay(ws, { t: 'l', id: ws.id }); if (!s.size) rooms.delete(ws.room); });
});
server.listen(PORT, '0.0.0.0', () => console.log(`ВЬЮГА: игра и мультиплеер на http://localhost:${PORT}`));

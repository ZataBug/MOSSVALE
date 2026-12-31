import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import connect from 'connect';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 3000);
const app = connect();
const httpServer = createServer(app);
const rooms = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

if (process.env.NODE_ENV === 'production') {
  const root = resolve('dist');
  app.use((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    const safePath = normalize(pathname).replace(/^([/\\]|\.\.(?:[/\\]|$))+/, '');
    let file = join(root, safePath || 'index.html');
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
      file = join(root, 'index.html');
    }
    res.setHeader('Content-Type', MIME[extname(file)] || 'application/octet-stream');
    createReadStream(file).pipe(res);
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    configFile: './vite.config.js',
    server: { middlewareMode: true, hmr: { server: httpServer } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
  httpServer.on('close', () => vite.close());
}

const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: 16 * 1024 });

function safeText(value, maxLength, fallback = '') {
  return String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength) || fallback;
}

function send(socket, data) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}

function broadcast(room, data, except = null) {
  for (const client of room.clients) {
    if (client !== except) send(client, data);
  }
}

function getRoom(name) {
  if (!rooms.has(name)) rooms.set(name, { clients: new Set(), players: new Map(), blocks: new Map() });
  return rooms.get(name);
}

function clampNumber(value, min, max, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

wss.on('connection', (socket) => {
  socket.id = randomUUID();
  socket.roomName = null;
  socket.player = null;

  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;

    if (message.type === 'join' && !socket.roomName) {
      const roomName = safeText(message.room, 24, 'greenhollow').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'greenhollow';
      const name = safeText(message.name, 18, 'Player');
      const room = getRoom(roomName);
      socket.roomName = roomName;
      socket.player = {
        id: socket.id,
        name,
        position: {
          x: clampNumber(message.position?.x, -128, 128, 0),
          y: clampNumber(message.position?.y, -8, 128, 12),
          z: clampNumber(message.position?.z, -128, 128, 0),
        },
        yaw: 0,
      };
      room.clients.add(socket);
      room.players.set(socket.id, socket.player);
      send(socket, {
        type: 'welcome',
        id: socket.id,
        players: [...room.players.values()].filter((player) => player.id !== socket.id),
        blocks: [...room.blocks.entries()].map(([key, id]) => [...key.split(',').map(Number), id]),
      });
      broadcast(room, { type: 'playerJoin', player: socket.player }, socket);
      return;
    }

    if (!socket.roomName || !socket.player) return;
    const room = rooms.get(socket.roomName);
    if (!room) return;

    if (message.type === 'move') {
      socket.player.position = {
        x: clampNumber(message.position?.x, -128, 128, socket.player.position.x),
        y: clampNumber(message.position?.y, -8, 128, socket.player.position.y),
        z: clampNumber(message.position?.z, -128, 128, socket.player.position.z),
      };
      socket.player.yaw = clampNumber(message.yaw, -1000, 1000, 0);
      broadcast(room, {
        type: 'playerMove',
        id: socket.id,
        position: socket.player.position,
        yaw: socket.player.yaw,
      }, socket);
      return;
    }

    if (message.type === 'block') {
      const x = Math.trunc(clampNumber(message.x, -128, 128, 0));
      const y = Math.trunc(clampNumber(message.y, -8, 128, 0));
      const z = Math.trunc(clampNumber(message.z, -128, 128, 0));
      const id = Math.trunc(clampNumber(message.id, 0, 7, 0));
      room.blocks.set(`${x},${y},${z}`, id);
      broadcast(room, { type: 'block', x, y, z, id }, socket);
      return;
    }

    if (message.type === 'chat') {
      const text = safeText(message.text, 180);
      if (!text) return;
      broadcast(room, { type: 'chat', name: socket.player.name, text, time: Date.now() });
    }
  });

  socket.on('close', () => {
    if (!socket.roomName) return;
    const room = rooms.get(socket.roomName);
    if (!room) return;
    room.clients.delete(socket);
    room.players.delete(socket.id);
    broadcast(room, { type: 'playerLeave', id: socket.id });
    if (room.clients.size === 0 && room.blocks.size === 0) rooms.delete(socket.roomName);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Mossvale is running on port ${PORT}`);
  console.log(`WebSocket endpoint: ws://0.0.0.0:${PORT}/ws`);
});

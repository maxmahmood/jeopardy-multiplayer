import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SimpleWSServer } from './ws-server.mjs';
import { RoomManager } from './room-manager.mjs';
import { getDailyDropClues } from '../shared/trivia-pack.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SHARED_DIR = path.join(ROOT_DIR, 'shared');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

export function createJeopardyServer() {
  const roomManager = new RoomManager();

  const httpServer = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // REST API Endpoints
    if (pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, rooms: roomManager.rooms.size, uptimeSec: Math.round(process.uptime()) }));
      return;
    }

    if (pathname === '/api/daily-drop') {
      const dateStr = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(getDailyDropClues(dateStr)));
      return;
    }

    // Serve /shared/*.mjs directly to browser for shared constants & offline/local mode
    let targetFile;
    if (pathname.startsWith('/shared/')) {
      const rel = pathname.replace(/^\/shared\//, '');
      targetFile = path.resolve(SHARED_DIR, rel);
      if (!targetFile.startsWith(SHARED_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
    } else {
      const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      targetFile = path.resolve(PUBLIC_DIR, rel);
      if (!targetFile.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
    }

    fs.readFile(targetFile, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(targetFile).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(content);
    });
  });

  const wsServer = new SimpleWSServer(httpServer, { path: '/ws' });
  wsServer.on('connection', (conn) => roomManager.handleConnection(conn));

  return { httpServer, wsServer, roomManager };
}

// Start server when run directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const PORT = Number(process.env.PORT || 3000);
  const { httpServer } = createJeopardyServer();
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`\n⚡ Jeopardy Multiplayer Studio running at http://localhost:${PORT}`);
    console.log(`   Share your local Wi-Fi IP (e.g. http://<your-mac-ip>:${PORT}) for phones to join with a 4-letter Room Code!\n`);
  });
}

// serve.ts — EMBERROOT R3 local playtest server.
//
// Serves the game/ directory on http://127.0.0.1:8080/ with no network
// access of its own: only files under game/, only safe content types.
// Run: node serve.ts   (from the repository root)
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';

const ROOT = resolve(import.meta.dirname, 'game');
const PORT = 8080;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const path = resolve(ROOT, rel);
  if (!path.startsWith(ROOT) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  const type = TYPES[extname(path).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type });
  res.end(readFileSync(path));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`serve.ts: http://127.0.0.1:${PORT}/ serving ${ROOT}`);
});

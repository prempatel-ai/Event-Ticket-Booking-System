import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DESIGN_DIR = path.join(ROOT_DIR, 'UI', 'admin');
const FONTS_DIR = path.join(ROOT_DIR, 'frontend', 'node_modules', '@fontsource', 'inter', 'files');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

const PORT = Number(process.env.PARITY_REF_PORT || 5174);

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/health') {
    res.writeHead(200);
    return res.end('ok');
  }
  const baseDir = urlPath.startsWith('/__fonts__/') ? FONTS_DIR : DESIGN_DIR;
  const relPath = urlPath.startsWith('/__fonts__/')
    ? urlPath.replace('/__fonts__/', '')
    : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(baseDir, relPath);
  if (
    !fullPath.startsWith(baseDir) ||
    !fs.existsSync(fullPath) ||
    fs.statSync(fullPath).isDirectory()
  ) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(fullPath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, '127.0.0.1');

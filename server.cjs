const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, 'dist');
const port = Number(process.env.PORT || 3000);
const host = '0.0.0.0';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': status === 200 ? 'no-cache' : 'no-store' });
  res.end(body);
}

function safeJoin(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '');
  const filePath = path.join(root, cleanPath || 'index.html');
  return filePath.startsWith(root) ? filePath : path.join(root, 'index.html');
}

const server = http.createServer((req, res) => {
  if (!req.url || req.method !== 'GET') return send(res, 405, 'method not allowed');
  if (req.url.startsWith('/api/health')) return send(res, 200, 'ok\n');

  let filePath = safeJoin(req.url);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(root, 'index.html');
  }

  fs.readFile(filePath, (error, data) => {
    if (error) return send(res, 404, 'not found');
    send(res, 200, data, types[path.extname(filePath)] || 'application/octet-stream');
  });
});

server.listen(port, host, () => {
  console.log(`GoalFlow static preview running at http://127.0.0.1:${port}`);
});

/* Local preview only; the deployed website needs no Node.js server. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Use a port from 1 to 65535.');
const types = { '.bin': 'application/octet-stream', '.yml': 'application/yaml; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const server = http.createServer((request, response) => {
  let file;
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const asset = pathname === '/avatar' ? '/assets/images/portrait-512.png' : pathname;
    file = path.resolve(root, `.${asset === '/' ? '/index.html' : asset}`);
    if (!file.startsWith(root + path.sep) || pathname.split(/[\\/]/).some(part => part.startsWith('.')) || !types[path.extname(file)]) throw new Error('Not a public asset.');
  } catch {
    response.writeHead(404).end('Not found');
    return;
  }
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { response.writeHead(404).end('Not found'); return; }
    response.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Cache-Control': 'no-store',
      ...(file === path.join(root, 'assets/images/portrait-512.png') ? { 'Access-Control-Allow-Origin': '*' } : {}) });
    if (request.method === 'HEAD') { response.end(); return; }
    const stream = fs.createReadStream(file);
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  });
});
server.on('error', error => { console.error(`Preview failed: ${error.message}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}/ (Ctrl+C to stop)`));

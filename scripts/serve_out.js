// Serves the static export in out/ with GitHub Pages-style clean URLs (/ar -> ar.html).
// `next start` does not work with output: "export". Usage: npm start [-- -p 3000 --base /repo-name]
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'out');
const flag = process.argv.indexOf('-p');
const PORT = Number(flag > 0 ? process.argv[flag + 1] : process.env.PORT) || 3000;
const baseFlag = process.argv.indexOf('--base');
const BASE = baseFlag > 0 ? process.argv[baseFlag + 1] : '';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.pdf': 'application/pdf',
};
const isFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();

http
  .createServer((req, res) => {
    let url;
    try { url = decodeURIComponent(req.url.split('?')[0]).replace(/\/+$/, ''); } catch { url = '/404'; }
    if (BASE && url.startsWith(BASE)) url = url.slice(BASE.length);
    const base = path.join(ROOT, url);
    const inside = base === ROOT || base.startsWith(ROOT + path.sep);
    const hit = inside && [base, `${base}.html`, path.join(base, 'index.html')].find(isFile);
    const file = hit || path.join(ROOT, '404.html');
    res.writeHead(hit ? 200 : 404, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).on('error', () => res.end()).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Serving out/ at http://localhost:${PORT}`));

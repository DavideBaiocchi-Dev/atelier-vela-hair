/**
 * Anteprima in locale: fa la build, apre il sito su http://localhost:8080
 * e rifà la build da solo quando modifichi un file in src/ o la configurazione.
 *
 * Uso:  npm run dev
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { build } = require('./build');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8080;
const TIPI = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.xml': 'application/xml',
  '.txt': 'text/plain', '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let file = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': TIPI['.html'] }); return res.end(fs.readFileSync(path.join(DIST, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TIPI[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  return fs.createReadStream(file).pipe(res);
}).listen(PORT, async () => {
  await build();
  console.log(`\nAnteprima: http://localhost:${PORT}  (Ctrl+C per fermare)\n`);
});

let timer;
const ricostruisci = () => { clearTimeout(timer); timer = setTimeout(() => build().catch((e) => console.error(e.message)), 200); };
fs.watch(path.join(ROOT, 'src'), { recursive: true }, ricostruisci);
fs.watch(path.join(ROOT, 'sito.config.json'), ricostruisci);
fs.watch(path.join(ROOT, 'dati'), ricostruisci);

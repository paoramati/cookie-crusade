// Local dev server with live reload. Run: node dev.js   then open http://localhost:5173
// Save index.html and the page reloads by itself. Code errors show in a red box on the page
// and in this terminal. Nothing to install, just Node.
const http = require('http'), fs = require('fs'), path = require('path');
const check = require('./check');
const dir = __dirname, port = 5173;
const clients = new Set();
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

const inject = `<script>(()=>{
const box=document.createElement('pre');
box.style.cssText='position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;margin:0;padding:10px 14px;border-radius:10px;background:#b3261e;color:#fff;font:14px/1.4 monospace;white-space:pre-wrap;display:none;max-height:40vh;overflow:auto';
document.addEventListener('DOMContentLoaded',()=>document.body.append(box));
const show=m=>{box.textContent='Error: '+m;box.style.display='block'};
addEventListener('error',e=>show(e.message+(e.lineno?'  (line '+e.lineno+')':'')));
addEventListener('unhandledrejection',e=>show(String(e.reason)));
new EventSource('/__reload').onmessage=()=>location.reload();
})()</script>`;

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 500\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const file = path.join(dir, url === '/' ? 'index.html' : url);
  if (!file.startsWith(dir + path.sep) || file.includes(path.sep + '.git' + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const type = types[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(path.extname(file) === '.html' ? buf.toString().replace('</body>', inject + '</body>') : buf);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`Cookie Crusade dev server: http://localhost:${port}\nSave index.html to reload. Ctrl+C to stop.`);
});

let timer;
fs.watch(dir, { recursive: true }, (_, name) => {
  if (!name || name.startsWith('.git')) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    const err = check(path.join(dir, 'index.html'));
    console.log(err ? `[${new Date().toLocaleTimeString()}] Problem on line ${err.line || '?'}: ${err.message}` : `[${new Date().toLocaleTimeString()}] Reloaded, no syntax errors`);
    for (const c of clients) c.write('data: reload\n\n');
  }, 120);
});

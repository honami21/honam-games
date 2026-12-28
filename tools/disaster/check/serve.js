// 저장소 폴더를 그대로 보여 주는 작은 서버(내 컴퓨터에서만 열리는 시험용).
// 쓰는 법: node tools/disaster/check/serve.js [폴더] [포트]     기본: 저장소 폴더, 8377
//   http://localhost:8377/disaster/          게임 열기 (?oldbody 를 붙이면 예전 각진 모형)
//   http://localhost:8377/try                 상점의 모든 아이템과 춤을 가진 시험용 저장으로 새 몸 열기 (/try?old 는 지금 캐릭터로)
//                                             (이 주소 localhost 의 저장만 바꾼다. 진짜 사이트의 코인과 아이템과는 상관없다)
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..')), PORT = +(process.argv[3] || 8377);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
// 사이트처럼 글자로 된 파일은 눌러서 보낸다(그림과 .glb 는 그대로). 한 번 누른 것은 파일이 바뀔 때까지 다시 쓴다
const GZ = new Map(), TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.webmanifest']);
const pack = (f, buf) => { const k = f + buf.length + fs.statSync(f).mtimeMs; if (!GZ.has(f) || GZ.get(f).k !== k) GZ.set(f, { k, d: zlib.gzipSync(buf, { level: 6 }) }); return GZ.get(f).d; };
// 상점 목록은 game.js 에서 그때그때 읽는다(아이템이 늘어도 고칠 것이 없다)
const items = () => { const g = fs.readFileSync(path.join(ROOT, 'disaster', 'game.js'), 'utf8').replace(/\r/g, ''), a = 'const SHOP = ', i = g.indexOf(a), S = new Function('return ' + g.slice(i + a.length, g.indexOf('\n};', i) + 2))(); return Object.keys(S).flatMap(c => Object.keys(S[c]).map(id => c + ':' + id)); };
const TRY = old => `<!doctype html><meta charset="utf-8"><title>새 몸 시험</title><script>
var s; try { s = JSON.parse(localStorage.getItem('disaster-save')); } catch (e) {}
if (!s || typeof s !== 'object') s = {};
if (!Array.isArray(s.own)) s.own = [];
${JSON.stringify(items())}.forEach(function (k) { if (s.own.indexOf(k) < 0) s.own.push(k); });
localStorage.setItem('disaster-save', JSON.stringify(s));
location.replace('/disaster/${old ? '?oldbody' : ''}');
</script>`;
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/try') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(TRY(/[?&]old\b/.test(req.url))); }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('not found'); }
    const ext = path.extname(f).toLowerCase(), H = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (TEXT.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { buf = pack(f, buf); H['Content-Encoding'] = 'gzip'; H.Vary = 'Accept-Encoding'; }
    H['Content-Length'] = buf.length; res.writeHead(200, H); res.end(buf);
  });
}).listen(PORT, '127.0.0.1', () => console.log('serving ' + ROOT + ' at http://localhost:' + PORT));

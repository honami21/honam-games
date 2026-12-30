// 전투 효과를 시간 순서로 늘어놓고 찍는다: node fx.js <저장소> <그림.png> [땅 색=#e8f1fb] [볼 것=pulse,rail,...]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, bg = '#e8f1fb', only = 'pulse,rail,arc,aa,bolt,ice,kill0,kill1,kill2,place,up,leak'] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const PAGE = `<!doctype html><body style="margin:0"><script type="module">
import * as THREE from './three.module.min.js'; import * as B from './blend.js'; import { makeFx } from './fx.js';
const E = ${JSON.stringify(only.split(','))}, t = [.03, .09, .16, .26, .40, .62], CW = 270, CH = 170, W = CW * t.length, H = CH * E.length, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement); r.setScissorTest(true); r.autoClear = false;
await B.loadPack('units'); const m = B.get('fx_missile').children[0], K = { pulse: 0xffb81f, rail: 0xff5a4a, arc: 0xa06bff, aa: 0x5fcf6a, bolt: 0xffe23d, ice: 0x62dcff };
E.forEach((e, j) => {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('${bg}'); sc.add(new THREE.HemisphereLight(0xffffff, 0x8296c8, 1.8)); const s = new THREE.DirectionalLight(0xfff0d6, 2); s.position.set(-10, 34, 24); sc.add(s); const fx = makeFx(m.geometry, m.material); sc.add(fx.root); const cam = new THREE.PerspectiveCamera(28, CW / CH, 1, 200), k = e.replace(/\\d/, ''), big = e === 'kill2' ? 1.9 : 1; cam.position.set(0, 15 * big, 11 * big); cam.lookAt(0, .6, 0);
  const a = [-3.4, 1.9, .6], b = [2.6, e === 'aa' ? 3.2 : .85, -.4]; if (K[k]) { const sh = B.ship(e === 'aa' ? 'F' : 'N', {}); sh.position.set(b[0], 0, b[2]); sc.add(sh); fx.shot(k, e.endsWith('2') ? 'b' : 'a', a, b, K[k], k === 'bolt' ? [b, [4, .8, 1.6], [1.6, .8, 2.4]] : null); } else if (k === 'kill') fx.kill(0, e === 'kill2' ? 1.8 : .85, 0, e === 'kill1' ? 0xff8a3d : e === 'kill2' ? 0x7a5ce0 : 0xe5533f, +e.slice(-1)); else fx[k](k === 'leak' ? 1.5 : 0, 0, '#d3e2f4');
  let now = 0; t.forEach((q, i) => { while (now < q * (e === 'kill2' ? 2 : 1) - 1e-6) { fx.update(1 / 100); now += 1 / 100; } r.setViewport(i * CW, H - (j + 1) * CH, CW, CH); r.setScissor(i * CW, H - (j + 1) * CH, CW - 2, CH - 2); r.clear(); r.render(sc, cam); });
}); window.done = 1;
</script>`;
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/defense/__f.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); } fs.readFile(path.join(root, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await br.newContext({ viewport: { width: 1620, height: 170 * only.split(',').length } })).newPage(); pg.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; }); pg.on('console', m => /error|warn/.test(m.type()) && !/GPU stall|GL Driver|404/.test(m.text()) && console.log(m.text().slice(0, 500)));
  await pg.goto('http://localhost:' + srv.address().port + '/defense/__f.html'); await pg.waitForFunction(() => window.done, null, { timeout: 40000 }); await pg.screenshot({ path: out }); await br.close(); srv.close();
})();

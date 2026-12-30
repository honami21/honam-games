// 블렌더 모형으로 아이콘을 찍는다: node icons.js <저장소> <받을 폴더> [포탑 단계=3]
//  포탑 7개(icon-<k>.png), 비행선 14개(icon-enemy-<k>.png): 128x128, 배경 투명. sheet.png 는 게임 화면 크기로 한눈에 보는 판
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, lv = '3'] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const PAGE = `<!doctype html><body style="margin:0;background:#1d2b4d"><script type="module">
import * as THREE from './three.module.min.js'; import * as B from './blend.js';
const N = 128, SS = 4, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(N * SS, N * SS); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
await B.loadPack('units'); B.setSkirt('ice'); const SK = [{}], res = {};
function shoot(g, yaw, pitch) {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xf2f6ff, 0x93a3d2, 2.0)); const sun = new THREE.DirectionalLight(0xfff2dc, 2.5); sun.position.set(-6, 9, 8); sc.add(sun); const rim = new THREE.DirectionalLight(0xbfe0ff, 1.1); rim.position.set(7, 5, -6); sc.add(rim); sc.add(g); g.rotation.y = yaw; g.updateMatrixWorld(true);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02; const c = sun.shadow.camera; c.left = c.bottom = -5; c.right = c.top = 5; c.near = 1; c.far = 40; c.updateProjectionMatrix();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100); cam.position.set(0, Math.sin(pitch) * 30, Math.cos(pitch) * 30); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
  const v = new THREE.Vector3(), lo = [9e9, 9e9], hi = [-9e9, -9e9]; g.traverse(m => { if (!m.isMesh || !m.visible) return; if (!m.material.isMeshBasicMaterial && !m.material.isShaderMaterial) m.castShadow = m.receiveShadow = true; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); lo[0] = Math.min(lo[0], v.x); lo[1] = Math.min(lo[1], v.y); hi[0] = Math.max(hi[0], v.x); hi[1] = Math.max(hi[1], v.y); } });
  const s = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 * 1.03, x = (lo[0] + hi[0]) / 2, y = (lo[1] + hi[1]) / 2; cam.left = x - s; cam.right = x + s; cam.top = y + s; cam.bottom = y - s; cam.updateProjectionMatrix(); r.render(sc, cam);
  const a = document.createElement('canvas'); a.width = a.height = N; const q = a.getContext('2d'); q.imageSmoothingQuality = 'high'; let src = r.domElement, n = N * SS; while (n > N) { const h = document.createElement('canvas'); h.width = h.height = n / 2; const z = h.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(src, 0, 0, n / 2, n / 2); src = h; n /= 2; } q.drawImage(src, 0, 0); return a;
}
const put = (n, a) => { res[n] = a.toDataURL('image/png'); for (const s of [128, 44, 30]) { const i = new Image(); i.src = res[n]; i.width = s; i.style.margin = '4px'; document.getElementById(s === 128 ? 'big' : 'small').append(i); } };
document.body.insertAdjacentHTML('beforeend', '<div id="big" style="width:1180px"></div><div id="small" style="width:1180px"></div>');
for (const k of Object.keys(B.TOWERS)) { const g = B.tower(k, +${JSON.stringify(lv)}, 'a', 1, B.towerLook(k, 0, SK), 0); g.userData.head.rotation.y = /bolt|sup/.test(k) ? -.5 : .15; put('icon-' + k, shoot(g, .5, .42)); }
for (const k of Object.keys(B.SHIPS)) { const g = B.ship(k); put('icon-enemy-' + k.toLowerCase(), shoot(g, .62, .62)); }
window.done = res;
</script>`;
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/defense/__i.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); } fs.readFile(path.join(root, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await br.newContext({ viewport: { width: 1200, height: 640 } })).newPage(); pg.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; });
  await pg.goto('http://localhost:' + srv.address().port + '/defense/__i.html'); await pg.waitForFunction(() => window.done, null, { timeout: 50000 }); const res = await pg.evaluate(() => window.done); fs.mkdirSync(out, { recursive: true });
  for (const n in res) fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(res[n].split(',')[1], 'base64')); await pg.screenshot({ path: path.join(out, 'sheet.png') }); console.log(Object.keys(res).length + '장'); await br.close(); srv.close();
})();

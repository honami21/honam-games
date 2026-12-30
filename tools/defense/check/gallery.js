// 모형을 한 장에 늘어놓고 찍는다: node gallery.js <저장소> <그림.png> <보기> [맵=ice] [외형=0] [너비x높이]
//  보기: towers(포탑 전부) | tower:pulse(한 종류 크게) | ships(비행선 전부) | ship:N,B | set:grass(그 묶음의 모형 전부, 땅 빼고) | names:a,b,c
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, view, map = 'ice', skin = '0', size = '1600x900'] = process.argv.slice(2), [W, H] = size.split('x').map(Number), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const PAGE = `<!doctype html><body style="margin:0"><script type="module">
import * as THREE from './three.module.min.js'; import * as B from './blend.js';
const Q = ${JSON.stringify({ view, map, skin: +skin, W, H })}, SK = [{},{d:50},{d:310},{d:150},{d:200,light:1.3},{fix:45}];
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(Q.W, Q.H); document.body.appendChild(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(), BG = { ice: 0xdfeaf6, grass: 0x8ccf6c, river: 0x84c678, desert: 0xefd79c, space: 0x6d72a0 }; sc.background = new THREE.Color(BG[Q.map]);
sc.add(new THREE.HemisphereLight(0xe2eeff, 0x8296c8, 1.75)); const sun = new THREE.DirectionalLight(0xfff0d6, 2.15); sc.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
const items = [], [k, a] = Q.view.split(':'); await B.loadPack('units'); if (k === 'set') await B.loadPack(a); if (k === 'names') for (const p of Q.map.split('+')) await B.loadPack(p).catch(() => 0); B.setSkirt(Q.map);
const lvs = [[1, 'a'], [2, 'a'], [3, 'a'], [4, 'a'], [5, 'a'], [3, 'b'], [4, 'b'], [5, 'b']]; let cols = 8, gap = 2.9;
if (k === 'towers' || k === 'tower') for (const t of a ? a.split(',') : Object.keys(B.TOWERS)) lvs.forEach(([l, b]) => { const nw = 'aa bolt sup'.includes(t); items.push(nw && (l > 3 || b === 'b') ? null : B.tower(t, l, b, 1, B.towerLook(t, Q.skin, SK), 0)); });
if (k === 'ships' || k === 'ship') { cols = a ? Math.min(4, a.split(',').length) : 7; gap = +(new URLSearchParams(location.search).get('gap') || 4.4); for (const t of a ? a.split(',') : Object.keys(B.SHIPS)) items.push(B.ship(t)); }
if (k === 'set' || k === 'names') { gap = +(new URLSearchParams(location.search).get('gap') || 4); const L = k === 'set' ? B.names(a).filter(n => !/ground|road|water/.test(n)) : a.split(','); cols = Math.ceil(Math.sqrt(L.length * 1.7)); for (const n of L) { const g = new THREE.Group(); g.add(B.get(n, null, 1, 'matte')); items.push(g); } }
const rows = Math.ceil(items.length / cols), G = new THREE.Group(); sc.add(G); let rowH = gap;
items.forEach((g, i) => { if (!g) return; g.position.x = (i % cols - (cols - 1) / 2) * gap; g.position.z = (Math.floor(i / cols) - (rows - 1) / 2) * rowH * 1.25; if (k[0] === 't') g.userData.head.rotation.y = /bolt|sup/.test(g.userData.k) ? 0 : .5; else if (k[0] === 's' && k !== 'set') g.rotation.y = .6; G.add(g); });
G.traverse(m => { if (m.isMesh && !m.material.isMeshBasicMaterial) m.castShadow = m.receiveShadow = true; });
const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: BG[Q.map] })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl);
const w = cols * gap, h = rows * rowH * 1.25, R = Math.max(w, h); sun.position.set(-10, 34, 24); const c = sun.shadow.camera; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 120; c.updateProjectionMatrix();
const cam = new THREE.PerspectiveCamera(24, Q.W / Q.H, 1, 600), pitch = .82; let d = 8; const v = new THREE.Vector3();
for (; d < 400; d += 1) { cam.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d); cam.lookAt(0, .6, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); if ([[-w / 2, 0, h / 2], [w / 2, 0, h / 2], [-w / 2, 2.4, -h / 2], [w / 2, 2.4, -h / 2]].every(p => { v.set(...p).project(cam); return Math.abs(v.x) < .97 && Math.abs(v.y) < .96; })) break; }
B.uTime.value = 1.3; r.render(sc, cam); window.done = { tris: r.info.render.triangles, calls: r.info.render.calls };
</script>`;
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/defense/__g.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); } const f = path.join(root, u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await (await br.newContext({ viewport: { width: W, height: H } })).newPage();
  pg.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; }); pg.on('console', m => /error|warn/.test(m.type()) && !/GPU stall|GL Driver|404/.test(m.text()) && console.log(m.text().slice(0, 400)));
  await pg.goto('http://localhost:' + srv.address().port + '/defense/__g.html' + (process.env.GAP ? '?gap=' + process.env.GAP : '')); await pg.waitForFunction(() => window.done, null, { timeout: 50000 }).catch(e => console.log(e.message)); console.log(JSON.stringify(await pg.evaluate(() => window.done || 0)));
  await pg.screenshot({ path: out }); await br.close(); srv.close();
})();

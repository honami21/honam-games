// 모형 견본: node sheet.js <map.json> <저장> 이름,이름... [위에서 보는 정도]
const { chromium } = require('playwright'), fs = require('fs');
const [,, file, out, names, pitch = '0.5', cols = '5'] = process.argv;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage({ viewport: { width: 1500, height: 900 } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await pg.route('**/sheet', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas id=c width=1500 height=900></canvas>' })); await pg.goto('http://localhost:8000/bomb/sheet');
  const data = await pg.evaluate(async ({ glb, names, pitch, cols }) => {
    const T = await import('/bomb/three.module.min.js'), { GLTFLoader } = await import('/bomb/GLTFLoader.js'); const buf = Uint8Array.from(atob(glb), c => c.charCodeAt(0)).buffer, gl = await new GLTFLoader().parseAsync(buf, '');
    const R = new T.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); R.setScissorTest(true); const nc = +cols, nr = Math.ceil(names.length / nc), W = 1500 / nc, H = 900 / nr, P = [0xffafc4, 0xb2ebcf, 0xa9dbff, 0xffe38a, 0xd3c2ff], rep = [];
    names.forEach((n, i) => { const o = gl.scene.getObjectByName(n); if (!o) { rep.push(n + ' 없음'); return; } const s = new T.Scene(); s.background = new T.Color(i % 2 ? 0xdff1df : 0xe8f0f8); s.add(new T.HemisphereLight(0xf4faff, 0xe6f2c8, 1.25)); s.add(new T.AmbientLight(0xffffff, 0.75)); const d = new T.DirectionalLight(0xfff4dc, 1.25); d.position.set(22, 46, 16); s.add(d);
      const g = o.clone(); g.position.set(0, 0, 0); g.traverse(m => { if (m.isMesh) { const c = m.material.color.clone(); if (/^tint/.test(m.material.name)) c.multiply(new T.Color(P[i % 5])); m.material = new T.MeshLambertMaterial({ color: c, vertexColors: !!m.geometry.attributes.color, emissive: c, emissiveIntensity: 0.09 }); } }); s.add(g);
      const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()); rep.push(n + ' x ' + b.min.x.toFixed(2) + '~' + b.max.x.toFixed(2) + ' y ' + b.min.y.toFixed(2) + '~' + b.max.y.toFixed(2) + ' z ' + b.min.z.toFixed(2) + '~' + b.max.z.toFixed(2));
      const cam = new T.PerspectiveCamera(30, W / H, 0.05, 200), r = z.length() / 2 / Math.sin(0.26) * 0.92, a = 0.55; cam.position.set(c.x + Math.sin(a) * Math.cos(pitch) * r, c.y + Math.sin(pitch) * r, c.z + Math.cos(a) * Math.cos(pitch) * r); cam.lookAt(c);
      const x = (i % nc) * W, y = 900 - (Math.floor(i / nc) + 1) * H; R.setViewport(x, y, W, H); R.setScissor(x, y, W, H); R.render(s, cam); });
    return [R.domElement.toDataURL('image/png'), rep];
  }, { glb: JSON.parse(fs.readFileSync(file)).glb, names: names.split(','), pitch: +pitch, cols });
  fs.writeFileSync(out, Buffer.from(data[0].split(',')[1], 'base64')); console.log(data[1].join('\n')); await br.close();
})().catch(e => { console.error(e.message); process.exit(1); });

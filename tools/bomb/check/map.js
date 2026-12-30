// 새 맵이 규칙(부딪히는 상자, 꺼지는 칸)과 맞는지: 위에서 아래로 쏘아 보이는 높이와 발 높이를 견줘요 + 맵을 여러 번 바꿔도 쌓이지 않는지
const { chromium } = require('playwright'); const [,, part = 'h', q = 'hi'] = process.argv;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage({ viewport: { width: 480, height: 270 } }), errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => /error|warn/.test(m.type()) && !/ReadPixels/.test(m.text()) && errs.push(m.text().slice(0, 300)));
  await pg.goto('http://localhost:8000/bomb/?' + q); await pg.waitForFunction(() => window.__bomb && __bomb.NM.api, null, { timeout: 60000 });
  const R = await pg.evaluate(async part => {
    const T = await import('/bomb/three.module.min.js'), S = await import('/bomb/shared.js'), m = __bomb, out = [], types = ['lava', 'deck', 'pillar', 'ice'], zones = [['ffa', S.FFA], [0, S.ARENAS[0]], [5, S.ARENAS[5]]], ray = new T.Raycaster(), D = new T.Vector3(0, -1, 0), O = new T.Vector3();
    const draw = (k, R, t, s) => { const M = m.drawZone(k, R, t, s), g = m.scene.children[m.scene.children.length - 1]; g.updateMatrixWorld(true); return [M, g]; };
    if (part === 'h') for (const [k, R] of zones) for (const t of types) {
      const [M, g] = draw(k, R, t, 4242), ti = 321.5; if (M.draw) M.draw(ti); g.traverse(o => { if (o.isInstancedMesh) { o.boundingSphere = null; o.boundingBox = null; } });
      const L = M.lava, plate = (x, z) => !L || x < L.x0 || x >= L.x1 || z < L.z0 || z >= L.z1 ? -1 : Math.floor((x - L.x0) / L.cx) + Math.floor((z - L.z0) / L.cz) * L.nx, hard = b => /wall|pillar/.test(b.c);
      const see = (x, z) => { ray.set(O.set(x, 12, z), D); const h = ray.intersectObjects(g.children.filter(o => !o.isPoints && o.visible), true).filter(i => i.object.visible); return h.length ? h[0].point.y : -99; };
      let sd = 5, n = 0, worst = 0; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, bad = [];
      for (let i = 0; i < 260; i++) {
        const x = R.x0 + 0.6 + rnd() * (R.x1 - R.x0 - 1.2), z = R.z0 + 0.6 + rnd() * (R.z1 - R.z0 - 1.2); if (M.boxes.some(b => hard(b) && x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) continue;
        const near = M.boxes.some(b => b.y1 > 0.1 && ((Math.min(Math.abs(x - b.x0), Math.abs(x - b.x1)) < 0.06 && z > b.z0 - 0.06 && z < b.z1 + 0.06) || (Math.min(Math.abs(z - b.z0), Math.abs(z - b.z1)) < 0.06 && x > b.x0 - 0.06 && x < b.x1 + 0.06))); if (near) continue;
        let y = -99; for (const b of M.boxes) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 > y) y = b.y1; const p = plate(x, z); if (p >= 0) { const e = Math.min((x - L.x0) % L.cx, L.cx - (x - L.x0) % L.cx, (z - L.z0) % L.cz, L.cz - (z - L.z0) % L.cz); if (e < 0.16) continue; y = S.plateState(M.seed, p, ti) === 3 ? -1.05 : 0; }
        const v = see(x, z), d = v - y; n++; if (Math.abs(d) > Math.abs(worst)) worst = d; if (Math.abs(d) > 0.06) bad.push([+x.toFixed(1), +z.toFixed(1), +y.toFixed(2), +v.toFixed(2)]);
      }
      const W = M.boxes.filter(hard).map(b => +(see((b.x0 + b.x1) / 2 + 0.13, (b.z0 + b.z1) / 2 + 0.11) - b.y1).toFixed(2));
      out.push(k + ' ' + t + ': 잰 곳 ' + n + ', 가장 큰 차이 ' + worst.toFixed(3) + ', 어긋난 곳 ' + bad.length + ' ' + JSON.stringify(bad.slice(0, 5)) + (W.length ? ', 벽 윗면-상자 ' + JSON.stringify(W) : ''));
    }
    if (part === 'p') {      // 꺼지는 칸: 시각을 바꿔 가며 모든 방에서 칸 하나하나
      for (const [k, R] of [['ffa', S.FFA], ...S.ARENAS.map((a, i) => [i, a])]) { const [M, g] = draw(k, R, 'lava', 900 + (k === 'ffa' ? 9 : k)), L = M.lava, N = L.nx * L.nz; let bad = 0, n = 0; const cnt = [0, 0, 0, 0], solid = g.children.find(o => o.isInstancedMesh && o.count === N && !o.frustumCulled), A = new T.Matrix4(), P = new T.Vector3(), Z = new T.Vector3(), QQ = new T.Quaternion();
        const fades = g.children.filter(o => o.isMesh && !o.isInstancedMesh && Math.abs(o.scale.x - (L.cx - 0.1) / 3.9) < 1e-6 && Math.abs(o.scale.z - (L.cz - 0.1) / 4.1) < 1e-6 && o.geometry === solid.geometry);
        for (let t = 0; t < 60; t += 0.37) { M.draw(1000 + t); for (let i = 0; i < N; i++) { const st = S.plateState(M.seed, i, 1000 + t); cnt[st]++; solid.getMatrixAt(i, A); A.decompose(P, QQ, Z); const on = Z.x > 0.01, ix = i % L.nx, iz = Math.floor(i / L.nx), x = L.x0 + (ix + 0.5) * L.cx, z = L.z0 + (iz + 0.5) * L.cz; n++; if (on !== (st < 2) || fades[i].visible !== (st === 2) || (on && (Math.abs(P.x - x) > 1e-3 || Math.abs(P.z - z) > 1e-3)) || Math.abs(fades[i].position.x - x) > 1e-6 || Math.abs(fades[i].position.z - z) > 1e-6) bad++; } }
        out.push('용암 칸 ' + k + ' (' + L.nx + 'x' + L.nz + ', 옅어지는 칸 도형 ' + fades.length + '): 잰 것 ' + n + ', 틀린 것 ' + bad + ', 상태별 ' + cnt); }
    }
    if (part === 'l') {      // 맵 바꾸기 되풀이
      const I = m.renderer.info, all = [['ffa', S.FFA], ...S.ARENAS.map((a, i) => [i, a])], cam = new T.PerspectiveCamera(70, 1.7, 0.3, 500); cam.position.set(0, 60, 40); cam.lookAt(0, 0, -20); cam.updateMatrixWorld(); const log = [];
      for (let r = 0; r < 16; r++) { all.forEach(([k, R], i) => draw(k, R, types[(r + i) % 4], r * 7 + i)); for (const k in m.ZMAP) { const M = m.ZMAP[k]; if (M && M.draw) M.draw(r); } m.renderer.render(m.scene, cam); if (r % 4 === 3) log.push([I.memory.geometries, I.memory.textures, I.programs.length, m.scene.children.length]); }
      out.push('맵 바꾸기 4번마다 [도형, 그림, 셰이더, 장면 안 묶음] ' + JSON.stringify(log));
    }
    return out;
  }, part);
  console.log(R.join('\n')); console.log('오류', JSON.stringify(errs)); await br.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });

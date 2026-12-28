// 펫 뚫림 검사(숫자로): 차림마다 서 있을 때, 뛰어오를 때, 춤 10가지의 모든 장면에서 펫의 면과 몸·꾸미기의 면이 서로 엇갈리는지 잰다.
// 쓰는 법: node pets.js <m|f|mf> <차림...>     차림은 look.js 와 같은 꼴(pet=dragon,back=wings). 값에 * 를 쓰면 그 종류 전부
//   엇갈리면 가장 깊은 곳을 옆으로 얼마나 더 비켜야 하는지(cm)로 알려 준다. 환경 변수 BODY=old 옛 몸으로, SHOP=1 상점에 선 자리로
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2);
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: (process.env.BODY === 'old' ? '' : 'newbody&') + 'hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    let specs = specs0.length ? specs0 : ['pet=*'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    let bad = 0, n = 0;
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); if (k in SLOT) sk[SLOT[k]] = v; }
      const r = await page.evaluate((skin, still) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j], P = f.pet; if (!P) return { err: 'no pet' };
        const v = new THREE.Vector3(), inv = new THREE.Matrix4(), M = new THREE.Matrix4(); const W = { rest: { need: 0 }, dance: { need: 0 } };
        const list = (root, skip) => { const L = []; root.traverse(o => { if (o.isMesh && o.geometry && !(o.material && o.material.isSpriteMaterial)) { for (let q = o; q; q = q.parent) { if (!q.visible || q === skip) return; } L.push(o); } }); return L; };
        const tris = (L, out) => { out.length = 0; for (const o of L) { const g = o.geometry, p = g.attributes.position, N = p.count, W = new Float32Array(N * 3); M.multiplyMatrices(inv, o.matrixWorld); const mo = g.morphAttributes.position, mi = o.morphTargetInfluences;
          for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i); if (mo && mi) for (let k = 0; k < mo.length; k++) if (mi[k]) { v.x += mo[k].getX(i) * mi[k]; v.y += mo[k].getY(i) * mi[k]; v.z += mo[k].getZ(i) * mi[k]; } v.applyMatrix4(M); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
          const I = g.index, C = I ? I.count : N; for (let i = 0; i < C; i += 3) { const t = []; for (let k = 0; k < 3; k++) { const a = I ? I.getX(i + k) : i + k; t.push(W[a * 3], W[a * 3 + 1], W[a * 3 + 2]); } out.push(t); } } return out; };
        // 선분이 삼각형을 지나는지
        const hit = (a, i0, i1, b) => { const px = a[i0], py = a[i0 + 1], pz = a[i0 + 2], dx = a[i1] - px, dy = a[i1 + 1] - py, dz = a[i1 + 2] - pz, e1x = b[3] - b[0], e1y = b[4] - b[1], e1z = b[5] - b[2], e2x = b[6] - b[0], e2y = b[7] - b[1], e2z = b[8] - b[2];
          const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-12) return false; const q = 1 / det, sx = px - b[0], sy = py - b[1], sz = pz - b[2], u = q * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return false;
          const kx = sy * e1z - sz * e1y, ky = sz * e1x - sx * e1z, kz = sx * e1y - sy * e1x, w = q * (dx * kx + dy * ky + dz * kz); if (w < 0 || u + w > 1) return false; const t = q * (e2x * kx + e2y * ky + e2z * kz); return t >= 0 && t <= 1; };
        const bb = t => [Math.min(t[0], t[3], t[6]), Math.max(t[0], t[3], t[6]), Math.min(t[1], t[4], t[7]), Math.max(t[1], t[4], t[7]), Math.min(t[2], t[5], t[8]), Math.max(t[2], t[5], t[8])];
        const A = [], B = [];
        const check = pose => {
          for (const ph of pose.dance ? [0, 0.35] : [0, 0.18, 0.35, 0.6, 0.8, 1.1, 1.4, 1.9, 2.5, 3.1]) {
            T.pose(j, pose); P.ph = ph; D.movePet ? D.movePet(f, 0, true) : D.figAnim(f, false, false, 0, true);
            P.g.position.x = f.petX || 0.8; P.g.position.z = still ? f.petS || 0.1 : -0.25; f.g.updateMatrixWorld(true); inv.copy(f.g.matrixWorld).invert();
            tris(list(P.g), A); let x0 = 9, y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (const t of A) for (let k = 0; k < 9; k += 3) { x0 = Math.min(x0, t[k]); y0 = Math.min(y0, t[k + 1]); y1 = Math.max(y1, t[k + 1]); z0 = Math.min(z0, t[k + 2]); z1 = Math.max(z1, t[k + 2]); }
            tris(list(f.g, P.g).filter(o => { for (let q = o; q; q = q.parent) if (q === f.aura || q === f.label) return false; return true; }), B);
            const BB = []; for (const t of B) { const b = bb(t); if (b[1] > x0 - 0.02 && b[3] > y0 && b[2] < y1 && b[5] > z0 && b[4] < z1) BB.push([t, b]); }
            // 옆으로 0, 1, 2 ... cm 비켜 보며 엇갈림이 없어지는 자리를 찾아요
            const w = W[pose.dance ? 'dance' : 'rest']; let need = w.need; for (; need < 0.8; need += 0.02) { let c = false; for (const t0 of A) { const t = need ? t0.map((q, k) => k % 3 ? q : q + need) : t0, b = bb(t); for (const [t2, b2] of BB) { if (b[0] > b2[1] || b[1] < b2[0] || b[2] > b2[3] || b[3] < b2[2] || b[4] > b2[5] || b[5] < b2[4]) continue; if (hit(t, 0, 3, t2) || hit(t, 3, 6, t2) || hit(t, 6, 0, t2) || hit(t2, 0, 3, t) || hit(t2, 3, 6, t) || hit(t2, 6, 0, t)) { c = true; break; } } if (c) break; } if (!c) break; }
            if (need > w.need) Object.assign(w, { need, pose, ph });
          }
        };
        check({}); check({ air: 1 }); for (const dn of still ? [] : ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin']) for (let t = 0; t < 3.4; t += 0.085) check({ dance: dn, t: +t.toFixed(3) });
        return W;
      }, sk.join(','), !!process.env.SHOP);
      n++; const tag = w => w.need ? (w.need * 100).toFixed(0).padStart(3) + ' cm (' + (w.pose.dance ? w.pose.dance + ' ' + w.pose.t : JSON.stringify(w.pose)) + ')' : '  0 cm', hit = r.err || r.rest.need > 0 || r.dance.need > 0; if (hit) bad++;
      if (hit || process.env.ALL) console.log(`${hit ? '!!' : '  '} ${gen} ${spec.padEnd(34)} ${r.err || '서 있을 때 ' + tag(r.rest) + '   춤출 때 ' + tag(r.dance)}`);
    }
    console.log(`${n} 가지 차림 검사, 펫과 엇갈리는 것 ${bad} 가지`);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });

// 천 검사(숫자로): 치마가 다리를 따라 움직일 때, 걷기·점프·밀기와 춤 10가지의 모든 장면에서
//   (1) 다리와 신발이 치마 옆면을 뚫고 나오는지  (2) 팔과 손이 치마 속으로 들어가는지  잰다.
// 치마(옆면 + 밑판)의 뚫린 곳을 막아 닫힌 덩어리로 보고, 점이 그 안에 있는지 센다.
//   다리: 겉면의 점에서 다리 가운데 축까지 가는 선분이 치마 옆면을 지나면 뚫린 것(밑판은 다리가 지나가는 자리라 뺀다). 깊이는 겉면에서 천까지의 거리.
//   팔: 같은 방법에 밑판도 넣고, 치마 덩어리(뚫린 곳을 막아 닫은 것) 안에 들어간 깊이도 잰다.
// 쓰는 법: node cloth.js <m|f|mf> <차림...>    차림은 look.js 와 같은 꼴(body=dress). 값에 * 를 쓰면 그 종류 전부, 치마가 없는 차림은 건너뛴다
//   환경 변수 LIMIT=4 (mm, 이보다 크면 표시), DT=0.05 (춤 장면 간격, 초), ALL=1 (통과한 것도 모두 출력)
const { stage } = require('./stage');
const [gens = 'm', ...specs0] = process.argv.slice(2), LIMIT = +process.env.LIMIT || 4, DT = +process.env.DT || 0.05;
const SLOT = { hat: 0, body: 1, back: 2, fx: 3, face: 4, hair: 5, hc: 6, pet: 7, aura: 8 };
(async () => {
  const S = await stage({ query: 'newbody&hi&map=island&seed=7', width: 640, height: 360 });
  const { page } = S;
  try {
    await page.evaluate(() => window.T.studio(40)); await page.evaluate(() => window.T.hideMe());
    const shop = await page.evaluate(() => { const o = {}; for (const c in window.__dz.SHOP) o[c] = Object.keys(window.__dz.SHOP[c]); return o; });
    let specs = specs0.length ? specs0 : ['body=*'];
    for (let again = true; again;) { again = false; specs = specs.flatMap(sp => { const m = /(\w+)=\*/.exec(sp); if (!m) return [sp]; again = true; return shop[m[1]].map(id => sp.replace(m[0], m[1] + '=' + id)); }); }
    const bad = []; let n = 0;
    for (const gen of gens.split('')) for (const spec of specs) {
      const sk = ['', '', '', '', '', '', '', '', '', gen === 'f' ? 'f' : '']; for (const kv of spec.split(',').filter(q => q.includes('='))) { const [k, v] = kv.split('='); sk[SLOT[k]] = v; }
      const r = await page.evaluate((skin, DT, DBG) => {
        const T = window.T, D = window.__dz, THREE = T.THREE; T.clear(); const j = T.add(2, skin, 0, 0, 0, T.y), f = T.figs[j]; if (!f.nb) return { err: 'old body' };
        const S = f.nb, id = skin.split(',')[1], R = D.NB.api.kits.get(S.tag + '|body|' + id); if (!R) return { err: 'no kit' };
        // ---- 치마마다 닫힌 덩어리 만들기 ----
        const groups = new Map(); for (const slot of ['v', 'p']) for (const [m] of R.torso[slot] || []) if (m.skirt) { let G = groups.get(m.skirt); if (!G) groups.set(m.skirt, G = []); G.push(m); }
        if (!groups.size) return { none: true };
        const skirts = [];
        for (const G of groups.values()) {
          const key = new Map(), P0 = [], MO = Array.from({ length: 12 }, () => []), tri = [], typ = [];
          for (const m of G) {
            const map = []; for (let i = 0; i < m.p.length; i += 3) { const k = Math.round(m.p[i] * 1e5) + ',' + Math.round(m.p[i + 1] * 1e5) + ',' + Math.round(m.p[i + 2] * 1e5); let v = key.get(k); if (v == null) { v = P0.length / 3; key.set(k, v); P0.push(m.p[i], m.p[i + 1], m.p[i + 2]); for (let t = 0; t < 12; t++) MO[t].push(m.mo[t][i], m.mo[t][i + 1], m.mo[t][i + 2]); } map.push(v); }
            for (let k = 0; k < m.i.length; k += 3) { const a = map[m.i[k]], b = map[m.i[k + 1]], c = map[m.i[k + 2]]; if (a === b || b === c || c === a) continue; tri.push(a, b, c); typ.push(m.cap ? 1 : 0); }
          }
          // 뚫린 테두리를 찾아 고리마다 가운데 점 하나로 막는다(type 2)
          const cnt = new Map(), ek = (a, b) => a < b ? a * 100000 + b : b * 100000 + a; for (let k = 0; k < tri.length; k += 3) for (const [a, b] of [[tri[k], tri[k + 1]], [tri[k + 1], tri[k + 2]], [tri[k + 2], tri[k]]]) cnt.set(ek(a, b), (cnt.get(ek(a, b)) || 0) + 1);
          const nb = new Map(); for (const [e, c] of cnt) if (c === 1) { const a = Math.floor(e / 100000), b = e % 100000; (nb.get(a) || nb.set(a, []).get(a)).push(b); (nb.get(b) || nb.set(b, []).get(b)).push(a); }
          const loops = [], seen = new Set(); for (const s of nb.keys()) { if (seen.has(s)) continue; const L = [s]; seen.add(s); let cur = s; for (;;) { const nx = nb.get(cur).find(v => !seen.has(v)); if (nx == null) break; seen.add(nx); L.push(nx); cur = nx; } loops.push(L); }
          const nV = P0.length / 3; loops.forEach((L, li) => { for (let q = 0; q < L.length; q++) { tri.push(L[q], L[(q + 1) % L.length], nV + li); typ.push(2); } });
          skirts.push({ P0: new Float64Array(P0), MO: MO.map(a => new Float64Array(a)), tri, typ, loops, P: new Float64Array(P0.length + loops.length * 3), odd: [...cnt.values()].filter(c => c > 2).length });
        }
        // ---- 재는 점: 지금 입은 다리·팔 조각(덧붙은 조각 포함)의 겉면을 잘게 나눈 점 ----
        const samples = (Q, maxE) => {
          const out = [], seen = new Set(), put = (x, y, z) => { const k = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500); if (!seen.has(k)) { seen.add(k); out.push(x, y, z); } };
          const sub = (a, b, c, d) => { const ab = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), bc = Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), ca = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), mx = Math.max(ab, bc, ca);
            if (mx < maxE || d > 7) { put(...a); put(...b); put(...c); return; } const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2];
            if (mx === ab) { const m = mid(a, b); sub(a, m, c, d + 1); sub(m, b, c, d + 1); } else if (mx === bc) { const m = mid(b, c); sub(a, b, m, d + 1); sub(a, m, c, d + 1); } else { const m = mid(c, a); sub(a, b, m, d + 1); sub(m, b, c, d + 1); } };
          for (const slot of ['v', 'p']) for (const [m] of Q[slot] || []) for (let k = 0; k < m.i.length; k += 3) { const g = i => [m.p[m.i[k + i] * 3], m.p[m.i[k + i] * 3 + 1], m.p[m.i[k + i] * 3 + 2]]; sub(g(0), g(1), g(2), 0); }
          for (const q of Q.x || []) { const m = q[1]; for (let k = 0; k < m.i.length; k += 3) { const g = i => [m.p[m.i[k + i] * 3], m.p[m.i[k + i] * 3 + 1], m.p[m.i[k + i] * 3 + 2]]; sub(g(0), g(1), g(2), 0); } }
          return new Float64Array(out);
        };
        const parts = [['legR', f.lR, samples(R.legR, 0.035), 0], ['legL', f.lL, samples(R.legL, 0.035), 0], ['armR', f.aR, samples(R.armR, 0.035), 1], ['armL', f.aL, samples(R.armL, 0.035), 1]];
        // ---- 기하 ----
        const hit = (P, t3, ox, oy, oz, dx, dy, dz) => {   // 광선과 삼각형. 만나면 거리, 아니면 -1
          const a = t3[0] * 3, b = t3[1] * 3, c = t3[2] * 3, e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) return -1;
          const inv = 1 / det, tx = ox - P[a], ty = oy - P[a + 1], tz = oz - P[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) return -1;
          const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) return -1;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv; return t > 1e-10 ? t : -1;
        };
        const dist = (P, ia, ib, ic, x, y, z) => {   // 점에서 삼각형까지 거리
          const ax = P[ia * 3], ay = P[ia * 3 + 1], az = P[ia * 3 + 2], abx = P[ib * 3] - ax, aby = P[ib * 3 + 1] - ay, abz = P[ib * 3 + 2] - az, acx = P[ic * 3] - ax, acy = P[ic * 3 + 1] - ay, acz = P[ic * 3 + 2] - az, apx = x - ax, apy = y - ay, apz = z - az;
          const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u, v;
          if (d1 <= 0 && d2 <= 0) { u = 0; v = 0; } else {
            const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
            if (d3 >= 0 && d4 <= d3) { u = 1; v = 0; } else { const vc = d1 * d4 - d3 * d2;
              if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0; } else { const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
                if (d6 >= 0 && d5 <= d6) { u = 0; v = 1; } else { const vb = d5 * d2 - d1 * d6;
                  if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6); } else { const va = d3 * d6 - d5 * d4;
                    if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); u = 1 - w; v = w; } else { const dn = 1 / (va + vb + vc); u = vb * dn; v = vc * dn; } } } } } }
          return Math.hypot(apx - abx * u - acx * v, apy - aby * u - acy * v, apz - abz * u - acz * v);
        };
        // 윗옷 속에 들어가 보이지 않는 점은 재지 않는다(다리 맨 위와 치마 맨 위는 윗옷 속에 있다)
        const TS = S.geo.torso.shirt, tp = TS.attributes.position.array, ti = Array.from(TS.index.array), tb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < tp.length; i += 3) for (let c = 0; c < 3; c++) { if (tp[i + c] < tb[c]) tb[c] = tp[i + c]; if (tp[i + c] > tb[c + 3]) tb[c + 3] = tp[i + c]; }
        const hidden = (x, y, z) => { if (x < tb[0] || y < tb[1] || z < tb[2] || x > tb[3] || y > tb[4] || z > tb[5]) return false; let c = 0, c2 = 0; const t3 = [0, 0, 0]; for (let k = 0; k < ti.length; k += 3) { t3[0] = ti[k]; t3[1] = ti[k + 1]; t3[2] = ti[k + 2]; if (hit(tp, t3, x, y, z, RD[0], RD[1], RD[2]) > 0) c++; if (hit(tp, t3, x, y, z, RU[0], RU[1], RU[2]) > 0) c2++; } return !!((c & 1) && (c2 & 1)); };
        const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3(), up = new THREE.Vector3();
        const RD = [0.0131, -0.99947, 0.0297], RU = [-0.0171, 0.99963, 0.0213], worst = { leg: { mm: 0 }, arm: { mm: 0 } }, by = {}; let nIn = 0, nPose = 0, grp = '';
        const check = (pose) => {
          T.pose(j, pose); f.g.updateMatrixWorld(true); inv.copy(f.torso.matrixWorld).invert(); nPose++; grp = pose.dance || (pose.moving ? 'walk' : pose.air ? 'air' : pose.push ? 'push' : pose.fall ? 'fall' : 'stand'); const B = by[grp] || (by[grp] = [0, 0]);
          const I = f.morph ? f.morph[0].morphTargetInfluences : null;
          for (const K of skirts) {
            const P = K.P, P0 = K.P0, n3 = P0.length; for (let i = 0; i < n3; i++) { let q = P0[i]; if (I) for (let t = 0; t < 12; t++) if (I[t]) q += I[t] * K.MO[t][i]; P[i] = q; }
            K.loops.forEach((L, li) => { let x = 0, y = 0, z = 0; for (const a of L) { x += P[a * 3]; y += P[a * 3 + 1]; z += P[a * 3 + 2]; } P[n3 + li * 3] = x / L.length; P[n3 + li * 3 + 1] = y / L.length; P[n3 + li * 3 + 2] = z / L.length; });
            const bb = K.bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let c = 0; c < 3; c++) { if (P[i + c] < bb[c]) bb[c] = P[i + c]; if (P[i + c] > bb[c + 3]) bb[c + 3] = P[i + c]; }
          }
          for (const [name, pv, Q, isArm] of parts) {
            M.multiplyMatrices(inv, pv.matrixWorld); up.set(0, 1, 0).transformDirection(M);
            for (let i = 0; i < Q.length; i += 3) {
              if (!isArm && Q[i + 1] > 0) continue;   // 골반 위로 솟은 다리 윗부분(관절 속)은 윗옷 속에 있는 곳이라 재지 않는다
              v.set(Q[i], Q[i + 1], Q[i + 2]).applyMatrix4(M); const x = v.x, y = v.y, z = v.z;
              // 겉면의 점에서 그 부위의 가운데 축까지 가는 선분이 천을 지나면, 천이 그 부위를 베고 지나가는 것(뚫림). 깊이 = 겉면에서 천까지
              v.set(0, Q[i + 1], 0).applyMatrix4(M); let dx = v.x - x, dy = v.y - y, dz = v.z - z; const L = Math.hypot(dx, dy, dz); if (L < 1e-6) continue; dx /= L; dy /= L; dz /= L;
              for (const K of skirts) {
                const bb = K.bb, P = K.P, tri = K.tri, typ = K.typ, e = 0.02;
                if ((x < bb[0] - e && v.x < bb[0] - e) || (y < bb[1] - e && v.y < bb[1] - e) || (z < bb[2] - e && v.z < bb[2] - e) || (x > bb[3] + e && v.x > bb[3] + e) || (y > bb[4] + e && v.y > bb[4] + e) || (z > bb[5] + e && v.z > bb[5] + e)) continue;
                nIn++; const t3 = [0, 0, 0]; let d = 0;
                for (let k = 0; k < tri.length; k += 3) { const ty = typ[k / 3]; if (ty === 2 || (ty === 1 && !isArm)) continue; t3[0] = tri[k]; t3[1] = tri[k + 1]; t3[2] = tri[k + 2]; const t = hit(P, t3, x, y, z, dx, dy, dz); if (t > 0 && t < L && t > d) d = t; }
                if (isArm) {   // 팔은 치마 덩어리 안에 들어간 깊이도 잰다(아래로 쏜 광선과 위로 쏜 광선이 만난 횟수가 둘 다 홀수면 안)
                  let c = 0, c2 = 0; for (let k = 0; k < tri.length; k += 3) { t3[0] = tri[k]; t3[1] = tri[k + 1]; t3[2] = tri[k + 2]; if (hit(P, t3, x, y, z, RD[0], RD[1], RD[2]) > 0) c++; if (hit(P, t3, x, y, z, RU[0], RU[1], RU[2]) > 0) c2++; }
                  if ((c & 1) && (c2 & 1)) { let q = 1e9; for (let k = 0; k < tri.length; k += 3) if (typ[k / 3] < 2) q = Math.min(q, dist(P, tri[k], tri[k + 1], tri[k + 2], x, y, z)); if (q > d) d = q; }
                }
                if (!d || hidden(x, y, z)) continue; const mm = d * 1000, W = isArm ? 'arm' : 'leg'; if (mm > B[isArm]) B[isArm] = mm;
                if (mm > worst[W].mm) worst[W] = { mm, pose, part: name, at: [x, y, z].map(q => +q.toFixed(3)), own: [Q[i], Q[i + 1], Q[i + 2]].map(q => +q.toFixed(3)) };
              }
            }
          }
        };
        check({}); check({ air: 1 }); check({ push: 1 }); for (let i = 0; i < 16; i++) check({ moving: 1, ph: i / 16 * 6.2832 }); check({ fall: 0.5 }); check({ fall: 1 });
        for (const dn of ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin']) for (let t = 0; t < 3.4; t += DT) check({ dance: dn, t: +t.toFixed(2) });
        const dbg = null;
        return { by, dbg, leg: worst.leg, arm: worst.arm, nPose, nIn, nSk: skirts.length, tris: skirts.map(K => K.tri.length / 3), loops: skirts.map(K => K.loops.length), odd: skirts.map(K => K.odd), pts: parts.map(p => p[2].length / 3) };
      }, sk.join(','), DT, !!process.env.DBG);
      if (r.none) continue; n++;
      const tag = w => w.pose ? (w.pose.dance ? w.pose.dance + ' ' + w.pose.t : JSON.stringify(w.pose)) + ' ' + w.part + ' ' + JSON.stringify(w.at) + (w.own ? ' own ' + JSON.stringify(w.own) : '') : '';
      const isBad = r.err || r.leg.mm > LIMIT || r.arm.mm > LIMIT;
      if (isBad) bad.push([gen, spec, r]); if (process.env.BY && r.by) console.log('     ' + Object.entries(r.by).map(([k, v]) => k + ' ' + v[0].toFixed(0) + '/' + v[1].toFixed(0)).join('  ') + '   (다리/팔 mm)'); if (r.dbg) console.log(JSON.stringify(r.dbg, null, 1));
      if (isBad || process.env.ALL) console.log(`${isBad ? '!!' : '  '} ${gen} ${spec.padEnd(14)} ` + (r.err || `다리 ${r.leg.mm.toFixed(1).padStart(6)} mm ${tag(r.leg)}\n${' '.repeat(20)}팔   ${r.arm.mm.toFixed(1).padStart(6)} mm ${tag(r.arm)}   (치마 ${r.nSk}, 삼각형 ${r.tris}, 막은 고리 ${r.loops}, 이상한 모서리 ${r.odd}, 점 ${r.pts}, 자세 ${r.nPose})`));
    }
    console.log(`치마 차림 ${n} 가지 검사, ${LIMIT} mm 넘는 것 ${bad.length} 가지`);
  } finally { const L = S.logs.filter(l => !/404/.test(l)); if (L.length) console.log('--- console ---\n' + L.slice(0, 20).join('\n')); await S.browser.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });

// 색칠 숨바꼭질: 맵에 비치는 빛을 미리 구워요.
//   node tools/hide/bake.mjs class [--fast]
// 방 안 25cm 마다 여섯 방향으로 받는 빛(hide/light/<맵>_p.png, _n.png)과 바닥 5cm 마다 받는 빛(_f.png)을 만들어요.
// 창으로 드는 하늘빛, 천장 등, 햇빛이 바닥과 벽에 튄 빛을 광선으로 계산해요. 맵 배치를 고치면 다시 돌려야 해요.
import fs from 'fs'; import os from 'os'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
const HERE = path.dirname(fileURLToPath(import.meta.url)), HIDE = path.join(HERE, '..', '..', 'hide'), STEP = 0.25, FSTEP = 0.05;

// ===== 광선 =====
function tracer(cast, B) {
  const n = cast.length / 7, C = 0.5, gx = Math.ceil((B[2] - B[0]) / C), gz = Math.ceil((B[3] - B[1]) / C), L = Array.from({ length: gx * gz }, () => []);
  for (let i = 0; i < n; i++) { const a = Math.max(0, Math.floor((cast[i * 7] - B[0]) / C - 1e-6)), b = Math.min(gx - 1, Math.floor((cast[i * 7 + 3] - B[0]) / C + 1e-6)), c = Math.max(0, Math.floor((cast[i * 7 + 2] - B[1]) / C - 1e-6)), d = Math.min(gz - 1, Math.floor((cast[i * 7 + 5] - B[1]) / C + 1e-6)); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) L[z * gx + x].push(i); }
  const off = new Int32Array(gx * gz + 1), lst = []; L.forEach((l, i) => { off[i] = lst.length; lst.push(...l); }); off[gx * gz] = lst.length; const list = Int32Array.from(lst), seen = new Int32Array(n).fill(-1); let ray = 0;
  const T = { t: 0, i: -1, a: 0 };   // 닿은 거리, 물건 (-1 바깥, -2 바닥), 축
  T.go = (ox, oy, oz, dx, dy, dz, far) => {
    ray++; let best = far, bi = -1, ba = 1; if (dy < 0) { const t = -oy / dy; if (t < best) { best = t; bi = -2; } }
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let x = Math.floor((ox - B[0]) / C), z = Math.floor((oz - B[1]) / C); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tx = (B[0] + (x + (sx > 0 ? 1 : 0)) * C - ox) * ix, tz = (B[1] + (z + (sz > 0 ? 1 : 0)) * C - oz) * iz; const ux = Math.abs(C * ix), uz = Math.abs(C * iz);
    while (x >= 0 && z >= 0 && x < gx && z < gz) {
      const c = z * gx + x; for (let k = off[c]; k < off[c + 1]; k++) {
        const i = list[k]; if (seen[i] === ray) continue; seen[i] = ray; const j = i * 7;
        let a = (cast[j] - ox) * ix, b = (cast[j + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a, ax = 0; a = (cast[j + 1] - oy) * iy; b = (cast[j + 4] - oy) * iy; const y0 = a < b ? a : b, y1 = a < b ? b : a; if (y0 > t0) { t0 = y0; ax = 1; } if (y1 < t1) t1 = y1;
        a = (cast[j + 2] - oz) * iz; b = (cast[j + 5] - oz) * iz; const z0 = a < b ? a : b, z1 = a < b ? b : a; if (z0 > t0) { t0 = z0; ax = 2; } if (z1 < t1) t1 = z1;
        if (t0 < t1 && t1 > 1e-4 && t0 < best) { if (t0 > 1e-4) { best = t0; bi = i; ba = ax; } else if (t1 < best) { best = 1e-4; bi = i; ba = ax; } }
      }
      if (tx < tz) { if (tx > best) break; x += sx; tx += ux; } else { if (tz > best) break; z += sz; tz += uz; }
    }
    T.t = best; T.i = bi; T.a = ba; return bi !== -1;
  };
  return T;
}
const fib = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const cosHemi = n => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = i * 2.399963229728653, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sqrt(1 - u), Math.sin(a) * r]; });

function work({ cast, B, G, vol, solid, floor, fsolid, lights, suns, sunE, dirs, fdirs, stage }) {
  const fy = (x, z) => stage && z < stage[1] && Math.abs(x) < stage[0] ? stage[2] : 0;
  const T = tracer(cast, B), { nx, ny, nz, x0, y0, z0 } = G, D = fib(dirs), FD = cosHemi(fdirs), nL = lights.length / 9, near = new Map();
  // 앞에서 구운 빛을 읽기 (면의 방향 k: 0 +x, 1 +y, 2 +z, 3 -x, 4 -y, 5 -z)
  const read = (V, x, y, z, k) => {
    let a = (x - x0) / STEP, b = (y - y0) / G.sy, c = (z - z0) / STEP; a = a < 0 ? 0 : a > nx - 1.001 ? nx - 1.001 : a; b = b < 0 ? 0 : b > ny - 1.001 ? ny - 1.001 : b; c = c < 0 ? 0 : c > nz - 1.001 ? nz - 1.001 : c;
    const i = a | 0, j = b | 0, l = c | 0, u = a - i, v = b - j, w = c - l, at = (p, q, r) => V[((r * ny + q) * nx + p) * 6 + k];
    return ((at(i, j, l) * (1 - u) + at(i + 1, j, l) * u) * (1 - v) + (at(i, j + 1, l) * (1 - u) + at(i + 1, j + 1, l) * u) * v) * (1 - w) + ((at(i, j, l + 1) * (1 - u) + at(i + 1, j, l + 1) * u) * (1 - v) + (at(i, j + 1, l + 1) * (1 - u) + at(i + 1, j + 1, l + 1) * u) * v) * w;
  };
  const lit = (x, y, z, n) => { const s = suns[z > 0 ? 0 : 1], nl = n[0] * s[0] + n[1] * s[1] + n[2] * s[2]; if (nl <= 0) return 0; return T.go(x + n[0] * 0.01, y + n[1] * 0.01, z + n[2] * 0.01, s[0], s[1], s[2], 60) ? 0 : nl; };
  const N = [0, 0, 0];
  // 광선 하나가 가져오는 빛
  const gather = (V, ox, oy, oz, d) => {
    if (!T.go(ox, oy, oz, d[0], d[1], d[2], 60)) return 0;   // 창밖 하늘은 따로 셈해요
    if (T.t <= 2e-4 && T.i >= 0) return -1;
    const alb = T.i === -2 ? 0.6 : cast[T.i * 7 + 6], a = T.a, s = d[a] > 0 ? -1 : 1, k = a + (s > 0 ? 0 : 3), x = ox + d[0] * T.t, y = oy + d[1] * T.t, z = oz + d[2] * T.t; N[0] = N[1] = N[2] = 0; N[a] = s;
    const e = V ? read(V, x + N[0] * 0.14, y + N[1] * 0.14, z + N[2] * 0.14, k) : 0; return alb * (e + sunE * lit(x, y, z, N));
  };
  const cand = (x, z) => { const k = Math.floor(x) + ',' + Math.floor(z); let l = near.get(k); if (l) return l; const cx = Math.floor(x) + 0.5, cz = Math.floor(z) + 0.5; l = []; for (let i = 0; i < nL; i++) if (Math.hypot(lights[i * 9] - cx, lights[i * 9 + 2] - cz) < 13) l.push(i); near.set(k, l); return l; };
  const direct = (x, y, z, out, only) => {   // 창과 등을 작은 조각으로 나눠 바로 비치는 빛
    for (const i of cand(x, z)) {
      const j = i * 9, dx = lights[j] - x, dy = lights[j + 1] - y, dz = lights[j + 2] - z, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(r2), c = -(dx * lights[j + 3] + dy * lights[j + 4] + dz * lights[j + 5]) / r; if (c <= 0) continue; if (only && dy <= 0) continue;
      let w = c * lights[j + 6] / r2; w = w / (1 + w * 0.35) * lights[j + 7] / Math.PI; if (w < 1e-6) continue; if (T.go(x, y, z, dx / r, dy / r, dz / r, r - 0.02)) continue;
      if (only) out[0] += w * dy / r; else { const X = dx / r * w, Y = dy / r * w, Z = dz / r * w; X > 0 ? out[0] += X : out[3] -= X; Y > 0 ? out[1] += Y : out[4] -= Y; Z > 0 ? out[2] += Z : out[5] -= Z; }
    }
  };
  parentPort.on('message', ({ job, a, b, src, dst }) => {
    const V = src < 0 ? null : vol[src], O = vol[dst], q = new Float64Array(6);
    if (job === 'vol') for (let m = a; m < b; m++) {
      if (solid[m]) continue; const i = m % nx, j = ((m / nx) | 0) % ny, l = (m / nx / ny) | 0, x = x0 + i * STEP, y = y0 + j * G.sy, z = z0 + l * STEP; q.fill(0); direct(x, y, z, q);
      const w = 4 / D.length; for (const d of D) { const L = gather(V, x, y, z, d); if (L <= 0) continue; const e = L * w; d[0] > 0 ? q[0] += e * d[0] : q[3] -= e * d[0]; d[1] > 0 ? q[1] += e * d[1] : q[4] -= e * d[1]; d[2] > 0 ? q[2] += e * d[2] : q[5] -= e * d[2]; }
      for (let k = 0; k < 6; k++) O[m * 6 + k] = q[k];
    }
    else for (let m = a; m < b; m++) {
      if (fsolid[m]) continue; const x = B[0] + ((m % G.fw) + 0.5) * FSTEP, z = B[1] + (((m / G.fw) | 0) + 0.5) * FSTEP, o = [0], Y = fy(x, z) + 0.004; direct(x, Y, z, o, true); let s = 0; for (const d of FD) { const L = gather(V, x, Y, z, d); if (L > 0) s += L; } floor[m] = o[0] + s / FD.length;
    }
    parentPort.postMessage(1);
  });
}

// ===== PNG 쓰기 =====
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return b => { let c = 0xffffffff; for (const v of b) c = t[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
function png(w, h, ch, data) {
  const raw = Buffer.alloc((w * ch + 1) * h); for (let y = 0; y < h; y++) { const o = y * (w * ch + 1); raw[o] = y ? 2 : 1; for (let x = 0; x < w * ch; x++) { const v = data[y * w * ch + x], p = y ? data[(y - 1) * w * ch + x] : x >= ch ? data[y * w * ch + x - ch] : 0; raw[o + 1 + x] = v - p; } }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(CRC(b)); return Buffer.concat([l, b, c]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ch === 3 ? 2 : 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

async function main() {
  const id = process.argv[2] || 'class', fast = process.argv.includes('--fast'), t0 = Date.now(), { readKit } = await import('file://' + path.join(HIDE, 'world.js').replace(/\\/g, '/')), { NEWMAPS } = await import('file://' + path.join(HIDE, 'maps.js').replace(/\\/g, '/'));
  const kb = fs.readFileSync(path.join(HIDE, 'kit.bin')), W = NEWMAPS[id].build(readKit(kb.buffer.slice(kb.byteOffset, kb.byteOffset + kb.length))), M = NEWMAPS[id], cfg = { sky: 5.2, lamp: 13, sun: 1.5, glow: 0.5, lampGlow: 0.7, lift: 0.24, k: 1.18, g: 0.84, ...(M.light || {}) };
  const sh = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT)), cast = sh(Float32Array, W.cast.length * 7); W.cast.forEach((c, i) => cast.set(c.slice(0, 7), i * 7));
  const B = [-20, -11, 20, 11], ny = Math.round(W.H / STEP), G = { nx: 160, ny, nz: 88, x0: -20 + STEP / 2, y0: STEP / 2, z0: -11 + STEP / 2, sy: STEP, fw: 800, fh: 440 }, NV = G.nx * G.ny * G.nz, NF = G.fw * G.fh;
  const vol = [sh(Float32Array, NV * 6), sh(Float32Array, NV * 6)], solid = sh(Uint8Array, NV), floor = sh(Float32Array, NF), fsolid = sh(Uint8Array, NF), inBox = (x, y, z, e = 0) => { for (const c of W.cast) if (x > c[0] - e && x < c[3] + e && y > c[1] - e && y < c[4] + e && z > c[2] - e && z < c[5] + e) return true; return false; };
  for (let m = 0; m < NV; m++) solid[m] = inBox(G.x0 + (m % G.nx) * STEP, G.y0 + (((m / G.nx) | 0) % ny) * STEP, G.z0 + ((m / G.nx / ny) | 0) * STEP, 0.004) ? 1 : 0;
  for (let m = 0; m < NF; m++) { const x = B[0] + ((m % G.fw) + 0.5) * FSTEP, z = B[1] + (((m / G.fw) | 0) + 0.5) * FSTEP, s = W.stage; fsolid[m] = inBox(x, (s && z < s[1] && Math.abs(x) < s[0] ? s[2] : 0) + 0.03, z) ? 1 : 0; }
  // 낮은 천장 판에 든 점은 옆과 아래를 볼 때 바로 아래 방의 빛을 써요. 그 위는 바깥
  const roof = new Uint8Array(NV), sky = new Uint8Array(NV); for (let m = 0; m < NV; m++) { const x = G.x0 + (m % G.nx) * STEP, j = ((m / G.nx) | 0) % ny, y = G.y0 + j * STEP, z = G.z0 + ((m / G.nx / ny) | 0) * STEP; for (const [a, b, c, d, h] of W.roofs) if (x > a && x < c && z > b && z < d && y > h) { if (y < h + STEP) roof[m] = 1; else sky[m] = 1; } }
  // 빛나는 조각: 자리 3, 방향 3, 넓이, 세기
  const li = []; for (const w of W.wins) { const X = w.ax === 'x', nu = 8, nv = 6, a = (w.q - w.p) * (w.y1 - w.y0) / nu / nv; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = w.p + (w.q - w.p) * (i + 0.5) / nu, y = w.y0 + (w.y1 - w.y0) * (j + 0.5) / nv; li.push(...(X ? [w.c + w.s * 0.16, y, u, -w.s, 0, 0] : [u, y, w.c + w.s * 0.16, 0, 0, -w.s]), a, cfg.sky * (0.75 + 0.5 * (j + 0.5) / nv), 0); } }
  for (const [x0, z0, x1, z1, y, kk = 1] of W.lamps) { const L = x1 - x0 > z1 - z0; for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; li.push(L ? x0 + (x1 - x0) * t : (x0 + x1) / 2, y - 0.056, L ? (z0 + z1) / 2 : z0 + (z1 - z0) * t, 0, -1, 0, (x1 - x0) * (z1 - z0) / 6, cfg.lamp * kk, 0); } }
  const lights = sh(Float32Array, li.length); lights.set(li); const suns = W.suns.map(d => { const l = Math.hypot(...d); return d.map(v => v / l); });
  const nw = Math.max(2, Math.min(20, os.cpus().length - 3)), P = Array.from({ length: nw }, () => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { cast, B, G, vol, solid, floor, fsolid, lights, suns, sunE: cfg.sun, dirs: fast ? 160 : 512, fdirs: fast ? 64 : 256, stage: W.stage } }); w.on('error', e => { console.error(e); process.exit(1); }); return w; });
  const run = (job, total, size, src, dst) => new Promise(ok => { let next = 0, left = 0; const give = w => { if (next >= total) return; const a = next, b = Math.min(total, a + size); next = b; left++; w.postMessage({ job, a, b, src, dst }); }; for (const w of P) { w.removeAllListeners('message'); w.on('message', () => { left--; give(w); if (!left && next >= total) ok(); }); give(w); } });
  // 물건 속에 든 점은 그 방향으로 가장 가까운 바깥 점의 값으로 채워요 (벽 너머 빛이 새지 않게)
  const at = (i, j, l) => (l * ny + j) * G.nx + i, DIR = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
  const OUT = 0.62, fill = V => { for (let l = 0; l < G.nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < G.nx; i++) { const m = at(i, j, l); if (!solid[m] && !roof[m]) continue; for (let k = 0; k < 6; k++) { let v = -1; if (roof[m]) { V[m * 6 + k] = k === 1 ? 0.75 : V[at(i, j - 1, l) * 6 + k]; continue; } for (let s = 1; s <= 8 && v < 0; s++) { const a = i + DIR[k][0] * s, b = j + DIR[k][1] * s, c = l + DIR[k][2] * s; if (a < 0 || b < 0 || c < 0 || a >= G.nx || b >= ny || c >= G.nz) { v = OUT; break; } const q = at(a, b, c); if (!solid[q]) v = V[q * 6 + k]; } if (v < 0) { let s = 0, n = 0; for (let r = 1; r <= 3 && !n; r++) for (let c = -r; c <= r; c++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const I = i + a, J = j + b, K = l + c; if (I < 0 || J < 0 || K < 0 || I >= G.nx || J >= ny || K >= G.nz) continue; const q = at(I, J, K); if (!solid[q]) { s += V[q * 6 + k]; n++; } } v = n ? s / n : 0.5; } V[m * 6 + k] = v; } } };
  let src = -1; const passes = fast ? 3 : 4; for (let p = 0; p < passes; p++) { const dst = p & 1; await run('vol', NV, 512, src, dst); fill(vol[dst]); src = dst; }
  await run('floor', NF, 1600, src, 0); P.forEach(w => w.terminate()); const V = vol[src];
  // 바닥: 물건 밑은 둘레 값으로 채우고 살짝 고르기
  let F = Float32Array.from(floor), ok = Uint8Array.from(fsolid, v => v ? 0 : 1); for (let r = 0; r < 14; r++) { const F2 = F.slice(), k2 = ok.slice(); for (let m = 0; m < NF; m++) { if (ok[m]) continue; const x = m % G.fw, z = (m / G.fw) | 0; let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= G.fw || Z >= G.fh) continue; const q = Z * G.fw + X; if (ok[q]) { s += F[q]; n++; } } if (n) { F2[m] = s / n; k2[m] = 1; } } F = F2; ok = k2; }
  const F3 = F.slice(); for (let m = 0; m < NF; m++) { if (fsolid[m]) continue; const x = m % G.fw, z = (m / G.fw) | 0; let s = F[m] * 4, n = 4; for (const [a, b, w] of [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) { const X = x + a, Z = z + b, q = Z * G.fw + X; if (X < 0 || Z < 0 || X >= G.fw || Z >= G.fh || fsolid[q]) continue; s += F[q] * w; n += w; } F3[m] = s / n; }
  // 그늘을 들어 올려요: 어두운 구석도 무늬와 색이 잘 보이게
  const up = v => cfg.lift + cfg.k * Math.pow(Math.max(0, v), cfg.g); for (let i = 0; i < V.length; i++) V[i] = up(V[i]); for (let m = 0; m < NV; m++) if (sky[m]) for (let k = 0; k < 6; k++) V[m * 6 + k] = [0.88, 1, 0.95, 0.88, 0.6, 0.95][k]; for (let i = 0; i < NF; i++) F3[i] = up(F3[i]);
  // 창과 등 앞은 환하게 (유리와 등이 빛나 보이도록. 거기 붙은 몸도 똑같이 환해져요)
  const soft = (v, a, b, e) => Math.min(1, Math.max(0, Math.min(v - a, b - v) / e + 0.5));
  for (let l = 0; l < G.nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < G.nx; i++) {
    const m = at(i, j, l), x = G.x0 + i * STEP, y = G.y0 + j * STEP, z = G.z0 + l * STEP;
    for (const w of W.wins) { const d = (w.c - (w.ax === 'x' ? x : z)) * w.s - 0.15; if (d > 0.75 || d < -0.4) continue; const u = w.ax === 'x' ? z : x, g = soft(u, w.p, w.q, 0.3) * soft(y, w.y0, w.y1, 0.3) * (1 - Math.max(0, d - 0.12) / 0.63); if (g > 0) V[m * 6 + (w.ax === 'x' ? (w.s > 0 ? 3 : 0) : w.s > 0 ? 5 : 2)] += cfg.glow * g; }
    for (const [x0, z0, x1, z1, ly] of W.lamps) { if (y > ly || y < ly - 0.45) continue; const g = soft(x, x0, x1, 0.3) * soft(z, z0, z1, 0.3); if (g > 0) V[m * 6 + 4] += cfg.lampGlow * g; }
  }
  const sm = []; for (let m = 0; m < NF; m += 37) if (!fsolid[m]) sm.push(F3[m]); sm.sort((a, b) => a - b); const wl = []; for (let m = 0; m < NV; m += 53) if (!solid[m]) for (const k of [0, 2, 3, 5]) wl.push(V[m * 6 + k]); wl.sort((a, b) => a - b); const pc = (a, q) => a[Math.floor((a.length - 1) * q)];
  const MAX = 1.9, e8 = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / MAX) * 255))), A = Buffer.alloc(NV * 3), N = Buffer.alloc(NV * 3), FB = Buffer.alloc(NF);
  for (let j = 0; j < ny; j++) for (let l = 0; l < G.nz; l++) for (let i = 0; i < G.nx; i++) { const m = at(i, j, l), o = ((j * G.nz + l) * G.nx + i) * 3; for (let k = 0; k < 3; k++) { A[o + k] = e8(V[m * 6 + k]); N[o + k] = e8(V[m * 6 + 3 + k]); } } for (let m = 0; m < NF; m++) FB[m] = e8(F3[m]);
  const out = k => path.join(HIDE, 'light', id + k); fs.mkdirSync(path.join(HIDE, 'light'), { recursive: true }); fs.writeFileSync(out('_p.png'), png(G.nx, G.nz * ny, 3, A)); fs.writeFileSync(out('_n.png'), png(G.nx, G.nz * ny, 3, N)); fs.writeFileSync(out('_f.png'), png(G.fw, G.fh, 1, FB));
  fs.writeFileSync(out('.json'), JSON.stringify({ nx: G.nx, ny, nz: G.nz, step: STEP, x0: G.x0, y0: G.y0, z0: G.z0, fx: B[0], fz: B[1], fw: B[2] - B[0], fh: B[3] - B[1], gain: MAX }));
  console.log(id, ((Date.now() - t0) / 1000).toFixed(1) + 's', nw + '갈래', '바닥', [0.05, 0.25, 0.5, 0.75, 0.95].map(q => pc(sm, q).toFixed(2)).join(' '), '옆면', [0.05, 0.25, 0.5, 0.75, 0.95].map(q => pc(wl, q).toFixed(2)).join(' '), ['_p.png', '_n.png', '_f.png'].map(k => (fs.statSync(out(k)).size / 1024 | 0) + 'KB').join(' '));
}
if (isMainThread) main(); else work(workerData);

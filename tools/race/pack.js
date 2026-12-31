// 블렌더에서 나온 것(tools/race/out/*.bin)을 게임이 받는 두 파일로 묶음:  node tools/race/pack.js
//   race/models/race.gz : 가까이 볼 모형,  race/models/lite.gz : 가벼운 모형(이름~, 휴대폰과 멀리)
//   lite.bin 은 압축을 못 푸는 옛 브라우저용
// 작게 받으려고 자리는 16비트로 줄이고, 앞 값과의 차이를 바이트 줄로 나눠 적음 (푸는 곳은 race/blend.js 의 load)
const fs = require('fs'), path = require('path'), zlib = require('zlib'), IN = path.join(__dirname, 'out'), OUT = path.join(__dirname, '../../race/models'), S = { race: {}, lite: {} };
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(IN).filter(f => f.endsWith('.bin')).sort()) {
  const b = fs.readFileSync(path.join(IN, f)), n = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + n)), dv = new DataView(b.buffer, b.byteOffset, b.length);
  for (const k in H) {
    const q = H[k], at = 4 + n + q.o, map = new Map(), I = [], src = [];
    for (let i = 0; i < q.n; i++) { const v = dv.getUint32(at + q.v * 24 + i * 4, true); if (!map.has(v)) { map.set(v, src.length); src.push(v); } I.push(map.get(v)); }      // 쓰는 차례로 다시 늘어놓으면 더 잘 줄어듦
    const P = [0, 1, 2].map(a => src.map(v => dv.getFloat32(at + v * 24 + a * 4, true))), B = [...Array(11).keys()].map(a => src.map(v => b[at + v * 24 + (a < 3 ? 12 + a : 13 + a)]));
    S[k.endsWith('~') ? 'lite' : 'race'][k] = { n: src.length, I, P, B };
  }
}
const d8 = a => { let p = 0; return Buffer.from(a.map(v => { const d = (v - p) & 255; p = v; return d; })); };
const d16 = a => { let p = 0; const L = Buffer.alloc(a.length), h = Buffer.alloc(a.length); a.forEach((v, i) => { const d = (v - p << 16) >> 16, z = d < 0 ? -2 * d - 1 : 2 * d; p = v; L[i] = z & 255; h[i] = z >> 8; }); return Buffer.concat([L, h]); };
for (const name in S) {
  const head = {}, blob = []; let o = 0, tri = 0;
  for (const k of Object.keys(S[name]).sort()) {
    const { n, I, P, B } = S[name][k], lo = P.map(a => a.reduce((x, y) => Math.min(x, y))), hi = P.map(a => a.reduce((x, y) => Math.max(x, y))), st = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535; if (n > 65535) throw Error(k + ' 점이 너무 많음');
    const d = Buffer.concat([...P.map((a, i) => d16(a.map(v => Math.round((v - lo[i]) / st)))), ...B.map(d8), d16(I)]); head[k] = { v: n, n: I.length, o, b: [...lo.map(v => +v.toFixed(5)), +st.toPrecision(7)] }; blob.push(d); o += d.length; tri += I.length / 3;
  }
  const j = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32LE(j.length); const r = Buffer.concat([l, j, ...blob]), z = zlib.gzipSync(r, { level: 9 }); fs.writeFileSync(path.join(OUT, name + '.gz'), z); if (name === 'lite') fs.writeFileSync(path.join(OUT, 'lite.bin'), r);
  console.log(name, blob.length + '개', (r.length >> 10) + 'KB, 줄여서', (z.length >> 10) + 'KB, 삼각형', tri);
}
const miss = Object.keys(S.race).filter(k => !S.lite[k + '~']); if (miss.length) console.log('가벼운 짝이 없는 것:', miss.join());
if (process.env.ALL) console.log(Object.keys(S.race).map(k => k + ' ' + S.race[k].I.length / 3 + '/' + (S.lite[k + '~'] ? S.lite[k + '~'].I.length / 3 : 0)).join('  '));

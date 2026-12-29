// 노래 파일: 파일 정보(만든 사람 이름 등)를 지우고, 소리 크기를 잰다. 소리를 다시 압축하지 않아 음질은 그대로다.
//   node song.js look <파일…>                 소리 크기(LUFS), 길이, 처음과 끝의 크기, 남은 파일 정보
//   node song.js make <받은 파일> <새 파일> <칸>   파일 정보를 지우고 크기를 칸만큼 바꾼다 (한 칸 1.5 dB, 줄일 때는 음수)
const fs = require('fs'), path = require('path'), [, , what, ...A] = process.argv;
const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000];
function frames(b) {                             // 소리 조각만 골라낸다 (앞뒤의 ID3, APE 정보는 빠진다)
  let i = 0; if (b.toString('latin1', 0, 3) === 'ID3') i = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) + (b[5] & 16 ? 10 : 0); const L = []; let skip = 0;
  const len = i => { if (i + 4 > b.length || b[i] !== 255 || (b[i + 1] & 0xfe) !== 0xfa) return 0; const br = b[i + 2] >> 4, sr = (b[i + 2] >> 2) & 3; return !br || br === 15 || sr === 3 ? 0 : Math.floor(144000 * BR[br] / SR[sr]) + ((b[i + 2] >> 1) & 1); };
  while (i < b.length - 4) { const n = len(i); if (n && i + n <= b.length && (i + n + 4 > b.length || len(i + n) || L.length)) { L.push(b.subarray(i, i + n)); i += n; } else { i++; skip++; } } return { L, skip };
}
const isInfo = f => { const t = f.toString('latin1', 4, 60); return t.includes('Xing') || t.includes('Info'); };
if (what === 'make') {
  const [src, dst, k] = A, { L, skip } = frames(fs.readFileSync(src)), d = Math.round(+k || 0); let crc = 0, lo = 255, hi = 0; const out = L.map(f => Buffer.from(f));
  for (const f of out) {
    if (isInfo(f)) { const at = f.toString('latin1').indexOf('LAME'); if (at > 0) f.fill(0, at + 9 + 2, at + 9 + 10); continue; } if (!(f[1] & 1)) { crc++; continue; } const mono = f[3] >> 6 === 3, ch = mono ? 1 : 2; let p = 32 + 9 + (mono ? 5 + 4 : 3 + 8);
    for (let g = 0; g < 2 * ch; g++, p += 59) { const q = p + 21; let v = 0; for (let i = 0; i < 8; i++) v = v * 2 + ((f[(q + i) >> 3] >> (7 - ((q + i) & 7))) & 1); if (!v) continue; v = Math.max(1, Math.min(255, v + d)); lo = Math.min(lo, v); hi = Math.max(hi, v); for (let i = 0; i < 8; i++) { const o = q + i, m = 1 << (7 - (o & 7)); f[o >> 3] = (v >> (7 - i)) & 1 ? f[o >> 3] | m : f[o >> 3] & ~m; } }
  }
  if (crc && d) { console.log('검사 숫자가 있는 파일이라 크기를 바꿀 수 없음', crc); process.exit(1); }
  fs.writeFileSync(dst, Buffer.concat(out)); console.log(path.basename(dst), '조각', L.length, '건너뛴 바이트', skip, '크기', (d * 1.5).toFixed(1) + 'dB', '값', lo, hi);
} else (async () => {
  const { puppeteer, CHROME } = require('./lib'), br = await puppeteer.launch({ executablePath: CHROME, headless: true }); try {
    await Promise.all(A.map(async f => { const b = fs.readFileSync(f), page = await br.newPage(), t = b.toString('latin1'), tag = ['ID3', 'TPE1', 'TIT2', 'WOAS', 'COMM', 'TXXX', 'APIC', 'APETAG', 'suno', 'Suno'].filter(k => k === 'ID3' ? t.startsWith(k) : k === 'suno' || k === 'Suno' || b.length < 0 ? t.includes(k) : t.slice(0, 4096).includes(k) || t.slice(-4096).includes(k)); if (t.slice(-128, -125) === 'TAG') tag.push('TAG');
      const r = await page.evaluate(async s => {
        const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)), a = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(u.buffer), n = a.length, H = 19200, S = 4800, ch = [0, Math.min(1, a.numberOfChannels - 1)].map(k => a.getChannelData(k)); let peak = 0;
        const bi = (x, [b0, b1, b2, a1, a2]) => { const y = new Float64Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = x[i], w = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = w; y[i] = w; } return y; };
        const K = ch.map(x => { for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i])); return bi(bi(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); });
        const P = []; for (let i = 0; i + H <= n; i += S) { let e = 0; for (const y of K) for (let j = i; j < i + H; j++) e += y[j] * y[j]; P.push(e / H); } const lu = e => -0.691 + 10 * Math.log10(e + 1e-12), mean = L => L.reduce((a, b) => a + b, 0) / (L.length || 1); let G = P.filter(e => lu(e) > -70); const th = lu(mean(G)) - 10; G = G.filter(e => lu(e) > th);
        let a0 = 0; while (a0 < n && Math.abs(ch[0][a0]) < 0.003) a0++; let a1 = n - 1; while (a1 > 0 && Math.abs(ch[0][a1]) < 0.003) a1--; const at = (s, l) => lu(mean(P.slice(Math.max(0, Math.round(s * 10)), Math.round((s + l) * 10)))).toFixed(1), D = n / 48000;
        return { LUFS: +lu(mean(G)).toFixed(2), 길이: +D.toFixed(1), 최고: +(20 * Math.log10(peak)).toFixed(1), 앞빈틈: +(a0 / 48000).toFixed(2), 뒤빈틈: +((n - a1) / 48000).toFixed(2), 처음2초: at(0, 2), 끝6초: [at(D - 6.5, 2), at(D - 4.5, 2), at(D - 2.5, 2)].join(' ') };
      }, b.toString('base64')); console.log(path.basename(f).padEnd(24), JSON.stringify(r), '정보', tag.join(',') || '없음'); }));
  } finally { await br.close(); }
})().catch(e => { console.error('FAIL', e.message.slice(0, 300)); process.exit(1); });

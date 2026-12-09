// node build.mjs in.glb outdir [--lo 0.25] [--tex 1024] [--ov json-of-joint-overrides]
import * as L from './lib.mjs';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
const [inp, outdir] = process.argv.slice(2); const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i+1] : null; };
const LO = +(arg('--lo') || 0.2), TEX = +(arg('--tex') || 1024), ov = arg('--ov') ? JSON.parse(arg('--ov')) : {};
const prims = await L.loadMerged(inp); L.normalize(prims, { flip: !process.argv.includes('--noflip') });
// texture atlas: distinct images in a row (each TEX x TEX), plus white column for untextured prims
const imgs = []; for (const p of prims) if (p.tex && !imgs.some(q => q.img === p.tex.img)) imgs.push(p.tex);
const cells = imgs.length + 1, cols = Math.ceil(Math.sqrt(cells)), rows = Math.ceil(cells / cols), cs = TEX / cols;
// merge
let nv = 0; for (const p of prims) nv += p.P.length/3;
const P = new Float32Array(nv*3), N = new Float32Array(nv*3), U = new Float32Array(nv*2), C = new Float32Array(nv*3), Is = []; let o = 0, uvBad = 0;
for (const p of prims) {
  const n = p.P.length/3; P.set(p.P, o*3); N.set(p.N, o*3);
  const ci = p.tex ? imgs.findIndex(q => q.img === p.tex.img) : imgs.length, cx = ci % cols, cy = Math.floor(ci / cols);
  for (let i = 0; i < n; i++) {
    let u = p.tex ? p.U[i*2] : 0.5, v = p.tex ? p.U[i*2+1] : 0.5; if (u < -0.001 || u > 1.001 || v < -0.001 || v > 1.001) uvBad++;
    u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v));
    U[(o+i)*2] = (cx + 0.004 + u * 0.992) / cols; U[(o+i)*2+1] = (cy + 0.004 + v * 0.992) / rows;   // glTF uv: v down from top-left
    C.set(p.color.slice(0,3), (o+i)*3);
  }
  for (const i of p.I) Is.push(i+o); o += n;
}
if (uvBad) console.log('WARN uv out of range', uvBad);
// weld identical positions? keep as is.
const Jr = L.estimateRest(prims, ov);
const { BI, BW } = L.weights(P, Jr);
let I = Uint32Array.from(Is);
// optimise & simplify
await MeshoptSimplifier.ready;
const pos = P;
const target = Math.floor(I.length * LO / 3) * 3;
const [loI, err] = MeshoptSimplifier.simplify(I, pos, 3, target, 0.05, ['LockBorder']);
console.log('verts', nv, 'tris', I.length/3, 'lo tris', loI.length/3, 'err', err.toFixed(4), 'images', imgs.length);
// atlas
fs.mkdirSync(outdir, { recursive: true });
const comps = await Promise.all(imgs.map(async (t, i) => ({ input: await sharp(Buffer.from(t.img)).resize(Math.round(cs), Math.round(cs)).toBuffer(), left: Math.round((i % cols) * cs), top: Math.round(Math.floor(i / cols) * cs) })));
const wi = imgs.length; comps.push({ input: await sharp({ create: { width: Math.round(cs), height: Math.round(cs), channels: 3, background: '#ffffff' } }).png().toBuffer(), left: Math.round((wi % cols) * cs), top: Math.round(Math.floor(wi / cols) * cs) });
await sharp({ create: { width: TEX, height: Math.round(rows * cs), channels: 3, background: '#808080' } }).composite(comps).jpeg({ quality: 82 }).toFile(outdir + '/soldier.jpg');
// pack
const q16 = new Int16Array(nv*3); const S = 2.0 / 32767; for (let i = 0; i < nv*3; i++) q16[i] = Math.round(P[i] / S);
const n8 = new Int8Array(nv*4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) n8[i*4+k] = Math.round(N[i*3+k] * 127);
const u16 = new Uint16Array(nv*2); for (let i = 0; i < nv*2; i++) u16[i] = Math.round(U[i] * 65535);
const c8 = new Uint8Array(nv*4); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) c8[i*4+k] = Math.round(Math.min(1, C[i*3+k]) * 255); c8[i*4+3] = 255; }
const big = nv > 65535, idx = big ? I : Uint16Array.from(I), lidx = big ? loI : Uint16Array.from(loI);
const parts = [['pos', q16, 3, S], ['nor', n8, 4], ['uv', u16, 2], ['col', c8, 4], ['bi', BI, 4], ['bw', BW, 4], ['idx', idx, 1], ['lo', lidx, 1]];
const head = { v: 1, nv, rest: Jr.flat().map(x => +x.toFixed(4)), big, parts: [] };
let off = 0; for (const [name, a, size, sc] of parts) { head.parts.push({ name, off, n: a.length, size, sc }); off += Math.ceil(a.byteLength / 4) * 4; }
let hs = JSON.stringify(head); while ((hs.length + 8) % 4) hs += ' ';
const buf = Buffer.alloc(8 + hs.length + off); buf.write('SLD1', 0); buf.writeUInt32LE(hs.length, 4); buf.write(hs, 8);
let p0 = 8 + hs.length; for (const [, a] of parts) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(buf, p0); p0 += Math.ceil(a.byteLength / 4) * 4; }
fs.writeFileSync(outdir + '/soldier.bin', buf);
console.log('bin', buf.length, 'jpg', fs.statSync(outdir + '/soldier.jpg').size);

// node obj.mjs in.glb atlas.jpg outdir  → Mixamo 용 OBJ(+MTL+텍스처), +z 앞, y 위, 미터
import * as L from './lib.mjs';
import fs from 'fs';
const [inp, atlas, outdir] = process.argv.slice(2);
const prims = await L.loadMerged(inp); L.normalize(prims, { flip: false });
const imgs = []; for (const p of prims) if (p.tex && !imgs.some(q => q.img === p.tex.img)) imgs.push(p.tex);
const cells = imgs.length + 1, cols = Math.ceil(Math.sqrt(cells)), rows = Math.ceil(cells / cols);
let v = [], vt = [], vn = [], f = [], o = 0;
for (const p of prims) {
  const n = p.P.length / 3, ci = p.tex ? imgs.findIndex(q => q.img === p.tex.img) : imgs.length, cx = ci % cols, cy = Math.floor(ci / cols);
  for (let i = 0; i < n; i++) {
    v.push(`v ${p.P[i*3].toFixed(5)} ${p.P[i*3+1].toFixed(5)} ${p.P[i*3+2].toFixed(5)}`);
    vn.push(`vn ${p.N[i*3].toFixed(4)} ${p.N[i*3+1].toFixed(4)} ${p.N[i*3+2].toFixed(4)}`);
    let u = p.tex ? p.U[i*2] : 0.5, w = p.tex ? p.U[i*2+1] : 0.5; u = Math.min(1, Math.max(0, u)); w = Math.min(1, Math.max(0, w));
    const U = (cx + 0.004 + u * 0.992) / cols, V = (cy + 0.004 + w * 0.992) / rows;
    vt.push(`vt ${U.toFixed(5)} ${(1 - V).toFixed(5)}`);
  }
  for (let i = 0; i < p.I.length; i += 3) { const a = p.I[i]+o+1, b = p.I[i+1]+o+1, c = p.I[i+2]+o+1; f.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`); }
  o += n;
}
fs.mkdirSync(outdir, { recursive: true });
fs.writeFileSync(outdir + '/soldier.mtl', 'newmtl body\nKd 1 1 1\nmap_Kd soldier.jpg\n');
fs.writeFileSync(outdir + '/soldier.obj', ['mtllib soldier.mtl', 'o soldier', ...v, ...vt, ...vn, 'usemtl body', ...f].join('\n') + '\n');
fs.copyFileSync(atlas, outdir + '/soldier.jpg');
let mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9]; for (const p of prims) for (let i = 0; i < p.P.length; i++) { mn[i%3] = Math.min(mn[i%3], p.P[i]); mx[i%3] = Math.max(mx[i%3], p.P[i]); }
console.log('verts', o, 'tris', f.length, 'bbox', mn.map(x=>x.toFixed(2)), mx.map(x=>x.toFixed(2)));

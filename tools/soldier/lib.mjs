import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
export const BONES = [[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]];
export const BONE_R = [0.13,0.085,0.055,0.045,0.055,0.045,0.085,0.06,0.085,0.06];
export const NB = 12;
const HEIGHT = 1.79;
// ---- load: merge all mesh primitives into one list (body frame: x right, y up, front -z)
export async function loadMerged(path) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(path);
  const prims = [];
  for (const n of doc.getRoot().listNodes()) {
    const m = n.getMesh(); if (!m) continue;
    const W = n.getSkin() ? [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1] : n.getWorldMatrix();
    for (const p of m.listPrimitives()) {
      const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0'), idx = p.getIndices();
      const nv = pos.getCount(), P = new Float32Array(nv*3), N = new Float32Array(nv*3), U = new Float32Array(nv*2);
      const t = [0,0,0];
      for (let i = 0; i < nv; i++) {
        pos.getElement(i, t); const x = t[0], y = t[1], z = t[2];
        P[i*3] = W[0]*x+W[4]*y+W[8]*z+W[12]; P[i*3+1] = W[1]*x+W[5]*y+W[9]*z+W[13]; P[i*3+2] = W[2]*x+W[6]*y+W[10]*z+W[14];
        if (nor) { nor.getElement(i, t); const a=t[0],b=t[1],c=t[2]; let nx=W[0]*a+W[4]*b+W[8]*c, ny=W[1]*a+W[5]*b+W[9]*c, nz=W[2]*a+W[6]*b+W[10]*c; const l=Math.hypot(nx,ny,nz)||1; N[i*3]=nx/l;N[i*3+1]=ny/l;N[i*3+2]=nz/l; }
        if (uv) { uv.getElement(i, t); U[i*2] = t[0]; U[i*2+1] = t[1]; }
      }
      const I = idx ? Uint32Array.from(idx.getArray()) : Uint32Array.from({length: nv}, (_, i) => i);
      const mat = p.getMaterial(), tex = mat?.getBaseColorTexture();
      prims.push({ P, N, U, I, hasN: !!nor, color: mat?.getBaseColorFactor() || [1,1,1,1], tex: tex ? { img: tex.getImage(), mime: tex.getMimeType(), size: tex.getSize(), name: tex.getName() } : null, matName: mat?.getName() });
    }
  }
  return prims;
}
// orient (+z front in glTF -> -z), scale to HEIGHT, feet at 0, centred
export function normalize(prims, opt = {}) {
  let mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9];
  for (const p of prims) for (let i = 0; i < p.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p.P[i+k]); mx[k] = Math.max(mx[k], p.P[i+k]); }
  const s = HEIGHT / (mx[1] - mn[1]), cx = (mn[0]+mx[0])/2, cz = (mn[2]+mx[2])/2, flip = opt.flip ?? true;
  for (const p of prims) for (let i = 0; i < p.P.length; i += 3) {
    let x = (p.P[i]-cx)*s, y = (p.P[i+1]-mn[1])*s, z = (p.P[i+2]-cz)*s;
    if (flip) { x = -x; z = -z; p.N[i] = -p.N[i]; p.N[i+2] = -p.N[i+2]; }
    p.P[i] = x; p.P[i+1] = y; p.P[i+2] = z;
  }
  return { scale: s };
}
// ---- vector helpers
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(...a), nrm=a=>mul(a,1/(len(a)||1e-9)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export { sub, add, mul, dot, len, nrm, cross };
function allVerts(prims) { const out = []; for (const p of prims) for (let i = 0; i < p.P.length; i += 3) out.push([p.P[i],p.P[i+1],p.P[i+2]]); return out; }
function centroid(V, f) { let s=[0,0,0], n=0; for (const v of V) if (f(v)) { s=add(s,v); n++; } return n ? mul(s,1/n) : null; }
// ---- estimate the 15 rest joints (A/T pose)
export function estimateRest(prims, ov = {}) {
  const V = allVerts(prims), H = HEIGHT, J = [];
  const band = (y0, y1, side) => centroid(V, v => v[1] >= y0*H && v[1] <= y1*H && (side ? v[0]*side > 0.02 : true) && Math.abs(v[0]) < 0.3);
  const footR = band(0.0, 0.05, 1), footL = band(0.0, 0.05, -1);
  const kneeR = band(0.25, 0.30, 1), kneeL = band(0.25, 0.30, -1);
  const thR = band(0.40, 0.44, 1), thL = band(0.40, 0.44, -1);
  const chest = centroid(V, v => v[1] > 0.78*H && v[1] < 0.82*H && Math.abs(v[0]) < 0.12);
  const head = centroid(V, v => v[1] > 0.88*H && v[1] < 0.95*H && Math.abs(v[0]) < 0.12);
  const pelvisZ = (thR[2] + thL[2]) / 2;
  J[0] = [0, 0.525*H, pelvisZ]; J[1] = [0, 0.805*H, chest[2]]; J[2] = [0, 0.915*H, head[2]];
  J[9] = [thR[0], 0.515*H, thR[2]]; J[12] = [thL[0], 0.515*H, thL[2]];
  J[10] = [kneeR[0], 0.27*H, kneeR[2]]; J[13] = [kneeL[0], 0.27*H, kneeL[2]];
  J[11] = [footR[0], 0.025*H, footR[2] + 0.03]; J[14] = [footL[0], 0.025*H, footL[2] + 0.03];
  for (const sd of [1, -1]) {
    const sh = [sd*0.106*H, 0.795*H, chest[2]];
    let tip = null, best = -1; for (const v of V) if (v[1] > 0.3*H && v[0]*sd > best) { best = v[0]*sd; tip = v; }
    const d = nrm(sub(tip, sh)); let palm = sub(tip, mul(d, 0.09));
    const near = (c, r) => centroid(V, v => len(sub(v, c)) < r) || c;
    palm = near(palm, 0.06);
    let elb = add(sh, mul(sub(palm, sh), 0.5)); elb = near(elb, 0.07);
    const o = sd > 0 ? 3 : 6; J[o] = sh; J[o+1] = elb; J[o+2] = palm;
  }
  Object.assign(J, ov);
  return J;
}
// ---- bone frames. J: flat 45 array or list of 15 [x,y,z]. Returns per bone {o,X,Y,Z,L}
export function frames(Jin) {
  const g = i => Array.isArray(Jin[0]) ? Jin[i] : [Jin[i*3], Jin[i*3+1], Jin[i*3+2]];
  const F = [];
  const mk = (a, b, ref, fb) => { const o = g(a), d = sub(g(b), o), L = len(d), Y = mul(d, 1/(L||1e-9)); let r = ref; if (Math.abs(dot(r, Y)) > 0.98) r = fb; let Z = nrm(sub(r, mul(Y, dot(r, Y)))); const X = cross(Y, Z); return { o, X, Y, Z, L }; };
  const u = nrm(sub(g(1), g(0))), side = sub(g(3), g(6)), back = nrm(cross(side, u)), right = cross(u, back);
  F[0] = mk(0, 1, back, right);
  F[1] = mk(1, 2, F[0].Z, F[0].X);
  const hinge = (a, b, P) => { const f = mk(a, b, [0,0,1], [1,0,0]); const X = nrm(sub(P.X, mul(f.Y, dot(P.X, f.Y)))); return { o: f.o, X, Y: f.Y, Z: cross(X, f.Y), L: f.L }; };
  F[2] = mk(3, 4, F[0].Z, F[0].X); F[3] = hinge(4, 5, F[2]);
  F[4] = mk(6, 7, F[0].Z, F[0].X); F[5] = hinge(7, 8, F[4]);
  F[6] = mk(9, 10, F[0].Z, F[0].X); F[7] = hinge(10, 11, F[6]);
  F[8] = mk(12, 13, F[0].Z, F[0].X); F[9] = hinge(13, 14, F[8]);
  for (const [k, sh] of [[10, 7], [11, 9]]) {          // 발: 정강이가 서 있으면 땅에 평평하게, 누우면 정강이를 따라감
    const S = F[sh], a = Math.min(1, Math.max(0, (1 - Math.abs(S.Y[1]) - 0.45) / 0.4)), k2 = a * a * (3 - 2 * a);
    const d = nrm([S.Y[0] * k2, -1 + (S.Y[1] + 1) * k2, S.Y[2] * k2]), o = add(S.o, mul(S.Y, S.L));
    let r = add(mul(F[0].Z, 1 - k2), mul(S.Z, dot(F[0].Z, S.Z) < 0 ? -k2 : k2)); if (Math.abs(dot(r, d)) > 0.98) r = F[0].X; const Z = nrm(sub(r, mul(d, dot(r, d)))); F[k] = { o, X: cross(d, Z), Y: d, Z, L: 0.1 };
  }
  return F;
}
function segDist(p, a, b) { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1e-9))); return len(sub(p, add(a, mul(ab, t)))); }
// ---- weights: 2 bones per vertex
export function weights(P, Jr, temp = 0.018) {
  const nv = P.length / 3, BI = new Uint8Array(nv*4), BW = new Uint8Array(nv*4);
  for (let i = 0; i < nv; i++) {
    const p = [P[i*3], P[i*3+1], P[i*3+2]];
    const sc = BONES.map(([a, b], k) => segDist(p, Jr[a], Jr[b]) - BONE_R[k]);
    let b1 = 0, b2 = 1; if (sc[b2] < sc[b1]) [b1, b2] = [b2, b1];
    for (let k = 2; k < sc.length; k++) { if (sc[k] < sc[b1]) { b2 = b1; b1 = k; } else if (sc[k] < sc[b2]) b2 = k; }
    let w2 = Math.exp(-(sc[b2] - sc[b1]) / temp); w2 = w2 / (1 + w2);
    // only blend bones that are neighbours in the chain
    const nb = (x, y) => { const A = BONES[x], B = BONES[y]; return A[0]===B[0]||A[0]===B[1]||A[1]===B[0]||A[1]===B[1]|| (x===0) || (y===0); };
    if (!nb(b1, b2)) w2 = 0;
    // 발: 발목 아래는 발 뼈 (정강이와 섞음)
    const fy = Math.min(1, Math.max(0, (0.17 - p[1]) / 0.08)), fw = fy * fy * (3 - 2 * fy);
    if (fw > 0 && (b1 === 7 || b1 === 9 || b1 === 6 || b1 === 8)) { const sh = b1 === 6 || b1 === 7 ? 7 : 9; b1 = sh; b2 = sh === 7 ? 10 : 11; w2 = fw; }
    const w2b = Math.round(w2 * 255);
    BI[i*4] = b1; BI[i*4+1] = b2; BW[i*4] = 255 - w2b; BW[i*4+1] = w2b;
  }
  return { BI, BW };
}
// skin matrix (as function applying to a point / normal)
export function skinFns(restF, curF) {
  return restF.map((r, k) => { const c = curF[k], s = c.L / r.L;
    return { p: v => { const d = sub(v, r.o), lx = dot(d, r.X), ly = dot(d, r.Y) * s, lz = dot(d, r.Z); return add(c.o, add(add(mul(c.X, lx), mul(c.Y, ly)), mul(c.Z, lz))); },
             n: v => { const lx = dot(v, r.X), ly = dot(v, r.Y), lz = dot(v, r.Z); return add(add(mul(c.X, lx), mul(c.Y, ly)), mul(c.Z, lz)); } }; });
}
export function deform(P, N, BI, BW, restF, curF) {
  const S = skinFns(restF, curF), nv = P.length/3, Q = new Float32Array(nv*3), M = new Float32Array(nv*3);
  for (let i = 0; i < nv; i++) { const v = [P[i*3],P[i*3+1],P[i*3+2]], n = [N[i*3],N[i*3+1],N[i*3+2]]; let q=[0,0,0], m=[0,0,0];
    for (let k = 0; k < 2; k++) { const w = BW[i*4+k]/255; if (!w) continue; const f = S[BI[i*4+k]]; q = add(q, mul(f.p(v), w)); m = add(m, mul(f.n(n), w)); }
    Q.set(q, i*3); M.set(nrm(m), i*3); }
  return { Q, M };
}
// ---- simple software render: views = [{yaw, pitch}] ; returns PNG buffer. cols: per-vertex rgb (0..1) or null
export async function render(path, P, N, I, C, opts = {}) {
  const Wd = opts.w || 360, Ht = opts.h || 420, views = opts.views || [0], scale = opts.scale || 200, cy = opts.cy ?? 0.9;
  const img = Buffer.alloc(Wd * views.length * Ht * 3, 235);
  const W = Wd * views.length;
  for (let vi = 0; vi < views.length; vi++) {
    const yaw = views[vi], ca = Math.cos(yaw), sa = Math.sin(yaw), zb = new Float32Array(Wd*Ht).fill(-1e9);
    const tx = v => { const x = v[0]*ca - v[2]*sa, z = v[0]*sa + v[2]*ca; return [Wd/2 + x*scale, Ht/2 - (v[1]-cy)*scale, -z]; };
    const T = []; for (let i = 0; i < P.length; i += 3) T.push(tx([P[i],P[i+1],P[i+2]]));
    const L = nrm([0.4, 0.7, 0.6]);
    for (let t = 0; t < I.length; t += 3) {
      const a = T[I[t]], b = T[I[t+1]], c = T[I[t+2]];
      const n0 = I[t]*3; let nx = N[n0], ny = N[n0+1], nz = N[n0+2]; const rx = nx*ca - nz*sa, rz = nx*sa + nz*ca;
      const sh = 0.35 + 0.65 * Math.max(0, rx*L[0] + ny*L[1] + (-rz)*L[2]);
      const col = C ? [C[n0]*255, C[n0+1]*255, C[n0+2]*255] : [180,180,180];
      const x0 = Math.max(0, Math.floor(Math.min(a[0],b[0],c[0]))), x1 = Math.min(Wd-1, Math.ceil(Math.max(a[0],b[0],c[0])));
      const y0 = Math.max(0, Math.floor(Math.min(a[1],b[1],c[1]))), y1 = Math.min(Ht-1, Math.ceil(Math.max(a[1],b[1],c[1])));
      const den = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1]); if (Math.abs(den) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w0 = ((b[1]-c[1])*(x-c[0]) + (c[0]-b[0])*(y-c[1]))/den, w1 = ((c[1]-a[1])*(x-c[0]) + (a[0]-c[0])*(y-c[1]))/den, w2 = 1-w0-w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0*a[2] + w1*b[2] + w2*c[2]; if (z <= zb[y*Wd+x]) continue; zb[y*Wd+x] = z;
        const o = (y*W + vi*Wd + x)*3; img[o] = col[0]*sh; img[o+1] = col[1]*sh; img[o+2] = col[2]*sh;
      }
    }
    if (opts.joints) for (const j of opts.joints) { const p = tx(j); for (let dy=-2;dy<=2;dy++) for (let dx=-2;dx<=2;dx++) { const x=Math.round(p[0])+dx, y=Math.round(p[1])+dy; if (x<0||y<0||x>=Wd||y>=Ht) continue; const o=(y*W+vi*Wd+x)*3; img[o]=230; img[o+1]=20; img[o+2]=20; } }
  }
  await sharp(img, { raw: { width: W, height: Ht, channels: 3 } }).png().toFile(path);
}

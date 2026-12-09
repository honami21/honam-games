// node skel.mjs rawdir out.bin  → 뼈대 있는 병사(몸 + 뼈 + 동작들)를 한 파일로
import fs from 'fs';
import { MeshoptSimplifier } from 'meshoptimizer';
globalThis.window = globalThis; globalThis.self = globalThis;
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const [dir, out] = process.argv.slice(2);
const load = f => { const b = fs.readFileSync(dir + '/' + f + '.fbx'); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };
const CLIPS = { aim: 'Rifle Aiming Idle', kneel: 'Rifle Kneel Idle', pidle: 'Prone Idle', walk: 'Walk With Rifle', run: 'Rifle Run', back: 'Walking Backwards', sl: 'Strafe Left', sr: 'Strafe Right',
  idle: 'Rifle Idle', idle2: 'Rifle Idle (dulibeon)', jump: 'Rifle Jump', cf: 'Walk Crouching Forward', cb: 'Walk Crouching Backward', cl: 'Walk Crouching Left', cr: 'Walk Crouching Right',
  pf: 'Prone Forward', pb: 'Crawl Backwards In Prone', pl: 'Prone Left Turn', pr: 'Prone Right Turn', s2c: 'Stand To Crouch', c2s: 'Crouch To Standing With Rifle', c2p: 'Crouch To Prone', p2c: 'Prone To Crouch Transition',
  rl: 'Reloading', rlc: 'Reload(crouch)', rlp: 'Prone Reloading', rlw: 'Reload(walk)', rlr: 'Reload(run)', hit: 'Hit Reaction(idle)', hitc: 'Hit Reaction(crouch)', hitr: 'Hit Reaction(run)', hitw: 'Walking Hit Reaction', hitp: 'Rifle Prone Hit Reaction(prone)',
  d: 'Death', df: 'Death From The Front', db: 'Death From The Back', dr: 'Death From Right', dhf: 'Death From Front Headshot', dhb: 'Death From Back Headshot', dc: 'Crouch Death', dch: 'Death Crouching Headshot Front', dp: 'Prone Death' };
const LOOP = new Set(['aim', 'kneel', 'pidle', 'walk', 'run', 'back', 'sl', 'sr', 'idle', 'idle2', 'cf', 'cb', 'cl', 'cr', 'pf', 'pb']);
// 몸
const g0 = load(CLIPS.aim); let mesh; g0.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
const bones = mesh.skeleton.bones, BI = new Map(bones.map((b, i) => [b.name, i]));
let geo = mesh.geometry.clone(); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].includes(k)) geo.deleteAttribute(k);
geo = mergeVertices(geo, 1e-5);
const nv = geo.attributes.position.count, I = geo.index.array;
await MeshoptSimplifier.ready;
const [loI] = MeshoptSimplifier.simplify(new Uint32Array(I), geo.attributes.position.array, 3, Math.floor(I.length * 0.22 / 3) * 3, 0.05, ['LockBorder']);
console.log('verts', nv, 'tris', I.length / 3, 'lo', loI.length / 3);
const P = geo.attributes.position.array, N = geo.attributes.normal.array, U = geo.attributes.uv.array, SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array;
const S = 2 / 32767, q16 = Int16Array.from(P, v => Math.round(v / S)), n8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) n8[i * 4 + k] = Math.round(N[i * 3 + k] * 127);
const u16 = Uint16Array.from(U, v => Math.round(Math.min(1, Math.max(0, v)) * 65535));
const si8 = Uint8Array.from(SI), sw8 = new Uint8Array(nv * 4);
for (let i = 0; i < nv; i++) {                      // 넷의 합이 꼭 255 (1) 가 되게: 모자라거나 넘치면 몸이 세계 좌표만큼 늘어남
  const w = [0, 1, 2, 3].map(k => SW[i * 4 + k]), s = w.reduce((a, b) => a + b, 0) || 1, q = w.map(x => Math.round(x / s * 255));
  let big = 0; for (let k = 1; k < 4; k++) if (q[k] > q[big]) big = k; q[big] += 255 - q.reduce((a, b) => a + b, 0);
  for (let k = 0; k < 4; k++) sw8[i * 4 + k] = q[k]; }
const big = nv > 65535, idx = big ? Uint32Array.from(I) : Uint16Array.from(I), lidx = big ? loI : Uint16Array.from(loI);
const inv = new Float32Array(bones.length * 16); mesh.skeleton.boneInverses.forEach((m, i) => inv.set(m.elements, i * 16));
const B = bones.map(b => ({ n: b.name.replace('mixamorig', ''), p: BI.has(b.parent?.name) ? BI.get(b.parent.name) : -1, t: b.position.toArray().map(x => +x.toFixed(5)), q: b.quaternion.toArray().map(x => +x.toFixed(6)) }));
// 동작
const parts = [['pos', q16, 3, S], ['nor', n8, 4], ['uv', u16, 2], ['si', si8, 4], ['sw', sw8, 4], ['idx', idx, 1], ['lo', lidx, 1], ['inv', inv, 16]];
const clips = [];
for (const [key, name] of Object.entries(CLIPS)) {
  if (!fs.existsSync(dir + '/' + name + '.fbx')) { console.log('missing', name); continue; }
  const g = load(name), c = g.animations[0], dur = c.duration, nf = Math.max(2, Math.round(dur * 30) + 1);
  const tr = [], data = [];
  let drift = [0, 0], hp0 = null, hp1 = null;
  for (const t of c.tracks) {
    const m = t.name.match(/mixamorig(\w+)\.(quaternion|position)$/); if (!m) continue; const bi = B.findIndex(b => b.n === m[1]); if (bi < 0) continue;
    if (m[2] === 'position' && m[1] !== 'Hips') continue;
    const sz = m[2] === 'quaternion' ? 4 : 3, ip = t.createInterpolant(), vals = new Float32Array(nf * sz);
    for (let f = 0; f < nf; f++) vals.set(ip.evaluate(Math.min(dur, f / 30)), f * sz);
    if (sz === 4) for (let f = 1; f < nf; f++) { let d = 0; for (let k = 0; k < 4; k++) d += vals[f * 4 + k] * vals[(f - 1) * 4 + k]; if (d < 0) for (let k = 0; k < 4; k++) vals[f * 4 + k] *= -1; }
    if (sz === 3) { hp0 = vals.slice(0, 3); hp1 = vals.slice(-3); if (LOOP.has(key)) { drift = [hp1[0] - hp0[0], hp1[2] - hp0[2]]; for (let f = 0; f < nf; f++) { const k = f / (nf - 1); vals[f * 3] -= drift[0] * k; vals[f * 3 + 2] -= drift[1] * k; } } }
    let con = true; for (let f = 1; f < nf && con; f++) for (let k = 0; k < sz; k++) if (Math.abs(vals[f * sz + k] - vals[k]) > 2e-4) { con = false; break; }
    const n = con ? 1 : nf, q = new Int16Array(n * sz); for (let i = 0; i < n * sz; i++) q[i] = Math.round(sz === 4 ? vals[i] * 32767 : vals[i] * 4000);
    tr.push([bi, sz, n]); data.push(q);
  }
  const all = new Int16Array(data.reduce((a, d) => a + d.length, 0)); let o = 0; for (const d of data) { all.set(d, o); o += d.length; }
  const spd = Math.hypot(drift[0], drift[1]) / dur;
  clips.push({ key, dur: +dur.toFixed(4), nf, loop: LOOP.has(key), spd: +spd.toFixed(3), tr });
  parts.push(['c_' + key, all, 1]);
  console.log(key.padEnd(6), name.padEnd(34), 'dur', dur.toFixed(2), 'nf', nf, 'tracks', tr.length, 'anim', tr.filter(t => t[2] > 1).length, 'spd', spd.toFixed(2), 'drift', drift.map(x => x.toFixed(2)), 'hips0', hp0 && Array.from(hp0).map(x => x.toFixed(2)));
}
const head = { v: 1, nv, big, bones: B, clips, parts: [] };
let off = 0; for (const [n, a, size, sc] of parts) { head.parts.push({ name: n, off, n: a.length, size, sc }); off += Math.ceil(a.byteLength / 4) * 4; }
let hs = JSON.stringify(head); while ((hs.length + 8) % 4) hs += ' ';
const buf = Buffer.alloc(8 + hs.length + off); buf.write('SKL1', 0); buf.writeUInt32LE(hs.length, 4); buf.write(hs, 8);
let p0 = 8 + hs.length; for (const [, a] of parts) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(buf, p0); p0 += Math.ceil(a.byteLength / 4) * 4; }
fs.writeFileSync(out, buf); console.log('bytes', buf.length, 'json', hs.length);

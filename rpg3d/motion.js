// 동작: motion.bin(tools/rpg3d/motion.py 가 만듦)을 읽고, 여러 동작을 섞어 뼈에 입힌다
import * as T from '../closet/three.module.min.js';
export async function loadMotion(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), data = new Int16Array(b, 8 + n), clips = {};
  for (const c of h.clips) { let o = c.off; const at = c.tr.map(k => { const r = o; o += k * 4; return r; }), len = (c.n - 1) / h.fps, v = c.speed ? Math.hypot(...c.speed) : 0; clips[c.name] = { rate:1, end:len, fin:.12, fout:.2, tk:{}, ...c, at, hips:o, dur:len, v, stride:v * len }; }
  return { fps:h.fps, bones:h.bones, clips, data };
}
const UP = /^(Spine|Neck|Head|.*(Shoulder|Arm|Hand))/, Y = new T.Vector3(0, 1, 0), a = new T.Quaternion(), b = new T.Quaternion(), c = new T.Quaternion(), d = new T.Quaternion(), v = new T.Vector3();
export class Player {
  constructor(H, M) {
    this.H = H; this.M = M; const n = this.n = M.bones.length, buf = () => [new Float32Array(n * 4), new Float32Array(3)]; [this.Q, this.P] = buf(); [this.A, this.B] = buf(); [this.q, this.p] = buf(); this.W = 0;
    this.bones = M.bones.map(k => H.bones[k]); this.low = M.bones.map(k => !UP.test(k)); this.rest = H.rest.Hips.p.clone(); this.pq = H.rest.Hips.pq; this.hq = this.pq.clone().invert(); this.iS = M.bones.indexOf('Spine') * 4; this.iS1 = M.bones.indexOf('Spine1') * 4;
  }
  /** 동작 c 의 t 초 자세를 q, p 에. tw: 하체만 옆으로 돌릴 각도(윗몸은 되돌린다) */
  sample(c, t, q, p, tw = 0) {
    const { data:D, fps } = this.M; if (c.loop) t = ((t % c.dur) + c.dur) % c.dur; const f = Math.max(0, Math.min(c.n - 1, t * fps)), i = f | 0, j = Math.min(c.n - 1, i + 1), k = f - i;
    for (let m = 0; m < this.n; m++) { const o = c.at[m], one = c.tr[m] === 1, x = one ? o : o + i * 4, y = one ? o : o + j * 4, r = m * 4; let l = 0; for (let e = 0; e < 4; e++) { const u = D[x + e] + (D[y + e] - D[x + e]) * k; q[r + e] = u; l += u * u; } l = 1 / Math.sqrt(l); for (let e = 0; e < 4; e++) q[r + e] *= l; }
    for (let m = 0; m < 3; m++) { const x = D[c.hips + i * 3 + m], y = D[c.hips + j * 3 + m]; p[m] = (x + (y - x) * k) / 8000; }
    if (tw) this.twist(q, p, tw);
  }
  twist(q, p, tw) {
    a.fromArray(q, 0); b.copy(this.pq).multiply(a); c.setFromAxisAngle(Y, tw); const h = this.H.rest.Hips.wp; v.set(p[0] + h.x, p[1], p[2] + h.z).applyQuaternion(c); p[0] = v.x - h.x; p[2] = v.z - h.z;
    let W = b.clone(); for (const i of [this.iS, this.iS1]) { d.setFromAxisAngle(Y, -tw * .4); const s = new T.Quaternion().fromArray(q, i), k = W.clone().invert().multiply(d).multiply(W); s.premultiply(k); s.toArray(q, i); W = W.multiply(s); }
    b.premultiply(c); a.copy(this.hq).multiply(b); a.toArray(q, 0);
  }
  /** Q·P 에 q·p 를 w 만큼 섞는다. low: 하체에 쓸 몫 */
  mix(Q, P, q, p, w, low = 1) {
    if (w <= 0) return; for (let b = 0; b < this.n; b++) { const k = this.low[b] ? w * low : w; if (k <= 0) continue; const r = b * 4; let d = 0; for (let m = 0; m < 4; m++) d += Q[r + m] * q[r + m]; const s = d < 0 ? -k : k; let l = 0; for (let m = 0; m < 4; m++) { const u = Q[r + m] * (1 - k) + q[r + m] * s; Q[r + m] = u; l += u * u; } l = 1 / Math.sqrt(l || 1); for (let m = 0; m < 4; m++) Q[r + m] *= l; }
    for (let m = 0; m < 3; m++) P[m] += (p[m] - P[m]) * w * low;
  }
  /** 지금 뼈에 놓인 자세를 바탕으로 */
  take() { this.bones.forEach((b, i) => b.quaternion.toArray(this.Q, i * 4)); v.copy(this.H.bones.Hips.position).sub(this.rest).applyQuaternion(this.pq).toArray(this.P); }
  base(name, t) { this.sample(this.M.clips[name], t, this.Q, this.P); }
  add(name, t, w, low = 1) { if (w <= 0) return; this.sample(this.M.clips[name], t, this.q, this.p); this.mix(this.Q, this.P, this.q, this.p, Math.min(1, w), low); }
  /** 걸음 여럿을 따로 섞어 두었다가(pile) 한꺼번에 얹는다(over) */
  pile(name, t, w, tw = 0) { if (w <= .001) return; if (!this.W) { this.sample(this.M.clips[name], t, this.A, this.B, tw); this.W = w; return; } this.sample(this.M.clips[name], t, this.q, this.p, tw); this.W += w; this.mix(this.A, this.B, this.q, this.p, w / this.W); }
  over(w) { if (this.W) this.mix(this.Q, this.P, this.A, this.B, w); this.W = 0; }
  put() { this.bones.forEach((b, i) => b.quaternion.fromArray(this.Q, i * 4)); this.H.bones.Hips.position.fromArray(this.P).applyQuaternion(this.hq).add(this.rest); }
  /** 프레임마다 적어 둔 값 */
  track(c, key, t, i = 0) { const k = c.tk[key]; if (!k) return null; const D = this.M.data, f = Math.max(0, Math.min(c.n - 1, t * this.M.fps)), x = f | 0, y = Math.min(c.n - 1, x + 1), o = k[0] + i, m = k[1], u = D[o + x * m], w = D[o + y * m]; return (u + (w - u) * (f - x)) / (key === 'root' ? 4000 : 32767); }
}

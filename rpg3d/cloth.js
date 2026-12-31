// 망토·허리띠 자락·술의 흔들림: 뼈 줄마다 점을 달아 끈처럼 움직이고, 뼈가 그 점을 바라보게 한다
import * as T from '../closet/three.module.min.js';
const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), pq = new T.Quaternion(), m4 = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
// 점이 몸(양끝 굵기가 다른 막대) 안으로 들어간 깊이. d 에 밀어낼 방향을 남긴다
function hit(p, s, r) { b.copy(s.b).sub(s.a); const u = Math.max(0, Math.min(1, c.copy(p).sub(s.a).dot(b) / b.lengthSq())); c.copy(s.a).addScaledVector(b, u); d.copy(p).sub(c); const l = d.length() || 1e-6; d.multiplyScalar(1 / l); return s.r + (s.r2 - s.r) * u + r - l; }
export class Cloth {
  /** chains: [[뼈 이름...]], opt: { keep: 원래 모양으로 돌아가려는 힘, wind, drag } , links: 옆 줄끼리 묶을지 */
  constructor(H, chains, opt = {}) {
    this.H = H; this.o = { keep:.05, wind:1, drag:.965, g:7.5, r:.015, ...opt }; this.ch = chains.map(L => L.map(n => H.bones[n])); this.t = 0; this.acc = 0; this.first = true; this.N = [];
    for (const [i, L] of this.ch.entries()) { const col = []; L.forEach((bn, j) => { col.push({ p:V(), o:V(), k:V(), w:j === 0 ? 0 : 1, j, i }); }); col.push({ p:V(), o:V(), k:V(), w:1, j:L.length, i }); this.N.push(col); }
    // 뼈 끝: 다음 뼈의 자리, 마지막은 같은 길이만큼
    this.tip = this.ch.map(L => { const e = L[L.length - 1], l = L.length > 1 ? L[L.length - 1].position.length() : .1; return new T.Vector3(0, H.tips?.[e.name] ?? l, 0); });
    this.rest = this.ch.map(L => L.map(bn => bn.quaternion.clone()));
  }
  kin() { // 지금 몸 자세에서 원래 모양 그대로일 때의 자리
    this.ch.forEach((L, i) => { const col = this.N[i]; let W = m4.copy(L[0].parent.matrixWorld).clone(); L.forEach((bn, j) => { W = W.multiply(new T.Matrix4().compose(bn.position, this.rest[i][j], one)); col[j].k.setFromMatrixPosition(W); }); col[L.length].k.copy(this.tip[i]).applyMatrix4(W); });
    if (this.first) { for (const col of this.N) for (const n of col) { n.p.copy(n.k); n.o.copy(n.k); } this.len(); this.first = false; }
  }
  len() { this.C = []; const N = this.N, add = (x, y, s, soft) => this.C.push([x, y, x.k.distanceTo(y.k) * s, soft]); N.forEach((col, i) => col.forEach((n, j) => { if (j) add(col[j - 1], n, 1, 0); if (this.o.links && i && j) { add(N[i - 1][j], n, 1, .5); if (j > 1) add(N[i - 1][j - 1], n, 1, .2); } })); }
  step(h, col) {
    const o = this.o; this.t += h; const g = o.g * h * h, t = this.t;
    for (const C of this.N) for (const n of C) { if (!n.w) { n.p.copy(n.k); n.o.copy(n.k); continue; } a.copy(n.p).sub(n.o).multiplyScalar(o.drag); n.o.copy(n.p); n.p.add(a); n.p.y -= g; const f = n.j / C.length, w = o.wind * h * h * f; n.p.x += w * (Math.sin(t * 1.3 + n.i * .8 + n.j * .6) * 1.1 + Math.sin(t * 2.9 + n.i * 1.7) * .5); n.p.z += w * (Math.sin(t * 1.05 + n.i * .55 + n.j * .9) * 1.5 - .5); b.copy(n.k).sub(n.p); n.p.addScaledVector(b, o.keep * (1 - f * .55)); }
    for (let k = 0; k < 4; k++) {
      for (const [x, y, l, soft] of this.C) { a.copy(y.p).sub(x.p); const L = a.length() || 1e-6; let r = (L - l) / L; if (soft && L < l) r *= .35; const s = x.w + y.w; if (!s) continue; a.multiplyScalar(r * (soft ? soft : 1) / s); if (x.w) x.p.addScaledVector(a, x.w); if (y.w) y.p.addScaledVector(a, -y.w); }
      if (col) for (const C of this.N) for (const n of C) if (n.w) for (const s of col) { // 마디 점과, 앞 마디와의 가운데 점을 몸 밖으로 민다
        const r = o.r + (o.layer ? o.layer[n.i] : 0), R = hit(n.p, s, r); if (R > 0) n.p.addScaledVector(d, R); const m = C[n.j - 1]; if (!m) continue; e.copy(n.p).add(m.p).multiplyScalar(.5); const Q = hit(e, s, r); if (Q > 0) { const l = 2 * Q / (n.w + m.w); n.p.addScaledVector(d, l * n.w); m.p.addScaledVector(d, l * m.w); } }
    }
  }
  update(dt, col) {
    this.kin(); this.acc = Math.min(this.acc + dt, .06); const h = 1 / 90; while (this.acc >= h) { this.step(h, col); this.acc -= h; }
    this.ch.forEach((L, i) => { const C = this.N[i]; let W = L[0].parent.matrixWorld.clone(); pq.setFromRotationMatrix(m4.extractRotation(W)); L.forEach((bn, j) => { q.copy(pq).multiply(this.rest[i][j]); a.set(0, 1, 0).applyQuaternion(q); b.copy(C[j + 1].p).sub(C[j].p).normalize(); q2.setFromUnitVectors(a, b).multiply(q); bn.quaternion.copy(pq.clone().invert().multiply(q2)); pq.copy(q2); }); });
  }
  reset() { this.first = true; }
}

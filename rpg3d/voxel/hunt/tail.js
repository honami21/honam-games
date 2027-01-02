// 매달려 흔들리는 것: 마법사의 묶은 머리, 전사의 꼬리
import { T } from './lib.js';
import { U, V } from './hero.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, [C1, C2, C3, C4] = Array.from({ length: 4 }, () => V()), M1 = new T.Matrix4(), M2 = new T.Matrix4();
/** 이어진 토막들이 매달려 흔들린다. hit 몸에 닿는 공 [마디, x, y, z, 반지름](칸) */
export class Tail {
  constructor(pack, mat, root, names, long, thick = .075) { this.thick = thick; this.seg = names.map(n => { const m = new T.Mesh(pack.geo(n), mat); m.castShadow = m.receiveShadow = true; m.renderOrder = -6; m.matrixAutoUpdate = false; root.add(m); return m; }); this.root = root; this.long = long; this.p = names.map(() => V()).concat(V()); this.q = this.p.map(() => V()); this.last = V(); this.live = false; this.hit = []; }
  step(dt, at, way, wind, hits, J, floor) {
    const { p, q, long } = this, n = p.length; C1.copy(at).sub(this.last); this.last.copy(at); if (!this.live || C1.lengthSq() > 1.4) { for (let i = 0; i < n; i++) { p[i].copy(at); p[i].y -= i * long; p[i].addScaledVector(way, .02 * i); q[i].copy(p[i]); } this.live = true; } else for (let i = 1; i < n; i++) { p[i].addScaledVector(C1, .72); q[i].addScaledVector(C1, .72); }
    hits.forEach(([j, x, y, z, r], i) => { const b = this.hit[i] ||= { p: V(), r: 0 }; b.p.set(x * U, y * U, z * U).applyMatrix4(J[j].matrixWorld); b.r = r * U; }); const two = dt > .02 ? 2 : 1, h = clamp(dt, 1e-4, .04) / two;
    for (let s = 0; s < two; s++) {
      const keep = Math.exp(-h * 3.2) * Math.min(3, h / (this.pace || h)); this.pace = h; for (let i = 1; i < n; i++) { const a = p[i], b = q[i], k = i / n; C2.copy(a); a.x += (a.x - b.x) * keep + wind.x * k * h * h; a.y += (a.y - b.y) * keep + (wind.y * k - 9.8) * h * h; a.z += (a.z - b.z) * keep + wind.z * k * h * h; b.copy(C2); } p[0].copy(at);
      for (let it = 0; it < 4; it++) { for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], w = i === 1 ? 1 : .5; C2.copy(b).sub(a); const l = C2.length() || 1; C2.multiplyScalar((l - long) / l); if (i > 1) a.addScaledVector(C2, .5); b.addScaledVector(C2, -w); if (i > 1) { C3.copy(a).multiplyScalar(2).sub(p[i - 2]).sub(b); b.addScaledVector(C3, .025); } else { C3.copy(at).addScaledVector(way, long * .30); C3.y -= long * .95; b.addScaledVector(C3.sub(b), .2); } }          /* 묶은 자리에서는 조금 뒤로 뻗었다가 떨어진다 */
        for (let i = 1; i < n; i++) { const a = p[i]; for (const b of this.hit) { C2.copy(a).sub(b.p); const d = C2.length(), R = b.r + this.thick * (1 - .4 * i / n); if (d < R) { C2.multiplyScalar((R - d) / (d || 1)); a.add(C2).addScaledVector(way, (R - d) * .3); } } if (a.y < floor + .05) a.y = floor + .05; } }
    }
    M2.copy(this.root.matrixWorld).invert(); this.seg.forEach((m, i) => { C2.copy(p[i]).sub(p[i + 1]).normalize(); C3.copy(way).addScaledVector(C2, -way.dot(C2)); if (C3.lengthSq() < 1e-4) C3.set(1, 0, 0); C3.normalize(); C4.crossVectors(C2, C3); M1.makeBasis(C4, C2, C3).setPosition(p[i].x, p[i].y, p[i].z); m.matrix.copy(M2).multiply(M1); m.matrixWorldNeedsUpdate = true; });
  }
}

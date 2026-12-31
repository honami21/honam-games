// 도깨비 떼의 겉모습: 부위마다 한 번에 그린다(InstancedMesh). 가까우면 촘촘한 모형, 멀면 성긴 모형, 그림자는 늘 성긴 모형
import { T, skin } from './lib.js';
const U = .03, D = Math.PI / 180, PARTS = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR', 'club'], ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const M = () => new T.Matrix4(), root = M(), R = {}, tmp = M(), eu = new T.Euler(0, 0, 0, 'YXZ'); for (const p of PARTS) R[p] = M();
const set = (out, par, x, y, z, rx, ry, rz, s = 1) => { eu.set(rx * D, ry * D, rz * D); tmp.makeRotationFromEuler(eu); if (s !== 1) tmp.scale(SC.setScalar(s)); tmp.setPosition(x * U, y * U, z * U); out.multiplyMatrices(par, tmp); }, SC = new T.Vector3();
export class Mobs {
  constructor(pack, scene, max, cheap) {
    this.max = max; const near = skin({ see: true, cheap }), far = skin({ see: true, cheap, soft: .45 }), shade = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.sets = {}; this.near = cheap ? 4 : 11;
    for (const p of PARTS) { const make = (g, m) => { const i = new T.InstancedMesh(g, m, max); i.frustumCulled = false; i.count = 0; scene.add(i); return i; }; const a = make(pack.geo('goblin.' + p), near), b = make(pack.geo('goblin_far.' + p), far), c = make(pack.geo('goblin_far.' + p), shade); for (const i of [a, b]) { i.receiveShadow = true; i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); } c.castShadow = true; this.sets[p] = [a, b, c]; } this.n = [0, 0, 0];
  }
  begin() { this.n = [0, 0, 0]; }
  /** 한 마리: 자리와 동작 값으로 부위들의 자리를 셈해 담는다 */
  add(f, t, dist, shown, lit) {
    const w = f.pace, q = f.phase * 6.283, s = Math.sin(q), c = Math.cos(q), i = 1 - w, br = Math.sin(t * 2.4 + f.id), hop = Math.abs(Math.cos(q)) * w; let up = 0, dn = 0, arms = 0, back = f.flinch;
    if (f.swing > 0) { const k = f.swing; up = ss(0, .38, k) * (1 - ss(.42, .52, k)); dn = ss(.42, .54, k) * (1 - ss(.72, 1, k)); } if (f.boast > 0) arms = ss(0, .2, f.boast) * (1 - ss(.75, 1, f.boast));
    const z = f.size, sq = 1 + f.squash; eu.set(0, f.yaw, 0); root.makeRotationFromEuler(eu); root.scale(SC.set(z / Math.sqrt(sq), z * sq, z / Math.sqrt(sq))); root.setPosition(f.x, f.y, f.z);
    set(R.hips, root, 0, 19 + 1.3 * hop - .3 * i * br - 2 * dn, 0, 4 * w + 10 * dn, 7 * s * w, 6 * s * w); set(R.chest, R.hips, 0, 3, 0, 5 + 1.5 * br * i + 6 * w - 24 * back - 14 * up + 26 * dn - 8 * arms, -12 * s * w + 14 * up - 20 * dn, -7 * s * w + 3 * br * i * .4, 1.01); set(R.head, R.chest, 0, 15.2, 2.2, -4 - 4 * w + 10 * back + 8 * up - 16 * dn - 12 * arms - 1.4 * br * i, 9 * s * w * .7 + 10 * Math.sin(t * .7 + f.id * 2) * i * (1 - up - dn), 4 * s * w, 1.1);
    set(R.armL, R.chest, 14.6, 14.6, 0, 26 * s * w - 8 + 3 * br * i - 34 * back - 150 * arms - 40 * up - 20 * dn, 0, 12 + 4 * w + 16 * arms + 10 * back); set(R.foreL, R.armL, .4, -9.6, 0, -16 - 14 * w - 30 * arms - 20 * up, 0, 0, 1.02);
    set(R.armR, R.chest, -14.6, 14.6, 0, -24 * s * w - 10 - 3 * br * i - 20 * back - 150 * arms - 168 * up - 62 * dn, 0, -12 - 4 * w - 10 * arms + 14 * dn); set(R.foreR, R.armR, -.4, -9.6, 0, -20 - 12 * w - 30 * arms - 26 * up + 6 * dn, 0, 0, 1.02); set(R.club, R.foreR, 0, -11.2, .6, -10 - 60 * arms - 30 * up - 62 * dn - 20 * w, 0, 0);
    const la = 34 * w; set(R.thighL, R.hips, 5.6, -.4, 0, -la * s - 5 - 12 * dn, 4, 3); set(R.shinL, R.thighL, .6, -7.1, 0, 8 + 34 * Math.max(0, c) * w + 8 * dn, 0, -3, 1.02); set(R.thighR, R.hips, -5.6, -.4, 0, la * s - 3 + 8 * dn, -4, -3); set(R.shinR, R.thighR, -.6, -7.1, 0, 8 + 34 * Math.max(0, -c) * w + 6 * dn, 0, 3, 1.02);
    const k = dist < this.near ? 0 : 1; if (shown) { const j = this.n[k]++; for (const p of PARTS) { const m = this.sets[p][k]; R[p].toArray(m.instanceMatrix.array, j * 16); const a = m.instanceColor.array; a[j * 3] = f.tone[0] + lit; a[j * 3 + 1] = f.tone[1] + lit; a[j * 3 + 2] = f.tone[2] + lit * .8; } } if (dist < 26) { const j = this.n[2]++; for (const p of PARTS) R[p].toArray(this.sets[p][2].instanceMatrix.array, j * 16); }
  }
  end() { for (const p of PARTS) this.sets[p].forEach((m, k) => { m.count = this.n[k]; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); }
}

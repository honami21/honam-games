// 도깨비 떼의 겉모습: 부위마다 한 번에 그린다(InstancedMesh). 가까우면 촘촘한 모형, 멀면 반으로 줄인 모형, 그림자는 늘 줄인 모형
import { T, skin, crowd, shadeOnly, thin } from './lib.js';
const U = .025, D = Math.PI / 180, PARTS = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'club'];
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const root = new T.Matrix4(), tmp = new T.Matrix4(), eu = new T.Euler(0, 0, 0, 'YXZ'), SC = new T.Vector3(), R = {}; for (const p of PARTS) R[p] = new T.Matrix4();
const set = (out, par, x, y, z, rx, ry, rz, s = 1) => { eu.set(rx * D, ry * D, rz * D); tmp.makeRotationFromEuler(eu); if (s !== 1) tmp.scale(SC.setScalar(s)); tmp.setPosition(x * U, y * U, z * U); out.multiplyMatrices(par, tmp); };

export class Mobs {
  constructor(pack, scene, max) {
    this.max = max; this.near = 14; this.far = 30; this.sets = {}; this.n = [0, 0, 0, 0, 0]; const near = skin({ soft: .66, lip: .6, rim: true }), far = skin({ soft: .66, lip: .6, rim: true });
    for (const p of PARTS) {
      const make = (geo, mat) => { const m = new T.InstancedMesh(crowd(geo, max), mat, max); m.frustumCulled = false; m.count = 0; m.receiveShadow = true; m.renderOrder = -5; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(m); return m; };
      const shade = shadeOnly(thin(pack.geo('goblin_far.' + p), .028), max); scene.add(shade); this.sets[p] = [make(pack.geo('goblin.' + p), near), make(pack.geo('goblin_far.' + p), far), shade, make(pack.geo('goblin.' + p), near.faint), make(pack.geo('goblin_far.' + p), far.faint)]; this.sets[p].forEach((m, k) => { m.name = 'goblin' + k; });
    }
  }
  begin() { this.n.fill(0); }
  /** 한 마리: 자리와 동작 값으로 부위들의 자리를 셈해 담는다. shown 화면에 보이는지, shaded 그림자가 지는 거리인지 */
  add(f, t, dist, shown, shaded) {
    const w = f.pace, q = f.phase * 6.283, s = Math.sin(q), c = Math.cos(q), i = 1 - w, br = Math.sin(t * 2.4 + f.id), hop = Math.abs(c) * w, back = f.flinch; let up = 0, dn = 0, arms = 0;
    if (f.swing > 0) { const k = f.swing; up = ss(0, .38, k) * (1 - ss(.42, .52, k)); dn = ss(.42, .54, k) * (1 - ss(.72, 1, k)); } if (f.boast > 0) arms = ss(0, .2, f.boast) * (1 - ss(.75, 1, f.boast));
    const z = f.size, sq = 1 + f.squash; eu.set(0, f.yaw, 0); root.makeRotationFromEuler(eu); root.scale(SC.set(z / Math.sqrt(sq), z * sq, z / Math.sqrt(sq))); root.setPosition(f.x, f.y, f.z);
    const wide = f.swing > 0 && f.swing < .4 ? Math.sin(Math.PI * up) : 0, hx = 4 * w + 10 * dn, la = 34 * w, busy = 1 - Math.min(1, up + dn);
    set(R.hips, root, 0, 22.8 + 1.5 * hop - .4 * i * br - 2.6 * dn, 0, hx, 7 * s * w - 8 * dn + 8 * up, 5 * s * w);
    set(R.chest, R.hips, 0, 3.6, 0, 4 + 1.5 * br * i + 6 * w - 24 * back - 15 * up + 26 * dn - 8 * arms, -12 * s * w + 18 * up - 24 * dn, -6 * s * w + 3 * br * i * .4, 1.008);
    set(R.head, R.chest, 0, 17.2, 2.2, -4 - 5 * w + 10 * back + 9 * up - 20 * dn - 12 * arms - 1.4 * br * i, 9 * s * w * .7 + 10 * Math.sin(t * .7 + f.id * 2) * i * busy - 12 * up + 14 * dn, 3 * s * w);
    /* 팔: 어깨에서 바깥으로 비스듬히, 팔꿈치부터 곧게. 방망이는 늘 아래로 늘어뜨린다 */
    const aL = 28 * s * w - 4 + 3 * br * i - 34 * back - 158 * arms - 58 * up - 6 * dn, aR = -26 * s * w - 5 - 3 * br * i - 20 * back - 158 * arms - 172 * up - 60 * dn, fL = -14 - 12 * w - 20 * arms - 26 * up - 14 * dn, fR = -13 - 8 * w - 20 * arms - 32 * up + 2 * dn;
    set(R.armL, R.chest, 14, 15.1, 0, aL, 0, 21 + 3 * w + 14 * arms + 12 * back + 16 * up); set(R.foreL, R.armL, 0, -11, 0, fL, 0, -17 - 10 * arms, 1.02);
    set(R.armR, R.chest, -14, 15.1, 0, aR, 0, -21 - 3 * w - 14 * arms + 6 * up + 20 * dn - 52 * wide); set(R.foreR, R.armR, 0, -11, 0, fR, 0, 17 + 10 * arms - 14 * dn, 1.02);
    set(R.club, R.foreR, 0, -11.8, .6, (-aR - fR - 14 * w - 12) * .55 * busy * (1 - arms) - 50 * arms - 34 * up - 58 * dn, 0, -5 * busy);
    /* 다리: 발바닥은 되도록 땅과 나란히 */
    const leg = (th, sh, ft, side, bend, knee) => { set(R[th], R.hips, side * 6.8, -.4, 0, bend - hx, side * 4, side * 3); set(R[sh], R[th], side * .4, -8.5, 0, knee, 0, side * -3, 1.012); set(R[ft], R[sh], 0, -10.2, 0, -(bend + knee) * (1 - .45 * w), side * 6 * i, 0, 1.01); };
    leg('thighL', 'shinL', 'footL', 1, -la * s - 4 - 30 * dn - 10 * up, 8 + 38 * Math.max(0, c) * w + 34 * dn + 14 * up); leg('thighR', 'shinR', 'footR', -1, la * s - 4 + 4 * dn, 8 + 38 * Math.max(0, -c) * w + 26 * dn);
    if (shown) { const fade = f.fade || 0, k = (dist < this.near ? 0 : 1) + (fade > .02 ? 3 : 0), j = this.n[k]++, lit = Math.min(1, (f.flash || 0) * .85); for (const p of PARTS) { const m = this.sets[p][k], a = m.instanceColor.array, b = m.geometry.attributes.aMood.array; R[p].toArray(m.instanceMatrix.array, j * 16); a[j * 3] = f.tone[0]; a[j * 3 + 1] = f.tone[1]; a[j * 3 + 2] = f.tone[2]; b[j * 2] = fade; b[j * 2 + 1] = lit; } }
    if (shaded) { const j = this.n[2]++; for (const p of PARTS) R[p].toArray(this.sets[p][2].instanceMatrix.array, j * 16); }
  }
  end() {
    for (const p of PARTS) this.sets[p].forEach((m, k) => { const n = this.n[k]; if (k === 2) m.many = n; else { m.count = n; m.visible = n > 0; if (!n) return; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; const a = m.geometry.attributes.aMood; a.clearUpdateRanges(); a.addUpdateRange(0, n * 2); a.needsUpdate = true; } m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; });
  }
}

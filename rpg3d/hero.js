// 도깨비전 3D 캐릭터: 모형 읽기, 재질, 자세, 천 흔들림
import * as T from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
import { Cloth } from './cloth.js';
const R = Math.PI / 180, E = new T.Euler(), Q = new T.Quaternion(), Q1 = new T.Quaternion(), M1 = new T.Matrix4(), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// 자세: 뼈마다 캐릭터 기준 축(x 왼쪽, y 위, z 앞)으로 돌리는 각도. L* 은 왼쪽, 오른쪽은 뒤집어 쓴다
const both = o => { const r = {}; for (const [k, v] of Object.entries(o)) { r['Left' + k] = v; r['Right' + k] = [v[0], -v[1], -v[2]]; } return r; };
export const POSE = {
  rest: { rot:{}, curl:.0 },
  // 오른발에 몸무게를 싣고 왼발을 조금 앞에. feet: 발목 자리(뼈대 자리에서 옮길 만큼 x, y, z)와 발끝 방향
  stand: { hips:[-.030, -.022, .004], curl:.5, feet:{ L:[-.012, 0, .115, 5], R:[.045, 0, -.030, 2] }, rot:{ Hips:[1, 9, -2.6], Spine:[1, -4, 1.8], Spine1:[-3, -4, 1.7], Spine2:[-4, -3, 1.2], Neck:[4, -5, -1.0], Head:[2, -8, -1.6],
    ...both({ Shoulder:[0, 0, -3] }), LeftArm:[6.2, 3.7, -21.4], LeftForeArm:[.6, -23.5, -3.5], LeftHand:[10.2, -7.6, -9.4], RightArm:[7, -4.4, 19], RightForeArm:[.5, 28.2, 3], RightHand:[10.5, 10.2, 8] } },
};
export async function loadHero(url) {
  const g = await new GLTFLoader().loadAsync(url), H = { root:new T.Group(), body:g.scene, parts:{}, bones:{}, clips:{}, rest:{}, t:0 }; H.root.add(g.scene);
  g.scene.traverse(o => { if (o.isBone) H.bones[o.name] = o; if (o.isMesh) H.parts[o.name] = o; });
  for (const o of Object.values(H.parts)) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; if (m.map) m.map.anisotropy = 8; if (m.alphaTest) { m.alphaToCoverage = true; if (m.map) m.map.wrapS = m.map.wrapT = T.ClampToEdgeWrapping; } if (m.name === 'cape') backDark(m); if (m.emissiveMap) m.emissiveIntensity = m.name === 'sword' ? 1.9 : 1.5; }
  H.root.updateMatrixWorld(true); for (const [n, b] of Object.entries(H.bones)) H.rest[n] = { p:b.position.clone(), q:b.quaternion.clone(), wq:b.getWorldQuaternion(new T.Quaternion()), wp:b.getWorldPosition(V()), pq:b.parent.getWorldQuaternion(new T.Quaternion()) };
  // 대검: 등에 메거나 손에 든다
  const S = H.sword = new T.Group(); S.name = 'swordHold'; for (const n of ['sword', 'sword_rope']) { const m = H.parts[n]; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); S.add(m); }
  const basis = (t, e, p) => { const x = t.clone().normalize(), z = e.clone().addScaledVector(x, -e.dot(x)).normalize().negate(), y = z.clone().cross(x); return new T.Matrix4().makeBasis(x, y, z).setPosition(p); };      // 칼끝 방향, 날 방향, 손잡이 자리
  H.hold = where => { const inv = n => H.bonesRest[n].clone().invert(); let b, m; if (where === 'hand') { b = 'RightHand'; m = H.gripMatrix; } else { b = 'Spine2'; m = basis(V(.43, -.9, .03), V(.9, .43, 0), V(-.205, 1.70, -.315)); } H.bones[b].add(S); inv(b).multiply(m).decompose(S.position, S.quaternion, S.scale); H.held = where; };
  H.bonesRest = {}; for (const [n, b] of Object.entries(H.bones)) H.bonesRest[n] = b.matrixWorld.clone();
  // 손: 손가락이 굽는 축과 칼을 쥐는 자리
  H.finger = []; for (const s of ['Left', 'Right']) { const w = n => H.rest[s + n].wp, f = w('HandMiddle1').clone().sub(w('Hand')).normalize(), l = w('HandIndex1').clone().sub(w('HandPinky1')).normalize(), n = f.clone().cross(l).normalize(); if (s === 'Right') n.negate(); // n: 손바닥이 보는 쪽
    const sg = n.dot(V(s === 'Left' ? -1 : 1, -.4, 0)) < 0 ? -1 : 1; n.multiplyScalar(sg); for (const [i, k] of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].entries()) for (let j = 1; j < 4; j++) { const nm = s + 'Hand' + k + j; if (!H.bones[nm]) continue; const nx = H.rest[s + 'Hand' + k + (j + 1)], d = nx ? nx.wp.clone().sub(H.rest[nm].wp).normalize() : H.finger.at(-1).d; const ax = d.clone().cross(n).normalize(); const F0 = { n:nm, ax, d, i, j }; if (!i && j === 1) F0.ad = d.clone().cross(f).normalize(); H.finger.push(F0); }
    if (s === 'Right') { const g = w('HandMiddle1').distanceTo(w('Hand')) / .105, p = w('Hand').clone().addScaledVector(f, .088 * g).addScaledVector(n, .030 * g).addScaledVector(l, -.004 * g); H.gripMatrix = basis(l.clone().addScaledVector(f, .22), f.clone().multiplyScalar(1).addScaledVector(l, -.22), p); } }
  const CURL = [[12, 16, 16], [20, 27, 17], [26, 33, 20], [31, 37, 22], [35, 40, 24]], TH = 17, FIST = [[24, 28, 22], [66, 78, 48], [70, 82, 50], [72, 84, 50], [74, 86, 50]];
  H.setPose = (A, w = 1) => { for (const [n, b] of Object.entries(H.bones)) { const r = H.rest[n], a = A.rot[n]; if (/^(Cape|Tail)|Tassel/.test(n)) continue; b.position.copy(r.p); if (a) { Q.setFromEuler(E.set(a[0] * R, a[1] * R, a[2] * R, 'YXZ')); b.quaternion.copy(r.pq).invert().multiply(Q).multiply(r.wq); } else b.quaternion.copy(r.q); }
    if (A.hips) H.bones.Hips.position.add(V(...A.hips).applyQuaternion(H.rest.Hips.pq.clone().invert())); const c = A.curl ?? 1, fist = A.fist || {}; for (const f of H.finger) { const r = H.rest[f.n], k = fist[f.n.startsWith('Left') ? 'l' : 'r'] || 0, an = (CURL[f.i][f.j - 1] * c * (1 - k) + FIST[f.i][f.j - 1] * k) * R; Q.setFromAxisAngle(f.ax, an); if (f.ad) Q.multiply(Q1.setFromAxisAngle(f.ad, TH * c * (1 - k) * R)); H.bones[f.n].quaternion.copy(r.pq).invert().multiply(Q).multiply(r.wq); } };
  // 다리: 발목이 정한 자리에 오도록 두 마디를 굽힌다(무릎은 앞쪽)
  const axes = (d, f) => { const y = d.clone().normalize(), z = f.clone().addScaledVector(y, -f.dot(y)).normalize(); return new T.Quaternion().setFromRotationMatrix(M1.makeBasis(y.clone().cross(z), y, z)); }, FW = V(0, 0, 1);
  H.leg = (s, to, yaw, pitch = 0) => {
    const r = H.rest, U = s + 'UpLeg', L = s + 'Leg', F = s + 'Foot', B = H.bones; B.Hips.updateWorldMatrix(true, false); const m = H.root.matrixWorld.clone().invert().multiply(B.Hips.matrixWorld), hq = new T.Quaternion().setFromRotationMatrix(M1.extractRotation(m)), h = B[U].position.clone().applyMatrix4(m);
    const l1 = r[L].wp.distanceTo(r[U].wp), l2 = r[F].wp.distanceTo(r[L].wp), d = to.clone().sub(h), e = Math.min(d.length(), (l1 + l2) * .9996); d.normalize(); const ca = Math.min(1, (l1 * l1 + e * e - l2 * l2) / (2 * l1 * e)), f = V(Math.sin(yaw * R) + (s === 'Left' ? .16 : -.16), 0, Math.cos(yaw * R)), n = f.clone().addScaledVector(d, -f.dot(d)).normalize();
    const k = h.clone().addScaledVector(d, l1 * ca).addScaledVector(n, l1 * Math.sqrt(1 - ca * ca)), a = h.clone().addScaledVector(d, e), ry = V(s === 'Left' ? .16 : -.16, 0, 1);
    const uq = axes(k.clone().sub(h), f).multiply(axes(r[L].wp.clone().sub(r[U].wp), ry).invert()).multiply(r[U].wq), lq = axes(a.sub(k), f).multiply(axes(r[F].wp.clone().sub(r[L].wp), ry).invert()).multiply(r[L].wq), fq = new T.Quaternion().setFromEuler(E.set(pitch * R, yaw * R, 0, 'YXZ')).multiply(r[F].wq);
    B[U].quaternion.copy(hq.invert().multiply(uq)); B[L].quaternion.copy(uq.clone().invert().multiply(lq)); B[F].quaternion.copy(lq.clone().invert().multiply(fq)); };
  H.plant = f => { for (const [k, s] of [['L', 'Left'], ['R', 'Right']]) { const o = f[k], w = H.rest[s + 'Foot'].wp; H.leg(s, V(w.x + o[0], w.y + o[1], w.z + o[2]), o[3] * (k === 'L' ? 1 : -1), o[4] || 0); } };
  H.pose = POSE.stand; H.breath = 1;
  const add = (n, x, y, z) => { const r = H.rest[n]; Q.setFromEuler(E.set(x * R, y * R, z * R)); H.bones[n].quaternion.copy(r.pq.clone().invert().multiply(Q).multiply(r.pq)).multiply(H.tmp[n]); };
  H.tmp = {}; const LIVE = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'];
  const idle = t => { const s = Math.sin(t * 1.7), c = Math.sin(t * 1.7 - .7), u = Math.sin(t * .43), k = H.breath; H.bones.Hips.position.add(V(.006 * Math.sin(t * .5) * k, -.0035 * s * k, 0).applyQuaternion(H.rest.Hips.pq.clone().invert())); for (const n of LIVE) H.tmp[n] = H.bones[n].quaternion.clone(); add('Spine1', -.7 * s * k, 0, 0); add('Spine2', -1.0 * s * k, .6 * u * k, 0); add('Neck', .8 * s * k, 0, 0); add('Head', .7 * s * k + .8 * Math.sin(t * .31) * k, 2.2 * u * k, .6 * Math.sin(t * .37) * k); add('LeftShoulder', 0, 0, 1.0 * s * k); add('RightShoulder', 0, 0, -1.0 * s * k); add('LeftArm', .8 * c * k, 0, -.8 * c * k); add('RightArm', .8 * c * k, 0, .8 * c * k); add('LeftForeArm', -1.2 * c * k, 0, 0); add('RightForeArm', -1.2 * c * k, 0, 0); };
  // 천
  H.tips = { LeftTassel:.06, RightTassel:.06 }; const cape = [0, 1, 2, 3, 4].map(c => [0, 1, 2, 3].map(r => `Cape${c}${r}`)), tails = [0, 1, 2, 3, 4].map(c => [0, 1, 2].map(r => `Tail${c}${r}`)); H.setPose(H.pose); H.plant(H.pose.feet); H.root.updateMatrixWorld(true);
  H.cloth = [new Cloth(H, cape, { keep:.13, wind:2.0, links:true, g:4.2, r:.03 }), new Cloth(H, tails, { keep:.09, wind:.8, g:6, r:.030, layer:[0, 0, .012, .024, .018] }), new Cloth(H, [['LeftTassel'], ['RightTassel']], { keep:.10, wind:.5, g:6, r:.004 })];
  const wp = n => H.bones[n].getWorldPosition(V()), cols = () => { const h = wp('Hips'), s = wp('Spine2'), L = wp('LeftUpLeg'), l = wp('LeftLeg'), M = wp('RightUpLeg'), m = wp('RightLeg'), f = wp('LeftFoot'), e = wp('RightFoot'); return [{ a:s, b:h, r:.115, r2:.135 }, { a:L, b:l, r:.135, r2:.168 }, { a:M, b:m, r:.135, r2:.168 }, { a:l, b:f, r:.165, r2:.08 }, { a:m, b:e, r:.165, r2:.08 }]; };
  H.mixer = new T.AnimationMixer(g.scene); for (const c of g.animations) H.clips[c.name] = c; H.hold('back');
  H.update = dt => { H.t += dt; H.setPose(H.pose); idle(H.t); if (H.pose.feet) H.plant(H.pose.feet); if (H.animate) H.animate(dt); H.root.updateMatrixWorld(true); const c = cols(); for (const x of H.cloth) x.update(dt, c); };
  return H;
}
// 망토 안쪽은 어둡게
function backDark(m) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb*=.55;'); }; m.shadowSide = T.DoubleSide; }

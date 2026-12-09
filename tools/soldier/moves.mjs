import fs from 'fs';
import { sample } from './anim.mjs';
const K = 0.0098;
const CL = { walk: ['Walk_With_Rifle', 1, 'stand'], run: ['Rifle_Run', 1, 'stand'], back: ['Backwards_Rifle_Walk', 1, 'stand'], cwalk: ['Rifle_Crouch_Walk', 1, 'crouch'],
  cright: ['Crouch_Walk_Strafe_Right', 1, 'crouch'], cleft: ['Crouch_Strafe_Run_Left', 1, 'crouch'], prone: ['Prone_Forward', 1, 'prone'], death: ['Death', 0, 'stand'] };
const HEAD = { stand: [0, -0.03], crouch: [0, -0.04], prone: [0, 0] };
const out = { v: 1, clips: {} };
for (const [name, [file, loop, st]] of Object.entries(CL)) {
  const s = sample('/tmp/mdl/anim/' + file + '.fbx');
  let F = s.frames.map(f => { const J = []; for (let j = 0; j < 15; j++) J.push(f[j*4] * K, f[j*4+1] * K, f[j*4+2] * K); return J; });
  if (loop) F = F.slice(0, -1);
  const n = F.length;
  if (loop) {      // remove root drift (linear over the loop) using pelvis
    const a = s.frames[0], b = s.frames[s.frames.length - 1], ddx = (b[0] - a[0]) * K, ddz = (b[2] - a[2]) * K;     // 마지막 장면(끝 시각)과 첫 장면의 차이 = 한 바퀴 동안 나아간 거리
    F.forEach((J, i) => { for (let j = 0; j < 15; j++) { J[j*3] -= ddx * i / n; J[j*3+2] -= ddz * i / n; } });
  }
  // natural ground speed: planted foot velocity (lowest foot)
  let vs = [];
  if (loop) for (let i = 0; i < n; i++) { const A = F[i], B = F[(i + 1) % n]; const f = A[34] < A[43] ? 33 : 42; if (Math.min(A[34], A[43]) < 0.09) vs.push(Math.hypot(B[f] - A[f], B[f+2] - A[f+2]) * 30); }
  vs.sort((a, b) => a - b); let speed = vs.length ? vs[Math.floor(vs.length * 0.5)] : 0;
  if (loop) { const a = s.frames[0], b = s.frames[s.frames.length - 1], dr = Math.hypot(b[0] - a[0], b[2] - a[2]) * K; if (dr > 0.3) speed = dr / s.dur; }
  // centre: mean head xz -> target
  let hx = 0, hz = 0; for (const J of F) { hx += J[6]; hz += J[8]; } hx /= n; hz /= n;
  let ox = HEAD[st][0] - hx, oz = HEAD[st][1] - hz;
  if (!loop) { ox = -F[0][0]; oz = 0.04 - F[0][2]; }
  F.forEach(J => { for (let j = 0; j < 15; j++) { J[j*3] += ox; J[j*3+2] += oz; } });
  // phase: start where right foot is most forward (min z) for loops
  if (loop && name !== 'cright' && name !== 'cleft') { let bi = 0; for (let i = 1; i < n; i++) if (F[i][35] < F[bi][35]) bi = i; F = F.slice(bi).concat(F.slice(0, bi)); }
  const q = new Int16Array(n * 45); F.forEach((J, i) => J.forEach((v, k) => q[i*45+k] = Math.round(v * 1000)));
  out.clips[name] = { n, dur: +(s.dur).toFixed(4), loop, speed: +speed.toFixed(3), d: Buffer.from(q.buffer).toString('base64') };
  console.log(name, 'n', n, 'dur', s.dur.toFixed(2), 'speed', speed.toFixed(2), 'cycle m', (speed * s.dur).toFixed(2));
}
fs.writeFileSync(process.argv[2] || '/tmp/mdl/moves.json', JSON.stringify(out));
console.log('bytes', fs.statSync(process.argv[2] || '/tmp/mdl/moves.json').size);

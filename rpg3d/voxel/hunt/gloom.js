// 승급 시험장의 어둠: 어둑시니와 큰 어둑시니의 몸짓. 그리는 법은 beast.js 와 같고 부위와 몸짓만 더한다(모형은 gloom.py)
// 어둑시니는 내버려 두면 자라고, 맞으면 줄어든다(grow). 멀어지면 땅에 스며들어 그늘로 미끄러져 와 발밑에서 솟는다(dive)
import { POSE, PARTS, D, sin, cos, mix, ss, hump, root, R, on, set, plant } from './beast.js';
const LIMBS = [['body', 'body'], ['head', 'head'], ['eyes', 'eyes', 1], ['shut', 'shut', 1], ['brow', 'brow', 1], ['armL', 'armL'], ['armR', 'armR'], ['clawL', 'clawL'], ['clawR', 'clawR'], ['ragA', 'rag'], ['ragB', 'rag'], ['pool', 'pool', 1]];
Object.assign(PARTS, { gloom: LIMBS, shade: [...LIMBS, ['many', 'many', 1]] });
/** s 모형의 크기. f.sunk 땅에 스민 만큼(0~1), f.swing 때리는 몸짓, f.dread 자란 만큼 */
const phantom = s => (f, t) => {
  const w = f.pace, i = 1 - w, q = f.id * 1.9, hurt = f.flinch, mad = f.angry ? 1 : 0, sunk = f.sunk || 0, slow = s > 1.2 ? .62 : 1, b = sin(t * 1.9 * slow + q), c = sin(t * 1.3 * slow + q * 1.7); let up = (4 + 1.8 * b) * s * (1 - sunk), fwd = 0, lean = 7 + 17 * w - 24 * hurt, roll = 3.5 * c * i, twist = 0, sq = .02 * b + (f.squash || 0), nod = -lean * .7 - 4 * mad, look = (16 * sin(t * .7 * slow + q * 2.1) * i) * (1 - mad), tilt = 6 * sin(t * .9 * slow + q) * i;
  /* 팔: a 위팔을 앞으로 드는 각(-가 앞), o 벌리는 각, e 팔꿈치를 굽히는 각(-가 앞) */
  let aL = -16 - 30 * w + 5 * b - 10 * mad * i, aR = -16 - 26 * w + 5 * c - 10 * mad * i, oL = 15 + 4 * c + 8 * mad, oR = 15 + 4 * b + 8 * mad, eL = -24 - 20 * w + 5 * c, eR = -24 - 22 * w + 5 * b; const jerk = (t * .21 + f.id * .37) % 1; if (i > .6 && !f.swing && jerk < .06) tilt += 26 * sin(jerk / .06 * Math.PI) * (f.id % 2 ? 1 : -1);          // 이따금 목이 꺾인다
  if (f.swing > 0) { const k = f.swing, back = hump(0, .30, .42, .52, k), go = hump(.44, .54, .62, .90, k); fwd = -.10 * back + (f.lunge || .5) * go; lean += -24 * back + 30 * go; up += (7 * back - 2 * go) * s; aL = mix(aL, -172, back) + 74 * go * (1 - back) * -1; aR = mix(aR, -166, back) - 62 * go * (1 - back); oL += 16 * back - 8 * go; oR += 16 * back - 8 * go; eL = mix(eL, -34, back) + 14 * go; eR = mix(eR, -30, back) + 12 * go; nod = -12 * back + 8 * go - lean * .5; sq += .06 * back - .10 * go; twist = (f.id % 2 ? 1 : -1) * 9 * (back - go); }
  if (f.state === 'rise') { const k = Math.min(1, f.t / f.r.rise), u = 1 - k; aL = mix(aL, -150, u); aR = mix(aR, -146, u); oL += 20 * u; oR += 20 * u; }
  if (hurt > .05) { aL += 40 * hurt; aR += 46 * hurt; oL += 22 * hurt; oR += 22 * hurt; }
  plant(f, fwd, up - 74 * s * sunk * (f.size > 1 ? 1 / Math.sqrt(f.size) : 1), sq, twist * D); set(R.body, root, 0, 0, 0, lean * .8, 0, roll);
  set(R.head, R.body, 0, 50.5 * s, 4.5 * s, nod, look, tilt - roll); on.shut = hurt > .25; on.brow = !on.shut && (mad || f.swing > 0); on.eyes = !on.shut && !on.brow; for (const k of ['eyes', 'shut', 'brow']) R[k].copy(R.head); if (s > 1.2) R.many.copy(R.body);
  set(R.armL, R.body, 13.4 * s, 47 * s, -.5 * s, aL - lean * .5, 0, oL); set(R.armR, R.body, -13.4 * s, 47 * s, -.5 * s, aR - lean * .5, 0, -oR); set(R.clawL, R.armL, 2 * s, -21.5 * s, -1 * s, eL, 0, -oL * .5); set(R.clawR, R.armR, -2 * s, -21.5 * s, -1 * s, eR, 0, oR * .5);
  set(R.ragA, R.body, 5.5 * s, 22 * s, -6 * s, -46 + 34 * w + 9 * b - lean, 12 + 8 * c, 8); set(R.ragB, R.body, -6 * s, 31 * s, -6.5 * s, -38 + 28 * w + 9 * c - lean, -14 - 8 * b, -8);
  on.pool = sunk > .04 || f.state === 'rise'; if (on.pool) { const k = f.state === 'rise' ? 1 - ss(.7, 1.1, f.t / f.r.rise) : Math.min(1, sunk * 1.6), g = k * (1 + .06 * sin(t * 9 + q)); plant(f, 0, .8, 0, t * .8 + q); set(R.pool, root, 0, 0, 0, 0, 0, 0, Math.max(.01, g), 1, Math.max(.01, g)); }
};
POSE.gloom = phantom(1); POSE.shade = phantom(1.72);

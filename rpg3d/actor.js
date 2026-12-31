// 캐릭터 하나의 움직임: 서기, 걷기, 칼 뽑기, 평타, 스킬을 섞는다. 쇼룸과 게임이 같이 쓴다
import * as T from '../closet/three.module.min.js';
import { Player } from './motion.js';
const PI = Math.PI, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (a, b, k) => a + (b - a) * k;
// 빠르기(m/s): 앞, 옆, 뒤
export const SPEED = { hand:{ f:5.0, s:3.7, b:3.0 }, back:{ f:5.2, s:4.6, b:2.2 }, walk:1.5 };
// 걸음 동작: [걷기, 달리기]
const SET = { hand:{ f:['walk', 'run'], b:['walkb', 'runb'], l:['walkl', 'runl'], r:['walkr', 'runr'] }, back:{ f:['swalk', 'srun'], b:['swalkb', 'swalkb'], l:['swalk', 'srun'], r:['swalk', 'srun'] } };
const DIR = { f:0, l:PI / 2, r:-PI / 2, b:PI };
export class Actor {
  constructor(H, M) {
    this.H = H; this.M = M; this.P = new Player(H, M); this.pos = new T.Vector3(); this.yaw = 0; this.move = { x:0, z:0 }; this.v = { x:0, z:0 };      // move: 몸 기준으로 가고 싶은 쪽(x 왼쪽, z 앞), 길이 1 은 달리기
    this.A = 0; this.drawn = false; this.t = 0; this.phase = 0; this.L = 0; this.dir = { f:1, b:0, l:0, r:0 }; this.d = 'f'; this.acts = []; this.auto = false; this.swing = 0; this.every = 1.65; this.n = 0; this.grip = 0; this.on = {}; H.animate = dt => this.pose(dt);
  }
  get act() { const a = this.acts.at(-1); return a && !a.out ? a : null; }
  get busy() { const a = this.act; return !!a && !a.soft; }
  /** 동작 하나를 시작한다. lock: 그동안 걷지 못함, soft: 언제든 다른 동작으로 넘어가도 됨 */
  play(name, o = {}) { const c = this.M.clips[name]; if (!c) return null; for (const a of this.acts) a.out = true; const a = { name, c, t:o.back ? c.dur : 0, w:0, rate:c.rate, hits:[...(c.hit || [])], ...o }; this.acts.push(a); if (this.acts.length > 3) this.acts.shift(); this.on.play?.(a); return a; }
  arm(on, then) { if (on === this.drawn) { then?.(); return; } if (this.busy) return; this.drawn = on; this.play('draw', on ? { then } : { back:true, then }); }
  attack() { const k = ['a1', 'a2'][this.n++ % 2]; this.swing = this.every; return this.play(k, { hit:true }); }
  skill(i) { if (this.busy && !this.act.hit) return; const go = () => this.play('s' + i, { lock:i !== 3, skill:i }); if (!this.drawn) this.arm(true, go); else go(); }
  jump() { if (this.busy) return; const m = Math.hypot(this.v.x, this.v.z) > 1.2; this.play(this.drawn ? (m ? 'jumpr' : 'jump') : m ? 'sjumpr' : 'sjump', { air:true }); }
  hurt(big) { if (!this.drawn) this.arm(true, () => this.hurt(big)); else this.play(big ? 'hit2' : 'hit', {}); }
  die() { this.auto = false; if (!this.drawn) this.arm(true, () => this.die()); else this.play(this.n++ % 2 ? 'death2' : 'death', { lock:true, stay:true }); }
  rise() { const a = this.acts.find(a => a.stay); if (a) { a.stay = false; this.play(a.name, { back:true, rate:1.7, lock:true }); } }
  update(dt) {
    this.dt = dt; this.t += dt; const act = this.act, lock = act && act.lock, H = this.H, S = this.drawn ? SPEED.hand : SPEED.back; this.swing -= dt;
    // 저절로 이어지는 평타
    if (this.auto && !this.busy && this.swing <= 0) { if (!this.drawn) this.arm(true); else this.attack(); }
    // 걸음
    let { x, z } = this.move, m = Math.hypot(x, z); if (lock) m = 0; const th = Math.atan2(x, z), q = Math.abs(th), sp = m < .02 ? 0 : (q < 1.1 ? S.f : q < 2.05 ? S.s : S.b) * Math.min(1, m), k = 1 - Math.exp(-dt * (m ? 11 : 14)), g = m ? sp / m : 0; this.v.x = near(this.v.x, x * g, k); this.v.z = near(this.v.z, z * g, k);
    const v = Math.hypot(this.v.x, this.v.z), c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.pos.x += (this.v.x * c + this.v.z * s) * dt; this.pos.z += (-this.v.x * s + this.v.z * c) * dt; this.speed = v;
    if (v > .3) { const h = Math.atan2(this.v.x, this.v.z); if (Math.abs(wrap(h - DIR[this.d])) > .96) this.d = Object.keys(DIR).reduce((a, b) => Math.abs(wrap(h - DIR[a])) < Math.abs(wrap(h - DIR[b])) ? a : b); this.head = h; }
    for (const n in this.dir) this.dir[n] = Math.max(0, Math.min(1, this.dir[n] + (n === this.d ? dt : -dt) / .15)); this.L = near(this.L, ss(.2, 1.1, v), 1 - Math.exp(-dt * 16)); this.A = Math.max(0, Math.min(1, this.A + (this.drawn ? dt : -dt) / .35));
    // 칼을 들고 가만히 있으면 가끔 둘러본다
    if (act?.soft && (v > .3 || this.auto)) act.out = true; this.still = act || v > .1 || !this.drawn ? 0 : (this.still || 0) + dt; if (this.still > 6) { this.still = 0; this.play('look', { soft:true, quiet:true }); }
    // 하던 동작
    for (const a of [...this.acts]) {
      const p = a.t; a.t += (a.back ? -dt : dt) * a.rate; const done = a.back ? a.t <= .02 : a.t >= a.c.end; if (done && !a.stay) a.out = true; a.w = Math.max(0, Math.min(1, a.w + (a.out ? -dt / a.c.fout : dt / a.c.fin)));
      if (!a.out && !a.back) while (a.hits.length && a.t >= a.hits[0]) { a.hits.shift(); this.on.hit?.(a, a.hits.length); }
      if (a.c.tk.root && !a.back) { const f = (t, i) => this.P.track(a.c, 'root', t, i), w = a.reach ?? 1, dx = (f(a.t, 0) - f(p, 0)) * w, dz = (f(a.t, 1) - f(p, 1)) * w; this.pos.x += dx * c + dz * s; this.pos.z += -dx * s + dz * c; }
      if (a.out && !a.done) { a.done = true; a.then?.(); }
      if (a.out && a.w <= 0) this.acts.splice(this.acts.indexOf(a), 1);
    }
    this.limit?.(this.pos); H.root.position.copy(this.pos); H.root.rotation.y = this.yaw; H.update(dt);
  }
  /** 뼈에 자세를 입힌다(H.update 가 부른다) */
  pose() {
    const { P, H, A, L, dt } = this, C = this.M.clips; if (A < 1) { H.stand(); P.take(); } else P.base('guard', this.t); if (A > 0 && A < 1) P.add('guard', this.t, ss(0, 1, A));
    if (L > .002) { // 걸음: 방향과 빠르기마다 섞는다. 발 디디는 때는 모두 같다
      const v = Math.max(.4, this.speed), r = ss(1.9, 3.1, v), use = []; let W = 0, st = 0; for (const [k, w0] of [['back', 1 - A], ['hand', A]]) if (w0 > 0) for (const d in this.dir) { const w1 = w0 * this.dir[d]; if (w1 <= 0) continue; const [a, b] = SET[k][d], side = k === 'back' && (d === 'l' || d === 'r'), tw = side ? this.head * .92 : wrap(this.head - DIR[d]), run = a === b ? 0 : r; for (const [n, w] of [[a, w1 * (1 - run)], [b, w1 * run]]) if (w > .001 && C[n]) { use.push([n, w, tw]); W += w; st += w * C[n].stride; } }
      this.phase = (this.phase + v * dt / (st / W || 1)) % 1; for (const [n, w, tw] of use) P.pile(n, this.phase * C[n].dur, w, tw); P.over(L);
    }
    let arm = this.drawn ? 1 : 0, two = 1, reach = 0, down = 0;
    for (const a of this.acts) { const w = ss(0, 1, a.w), low = a.lock || a.air ? 1 : 1 - L; P.add(a.name, a.t, w, low); if (/^death/.test(a.name)) down = Math.max(down, w); const k = P.track(a.c, 'two', a.t); two = near(two, k ?? 1, w); if (a.name === 'draw') { arm = P.track(a.c, 'armed', a.t); reach = P.track(a.c, 'reach', a.t) * w; } }
    P.put(); H.armed = arm; H.two = two; H.reach = reach; H.down = down; const f = Math.max(arm, reach > .6 ? 1 : 0), run = L * ss(2.5, 4, this.speed || 0) * .45; H.fingers(Math.max(arm * two, run * (1 - arm)), Math.max(f, run * (1 - f)), .5);
  }
}

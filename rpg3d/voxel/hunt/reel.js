// 이어지는 장면의 바탕: 당산제(rite.js)와 여는 장면(prologue.js)이 함께 쓴다
// 장면마다 눈과 보는 곳이 처음에서 끝으로 흐르고, 자막과 소리와 일이 제때 나온다. 누르면 다음 장면, Esc 면 끝으로. 위아래의 띠와 자막은 scroll.js 의 screen
import { T } from './lib.js';
export const VEIL = .46, ease = k => k * k * (3 - 2 * k);
export class Reel {
  /** g: W, Ear, roll(scroll.js), done(). 물려받은 쪽이 shots 와, 막 뒤에서 차리는 stage(), 치우는 strike() 를 갖는다 */
  constructor(g) { Object.assign(this, { g, t: 0, n: -1, s: null, end: 0, dim: 0, began: false, look: new T.Vector3(), veil: document.querySelector('#veil') }); const { screen } = g.roll; screen.on(true); screen.el.onclick = () => this.next(); this.veil.classList.add('on'); }
  /** 장면 하나: eye 와 look 은 [처음, 끝]. 높이는 on 자리의 땅에서부터, 가로세로는 from(없으면 마을 한가운데)에서부터
   *  long 길이(초), who 와 text 자막, beats [[언제, 소리, 크기]], does [[언제, 할 일]], act() 시작할 때, dark 막을 내렸다 올리며 바꾼다 */
  cut(shots) { for (const s of this.shots = shots) { const [x, z] = s.from || [0, 0], y = this.g.W.height(...s.on); for (const k of ['eye', 'look']) s[k] = s[k].map(([a, b, c]) => new T.Vector3(x + a, y + b, z + c)); } }
  next() { if (this.s && !this.end && !this.dim && this.t >= .5) this.turn(); }
  skip() { if (!this.end) this.close(); }
  turn() {
    const s = this.shots[this.n + 1]; if (!s) return this.close(); const { screen } = this.g.roll; if (s.dark && this.s && !this.dim) { this.dim = .001; this.veil.classList.add('on'); return screen.line(); }
    this.dim = 0; this.n++; this.s = s; this.t = this.beat = this.deed = 0; if (this.n) this.veil.classList.remove('on'); screen.line(s.who, s.text); s.act?.();
  }
  close() { this.end = .001; this.veil.classList.add('on'); this.g.roll.screen.line(); }
  step(dt) {
    this.t += dt; if (this.end) { const was = this.end; this.end += dt; if (was < VEIL && this.end >= VEIL) this.leave(); return; } if (this.n < 0) { if (this.t > VEIL) { this.began = true; this.stage(); this.turn(); this.veil.classList.remove('on'); } return; } if (this.dim && (this.dim += dt) > VEIL) this.turn();
    const { beats = [], does = [], long, run } = this.s; while (this.beat < beats.length && this.t >= beats[this.beat][0]) { const [, n, v] = beats[this.beat++]; this.g.Ear.play(n, 0, v); } while (this.deed < does.length && this.t >= does[this.deed][0]) does[this.deed++][1](); run?.(dt, this.t); if (this.t > long && !this.dim && !this.end) this.turn();
  }
  /** 막 뒤에서 치우고 놀이로 돌려준다 */
  leave() { this.strike(); this.s = null; this.g.roll.screen.on(false); this.veil.classList.remove('on'); this.g.done(); }
  /** 카메라를 장면에 맞춘다. 막이 오르기 전에는 여느 시점 */
  aim(cam, eye) { const s = this.s; if (!s || this.n < 0) return; const k = ease(Math.min(1, this.t / (s.long + .5))); eye.copy(s.eye[0]).lerp(s.eye[1], k); this.look.copy(s.look[0]).lerp(s.look[1], k); cam.position.copy(eye); cam.lookAt(this.look); }
}

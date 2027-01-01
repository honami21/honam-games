// 첫 화면: 밤의 당산나무 둘레를 다섯 도깨비불이 돌고, 기사가 그 앞에 서 있다. 앞에 뜬 제목은 칸칸이 빚은 모형이라(village/title.bin, title.py) 커서를 따라 기울고 푸른 불에서 나타난다
// 이어하기를 누르면 하늘이 그 기사의 시각으로 돌면서 눈이 그대로 놀이의 시점으로 내려온다. 기사는 넷까지(life.js 의 roster)
import { T, skin, crowd, cube } from './lib.js';
import { ease } from './reel.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, damp = (k, dt) => 1 - Math.exp(-k * dt), some = (a, b) => a + Math.random() * (b - a), O = new T.Object3D(), LOOK = new T.Vector3(), SPOT = [-4.05, -2.7], TREE = [-4.4, -8.6], NIGHT = 21.5, LIFT = 500, WIDE = 6.1, TALL = .564, MID = new T.Vector3(0, -1.71, -.2), GLOW = new T.Color(0x1fb8b4), LONG = 1.9, make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export class Title {
  /** g: me, my, W, H, S, P(모형 묶음), five, Ear, phone, UI, L(life.js), play() 이어하기가 끝났을 때, begin() 새 기사의 여는 장면, unseen() 여는 장면을 아직 못 본 기사인가, leave(주소) */
  constructor(g) {
    const { me, W, H, L, five } = g; Object.assign(this, { g, t: 0, out: 0, mx: 0, my: 0, sx: 0, sy: 0, hour: g.my.hour, list: L.roster(), fresh: L.fresh && !L.TRY }); this.i = Math.max(0, this.list.findIndex(k => k.on)); W.hour = NIGHT; W.paint(); Object.assign(me, { x: SPOT[0], z: SPOT[1], y: W.height(...SPOT), speed: 0, yaw: Math.PI, head: Math.PI }); H.rest(); W.spread(me.x, me.z); five.take(null); document.body.classList.add('film', 'titled');
    /* 제목은 제 무대에 따로 세운다: 밤빛에 물들지 않고, 나뭇가지에 가리지 않는다. 마을의 등불이 닿지 않게 높이 띄운다 */
    const S = this.S = new T.Scene(), sun = this.sun = new T.DirectionalLight(0xfff0d2, 2.7), mat = this.mat = skin({ soft: .42, lift: .20, ghost: true }); S.add(new T.HemisphereLight(0xfff4e4, 0x6a5a8c, 1.5), sun, sun.target); sun.target.position.y = LIFT; const m = this.logo = new T.InstancedMesh(crowd(g.P.geo('logo'), 1), mat, 1); m.frustumCulled = false; m.setMatrixAt(0, O.matrix.identity()); S.add(m); this.cam = new T.PerspectiveCamera(30, 1, 1, 90);
    const n = this.n = g.phone ? 18 : 30, e = this.embers = new T.InstancedMesh(cube(1), new T.MeshBasicMaterial(), n); e.frustumCulled = false; S.add(e); this.bits = Array.from({ length: n }, (_, i) => this.ember({ i }, Math.random())); for (let i = 0; i < n; i++) e.setColorAt(i, new T.Color([0x2fd6cf, 0xa8fff2, 0x18a6b4, 0xffb24a][i % 4]));
    this.el = make(`<div id="title"><div class="knight"><button type="button" class="turn" data-t="-1" aria-label="앞 기사"></button><p></p><button type="button" class="turn next" data-t="1" aria-label="다음 기사"></button><button type="button" class="x" data-t="x" aria-label="지우기"></button></div><div class="line">${this.fresh ? '' : '<button type="button" class="btn ok" data-t="go">이어하기</button>'}<button type="button" class="btn${this.fresh ? ' ok' : ''}" data-t="new">새로 시작</button><button type="button" class="btn" data-t="set">설정</button></div></div>`); document.body.append(this.el); this.draw();
    this.el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.blur(); this.press(b.dataset.t); } }); this.move = e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; }; addEventListener('pointermove', this.move);
  }
  get menu() { return !this.out; } get solid() { return !this.out; }
  /** 고른 기사의 레벨과 별명. 주인공은 그 기사의 무기를 든다 */
  draw() { const k = this.list[this.i], p = this.el.querySelector('p'), many = this.list.length > 1, box = this.el.firstChild; box.hidden = this.fresh; if (this.fresh) return; p.innerHTML = `<b>Lv ${k.lv}</b>${k.title}`; for (const b of box.querySelectorAll('.turn')) b.hidden = !many; box.querySelector('.x').hidden = k.aid;          /* 미리보기의 도움 받는 기사는 늘 있으므로 지우지 못한다 */ this.g.H.hold(k.arm); this.el.querySelector('[data-t=new]').disabled = !this.g.L.room(); }
  press(k) {
    const { g } = this, { Ear, L, UI } = g; if (this.out) return; Ear.wake();
    if (k === 'set') return UI.open('set'); if (k === 'x') { const d = this.list[this.i]; return UI.ask({ title: '이 기사를 지울까요?', ok: '지우기', sum: () => `Lv ${d.lv} ${d.title}` }, () => { L.dismiss(this.i); g.leave('village.html'); }); }
    if (+k) { this.i = (this.i + +k + this.list.length) % this.list.length; Ear.play('tick'); return this.draw(); }
    Ear.play(k === 'new' ? 'drum' : 'soul'); if (k === 'new') { if (this.fresh) { this.drop(); return g.begin(); } if (L.enlist()) g.leave('village.html?new'); return; }
    if (!this.list[this.i].on) { L.sit(this.i); return g.leave('village.html?go'); } if (g.unseen()) { this.drop(); return g.begin(); } this.out = .001; this.el.classList.add('out'); Ear.play('soul');
  }
  /** Enter 와 Space 는 첫 단추, 왼쪽과 오른쪽 화살표는 기사 고르기 */
  next() { this.press(this.fresh ? 'new' : 'go'); } skip() { this.press('set'); } key(code) { if (/^Arrow(Left|Right)$/.test(code) && this.list.length > 1 && !this.fresh) this.press(code === 'ArrowLeft' ? '-1' : '1'); }
  ember(b, u = 0) { const a = Math.random() < .5 ? -1 : 1; return Object.assign(b, { x: a * some(1.5, 3.1), y: some(-1.5, .9), v: some(.25, .7), l: some(1.6, 3.4), t: u * 2, s: some(.022, .05), w: some(0, 6) }); }
  hold(me) { me.speed = 0; me.x = SPOT[0]; me.z = SPOT[1]; }
  step(dt) {
    const { g } = this, { five, W, Ear } = g; this.t += dt; const t = this.t; if (this.out) { const was = this.out; this.out += dt; const k = ease(clamp(this.out / (LONG - .3), 0, 1)), span = ((this.hour - NIGHT) % 24 + 24) % 24; W.hour = (NIGHT + span * k) % 24; if (was < LONG && this.out >= LONG) { this.drop(); W.hour = this.hour; return g.play(); } }
    const grow = ease(clamp(t / 1.4, 0, 1)) * (1 - ease(clamp(this.out / .9, 0, 1))); if (grow > .03) Object.keys(FLAMES).forEach((k, i) => { const a = t * .24 + i / 5 * 6.283, r = 3.25 + .25 * Math.sin(t * .5 + i * 2); five.show(k, TREE[0] + Math.sin(a) * r, W.height(...TREE) + 3.1 + .6 * Math.sin(t * .7 + i * 1.9), TREE[1] + Math.cos(a) * r, 1.5 * grow, 30 + i, 1); }); if (Ear.live && !this.rung) { this.rung = true; if (t < 20 && !this.out) Ear.play('gong', 0, .4); }
  }
  /** 눈: 기사의 등 뒤 낮은 데서 나무를 올려다보며 천천히 숨 쉬듯 흔들린다 */
  aim(cam, eye) {
    const { W } = this.g, t = this.t, tall = innerWidth < innerHeight, q = (this.q0 ||= new T.Quaternion()).copy(cam.quaternion), to = (this.e0 ||= new T.Vector3()).copy(eye), dt = Math.min(.05, t - (this.seen ?? t)); this.seen = t; this.sx += (this.mx - this.sx) * damp(3.2, dt); this.sy += (this.my - this.sy) * damp(3.2, dt); const y = W.height(-3.9, 2.2), far = .15 * (1 - ease(clamp(t / 6, 0, 1)));          /* 왼쪽 뒤에 화로가 있어 더 물러나면 눈앞을 가린다 */
    eye.set(-4.02 + .10 * Math.sin(t * .23) + this.sx * .30, y + .92 + 1.6 * far + .05 * Math.sin(t * .31) - this.sy * .12 + (tall ? .25 : 0), 2.15 + far); LOOK.set(-4.28, y + (tall ? 1.15 : 2.2), TREE[1]); cam.position.copy(eye); cam.lookAt(LOOK); const k = ease(clamp(this.out / LONG, 0, 1)); if (k) { eye.lerp(to, k); cam.position.copy(eye); cam.quaternion.slerp(q, k); }
  }
  /** 마을을 그린 위에 제목을 그린다 */
  over(R, w, h) {
    const t = this.t, tall = w < h, frac = tall ? .93 : Math.min(.41, .43 * h / (w * TALL)), c = this.cam, m = this.logo, gone = Math.max(1 - clamp((t - .55) / 1.25, 0, 1), clamp(this.out / .75, 0, 1)), flash = Math.max(0, 1 - Math.abs(t - 1.75) / .5) * .5; if (gone >= 1) return; c.aspect = w / h; const d = WIDE / (frac * 2 * Math.tan(c.fov * Math.PI / 360) * c.aspect); c.position.set(0, LIFT, d); c.near = d - 4; c.far = d + 4; c.setViewOffset(w, h, 0, Math.round(h * (tall ? .27 : .265)), w, h); c.updateMatrixWorld();
    O.rotation.set(this.sy * .10 + .018 * Math.sin(t * .6), this.sx * .17 + .03 * Math.sin(t * .43), 0); O.position.copy(MID).applyEuler(O.rotation); O.position.y += LIFT + .03 * Math.sin(t * .9); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(0, O.matrix); this.mat.ghost.copy(GLOW).multiplyScalar(.10 + .90 * clamp(gone * 2.4, 0, 1)); m.instanceMatrix.needsUpdate = true; const mood = m.geometry.attributes.aMood; mood.setXY(0, gone, flash); mood.needsUpdate = true; this.sun.position.set(-2.4 + this.sx * 3, LIFT + 3.6, 5.2);
    const e = this.embers, dt = Math.min(.05, t - (this.last ?? t)); this.last = t; this.bits.forEach((b, i) => { b.t += dt; if (b.t > b.l) this.ember(b); const u = b.t / b.l, s = b.s * Math.sin(Math.PI * clamp(u, 0, 1)) * (1 - gone); O.position.set(b.x + .16 * Math.sin(b.w + b.t * 2), LIFT + b.y + b.v * b.t, .3); O.rotation.set(0, 0, 0); O.scale.setScalar(Math.max(.0001, s)); O.updateMatrix(); e.setMatrixAt(i, O.matrix); }); e.instanceMatrix.needsUpdate = true; R.autoClear = false; R.clearDepth(); R.render(this.S, c); R.autoClear = true;
  }
  drop() { removeEventListener('pointermove', this.move); document.body.classList.remove('film', 'titled'); this.el.remove(); this.mat.dispose(); this.embers.material.dispose(); }
}

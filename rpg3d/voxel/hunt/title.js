// 첫 화면: 밤의 당산나무 둘레를 다섯 도깨비불이 돌고, 주인공이 그 앞에서 이쪽을 보고 서 있다. 앞에 뜬 제목은 칸칸이 빚은 모형이라(village/title.bin, title.py) 커서를 따라 기울고 푸른 불에서 나타난다
// 이어하기를 누르면 주인공이 나무 쪽으로 돌아서고, 하늘이 그 사람의 시각으로 돌면서 눈이 그대로 놀이의 시점으로 내려온다. 사람은 넷까지(life.js 의 roster)
// 새로 시작을 누르면 직업마다 한 사람씩 걸어 들어와 이쪽을 보고 서고, 고른 사람이 한 걸음 나와 무기를 겨눈다
import { T, skin, crowd, cube } from './lib.js';
import { ease } from './reel.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, damp = (k, dt) => 1 - Math.exp(-k * dt), some = (a, b) => a + Math.random() * (b - a), O = new T.Object3D(), LOOK = new T.Vector3(), SPOT = [-4.05, -3.05], TREE = [-4.4, -8.6], NIGHT = 21.5, LIFT = 500, WIDE = 6.1, TALL = .564, MID = new T.Vector3(0, -1.71, -.2), GLOW = new T.Color(0x1fb8b4), LONG = 1.9, ROW = .84, FRONT = .3, KEYS = Object.keys(CLASSES), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), EYE = new T.Vector3(), AT = new T.Vector3(), make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export class Title {
  /** g: me, my, W, H, cast { 직업: 몸 }(H 는 지금 앉은 사람의 것), S, P(모형 묶음), five, Ear, F, phone, UI, L(life.js), play() 이어하기가 끝났을 때, begin() 새 사람의 여는 장면, unseen() 여는 장면을 아직 못 본 사람인가, leave(주소) */
  constructor(g) {
    const { me, W, H, L, five } = g; Object.assign(this, { g, t: 0, out: 0, pick: -1, near: 0, key: new T.Vector3(), mx: 0, my: 0, sx: 0, sy: 0, hour: g.my.hour, list: L.roster(), fresh: L.fresh && !L.TRY }); this.i = Math.max(0, this.list.findIndex(k => k.on)); W.hour = NIGHT; W.paint(); Object.assign(me, { x: SPOT[0], z: SPOT[1], y: W.height(...SPOT), speed: 0, yaw: FRONT, head: FRONT }); H.rest(); this.spots = Object.fromEntries(KEYS.map(k => [k, { x: SPOT[0], z: SPOT[1], yaw: FRONT, v: 0 }])); W.spread(me.x, me.z); five.take(null); document.body.classList.add('film', 'titled');
    /* 제목은 제 무대에 따로 세운다: 밤빛에 물들지 않고, 나뭇가지에 가리지 않는다. 마을의 등불이 닿지 않게 높이 띄운다 */
    const S = this.S = new T.Scene(), sun = this.sun = new T.DirectionalLight(0xfff0d2, 2.7), mat = this.mat = skin({ soft: .42, lift: .20, ghost: true }); S.add(new T.HemisphereLight(0xfff4e4, 0x6a5a8c, 1.5), sun, sun.target); sun.target.position.y = LIFT; const m = this.logo = new T.InstancedMesh(crowd(g.P.geo('logo'), 1), mat, 1); m.frustumCulled = false; m.setMatrixAt(0, O.matrix.identity()); S.add(m); this.cam = new T.PerspectiveCamera(30, 1, 1, 90);
    const n = this.n = g.phone ? 18 : 30, e = this.embers = new T.InstancedMesh(cube(1), new T.MeshBasicMaterial(), n); e.frustumCulled = false; S.add(e); this.bits = Array.from({ length: n }, (_, i) => this.ember({ i }, Math.random())); for (let i = 0; i < n; i++) e.setColorAt(i, new T.Color([0x2fd6cf, 0xa8fff2, 0x18a6b4, 0xffb24a][i % 4]));
    this.el = make(`<div id="title"><div class="who"><button type="button" class="turn" data-t="-1" aria-label="앞 사람"></button><p></p><button type="button" class="turn next" data-t="1" aria-label="다음 사람"></button><button type="button" class="x" data-t="x" aria-label="지우기"></button></div><div class="line"></div></div>`); document.body.append(this.el); this.draw();
    this.el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.blur(); this.press(b.dataset.t); } }); this.move = e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = e.clientY / innerHeight * 2 - 1; }; addEventListener('pointermove', this.move); this.tap = e => { if (this.pick >= 0 && e.target.id === 'c') this.point(e.clientX / innerWidth * 2 - 1); }; addEventListener('pointerdown', this.tap);
  }
  get menu() { return !this.out; } get solid() { return !this.out; }
  /** 가운데 줄: 이어 할 사람의 레벨과 별명, 또는 새로 고르는 직업과 그 무기. 그 아래 단추들 */
  draw() {
    const { L, cast } = this.g, picking = this.pick >= 0, k = this.list[this.i], [box, line] = this.el.children, btn = (t, ko, ok, off) => `<button type="button" class="btn${ok ? ' ok' : ''}" data-t="${t}"${off ? ' disabled' : ''}>${ko}</button>`; line.innerHTML = picking ? btn('start', '시작', 1) + btn('back', '뒤로') : (this.fresh ? '' : btn('go', '이어하기', 1)) + btn('new', '새로 시작', this.fresh, !L.room()) + btn('set', '설정');
    box.hidden = this.fresh && !picking; if (box.hidden) return; for (const b of box.querySelectorAll('.turn')) b.hidden = (picking ? KEYS : this.list).length < 2; box.querySelector('.x').hidden = picking || k.aid;          /* 미리보기의 도움 받는 사람은 늘 있으므로 지우지 못한다 */
    const c = KEYS[this.pick]; box.querySelector('p').innerHTML = picking ? `<b>${CLS_NAME[c]}</b>${WTYPE[CLASSES[c].type]}` : `<b>Lv ${k.lv}</b>${k.title}`; this.arm = picking ? CLASSES[this.g.my.cls].first : k.arm;          /* 지금 앉은 사람의 몸은 main.js 가 이 무기를 들린다 */ if (!picking) cast[k.cls].hold(k.arm); else for (const c of KEYS) cast[c].hold(CLASSES[c].first);
  }
  /** 직업을 고른다. 고르기를 시작하면 나머지 사람들이 양옆에서 걸어 들어온다 */
  choose(i) { const { Ear } = this.g; if (this.pick < 0) { const was = this.fresh ? this.g.my.cls : this.list[this.i].cls; KEYS.forEach((k, j) => { if (k === was) return; const q = this.spots[k], side = j < KEYS.length / 2 ? -1 : 1; Object.assign(q, { x: SPOT[0] + side * (2.5 + .5 * j), z: SPOT[1] - .5, yaw: -side * Math.PI / 2, v: 0 }); this.g.cast[k].rest(); }); } else if (i !== this.pick) Ear.play('tick'); this.pick = i; this.draw(); }
  /** 사람을 바로 눌러 고른다. x 는 화면의 가로 자리(-1~1) */
  point(x) { if (!this.cam3) return; let to = -1, d = .22; KEYS.forEach((k, i) => { const q = this.spots[k], e = Math.abs(AT.set(q.x, this.g.me.y + .9, q.z).project(this.cam3).x - x); if (e < d) { d = e; to = i; } }); if (to >= 0 && to !== this.pick) this.choose(to); }
  press(k) {
    const { g } = this, { Ear, L, UI, my } = g, n = this.pick >= 0 ? KEYS.length : this.list.length; if (this.out) return; Ear.wake();
    if (k === 'set') return UI.open('set'); if (k === 'x') { const d = this.list[this.i]; return UI.ask({ title: '이 캐릭터를 지울까요?', ok: '지우기', sum: () => `Lv ${d.lv} ${d.title}` }, () => { L.dismiss(this.i); g.leave('village.html'); }); }
    if (+k) { if (this.pick >= 0) return this.choose((this.pick + +k + n) % n); this.i = (this.i + +k + n) % n; Ear.play('tick'); return this.draw(); }
    if (k === 'new') { Ear.play('drum'); return this.choose(Math.max(0, KEYS.indexOf(this.fresh ? my.cls : this.list[this.i].cls))); } if (k === 'back') { Ear.play('tick'); this.pick = -1; return this.draw(); } Ear.play('soul');
    if (k === 'start') { const c = KEYS[this.pick]; if (this.fresh) { if (c === my.cls) { this.drop(); return g.begin(); } L.recast(c); } else if (!L.enlist(c)) return; return g.leave('village.html?new'); }
    if (!this.list[this.i].on) { L.sit(this.i); return g.leave('village.html?go'); } if (g.unseen()) { this.drop(); return g.begin(); } this.out = .001; this.el.classList.add('out');
  }
  /** Enter 와 Space 는 첫 단추, Esc 는 뒤로(또는 설정), 왼쪽과 오른쪽 화살표(A, D)는 사람 고르기 */
  next() { this.press(this.pick >= 0 ? 'start' : this.fresh ? 'new' : 'go'); } skip() { this.press(this.pick >= 0 ? 'back' : 'set'); } key(code) { if (/^(Arrow(Left|Right)|Key[AD])$/.test(code) && (this.pick >= 0 || this.list.length > 1 && !this.fresh)) this.press(/Left|A$/.test(code) ? '-1' : '1'); }
  ember(b, u = 0) { const a = Math.random() < .5 ? -1 : 1; return Object.assign(b, { x: a * some(1.5, 3.1), y: some(-1.5, .9), v: some(.25, .7), l: some(1.6, 3.4), t: u * 2, s: some(.022, .05), w: some(0, 6) }); }
  hold(me) { const q = this.spots[this.g.my.cls]; me.speed = q.v; me.x = q.x; me.z = q.z; me.yaw = q.yaw; me.head = q.yaw - (this.pick >= 0 || this.out ? 0 : FRONT * .8 - this.sx * .3); }          /* 몸은 비스듬히, 얼굴은 이쪽으로. 커서를 따라 조금 돌아본다 */
  /** 사람들: 이어 할 때는 한 사람만, 고를 때는 모두 이쪽을 보고 선다. 제자리까지는 걸어간다. 이어하기를 누르면 나무 쪽으로 돌아선다 */
  stand(dt) {
    const { cast, H, W, F, my } = this.g, n = KEYS.length, picking = this.pick >= 0, mine = this.fresh ? my.cls : this.list[this.i].cls; this.near += ((picking ? 1 : 0) - this.near) * damp(2.6, dt);
    KEYS.forEach((k, i) => {
      const b = cast[k], q = this.spots[k], on = picking || k === mine, sel = picking && i === this.pick; if (b.root.visible !== on) for (const m of [b.root, b.cape.mesh, b.tailA.mesh, b.tailB.mesh]) m.visible = on; if (!on) return Object.assign(q, { x: SPOT[0], z: SPOT[1], yaw: FRONT, v: 0 });
      const x = SPOT[0] + (picking ? (i - (n - 1) / 2) * 2 * ROW : 0), z = SPOT[1] + (sel ? .10 : picking ? -.55 : 0), dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), v = q.v = d < .02 ? 0 : Math.min(d * 5, 3.3), go = Math.min(d, v * dt); if (d > .001) { q.x += dx / d * go; q.z += dz / d * go; } const to = v > 1.1 && Math.abs(dx) > .7 ? Math.atan2(dx, dz) : this.out ? Math.PI : Math.atan2(EYE.x - q.x, EYE.z - q.z) + (picking ? 0 : FRONT); q.yaw += wrap(to - q.yaw) * damp(7, dt); b.ready = sel && v < 1 ? .4 : 0;
      if (b === H) return; b.root.position.set(q.x, W.height(q.x, q.z), q.z); b.root.rotation.y = q.yaw; b.step(dt, v, 0);
    });
    const q = this.spots[picking ? KEYS[this.pick] : mine], y = W.height(q.x, q.z) + 1.75; AT.set(q.x + (EYE.x - q.x) * .3 + .25, y, q.z + (EYE.z - q.z) * .3); if (this.t < .1) this.key.copy(AT); else this.key.lerp(AT, damp(7, dt)); F.at.copy(this.key); F.tone.setRGB(1, .85, .68); F.glow = (.8 + .2 * this.near) * (1 - clamp(this.out / .6, 0, 1));          /* 앞에 선 사람의 얼굴에 등불빛 하나 */
  }
  step(dt) {
    const { g } = this, { five, W, Ear } = g; this.t += dt; this.stand(dt); const t = this.t; if (this.out) { const was = this.out; this.out += dt; const k = ease(clamp(this.out / (LONG - .3), 0, 1)), span = ((this.hour - NIGHT) % 24 + 24) % 24; W.hour = (NIGHT + span * k) % 24; if (was < LONG && this.out >= LONG) { this.drop(); W.hour = this.hour; return g.play(); } }
    const grow = ease(clamp(t / 1.4, 0, 1)) * (1 - ease(clamp(this.out / .9, 0, 1))); if (grow > .03) Object.keys(FLAMES).forEach((k, i) => { const a = t * .24 + i / 5 * 6.283, r = 3.25 + .25 * Math.sin(t * .5 + i * 2); five.show(k, TREE[0] + Math.sin(a) * r, W.height(...TREE) + 3.1 + .6 * Math.sin(t * .7 + i * 1.9), TREE[1] + Math.cos(a) * r, 1.5 * grow, 30 + i, 1); }); if (Ear.live && !this.rung) { this.rung = true; if (t < 20 && !this.out) Ear.play('gong', 0, .4); }
  }
  /** 눈: 주인공의 등 뒤 낮은 데서 나무를 올려다보며 천천히 숨 쉬듯 흔들린다. 직업을 고를 때는 조금 다가선다(near) */
  aim(cam, eye) {
    const { W } = this.g, t = this.t, tall = innerWidth < innerHeight, q = (this.q0 ||= new T.Quaternion()).copy(cam.quaternion), to = (this.e0 ||= new T.Vector3()).copy(eye), dt = Math.min(.05, t - (this.seen ?? t)); this.seen = t; this.sx += (this.mx - this.sx) * damp(3.2, dt); this.sy += (this.my - this.sy) * damp(3.2, dt); const y = W.height(-3.9, 2.2), far = .15 * (1 - ease(clamp(t / 6, 0, 1)));          /* 왼쪽 뒤에 화로가 있어 더 물러나면 눈앞을 가린다 */
    eye.set(-4.02 + .10 * Math.sin(t * .23) + this.sx * .30, y + .92 + 1.6 * far + .05 * Math.sin(t * .31) - this.sy * .12 + (tall ? .25 : 0), 2.15 + far); LOOK.set(-4.28 + .26 * this.near, y + (tall ? 1.15 : 2.2 - .46 * this.near - clamp((810 - innerHeight) / 660, 0, .3) * (1 - this.near)), TREE[1]);          /* 낮은 화면에서는 발이 이름에 가리지 않게 조금 내려다본다 */ EYE.copy(eye); this.cam3 = cam; cam.position.copy(eye); cam.lookAt(LOOK); const k = ease(clamp(this.out / LONG, 0, 1)); if (k) { eye.lerp(to, k); cam.position.copy(eye); cam.quaternion.slerp(q, k); }
  }
  /** 마을을 그린 위에 제목을 그린다 */
  over(R, w, h) {
    const t = this.t, tall = w < h, frac = tall ? .93 : Math.min(.41, .43 * h / (w * TALL)), c = this.cam, m = this.logo, gone = Math.max(1 - clamp((t - .55) / 1.25, 0, 1), clamp(this.out / .75, 0, 1)), flash = Math.max(0, 1 - Math.abs(t - 1.75) / .5) * .5; if (gone >= 1) return; c.aspect = w / h; const d = WIDE / (frac * 2 * Math.tan(c.fov * Math.PI / 360) * c.aspect); c.position.set(0, LIFT, d); c.near = d - 4; c.far = d + 4; c.setViewOffset(w, h, 0, Math.round(h * (tall ? .27 : .265)), w, h); c.updateMatrixWorld();
    O.rotation.set(this.sy * .10 + .018 * Math.sin(t * .6), this.sx * .17 + .03 * Math.sin(t * .43), 0); O.position.copy(MID).applyEuler(O.rotation); O.position.y += LIFT + .03 * Math.sin(t * .9); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(0, O.matrix); this.mat.ghost.copy(GLOW).multiplyScalar(.10 + .90 * clamp(gone * 2.4, 0, 1)); m.instanceMatrix.needsUpdate = true; const mood = m.geometry.attributes.aMood; mood.setXY(0, gone, flash); mood.needsUpdate = true; this.sun.position.set(-2.4 + this.sx * 3, LIFT + 3.6, 5.2);
    const e = this.embers, dt = Math.min(.05, t - (this.last ?? t)); this.last = t; this.bits.forEach((b, i) => { b.t += dt; if (b.t > b.l) this.ember(b); const u = b.t / b.l, s = b.s * Math.sin(Math.PI * clamp(u, 0, 1)) * (1 - gone); O.position.set(b.x + .16 * Math.sin(b.w + b.t * 2), LIFT + b.y + b.v * b.t, .3); O.rotation.set(0, 0, 0); O.scale.setScalar(Math.max(.0001, s)); O.updateMatrix(); e.setMatrixAt(i, O.matrix); }); e.instanceMatrix.needsUpdate = true; R.autoClear = false; R.clearDepth(); R.render(this.S, c); R.autoClear = true;
  }
  drop() { removeEventListener('pointermove', this.move); removeEventListener('pointerdown', this.tap); for (const k in this.g.cast) if (this.g.cast[k] !== this.g.H) for (const m of [this.g.cast[k].root, ...this.g.cast[k].body]) m.visible = false; document.body.classList.remove('film', 'titled'); this.el.remove(); this.mat.dispose(); this.embers.material.dispose(); }
}

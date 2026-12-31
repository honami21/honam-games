'use strict';
/* 도깨비불 고갯마을: 땅을 누르면 달려가고, 도깨비를 누르면 쓰러질 때까지 벤다. top_down.py 의 World 와 Draw 위에 얹는다. */
const Game = (() => {
  const G = { events: [] }, body = document.body, WAYS = ['right', 'front_right', 'front', 'front_left', 'left', 'back_left', 'back', 'back_right'];
  /* 벨 때와 휘두를 때 그림 한 장이 보이는 시간(1/60초)과 맞는 순간의 그림 번호, 그때 몸이 앞으로 나가는 칸 */
  const CUT = { ticks: [5, 7, 2, 3, 8, 6], hit: 3, lunge: [-1, -3, 3, 8, 8, 3], rest: 9 }, SWING = { ticks: [8, 10, 3, 9, 7], hit: 3, lunge: [-2, -4, 3, 6, 2], rest: 46 };
  const REACH = [60, 36], LIFE = 40;
  let zoom = 'mid', hero, foes = [], way = null, aim = null, act = null, wait = 0, held = null, sore = 0, tick = 0, nightTo = 0, night = 0, day, dark, marks = [], stars = [], notes = [], wisps = [], fires = [], windows = [], eye = null, drew = false, shake = 0, stop = 0, was = [0, 0, 0];
  const rnd = World.rnd, mix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : a.map((v, i) => mix(v, b[i], k)), near = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; if ((dx / REACH[0]) ** 2 + (dy / REACH[1]) ** 2 > 1) return false; const n = Math.ceil(Math.hypot(dx, dy) / 5); for (let i = 1; i < n; i++) { const x = a.x + dx * i / n, y = a.y + dy * i / n; if (apart(x, y, a) && apart(x, y, b) && !World.stand(x, y)) return false; } return true; };
  const apart = (x, y, b) => Math.abs(x - b.x) > 17 || Math.abs(y - b.y) > 13;                                /* 몸이 서 있는 자리는 빼고 본다 */
  const facing = (a, b) => WAYS[Math.round(Math.atan2((b.y - a.y) * 1.25, b.x - a.x) / (Math.PI / 4)) & 7];

  /* ---- 소리는 모두 코드로 */
  const Ear = (() => {
    let ctx = null, out, noise, on = true;
    function wake() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state === 'suspended') ctx.resume(); }
    function rush(type, from, to, long, loud, q = 1, late = 0, side = 0) { const t = ctx.currentTime + late, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * .22); g.gain.exponentialRampToValueAtTime(.0001, t + long); p.pan.value = side; s.connect(f).connect(g).connect(p).connect(out); s.start(t, Math.random() * .8); s.stop(t + long + .02); }
    function tone(type, from, to, long, loud, late = 0, side = 0) { const t = ctx.currentTime + late, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + long); p.pan.value = side; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + long + .02); }
    const PLAY = {
      grass: s => { rush('bandpass', 2600, 1500, .07, .10, .8, 0, s); rush('lowpass', 260, 120, .06, .16, 1, 0, s); }, earth: s => { rush('lowpass', 420, 150, .065, .26, 1, 0, s); rush('bandpass', 1500, 900, .035, .05, 1, 0, s); }, stone: s => rush('bandpass', 1900, 900, .05, .16, 1.4, 0, s),
      cut: s => { rush('bandpass', 700, 3600, .17, .42, 1.1, 0, s); rush('highpass', 3200, 6000, .11, .07, 1, .05, s); }, hit: s => { rush('lowpass', 1500, 180, .13, .62, 1, 0, s); tone('triangle', 190, 62, .14, .42, 0, s); }, swing: s => rush('bandpass', 260, 900, .26, .4, .9, 0, s), thud: s => { tone('sine', 120, 44, .2, .6, 0, s); rush('lowpass', 700, 120, .12, .4, 1, 0, s); },
      fire: s => { tone('sine', 520, 1240, .34, .11, 0, s); tone('sine', 780, 1860, .3, .06, .05, s); rush('bandpass', 900, 2600, .4, .06, .7, 0, s); }, light: () => [392, 523, 659].forEach((f, i) => tone('triangle', f, f * 1.004, .55, .09, i * .09)), dark: () => [330, 262, 196].forEach((f, i) => tone('triangle', f, f * .996, .6, .09, i * .1)), tick: () => tone('triangle', 660, 640, .05, .08),
    };
    function play(name, x = null) { if (!ctx || !on || ctx.state !== 'running') return; PLAY[name]?.(x === null || !World.cam ? 0 : Math.max(-.7, Math.min(.7, (x - World.cam.x) / 320))); }
    return { wake, play, get on() { return on; }, set on(v) { on = v; } };
  })();

  /* ---- 도깨비 */
  function foe(x, y, face) { const b = World.body('goblin', x, y, face); b.rest = rnd() * 90 | 0; return { b, home: [x, y], life: LIFE, state: 'idle', t: rnd() * 200 | 0, way: null, flash: 0, push: 0, angry: 0, wait: 0, show: 0, grown: 0 }; }
  /* 가는 길. 곧장 갈 수 있는 모퉁이는 건너뛴다(칸 가운데로 되돌아가느라 첫걸음에 뒤를 돌아보지 않게) */
  function route(b, x, y) {
    const way = World.path(b.x, b.y, x, y); if (!way) return way;
    const v = Main.files.maps.figures[b.figure].speed / 60, tight = v * .72, open = ([tx, ty]) => {                             /* 엔진과 똑같이 한 축씩 디뎌 본다 */
      let px = b.x, py = b.y; for (let n = 0; n < 700; n++) { const dx = Math.abs(tx - px) < tight ? 0 : Math.sign(tx - px), dy = Math.abs(ty - py) < tight ? 0 : Math.sign(ty - py), go = dx && dy ? v * 2 / 3 : v; if (!dx && !dy) return true; if (dx) { if (!World.stand(px + dx * go, py)) return false; px += dx * go; } if (dy) { if (!World.stand(px, py + dy * go)) return false; py += dy * go; } } return false; };
    while (way.length > 1 && open(way[1])) way.shift(); return way;
  }
  /* 상대의 옆자리: 온 쪽이 먼저, 막혔으면 반대쪽, 앞, 뒤 */
  function beside(me, you, far = 46) { const s = me.x < you.x ? -1 : 1; for (const [x, y] of [[s * far, 0], [s * far * .8, 14], [s * far * .8, -14], [-s * far, 0], [0, 28], [0, -28]]) if (World.stand(you.x + x, you.y + y)) return [you.x + x, you.y + y]; return [you.x, you.y]; }
  function stepFoe(f) {
    const b = f.b; f.t++; if (f.flash) f.flash--; if (f.show) f.show--; if (f.wait) f.wait--;
    if (f.state === 'gone') { if (f.t === 300) { [b.x, b.y] = f.home; f.life = LIFE; f.state = 'rise'; f.t = 0; f.angry = 0; b.open = true; burst(b, 9); Ear.play('fire', b.x); } return; }
    if (f.state === 'rise') { if (f.t > 40) { f.state = 'idle'; f.t = 0; b.open = false; } return; }
    if (f.state === 'fall') { if (f.t % 4 === 0) burst(b, 1); if (f.t >= 44) { f.state = 'gone'; f.t = 0; wisps.push({ x: b.x, y: b.y, z: 34, t: 0, vx: 0, vy: 0 }); } return; }
    if (f.push) { const s = Math.sign(f.push); if (World.stand(b.x + s * 1.5, b.y)) b.x += s * 1.5; f.push -= s; }
    if (f.state === 'swing') {
      const k = pose(SWING, f.t); if (k < 0) { f.state = 'idle'; f.t = 0; f.wait = SWING.rest; return; }
      if (k === SWING.hit && !f.done) { f.done = true; const you = { x: b.x + f.dir[0] * 40, y: b.y + f.dir[1] * 22 }; dust(you, 5); if (near(b, hero)) { sore = 14; shake = 6; note(hero, 3 + (rnd() * 4 | 0), 'hero'); Ear.play('thud', b.x); } else Ear.play('step', b.x); } return;
    }
    if (f.angry && Math.hypot(hero.x - b.x, hero.y - b.y) > 330) { f.angry = 0; f.way = null; }
    if (f.angry) {
      if (near(b, hero)) { f.way = null; World.go(b, 0, 0); if (!f.wait) { World.look(b, facing(b, hero)); const d = Math.hypot(hero.x - b.x, hero.y - b.y) || 1; f.dir = [(hero.x - b.x) / d, (hero.y - b.y) / d]; f.state = 'swing'; f.t = 0; f.done = false; Ear.play('swing', b.x); } return; }
      if (!f.way || f.t % 40 === 0) f.way = route(b, ...beside(b, hero, 44)); go(b, f); return;
    }
    if (f.way) { go(b, f); return; } World.go(b, 0, 0);
    if (f.t > 260 + f.home[0] % 120) { f.t = 0; const a = rnd() * 6.283, r = 20 + rnd() * 40, x = f.home[0] + Math.cos(a) * r, y = f.home[1] + Math.sin(a) * r * .7; if (World.stand(x, y)) f.way = route(b, x, y); }
  }
  function go(b, f) { const [dx, dy] = f.way ? World.toward(b, f.way) : [0, 0]; World.go(b, dx, dy); if (!dx && !dy) f.way = null; }
  function strike(f) {
    const hard = 9 + (rnd() * 7 | 0), b = f.b; f.life -= hard; f.flash = 7; f.show = 240; f.angry = 1; f.push = (b.x < hero.x ? -1 : 1) * 5; note(b, hard, 'foe'); stars.push({ x: b.x + (hero.x - b.x) * .25, y: b.y + 2, z: 40, t: 0 }); Ear.play('hit', b.x); shake = 3; stop = 4;
    if (f.life <= 0) { f.life = 0; f.state = 'fall'; f.t = 0; f.way = null; b.open = true; if (aim === f) aim = null; Ear.play('fire', b.x); }
  }

  /* ---- 작은 것들 */
  function pose(move, t) { for (let k = 0, all = 0; k < move.ticks.length; k++) { all += move.ticks[k]; if (t < all) return k; } return -1; }
  function burst(b, n) { for (let i = 0; i < n; i++) World.puff({ x: b.x + rnd() * 34 - 17, y: b.y + rnd() * 6 - 1, z: 6 + rnd() * 54, r: 2 + rnd() * 3, c: rnd() < .5 ? [.38, .76, .98] : [.16, .44, .86], a: .7, life: 34, vz: .5 + rnd() * .6, grow: -.03, light: true }); }
  function dust(at, n) { const g = World.under(at.x, at.y); for (let i = 0; i < n; i++) World.puff({ x: at.x + rnd() * 22 - 11, y: at.y + rnd() * 8 - 4, z: 1, r: 2, c: g.dust || [.7, .56, .4], a: .42, life: 30, vx: rnd() * .5 - .25, vz: .22, grow: .1 }); }
  function note(b, n, of) { notes.push({ x: b.x + (rnd() * 10 - 5), y: b.y, z: of === 'hero' ? 78 : 84, n: String(n), of, t: 0 }); }

  /* ---- 땅과 상대를 누르기 */
  function place(e) { const r = document.getElementById('picture').getBoundingClientRect(), [vw, vh] = Draw.view; return [eye.x + ((e.clientX - r.left) / r.width - .5) * vw, eye.y + ((e.clientY - r.top) / r.height - .5) * vh]; }
  function under(x, y, wide = 26) { let best = null, d = 1e9; for (const f of foes) { if (f.state === 'gone' || f.state === 'fall') continue; const b = f.b; if (Math.abs(x - b.x) < wide && y < b.y + 10 && y > b.y - 86) { const q = Math.abs(x - b.x) + Math.abs(y - b.y + 36) * .4; if (q < d) { d = q; best = f; } } } return best; }
  function run(x, y, told) {
    const [w, h] = World.map.size; x = Math.max(10, Math.min(w - 10, x)); y = Math.max(20, Math.min(h - 6, y)); aim = null;
    if (!World.stand(x, y)) find: for (let r = 6; r < 130; r += 6) for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI + 1.571, p = x + Math.cos(a) * r, q = y + Math.sin(a) * r; if (World.stand(p, q)) { x = p; y = q; break find; } }
    way = route(hero, x, y); if (told && way) { marks = [{ x, y, t: 0 }]; Ear.play('tick'); }
  }
  function begun() { body.classList.add('begun'); }
  addEventListener('pointerdown', e => {
    Ear.wake(); const b = e.target.closest?.('button'); e.stopImmediatePropagation(); if (b) return; if (e.button || !eye) return; if (body.classList.contains('held')) { Main.pause(false); return; }
    begun(); const [x, y] = place(e), f = under(x, y, e.pointerType === 'mouse' ? 26 : 34); World.still(); if (f) { aim = f; way = null; held = null; f.show = 240; Ear.play('tick'); } else { run(x, y, true); held = { id: e.pointerId, e, t: 0 }; }
  }, true);
  addEventListener('pointermove', e => { if (held?.id === e.pointerId) held.e = e; else if (e.pointerType === 'mouse' && eye) document.getElementById('picture').style.cursor = under(...place(e)) ? 'pointer' : 'default'; }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (held?.id === e.pointerId) held = null; const b = n === 'pointerup' && e.target.closest?.('button'); if (b) press_(b); e.stopImmediatePropagation(); }, true);

  /* ---- 위쪽 단추: 보는 크기, 낮과 밤, 소리 */
  function press_(b) {
    const [what, value] = [b.parentNode.dataset.what, b.value]; Ear.play('tick'); if (what === 'zoom') { zoom = value; Main.fit(); World.settle(); } if (what === 'time') { nightTo = value === 'night' ? 1 : 0; Ear.play(nightTo ? 'dark' : 'light'); }
    if (what === 'ear') { Ear.on = !Ear.on; b.classList.toggle('on', Ear.on); return; } for (const o of b.parentNode.children) o.classList.toggle('on', o === b);
  }
  const bar = document.createElement('nav'); bar.id = 'bar';
  bar.innerHTML = [['zoom', [['near', '가까이'], ['mid', '보통'], ['far', '멀리']], 'mid'], ['time', [['day', '낮'], ['night', '밤']], 'day'], ['ear', [['on', '소리']], 'on']].map(([what, list, on]) => `<span data-what="${what}">${list.map(([v, text]) => `<button type="button" value="${v}"${v === on ? ' class="on"' : ''}>${text}</button>`).join('')}</span>`).join('');
  const tip = document.createElement('p'); tip.id = 'tip'; tip.textContent = '땅을 누르면 달리고, 도깨비를 누르면 싸웁니다'; body.append(bar, tip);

  /* ---- 낮과 밤 */
  function light() {
    if (night !== nightTo) night = nightTo > night ? Math.min(1, night + 1 / 110) : Math.max(0, night - 1 / 110); const k = night * night * (3 - 2 * night), L = World.map.light; for (const n in dark) L[n] = mix(day[n], dark[n], k);
    for (const l of World.map.lamps) l.power = l.full * Math.max(l.day ? .2 : 0, k * 1.25 - .25); for (const s of windows) s.a[27] = .45 * (1 - k); return k;
  }

  /* 화면에 보일 칸의 수(가로로 넓으면 줄, 세로로 길면 폭): 보통은 360줄에 가장 가까운 정수 배, 가까이는 한 배 더, 멀리는 한 배 덜 */
  function cells(W, H, dev, tall) {
    if (tall) { let k = Math.max(1, Math.round(W * dev / 330)); while (H - World.map.size[1] * k / dev > 64) k++; return W * dev / (zoom === 'near' ? k + 1 : zoom === 'far' ? Math.max(1, k - 1) : k); }      /* 세운 휴대폰: 폭에 맞는 정수 배로, 화면 높이를 다 채운다 */
    const high = Math.min(H, W / 1.25) * dev, want = high / 360; let k = Math.max(1, Math.floor(want)); if (want / k > Math.sqrt((k + 1) / k)) k++; return high / (zoom === 'near' ? k + 1 : zoom === 'far' ? (k > 2 ? k - 1 : k * .75) : k);
  }

  function begin() {
    const map = World.enter(Main.files.maps.first); hero = World.hero; const own = map.game || {}; foes = (own.foes || []).map(f => foe(...f)); World.people = foes.map(f => f.b); day = {}; dark = own.night || {}; for (const n in dark) day[n] = structuredClone(map.light[n]); for (const l of map.lamps) l.full = l.power ?? 1;
    fires = own.fires || []; for (const l of map.lamps) l.day = fires.some(f => f[4] && Math.abs(f[0] - l.x) < 2 && Math.abs(f[1] - l.y) < 8); windows = Draw.still.filter(s => (own.windows || []).includes(s.t.s)); way = aim = act = null; marks = []; stars = []; notes = []; wisps = []; if (/[#&]night/.test(location.hash)) { night = nightTo = 1; for (const o of bar.querySelectorAll('[data-what=time] button')) o.classList.toggle('on', o.value === 'night'); } light();
  }
  function step() {
    if (stop) { stop--; G.events = []; for (const f of foes) if (f.flash) f.flash = Math.max(3, f.flash); return; }                    /* 맞는 순간 아주 잠깐 멈춘다 */
    tick++; const h = World.held, keys = h.left || h.right || h.up || h.down; if (keys) { way = null; aim = null; World.stick = null; begun(); }
    if (held && ++held.t % 12 === 0 && held.t > 14) run(...place(held.e), false); if (wait) wait--; if (sore) sore--; if (shake) shake--;
    if (act) {
      const k = pose(CUT, ++act.t); if (k < 0) { act = null; hero.hidden = false; wait = CUT.rest; } else { if (k >= 2 && act.slash < 0) { act.slash = 0; Ear.play('cut', hero.x); } else if (act.slash >= 0) act.slash++; if (k === CUT.hit && !act.done) { act.done = true; if (act.foe.life > 0 && near(hero, act.foe.b)) strike(act.foe); } act.k = k; }
    } else if (aim && !keys) {
      const b = aim.b; if (near(hero, b)) { way = null; World.stick = null; if (!wait) { const face = facing(hero, b), d = Math.hypot(b.x - hero.x, b.y - hero.y) || 1; World.look(hero, face); act = { t: 0, k: 0, foe: aim, slash: -1, done: false, dir: [(b.x - hero.x) / d, (b.y - hero.y) / d] }; hero.hidden = true; } }
      else if (!way || tick % 24 === 0) { way = route(hero, ...beside(hero, b)); if (!way) aim = null; }
    }
    if (way && !act) { if (Math.hypot(hero.x - was[0], hero.y - was[1]) > .2) was = [hero.x, hero.y, 0]; else if (++was[2] === 10) way = World.path(hero.x, hero.y, ...way[way.length - 1]); else if (was[2] > 24) { way = null; was[2] = 0; } }                                /* 걸려서 못 가면 길을 다시 찾고, 그래도 안 되면 선다 */
    if (!keys) { const [dx, dy] = way && !act ? World.toward(hero, way) : [0, 0]; World.stick = dx || dy ? [dx, dy] : null; if (way && !dx && !dy) way = null; }
    G.events = World.step({ held: !!act }); for (const e of G.events) if (e[1].startsWith('step')) Ear.play(e[1].slice(5) || 'earth', hero.x); for (const f of foes) stepFoe(f);
    for (const m of marks) m.t++; marks = marks.filter(m => m.t < 20); for (const s of stars) s.t++; stars = stars.filter(s => s.t < 12); for (const n of notes) n.t++; notes = notes.filter(n => n.t < 46);
    for (const w of wisps) { w.t++; const far = Math.hypot(hero.x - w.x, hero.y - w.y) || 1, pull = Math.min(1, Math.max(0, w.t - 60) / 70); w.vx = w.vx * .93 + (hero.x - w.x) / far * .34 * pull; w.vy = w.vy * .93 + (hero.y - w.y) / far * .34 * pull; w.x += w.vx + Math.sin(w.t * .06) * .3 * (1 - pull); w.y += w.vy; w.z += (44 + Math.sin(w.t * .08) * 5 - w.z) * .05; if (w.t > 70 && far < 12) { w.end = true; for (let i = 0; i < 6; i++) World.puff({ x: hero.x + rnd() * 20 - 10, y: hero.y + 1, z: 20 + rnd() * 40, r: 2.4, c: [.45, .8, 1], a: .7, life: 26, vz: .5, grow: -.04, light: true }); Ear.play('fire', hero.x); } } wisps = wisps.filter(w => !w.end); light();
  }

  /* ---- 보이는 것 */
  const swing = (figure, b, k, dir, lunge, more) => { const own = Main.files.maps.figures[figure].walk, side = b.flip && own[b.face + '_left'] ? b.face + '_left' : b.face; return { s: `${figure}.walk_${side}.${k}`, x: b.x + dir[0] * lunge, y: b.y + dir[1] * lunge * .7, flip: b.flip && !side.endsWith('_left'), wet: true, bend: 0, extra: 0, ...more }; };
  function view() {
    const v = World.view(), t = v.things.filter(q => q.id !== 7), blink = sore > 8 ? [1, .52, .42, .5] : null; if (blink && !act && t[0]) t[0].tint = blink;
    if (act) { t.unshift(swing('herocut', hero, act.k, act.dir, CUT.lunge[act.k], { id: 2, ...(blink ? { tint: blink } : {}) })); v.ghost = 0; if (act.slash >= 0 && act.slash < 12) { const back = hero.face.startsWith('back'); t.push({ s: `fxslash.walk_${hero.face}.${act.slash / 3 | 0}`, x: hero.x + act.dir[0] * 6, y: hero.y + (back ? -4 : 5), up: (back ? 32 : 38), flip: hero.flip, noshade: true }); } }
    for (const f of foes) {
      if (f.state === 'gone') continue; const b = f.b, more = { id: 7 }; if (f.flash > 2) more.tint = [1, .98, .92, .82]; if (f.state === 'fall') { more.tint = [.42, .78, 1, Math.min(.92, f.t / 26)]; more.up = Math.max(0, f.t - 20) * .7; if (f.t > 26 && f.t % 4 > 26 - f.t * .5) continue; } if (f.state === 'rise') { more.tint = [.42, .78, 1, 1 - f.t / 41]; if (f.t < 20 && f.t % 3 === 0) continue; }
      if (f.state === 'swing') { t.push(swing('goblincut', b, Math.max(0, pose(SWING, f.t)), f.dir, SWING.lunge[Math.max(0, pose(SWING, f.t))], more)); } else { const s = World.picture(b); t.push({ s, x: b.x + (f.flash > 4 ? (f.flash % 2 ? 1 : -1) : 0), y: b.y, flip: b.flip && !s.includes('_left.'), wet: true, bend: 0, extra: 0, ...more }); }
    }
    for (const m of marks) t.push({ s: `fxmark.stand_front.${Math.min(3, m.t / 5 | 0)}`, x: m.x, y: m.y, noshade: true }); if (aim) t.push({ s: `fxring.stand_front.${(tick >> 4) & 1}`, x: aim.b.x, y: aim.b.y + 3, noshade: true }); for (const s of stars) t.push({ s: `fxspark.stand_front.${s.t / 4 | 0}`, x: s.x, y: s.y + 6, up: s.z, noshade: true });
    const lit = Math.max(0, night * 1.4 - .4); fires.forEach(([x, y, z, big, day], i) => { if (day || lit > .02 + (i % 5) * .16) t.push({ s: `${big ? 'fxfire' : 'fxember'}.stand_front.${((tick / 7 | 0) + i * 2) % 6}`, x, y, up: z, noshade: true }); });
    if (night > .02) v.lamps.unshift({ x: hero.x, y: hero.y + 6, z: 40, r: 150, c: [.62, .80, 1], k: .62 * night });
    for (const w of wisps) { t.push({ s: `fxfire.stand_front.${(tick / 6 | 0) % 6}`, x: w.x, y: w.y, up: w.z, noshade: true }); v.lamps.unshift({ x: w.x, y: w.y, z: w.z, r: 80, c: [.35, .7, 1], k: .5 + night }); }
    if (shake) { v.x += (tick % 2 ? 1 : -1) * Math.min(2, shake / 2); } v.things = t;
    const [vw, vh] = Draw.view, k = Draw.gl.canvas.height / vh; if (Math.abs(k - Math.round(k)) < .02) { v.x = Math.round((v.x - vw / 2) * k) / k + vw / 2; v.y = Math.round((v.y - vh / 2) * k) / k + vh / 2; }           /* 화면의 점에 맞춰 멈추니, 걸을 때도 도트가 번지지 않는다 */
    eye = { x: v.x, y: v.y }; const f = face(v); if (f !== undefined) v.face = f; return v;
  }

  /* 숫자와 남은 힘은 칸 크기 그대로 화면 위에 */
  const DIGITS = ['0110100110011001100110010110', '0010011000100010001000100111', '0110100100010010010010001111', '1110000100010110000100011110', '1001100110011111000100010001', '1111100010001110000100011110', '0110100010001110100110010110', '1111000100010010001001000100', '0110100110010110100110010110', '0110100110010111000100010110'], paper = document.createElement('canvas'), pen = paper.getContext('2d');
  function digits(text, x, y, colour, big) { let at = Math.round(x - text.length * 5 * big / 2); for (const c of text) { const bits = DIGITS[+c]; for (const [ox, oy, tone] of [[1, 1, '#1a1420d0'], [0, 0, colour]]) { pen.fillStyle = tone; for (let i = 0; i < 28; i++) if (bits[i] === '1') pen.fillRect(at + ((i & 3) + ox) * big, Math.round(y) + ((i >> 2) + oy) * big, big, big); } at += 5 * big; } }
  function face(v) {
    const bars = foes.filter(f => f.state !== 'gone' && f.state !== 'rise' && (f.show || aim === f) && f.life > 0); if (!bars.length && !notes.length) { if (!drew) return undefined; drew = false; return null; }
    const [vw, vh] = Draw.view, X = x => x - v.x + vw / 2, Y = y => y - v.y + vh / 2; if (paper.width !== vw || paper.height !== vh) { paper.width = vw; paper.height = vh; } else pen.clearRect(0, 0, vw, vh); drew = true;
    for (const f of bars) { const x = Math.round(X(f.b.x)) - 17, y = Math.round(Y(f.b.y)) - 88; pen.fillStyle = '#1a1420c8'; pen.fillRect(x, y, 34, 5); const n = Math.ceil(32 * f.life / LIFE); pen.fillStyle = '#b8402e'; pen.fillRect(x + 1, y + 1, n, 3); pen.fillStyle = '#ee7a4c'; pen.fillRect(x + 1, y + 1, n, 1); }
    for (const n of notes) { const k = n.t / 46, up = 20 * (1 - (1 - k) ** 3); pen.globalAlpha = Math.min(1, (1 - k) * 3); digits(n.n, X(n.x), Y(n.y) - n.z - up, n.of === 'hero' ? '#ff9a7a' : '#fff0b8', 2); pen.globalAlpha = 1; } return paper;
  }
  /* 스페이스: 가까운 도깨비를 고른다 */
  function press(key) { begun(); Ear.wake(); if (key !== 'act' && key !== 'tool') return; let best = null, d = 260; for (const f of foes) if (f.life > 0 && !['gone', 'fall'].includes(f.state)) { const q = Math.hypot(f.b.x - hero.x, f.b.y - hero.y); if (q < d) { d = q; best = f; } } if (best) { aim = best; best.show = 240; way = null; } }
  return { G, begin, step, view, press, cells, buttons: [], hint: false, get leaving() { return false; }, get foes() { return foes; }, get state() { return { way, aim: aim && foes.indexOf(aim), act: act && act.k, night, tick }; }, set time(v) { nightTo = v; } };
})();

// 곳의 공기: 새 배경음악이 오기 전까지 깔아 두는 소리. 바람, 낮은 현, 거문고, 먼 북, 대금을 코드로 내고 되풀이되지 않게 그때그때 고른다
// 곡 파일이 생기면 main.js 의 KBGM 에 넣고 이것은 바람만 남기거나 뺀다
const some = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], D2 = 73.416, N = { D2, F2: 87.307, G2: 97.999, A2: 110, C3: 130.813, D3: 146.832, F3: 174.614, G3: 195.998, A3: 220, D4: 293.665, F4: 349.228, G4: 391.995, A4: 440, C5: 523.251, D5: 587.33 };
/* 거문고 가락과 대금 가락: [음, 머무는 초] */
const PLUCK = [[['D2', 1.5], ['D2', 2.6]], [['A2', 1.1], ['G2', .55], ['F2', 1.1], ['D2', 3]], [['D2', 1.6], ['F2', .8], ['G2', 2.4]], [['D3', 1.5], ['C3', .75], ['A2', 3]], [['G2', .8], ['A2', 1.6], ['D2', 3.2]], [['D2', 3.4]]], BLOW = [[['A4', 2.3], ['C5', .45], ['A4', 1.7], ['G4', 2.6]], [['D5', 2.7], ['C5', .5], ['A4', 3.2]], [['F4', .5], ['G4', 1.4], ['F4', .45], ['D4', 3.4]], [['D4', 1.2], ['A4', 3.6]]];
/* 곳마다 섞는 양: 바람, 풀 소리, 낮은 현, 거문고가 쉬는 초, 먼 북이 쉬는 초, 대금이 쉬는 초 */
const PLACE = { town: { wind: .5, reed: .25, low: .55, pluck: [6, 12], drum: [26, 44], blow: [20, 34] }, field: { wind: .9, reed: .8, low: .9, pluck: [7, 15], drum: [11, 21], blow: [34, 60] }, paddy: { wind: 1, reed: 1, low: 1, pluck: [10, 20], drum: [15, 28], clack: [5, 13], flat: true } };
/* 떼와 싸울 때의 장단(자진모리, 여덟째 음 열둘): 0 덩, 1 쿵, 2 덕 */
const BEAT = [[0, , , 0, , , 0, , 2, 1, 2, ,], [0, , , 1, , 2, 0, , 2, 1, 2, ,], [0, , 2, 1, , 2, 0, 2, , 1, 2, 2]];

export class Air {
  /** ctx 소리틀, out 내보낼 곳, place 곳, few 가볍게 */
  constructor(ctx, out, place, few) {
    const sr = ctx.sampleRate; Object.assign(this, { ctx, set: PLACE[place] || PLACE.field, mood: 0, strings: {}, next: {}, bar: 0 }); const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; }, t = ctx.currentTime;
    this.out = g(0, out); this.dry = g(1, this.out);
    /* 넓은 골짜기의 울림: 뒤로 갈수록 어두워진다 */
    const long = few ? 2.2 : 3.9, ir = ctx.createBuffer(2, sr * long, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const s = i / sr, a = .62 * Math.exp(-s * 1.1) + .05; y += a * ((Math.random() * 2 - 1) - y); d[i] = s < .022 ? 0 : y * Math.exp(-s * 4.6 / long) * Math.min(1, (s - .022) * 40); } } const hall = ctx.createConvolver(); hall.buffer = ir; hall.connect(g(1.5, this.out)); this.wet = g(1, hall);
    /* 바람: 낮게 우는 것과 마른 풀이 스치는 것 */
    const nb = ctx.createBuffer(2, sr * 7, sr); for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let a = 0, b = 0, e = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .0990460; b = .96300 * b + w * .2965164; e = .57000 * e + w * 1.0526913; d[i] = (a + b + e + w * .1848) * .16; } } this.noise = nb;
    const blowing = (type, f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = nb; s.loop = true; s.start(t, Math.random() * 6); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); return [b, b.connect(g(0, this.dry))]; }; this.wind = blowing('bandpass', 330, .8); this.reed = blowing('bandpass', 3600, .5);
    /* 낮은 현: 레와 라. 활이 아주 느리게 드나든다 */
    const low = this.low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 310; low.Q.value = .4; this.deep = g(0, this.dry); low.connect(this.deep); low.connect(g(.3, this.wet)); for (const [f, type, v, slow] of [[D2 / 2, 'sine', .07, .071], [D2, 'sawtooth', .13, .053], [D2 * 1.0032, 'sawtooth', .13, .047], [this.set.flat ? 77.782 * 2 : 110.0, 'sawtooth', this.set.flat ? .018 : .055, .083], [D2 * 2.002, 'sawtooth', .030, .061]]) { const o = ctx.createOscillator(), a = g(v * .62, low), l = ctx.createOscillator(), d = ctx.createGain(); o.type = type; o.frequency.value = f; l.frequency.value = slow * some(.9, 1.1); d.gain.value = v * .38; l.connect(d).connect(a.gain); o.connect(a); o.start(t); l.start(t); }
    const c = new Float32Array(5), s = new Float32Array([0, 1, .30, .13, .05]); this.reedy = ctx.createPeriodicWave(c, s); for (const k of ['pluck', 'drum', 'blow', 'clack']) if (this.set[k]) this.next[k] = t + this.set[k][0] * some(.25, .9); this.next.gust = t; this.deep.gain.setTargetAtTime(this.set.low * .5, t, 4);
  }
  /** 튕긴 줄 하나(카플러스 스트롱). 명주실이라 높은 소리가 빨리 죽는다 */
  string(name) {
    if (this.strings[name]) return this.strings[name]; const sr = this.ctx.sampleRate, f = N[name], a = .32, n = Math.round(sr / f - (1 - a) / a), long = 3.6, b = this.ctx.createBuffer(1, sr * long, sr), d = b.getChannelData(0), loss = 10 ** (-3 / f / 2.9), at = .13; let y = 0, lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += .3 * ((Math.random() * 2 - 1) - lp); d[i] = (k < at ? k / at : (1 - k) / (1 - at)) * 1.5 - .75 + (k < at ? .34 : -.05) + lp * .5; }          /* 줄을 한쪽 끝 가까이에서 뜯은 모양 */
    for (let i = n; i < d.length; i++) { y += a * (d[i - n] - y); d[i] = y * loss; } for (let i = 0, e = sr * .05; i < e; i++) d[d.length - 1 - i] *= i / e; return this.strings[name] = b;
  }
  amp(v, wet, lowpass, side = 0) { const { ctx } = this, g = ctx.createGain(), p = ctx.createStereoPanner(), w = ctx.createGain(); g.gain.value = v; w.gain.value = wet; p.pan.value = side; if (lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; g.connect(f).connect(p); } else g.connect(p); p.connect(this.dry); p.connect(w).connect(this.wet); return g; }
  /** 거문고: 술대가 대모를 치는 소리와 함께. 음이 떨리고 미끄러진다(농현) */
  geomungo(t, name, v, still) {
    const { ctx } = this, s = ctx.createBufferSource(), body = ctx.createBiquadFilter(), g = this.amp(v, .55, 2300, some(-.25, .05)), long = 3.4, n = 90, c = new Float32Array(n), from = still ? 0 : pick([0, 0, -.055, .05]), deep = still ? .003 : some(.008, .022), rate = some(4.1, 5.1); for (let i = 0; i < n; i++) { const q = i / (n - 1) * long; c[i] = 1 + from * Math.exp(-q * 7) + deep * Math.min(1, Math.max(0, q - .3) * 1.8) * Math.sin(q * rate * 6.283) * Math.exp(-q * .5); } s.buffer = this.string(name); s.playbackRate.setValueCurveAtTime(c, t, long); body.type = 'peaking'; body.frequency.value = 190; body.gain.value = 6; body.Q.value = .9; const top = ctx.createBiquadFilter(); top.type = 'peaking'; top.frequency.value = 560; top.gain.value = 5; top.Q.value = .8; s.connect(body).connect(top).connect(g); s.start(t);
    this.puff(t, 1500, .018, v * .55, .3); this.puff(t, 260, .05, v * 1.2, .3);
  }
  puff(t, f, long, v, wet, q = .8, side = 0) { const { ctx } = this, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = this.amp(1, wet, 0, side), e = ctx.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0001, t + long * 3); s.connect(b).connect(e).connect(g); s.start(t, Math.random() * 6); s.stop(t + long * 3 + .02); }
  /** 북: 가죽이 처졌다 돌아오며 낮게 운다. hard 세기, near 1 이면 바로 앞 */
  buk(t, v, near = 0, f = 1) {
    const { ctx } = this, g = this.amp(v, near ? .28 : 1.1, near ? 1500 : 340, some(-.2, .2)); for (const [r, a, d] of [[1, 1, near ? .55 : 1.15], [1.59, .5, .36], [2.3, .24, .2]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.setValueAtTime(122 * f * r, t); o.frequency.exponentialRampToValueAtTime(74 * f * r, t + .12); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .004); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e).connect(g); o.start(t); o.stop(t + d + .02); } this.puff(t, near ? 900 : 300, .03, v * (near ? .9 : .5), near ? .3 : .9);
  }
  /** 북의 나무 테를 치는 소리, 마른 나무가 부딪는 소리 */
  rim(t, v, f = 760, wet = .35, side = 0) { const { ctx } = this, g = this.amp(v, wet, 3600, side); for (const [r, a] of [[1, 1], [2.43, .5], [3.9, .22]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * r, t); o.frequency.exponentialRampToValueAtTime(f * r * .86, t + .05); e.gain.setValueAtTime(a, t); e.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(e).connect(g); o.start(t); o.stop(t + .09); } this.puff(t, 2100, .012, v * .8, wet, .8, side); }
  /** 징: 맞은 뒤 음이 살짝 올라가며 맥놀이를 한다 */
  jing(t, v) { const { ctx } = this, g = this.amp(v, .9, 1900); for (const [r, a, d] of [[1, 1, 7], [1.006, .8, 6.5], [1.51, .5, 5], [2.02, .6, 4.4], [2.44, .34, 3], [3.03, .28, 2.2], [3.96, .2, 1.5]]) { const o = ctx.createOscillator(), e = ctx.createGain(), f = 104 * r; o.frequency.setValueAtTime(f * .972, t); o.frequency.exponentialRampToValueAtTime(f, t + .8); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a * .3, t + .012); e.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(e).connect(g); o.start(t); o.stop(t + d + .1); } this.puff(t, 480, .05, v * .5, .9); }
  /** 대금: 숨소리가 섞이고, 아래에서 밀어 올렸다가 떨며 내려온다 */
  daegeum(t, tune, v) {
    const { ctx } = this, side = some(-.5, .5), g = this.amp(v, 1.7, 2600, side); for (const [name, len] of tune) { const f = N[name], o = ctx.createOscillator(), e = ctx.createGain(), n = Math.max(24, Math.round(len * 42)), c = new Float32Array(n), slow = some(4.3, 5.3), deep = len > 1 ? some(.011, .020) : .002, b = ctx.createBufferSource(), q = ctx.createBiquadFilter(), air = ctx.createGain(); for (let i = 0; i < n; i++) { const k = i / (n - 1), s = k * len; c[i] = f * (1 - .035 * Math.exp(-s * 9) + deep * Math.min(1, Math.max(0, s - .45) * 1.1) * Math.sin(s * slow * 6.283) - (len > 2 ? .05 * Math.max(0, (k - .88) / .12) ** 2 : 0)); } o.setPeriodicWave(this.reedy); o.frequency.setValueCurveAtTime(c, t, len); const up = Math.min(.2, len * .35), off = Math.min(.5, len * .4);
      for (const [x, k] of [[e, 1], [air, .5]]) { x.gain.setValueAtTime(0, t); x.gain.linearRampToValueAtTime(k, t + up * (k < 1 ? .5 : 1)); x.gain.setTargetAtTime(k * .72, t + up, .6); x.gain.setTargetAtTime(0, t + len - off, off * .32); } b.buffer = this.noise; q.type = 'bandpass'; q.frequency.value = f * 1.5; q.Q.value = 1.6; b.connect(q).connect(air).connect(g); o.connect(e).connect(g); o.start(t); o.stop(t + len); b.start(t, Math.random() * 5); b.stop(t + len); t += len * .96; } return t;
  }
  /** 지금부터 until 까지의 소리를 미리 적어 둔다 */
  plan(until) {
    const { next: n, set: p, mood } = this, now = this.ctx.currentTime; for (const k in n) if (n[k] < now) n[k] = now + (k === 'beat' || k === 'gust' ? .06 : some(.4, 3));          /* 창이 멈춰 있던 동안의 것은 건너뛴다 */
    while (n.gust < until) { const t = n.gust, k = Math.random() ** 1.6, long = some(2.2, 5); this.wind[0].frequency.setTargetAtTime(230 + 330 * k, t, long * .4); this.gale(t, p.wind * (.09 + .30 * k), p.reed * (.006 + .034 * k * k), long * .38); n.gust += long; }
    const calm = !mood; while (n.pluck < until) { let t = n.pluck; for (const [name, len] of pick(PLUCK)) { if (calm) this.geomungo(t, name, some(.30, .42)); t += len * some(.94, 1.1); } n.pluck = t + some(...p.pluck); }
    while (n.drum < until) { const t = n.drum; if (calm) { this.buk(t, some(.34, .5)); if (Math.random() < .6) this.buk(t + some(.62, .8), some(.2, .3)); } n.drum += some(...p.drum); } while (n.blow < until) { const t = n.blow; n.blow = (calm ? this.daegeum(t, pick(BLOW), some(.030, .044)) : t) + some(...p.blow); }
    while (n.clack < until) { const t = n.clack, s = some(-.8, .8), f = some(420, 640); if (calm) for (let i = 0, q = t; i < (Math.random() < .4 ? 1 : 3); i++) { this.rim(q, some(.05, .10), f * some(.96, 1.05), .9, s); q += some(.10, .34); } n.clack += some(...p.clack); }
    /* 떼와 싸울 때(1), 우두머리와 싸울 때(2): 자진모리장단에 거문고가 밑을 받친다 */
    if (mood) while (n.beat < until) { const unit = mood > 1 ? .145 : .172, t = n.beat, b = this.bar++, row = b % 4 === 3 ? BEAT[2] : BEAT[b % 2], v = Math.min(1, .55 + b * .12); if (!(b % (mood > 1 ? 4 : 8))) this.jing(t, .30 * v); for (let i = 0; i < 12; i++) { const k = row[i], q = t + i * unit + some(0, .006); if (k === 0) { this.buk(q, .46 * v, 1, .92); this.rim(q, .05 * v, 700); } else if (k === 1) this.buk(q, .34 * v, 1, 1.12); else if (k === 2) this.rim(q, .13 * v, 820, .3, .2); if (i % 3 === 0) this.geomungo(q, i === 9 ? pick(['F2', 'G2', 'A2']) : 'D2', .24 * v, true); } n.beat += unit * 12; }
  }
  /** 설정의 배경음악 크기(0~1) */
  level(v) { this.out.gain.setTargetAtTime(v * .8, this.ctx.currentTime, this.born ? .2 : 2.2); this.born = true; }
  gale(t, a, b, slow) { const [, w] = this.wind, [, r] = this.reed; w.gain.setTargetAtTime(a, t, slow); r.gain.setTargetAtTime(b, t + .2, slow * .8); }
  /** 0 조용함, 1 떼와 싸움, 2 우두머리 */
  turn(mood) { if (mood === this.mood) return; const t = this.ctx.currentTime, was = this.mood; this.mood = mood; if (mood && !was) { this.bar = 0; this.next.beat = t + .12; } this.low.frequency.setTargetAtTime(mood ? 480 : 310, t, .8); this.deep.gain.setTargetAtTime(this.set.low * (mood ? .7 : .5), t, 1); if (!mood) for (const k of ['pluck', 'drum', 'blow', 'clack']) if (this.set[k]) this.next[k] = t + some(4, 9); }
}

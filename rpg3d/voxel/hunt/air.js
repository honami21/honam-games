// 곳의 공기: 바람과 마른 풀, 논밭에서는 마른 나무가 부딪는 소리, 밤에는 귀뚜라미와 먼 부엉이. 구역마다 다른 느낌은 곡이 아니라 이것이 낸다. 크기는 효과음을 따른다
const some = (a, b) => a + Math.random() * (b - a);
const PLACE = { village: { wind: .5, reed: .2, bugs: .8, owl: [26, 60] }, daesup: { wind: .55, reed: .62, clack: [7, 18], bugs: .7, owl: [22, 52] }, bamboo: { wind: .6, reed: .95, clack: [3, 9], bugs: .6, owl: [18, 44] }, deep: { wind: .8, reed: .55, clack: [6, 15], bugs: .4, owl: [12, 30] }, field: { wind: .9, reed: .8, bugs: .8, owl: [20, 48] }, paddy: { wind: 1, reed: 1, clack: [5, 13], bugs: 1, owl: [30, 70] }, trial: { wind: 1.25, reed: .35, clack: [7, 17], bugs: .35, owl: [14, 32] } };
/* 귀뚜라미 다섯: [소리의 높이, 아홉 초에 우는 번수, 한 번에 떠는 수, 크기, 왼쪽(-1)~오른쪽(1)] */
const BUGS = [[4320, 13, 4, 1, -.5], [3980, 11, 3, .62, .7], [4630, 15, 4, .46, .2], [4150, 9, 5, .34, -.9], [4810, 12, 3, .26, .95]];

export class Air {
  /** ctx 소리틀, out 내보낼 곳, place 곳 */
  constructor(ctx, out, place) {
    const sr = ctx.sampleRate, t = ctx.currentTime, g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; }; Object.assign(this, { ctx, set: PLACE[place] || PLACE.field, gust: t, clack: t + some(4, 9), hoot: t + some(5, 14), night: 0 }); this.out = g(0, out);
    const nb = ctx.createBuffer(2, sr * 7, sr); for (let c = 0; c < 2; c++) { const d = nb.getChannelData(c); let a = 0, b = 0, e = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .0990460; b = .96300 * b + w * .2965164; e = .57000 * e + w * 1.0526913; d[i] = (a + b + e + w * .1848) * .16; } }
    const blowing = (f, q) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = nb; s.loop = true; s.start(t, Math.random() * 6); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); return [b.frequency, b.connect(g(0, this.out)).gain]; }; this.wind = blowing(330, .8); this.reed = blowing(3600, .5);
    const LOOP = 9, bb = ctx.createBuffer(2, sr * LOOP, sr), ch = [bb.getChannelData(0), bb.getChannelData(1)], hum = Math.round(sr * .019), rest = sr * .033; for (const [f, n, trill, v, side] of BUGS) { const l = v * Math.sqrt((1 - side) / 2), r = v * Math.sqrt((1 + side) / 2); for (let i = 0; i < n; i++) { const loud = some(.7, 1), from = Math.round((i + some(.1, .6)) * sr * LOOP / n); for (let j = 0; j < trill; j++) for (let q = 0, at = from + Math.round(j * rest); q < hum && at < bb.length; q++, at++) { const w = Math.sin(6.28319 * (f + 90 * q / hum) * q / sr) * Math.sin(Math.PI * q / hum) ** 2 * loud * (.6 + .4 * j / trill); ch[0][at] += w * l; ch[1][at] += w * r; } } }
    const s = ctx.createBufferSource(); s.buffer = bb; s.loop = true; s.start(t, Math.random() * LOOP); this.bugs = s.connect(g(0, this.out)).gain;
  }
  /** 마른 나무가 부딪는 소리 */
  knock(t, v, f, side) { const { ctx } = this, p = ctx.createStereoPanner(); p.pan.value = side; p.connect(this.out); for (const [r, a] of [[1, 1], [2.43, .5], [3.9, .22]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * r, t); o.frequency.exponentialRampToValueAtTime(f * r * .86, t + .05); e.gain.setValueAtTime(a * v, t); e.gain.exponentialRampToValueAtTime(.0001, t + .07); o.connect(e).connect(p); o.start(t); o.stop(t + .09); } }
  /** 먼 부엉이: 짧게 한 번, 낮아지며 길게 한 번. 골짜기에 한 번 되울린다 */
  owl(t, side) { const { ctx } = this, p = ctx.createStereoPanner(), low = ctx.createBiquadFilter(), back = ctx.createDelay(.6), less = ctx.createGain(); p.pan.value = side; low.type = 'lowpass'; low.frequency.value = 760; back.delayTime.value = .34; less.gain.value = .32; low.connect(p).connect(this.out); low.connect(back).connect(less).connect(p); for (const [d, a, b, long, v] of [[0, 318, 306, .17, .6], [.27, 322, 268, .52, 1]]) for (const [k, q] of [[1, 1], [2, .16]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.setValueAtTime(a * k, t + d); o.frequency.exponentialRampToValueAtTime(b * k, t + d + long); e.gain.setValueAtTime(.0001, t + d); e.gain.linearRampToValueAtTime(.085 * v * q, t + d + .05); e.gain.setValueAtTime(.085 * v * q, t + d + long * .55); e.gain.linearRampToValueAtTime(.0001, t + d + long); o.connect(e).connect(low); o.start(t + d); o.stop(t + d + long + .02); } }
  /** until 까지의 소리를 미리 적어 둔다. night 는 밤이 깊은 정도(0~1) */
  plan(until, night = 0) {
    const p = this.set, now = this.ctx.currentTime; this.gust = Math.max(this.gust, now); this.clack = Math.max(this.clack, now + .1);          /* 창이 멈춰 있던 동안의 것은 건너뛴다 */
    while (this.gust < until) { const t = this.gust, k = Math.random() ** 1.6, long = some(2.2, 5); this.wind[0].setTargetAtTime(230 + 330 * k, t, long * .4); this.wind[1].setTargetAtTime(p.wind * (.09 + .30 * k), t, long * .38); this.reed[1].setTargetAtTime(p.reed * (.006 + .034 * k * k), t + .2, long * .3); this.gust += long; }
    while (p.clack && this.clack < until) { const s = some(-.8, .8), f = some(420, 640); for (let i = 0, q = this.clack, n = Math.random() < .4 ? 1 : 3; i < n; i++) { this.knock(q, some(.04, .08), f * some(.96, 1.05), s); q += some(.10, .34); } this.clack += some(...p.clack); }
    if (Math.abs(night - this.night) > .01) { this.night = night; this.bugs.setTargetAtTime(p.bugs * .11 * night * night, now, 1.6); } this.hoot = Math.max(this.hoot, now + .1); while (this.hoot < until) { if (night > .8) for (let i = 0, n = Math.random() < .6 ? 2 : 1, s = some(-.8, .8); i < n; i++) this.owl(this.hoot + i * 1.9, s); this.hoot += some(...p.owl); }
  }
  /** 설정의 효과음 크기(0~1) */
  level(v) { this.out.gain.setTargetAtTime(v * .3, this.ctx.currentTime, this.born ? .2 : 2.2); this.born = true; }
}

// 배경음악: 사용자가 만든 세 곡(마을, 필드, 우두머리)이 장마다 한 벌. 2장부터는 이름 끝에 장의 숫자가 붙는다(main.js 의 TOWNS, WILDS 의 era)
// 곡이 끝나 갈 때 정해 둔 자리(lap 초)에서 처음을 겹쳐 다시 시작하므로 끊기지 않는다. 자리는 박자에 맞춰 재 둔 값이다
// 필드 곡은 이어지는 소리와 북으로 갈라 두었다(tools/rpg3d/voxel-hunt/song.py). 돌아다닐 때는 현과 선율이 흐르고, 떼가 몰리면 다음 마디 첫 박에 북이 들어온다
const SONGS = {
  town: { parts: ['bgm-village'], gain: .91, lap: 147.79 },
  field: { parts: ['bgm-field', 'bgm-field-drum'], gain: .495, lap: 177.391, first: .376, bar: 1.73913 },
  boss: { parts: ['bgm-boss'], gain: .485, lap: 133.18 },
  town2: { parts: ['bgm-village2'], gain: .57, lap: 138.8, soft: .06 },          /* 122 bpm. 끝의 가락이 느려지며 잦아들 때 첫 음이 들어온다. 첫 음이 0초에 바로 울려서 soft 초에 걸쳐 연다 */
  field2: { parts: ['bgm-field2', 'bgm-field2-drum'], gain: .49, lap: 172.9412, first: .142, bar: 1.764706 },          /* 136 bpm, 여덟 박 마디 마흔아홉 */
  boss2: { parts: ['bgm-boss2'], gain: .52, lap: 133.29 },          /* 마지막 한 방에서 네 박 뒤에 다시 시작한다 */
}, FAR = .2;          /* gain: 곡마다의 크기를 -21 LUFS 로 맞춘 값. FAR: 떼가 없을 때 멀리서 들리는 북 */
const bytes = {}, read = p => bytes[p] ||= (async () => {
  if (!window.PACKS) { const r = await fetch(`hunt/music/${p}.mp3?v=1`, { priority: 'low' }); if (!r.ok) throw new Error(p); return r.arrayBuffer(); }
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `data/${p}.js`; s.onload = ok; s.onerror = no; document.head.append(s); });          /* 인터넷 없이 여는 판(offline.py)은 곡도 글자로 담아 온다 */
  const own = window.PACKS[p]; delete window.PACKS[p]; return (await fetch('data:audio/mpeg;base64,' + own)).arrayBuffer();
})();
/** 소리틀이 열리기 전에 곡부터 받아 둔다 */
export const fetchSong = name => Promise.all(SONGS[name].parts.map(read)).catch(() => { });

export class Music {
  /** ctx 소리틀, out 내보낼 곳, few 기억을 아낄 기기(휴대폰) */
  constructor(ctx, out, few) { Object.assign(this, { ctx, few, made: {}, now: null, want: null, thick: false }); this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(out); }
  /** 받아서 풀어 둔다 */
  load(name) { return this.made[name] ||= Promise.all(SONGS[name].parts.map(async p => { const raw = await read(p); delete bytes[p]; return (this.few ? new OfflineAudioContext(2, 1, 24000) : this.ctx).decodeAudioData(raw); })).catch(() => { delete this.made[name]; return null; }); }
  /** 곡을 바꾼다. 있던 곡은 slow 초에 걸쳐 잦아든다 */
  async play(name, slow = 1.6) {
    if (this.want === name) return; this.want = name; const bufs = await this.load(name); if (this.want !== name) return; const { ctx } = this, t = ctx.currentTime + .05, old = this.now;
    if (old) { old.bus.gain.setValueAtTime(old.bus.gain.value, t); old.bus.gain.linearRampToValueAtTime(0, t + slow); for (const s of old.live) s.stop(t + slow); this.now = null; } if (!bufs) { this.want = null; return; }
    const s = SONGS[name], bus = ctx.createGain(); bus.gain.value = s.gain; bus.connect(this.out); this.now = { name, s, bus, bufs, live: new Set(), from: t, next: t, mix: bufs.map((b, i) => { const g = ctx.createGain(); g.gain.value = i && !this.thick ? FAR : 1; g.connect(bus); return g; }) }; this.plan(t + .1);
  }
  /** 곡을 그친다. 다시 부르면 처음부터 */
  stop(slow = 1.2) { const old = this.now, t = this.ctx.currentTime; this.want = this.now = null; if (!old) return; old.bus.gain.setValueAtTime(old.bus.gain.value, t); old.bus.gain.linearRampToValueAtTime(0, t + slow); for (const s of old.live) s.stop(t + slow); }
  /** until 까지 시작할 것을 미리 걸어 둔다 */
  plan(until) { const n = this.now, { ctx } = this; if (!n) return; while (n.next < until) { const at = Math.max(n.next, ctx.currentTime + .01); n.bufs.forEach((b, i) => { const s = ctx.createBufferSource(); s.buffer = b; let o = s; if (n.s.soft) { o = ctx.createGain(); o.gain.setValueAtTime(0, at); o.gain.linearRampToValueAtTime(1, at + n.s.soft); s.connect(o); } o.connect(n.mix[i]); s.start(at); n.live.add(s); s.onended = () => { o.disconnect(); n.live.delete(s); }; }); n.from = at; n.next = at + n.s.lap; } }
  /** 떼가 몰렸는지. 북은 다음 마디의 첫 박에 들어오고, 흩어지면 천천히 멀어진다 */
  herd(on) {
    if (on === this.thick) return; this.thick = on; const n = this.now; if (!n?.s.bar) return; const g = n.mix[1].gain, t = this.ctx.currentTime, was = g.value; g.cancelScheduledValues(t); g.setValueAtTime(was, t); if (!on) return void g.setTargetAtTime(FAR, t, 1.2);
    const { first, bar } = n.s, zero = n.from + first, at = zero + Math.ceil((t + .08 - zero) / bar) * bar; g.setValueAtTime(was, at - .05); g.linearRampToValueAtTime(1, at);
  }
  /** 설정의 배경음악 크기(0~1) */
  level(v) { this.out.gain.setTargetAtTime(v, this.ctx.currentTime, .15); }
}

// 화면 구석의 작은 하늘: 그 시각의 하늘빛에 해나 달이 산등성이 위를 지나간다. 글자는 없고, 올려 보면(휴대폰은 누르면) 얼마나 남았는지 나온다
import { HOUR, DAWN, DARK, FIERCE, between, isNight, title } from './day.js';
const N = 22, css = (n, a = 1) => `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`, mix = (a, b, k) => { let c = 0; for (const s of [16, 8, 0]) c |= Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s; return c; };
/* 칸마다의 산 높이(먼 산, 가까운 산)와 별의 자리 */
const FAR = [4, 5, 6, 6, 7, 8, 8, 7, 6, 6, 5, 5, 6, 7, 7, 8, 9, 9, 8, 7, 6, 5], NEAR = [3, 3, 2, 2, 3, 3, 4, 4, 5, 4, 4, 3, 3, 2, 2, 3, 3, 4, 4, 5, 5, 4], STARS = [[3, 3, 1], [8, 6, .6], [13, 2, .8], [18, 5, 1], [6, 10, .5], [16, 9, .6], [10, 4, .5], [20, 1, .7], [1, 7, .7]];
const SUN = [[-1, 3], [-2, 5], [-3, 7], [-3, 7], [-3, 7], [-2, 5], [-1, 3]], until = (h, to) => (to - h + 24) % 24 * HOUR, left = s => s >= 60 ? Math.round(s / 60) + '분' : Math.ceil(s) + '초';
export class Dial {
  /** host 안의 맨 앞에 놓는다. keys 는 그 맵의 하루치 하늘빛(day.js 의 hours) */
  constructor(host, keys) { this.keys = keys; this.was = -9; this.el = document.createElement('div'); this.el.id = 'dial'; this.el.dataset.at = 'sky:0'; const c = document.createElement('canvas'); c.width = c.height = N; this.el.append(c); this.c = c.getContext('2d'); host.prepend(this.el); }
  step(h) { if (Math.abs(h - this.was) > .025) this.draw(h); }
  draw(h) {
    this.was = h; const { c } = this, [A, B, k] = between(this.keys, h), q = n => mix(A[n], B[n], k), dark = A.dark + (B.dark - A.dark) * k, top = q('top'), mid = q('mid'), low = q('low');
    for (let y = 0; y < N; y++) { const v = y / 15; c.fillStyle = css(v < .55 ? mix(top, mid, v / .55) : mix(mid, low, Math.min(1, (v - .55) / .45))); c.fillRect(0, y, N, 1); }
    if (dark > .35) for (const [x, y, a] of STARS) { c.fillStyle = css(0xeaf0ff, a * Math.min(1, (dark - .35) * 1.9)); c.fillRect(x, y, 1, 1); }
    const late = (h < 12 ? h + 24 : h) - 19, put = (u, high, body, glow, spots) => { if (u < -.06 || u > 1.06) return; const x = Math.round(2.5 + 16 * u), y = Math.round(18 - high * Math.sin(Math.PI * Math.max(0, Math.min(1, u)))); c.fillStyle = css(glow, .30); c.fillRect(x - 4, y - 3, 9, 7); c.fillRect(x - 3, y - 4, 7, 9); SUN.forEach(([a, w], i) => { c.fillStyle = css(body); c.fillRect(x + a, y - 3 + i, w, 1); }); for (const [a, b] of spots) { c.fillStyle = css(0xb9b49c); c.fillRect(x + a, y + b, 1, 1); } };
    put((h - 5.4) / 13.6, 12, mix(0xffe98e, 0xff9a4a, Math.min(1, Math.abs(h - 12.2) / 6.6) ** 3), 0xffe0a0, []); put(late / 10.4, 12, 0xf6f0d6, 0xb8c8ff, [[-1, -1], [0, -1], [1, 0], [-1, 1]]);
    const far = mix(q('fog'), top, .35), near = mix(mix(q('shade'), 0x17121a, .55), 0x17121a, dark * .5); for (let x = 0; x < N; x++) { c.fillStyle = css(far); c.fillRect(x, N - FAR[x], 1, FAR[x]); c.fillStyle = css(near); c.fillRect(x, N - NEAR[x], 1, NEAR[x]); }
  }
  /** 종이 울릴 때 한 번 반짝인다 */
  ring(h) { this.draw(h); this.el.classList.remove('ring'); void this.el.offsetWidth; this.el.classList.add('ring'); }
  /** 풀이: 지금이 언제인지, 다음까지 얼마나 남았는지, 밤이면 무엇이 달라지는지 */
  static about(h) { const night = isNight(h), up = v => '+' + Math.round((v - 1) * 100) + '%'; return `<b>${title(h)}</b><br>${night ? '새벽까지 ' + left(until(h, DAWN)) : '밤까지 ' + left(until(h, DARK))}${night ? `<br>몬스터 HP·데미지 ${up(FIERCE.hp)}<br>경험치·엽전 ${up(FIERCE.exp)}` : ''}`; }
}

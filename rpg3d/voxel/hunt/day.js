// 하루: 게임 속 한 시간이 1분이라 하루는 24분이다. 때마다의 하늘빛, 해와 달의 자리, 밤의 몬스터가 얼마나 사나운지를 정한다
// 시각은 살림의 P.hour 에 담겨 마을과 사냥터가 이어 쓴다. 흐르게 하는 것은 main.js, 그리는 것은 world.js, 화면 구석의 작은 하늘은 dial.js
export const HOUR = 60, BORN = 7.5, DAWN = 4, WAKE = 7, DARK = 20; const SUNUP = 6, DUSK = 18;
/** 밤(종이 울리고부터 날이 밝는 종이 울릴 때까지)인지. 이때 들판의 몬스터가 사나워진다 */
export const isNight = h => h >= DARK || h < DAWN, title = h => isNight(h) ? '밤' : h < SUNUP ? '새벽' : h < DUSK ? '낮' : '저녁';
/** 밤의 몬스터: 체력, 데미지, 경험치, 엽전의 곱. see 는 낮에 순하던 것도 이만큼(m) 다가가면 덤빈다 */
export const FIERCE = { hp: 1.3, dmg: 1.3, exp: 1.5, coin: 1.5, see: 6.2 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, RAD = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---- 하늘빛. DAY 는 마을 낮 그림, NIGHT 은 마을 밤 그림의 빛깔(사용자가 고른 레퍼런스)이고, 나머지는 그 사이를 잇는다
   dark 어두운 정도(별, 잔불), lamp 등불이 둘레를 비추는 정도, ember 해 쪽 지평선의 붉은 기운 */
const DAY = { top: 0x5f7fc4, mid: 0xe9b58c, low: 0xf6d3a6, fog: 0xe2b494, sun: 0xffeace, sunK: 3.3, sky: 0xdfe5ff, earth: 0xb88468, hemi: 1.6, glow: .22, lift: .30, shade: 0x7a4f58, fogA: 34, fogB: 125, rim: 0xffcf94, rimK: .30, halo: 0xf7ae48, puff: 0xffe6cc, ember: 0x000000, dark: 0, lamp: 0 };
const NIGHT = { top: 0x0c1230, mid: 0x1c2a58, low: 0x31447a, fog: 0x18234a, sun: 0x86a6f6, sunK: 1.0, sky: 0x586cbc, earth: 0x2e3050, hemi: 1.14, glow: 1.5, lift: .34, shade: 0x2c2f58, fogA: 20, fogB: 95, rim: 0x86b4ff, rimK: .42, halo: 0xd2b47c, puff: 0x2b3a6c, ember: 0x000000, dark: 1, lamp: 1 };
const DAWNING = { top: 0x1f3068, mid: 0x6a6ca4, low: 0xc896a2, fog: 0x565f8e, sun: 0xa8b4e8, sunK: .7, sky: 0x8490d0, earth: 0x484860, hemi: 1.22, glow: 1.0, lift: .33, shade: 0x3a3a60, fogA: 22, fogB: 98, rim: 0x9cb4f4, rimK: .38, halo: 0xd8b48c, puff: 0x8a7fae, ember: 0x6a3038, dark: .66, lamp: .8 };
const SUNRISE = { top: 0x5577bc, mid: 0xeeb4a4, low: 0xffd2a0, fog: 0xd2a8a4, sun: 0xffc48c, sunK: 2.5, sky: 0xccd0f4, earth: 0x9a7868, hemi: 1.46, glow: .42, lift: .31, shade: 0x664c60, fogA: 27, fogB: 110, rim: 0xffcc9c, rimK: .34, halo: 0xf7b860, puff: 0xffc8b4, ember: 0x6a2c10, dark: .06, lamp: .12 };
const MORNING = { top: 0x5c86cc, mid: 0xdfc0a8, low: 0xf4dabc, fog: 0xd9bba6, sun: 0xfff0da, sunK: 3.2, sky: 0xdde7ff, earth: 0xb0866c, hemi: 1.6, shade: 0x72505c };
const NOON = { top: 0x5a88d0, mid: 0xdcc2a8, low: 0xf3dfc2, fog: 0xdcbfa6, sun: 0xfff6e6, sunK: 3.45, sky: 0xe4ecff, earth: 0xb4886c, hemi: 1.62, shade: 0x76505a };
const SUNSET = { top: 0x46559a, mid: 0xee8a64, low: 0xffae68, fog: 0xd08468, sun: 0xffa25a, sunK: 2.9, sky: 0xd2b2d6, earth: 0x9c6450, hemi: 1.36, glow: .55, lift: .31, shade: 0x643c58, fogA: 30, fogB: 116, rim: 0xffa468, rimK: .40, halo: 0xffa050, puff: 0xff9c7c, ember: 0x8a2c0c, dark: .05, lamp: .25 };
const DUSKING = { top: 0x222a5a, mid: 0x7c527c, low: 0xcc7468, fog: 0x564468, sun: 0xa890c0, sunK: .7, sky: 0x8480c6, earth: 0x54425a, hemi: 1.24, glow: 1.05, lift: .33, shade: 0x40325a, fogA: 24, fogB: 104, rim: 0xa890e4, rimK: .40, halo: 0xe0a070, puff: 0x8c6290, ember: 0x5a2420, dark: .58, lamp: .9 };
const TINTS = ['top', 'mid', 'low', 'fog', 'sun', 'sky', 'earth', 'shade', 'rim', 'halo', 'puff', 'ember'], blend = (a, b, k) => { let c = 0; for (const s of [16, 8, 0]) c |= Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s; return c; };
const lean = (base, to, k) => { const o = { ...base }; for (const n in to) o[n] = TINTS.includes(n) ? blend(base[n], to[n], k) : base[n] + (to[n] - base[n]) * k; return o; };
/** 그 맵의 낮 빛깔(논밭은 볕이 더 희다)로 하루치의 열쇠를 만든다: [시각, 빛깔]. 안개의 빛깔이 따로 있는 맵(대숲)은 아침과 한낮에도 제 빛깔을 지킨다 */
export function hours(own) {
  const day = { ...DAY, ...own }, mist = own?.fog !== undefined && own.fogB < 100, up = lean(day, SUNRISE, mist ? .7 : .9), down = lean(day, SUNSET, mist ? .8 : .92);
  return [[0, NIGHT], [4, NIGHT], [5.1, DAWNING], [6.1, up], [7.7, lean(day, MORNING, mist ? .22 : .75)], [12.2, lean(day, NOON, mist ? .12 : .7)], [15.2, day], [16.7, day], [18.1, down], [19.1, DUSKING], [20, NIGHT], [24, NIGHT]];
}
/** 그 시각이 어느 두 열쇠 사이인지: [앞, 뒤, 얼마나] */
export function between(keys, h) { let i = 1; while (i < keys.length - 1 && keys[i][0] <= h) i++; const [a, A] = keys[i - 1], [b, B] = keys[i]; return [A, B, clamp((h - a) / (b - a), 0, 1)]; }

/* ---- 해와 달. 각도는 남쪽(+z)에서 재고, 동쪽(+x)에서 떠서 서쪽으로 진다. at 은 그 맵의 오후 세 시 볕(마을은 남서쪽).
   논밭처럼 볕이 북쪽에서 드는 맵은 한낮을 북쪽에 둔다: 들어서는 사람이 늘 볕을 등지게 */
const NOONISH = 12.2, RISE = 5.4, SET = 19, LOW = .40, arc = h => Math.sin(Math.PI * (h - RISE) / (SET - RISE));
export function sky(at) {
  const [x, y, z] = at, a3 = Math.atan2(x, z), e3 = Math.atan2(y, Math.hypot(x, z)) / RAD, mid = Math.abs(a3) > Math.PI / 2 ? Math.PI : 0, turn = wrap(a3 - mid) / (15 - NOONISH), A = 11 / (1 - arc(15)), B = e3 + 11 - A, put = (v, a, e) => v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  /** 빛이 오는 쪽(light), 하늘에 뜬 해와 달의 자리, 빛의 세기(k): 해와 달이 바뀌는 사이에는 잠깐 사라진다. 시점이 위를 쳐다보지 못하므로 하늘에는 빛보다 낮게(LOW) 그린다 */
  return (h, sun, moon, light) => {
    const e = (A * arc(h) + B) * RAD, a = mid + turn * (h - NOONISH); put(sun, a, h > RISE - 1 && h < SET + 1 ? e * LOW : -.6); const n = (h < 12 ? h + 24 : h) - 24.2, b = mid + Math.sign(turn) * n / 5.2 * 55 * RAD, f = (20 + 39 * Math.cos(n / 5.2 * Math.PI / 2)) * RAD; put(moon, b, f * LOW); const up = h > 5.3 && h < 19;
    if (up) put(light, a, Math.max(e, 19 * RAD)); else put(light, b, Math.max(f, 26 * RAD)); return ss(0, .5, Math.abs(h - 19)) * ss(0, .5, Math.abs(h - 5.3));
  };
}

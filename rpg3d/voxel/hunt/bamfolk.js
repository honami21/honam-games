// 대숲마을 사람들의 말과 몸짓. folk.js 의 표에 더한다(이 파일을 읽으면 바로 더해진다)
import { T } from './lib.js';
import { SAY, DO, BUSY, HELD, V, D, ss, mix, clamp, chop } from './folk.js';
Object.assign(SAY, {
  headman: ['먼 길 왔네. 여기는 대숲마을일세.', '밤마다 대가 한 마디씩 마을로 내려온다네.', '가마의 불이 꺼진 뒤로는 대를 벨 날이 없어.'], forgegran: ['갈아도 갈아도 날이 무뎌져.', '쇠의 불이 돌아와야 쇠가 쇠 노릇을 하지.', '쇠돌이 놈, 아직도 망치를 거꾸로 쥐더냐?'],
  combwife: ['참빗 하나 들여가요. 머릿결이 달라져요.', '요즘 대는 쪼개 놓으면 밤새 도로 붙어요.', '바구니 하나에 댓살이 여든 가닥이지요.'], boltman: ['음냐... 안 잤다. 안 잤어.', '열쇠보다 빗장이지. 이건 아무도 못 들어.', '맡긴 물건은 쥐 한 마리 못 건드려.'],
  ricecook: ['대통밥은 뜸이 반이야!', '댓잎 향이 배어야 제맛이지.', '배가 고프면 싸움도 못 해. 앉아!'], piper: ['낮에는 둘이고 밤에는 하나가 되는 대가 있대.', '바람이 불면 대숲이 따라 불러.', '어제는 숲에서 누가 답을 했어.'],
  collier: ['가마가 식었으니 숯이 산더미야.', '깊은 대숲은 밤마다 길이 바뀌어.', '도끼가 먼저 지치네.'], digger: ['늦가을에 죽순이라니, 땅이 미쳤나 봐.', '하룻밤에 한 길씩 자란다니까.', '캐도 캐도 방바닥을 뚫고 올라와.'],
  stilts: ['나 이만큼 크다!', '여기서는 지붕 위도 보여!', '안 잡아 줘도 돼!'], rider: ['이랴! 내가 대나무 장군이다!', '장군님은 밤에 깊은 대숲을 걸어.', '진짜야. 발자국이 절구만 해!'], basketman: ['소쿠리 사려! 채반 사려!', '고개에서 만난 길손은 그림자가 없더구먼.', '등짐이 가벼우면 발이 허전해.'],
});
/* 바닥에 놓은 것과 함께 빚은 사람은 몸을 조금만 돌린다 */ Object.assign(BUSY, { forgegran: 16, combwife: 8, piper: 8, collier: 18, digger: 10, stilts: 60, rider: 60 }); HELD.push('blade', 'weave', 'bolt', 'fan', 'flute', 'axe', 'loga', 'logb', 'homi', 'horse', 'lath');
const p1 = V(), p2 = V(), p3 = V(), d1 = V(), d2 = V(), hot = V(), M = new T.Matrix4(), NONE = new T.Matrix4().makeScale(0, 0, 0), sway = (p, k) => p.say > 0 ? k : 0;
/* 엉덩이를 축으로 다리를 흔든다. 모형은 발밑이 원점 */
const leg = (p, n, x, hip, y, rx, rz = 0, z = 0) => { p.set(p.b[n], null, x, hip + y, z, rx, 0, rz); p.b[n].multiply(M.makeTranslation(0, -hip, 0)); };
Object.assign(DO, {
  headman(p, t) {
    const br = Math.sin(t * 1.4), c = t % 13, up = ss(5, 6.2, c) * (1 - ss(9, 10.2, c)) * (1 - p.near), k = p.talk, tap = k * Math.max(0, Math.sin(t * 2.9)) ** 6 * 1.4; p.body(.8 * br - 3 * up, 2.4 * Math.sin(t * .3), -.6); p.skull(2 - 17 * up + 2.2 * Math.sin(t * 5) * sway(p, k), 8 * Math.sin(t * .3) * (1 - p.near) + 10 * up, 0);
    p.set(p.b.staff, null, -15.6, tap, 10.5, .9 * Math.sin(t * .8), 30, .7 * Math.sin(t * .9)); p1.set(-15.4, 40 + tap, 10.5); p.hand(-1, p1, .9); p.at(2.4, p.H - 17.6, -8.6, p1).lerp(p.at(p.SX + 3.4, p.H - 9 + 1.3 * Math.sin(t * 3.6), 11.4, p2), k); p.hand(1, p1, 1.1, .1);
  },
  forgegran(p, t, on) {
    const T0 = 1.25, c = t % 13.2, u = t / T0 % 1, n = Math.floor(t / T0), s = ss(8.8, 9.7, c) * (1 - ss(12., 12.9, c)) * p.work, w = p.work * (1 - s), go = (u < .42 ? ss(0, .42, u) : 1 - ss(.46, 1, u)) * w, br = Math.sin(t * 1.7); if (w > .8 && u < .42 && p.beat !== n) { p.beat = n; on('whet', p.world(0, 29, 24, hot), p); }
    p.body(19 * w + 6 * go + br * (1 - w) + 2 * s, 5 * w - 7 * s, 0, -1.8 * w, 1.5 * w); p.skull(1 * w - 3 * s + 2.4 * Math.sin(t * 5.4) * sway(p, p.talk), -3 * w + 2 * s, -5 * s);
    p1.set(-12.4, 29., 16 + 7.5 * go).lerp(p2.set(-6.6, 46.5 + .3 * br, 15), s); d1.set(.95, 0, .31).lerp(d2.set(.42, .30, .86), s).normalize(); p.hold('blade', p1, d1, mix(0, -.9, s), mix(1, .5, s), 0); p.hand(-1, p1, .9, .3); p3.copy(p1).addScaledVector(d1, 18.5); p3.y += 1.4; p.at(p.SX + 2.4, p.H - 17.5, 5.5, p2); p3.lerp(p2, Math.max(s, 1 - p.work)); p.hand(1, p3, 1., .3);
  },
  combwife(p, t) {
    const w = p.work, br = Math.sin(t * 1.9), q = t / 1.9, n = Math.floor(q), f = q - n, a = t * 5.2; p.body(5 * w + .8 * br, 3 * Math.sin(t * .6) * w, 0); p.skull(15 * w + 3 * (1 - w) + 2.4 * Math.sin(t * 6) * sway(p, p.talk), 7 * Math.sin(t * .6) * w, 3 * Math.sin(t * .45));
    p.set(p.b.weave, null, 0, 8.8, 18.8, 12, (n + ss(.72, 1, f)) * 20, 0); p1.set(-8.6 + 1.7 * Math.sin(a) * w, 20 + 1.5 * Math.cos(a) * w, 15.4 + 1.1 * Math.sin(a * .5) * w); p.hand(-1, p1, .95, .2); p1.set(8.4 - 1.5 * Math.sin(a + 2) * w, 19.2 + 1.3 * Math.cos(a + 2) * w, 16.2); p.hand(1, p1, .95, .2);
  },
  boltman(p, t) {
    const c = t % 8.6, doze = (ss(.6, 5.4, c) * (1 - ss(6., 6.24, c)) + .05 * Math.sin(t * 1.2)) * (1 - p.near), wake = ss(6., 6.2, c) * (1 - ss(6.9, 8., c)) * (1 - p.near), br = Math.sin(t * 1.3), k = p.talk; p.body(3 + 9 * doze - 4 * wake + .9 * br, 2.4 * Math.sin(t * .31), 1.6 * doze, -.7 * doze); p.skull(4 + 27 * doze - 9 * wake + 2.4 * Math.sin(t * 5) * sway(p, k), 16 * Math.sin(t * 7) * wake * .6, 7 * doze);
    p.set(p.b.bolt, null, -6.5, 0, 17, 0, 14, 0); p1.set(-7, 46.8, 16.2); p.hand(-1, p1, 1., .2); p.at(6.4, 2.4 + .3 * br, 11.6, p1).lerp(p.at(p.SX + 2.6, p.H - 7 + 1.3 * Math.sin(t * 4), 11.6, p2), k); p.hand(1, p1, 1.1, .4); p.set(p.b.keys, p.b.chest, -8.6, -5.4, 10, 0, 0, 4 * Math.sin(t * 1.3));
    if (p.b.lids && doze > .45) p.b.lids.copy(p.b.head).multiply(M.makeTranslation(0, 0, .22));
  },
  ricecook(p, t) {
    const w = p.work * (1 - p.talk * .8), q = t * 11.5, f = Math.sin(q), c = t % 7.5, wipe = ss(5.2, 5.7, c) * (1 - ss(6.8, 7.3, c)) * w; p.body(7 * w + .8 * Math.sin(t * 1.8), -12 * w, 1.2 * Math.sin(t * 1.5)); p.skull(9 * w - 6 * wipe + 2.6 * Math.sin(t * 6) * sway(p, p.talk), -8 * w * (1 - p.near), 3 * Math.sin(t * .8));
    p1.set(-12.6, 30.5, 16.5).lerp(p.at(-p.SX - 1.2, p.H - 8.4, 9.4, p2), 1 - w); p.set(p.b.fan, null, p1.x, p1.y, p1.z, mix(14 + 5 * Math.sin(t * 5), 74 + 26 * f, w), mix(10, -18, w), mix(18, 6, w)); p.hand(-1, p1, .9, .4); p.at(p.SX + 2.2, p.H - 17.4, 6.4, p2).lerp(p.at(3.4, p.N - p.W + 8.4, 9.4, p3), wipe); p.hand(1, p2, 1.1, .2);
  },
  piper(p, t) {
    const w = p.work, a = Math.sin(t * .9), b = Math.sin(t * .47 + 1); p.body(1 + 2.2 * b * w + .6 * Math.sin(t * 2), -5 * w + 3 * a * w, 2.6 * a * w); p.skull(6 * w + 3 * b * w + 2.6 * Math.sin(t * 6) * sway(p, p.talk), -14 * w, -9 * w + 3 * a * w);
    p1.set(-.6, 1.7, 9.2).applyMatrix4(p.b.head).lerp(p.at(7.5, 3.4, 11, p2), 1 - w); d1.set(-.93, -.17 + .05 * b, .30).lerp(d2.set(-.97, .04, .16), 1 - w).normalize(); p.hold('flute', p1, d1, 0, mix(1, .75, w), mix(.1, .75, w)); for (const [s, l] of [[1, 9.4], [-1, 21.6]]) { p3.copy(p1).addScaledVector(d1, l + (w > .5 ? .35 * Math.sin(t * (s > 0 ? 3.1 : 4.3)) : 0)); p3.y -= 1.2; p.hand(s, p3, s > 0 ? .7 : 1.1, .1); }
  },
  collier(p, t, on) {
    const T0 = 3.3, u = t / T0 % 1, n = Math.floor(t / T0), w = p.work, get = ss(0, .07, u) * (1 - ss(.16, .25, u)) * w, k = (u < .27 ? 0 : u < .62 ? chop((u - .27) / .5, .5, .62, .7) : 0) * w, hit = u >= .62, br = Math.sin(t * 2.1); if (w > .5 && hit && p.beat !== n) { p.beat = n; on('split', p.world(0, 18, 33, hot), p); }
    const rest = hit ? ss(.72, .95, u) * .25 : 0; p.body(mix(16, -9, k) + 9 * get - 6 * rest + br * (1 - w), mix(0, -8, k) + 9 * get, 0, -1.7 * (1 - k) * w); p.skull(mix(8, 2, k) + 3 * get + 2.4 * Math.sin(t * 5.4) * sway(p, p.talk), mix(0, 6, k) + 4 * get);
    const idle = Math.max(get, 1 - w), a = mix(-22, 112, k) * D; d1.set(mix(0, -.16, k), Math.sin(a), Math.cos(a)).lerp(d2.set(-.10, -.55, .84), idle * .9).normalize(); p1.set(mix(0, -6.4, k), mix(25, 57, k), mix(11, 8, k) + 5 * Math.sin(Math.PI * k)).lerp(p2.set(-11.6, 33, 11), idle); p.hold('axe', p1, d1); p.hand(-1, p2.copy(p1).addScaledVector(d1, 4.4), .9, .3); p2.copy(p1).addScaledVector(d1, -5.4).lerp(p.at(p.SX + 1.5, p.H - 16, 7.5, p3), 1 - w).lerp(p3.set(mix(4, .8, ss(.04, .15, u)), 22, mix(25, 32, ss(.04, .15, u))), get); p.hand(1, p2, .9, .3);
    const on_ = ss(.03, .1, u), fly = hit ? (u - .62) * T0 : 0, drop = clamp(fly / .42, 0, 1); for (const s of [1, -1]) { const m = p.b[s > 0 ? 'loga' : 'logb']; if (!hit && u < .03 || hit && u > .93 && w > .5) { m.copy(NONE); continue; } const x = s * drop * 11.5, y = 12.6 + 9 * drop * (1 - drop) * 2.2 - 10.6 * drop * drop; p.set(m, null, x, hit ? y : 12.6, 33, 0, hit ? s * 30 * drop : 0, -s * 96 * drop); if (!hit && on_ < 1) m.scale(hot.setScalar(.2 + .8 * on_)); }
  },
  digger(p, t, on) {
    const T0 = .98, u = t / T0 % 1, n = Math.floor(t / T0), m = n % 8, rest = m > 5 ? 1 : 0, w = p.work * (1 - rest), k = Math.max(chop(u, .42, .5, .64) * w, (1 - p.work) * .3, rest * .3), br = Math.sin(t * 2), pull = rest * p.work * Math.abs(Math.sin(t * 6.4)); if (w > .5 && u >= .64 && p.beat !== n) { p.beat = n; on('dig', p.world(-2, 2, 24, hot), p); }
    p.body(8 - 8 * k + br * (1 - w) + 3 * pull, -6 * k, 0); p.skull(-7 + 4 * k + 2.2 * Math.sin(t * 5.6) * sway(p, p.talk), 4 * k); const a = mix(-26, 74, k) * D; d1.set(mix(.26, -.05, k), Math.sin(a), Math.cos(a)); p1.set(mix(-5.2, -9.6, k), mix(15.6, 29, k), mix(12.4, 11, k) + 2.6 * Math.sin(Math.PI * k)); p.hold('homi', p1, d1); p.hand(-1, p1, .9, .3); p1.set(3.4, 11.4 + 1.4 * pull, 19.4 - 1.2 * pull).lerp(p.at(p.SX - 1, p.H - 14, 10.5, p2), 1 - p.work); p.hand(1, p1, .9, .2);
  },
  stilts(p, t, on) {
    const k = mix(.35, 1, p.work), a = t * 4.4, s = Math.sin(a), n = Math.floor(a / Math.PI), side = 2.6 * Math.cos(a + .5) * k; if (p.work > .5 && p.beat !== n) { p.beat = n; on('knock', p.world(n & 1 ? 7 : -7, 0, 0, hot), p); }
    const bob = .7 * Math.abs(s) * k, tilt = -side * 1.1; p.set(p.b.base, null, side * .55, bob, 0, 0, 3 * s * k, tilt * .4); p.body(1 + 2 * Math.sin(t * 2.2) * k, 5 * s * k, tilt, bob); p.b.chest.elements[12] += side * .55; p.skull(2 + 3 * Math.sin(t * 7) * sway(p, p.talk), -4 * s * k + 8 * Math.sin(t * .8) * (1 - p.near), -tilt * 1.2);
    for (const q of [1, -1]) { const lift = Math.max(0, q * s) * 4.2 * k, m = p.b[q > 0 ? 'legL' : 'legR']; p.set(m, null, q * 4.3 + side * .12, lift, lift * .5, -lift * 1.4, 0, tilt * .6); p1.set(q * 4.4, 34.5, .6).applyMatrix4(m); p.hand(q, p1, 1.1, .35); }
  },
  rider(p, t) {
    const w = mix(.18, 1, p.work), a = t * 8.4, hop = Math.abs(Math.sin(a * .5)) * 3.6 * w, s = Math.sin(a * .5), sw = 15 * Math.sin(t * 1.1) * p.work; p.set(p.b.base, null, 0, hop, 0, 4 * w, sw * .3, 0); p.body(7 * w - 4 * s * s * w, sw * .3, 0, hop); p.skull(-5 * w + 3 * Math.sin(t * 7) * sway(p, p.talk), 8 * Math.sin(t * .9) * (1 - p.near), 3 * s * w);
    leg(p, 'legL', 3.5, p.W - 1, hop, -24 * s * w); leg(p, 'legR', -3.5, p.W - 1, hop, 24 * s * w); p.set(p.b.horse, null, 0, p.W - 3.6 + hop * .9, 1.5, -6 * s * s * w + 2, sw * .25, 0); p1.set(1.2, 7.4, 13.8).applyMatrix4(p.b.horse); p.hand(1, p1, .9, .2);
    const wave = Math.sin(t * 3.4); d1.set(-.28 + .2 * wave, mix(.25, .62 + .2 * wave, w), .8).normalize(); p.at(-p.SX - 1.6, p.H + mix(-6, 3.4 + 1.6 * wave, w), 8.4, p1); p.hold('lath', p1, d1); p.hand(-1, p1, 1., .2);
  },
  basketman(p, t) {
    const br = Math.sin(t * 1.5), c = t % 10.5, call = ss(3.2, 3.8, c) * (1 - ss(5.8, 6.4, c)) * (1 - p.near), wipe = ss(7.6, 8.1, c) * (1 - ss(9.3, 9.9, c)) * (1 - p.near), k = p.talk, sw = Math.sin(t * .62); p.body(3 + .8 * br, 2.6 * sw, 1.5 * sw); p.skull(-4 - 7 * call + 3 * wipe + 2.5 * Math.sin(t * 6) * sway(p, k), 15 * Math.sin(t * .5) * (1 - p.near) * (1 - wipe), -1.4 * sw); if (call > .6 && p.say <= 0 && (t * 7.5 | 0) % 3 && p.b.say) p.b.say.copy(p.b.head).multiply(M.makeTranslation(0, 0, .22));
    p.set(p.b.staff, null, -14.6, 0, 11.5, 2, 0, -3); p1.set(-13.4, 38, 11.8); p.hand(-1, p1, .9); p.at(p.SX - 2.4, p.H - 6.4 + .3 * br, 8.4, p1).lerp(p.at(5.6, p.N - p.W + 2.8, 10.6, p2), call).lerp(p.at(3.2, p.N - p.W + 8.8, 9.4, p2), wipe).lerp(p.at(p.SX + 1.2, p.H - 6 + 1.3 * Math.sin(t * 4.6), 11.8, p2), k * .9); p.hand(1, p1, 1.);
  },
});

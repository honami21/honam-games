// 글자 크기. 도트 글꼴은 글자의 한 칸이 화면 점 몇 개에 꼭 맞아야 또렷하다. 화면 배율(1, 1.25, 1.75, 2 …)과 창의 배율마다 바라는 크기에 가장 가까운 글꼴과 배수를 골라
// --t1 … --t7(크기), --f1 … --f7(글꼴), --e1 … --e7(한 칸짜리 짙은 테), --d1 … --d7(한 칸 아래 그늘)에 적어 둔다. 스타일에서는 이 값만 쓴다
const FONT = { b: ['"Dot 11"', 12], n: ['"Dot 9"', 10], r: ['"Dot 16"', 16] };          // 굵은 것, 보통, 배율 1 에서 본문으로 쓰는 것. 뒤는 한 글자의 칸 수
/* 바라는 크기와, 글꼴마다 얼마나 덜 어울리는지(클수록 피한다). 작은 글씨와 숫자는 굵게, 본문은 보통, 제목은 늘 굵게 */
const SMALL = { b: 0, n: 1.6, r: 2 }, ROLE = [[12, SMALL], [12, SMALL], [16, { n: 0, r: 1.2, b: 2.2 }], [22, { b: 0, r: 5, n: 7 }], [26, { b: 0 }], [35, { b: 0 }], [48, { b: 0 }]];
export function type(el, scale = 1, small = false) {
  const d = (window.devicePixelRatio || 1) * scale;
  ROLE.forEach(([want, fit], i) => {
    if (i > 4) want = Math.min(want, Math.max(want * .62, innerWidth * (i > 5 ? .044 : .034))); else if (small) want *= .94; let best = null;
    for (const k in fit) { const [face, grid] = FONT[k], n0 = want * d / grid; for (const n of [Math.floor(n0), Math.ceil(n0)]) { if (n < 1) continue; const size = grid * n / d, miss = (size > want ? (size - want) * 1.15 : want - size) + Math.max(0, 10.5 - size) * 1.5 + (grid * n < 11 ? 2.5 : 0) + fit[k];          // 너무 작으면 읽기 어려우니 더 피한다
      if (!best || miss < best.miss) best = { miss, face, size, dot: n / d }; } }
    const p = best.dot.toFixed(3) + 'px', o = `#1a1420`, n = i + 1, set = (k, v) => el.style.setProperty(`--${k}${n}`, v);
    set('t', best.size.toFixed(3) + 'px'); set('f', best.face + ', "Dot 9", "Malgun Gothic", sans-serif'); set('d', `0 ${p} 0 #2b1d22`); set('e', `${p} 0 ${o}, -${p} 0 ${o}, 0 ${p} ${o}, 0 -${p} ${o}, ${p} ${p} ${o}, -${p} ${p} ${o}`);
  });
}
/** 화면 배율이 바뀌면(다른 모니터로 옮기거나 확대하면) 다시 고른다 */
export function typeset(done) { const go = () => { type(document.documentElement, 1, document.body.classList.contains('touch')); done?.(); }; go(); let old = window.devicePixelRatio; addEventListener('resize', () => { go(); if (old !== window.devicePixelRatio) old = window.devicePixelRatio; }); return document.fonts ? Promise.all(['"Dot 9"', '"Dot 11"'].map(f => document.fonts.load('12px ' + f, '가0'))).catch(() => { }) : Promise.resolve(); }

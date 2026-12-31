// 아무렇게나 누르며 규칙이 깨지지 않는지 본다(칸마다 한 명, 멈춰 버린 도깨비, 못 움직이는 주인공). node hunt-check.js URL 씨앗 바퀴
const { chromium } = require('playwright');
(async () => {
  const [url, seed, rounds] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 854, height: 432 } }), bad = []; p.on('pageerror', e => bad.push(String(e.stack).slice(0, 500))); p.on('console', m => m.type() === 'error' && bad.push(m.text().slice(0, 300)));
  await p.goto(url); await p.waitForFunction(() => !document.getElementById('loading')); await p.evaluate(() => Main.pause(true));
  const told = await p.evaluate(([seed, rounds]) => {
    let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = {}, say = (k, v) => { (out[k] ||= []).push(v); }, still = new Map(); let heroStill = 0, most = 0, ticks = 0, moved = 0;
    for (let i = 0; i < rounds; i++) {
      const a = r(), g = Game.grid; if (a < .34) Game.go(1 + r() * (g.W - 2), 3 + r() * (g.H - 4)); else if (a < .6) { const l = Game.foes.map((f, k) => [f, k]).filter(([f]) => !['gone', 'fall', 'rise'].includes(f.state)).sort((x, y) => Math.hypot(x[0].px - Game.me.px, x[0].py - Game.me.py) - Math.hypot(y[0].px - Game.me.px, y[0].py - Game.me.py)); if (l.length) Game.aim(l[Math.min(l.length - 1, r() * 4 | 0)][1]); } else if (a < .9) { if (r() < .6) Game.courage = 100; Game.skill(r() * 4 | 0); } else if (a < .95) Game.many([20, 50, 100][r() * 3 | 0]); else Game.call();
      const n = 10 + r() * 70 | 0; for (let k = 0; k < n; k++) {
        const ox = Game.me.px, oy = Game.me.py; Game.step(); ticks++; if (k % 5) continue; const { W, H, wall, occ, flow } = Game.grid, seen = new Map(), me = Game.me; for (const u of [me, ...Game.foes]) {
          if (u.foe && ['gone', 'fall'].includes(u.state)) continue; if (!Number.isFinite(u.px + u.py)) say('숫자가 아님', [i, u.id]); const c = u.y * W + u.x; if (seen.has(c)) say('한 칸에 둘', [i, u.id, seen.get(c), u.state]); seen.set(c, u.id); if (occ[c] !== u.id) say('자리표가 다름', [i, u.id, occ[c], u.state, u.foe ? 1 : 0]); if (wall[c]) say('막힌 칸에 섬', [i, u.id]); if (Math.abs(u.px - u.x - .5) > (u.step ? 1.6 : .56) || Math.abs(u.py - u.y - .5) > (u.step ? 1.6 : .56)) if (!(u === me && me.pass)) say('칸 밖에 그려짐', [i, u.id, +(u.px - u.x).toFixed(2), +(u.py - u.y).toFixed(2), u.state, u.foe ? 1 : 0]);
          if (u.foe && u.angry && u.state === 'idle' && !u.going && Math.max(Math.abs(u.x - me.x), Math.abs(u.y - me.y)) > 1) { let better = false; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const d = (u.y + y) * W + u.x + x; if (flow[d] >= 1 && flow[d] < flow[c] && !occ[d] && !(x && y && (wall[u.y * W + u.x + x] || wall[(u.y + y) * W + u.x]))) better = true; } still.set(u.id, better ? (still.get(u.id) || 0) + 5 : 0); if (still.get(u.id) === 90) say('빈칸을 두고 안 움직임', [i, u.id, u.x, u.y]); } else still.set(u.id, 0);
        }
        let kept = 0; for (const o of occ) if (o) kept++; if (kept !== seen.size + (me.kept != null && me.kept !== me.y * W + me.x ? 1 : 0)) say('빈 자리에 표가 남음', [i, kept, seen.size, me.kept]);
        const st = Game.state; if ((st.goal || st.target !== null) && !me.going && !me.act && Math.hypot(me.px - ox, me.py - oy) < .001) { let shut = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if ((x || y) && (wall[(me.y + y) * W + me.x + x] || occ[(me.y + y) * W + me.x + x])) shut++; heroStill = shut < 7 ? heroStill + 5 : 0; most = Math.max(most, heroStill); if (heroStill === 120) say('주인공이 못 움직임', [i, me.x, me.y, st.goal, st.target, shut]); } else heroStill = 0;
      }
    }
    for (const k in out) out[k] = [out[k].length, ...out[k].slice(0, 3)]; return { 걸음: ticks, 분: +(ticks / 3600).toFixed(1), 쓰러짐: Game.state.fell, 주인공최대멈춤: most, ...out };
  }, [+seed, +rounds]); console.log(seed, JSON.stringify(told), '오류', bad.length, bad[0] || ''); await b.close();
})();

// 검증: ChatGPT 브리핑의 기준 기록(polar_relay_balance.json)과 같은 결과가 나오는지
import fs from 'fs';
import * as S from '../../defense/sim.js';
const ref = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).referenceRuns;
const pi = S.pathInfo(S.MAPS.ice.path);
let bad = 0;
for (const name of Object.keys(ref)) {
  const run = ref[name]; if (!run.waves) continue;
  const st = S.newMatch({ diff: 'ref', crew: 1 });
  for (const w of run.waves) {
    if (st.phase === 'lost') break;
    for (const a of w.actions || []) {
      const ok = a.kind === 'place' ? S.command(st, { t: 'place', p: 0, pad: a.pad, k: a.tower }) : S.command(st, { t: 'up', p: 0, pad: a.pad });
      if (!ok) { console.log(name, 'w' + w.wave, 'action failed', JSON.stringify(a)); bad++; }
    }
    S.command(st, { t: 'ready', p: 0 });
    let guard = 0; const t0 = st.tick;
    do { S.step(st, pi); } while (st.phase === 'wave' && ++guard < 1e5);
    const got = { hp: st.hp, cr: S.money(st, 0), sec: +((st.tick - t0 - 1) * 0.05).toFixed(2) };
    const ok = got.hp === w.endHP && got.cr === w.endCredits;
    if (!ok) bad++;
    console.log(name.padEnd(14), 'w' + String(w.wave).padStart(2), ok ? 'ok ' : 'DIFF', 'hp', got.hp, '/', w.endHP, 'credits', got.cr, '/', w.endCredits, 'sec', got.sec, '/', w.combatSeconds);
  }
  console.log(name, '=>', st.phase, 'hp', st.hp);
}
console.log(bad ? bad + ' mismatches' : 'ALL MATCH');

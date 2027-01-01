// 시험을 정해진 때까지 돌리고 찍는다: node play.js trialrun.js W H dpr '&go' '{"lv":10,"at":시작초,"sec":돌릴초,"views":[…],"name":"tr","stay":[x,z]}'
module.exports = async T => {
  const o = JSON.parse(T.rest[0] || '{}'); T.p.on('pageerror', e => T.log('pageerror', String(e).slice(0, 600)));
  await T.go('trial', ''); const name = o.name || 'tr';
  if (o.first) await T.shot(name + '_start');
  const out = await T.ev(o => { const D = DBG, t = D.trial, P = D.L.P; run(.4); if (o.stay) { D.me.x = o.stay[0]; D.me.z = o.stay[1]; } P.hp = 9e5; t.begin(); if (o.at !== undefined) { run(.2); t.t = o.at; for (const p of t.posts) if ((p.i + 1) * 36 <= o.at) t.open(p); } const log = []; for (let i = 0; i < (o.sec || 1); i++) { P.hp = 9e5; run(Math.min(1, o.sec - i)); log.push([+(t.t).toFixed(1), D.foes.filter(f => f.state === 'on').length, D.foes.filter(f => f.state === 'dive').length, D.foes.filter(f => f.state === 'rise').length]); } return { hour: D.W.hour, log }; }, o); T.log(out);
  let i = 0; for (const [x, z, a, e, d] of o.views || []) { await T.ev(([x, z, a, e, d]) => { const D = DBG; if (x !== null) { D.me.x = x; D.me.z = z; } D.view.ta = D.view.a = a; D.view.te = D.view.e = e; D.view.td = D.view.d = d; for (let i = 0; i < 20; i++) D.draw(.05); }, [x, z, a, e, d]); await T.shot(name + i++); }
};

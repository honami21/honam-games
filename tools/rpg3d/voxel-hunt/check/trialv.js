// 시험장 둘러보기: node play.js trialv.js W H dpr '&go&hour=21' '{"views":[[x,z,a,e,d],…],"run":초,"begin":1,"at":초,"name":"tr"}'
module.exports = async T => {
  const o = JSON.parse(T.rest[0] || '{}'); T.p.on('console', m => /error|warn/i.test(m.type()) && T.log(m.type(), m.text().slice(0, 300))); T.p.on('pageerror', e => T.log('pageerror', String(e).slice(0, 600)));
  await T.go('trial', ''); const name = o.name || 'tr', views = o.views || [[0, 11.4, 3.1416, .3, 9]];
  const out = await T.ev(o => { const D = DBG; if (o.begin) { D.drive.begin(); if (o.at !== undefined) { D.drive.t = o.at; for (const p of D.drive.posts) if ((p.i + 1) * 36 <= o.at) { D.drive.open(p); } } D.L.P.hp = 99999; } run(o.run || .5); return { hour: D.W.hour, n: D.foes.filter(f => f.state !== 'gone').length, hp: D.L.P.hp, t: D.drive?.t }; }, o); T.log(out);
  let i = 0; for (const [x, z, a, e, d] of views) { await T.ev(([x, z, a, e, d]) => { const D = DBG; if (x !== null) { D.me.x = x; D.me.z = z; } D.view.ta = D.view.a = a; D.view.te = D.view.e = e; D.view.td = D.view.d = d; D.view.r = undefined; for (let i = 0; i < 20; i++) D.draw(.05); }, [x, z, a, e, d]); await T.shot(name + i++); }
};

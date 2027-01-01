// 마당 밑의 큰 어둠: 때마다 찍는다
module.exports = async T => {
  const o = JSON.parse(T.rest[0] || '{}'); T.p.on('pageerror', e => T.log('pageerror', String(e).slice(0, 600)));
  await T.go('trial', ''); await T.ev(o => { const D = DBG, t = D.trial; run(.4); D.me.x = 0; D.me.z = 3; D.L.P.hp = 9e5; t.begin(); run(.2); t.t = 143; for (const p of t.posts.slice(0, 3)) t.open(p); D.view.ta = D.view.a = o.a ?? 0; D.view.te = D.view.e = o.e ?? .5; D.view.td = D.view.d = o.d ?? 11; run(3); if (o.alone) for (const f of D.foes) { f.state = 'gone'; f.t = 0; f.back = 1e9; } if (o.alone) t.gather = () => {}; }, o);
  const until = (name, c) => T.ev(c => { const D = DBG, t = D.trial, f = new Function('m', 't', 'return ' + c); let i = 0; for (; i < 1200; i++) { D.L.P.hp = 9e5; D.step(1 / 60); D.draw(1 / 60); if (f(t.maw, t)) break; } return [i, t.t.toFixed(1), t.maw.mode, t.maw.k.toFixed(2), D.L.P.hp]; }, c).then(r => { T.log(name, r); return T.shot((o.name || 'mw') + '_' + name); });
  await until('stalk', 'm.mode==="stalk"&&m.k>.8'); await until('gape', 'm.mode==="gape"&&m.k>.9'); await until('bite', 'm.mode==="bite"&&m.k>.16'); await until('sink', 'm.mode==="sink"&&m.k>.2'); if (o.end) { await T.ev(() => { DBG.trial.t = 179; }); await until('end', 't.after>0&&t.after<5.4'); await until('end2', 't.after>0&&t.after<4.4'); await until('dawn', 't.after>0&&t.after<.6'); }
};

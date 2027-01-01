// 떼 속에서도 주인공이 보이는지: 저절로 싸우는 손으로 떼에 에워싸이게 한 뒤, 놀 때의 카메라 그대로 몇 번 찍는다
// node play.js amid.js 1280 720 1 '&go' '{"map":"trial|field|paddy","limb":"whirl","at":[4,7,10],"hour":13,"name":"am"}'
const bot = require('./botlib.js');
module.exports = async T => {
  const o = { map: 'trial', limb: 'whirl', at: [4, 7, 10], seed: 2, name: 'am', t: 120, ...JSON.parse(T.rest[0] || '{}') }; T.p.on('pageerror', e => T.log('pageerror', String(e).slice(0, 600)));
  await T.go(o.map, ''); await bot(T.p);
  await T.ev(o => { const D = DBG, t = D.trial; D.mute = true; D.L.fill(o.limb, 0); D.start(); if (o.hour !== undefined) { D.W.hour = o.hour; D.W.paint?.(); } run(.3); window.B = mkbot({ limb: o.limb, seed: o.seed, god: 1 }); if (o.map === 'trial') { t.begin(); run(.2); for (const p of t.posts) if ((p.i + 1) * 36 <= o.t) t.open(p); t.t = o.t; } }, o);
  let was = 0, i = 0; for (const s of o.at) { const r = await T.ev(([n]) => { const D = DBG; for (let i = 0; i < n * 60; i++) { D.hp = D.full(); B.tick(); D.step(1 / 60); D.draw(1 / 60); } D.mute = false; D.draw(.001); D.mute = true; const e = D.cam.position, bx = D.me.x - e.x, bz = D.me.z - e.z, l2 = bx * bx + bz * bz; return { mob: +D.view.mob.toFixed(2), near: D.foes.filter(f => f.state === 'on' && Math.hypot(f.x - D.me.x, f.z - D.me.z) < 4.6).length, front: D.foes.filter(f => f.state === 'on' && Math.abs((f.x - e.x) * bz - (f.z - e.z) * bx) / Math.sqrt(l2) < .8 && ((f.x - e.x) * bx + (f.z - e.z) * bz) / l2 < 1 && Math.hypot(f.x - D.me.x, f.z - D.me.z) < 3).length }; }, [s - was]); was = s; T.log(JSON.stringify(r)); await T.shot(o.name + i++); }
};

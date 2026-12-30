// 게임마다의 분위기에 맞춘 꾸미기: 교실, 아마존(재난에서 살아남기의 맵), 폭탄돌리기, 거인의 습격.
// 만드는 법과 단위는 newbody.js, medieval.js 와 같아요(앞이 +z, 위가 +y). 이름과 값은 items.js, 펫은 pets.js, 오라·발자국·춤은 kit.js 에 있어요.
export function add(T) {
  const { HAIR, HAT, OUTFIT, BACK, FACE, COV, COV2, ONBACK, LN, lineOf, rbox, rev, ball, cone, cyl, torus, sweep, octa, facet, plateOf, paintMesh, bandsY, X, mv, rot, soft, swing, strapOn, bake, lerp, sm, dark, HPI, TAU } = T;
  const PI = Math.PI, Q4 = PI / 4, INKC = 0x1c1a1e, BOMB = 0x2a2c36, IRON = 0x8a919e, STEEL = 0xb9c3d0, STONE = 0xa7a69d, STONE2 = 0x86857d, GD = 0xf2b830, GDL = 0xffdf7a, LE = 0x7d5432, LE2 = 0x573821, WD = 0xe9c08a, YEL = 0xffc93c, RED = 0xd23a2e, KHA = 0xcbb27c, KHA2 = 0x9c8452, LEAF = 0x5fa648, LEAF2 = 0x3f8038, LEAF3 = 0x86c85a, WHT = 0xf4f6fa, NAVY = 0x26365e, ROPE = 0xd9c08c;
  COV.push('grad', 'pencil', 'explor', 'frog', 'bomb', 'siren', 'tower', 'jester'); COV2.push('frog');
  ONBACK.push('schbag', 'pencil', 'macaw', 'monk', 'dynam', 'bomb', 'cannon', 'trumpet');
  // 심지 끝에서 타는 불꽃
  const spark = (kids, at, k, head) => kids.push((f, pv) => { const g = new T.Group(); g.position.set(...at); (head ? f.hc : pv).add(g); T.K.flameAt(g); T.K.addAnim(f, t => { const s = k * (1 + 0.18 * Math.sin(t * 13) + 0.1 * Math.sin(t * 29)); g.scale.set(s, s * (1.05 + 0.15 * Math.sin(t * 17)), s); g.rotation.y = t * 3; }); });
  // 잎: 끝(+y)이 뾰족한 도톰한 타원. 깃털: 양 끝이 둥근 납작한 판(앞뒤 모두 보여요)
  const leafOf = (w, h, th = 0.01) => { const m = X(ball(1, 9, 7), w, h, th); for (let i = 0; i < m.p.length; i += 3) { const u = Math.max(0, m.p[i + 1] / h); m.p[i] *= 1 - 0.55 * u * u; } return m; };
  const feather = (w, len) => { const a = mv(plateOf(w, len / 2, 0.006, w, 4), 0, len / 2, 0); return T.join([a, X(T.copy(a), -1, 1, -1)]); };

  // ───────── 모자 ─────────
  HAT.grad = c => {
    const D = 0x23283a; c.add(c.cap(lineOf([[0, 0.105], [60, 0.09], [110, 0.03], [180, 0]]), 0.016, { K: 3, up: 0.012 }), D);
    const y = c.B + 0.052; c.add(mv(rbox(0.14, 0.03, 0.14, 0.05, { s: 2 }), 0, y - 0.02, 0), D);
    c.add(soft(X(rbox(0.275, 0.014, 0.275, 0.022, { s: 2, rb: 0.008, rt: 0.008 }), 1, 1, 1, 0, y + 0.012, 0, 0, Q4, 0)), 0x2c3248); c.shiny(soft(mv(X(ball(1, 9, 5), 0.026, 0.016, 0.026), 0, y + 0.03, 0)), GD);
    const e = [0.25, y + 0.028, 0.16]; c.add(soft(sweep([[0, y + 0.034, 0, 0.007], [0.13, y + 0.034, 0.085, 0.007], [e[0], e[1], e[2], 0.007], [e[0] + 0.024, y - 0.04, e[2] + 0.014, 0.007], [e[0] + 0.026, y - 0.1, e[2] + 0.015, 0.007]], 6)), GD);
    c.add(soft(mv(rev([[0.024, -0.095], [0.02, -0.02], [0.012, 0]], 9, { capB: true, capT: true }), e[0] + 0.026, y - 0.1, e[2] + 0.015)), GD); c.shiny(soft(mv(ball(0.017, 8, 5), e[0] + 0.026, y - 0.1, e[2] + 0.015)), GDL);
  };
  HAT.pencil = c => {
    const t = 0.014, H = c.H.B; c.add(c.wall([[0.09, t], [H + 0.02, t, 0, 0.99]]), YEL); for (const d of [0, 60, 120, 180, 240, 300]) { const p = c.rim(d + 30, 0.17, t); c.add(X(rbox(0.012, 0.085, 0.006, 0.005, { s: 1 }), 1, 1, 1, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), 0), 0xe8a820); }
    c.add(c.wall([[0.075, t], [0.075, t + 0.014], '|', [0.112, t + 0.014], '|', [0.112, t]]), 0xff8fa8);
    const m = c.wall([[H + 0.02, t, 0, 0.99], [H + 0.2, t, 0, 0.55], [H + 0.33, t, 0, 0.235]]); c.add(soft(m), WD);
    c.add(soft(c.wall([[H + 0.325, t + 0.004, 0, 0.243], [H + 0.42, t, 0, 0.05], [H + 0.43, 0, 0, 0.01]], { capT: true })), 0x3a3c48);
    for (let i = 0; i < 8; i++) { const p = c.rim(i * 45, H + 0.02, t - 0.004); c.add(soft(X(X(leafOf(0.075, 0.075, 0.014), 1, 1, 1, 0, 0, 0, -0.6, 0, 0), 1, 1, 1, p.x * 0.95, H + 0.034, p.z * 0.95, 0, Math.atan2(p.nx, p.nz), 0)), YEL); }   // 깎인 자리의 물결
  };
  HAT.explor = c => {
    c.add(c.cap(0.11, 0.016, { up: 0.045 }), KHA); c.add(c.H.arch(-0.012, 0.012, c.e + 0.02, 0.012, 0.13, { fb: true, tt: c.e + 0.067 }), KHA2);
    c.add(soft(c.wall([[0.122, 0.012], [0.082, 0, 0.01, 1, 1, 0.38], '|', [0.098, 0, 0.01, 1, 1, 0.385], [0.142, 0.016]])), KHA); c.add(c.wall([[0.135, 0.014], [0.135, 0.026], '|', [0.178, 0.026], '|', [0.178, 0.01]]), LE);
    const p = c.rim(0, 0.157, 0.03); c.shiny(X(rbox(0.032, 0.025, 0.008, 0.008, { s: 2 }), 1, 1, 1, p.x, p.y, p.z), GD); c.shiny(mv(X(ball(1, 9, 5), 0.028, 0.018, 0.028), 0, c.B + 0.063, 0), KHA2);
    const q = c.rim(-62, 0.17, 0.034), a = Math.atan2(q.nx, q.nz); for (const [r, h, col] of [[0.25, 0.1, LEAF], [-0.25, 0.08, LEAF3]]) c.add(soft(X(leafOf(0.03, h), 1, 1, 1, q.x, q.y + h * 0.75, q.z, -0.15, a, r)), col);
  };
  HAT.frog = c => {
    const G = 0x74c24a, G2 = 0x5aa838, H = c.H, t = c.e + 0.03, z = H.C + c.e;
    c.add(H.dome(d => d < 50 ? 0.1 : d < 75 ? lerp(0.1, -0.06, (d - 50) / 25) : d < 110 ? -0.06 : lerp(-0.06, -0.2, sm((d - 110) / 25)), t, t + 0.012, { K: 3, ti: c.e - 0.025 }), G);
    for (const s of [-1, 1]) { const x = s * 0.15, y = c.B + 0.055; c.add(soft(mv(ball(0.088, 14, 9), x, y, 0.09)), G); c.add(soft(mv(X(ball(1, 14, 9), 0.066, 0.066, 0.05), x, y + 0.008, 0.136)), 0xffffff); c.add(soft(mv(X(ball(1, 12, 8), 0.036, 0.042, 0.026), x - s * 0.006, y + 0.006, 0.168)), INKC); c.add(soft(mv(ball(0.012, 8, 5), x + 0.008, y + 0.026, 0.188)), 0xffffff);
      c.add(H.on(mv(rbox(0.026, 0.016, 0.006, 0.015, { s: 3 }), s * 0.18, 0.145, 0), 0, t, t + 0.01), 0xff9fae); c.add(H.on(mv(rbox(0.008, 0.007, 0.005, 0.005, { s: 2 }), s * 0.024, 0.2, 0), 0, t, t + 0.01), G2); }
    const P = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 2 - 1; P.push([u * 0.13, 0.13 + 0.03 * u * u, z + 0.036 - 0.012 * Math.abs(u) ** 3, 0.007]); } c.add(sweep(P, 6), 0x3f7a28);
    for (const [d, y, r] of [[120, 0.12, 0.04], [-130, 0.16, 0.034], [170, 0.05, 0.045], [-95, 0.02, 0.03]]) { const p = c.rim(d, y, 0.032); c.add(X(ball(1, 10, 5), r, r, 0.008, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), 0), G2); }
  };
  HAT.bomb = c => {
    const y = c.B + 0.05; c.shiny(c.cap(lineOf([[0, 0.098], [50, 0.09], [75, 0], [120, -0.05], [180, -0.08]]), 0.04, { K: 5, up: 0.028 }), BOMB); c.add(c.H.band(0, 0, c.e + 0.048, c.e - 0.02, { lo: d => lineOf([[0, 0.098], [50, 0.09], [75, 0], [120, -0.05], [180, -0.08]])(d) - 0.004, hi: d => lineOf([[0, 0.098], [50, 0.09], [75, 0], [120, -0.05], [180, -0.08]])(d) + 0.026, n: 1 }), 0x1d1f27);
    c.shiny(soft(mv(rev([[0.078, 0], [0.078, 0.05], [0.066, 0.06]], 16, { capT: true }), 0, y, 0)), IRON);
    const P = [[0, y + 0.05, 0, 0.018], [0.015, y + 0.11, 0, 0.017], [0.06, y + 0.155, 0.005, 0.016], [0.12, y + 0.165, 0.01, 0.015]]; c.add(soft(sweep(P, 8)), ROPE); spark(c.kids, [0.13, y + 0.16, 0.01], 0.42, true);
  };
  HAT.siren = c => {
    const Y = 0xf4f6fa; c.add(c.cap(0.1, 0.02, { up: 0.012 }), Y); c.add(c.wall([[0.103, 0.018], [0.092, 0.07, 0.018], '|', [0.104, 0.07, 0.018], [0.118, 0.018]]), Y); c.add(c.band(0.122, 0.165, 0.028), RED);
    const y = c.B + 0.03; c.add(soft(mv(cyl(0.105, 0.045, 18), 0, y + 0.012, 0)), 0x343947);
    c.kids.push(f => { const g = new T.Group(); g.position.y = y + 0.034; f.hc.add(g); g.add(bake('siren', () => [...paintMesh(rev([[0.082, 0], [0.082, 0.065], [0.068, 0.105], [0.036, 0.128], [0, 0.134]], 20), [[0, 0], [2, 0]], (x, yy, z) => (x > 0) === (z > 0) ? 0xffa08a : null, 0xff3526)], T.K.VGLOW)); T.K.addAnim(f, t => { g.rotation.y = t * 5; }); });
  };
  HAT.tower = c => {
    const t = 0.02, y1 = c.H.B + 0.2, put = (d, y, w, h, off, col, th = 0.008) => { const p = c.rim(d, y, off); c.add(X(rbox(w, h, th, 0.006, { s: 1 }), 1, 1, 1, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), 0), col); };
    c.add(c.wall([[0.095, t], [y1, t]], { capT: true }), STONE); c.add(c.wall([[0.09, t], [0.09, t + 0.018], '|', [0.13, t + 0.018], '|', [0.13, t]]), STONE2); c.add(soft(c.wall([[y1 - 0.045, t], [y1 - 0.015, t + 0.032], [y1 + 0.03, t + 0.034], '|', [y1 + 0.03, 0.006], '|', [y1 - 0.01, 0.006]])), STONE2);
    for (let i = 0; i < 10; i++) { const p = c.rim(i * 36, y1 + 0.06, t + 0.012); c.add(soft(X(rbox(0.045, 0.042, 0.024, 0.007, { s: 1 }), 1, 1, 1, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), 0)), STONE); }
    for (const [d, y] of [[-34, 0.175], [32, 0.21], [62, 0.165], [-70, 0.24], [100, 0.23], [-110, 0.18], [140, 0.18], [-150, 0.24], [178, 0.2], [-10, 0.32], [48, 0.31], [-48, 0.33]]) put(d, y, 0.036, 0.018, t + 0.001, d % 4 ? 0xb8b7ae : 0x97968d); put(0, 0.235, 0.026, 0.048, t + 0.002, 0x2b2a2e); put(90, 0.3, 0.02, 0.036, t + 0.002, 0x2b2a2e); put(-90, 0.3, 0.02, 0.036, t + 0.002, 0x2b2a2e);
    c.add(soft(mv(cyl(0.012, 0.32, 7), 0, y1 + 0.15, 0)), LE2); c.shiny(soft(mv(ball(0.02, 8, 5), 0, y1 + 0.315, 0)), GD);
    c.kids.push(f => { const g = new T.Group(); g.position.set(0, y1 + 0.24, 0); f.hc.add(g); g.add(bake('towerflag', () => { const m = mv(rbox(0.095, 0.055, 0.007, 0.006, { s: 1, tz: false }), 0.1, 0, 0); for (let i = 0; i < m.p.length; i += 3) m.p[i + 1] *= 1 - 0.8 * Math.max(0, m.p[i] / 0.195); return [[m, RED]]; })); T.K.addAnim(f, (t, mov) => { g.rotation.y = 0.5 + Math.sin(t * (mov ? 9 : 2.6)) * 0.4; }); });
  };
  HAT.jester = c => {
    const A = 0xc2352c, B = 0xf0bf3a, V = 0x5a3b8f; for (const [q, col] of paintMesh(c.cap(lineOf([[0, 0.1], [50, 0.09], [75, 0], [110, -0.06], [180, -0.1]]), 0.018, { K: 5, up: 0.012 }), [[0, 0]], x => x > 0 ? B : null, A)) c.add(q, col);
    c.add(c.H.band(0.1, 0.135, c.e + 0.03, c.e), V);
    for (const [s, col] of [[-1, A], [1, B]]) { c.add(soft(sweep([[s * 0.06, c.B - 0.05, 0, 0.13, 0.12], [s * 0.17, c.B + 0.07, 0, 0.1, 0.095], [s * 0.3, c.B + 0.1, 0.01, 0.07, 0.065], [s * 0.4, c.B + 0.03, 0.02, 0.043, 0.04], [s * 0.43, c.B - 0.06, 0.03, 0.02, 0.02]], 12, { side: [0, 1, 0] })), col); c.shiny(soft(mv(ball(0.036, 10, 7), s * 0.434, c.B - 0.095, 0.032)), GD); }
    c.add(soft(sweep([[0, c.B - 0.05, -0.06, 0.12, 0.1], [0, c.B + 0.06, -0.17, 0.09, 0.08], [0, c.B + 0.06, -0.3, 0.055, 0.05], [0, c.B - 0.02, -0.38, 0.022, 0.02]], 12)), V); c.shiny(soft(mv(ball(0.036, 10, 7), 0, c.B - 0.05, -0.395)), GD);
  };

  // ───────── 옷 ─────────
  const belt = (o, col, buckle, y = 0.045) => { o.hide.hem = true; o.tor.v.push([o.T.band(y, y + 0.066, 0.013), col]); if (buckle) { o.plate(buckle, 0.036, 0.034, 0, y + 0.033, { t: 0.012, r: 0.01, th: 0.006, slot: 'p' }); o.plate(col, 0.02, 0.018, 0, y + 0.033, { t: 0.02, r: 0.005, th: 0.004 }); } };
  const boots = (o, col, top = -0.36, cuff = dark(col, 0.8), slot = 'v') => { const L = o.P.leg; o.c.shoe = col; o.c.sole = dark(col, 0.55); o.paint.pants = bandsY([[-9, top, col]]); o.leg[slot].push([mv(rbox(L[0] + 0.007, 0.024, L[1] + 0.007, o.P.leg_r + 0.006, { s: 2, rb: 0.008, rt: 0.008 }), 0, top, 0), cuff]); };
  const start = (o, col, sl, pants, collar) => { const c = o.c; c.shirt = col; c.sleeve = sl; c.pants = pants; c.collar = collar == null ? dark(col, 0.8) : collar; o.hide.patch = true; };
  const flap = (o, col, len = 0.1, trim) => o.skirt(col, [[-len - 0.045, o.TX + 0.012 + len * 0.36, o.TZ + 0.024 + len * 0.42, 0.115], [-len * 0.5 - 0.045, o.TX + 0.004 + len * 0.18, o.TZ + 0.016 + len * 0.21, 0.1], ...o.hip()], trim ? { paint: bandsY([[-9, -len - 0.02, trim]]) } : {});
  OUTFIT.gym = o => {
    const B = 0x2f6fd0; start(o, WHT, B, B, B); o.c.hem = B; o.c.shoe = WHT; o.c.sole = B; o.paint.shirt = [[[1, 0.4], [0, -0.16], [0, 0.16]], (x, y) => y > 0.4 ? B : null]; o.paint.sleeve = [[[2, -0.022], [2, 0.022], [0, 0]], (x, y, z) => x > 0 && Math.abs(z) < 0.022 ? WHT : null]; o.paint.pants = o.paint.sleeve;
    o.tor.v.push([o.T.band(0.385, 0.408, 0.006), YEL]); o.plate(YEL, 0.05, 0.02, -0.1, 0.33, { r: 0.006, th: 0.004 });
    for (const s of [-1, 1]) o.plate(0xe2483c, 0.007, 0.075, s * 0.028, 0.44, { rz: s * 0.36, r: 0.005, th: 0.005 }); o.plate(YEL, 0.026, 0.018, 0.006, 0.36, { r: 0.016, th: 0.013, slot: 'p' }); o.plate(YEL, 0.02, 0.008, 0.04, 0.368, { r: 0.004, th: 0.01, slot: 'p' });   // 목에 건 호루라기
  };
  OUTFIT.school = o => {
    const c = o.c, G = 0x8a90a0, R = 0xb8322a; start(o, NAVY, NAVY, G, WHT); c.hem = NAVY; c.shoe = 0x4a2e20; c.sole = 0x2c1b13; o.paint.shirt = [[[[1, -0.36, 0], -0.072], [[-1, -0.36, 0], -0.072]], (x, y, z) => z > 0 && Math.abs(x) < (y - 0.2) * 0.36 ? WHT : null];
    o.plate(R, 0.023, 0.115, 0, 0.35, { r: 0.012, th: 0.004 }); o.plate(R, 0.031, 0.023, 0, 0.478, { r: 0.012, th: 0.006 }); for (const y of [0.4, 0.34, 0.28]) o.plate(YEL, 0.023, 0.006, 0, y, { rz: 0.5, r: 0.004, th: 0.0065 });
    for (const y of [0.17, 0.1]) o.plate(GD, 0.013, 0.013, 0, y, { r: 0.013, th: 0.006, slot: 'p' }); o.plate(YEL, 0.03, 0.034, 0.125, 0.355, { r: 0.012, th: 0.005 }); o.plate(R, 0.017, 0.018, 0.125, 0.358, { rz: Q4, r: 0.004, th: 0.008 });
    for (const s of [-1, 1]) o.plate(dark(NAVY, 0.8), 0.052, 0.008, s * 0.12, 0.17, { r: 0.004, th: 0.004 }); o.paint.sleeve = bandsY([[-0.335, -0.315, WHT]]); o.paint.pants = bandsY([[-0.52, -0.42, WHT]]);
  };
  OUTFIT.explor = o => {
    start(o, KHA, KHA, 0x7a6a42, KHA2); belt(o, LE, GD); boots(o, LE2); o.cuff(KHA2, -0.23, -0.19, 0.01); for (const s of [-1, 1]) { o.plate(dark(KHA, 0.9), 0.056, 0.05, s * 0.115, 0.32, { r: 0.012, th: 0.008 }); o.plate(KHA2, 0.058, 0.016, s * 0.115, 0.362, { r: 0.008, th: 0.011 }); o.plate(LE, 0.01, 0.01, s * 0.115, 0.352, { r: 0.01, th: 0.015 }); }
    o.tor.v.push([o.T.band(0.46, 0.53, 0.018, { n: 2 }), RED]); o.plate(RED, 0.05, 0.045, 0, 0.44, { rz: Q4, r: 0.014, th: 0.01, t: 0.004 }); for (const y of [0.24, 0.17]) o.plate(LE, 0.01, 0.01, 0, y, { r: 0.01, th: 0.006 });
    o.plate(LE, 0.05, 0.045, -0.15, 0.06, { r: 0.016, th: 0.02, t: 0.012 }); o.plate(LE2, 0.052, 0.018, -0.15, 0.09, { r: 0.012, th: 0.024, t: 0.012 }); o.plate(GD, 0.03, 0.03, 0.15, 0.06, { r: 0.03, th: 0.012, t: 0.012, slot: 'p' }); o.plate(0xf7f2e4, 0.02, 0.02, 0.15, 0.06, { r: 0.02, th: 0.018, t: 0.012 }); o.plate(RED, 0.004, 0.016, 0.15, 0.064, { rz: -0.5, r: 0.003, th: 0.021, t: 0.012 });   // 허리에 찬 나침반
  };
  OUTFIT.leafs = o => {
    const c = o.c, C3 = [LEAF, LEAF2, LEAF3]; start(o, LEAF2, LEAF2, 0x8a6238, 0x8a6238); o.bareArm = true; o.bareLeg = true; o.hide.hem = true; c.shoe = 0x8a6238; c.sole = LE2; for (const face of [0, 2]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 + r % 2; i++) { const n = 4 + r % 2, x = (i - (n - 1) / 2) * 0.095; o.plate(C3[(i + r) % 3], 0.05, 0.062, x, 0.14 + r * 0.095, { face, rz: Math.PI + x * 1.2, r: 0.045, th: 0.007 + r * 0.004 }); }
    o.skirt(LEAF2, [[-0.12, o.TX + 0.035, o.TZ + 0.045, 0.115], ...o.hip()]);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 14; i++) { const a = (i + ring * 0.5) / 14 * TAU, sx = Math.sin(a), cz = Math.cos(a), k = 1 / Math.max(Math.abs(sx) / (o.TX + 0.035), Math.abs(cz) / (o.TZ + 0.05)), m = X(leafOf(0.05, 0.085), 1, -1, 1, 0, 0, 0, -0.22, 0, 0); X(m, 1, 1, 1, sx * k * 0.98, -0.1 + ring * 0.045, cz * k * 0.98, 0, a, 0); m.sink = m.soft = true; o.tor.v.push([swing(m, o.S), C3[(i + ring) % 3]]); }
    o.tor.v.push([o.T.band(0.045, 0.1, 0.014), 0x8a6238]); for (const s of [0.09, -0.02]) o.plate([0xff7fa8, 0xffd23c][s > 0 ? 0 : 1], 0.028, 0.028, s, 0.074, { r: 0.024, th: 0.01, t: 0.012 });
    for (const [z, a] of [[-0.05, 0.5], [0.05, -0.4], [0, 0.05]]) o.arm.v.push([soft(X(leafOf(0.05, 0.075, 0.009), 1, -1, 1, 0.085, o.P.dome - 0.035, z, a, HPI, 0)), C3[z > 0 ? 2 : z < 0 ? 0 : 1]]); o.cuff(0x8a6238, -0.29, -0.262, 0.008); o.leg.v.push([mv(rbox(o.P.leg[0] + 0.007, 0.014, o.P.leg[1] + 0.007, o.P.leg_r + 0.006, { s: 2, rb: 0.005, rt: 0.005 }), 0, -0.36, 0), LEAF]);
  };
  OUTFIT.eod = o => {
    const G = 0x5d6b4a, G2 = 0x46523a, L = o.P.leg; start(o, G, G, G, G2); o.c.shoe = 0x2a2c30; o.c.sole = 0x17181b; o.c.hand = 0x2f3238; belt(o, 0x2f3238, 0x9aa3b3);
    o.tor.v.push([o.T.band(0.47, 0.565, 0.034, { n: 2 }), G2]); o.plate(G2, 0.165, 0.09, 0, 0.36, { r: 0.03, th: 0.022 }); o.plate(G2, 0.15, 0.055, 0, 0.195, { r: 0.025, th: 0.018 }); o.plate(YEL, 0.1, 0.03, 0, 0.372, { r: 0.008, th: 0.027 }); for (const x of [-0.066, -0.022, 0.022, 0.066]) o.plate(INKC, 0.008, 0.032, x, 0.372, { rz: -0.5, r: 0.002, th: 0.029 });   // 노랑 검정 위험 띠
    o.plate(G2, 0.165, 0.13, 0, 0.32, { face: 2, r: 0.03, th: 0.018 }); o.arm.v.push([o.pauldron(0.05, 0.16), G2]); o.cuff(G2, -0.2, -0.12, 0.018); o.cuff(0x2f3238, -0.34, -0.27, 0.016); o.leg.v.push([mv(rbox(L[0] + 0.012, 0.07, L[1] + 0.02, o.P.leg_r + 0.012, { s: 2, rb: 0.02, rt: 0.02 }), 0, -0.2, 0.004), G2], [mv(rbox(L[0] + 0.012, 0.07, L[1] + 0.02, o.P.leg_r + 0.012, { s: 2, rb: 0.02, rt: 0.02 }), 0, -0.37, 0.004), G2]);
  };
  OUTFIT.bomb = o => {
    const O = 0xff8a3d; start(o, O, WHT, 0x3a4660, WHT); o.c.hem = 0xd96a22; o.c.shoe = 0x2a2c36; o.c.sole = WHT; o.paint.sleeve = bandsY([[-0.33, -0.27, O], [-0.12, 0.2, O]]);
    const D = (col, r, x, y, th, slot) => o.plate(col, r, r, x, y, { r, s: 5, th, slot }); D(BOMB, 0.095, -0.008, 0.285, 0.012); D(0xffffff, 0.02, -0.045, 0.325, 0.0145); o.plate(IRON, 0.026, 0.016, 0.052, 0.362, { rz: -0.7, r: 0.005, th: 0.0115 }); o.plate(ROPE, 0.0075, 0.03, 0.078, 0.39, { rz: -0.6, r: 0.006, th: 0.009 });
    for (const a of [0, 0.52, 1.05]) o.plate(0xff5a2a, 0.028, 0.028, 0.1, 0.42, { rz: a, r: 0.002, th: 0.006, slot: 'g' }); for (const a of [0.2, 0.98]) o.plate(0xffe14d, 0.015, 0.015, 0.1, 0.42, { rz: a, r: 0.002, th: 0.009, slot: 'g' }); for (const s of [-1, 1]) o.plate(0xffffff, 0.013, 0.017, -0.008 + s * 0.03, 0.275, { r: 0.012, th: 0.0145 });
    o.plate(INKC, 0.006, 0.009, -0.036, 0.273, { r: 0.006, th: 0.017 }); o.plate(INKC, 0.006, 0.009, 0.02, 0.273, { r: 0.006, th: 0.017 });
  };
  OUTFIT.captain = o => {
    const R = 0x7a2222, D = 0x2a2420; start(o, R, R, 0x3a3230, D); flap(o, R, 0.15, GD); belt(o, D, GDL); boots(o, D, -0.32, GD);
    for (const face of [0, 2]) { o.plate(STEEL, 0.155, 0.105, 0, 0.36, { face, r: 0.04, th: 0.014, slot: 'p' }); o.plate(GD, 0.165, 0.012, 0, 0.255, { face, r: 0.008, th: 0.016, slot: 'p' }); } o.plate(GD, 0.05, 0.055, 0, 0.375, { r: 0.018, th: 0.019, slot: 'p' }); for (const x of [-0.03, 0, 0.03]) o.plate(R, 0.009, 0.012, x, 0.4, { r: 0.002, th: 0.022 }); o.plate(R, 0.039, 0.02, 0, 0.372, { r: 0.002, th: 0.022 }); o.plate(GD, 0.01, 0.014, 0, 0.362, { r: 0.006, th: 0.025, slot: 'p' });   // 성벽 무늬
    o.arm.p.push([o.pauldron(0.042, 0.13), STEEL]); o.arm.p.push([mv(rbox(o.P.arm[0] + 0.034, 0.012, o.P.arm[1] + 0.024, o.P.arm_r + 0.012, { s: 2, rb: 0.004, rt: 0.004 }), 0.024, o.P.dome - 0.118, 0), GD]); o.cuff(STEEL, -0.32, -0.2, 0.011, 'p'); o.cuff(GD, -0.215, -0.193, 0.015, 'p');
    o.tor.v.push([o.T.band(0.478, 0.56, 0.032, { n: 2 }), 0xe8e0d0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) o.plate(0xf5efe2, 0.028, 0.026, s * (0.035 + i * 0.05), 0.478 + i * 0.006, { r: 0.024, th: 0.012, t: 0.014 });   // 털 깃
  };
  OUTFIT.ghide = o => {
    const S = 0xb5694c, S2 = 0x8a4a34, F = 0x4a3528, B = 0xf0e6cf; start(o, S, 0x5a4436, 0x4a3a2e, S2); belt(o, F, B); boots(o, F, -0.34, 0x7a5a44); flap(o, S, 0.11, S2);
    for (const face of [0, 2]) { o.plate(S2, 0.004, 0.18, 0.04, 0.3, { face, rz: 0.12, r: 0.003, th: 0.004 }); for (let i = 0; i < 6; i++) o.plate(0xe8d0a0, 0.026, 0.005, 0.022 + i * 0.007, 0.15 + i * 0.056, { face, rz: i % 2 ? 0.4 : -0.3, r: 0.004, th: 0.007 }); }
    o.tor.v.push([o.T.band(0.458, 0.478, 0.012), F]); for (let i = -3; i <= 3; i++) o.plate(B, 0.014, 0.034 - Math.abs(i) * 0.004, i * 0.045, 0.425 + Math.abs(i) * 0.008, { r: 0.011, th: 0.011 });   // 거인 이빨 목걸이
    o.arm.v.push([o.pauldron(0.045, 0.12), F]); for (let i = 0; i < 7; i++) o.arm.v.push([soft(X(cone(0.034, 0.1, 6), 1, -1, 1, 0.055 + 0.03 * Math.cos(i), o.P.dome - 0.115, -0.09 + i * 0.03, 0, 0, 0.25)), i % 2 ? 0x5f4635 : F]); for (const [z, h] of [[-0.05, 0.1], [0.045, 0.12]]) o.arm.v.push([soft(X(cone(0.032, h, 8), 1, 1, 1, 0.085, 0.085, z, 0, 0, -0.7)), B]); o.cuff(S, -0.32, -0.2, 0.01); o.cuff(F, -0.212, -0.19, 0.016);
  };

  // ───────── 등에 메는 것 ─────────
  const sash = (c, sd, col = LE2, w = 0.042) => { for (const s of [1, -1]) c.add(c.soft(strapOn(c, sd * 0.175, 0.515, -sd * 0.215, 0.12, w, s, 0.017)), col); };
  const straps = (c, col, w = 0.036) => { for (const s of [-1, 1]) for (const k of [1, -1]) c.add(c.soft(strapOn(c, s * 0.14, 0.53, s * 0.17, 0.12, w, k, 0.012)), col); };
  const zAt = (c, y, d) => (c.cur && y + 0.1 > c.cur.y0 ? Math.min(c.cur.z, c.zs(y)) : c.zs(y)) - d;
  const diag = (c, a, cy, d, cx = 0) => { const z = zAt(c, cy, d); return m => c.soft(X(m, 1, 1, 1, cx, cy, z, 0, 0, -a)); };
  BACK.schbag = c => {
    const R = 0xd8392e, R2 = 0xb52b24, hx = 0.165, y0 = 0.09, y1 = 0.45, zb = c.depth(y0, y1, hx, 0.15) + 0.012; straps(c, R2);
    c.add(c.block(hx, y0, y1, zb, 0.035), R); c.add(mv(rbox(hx + 0.006, 0.135, 0.012, 0.011, { s: 2 }), 0, y1 - 0.135, zb - 0.006), R2); c.add(c.block(hx + 0.007, y1 - 0.045, y1 + 0.01, zb - 0.014, 0.03), R2);   // 뚜껑
    c.add(mv(rbox(hx - 0.02, 0.009, 0.006, 0.005, { s: 1 }), 0, y1 - 0.23, zb - 0.017), 0xffe9a8); c.shiny(mv(rbox(0.032, 0.024, 0.01, 0.008, { s: 1 }), 0, y0 + 0.075, zb - 0.014), GD); c.add(mv(rbox(0.12, 0.05, 0.01, 0.01, { s: 1 }), 0, y0 + 0.062, zb - 0.002), R2);
    for (let i = 0; i < 5; i++) c.add(X(ball(1, 7, 4), 0.022, 0.022, 0.008, Math.sin(i * TAU / 5) * 0.026, y1 - 0.12 + Math.cos(i * TAU / 5) * 0.026, zb - 0.02), 0xffffff); c.add(X(ball(1, 7, 4), 0.017, 0.017, 0.01, 0, y1 - 0.12, zb - 0.024), YEL);
    c.add(c.soft(mv(rbox(0.045, 0.012, 0.014, 0.01, { s: 1 }), 0, y1 + 0.02, zb + 0.06)), R2); c.add(mv(cyl(0.022, 0.13, 8), hx + 0.008, y0 + 0.16, (ZI + zb) / 2), 0x3fa7ff); c.add(mv(cyl(0.024, 0.03, 8), hx + 0.008, y0 + 0.235, (ZI + zb) / 2), 0xffffff);
  };
  const ZI = -0.12;
  BACK.pencil = c => {
    const p = diag(c, -0.72, 0.29, 0.05); sash(c, -1, 0x3a7bd0); c.add(p(facet(mv(cyl(0.052, 0.5, 6), 0, 0, 0))), YEL); for (const s of [0.5, 2.5, 4.5]) c.add(p(X(rbox(0.012, 0.248, 0.004, 0.003, { s: 1 }), 1, 1, 1, Math.sin(s * PI / 3) * 0.045, 0, Math.cos(s * PI / 3) * 0.045, 0, s * PI / 3, 0)), 0xe8a820);
    c.add(p(mv(cone(0.052, 0.13, 6), 0, 0.315, 0)), WD); c.add(p(mv(cone(0.021, 0.055, 6), 0, 0.356, 0)), 0x3a3c48); c.shiny(p(mv(cyl(0.055, 0.05, 12), 0, -0.27, 0)), 0xc9d0da); c.add(p(mv(rev([[0.05, -0.05], [0.052, -0.03], [0.052, 0.03]], 12, { capB: true }), 0, -0.325, 0)), 0xff8fa8);
  };
  BACK.macaw = c => {
    const y0 = 0.24, y1 = 0.45, zb = c.depth(y0, y1, 0.09, 0.07), zr = zb + 0.012; straps(c, 0x8a2a24, 0.03); c.add(c.soft(mv(X(ball(1, 12, 8), 0.1, 0.12, 0.05), 0, 0.35, zb + 0.03)), RED);
    c.kids.push((f, pv) => {
      f.wings = []; f.wingT = 0;
      for (const sx of [-1, 1]) {
        const G = new T.Group(), W = bake('macaw', () => { const L = [], fe = (a, len, w, z, col) => L.push([X(feather(w, len), 1, 1, 1, 0.03, 0, z, 0, 0, -a), col]);
          for (let i = 0; i < 8; i++) fe(0.72 + i * 0.2, 0.66 - Math.abs(i - 1.5) * 0.045, 0.045, -i * 0.002, i % 2 ? 0x2a5fc0 : 0x2f78dc); for (let i = 0; i < 7; i++) fe(0.78 + i * 0.22, 0.46 - Math.abs(i - 1.5) * 0.03, 0.046, 0.012 - i * 0.001, i % 2 ? 0xffc93c : 0xffd95f); for (let i = 0; i < 6; i++) fe(0.84 + i * 0.24, 0.3 - Math.abs(i - 1.5) * 0.02, 0.05, 0.024, i % 2 ? 0xd8342c : 0xe8483a); L.push([mv(X(ball(1, 10, 6), 0.09, 0.075, 0.034), 0.05, 0.01, 0.012), RED]); return [...L, ...L.slice(8).map(([m, col]) => [X(T.copy(m), 1, 1, -1), col])]; });
        W.scale.x = sx; G.add(W); G.position.set(sx * 0.055, 0.38, zr - 0.01); G.rotation.y = G.userData.base = sx * 0.5; G.userData.sx = sx * 0.9; pv.add(G); f.wings.push(G);
      }
    });
  };
  BACK.monk = c => {
    const B = 0x8a5a3a, S = 0xf2cfa4, y0 = 0.14, y1 = 0.36, zb = c.depth(y0, 0.5, 0.1, 0.17, { min: 0.12 }), zc = zb + 0.085, hy = 0.435, hz = zb + 0.05, p = (m, x, y, z) => c.soft(mv(m, x, y, z));
    c.add(p(X(ball(1, 14, 9), 0.095, 0.115, 0.085), 0, (y0 + y1) / 2, zc), B); for (const s of [-1, 1]) { c.add(c.soft(sweep([[s * 0.07, 0.31, zc + 0.01, 0.03], [s * 0.14, 0.36, zc + 0.04, 0.027], [s * 0.19, 0.42, c.zs(0.42) + 0.04, 0.025]], 8)), B); c.add(c.soft(sweep([[s * 0.06, 0.18, zc, 0.034], [s * 0.14, 0.16, zc + 0.03, 0.03], [s * 0.185, 0.19, c.zs(0.19) + 0.03, 0.026]], 8)), B); c.add(p(ball(0.03, 9, 6), s * 0.19, 0.43, c.zs(0.43) + 0.03), S); c.add(p(ball(0.032, 9, 6), s * 0.187, 0.195, c.zs(0.19) + 0.02), S); }
    c.add(p(X(ball(1, 16, 11), 0.122, 0.108, 0.1), 0, hy, hz), B); for (const s of [-1, 1]) { c.add(p(X(ball(1, 12, 7), 0.045, 0.045, 0.022), s * 0.128, hy + 0.005, hz), B); c.add(p(X(ball(1, 10, 6), 0.03, 0.03, 0.016), s * 0.13, hy + 0.005, hz - 0.012), 0xf5b8a0); c.add(p(X(ball(1, 12, 8), 0.05, 0.052, 0.03), s * 0.037, hy + 0.014, hz - 0.076), S); c.add(p(X(ball(1, 9, 6), 0.0165, 0.02, 0.01), s * 0.042, hy + 0.014, hz - 0.104), INKC); c.add(p(ball(0.006, 6, 4), s * 0.042 - 0.005, hy + 0.022, hz - 0.113), 0xffffff); }
    c.add(p(X(ball(1, 12, 8), 0.065, 0.042, 0.04), 0, hy - 0.034, hz - 0.072), S); c.add(p(X(ball(1, 7, 5), 0.013, 0.009, 0.008), 0, hy - 0.018, hz - 0.111), 0x5a3626); c.add(c.soft(sweep([[-0.02, hy - 0.042, hz - 0.109, 0.004], [0, hy - 0.05, hz - 0.112, 0.004], [0.02, hy - 0.042, hz - 0.109, 0.004]], 5)), 0x5a3626);
    c.add(c.soft(sweep([[0, 0.15, zb + 0.04, 0.02], [0.06, 0.09, zb - 0.04, 0.018], [0.14, 0.09, zb - 0.08, 0.017], [0.19, 0.16, zb - 0.09, 0.016], [0.16, 0.22, zb - 0.09, 0.014]], 8)), B);
  };
  BACK.dynam = c => {
    const r = 0.056, y0 = 0.1, y1 = 0.43, zb = c.depth(y0, y1, 0.165, 0.13, { min: 0.1 }), z = zb + r, y = (y0 + y1) / 2; straps(c, 0x2f3238); c.add(c.block(0.13, y0 + 0.04, y1 - 0.04, zb + 0.05, 0.02), 0x2f3238);
    for (const x of [-0.112, 0, 0.112]) { c.add(mv(rev([[r * 0.9, y0], [r, y0 + 0.01], [r, y1 - 0.01], [r * 0.9, y1]], 14, { capB: true, capT: true }), x, 0, z), x ? 0xd8392e : 0xe4493c); c.add(c.soft(mv(cyl(0.02, 0.012, 9), x, y1 + 0.005, z)), 0xf2dcb0); c.add(c.soft(sweep([[x, y1, z, 0.008], [x * 0.7, y1 + 0.05, z - 0.02, 0.008], [x * 0.2, y1 + 0.06, z - 0.05, 0.008]], 6)), ROPE); }
    for (const v of [0.08, 0.25]) c.add(mv(rbox(0.172, 0.018, r + 0.006, r, { s: 3, rb: 0.005, rt: 0.005 }), 0, y0 + v, z), 0x2f3238);
    c.add(mv(rbox(0.078, 0.052, 0.02, 0.012, { s: 2 }), 0, y, zb - 0.012), 0x3a3f4c); c.add(mv(rbox(0.06, 0.03, 0.004, 0.004, { s: 1 }), 0, y + 0.008, zb - 0.032), 0x14151a);
    const seg = (x, S) => { for (const k of S) { const [dx, dy, v] = [[0, 0.018, 0], [0.01, 0.009, 1], [0.01, -0.009, 1], [0, -0.018, 0], [-0.01, -0.009, 1], [-0.01, 0.009, 1], [0, 0, 0]][k]; c.glow(mv(rbox(v ? 0.0022 : 0.008, v ? 0.007 : 0.0022, 0.002, 0.001, { s: 1 }), -(x + dx), y + 0.008 + dy, zb - 0.037), 0xff4a36); } };
    seg(-0.043, [0, 1, 2, 3, 4, 5]); seg(-0.016, [0, 5, 6, 2, 3]); seg(0.016, [0, 1, 2, 3, 4, 5]); seg(0.043, [0, 1, 6, 2, 3]); for (const v of [0.004, -0.008]) c.glow(mv(ball(0.003, 5, 4), 0, y + 0.012 + v, zb - 0.037), 0xff4a36);
    for (const [s, col] of [[-1, 0x3fa7ff], [1, YEL]]) c.add(c.soft(sweep([[s * 0.07, y + 0.03, zb - 0.012, 0.006], [s * 0.12, y + 0.08, zb - 0.02, 0.006], [s * 0.112, y1 - 0.01, zb + 0.015, 0.006]], 5)), col); spark(c.kids, [0, y1 + 0.055, z - 0.055], 0.3);
  };
  BACK.bomb = c => {
    const R = 0.17, y = 0.27, zb = c.depth(y - R, y + R, R, 0.29, { min: 0.2 }), z = zb + R; straps(c, 0x5a4634); c.shiny(mv(ball(R, 22, 14), 0, y, z), BOMB); c.add(c.soft(X(ball(1, 10, 6), 0.036, 0.022, 0.008, 0.075, y + 0.085, z - R * 0.755, -0.55, 0.5, 0.5)), 0xeef2ff);
    const u = m => c.soft(X(m, 1, 1, 1, 0, y, z, -0.75, 0, 0)); c.shiny(u(mv(rev([[0.056, 0], [0.056, 0.04], [0.047, 0.047]], 14, { capT: true }), 0, R - 0.012, 0)), IRON); c.add(c.soft(sweep([[0, y + 0.145, z - 0.135, 0.015], [0.01, y + 0.175, z - 0.17, 0.014], [0.045, y + 0.19, z - 0.2, 0.013], [0.085, y + 0.175, z - 0.21, 0.012]], 7)), ROPE); spark(c.kids, [0.092, y + 0.165, z - 0.212], 0.42);
    for (const s of [-1, 1]) { c.add(c.soft(X(ball(1, 12, 8), 0.03, 0.038, 0.012, s * 0.055, y + 0.01, z - R * 0.94, 0.05, s * 0.33, 0)), 0xffffff); c.add(c.soft(X(ball(1, 9, 6), 0.015, 0.022, 0.008, s * 0.052, y + 0.006, z - R * 0.99 - 0.006, 0, s * 0.3, 0)), INKC); c.add(c.soft(X(rbox(0.032, 0.008, 0.008, 0.006, { s: 1 }), 1, 1, 1, s * 0.056, y + 0.056, z - R * 0.93, 0, s * 0.33, s * 0.35)), INKC); }   // 화난 눈
  };
  BACK.cannon = c => {
    const p = diag(c, 0.72, 0.29, 0.1), BZ = 0x8f6a35, BZ2 = 0xc4974e; sash(c, 1, LE2, 0.05);
    c.shiny(p(rev([[0.03, -0.3], [0.075, -0.27], [0.092, -0.22], [0.09, -0.05], [0.076, 0.14], [0.072, 0.25], [0.094, 0.28], [0.096, 0.33], [0.066, 0.335]], 18, { capB: true })), BZ); c.add(p(mv(cyl(0.067, 0.012, 16), 0, 0.324, 0)), INKC);
    for (const [y, r] of [[-0.2, 0.098], [-0.03, 0.094], [0.15, 0.082]]) c.shiny(p(mv(rev([[r - 0.006, -0.018], [r, -0.012], [r, 0.012], [r - 0.006, 0.018]], 18), 0, y, 0)), BZ2); c.shiny(p(mv(ball(0.036, 10, 7), 0, -0.325, 0)), BZ2); c.add(p(mv(cyl(0.02, 0.24, 10), 0, 0, 0)), LE2);
    c.add(p(sweep([[0, -0.2, -0.09, 0.009], [0.01, -0.205, -0.13, 0.009], [0.04, -0.22, -0.15, 0.008]], 6)), ROPE); for (const s of [-1, 1]) c.shiny(p(X(cyl(0.024, 0.04, 10), 1, 1, 1, s * 0.095, -0.02, 0, 0, 0, HPI)), BZ2);
  };
  BACK.trumpet = c => {
    const I = 0xeee2c4, I2 = 0xc9b48a, p = diag(c, -0.6, 0.3, 0.075); sash(c, -1, 0x8a2f26, 0.034); const P = [[-0.02, -0.33, 0.018], [-0.075, -0.22, 0.027], [-0.095, -0.08, 0.038], [-0.07, 0.07, 0.052], [0.005, 0.2, 0.068], [0.1, 0.28, 0.084]];
    c.add(p(sweep(P.map(([x, y, r]) => [x, y, 0, r]), 14, { cap: 0.1 })), I); const ring = (i, k) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], q = P[i]; c.shiny(p(X(rev([[q[2] + 0.002, -0.017], [q[2] + 0.009 * k, 0], [q[2] + 0.002, 0.017]], 16), 1, 1, 1, q[0], q[1], 0, 0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1]))), GD); }; ring(1, 1); ring(2, 1); ring(4, 1);
    c.shiny(p(X(rev([[0.082, -0.02], [0.1, 0.03], [0.104, 0.034], [0.07, 0.02]], 18), 1, 1, 1, 0.115, 0.29, 0, 0, 0, -0.85)), GD); c.add(p(X(cyl(0.078, 0.008, 16), 1, 1, 1, 0.135, 0.308, 0, 0, 0, -0.85)), 0x4a3a28); c.shiny(p(mv(rev([[0.024, -0.02], [0.018, 0.02]], 10, { capB: true }), -0.012, -0.35, 0)), GD);
    c.add(p(sweep([[-0.075, -0.22, -0.03, 0.007], [-0.16, -0.05, -0.04, 0.007], [-0.12, 0.13, -0.04, 0.007], [0.005, 0.2, -0.066, 0.007]], 5)), 0x8a2f26); c.add(p(X(leafOf(0.03, 0.055), 1, -1, 1, -0.165, -0.1, -0.045)), 0xb8352c);
  };

  // ───────── 머리 ─────────
  const lock = (h, P, n = 7, col) => h.add(sweep(P, n, { cap: 0.5 }), col), B0 = h => h.H.B;
  HAIR.bedhair = h => {   // 까치집: 자다 일어나 사방으로 뻗친 머리
    h.cap((d, q) => LN.shag(d) + (d > 66 ? (q.i % 2 ? 0.02 : -0.02) : 0)); h.bangs('messy'); if (h.cov) return; const y = h.yt - 0.03;
    for (const [x, z, dx, dy, dz] of [[0, 0.02, 0.03, 0.2, -0.05], [-0.1, 0.08, -0.12, 0.13, 0.03], [0.12, 0.06, 0.15, 0.1, 0.02], [-0.13, -0.08, -0.14, 0.12, -0.06], [0.1, -0.1, 0.09, 0.16, -0.1], [0, -0.16, -0.05, 0.11, -0.14]]) lock(h, [[x, y - 0.02, z, 0.07, 0.055], [x + dx * 0.4, y + dy * 0.55, z + dz * 0.4, 0.05, 0.038], [x + dx, y + dy, z + dz, 0.012, 0.01]]);
    for (const s of [-1, 1]) lock(h, [[s * 0.25, 0.05, -0.08, 0.05, 0.06], [s * 0.32, 0.08, -0.11, 0.035, 0.04], [s * 0.37, 0.14, -0.13, 0.01, 0.01]]); h.top = h.yt + 0.14; h.bumps = [[0, 0], [-0.13, 0.08], [0.15, 0.06], [-0.18, -0.1], [0.14, -0.14]].map(([x, z]) => ({ x, y: h.yt, z, r: 0.075 }));
  };
  const tieP = h => [(h.H.A + h.G) * 0.9, h.cov ? -0.04 : 0.1, -(h.H.C + h.G) * 0.62];
  HAIR.pompom = h => {   // 방울 머리끈으로 묶은 양갈래
    h.cap(LN.tied); h.bangs('blunt'); if (h.cov >= 2) return; const [x, y, z] = tieP(h); for (const s of [-1, 1]) { for (const [k, col] of [[0.034, 0xffd23c], [-0.034, 0xff6a9a]]) h.p.push([mv(ball(0.037, 11, 7), s * (x + 0.045), y + k, z + 0.055), col]); h.add(mv(X(ball(1, 12, 8), 0.095, 0.1, 0.095), s * (x + 0.085), y - 0.035, z - 0.045)); lock(h, [[s * (x + 0.1), y - 0.07, z - 0.05, 0.07], [s * (x + 0.115), y - 0.15, z - 0.055, 0.048], [s * (x + 0.1), y - 0.21, z - 0.05, 0.012]], 9); }
  };
  HAIR.dread = h => {   // 구슬을 꿴 굵은 가닥 머리
    h.cap(LN.tied); const BD = [0xff7a2a, 0x3fc6b0, 0xffd23c, 0xe2483c]; h.bangs('swept'); const n = h.cov === 2 ? 0 : 9; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, a = PI + u * 1.75, x = Math.sin(a) * (h.H.A + 0.028), z = Math.cos(a) * (h.H.C + 0.035), y = 0.06, e = -0.2 - (i % 2) * 0.03, k = Math.abs(u) > 0.7 ? 0.01 : 0.03; lock(h, [[x * 0.95, y + 0.05, z * 0.95, 0.034], [x * 1.03, y - 0.06, z * 1.04, 0.036], [x * 1.04, -0.13, z * 1.05 - k, 0.034], [x * 1.03, e, z * 1.05 - k, 0.028]], 7); h.add(mv(X(ball(1, 9, 6), 0.04, 0.026, 0.04), x * 1.04, -0.12 - (i % 3) * 0.03, z * 1.05 - k), BD[i % 4]); }
    if (h.cov) return; for (let i = 0; i < 6; i++) { const x = -0.18 + i * 0.072; lock(h, [[x, 0.17, 0.2, 0.034, 0.02], [x, B0(h) + 0.035, 0.08, 0.038, 0.028], [x, B0(h) + 0.035, -0.1, 0.038, 0.028], [x, 0.12, -0.245, 0.034, 0.024]], 7); }
  };
  HAIR.vine = h => {   // 잎과 꽃이 돋은 덩굴 머리(색이 정해져 있어요)
    h.col = 0x4f9440; const L = [LEAF3, LEAF, 0x6fb84e]; h.cap((d, q) => LN.long(d) + (d > 66 && d < 128 ? (q.i % 2 ? 0.014 : -0.014) : 0)); h.bangs('messy'); h.curtain(-0.5, { tips: 5, wave: 1 }); h.locks(-0.42, { wave: 1 });
    const zb = h.zb, lf = (x, y, z, ry, rz, k, i, hang) => (hang ? h.hangAdd : h.add)(soft(X(leafOf(0.036 * k, 0.055 * k), 1, 1, 1, x, y, z, 0, ry, rz)), L[i % 3]); for (let i = 0; i < 9; i++) lf(-0.16 + (i % 3) * 0.16 + (i > 5 ? 0.03 : 0), -0.3 - Math.floor(i / 3) * 0.075, zb - 0.02, PI, i % 2 ? 2.6 : -2.5, 1, i, true);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) lf(s * (h.W - 0.055), -0.28 - i * 0.05, 0.212, 0, i % 2 ? 2.7 : -2.7, 0.75, i, true); if (h.cov) return;
    const H = h.H; for (let i = 0; i < 14; i++) { const d = i / 14 * 360, q = T.rrect(H.A + 0.03, H.C + 0.03, H.r + 0.03, d), y = 0.185 + (i % 2) * 0.035; h.add(X(leafOf(0.042, 0.064), 1, 1, 1, q[0], y, q[1], -0.35, Math.atan2(q[2], q[3]), i % 2 ? 0.8 : -0.8), L[i % 3]); }
    for (const [d, col] of [[-32, 0xff7fb0], [24, 0xffffff], [75, 0xffd23c], [-85, 0xffffff], [150, 0xff7fb0], [-150, 0xffd23c]]) { const q = T.rrect(H.A + 0.05, H.C + 0.05, H.r + 0.05, d), a = Math.atan2(q[2], q[3]); for (let k = 0; k < 5; k++) { const w = k * TAU / 5; h.add(X(ball(1, 8, 5), 0.026, 0.026, 0.011, q[0] + Math.cos(a) * Math.sin(w) * 0.03, 0.2 + Math.cos(w) * 0.03, q[1] - Math.sin(a) * Math.sin(w) * 0.03, 0, a, 0), col); } h.add(X(ball(1, 7, 5), 0.017, 0.017, 0.016, q[0] + q[2] * 0.006, 0.2, q[1] + q[3] * 0.006), col === 0xffd23c ? 0xff8a3d : 0xffc93c); }
  };
  HAIR.blast = h => {   // 폭발에 뒤로 뻗친 머리
    h.cap(LN.shag); h.bangs('spike'); const R = []; for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 34 * 1.35, a = i * 2.39996, r = Math.sqrt(1 - y * y); R.push([Math.sin(a) * r, y, Math.cos(a) * r]); }
    for (const [x, y, z] of R) { if (h.cov === 2 || (h.cov && y > -0.2) || (z > 0.3 && y < 0.62) || (h.tops && y > 0.75)) continue; const l = y > 0.3 ? 0.2 : 0.15, a = [x * 0.21, y * 0.17 + 0.03, z * 0.19], w = 0.075; lock(h, [[...a, w], [a[0] + x * l * 0.6, a[1] + y * l * 0.6, a[2] + z * l * 0.6, w * 0.72], [a[0] + x * l * 1.25, a[1] + y * l * 1.25, a[2] + z * l * 1.25, 0.012]], 7, y > 0.78 ? 0x55423a : undefined); }
    if (h.cov) return; h.top = h.yt + 0.17; h.bumps = R.filter(q => q[1] > 0.6).map(([x, , z]) => ({ x: x * 0.28, y: h.yt, z: z * 0.26, r: 0.08 }));
    h.kids.push(f => { const G = [0, 1, 2].map(i => { const g = new T.Group(); f.hc.add(g); g.add(bake('smoke', () => [[ball(0.05, 9, 6), 0x8a8c94], [mv(ball(0.036, 8, 5), 0.045, 0.01, 0), 0x9a9ca4], [mv(ball(0.034, 8, 5), -0.035, 0.025, 0.02), 0x7c7e86]])); return g; }); T.K.addAnim(f, t => G.forEach((g, i) => { const u = (t * 0.4 + i / 3) % 1; g.position.set(0.05 * Math.sin(i * 2.4 + u * 3), h.yt + 0.2 + u * 0.32, -0.04); g.scale.setScalar(Math.max(0.001, Math.sin(u * PI) * 1.1)); })); });
  };
  HAIR.fuse = h => {   // 정수리에서 심지가 타는 머리
    h.cap(LN.tied, { G: 0.02, GT: 0.034 }); h.bangs('swept'); if (h.cov) return; const y = h.yt - 0.01; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; lock(h, [[Math.sin(a) * 0.17, y - 0.02, Math.cos(a) * 0.16, 0.055, 0.02], [Math.sin(a) * 0.08, y + 0.03, Math.cos(a) * 0.08, 0.042, 0.024], [0, y + 0.07, 0, 0.03, 0.03]], 7); } h.p.push([mv(cyl(0.046, 0.036, 14), 0, y + 0.08, 0), IRON]);
    const P = []; for (let i = 0; i <= 9; i++) { const u = i / 9; P.push([0.1 * Math.sin(u * 3.6) * u + (i % 2 ? 0.006 : -0.006), y + 0.09 + u * 0.24, -0.06 * u, i % 2 ? 0.024 : 0.03]); } lock(h, P, 9); const e = P[9]; h.kids.push(f => { const K = []; spark(K, [e[0], e[1] + 0.02, e[2]], 0.6, true); K[0](f); T.K.addTwinks(f, f.hc, [[e[0] + 0.08, e[1] + 0.1, 0.02], [e[0] - 0.09, e[1] + 0.05, 0], [e[0], e[1] + 0.18, -0.05]], T.K.TWK, 0.8); }); h.top = y + 0.42; h.bumps = [{ x: 0, y: y + 0.1, z: 0, r: 0.12 }];
  };
  HAIR.wild = h => {   // 거인 같은 산발 머리
    h.cap((d, q) => LN.long(d) + (d > 60 ? (q.i % 2 ? 0.022 : -0.022) : 0)); h.bangs('messy'); h.curtain(-0.45, { tips: 6, wave: 1 }); for (const s of [-1, 1]) for (const [y, z, l] of [[0.06, -0.02, 0.1], [-0.04, -0.1, 0.12], [-0.13, -0.04, 0.09]]) lock(h, [[s * 0.25, y + 0.03, z, 0.055, 0.07], [s * (0.27 + l * 0.6), y - 0.01, z - 0.03, 0.04, 0.05], [s * (0.27 + l * 1.15), y - 0.07, z - 0.05, 0.01, 0.012]]);
    if (h.cov) return; for (const [x, z, dx, dz] of [[-0.12, 0.12, -0.1, 0.06], [0.1, 0.13, 0.1, 0.05], [0, 0, 0.03, -0.1], [-0.15, -0.08, -0.14, -0.08], [0.15, -0.08, 0.14, -0.07], [0, -0.17, -0.02, -0.15]]) lock(h, [[x, h.yt - 0.05, z, 0.1, 0.08], [x + dx * 0.55, h.yt + 0.045, z + dz * 0.55, 0.065, 0.05], [x + dx * 1.25, h.yt + 0.05, z + dz * 1.2, 0.014, 0.012]], 8); h.top = h.yt + 0.08; h.bumps = [[-0.14, 0.12], [0.13, 0.12], [0, -0.03], [-0.18, -0.1], [0.18, -0.1]].map(([x, z]) => ({ x, y: h.yt - 0.02, z, r: 0.09, lift: true }));
  };
  HAIR.vbraid = h => {   // 옆을 밀고 가운데를 굵게 땋아 넘긴 전사 머리
    h.slim = true; h.cap(LN.short, { G: 0.012, GT: 0.015, ti: -0.012 }); h.v[h.v.length - 1][1] = 'I'; h.ctail = 2; const B = B0(h); if (!h.cov) { const zt = h.H.C + 0.012, Q = [[0.17, zt - 0.02, 1.15], [B - 0.03, zt - 0.045, 0.8]]; for (let i = 0; i < 6; i++) Q.push([B + 0.022, 0.15 - i * 0.062, 0.1 - i * 0.05]); Q.push([B - 0.025, -zt + 0.035, -0.8], [0.15, -zt, -1.35], [0.09, -zt - 0.008, -1.5]);
      Q.forEach(([y, z, a], i) => { const m = X(X(ball(1, 12, 8), 0.095, 0.05, 0.05, i % 2 ? 0.02 : -0.02, 0, 0, 0, i % 2 ? 0.55 : -0.55, 0), 1, 1, 1, 0, y, z, a, 0, 0); h.add(m); }); h.top = B + 0.09; h.bumps = [-0.15, 0, 0.15].map(z => ({ x: 0, y: B + 0.02, z, r: 0.09, lift: true })); }
    if (h.cov === 2) return; const y0 = h.cov ? -0.05 : 0.03, z = h.zb; const Q = []; for (let i = 0; i <= 7; i++) Q.push([i % 2 ? 0.012 : -0.012, y0 - i * 0.055, z - 0.02 - Math.min(i, 3) * 0.012, i % 2 ? 0.055 : 0.072, i % 2 ? 0.046 : 0.058]); lock(h, Q, 9); const ye = y0 - 0.41; for (const [y, k] of [[y0 - 0.14, 0.073], [ye, 0.052]]) h.p.push([mv(rev([[k, -0.02], [k + 0.006, 0], [k, 0.02]], 14), 0, y, z - 0.056), GD]); lock(h, [[0, ye - 0.01, z - 0.056, 0.042], [0, ye - 0.09, z - 0.056, 0.012]], 7);
  };

  // ───────── 얼굴 ─────────
  const brow = (g, k = 1, w = 0.017, col = g.INK) => { g.x.strokeStyle = col; g.both(s => g.line(w, s * 0.152, 0.034 + 0.005 * k, s * 0.058, 0.036 - 0.0105 * k)); g.x.strokeStyle = g.INK; };
  const flat = (g, w = 0.034, y = -0.13) => g.line(g.F.mt * 0.95, -w, y, w, y);
  FACE.doodle = g => {   // 색연필 낙서
    const x = g.x; g.eyes(); g.smile(); x.strokeStyle = '#3a6fd8'; g.arc(0.009, -0.105, -0.03, 0.062, 0, TAU); g.arc(0.009, 0.105, -0.03, 0.062, 0, TAU); g.line(0.009, -0.043, -0.03, 0.043, -0.03); x.strokeStyle = '#e2483c'; g.both(s => { for (const k of [0, 1, 2]) g.line(0.007, s * 0.17, -0.105 - k * 0.016, s * 0.225, -0.1 - k * 0.022); });
    x.strokeStyle = '#3a9a4a'; g.arc(0.008, -0.03, -0.098, 0.022, -0.4, PI + 0.2); g.arc(0.008, 0.03, -0.098, 0.022, -0.2, PI + 0.4); const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.014 : 0.034, a = HPI + i * PI / 5; p.push(0.17 + Math.cos(a) * r, 0.085 + Math.sin(a) * r); } x.strokeStyle = '#f0a020'; g.poly('#ffe14d', p, 0.006); x.strokeStyle = g.INK;
  };
  FACE.swirl = g => {   // 뱅글뱅글 안경
    const x = g.x; g.both(s => { g.ell(s * 0.108, -0.03, 0.078, 0.074, '#ffffff'); x.strokeStyle = '#5a7ab8'; x.lineWidth = 0.0085; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.6, r = 0.004 + i / 60 * 0.058; x[i ? 'lineTo' : 'moveTo'](s * 0.108 + Math.cos(a) * r, -0.03 + Math.sin(a) * r); } x.stroke(); x.strokeStyle = g.INK; x.lineWidth = 0.014; x.beginPath(); x.ellipse(s * 0.108, -0.03, 0.078, 0.074, 0, 0, TAU); x.stroke(); g.line(0.012, s * 0.186, -0.024, s * 0.262, -0.012); }); g.line(0.012, -0.03, -0.024, 0.03, -0.024); g.smile(0.032, -0.142);
  };
  FACE.camo = g => {   // 정글 위장 물감
    const B = (a, b, rx, ry, c, r) => g.ell(a, b, rx, ry, c, r); for (const [a, b, rx, ry, c, r] of [[-0.19, 0.06, 0.09, 0.034, '#5d7a3a', 0.35], [0.1, 0.11, 0.11, 0.03, '#5d7a3a', -0.2], [0.2, -0.03, 0.075, 0.032, '#3f4a2c', 0.4], [-0.09, -0.1, 0.1, 0.028, '#5d7a3a', 0.15], [0.12, -0.13, 0.095, 0.03, '#7a6238', -0.25], [-0.2, -0.17, 0.09, 0.034, '#3f4a2c', -0.2], [0.03, -0.215, 0.1, 0.026, '#5d7a3a', 0.1], [-0.04, 0.045, 0.07, 0.022, '#7a6238', -0.2]]) B(a, b, rx, ry, c, r); g.eyes(); brow(g, 1.6); flat(g);
  };
  const slit = (g, a, b) => { const x = g.x; g.both(s => { x.save(); x.translate(s * 0.108, -0.03); x.rotate(s * 0.2); const q = x.createRadialGradient(0, 0, 0.004, 0, 0, 0.058); q.addColorStop(0, b); q.addColorStop(1, a); x.fillStyle = q; x.beginPath(); x.moveTo(-0.066, 0); x.quadraticCurveTo(0, 0.072, 0.066, 0); x.quadraticCurveTo(0, -0.06, -0.066, 0); x.fill(); x.lineWidth = 0.012; x.strokeStyle = g.INK; x.stroke(); g.ell(0, 0.004, 0.009, 0.034, g.INK); g.ell(0.016, 0.016, 0.007, 0.008, '#fff'); x.restore(); }); };
  FACE.snake = g => { slit(g, '#3f8f2a', '#e6ff5a'); const x = g.x; g.both(s => { for (const [a, b] of [[0.2, -0.09], [0.225, -0.06], [0.178, -0.115], [0.215, -0.125]]) g.poly('rgba(74,140,52,.75)', [s * a, b + 0.014, s * a + 0.013, b, s * a, b - 0.014, s * a - 0.013, b]); }); flat(g, 0.045); g.both(s => g.poly('#fff', [s * 0.03 - 0.008, -0.132, s * 0.03 + 0.008, -0.132, s * 0.03, -0.158])); brow(g, 2.2, 0.015); };
  FACE.blast = g => {   // 폭발에 어질어질
    const x = g.x; for (const [a, b, r] of [[-0.2, 0.08, 0.06], [0.19, 0.1, 0.05], [0.2, -0.13, 0.055], [-0.18, -0.15, 0.05], [0.02, 0.15, 0.06], [-0.05, -0.21, 0.045]]) { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, 'rgba(40,34,32,.75)'); q.addColorStop(1, 'rgba(40,34,32,0)'); g.ell(a, b, r, r, q); } g.both(s => { x.lineWidth = 0.011; x.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * TAU * 2.2, r = 0.003 + i / 50 * 0.047; x[i ? 'lineTo' : 'moveTo'](s * 0.105 + s * Math.cos(a) * r, -0.03 + Math.sin(a) * r); } x.stroke(); });
    x.lineWidth = 0.015; x.beginPath(); x.moveTo(-0.055, -0.135); for (const [a, b] of [[-0.033, -0.12], [-0.011, -0.146], [0.011, -0.12], [0.033, -0.146], [0.055, -0.128]]) x.lineTo(a, b); x.stroke();
  };
  FACE.bomb = g => {   // 폭탄 눈: 심지에 불이 붙었어요
    const x = g.x; g.both(s => { const cx = s * 0.105, cy = -0.036; g.rrf('#8a919e', cx - 0.017, cy + 0.04, 0.034, 0.02, 0.005); g.ell(cx, cy, 0.05, 0.05, '#22242e'); g.ell(cx - 0.018, cy + 0.019, 0.012, 0.009, '#ffffff', 0.6); x.strokeStyle = '#c9a868'; x.lineWidth = 0.01; x.beginPath(); x.moveTo(cx, cy + 0.058); x.quadraticCurveTo(cx + s * 0.004, cy + 0.088, cx + s * 0.032, cy + 0.088); x.stroke(); x.strokeStyle = g.INK; for (const [n, r, c] of [[8, 0.028, '#ff6a2a'], [8, 0.018, '#ffe14d']]) { const p = []; for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * 0.45 : r, a = i * PI / n; p.push(cx + s * 0.04 + Math.cos(a) * q, cy + 0.09 + Math.sin(a) * q); } g.poly(c, p); } }); flat(g, 0.036);
  };
  FACE.titan = g => {   // 거인의 눈: 그늘진 눈에 빛나는 눈동자, 드러난 이
    const x = g.x; g.both(s => { const q = x.createRadialGradient(s * 0.105, -0.026, 0.02, s * 0.105, -0.026, 0.09); q.addColorStop(0, 'rgba(60,20,16,.95)'); q.addColorStop(0.55, 'rgba(90,34,24,.7)'); q.addColorStop(1, 'rgba(110,50,34,0)'); g.ell(s * 0.105, -0.026, 0.09, 0.075, q); const e = x.createRadialGradient(s * 0.102, -0.034, 0, s * 0.102, -0.034, 0.03); e.addColorStop(0, '#fffbe0'); e.addColorStop(0.5, '#ffd040'); e.addColorStop(1, '#ff8a20'); g.ell(s * 0.102, -0.034, 0.028, 0.022, e); }); brow(g, 3.4, 0.028, '#3a1a14');
    g.rrf('#3a1614', -0.105, -0.182, 0.21, 0.07, 0.022); x.fillStyle = '#f4ead2'; for (let i = 0; i < 6; i++) { g.rrf('#f4ead2', -0.096 + i * 0.0325, -0.143, 0.029, 0.026, 0.006); g.rrf('#e9dcc0', -0.096 + i * 0.0325, -0.177, 0.029, 0.026, 0.006); }
  };
  FACE.aim = g => {   // 붉은 조준경
    const x = g.x; g.eye(-1); if (g.fem) g.lash(-1); g.line(0.02, -0.158, 0.046, -0.06, 0.018); g.line(0.02, -0.262, 0.02, 0.262, -0.02); g.ell(0.108, -0.028, 0.078, 0.078, '#23262f'); g.ell(0.108, -0.028, 0.061, 0.061, '#7a1410'); g.ell(0.108, -0.028, 0.048, 0.048, '#d8281c'); x.strokeStyle = '#ffd8c8'; g.arc(0.006, 0.108, -0.028, 0.03, 0, TAU); g.line(0.006, 0.108, 0.026, 0.108, -0.082); g.line(0.006, 0.054, -0.028, 0.162, -0.028); x.strokeStyle = g.INK; g.ell(0.09, -0.006, 0.013, 0.008, 'rgba(255,255,255,.8)', 0.6); g.eye(-1); flat(g);
  };
}

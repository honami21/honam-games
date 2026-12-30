// 거인의 습격: 새 몸(newbody.js)에 맞춘 중세 꾸미기. 투구, 옷, 등에 메는 것, 얼굴, 머리.
// 만드는 법과 단위는 newbody.js 와 같아요(앞이 +z, 위가 +y). 아이템 id 와 값은 wardrobe.js 의 WSHOP 에 있어요.
export function add(T) {
  const { HAIR, HAT, OUTFIT, BACK, FACE, COV, COV2, STRAP, ONBACK, BACKA, LN, lineOf, rbox, rev, ball, cone, cyl, torus, sweep, sweepRows, grid, octa, facet, plateOf, paintMesh, bandsY, X, mv, rot, copy, soft, swing, strapOn, headCloud, linePts, pickClear, leanAt, bake, lerp, clamp, sm, dark, HPI, TAU, BELT } = T;
  const ST = 0xb9c3d0, DS = 0x6f7a89, BONE = 0xeae2ce, LE = 0x7d5432, LE2 = 0x573821, WD = 0xa1713f, WD2 = 0x7d5229, CRM = 0xf0ead8, RED = 0xb8352c, GD = 0xf2b830, GDL = 0xffdf7a, ROCK = 0x37302e, LAVA = 0xff7a20, NV = 0x24356a, ZAP = 0xfff060, INKC = 0x1c1a1e, PI = Math.PI, Q4 = PI / 4;
  COV.push('bandana', 'leather', 'archer', 'helm', 'plume', 'viking', 'skull', 'ghelm', 'lava', 'thunder'); COV2.push('hood', 'chain', 'great'); STRAP.push('laurel');
  ONBACK.push('quiver', 'shield', 'barrel', 'sword', 'axe', 'hammer'); for (const k of ['lantern', 'spear', 'banner', 'bowb']) BACKA.add(k);

  // ───────── 투구 ─────────
  const HL = lineOf([[0, 0.1], [40, 0.095], [56, 0.03], [72, -0.05], [110, -0.075], [140, -0.12], [180, -0.135]]);   // 이마 위에서 귀 뒤로 내려오는 투구 끝
  const EAR = lineOf([[0, 0.1], [46, 0.095], [60, 0.02], [74, -0.12], [98, -0.15], [120, -0.12], [180, -0.13]]);      // 귀를 덮는 가죽 두건
  const COWL = lineOf([[0, 0.12], [34, 0.108], [46, 0.03], [54, -0.12], [64, -0.2], [180, -0.215]]);                    // 얼굴만 내놓는 두건
  const shell = (c, col, th = 0.02, line = HL, up = 0.012, slot = 'p') => c[slot].push([c.cap(line, th, { K: 4, up }), col]);
  const brim = (c, col, line = HL, h = 0.036, th = 0.032, slot = 'p') => c[slot].push([c.H.band(0, 0, c.e + th, c.e - 0.02, { lo: d => line(d) - 0.006, hi: d => line(d) + h, n: 1 }), col]);
  const nose = (c, col, y0 = -0.075, w = 0.021) => c.p.push([c.H.on(mv(rbox(w, (0.12 - y0) / 2, 0.011, 0.01, { s: 1, tb: 1.25, tz: false }), 0, (0.12 + y0) / 2, 0), 0, c.e + 0.014, c.e + 0.014), col]);
  const ridge = (c, col, w = 0.026, h = 0.05, slot = 'p') => c[slot].push([c.H.arch(-w, w, c.e + 0.03, 0.016, -0.09, { fb: true, ye2: 0.13, tt: c.e + h }), col]);
  const horn = (c, s, P, col, tip, slot = 'v') => { const rows = sweepRows(P.map(([x, y, z, r]) => [s * x, y, z, r]), 9, { cap: 0.4 }), n = rows.length; for (let k = 0; k + 1 < n; k++) c[slot].push([soft(grid([rows[k], rows[k + 1]], true)), k > n - 6 ? tip : col]); };
  const zap = (y0, k = 1) => [[0.02, 0.13, -0.5], [-0.012, 0, 0.62], [0.012, -0.12, -0.5]].map(([x, y, a]) => [x * k, y0 + y * k, a]);   // 번개 무늬의 세 토막

  HAT.bandana = c => {
    const R = 0xc23a2e, L = lineOf([[0, 0.1], [60, 0.075], [110, 0.02], [180, -0.05]]);
    const m = c.cap(L, 0.014, { K: 3 }); c.add(m, R); brim(c, 0x9c2a22, L, 0.05, 0.022, 'v');
    for (const [d, y] of [[-28, 0.2], [4, 0.225], [36, 0.2], [-78, 0.17], [84, 0.17], [150, 0.14], [-140, 0.15]]) { const p = c.rim(d, y, 0.006); c.add(X(ball(1, 8, 4), 0.019, 0.019, 0.019, p.x, p.y, p.z), 0xffffff); }
    const z = -(c.H.C + c.e + 0.03); c.add(soft(mv(X(ball(1, 8, 5), 0.04, 0.035, 0.032), 0.05, -0.02, z)), 0x9c2a22);
    for (const [x, a, h] of [[0.09, 0.45, 0.085], [0.035, 0.1, 0.1]]) c.add(soft(X(rbox(0.034, h, 0.012, 0.01, { s: 1, tt: 0.5, tz: false }), 1, 1, 1, x, -0.03 - h, z - 0.012, 0.12, 0, a)), R);
  };
  HAT.leather = c => {
    shell(c, LE, 0.018, EAR, 0.012, 'v'); brim(c, LE2, EAR, 0.03, 0.026, 'v'); ridge(c, LE2, 0.022, 0.036, 'v');
    for (const s of [-1, 1]) { const p = c.rim(s * 85, -0.1, 0.028); c.shiny(X(ball(1, 8, 4), 0.022, 0.022, 0.022, p.x, p.y, p.z), 0xd8b060); }
    { const p = c.rim(0, 0.118, 0.03); c.shiny(X(ball(1, 8, 4), 0.026, 0.026, 0.014, p.x, p.y, p.z), 0xd8b060); }
  };
  HAT.archer = c => {
    const G = 0x3f7a3a, G2 = 0x2f5e2c, t = 0.012;
    c.add(soft(c.wall([[0.1, t], [0.2, t, -0.004, 0.97], [0.29, t, -0.015, 0.86], [0.35, t, -0.035, 0.62], [0.37, t, -0.045, 0.34]], { capT: true })), G);
    c.add(soft(c.wall([[0.13, t], [0.085, 0.06, 0.05, 1, 1.12], '|', [0.103, 0.066, 0.05, 1, 1.12], [0.15, t + 0.004]])), G2);   // 앞이 뾰족한 챙
    c.add(c.band(0.142, 0.176, 0.02), LE2);
    const P = [[0.3, 0.15, 0.05, 0.012, 0.022], [0.325, 0.28, 0, 0.013, 0.046], [0.335, 0.41, -0.08, 0.012, 0.05], [0.32, 0.52, -0.19, 0.006, 0.022]]; c.add(soft(sweep(P, 7, { cap: 0.4 })), 0xd23a2e);
    c.add(soft(sweep([[0.29, 0.13, 0.055, 0.009, 0.009], [0.334, 0.31, -0.01, 0.009, 0.009]], 5)), CRM);
  };
  HAT.hood = c => {
    const G = 0x35573f, G2 = 0x26402e; c.add(c.H.dome(COWL, c.e + 0.026, c.e + 0.04, { K: 6, follow: true, ti: c.e - 0.03 }), G);
    c.add(c.H.band(0, 0, c.e + 0.034, c.e - 0.01, { lo: d => COWL(d) - 0.004, hi: d => COWL(d) + (d < 62 ? 0.03 : 0.022), n: 2 }), G2);
    c.add(soft(sweep([[0, 0.2, -0.16, 0.16, 0.12], [0, 0.23, -0.25, 0.1, 0.085], [0, 0.2, -0.34, 0.05, 0.045], [0, 0.13, -0.38, 0.02, 0.02]], 10, { cap: 0.5 })), G);
  };
  HAT.helm = c => { shell(c, ST); brim(c, DS); ridge(c, DS); nose(c, DS); studs(c, HL); };
  const studs = (c, line, col = 0xe6ecf3) => { for (const d of [-150, -110, -72, -34, 34, 72, 110, 150]) { const p = c.rim(d, line(Math.abs(d)) + 0.014, 0.032); c.shiny(X(ball(1, 6, 4), 0.011, 0.011, 0.011, p.x, p.y, p.z), col); } };
  HAT.chain = c => {
    const m = c.H.dome(COWL, c.e + 0.024, c.e + 0.03, { K: 7, follow: true, ti: c.e - 0.03 }), L = []; for (let y = -0.2; y < 0.32; y += 0.034) L.push([y, y + 0.017, 0x6d7784]);
    for (const [q, col] of paintMesh(m, ...bandsY(L), 0x98a2ae)) c.shiny(q, col);   // 촘촘한 줄무늬로 사슬처럼
    c.shiny(c.H.band(0, 0, c.e + 0.032, c.e - 0.01, { lo: d => COWL(d) - 0.004, hi: d => COWL(d) + 0.022, n: 2 }), DS);
    c.add(c.H.band(0.135, 0.165, c.e + 0.036, c.e), LE2);
  };
  HAT.plume = c => {
    shell(c, ST); brim(c, GD); ridge(c, DS); nose(c, GD);
    const n = 9, y0 = c.B + 0.045; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(1.05, -1.5, u), h = 0.1 + 0.05 * Math.sin(u * PI); c.add(soft(X(mv(rbox(0.032, h, 0.05, 0.028, { s: 2, tb: 0.75 }), 0, h, 0), 1, 1, 1, 0, y0 - 0.11 + Math.cos(a) * 0.1 - (u > 0.7 ? (u - 0.7) * 0.18 : 0), Math.sin(a) * 0.2 - 0.02, a)), i % 2 ? 0xd23a2e : 0xb92d24); }
  };
  HAT.viking = c => {
    shell(c, DS); brim(c, 0x5a4634, HL, 0.05, 0.034, 'v'); ridge(c, 0x5a4634, 0.026, 0.045, 'v'); nose(c, 0x5a4634, -0.05); studs(c, d => HL(d) + 0.006, GDL);
    for (const s of [-1, 1]) { horn(c, s, [[0.24, 0.15, 0, 0.062], [0.33, 0.17, 0.005, 0.056], [0.4, 0.23, 0.015, 0.046], [0.43, 0.32, 0.03, 0.034], [0.42, 0.42, 0.05, 0.012]], BONE, 0xb8a988); c.shiny(X(torus(0.062, 0.014, 12, 5), 1, 1, 1, s * 0.285, 0.16, 0, 0, 0, HPI + s * 0.25), GD); }
  };
  HAT.great = c => {
    const H = c.H, t = c.e + 0.024, f = m => H.on(m, 0, t, t), fl = u => -0.024 * u * u * u;
    c.shiny(H.dome(-0.205, t, t + 0.012, { K: 6, follow: true, fl, ti: -0.012 }), ST);
    for (const s of [-1, 1]) c.add(f(mv(rbox(0.068, 0.0135, 0.006, 0.006, { s: 1 }), s * 0.092, -0.022, 0)), INKC);          // 눈 구멍
    c.shiny(f(mv(rbox(0.018, 0.165, 0.01, 0.008, { s: 1 }), 0, 0.01, 0.002)), GD); c.shiny(f(mv(rbox(0.19, 0.014, 0.009, 0.008, { s: 1 }), 0, 0.02, 0.002)), GD);   // 금 십자
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) c.add(f(mv(rbox(0.007, 0.012, 0.005, 0.005, { s: 1 }), s * (0.06 + i * 0.035), -0.09 - j * 0.04, 0)), INKC);
    c.shiny(H.band(0.15, 0.176, t + 0.01, t - 0.02), DS);
    const y = H.B + c.e + 0.03; c.shiny(mv(cyl(0.026, 0.05, 8), 0, y + 0.012, -0.03), GD);
    for (const [z, r, h] of [[0.02, 0.35, 0.1], [-0.03, 0, 0.125], [-0.085, -0.45, 0.13], [-0.13, -0.95, 0.12]]) c.add(soft(X(mv(rbox(0.03, h, 0.045, 0.028, { s: 2, tb: 0.6 }), 0, h, 0), 1, 1, 1, 0, y + 0.02, z * 0.5 - 0.03, r)), z === -0.03 || z === -0.13 ? 0x2f6fb0 : 0x3f86cc);
  };
  HAT.laurel = c => {
    c.mat(T.K.GOLDL, c.band(0.13, 0.144, 0.008));
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const d = 14 + i * 21, p = c.rim(s * d, 0.148 + (i % 2 ? 0.02 : -0.012), 0.014), a = Math.atan2(p.nx, p.nz); c.shiny(soft(X(rot(ball(1, 7, 5), 0, 0, 0), 0.052, 0.024, 0.012, p.x, p.y, p.z, 0, a, s * (i % 2 ? 0.55 : -0.45))), i % 2 ? GDL : GD); }
  };
  HAT.skull = c => {
    shell(c, BONE, 0.026, HL, 0.02, 'v'); const H = c.H, t = c.e + 0.026, f = m => H.on(m, 0, t, t + 0.02);
    for (const s of [-1, 1]) { c.add(f(X(rbox(0.045, 0.034, 0.008, 0.03, { s: 3 }), 1, 1, 1, s * 0.085, 0.185, 0, 0, 0, s * 0.25)), INKC); horn(c, s, [[0.16, c.B - 0.02, -0.03, 0.052], [0.215, c.B + 0.05, -0.05, 0.042], [0.235, c.B + 0.13, -0.09, 0.028], [0.215, c.B + 0.2, -0.13, 0.008]], BONE, 0xb8a988); }
    c.add(f(X(rbox(0.014, 0.018, 0.007, 0.012, { s: 2, tt: 0.3, tz: false }), 1, 1, 1, 0, 0.142, 0)), INKC);
    for (let k = 0; k < 6; k++) c.add(f(mv(rbox(0.019, 0.028, 0.014, 0.012, { s: 1, tb: 0.75 }), -0.105 + k * 0.042, 0.088, -0.006)), 0xf7f2e4);
  };
  HAT.ghelm = c => {
    const K = T.K; c.mat(K.GOLDB, c.cap(HL, 0.02, { K: 4, up: 0.012 })); brim(c, GDL); ridge(c, GDL, 0.026, 0.06); nose(c, GDL);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const L = 0.17 - k * 0.025; c.add(soft(X(mv(rbox(0.012, L, 0.034, 0.011, { s: 1, tt: 0.5, tb: 0.8 }), 0, L, 0), 1, 1, 1, s * (0.295 - k * 0.002), 0.08 - k * 0.02, -0.02 - k * 0.012, -0.55 - k * 0.32, 0, -s * 0.18)), k % 2 ? 0xe9edf5 : 0xffffff); }   // 옆에 달린 날개
    { const p = c.rim(0, 0.135, 0.036); c.shiny(X(octa(), 0.075, 0.09, 0.04, p.x, p.y, p.z), 0xd23a2e); } c.kids.push(f => K.addTwinks(f, f.hc, [[0.22, 0.27, 0.14], [-0.2, 0.3, 0.1], [0, 0.18, 0.3]], K.TWK, 0.9));
  };
  const crack = (c, d, y, w, a) => { const p = c.rim(d, y, 0.03); c.glow(X(rbox(w, 0.009, 0.007, 0.006, { s: 1, tt: 0.6 }), 1, 1, 1, p.x, p.y, p.z, 0, Math.atan2(p.nx, p.nz), a), LAVA); };
  HAT.lava = c => {
    c.add(facet(c.cap(HL, 0.026, { K: 4, up: 0.02 })), ROCK); brim(c, 0x221c1b, HL, 0.034, 0.036, 'v');
    for (const [d, y, w, a] of [[-20, 0.18, 0.05, 0.6], [6, 0.16, 0.045, -0.7], [26, 0.19, 0.04, 0.5], [85, 0.1, 0.06, 0.5], [100, 0.03, 0.05, -0.6], [-85, 0.1, 0.06, -0.5], [-104, 0.02, 0.05, 0.6], [180, 0.06, 0.07, 0.5], [165, -0.02, 0.05, -0.6]]) crack(c, d, y, w, a);
    for (const s of [-1, 1]) horn(c, s, [[0.2, 0.17, -0.02, 0.06], [0.275, 0.24, -0.03, 0.05], [0.31, 0.33, -0.04, 0.034], [0.3, 0.42, -0.04, 0.008]], ROCK, LAVA);
    c.kids.push(f => { const L = [[0, c.B + 0.02, 0.05, 1.05, 0], [0, c.B + 0.02, -0.07, 1.3, 1.7], [0, c.B - 0.04, -0.17, 1, 3.1]].map(([x, y, z, k, p]) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.x = z < 0 ? z * 2 : 0; f.hc.add(g); T.K.flameAt(g); return [g, k, p]; }); T.K.addAnim(f, t => { for (const [g, k, p] of L) g.scale.set(k, k * (1 + 0.16 * Math.sin(t * 9 + p) + 0.08 * Math.sin(t * 17 + p * 2)), k); }); });
  };
  HAT.thunder = c => {
    shell(c, NV, 0.022); brim(c, GDL); ridge(c, GDL, 0.02, 0.05); const H = c.H, t = c.e + 0.026;
    for (const [x, y, a] of zap(0.21, 0.42)) c.glow(H.on(X(rbox(0.013, 0.036, 0.006, 0.006, { s: 1 }), 1, 1, 1, x + (a > 0 ? 0 : 0), y, 0.004, 0, 0, a), 0, t + 0.012, t + 0.03), ZAP);
    for (const s of [-1, 1]) { let x = 0.27, y = 0.13; for (const [a, l] of [[1.0, 0.13], [-0.25, 0.1], [0.95, 0.12], [-0.2, 0.15]]) { const dx = Math.sin(a) * l, dy = Math.cos(a) * l; c.glow(soft(X(rbox(0.021, l / 2 + 0.014, 0.012, 0.01, { s: 1 }), 1, 1, 1, s * (x + dx / 2), y + dy / 2, -0.02, 0, 0, -s * a)), ZAP); x += dx * 0.8; y += dy; } }
    c.kids.push(f => T.K.addTwinks(f, f.hc, [[0.36, 0.4, 0.02], [-0.36, 0.34, 0.02], [0.1, 0.33, 0.2]], T.K.TWK, 1));
  };

  // ───────── 옷 ─────────
  // 허리띠(버클), 장화, 팔 보호대
  const belt = (o, col, buckle, y = 0.045) => { o.hide.hem = true; o.tor.v.push([o.T.band(y, y + 0.066, 0.013), col]); if (buckle) { o.plate(buckle, 0.036, 0.034, 0, y + 0.033, { t: 0.012, r: 0.01, th: 0.006, slot: 'p' }); o.plate(col, 0.02, 0.018, 0, y + 0.033, { t: 0.02, r: 0.005, th: 0.004 }); } };
  const boots = (o, col, top = -0.36, cuff = dark(col, 0.8), slot = 'v') => { const L = o.P.leg; o.c.shoe = col; o.c.sole = dark(col, 0.55); o.paint.pants = bandsY([[-9, top, col]]); o.leg[slot].push([mv(rbox(L[0] + 0.007, 0.024, L[1] + 0.007, o.P.leg_r + 0.006, { s: 2, rb: 0.008, rt: 0.008 }), 0, top, 0), cuff]); };
  const brace = (o, col, slot = 'v') => o.cuff(col, -0.325, -0.2, 0.009, slot);
  const pads = (o, col, out = 0.03, h = 0.12, slot = 'p') => o.arm[slot].push([o.pauldron(out, h), col]);
  const flap = (o, col, len = 0.1, trim, q = {}) => o.skirt(col, [[-len - 0.045, o.TX + 0.012 + len * 0.36, o.TZ + 0.024 + len * 0.42, 0.115], [-len * 0.5 - 0.045, o.TX + 0.004 + len * 0.18, o.TZ + 0.016 + len * 0.21, 0.1], ...o.hip()], Object.assign(trim ? { paint: bandsY([[-9, -len - 0.02, trim]]) } : {}, q));   // 허리 아래로 짧게 퍼지는 옷자락
  const rivets = (o, pts, col = 0xe0e6ee, t = 0) => { for (const [x, y] of pts) o.plate(col, 0.011, 0.011, x, y, { r: 0.011, th: 0.005, t, slot: 'p' }); };
  const start = (o, col, sl, pants, collar) => { const c = o.c; c.shirt = col; c.sleeve = sl; c.pants = pants; c.collar = collar == null ? dark(col, 0.8) : collar; o.hide.patch = true; };
  const BR = 0x4a4038;
  OUTFIT.tunic = o => {
    const B = 0x2f5f9a; start(o, B, B, BR, CRM); o.paint.shirt = [[[0, -0.042], [0, 0.042], [1, 0.285], [1, 0.365]], (x, y, z) => z > 0 && (Math.abs(x) < 0.042 || (y > 0.285 && y < 0.365 && Math.abs(x) < 0.2)) ? CRM : null];
    flap(o, B, 0.11, CRM); belt(o, LE2, 0xd8b060); boots(o, LE2); o.paint.sleeve = bandsY([[-9, -0.3, CRM]]);
  };
  OUTFIT.scout = o => {
    const G = 0x3b6146, R = 0x9a4030; start(o, G, G, BR, R); flap(o, G, 0.09); belt(o, LE, 0xb0b8c4); boots(o, LE2); brace(o, LE);
    o.tor.v.push([o.T.band(0.44, 0.528, 0.02, { n: 2 }), R]); o.plate(R, 0.045, 0.085, 0.12, 0.38, { r: 0.02, rz: -0.12, th: 0.008, t: 0.004 }); o.plate(dark(R), 0.045, 0.01, 0.13, 0.305, { r: 0.006, rz: -0.12, th: 0.01, t: 0.004 });   // 어깨 두건 자락
    o.plate(LE, 0.042, 0.045, -0.15, 0.06, { r: 0.016, th: 0.02, t: 0.012 }); o.plate(LE2, 0.044, 0.018, -0.15, 0.09, { r: 0.012, th: 0.024, t: 0.012 });
  };
  OUTFIT.archer = o => {
    const G = 0x557f43, D = 0x3c6230; start(o, G, 0xe6d9b8, 0x5a4634, D); flap(o, G, 0.1, D); belt(o, LE, 0xd8b060); brace(o, LE); boots(o, LE2);
    for (const s of [1, -1]) o.tor.v.push([strapOn({ T: o.T, wrap: m => m }, -0.17, 0.5, 0.2, 0.12, 0.05, s, 0.012), LE2]); for (let i = 0; i < 3; i++) o.plate(LE, 0.05 - i * 0.004, 0.006, 0, 0.44 - i * 0.045, { r: 0.004, th: 0.004 });   // 가슴 끈
  };
  OUTFIT.smith = o => {
    const L = 0xe6d9b8, A = LE2; start(o, L, L, BR, dark(L, 0.86)); o.hide.hem = true; o.paint.sleeve = [[[1, -0.19], [1, -0.225]], (x, y) => y < -0.225 ? 0xf0c49a : y < -0.19 ? dark(L, 0.84) : null];
    o.paint.shirt = [[[0, -0.165], [0, 0.165], [1, 0.4], [0, -0.12], [0, -0.08], [0, 0.08], [0, 0.12]], (x, y, z) => (z > 0 && y < 0.4 && Math.abs(x) < 0.165) || (Math.abs(x) > 0.08 && Math.abs(x) < 0.12) ? A : null];
    const m = mv(rbox(0.17, 0.13, 0.008, 0.007, { s: 1, tb: 1.1, tz: false }), 0, -0.1, o.TZ + 0.02); m.sink = m.soft = true; o.tor.v.push([swing(m, o.S), A]);
    belt(o, 0x3a2a1c); o.plate(LE, 0.075, 0.055, 0, 0.2, { r: 0.014, th: 0.008 }); o.plate(dark(LE, 0.7), 0.075, 0.008, 0, 0.248, { r: 0.006, th: 0.011 }); o.plate(ST, 0.012, 0.05, 0.035, 0.27, { r: 0.006, th: 0.007, slot: 'p' }); o.plate(ST, 0.032, 0.016, 0.035, 0.315, { r: 0.006, th: 0.013, slot: 'p' }); boots(o, 0x3a3028);
  };
  OUTFIT.leather = o => {
    start(o, LE, 0xdccdab, BR, LE2); o.paint.shirt = [[[0, -0.165], [0, -0.11], [0, 0.11], [0, 0.165]], x => Math.abs(x) > 0.11 && Math.abs(x) < 0.165 ? LE2 : null];
    pads(o, LE2, 0.028, 0.12, 'v'); flap(o, LE, 0.075, LE2); belt(o, LE2, 0xb0b8c4); brace(o, LE2); boots(o, LE2); rivets(o, [0.18, 0.27, 0.36, 0.45].flatMap(y => [[-0.137, y], [0.137, y]]));
    for (let i = 0; i < 4; i++) o.plate(LE2, 0.036, 0.007, 0, 0.2 + i * 0.075, { rz: i % 2 ? 0.3 : -0.3, r: 0.005, th: 0.004 });
  };
  OUTFIT.herald = o => {
    const Y = 0xe0ad28, R = 0xb03a30; start(o, Y, Y, 0x8a2a24, CRM); const half = [[[0, 0], [1, 0.3]], (x, y) => (x > 0) === (y > 0.3) ? R : null]; o.paint.shirt = half; o.arm.v.length = 0;
    o.skirt(Y, [[-0.15, o.TX + 0.05, o.TZ + 0.066, 0.12], [-0.095, o.TX + 0.024, o.TZ + 0.038, 0.104], ...o.hip()], { paint: [[[0, 0]], x => x > 0 ? null : R] }); belt(o, 0x2a2420, GD); o.tor.v.push([o.T.band(0.475, 0.535, 0.016), CRM]);
    o.plate(GD, 0.034, 0.034, -0.12, 0.4, { rz: Q4, r: 0.006, slot: 'p' }); o.plate(GD, 0.034, 0.034, 0.12, 0.2, { rz: Q4, r: 0.006, slot: 'p' }); boots(o, 0x2a2420); o.paint.sleeve = bandsY([[-0.35, -0.27, R], [-0.08, 0.2, R]]);
  };
  OUTFIT.wood = o => {
    start(o, 0x6a5a48, 0x6a5a48, BR, LE2);
    for (const face of [0, 2]) for (let k = 0; k < 4; k++) o.plate(k % 2 ? WD2 : WD, 0.053, 0.19 - (k % 3 ? 0 : 0.016), -0.165 + k * 0.11, 0.315, { face, r: 0.018, th: 0.014 });
    for (const y of [0.2, 0.42]) o.tor.v.push([o.T.band(y, y + 0.03, 0.03), 0xd8c8a0]); pads(o, WD, 0.034, 0.12, 'v'); o.cuff(WD2, -0.32, -0.2, 0.012); belt(o, LE2, 0xd8b060); flap(o, 0x6a5a48, 0.07); boots(o, LE2);
  };
  const mail = (y0, y1) => { const L = []; for (let y = y0; y < y1; y += 0.036) L.push([y, y + 0.018, 0x707a87]); return L; };
  OUTFIT.chainm = o => {
    const G = 0x98a2ae, R = 0xb03a30; start(o, G, G, 0x55555c, 0x707a87); const cuts = mail(0.02, 0.56), [cy, fy] = bandsY(cuts);
    o.paint.shirt = [[...cy, [0, -0.13], [0, 0.13]], (x, y, z) => Math.abs(x) < 0.13 ? R : fy(x, y, z)]; o.paint.sleeve = bandsY(mail(-0.35, 0.09)); flap(o, G, 0.12, 0x707a87);
    { const m = mv(rbox(0.12, 0.085, 0.006, 0.006, { s: 1, rb: 0, rt: 0 }), 0, -0.07, o.TZ + 0.066); m.sink = m.soft = true; X(m, 1, 1, 1, 0, 0, 0); o.tor.v.push([swing(m, o.S), R]); }
    o.plate(GD, 0.016, 0.075, 0, 0.35, { r: 0.006, slot: 'p' }); o.plate(GD, 0.058, 0.016, 0, 0.375, { r: 0.006, slot: 'p', t: 0.002 }); belt(o, LE2, 0xb0b8c4); brace(o, LE2); boots(o, LE2);
  };
  OUTFIT.plate = o => {
    const T0 = o.T, L = o.P.leg; start(o, ST, ST, 0x545e6c, DS); o.mat.shirt = o.mat.sleeve = o.mat.shoe = T.K.STEEL; o.c.sole = 0x3c4350; o.c.hand = 0x545e6c;
    o.tor.p.push([T0.on(mv(rbox(0.19, 0.115, 0.034, 0.03, { s: 3 }), 0, 0.375, 0.004), 0, 0), ST]); o.plate(DS, 0.012, 0.19, 0, 0.33, { r: 0.006, th: 0.008, slot: 'p', t: 0.03 });   // 가슴판과 가운데 줄
    for (const y of [0.17, 0.215]) o.tor.p.push([T0.band(y, y + 0.034, 0.012), y > 0.2 ? ST : DS]);
    pads(o, ST, 0.04, 0.14); o.arm.p.push([X(o.pauldron(0.02, 0.06), 1, 1, 1, 0, -0.105, 0), DS]); o.cuff(DS, -0.335, -0.2, 0.012, 'p'); belt(o, DS, GD);
    o.skirt(ST, [[-0.13, o.TX + 0.04, o.TZ + 0.058, 0.115], [-0.088, o.TX + 0.02, o.TZ + 0.036, 0.1], ...o.hip()], { paint: bandsY([[-0.1, -0.085, DS], [-9, -0.118, DS]]) });
    o.leg.p.push([mv(rbox(L[0] + 0.01, 0.05, L[1] + 0.022, o.P.leg_r + 0.01, { s: 2, rb: 0.03, rt: 0.03 }), 0, -0.33, 0.008), ST]); o.paint.pants = bandsY([[-9, -0.38, ST]]);
  };
  OUTFIT.royal = o => {
    const R = 0xa82a2a, B = 0x2f5f9a; start(o, R, R, CRM, GD); flap(o, R, 0.13, GD);
    o.paint.shirt = [[[0, -0.028], [0, 0.028]], (x, y, z) => z > 0 && Math.abs(x) < 0.028 ? GD : null]; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { o.plate(GD, 0.05, 0.008, s * 0.075, 0.18 + k * 0.08, { r: 0.006, th: 0.005 }); o.plate(GDL, 0.012, 0.012, s * 0.125, 0.18 + k * 0.08, { r: 0.012, th: 0.008, slot: 'p' }); }
    for (const s of [1, -1]) o.tor.v.push([strapOn({ T: o.T, wrap: m => m }, 0.18, 0.5, -0.2, 0.12, 0.07, s, 0.016), B]); o.arm.x.push([T.K.GOLDB, o.pauldron(0.036, 0.075)]); for (const [z, x] of [[-0.075, 0.09], [-0.025, 0.1], [0.025, 0.1], [0.075, 0.09]]) o.arm.v.push([mv(rbox(0.013, 0.034, 0.013, 0.011, { s: 1 }), x, o.P.dome - 0.085, z), GDL]);
    o.cuff(GD, -0.335, -0.295, 0.008); belt(o, 0x2a2420, GDL); boots(o, 0x2a2420, -0.34, GD);
  };
  OUTFIT.bone = o => {
    const D = 0x2f2a29, L = o.P.leg; start(o, D, D, D, 0x4a3a30); o.c.shoe = 0x3a322e; o.c.sole = INKC;
    for (const face of [0, 2]) { for (let k = 0; k < 4; k++) for (const s of [-1, 1]) o.plate(BONE, 0.078 - k * 0.009, 0.015, s * (0.096 - k * 0.008), 0.455 - k * 0.075, { face, rz: s * 0.2, r: 0.014, th: 0.012 }); o.plate(BONE, 0.02, 0.165, 0, 0.345, { face, r: 0.018, th: 0.014 }); }
    pads(o, BONE, 0.034, 0.1, 'v'); for (const [z, h] of [[-0.05, 0.08], [0.04, 0.1]]) o.arm.v.push([X(cone(0.03, h, 7), 1, 1, 1, 0.07, 0.07, z, 0, 0, -0.7), 0xf7f2e4]);
    o.arm.v.push([mv(rbox(0.02, 0.09, 0.014, 0.013, { s: 1 }), 0.01, -0.22, o.P.arm[1] + 0.006), BONE]); o.leg.v.push([mv(rbox(0.024, 0.13, 0.014, 0.013, { s: 1 }), 0, -0.27, L[1] + 0.006), BONE], [mv(ball(0.036, 8, 5), 0, -0.43, L[1] - 0.004), BONE]);
    belt(o, 0x4a3a30, BONE);
  };
  OUTFIT.lavaa = o => {
    const L = o.P.leg; start(o, ROCK, ROCK, 0x2a2422, 0x221c1b); o.c.shoe = 0x2a2422; o.c.sole = 0x8a2a10; o.c.hand = 0x3a302c;
    for (const face of [0, 2]) { for (const [x, y, w, h, a] of [[-0.11, 0.41, 0.085, 0.07, 0.12], [0.1, 0.42, 0.09, 0.062, -0.1], [0, 0.27, 0.1, 0.058, 0.06], [-0.165, 0.27, 0.045, 0.062, -0.1], [0.165, 0.275, 0.045, 0.06, 0.1], [-0.085, 0.155, 0.08, 0.04, -0.06], [0.1, 0.16, 0.075, 0.042, 0.08]]) o.plate(ROCK, w, h, x, y, { face, rz: a, r: 0.02, th: 0.02 }); }   // 바위 판 사이로 용암이 비쳐요
    o.c.shirt = LAVA; o.mat.shirt = T.K.VLAVA; pads(o, ROCK, 0.046, 0.14, 'v'); for (const [z, h] of [[-0.05, 0.09], [0.045, 0.11]]) o.arm.g.push([X(cone(0.03, h, 6), 1, 1, 1, 0.08, 0.075, z, 0, 0, -0.6), LAVA]);
    o.cuff(LAVA, -0.225, -0.205, 0.007, 'g'); o.cuff(ROCK, -0.335, -0.225, 0.014); o.leg.g.push([mv(rbox(L[0] + 0.006, 0.01, L[1] + 0.006, o.P.leg_r + 0.005, { s: 2, rb: 0.004, rt: 0.004 }), 0, -0.3, 0), LAVA]); o.leg.v.push([mv(rbox(L[0] + 0.009, 0.05, L[1] + 0.016, o.P.leg_r + 0.008, { s: 2, rb: 0.02, rt: 0.02 }), 0, -0.36, 0.004), ROCK]);
    belt(o, 0x221c1b); o.plate(LAVA, 0.034, 0.034, 0, 0.078, { rz: Q4, r: 0.006, t: 0.014, slot: 'g' }); o.twinks([[0.2, 0.52, 0.1], [-0.21, 0.4, 0.14], [0.12, 0.2, 0.19]]);
  };
  OUTFIT.thund = o => {
    start(o, NV, NV, 0x18224a, GD); o.c.hand = GD; for (const [x, y, a] of zap(0.33)) o.plate(ZAP, 0.026, 0.085, x, y, { rz: a, r: 0.008, slot: 'g', th: 0.007 }); for (const [x, y, a] of zap(0.33)) o.plate(ZAP, 0.026, 0.085, x, y, { face: 2, rz: a, r: 0.008, slot: 'g', th: 0.007 });
    for (const s of [-1, 1]) o.plate(GD, 0.01, 0.16, s * 0.15, 0.34, { rz: s * 0.12, r: 0.006, slot: 'p' }); o.arm.x.push([T.K.GOLDB, o.pauldron(0.04, 0.12)]); let x = 0.075, y = 0.075; for (const [a, l] of [[0.9, 0.08], [-0.2, 0.06], [0.9, 0.09]]) { const dx = Math.sin(a) * l, dy = Math.cos(a) * l; const m = X(rbox(0.016, l / 2 + 0.01, 0.012, 0.01, { s: 1 }), 1, 1, 1, x + dx / 2, y + dy / 2, 0, 0, 0, -a); m.soft = true; o.arm.g.push([m, ZAP]); x += dx * 0.8; y += dy; }
    o.cuff(GD, -0.335, -0.27, 0.01, 'p'); flap(o, NV, 0.09, GD); belt(o, GD, ZAP); boots(o, GD, -0.36, GDL, 'p'); o.twinks([[0.21, 0.5, 0.13], [-0.22, 0.2, 0.16], [0.15, 0.3, -0.17], [-0.2, 0.47, -0.14]]);
  };

  // ───────── 등에 메는 것 ─────────
  const sash = (c, sd, col = LE2, w = 0.042) => { for (const s of [1, -1]) c.add(c.soft(strapOn(c, sd * 0.175, 0.515, -sd * 0.215, 0.12, w, s, 0.017)), col); };   // 어깨에서 옆구리로 두른 끈
  const zAt = (c, y, d) => (c.cur && y + 0.1 > c.cur.y0 ? Math.min(c.cur.z, c.zs(y)) : c.zs(y)) - d;
  // 등에 비스듬히 붙인 것: 틀 안에서 +y 가 어깨 쪽. a: 기운 각(양수면 +x 어깨로)
  const diag = (c, a, cy, d, cx = 0) => { const z = zAt(c, cy, d); return m => c.soft(X(m, 1, 1, 1, cx, cy, z, 0, 0, -a)); };
  // 머리 뒤로 세운 대: 뒤통수, 머리카락, 투구에 닿지 않는 만큼만 뒤로 기울여요. R: 대 끝에 달린 것의 [높이, 너비 반] ...
  const pole = (c, x0, y0, len, ga, R = []) => {
    const C = headCloud(c.S, c.HR, c.HT), z = zAt(c, y0 + 0.1, 0.03), cands = [];
    for (const dz of [0, 0.04, 0.08]) for (const be of [0.04, 0.1, 0.17, 0.25, 0.34, 0.44, 0.55]) { const p = [x0, y0, z - dz], at = leanAt(p, be, ga), q = { p, be, cost: be + dz * 2.2, pts: () => { const Q = linePts([], at(0, 0, 0), at(0, len, 0)); q.thin = Q.length / 3; for (const [y, w, x = 0] of R) for (const u of [-1, -0.5, 0, 0.5, 1]) Q.push(...at(x + u * w, y, 0)); return Q; } }; cands.push(q); }
    const q = pickClear(C, cands.sort((a, b) => a.cost - b.cost), 0.02, 0.028); c.fit = { be: q.be, z: q.p[2] }; return { put: m => c.soft(X(m, 1, 1, 1, q.p[0], q.p[1], q.p[2], -q.be, 0, -ga)), p: q.p, be: q.be, ga };
  };
  const holder = c => { const z = zAt(c, 0.25, 0.03); c.add(c.soft(mv(rbox(0.05, 0.05, 0.035, 0.02, { s: 1 }), 0, 0.2, z + 0.02)), LE2); };
  BACK.quiver = c => {
    sash(c, 1); const p = diag(c, 0.5, 0.28, 0.075, 0.02); c.add(p(rev([[0.055, -0.21], [0.064, -0.19], [0.074, 0.19], [0.078, 0.2]], 12, { capB: true, capT: true })), LE); for (const y of [-0.13, 0.17]) c.add(p(mv(rev([[0.066 + (y > 0 ? 0.01 : 0), -0.018], [0.07 + (y > 0 ? 0.01 : 0), 0.018]], 12), 0, y, 0)), LE2);
    for (const [x, z, h, col] of [[-0.03, 0.02, 0.1, 0xd23a2e], [0.028, 0.026, 0.13, 0xffffff], [0, -0.03, 0.115, 0x3f7a3a], [0.036, -0.022, 0.09, 0xd23a2e]]) { c.add(p(mv(cyl(0.006, h + 0.06, 5), x, 0.2 + h / 2, z)), 0xe2d2a8); for (const r of [0, HPI]) c.add(p(X(rbox(0.022, 0.034, 0.004, 0.003, { s: 1, tt: 0.7, tz: false }), 1, 1, 1, x, 0.2 + h, z, 0, r, 0)), col); }
  };
  BACK.lantern = c => {
    holder(c); const L = 0.93, q = pole(c, -0.13, 0.06, L, -0.03, [[L, 0.02], [L - 0.05, 0.1, 0.1], [L - 0.18, 0.06, 0.17]]), p = q.put; c.add(p(mv(cyl(0.016, L, 7), 0, L / 2, 0)), WD2); c.add(p(sweep([[0, L - 0.02, 0, 0.013], [0.05, L + 0.02, 0, 0.012], [0.12, L + 0.015, 0, 0.011], [0.17, L - 0.03, 0, 0.009]], 6)), 0x3a322e);
    const y = L - 0.16; c.add(p(mv(cyl(0.004, 0.08, 5), 0.17, y + 0.1, 0)), 0x3a322e); c.add(p(mv(cone(0.066, 0.05, 8), 0.17, y + 0.045, 0)), 0x3a322e); c.add(p(mv(cyl(0.058, 0.018, 8), 0.17, y - 0.06, 0)), 0x3a322e); c.glow(p(mv(cyl(0.043, 0.1, 8), 0.17, y - 0.004, 0)), 0xffe08a); for (let i = 0; i < 4; i++) c.add(p(mv(cyl(0.005, 0.1, 4), 0.17 + 0.05 * Math.sin(i * HPI + Q4), y - 0.004, 0.05 * Math.cos(i * HPI + Q4))), 0x3a322e);
  };
  BACK.shield = c => {
    const y = 0.28, z = zAt(c, y, 0.018), R = Math.min(0.235, c.W), p = m => c.soft(X(m, 1, 1, 1, 0, y, z, -HPI, 0, 0)); sash(c, 1);
    const m = rev([[R - 0.012, -0.012], [R - 0.012, 0.006], [R * 0.6, 0.032], [0.05, 0.042]], 24, { capB: true, capT: true }); for (const [q, col] of paintMesh(m, [[0, 0], [2, 0]], (x, yy, zz) => (x > 0) === (zz > 0) ? 0x9f3229 : CRM, WD)) c.add(p(q), col);   // 네 칸으로 나눠 칠한 나무 방패
    c.shiny(p(torus(R - 0.008, 0.016, 28, 6)), DS); c.shiny(p(mv(X(ball(1, 14, 7), 0.07, 0.045, 0.07), 0, 0.035, 0)), ST); for (let i = 0; i < 8; i++) c.shiny(p(mv(ball(0.012, 6, 4), Math.sin(i * Q4 + 0.39) * (R - 0.008), 0.015, Math.cos(i * Q4 + 0.39) * (R - 0.008))), 0xe6ecf3);
  };
  BACK.spear = c => {
    holder(c); const L = 1.32, q = pole(c, 0.09, -0.02, L, -0.12, [[L + 0.05, 0.03]]), p = q.put; c.add(p(mv(cyl(0.016, L, 7), 0, L / 2, 0)), WD2); c.shiny(p(mv(cyl(0.024, 0.07, 8, 0.018), 0, L, 0)), DS); c.shiny(p(X(facet(rev([[0.02, 0], [0.055, 0.05], [0.03, 0.15], [0, 0.22]], 4)), 1, 1, 0.42, 0, L + 0.03, 0)), 0xd5dde7);
    c.kids.push((f, pv) => ribbon(f, pv, q, L - 0.06, 'spear', 0xd23a2e, 0.2, 0.07));
  };
  // 바람에 흔들리는 천. 대의 높이 y 에 매달려요
  function ribbon(f, pv, q, y, key, col, w, h) { const G = new T.Group(); G.position.set(...q.p); G.rotation.set(-q.be, 0, -q.ga); const F = new T.Group(); F.position.y = y; G.add(F); pv.add(G); const tri = mv(rbox(w / 2, h, 0.006, 0.005, { s: 1, tz: false }), w / 2, 0, 0); for (let i = 0; i < tri.p.length; i += 3) tri.p[i + 1] *= 1 - 0.75 * clamp(tri.p[i] / w, 0, 1); F.add(bake('rib|' + key, () => [[tri, col]])); T.K.addAnim(f, (t, m) => { F.rotation.y = HPI * 0.75 + Math.sin(t * (m ? 9 : 2.5)) * (m ? 0.35 : 0.15) - (m ? 0.35 : 0); }); }
  BACK.sword = c => {
    const p = diag(c, -0.82, 0.27, 0.035); sash(c, -1);
    c.add(p(mv(rbox(0.046, 0.235, 0.016, 0.014, { s: 1, tb: 0.72, tz: false }), 0, -0.1, 0)), LE2); c.shiny(p(mv(rbox(0.05, 0.02, 0.02, 0.014, { s: 1 }), 0, 0.125, 0)), GD); c.shiny(p(mv(rbox(0.036, 0.03, 0.02, 0.014, { s: 1, tb: 0.6 }), 0, -0.32, 0)), GD);   // 칼집
    c.shiny(p(mv(rbox(0.034, 0.03, 0.007, 0.005, { s: 1 }), 0, 0.16, 0)), 0xd5dde7); c.shiny(p(mv(rbox(0.105, 0.017, 0.021, 0.015, { s: 2 }), 0, 0.195, 0)), GD); c.add(p(mv(cyl(0.017, 0.12, 8), 0, 0.265, 0)), 0x8a2f26); c.shiny(p(mv(ball(0.031, 9, 6), 0, 0.345, 0)), GD);
  };
  BACK.axe = c => {
    const p = diag(c, 0.8, 0.27, 0.035); sash(c, 1); c.add(p(mv(cyl(0.018, 0.72, 8), 0, 0, 0)), WD2); for (const y of [-0.3, -0.24, -0.18]) c.add(p(mv(cyl(0.022, 0.03, 8), 0, y, 0)), LE2);
    const B = [[0.02, 0.05], [0.075, 0.058], [0.14, 0.115], [0.158, 0.05], [0.162, -0.02], [0.15, -0.085], [0.075, -0.035], [0.02, -0.035]], blade = (k, col) => { const n = B.length, O = B.slice().reverse(), m = grid([O.map(([x, y]) => [x * k, 0.008, -y]), O.map(([x, y]) => [x * k, -0.008, -y])], true); T.capFan(m, O.map((_, j) => j), true); T.capFan(m, O.map((_, j) => n + j), false); rot(m, HPI, 0, 0); return [mv(m, 0, 0.26, 0), col]; };
    for (const s of [1, -1]) { const [m, col] = blade(1, 0xc7d0db); if (s < 0) X(m, -1, 1, 1); c.shiny(p(m), col); } c.shiny(p(mv(rbox(0.034, 0.055, 0.026, 0.016, { s: 1 }), 0, 0.27, 0)), DS); c.shiny(p(mv(cone(0.02, 0.06, 7), 0, 0.35, 0)), DS);
  };
  BACK.bowb = c => {
    sash(c, 1); const p = diag(c, 0.62, 0.3, 0.05, 0.03), P = []; for (let i = 0; i <= 10; i++) { const a = -1.12 + i * 0.224, tip = Math.abs(i - 5) / 5; P.push([0.3 * Math.cos(a) - 0.19, 0.4 * Math.sin(a), 0, lerp(0.021, 0.01, tip), lerp(0.025, 0.012, tip)]); }
    c.add(p(sweep(P, 7, { cap: 0.6 })), WD); c.add(p(mv(rbox(0.026, 0.055, 0.03, 0.02, { s: 1 }), 0.11, 0, 0)), LE2); const e = P[0]; c.add(p(mv(cyl(0.0045, e[1] * -2, 4), e[0], 0, 0)), CRM); for (const s of [-1, 1]) c.shiny(p(mv(ball(0.016, 7, 4), e[0], s * e[1], 0)), GD);
  };
  BACK.barrel = c => {
    const y0 = 0.08, y1 = 0.45, h = (y1 - y0) / 2, y = (y0 + y1) / 2, R = 0.145, zb = c.depth(y0, y1, R, 0.25, { min: 0.16 }), z = zb + R * 0.86, pr = (k = 0) => [[0.8, -1], [0.93, -0.6], [1, 0], [0.93, 0.6], [0.8, 1]].map(([r, v]) => [R * r + k, v * h]);
    const n = 16, m = rev(pr(), n, { capB: true, capT: true }); c.add(X(m, 1, 1, 0.86, 0, y, z), WD); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; c.add(X(rbox(0.004, h * 0.86, 0.003, 0.002, { s: 1 }), 1, 1, 1, Math.sin(a) * R * 0.955, y, z + Math.cos(a) * R * 0.955 * 0.86, 0, a, 0), WD2); }
    for (const v of [-0.62, 0.62]) c.shiny(X(rev([[R * 0.93 + 0.004, -0.017], [R * 0.93 + 0.008, 0], [R * 0.93 + 0.004, 0.017]], n), 1, 1, 0.86, 0, y + v * h, z), DS);
    c.add(c.soft(sweep([[0.02, y1 - 0.01, z, 0.009], [0.035, y1 + 0.03, z - 0.02, 0.008], [0.02, y1 + 0.055, z - 0.05, 0.007]], 5)), 0xe2d2a8); c.glow(c.soft(mv(ball(0.02, 7, 5), 0.018, y1 + 0.063, z - 0.055)), LAVA);
    for (const s of [-1, 1]) for (const k of [1, -1]) c.add(c.soft(strapOn(c, s * 0.14, 0.53, s * 0.17, 0.12, 0.04, k, 0.012)), LE2);
  };
  BACK.hammer = c => {
    const p = diag(c, -0.8, 0.26, 0.055); sash(c, -1); c.add(p(mv(cyl(0.02, 0.74, 8), 0, 0, 0)), WD2); for (const y of [-0.32, -0.25, -0.18]) c.add(p(mv(cyl(0.025, 0.034, 8), 0, y, 0)), LE2);
    c.shiny(p(mv(rbox(0.1, 0.06, 0.052, 0.018, { s: 2 }), 0, 0.33, 0)), DS); for (const s of [-1, 1]) c.shiny(p(mv(rbox(0.026, 0.074, 0.064, 0.02, { s: 2 }), s * 0.108, 0.33, 0)), ST); c.shiny(p(mv(rbox(0.03, 0.068, 0.058, 0.012, { s: 1 }), 0, 0.33, 0)), GD);
  };
  BACK.banner = c => {
    holder(c); const L = 1.42, q = pole(c, 0, 0.02, L, 0, [[L, 0.03]]), p = q.put; c.add(p(mv(cyl(0.017, L, 7), 0, L / 2, 0)), WD2); c.shiny(p(mv(ball(0.026, 8, 5), 0, L, 0)), GD); c.shiny(p(mv(cone(0.022, 0.09, 7), 0, L + 0.015, 0)), GD);
    c.kids.push((f, pv) => {
      const G = new T.Group(); G.position.set(...q.p); G.rotation.x = -q.be; pv.add(G); const F = new T.Group(); F.position.set(0, L - 0.25, 0); G.add(F);
      const cloth = z => { const N = 6; return grid(Array.from({ length: 5 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => { const u = i / N, cut = j === 0 && i === N ? 0 : 0; return [0.015 + 0.44 * u - (j === 2 && i === N ? 0.09 : j === 1 || j === 3 ? (i === N ? 0.045 : 0) : 0), -0.2 + j * 0.1 + cut, 0.022 * Math.sin(u * 5.5) * u + z]; })), false, z < 0); };
      F.add(bake('banner', () => [[cloth(0.004), RED], [cloth(-0.004), RED], ...[0.02, -0.03].map(z => [X(rbox(0.05, 0.05, 0.008, 0.007, { s: 1 }), 1, 1, 1, 0.2, 0, z, 0, 0, Q4), GD])]));
      T.K.addAnim(f, (t, m) => { F.rotation.y = 0.25 + Math.sin(t * (m ? 9 : 2.5)) * (m ? 0.3 : 0.12) + (m ? 0.55 : 0); });
    });
  };

  // ───────── 머리 ─────────
  // 옆과 뒤를 짧게 깎고(살이 비치는 색) 위만 남긴 머리. fade: 남긴 머리가 시작되는 높이
  const crop = (h, fade = 0.125, G = 0.022, GT = 0.038, line = LN.short) => { h.slim = true; h.cap(line, { G: 0.007, GT: 0.01, ti: -0.012 }).shell = true; const L = h.v[h.v.length - 1]; if (L) L[1] = 'I'; if (h.cov) return false; h.cap(d => fade + (d < 50 ? 0.012 : 0) - 0.02 * sm((d - 120) / 60), { G, GT, ti: 0.002 }); return true; };
  const top = (h, x, z, y = 0) => h.H.B + 0.038 + y - 0.6 * Math.max(0, Math.abs(x) - 0.13) - 0.5 * Math.max(0, Math.abs(z) - 0.13);
  const lock = (h, P, n = 7) => h.add(sweep(P, n, { cap: 0.5 }));
  HAIR.basic = h => { h.cap(LN.short); h.bangs('swept'); };                                  // 머리를 고르지 않은 사람의 기본 머리(남자, 여자)
  HAIR.basicf = h => { h.cap(LN.bob, { follow: true, K: 4 }); h.bangs('swept', -1); };
  HAIR.buzz = h => { h.slim = true; h.cap(LN.short, { G: 0.009, GT: 0.012 }); for (const q of h.v) q[1] = 'I'; };
  HAIR.crop = h => { if (!crop(h)) return; for (let i = 0; i < 5; i++) h.tuft(-0.144 + i * 0.072, 0.112 + (i % 2) * 0.008, 0.041, 0.09, 0, { tb: 0.85, th: 0.02 }); };
  HAIR.neat = h => { if (!crop(h, 0.115, 0.026, 0.046)) return; for (const [x, y, t] of [[-0.14, 0.105, -14], [-0.07, 0.095, -9], [0, 0.09, 0], [0.07, 0.095, 9], [0.14, 0.105, 14]]) h.tuft(x, y, 0.045, 0.12, t, { tb: 0.55 }); };
  HAIR.sidep = h => { if (!crop(h, 0.11, 0.024, 0.044)) return; for (let i = 0; i < 5; i++) { const z = 0.19 - i * 0.085, y = top(h, 0, z, 0.012 - i * 0.002); lock(h, [[-0.13, y - 0.01, z, 0.03, 0.045], [0, y + 0.018, z + 0.01, 0.034, 0.05], [0.14, y - 0.005, z, 0.034, 0.05], [0.235, y - 0.075, z - 0.01, 0.026, 0.045]]); } h.tuft(0.08, 0.095, 0.12, 0.09, -14, { tb: 0.75 }); h.top = h.H.B + 0.08; };
  HAIR.slick = h => { h.cap(LN.tied, { G: 0.02, GT: 0.034 }); if (h.cov) return; for (let i = 0; i < 6; i++) { const x = -0.17 + i * 0.068, k = Math.abs(x) * 0.35; lock(h, [[x * 0.96, 0.155 - k * 0.3, 0.222, 0.032, 0.016], [x, h.H.B + 0.028 - k * 0.5, 0.13, 0.037, 0.024], [x, h.H.B + 0.034 - k * 0.5, -0.05, 0.037, 0.024], [x * 0.95, 0.14, -0.222, 0.036, 0.022], [x * 0.75, -0.02, -0.25, 0.026, 0.014]]); } };
  HAIR.quiff = h => { if (!crop(h, 0.12, 0.024, 0.042)) return; const B = h.H.B; for (const [x, w, hh, a] of [[-0.135, 0.055, 0.11, 0.2], [-0.045, 0.06, 0.15, 0.07], [0.05, 0.06, 0.16, -0.05], [0.14, 0.055, 0.12, -0.22]]) lock(h, [[x, 0.14, 0.215, w, 0.035], [x, B + 0.03, 0.225, w * 1.02, 0.05], [x * 1.02, B + hh * 0.72, 0.17, w * 0.95, 0.055], [x, B + hh * 0.78, 0.07, w * 0.75, 0.045], [x, B + 0.04, -0.04, w * 0.6, 0.03]], 8); h.top = B + 0.15; h.bumps = [-0.1, 0, 0.1].map(x => ({ x, y: B + 0.07, z: 0.14, r: 0.08, lift: true })); };
  HAIR.under = h => { if (!crop(h, 0.15, 0.034, 0.062)) return; for (const [x, y, w, l, t] of [[-0.15, 0.115, 0.06, 0.12, -20], [-0.06, 0.09, 0.065, 0.15, -20], [0.04, 0.06, 0.07, 0.18, -20], [0.15, 0.03, 0.07, 0.21, -20]]) h.tuft(x, y, w, l, t, { tb: 0.5, th: 0.032 }); h.top = h.H.B + 0.07; };
  const BOWL = lineOf([[0, 0.042], [50, 0.036], [72, 0.01], [110, -0.02], [180, -0.045]]);
  HAIR.bowl = h => { h.cap(BOWL, { G: 0.032, GT: 0.044, K: 5, fl: u => 0.016 * Math.sin(PI * Math.min(1, u * 1.1)) }); const b = h.H.band(0, 0, 0.012, -0.012, { lo: d => LN.short(d) - 0.01, hi: d => Math.max(LN.short(d), BOWL(d) + 0.01), n: 1 }); h.add(b, 'I'); };
  HAIR.tonsure = h => { h.slim = true; h.add(h.H.band(0, 0, 0.032, -0.012, { lo: d => lerp(0.085, LN.short(d) - 0.01, sm((d - 20) / 50)), hi: d => 0.158, n: 4 })); for (let i = 0; i < 12; i++) { const d = -160 + i * 29; if (Math.abs(d) > 58) continue; h.tuft(Math.sin(d * PI / 180) * 0.25, 0.082, 0.036, 0.075, d * 0.12, { tb: 0.8, th: 0.02 }); } };
  HAIR.topknot = h => { h.cap(LN.tied, { G: 0.018, GT: 0.03 }); if (h.cov) return; const y = h.H.B + 0.045; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2; lock(h, [[Math.sin(a) * 0.2, h.H.B - 0.04, Math.cos(a) * 0.19 - 0.02, 0.05, 0.016], [Math.sin(a) * 0.1, h.H.B + 0.03, Math.cos(a) * 0.1 - 0.05, 0.036, 0.016]], 6); } h.add(mv(cyl(0.056, 0.035, 10), 0, y, -0.06), LE2); h.add(mv(X(ball(1, 10, 6), 0.085, 0.075, 0.085), 0, y + 0.075, -0.06)); lock(h, [[0, y + 0.12, -0.08, 0.04, 0.03], [0.03, y + 0.15, -0.13, 0.03, 0.022], [0.05, y + 0.12, -0.18, 0.012, 0.01]], 6); h.top = y + 0.16; h.bumps = [{ x: 0, y: y + 0.07, z: -0.06, r: 0.09, lift: true }]; };
  HAIR.crownb = h => { h.cap(LN.tied); h.bangs('swept'); if (h.cov) return; const n = 20, H = h.H; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = T.rrect(H.A + 0.012, H.C + 0.012, H.r + 0.012, a * 180 / PI), y = 0.205 - 0.02 * Math.cos(a) + (i % 2 ? 0.012 : -0.008); h.add(X(ball(1, 8, 5), 0.05, 0.036, 0.036, q[0] * 0.94, y, q[1] * 0.94, 0, Math.atan2(q[2], q[3]), i % 2 ? 0.55 : -0.55)); } };
  const frontBraid = (h, s, x, z, n, tie = LE) => { const P = []; for (let i = 0; i <= n; i++) P.push([x + (i % 2 ? 0.008 : -0.008) * s, -0.245 - i * 0.04, z, i % 2 ? 0.033 : 0.045, i % 2 ? 0.028 : 0.037]); h.hangAdd(sweep(P, 8, { cap: 0.5 })); const y = -0.245 - n * 0.04 - 0.02; h.hangAdd(mv(X(ball(1, 8, 4), 0.036, 0.024, 0.032), x, y, z), tie); h.hangAdd(sweep([[x, y - 0.01, z, 0.028, 0.024], [x, y - 0.055, z, 0.014, 0.012]], 6)); };
  HAIR.warrior = h => { h.cap((d, q) => LN.long(d) + (d > 66 && d < 128 ? (q.i % 2 ? 0.012 : -0.012) : 0)); h.bangs('messy'); h.curtain(-0.42, { tips: 5, wave: 1 }); for (const s of [-1, 1]) frontBraid(h, s, s * (h.W - 0.06), 0.165, 4); };
  HAIR.frost = h => {
    h.col = 0xbfe4f7; h.cap((d, q) => LN.long(d) + (d > 66 && d < 128 ? (q.i % 2 ? 0.014 : -0.014) : 0)); h.bangs('spike'); h.curtain(-0.44, { tips: 5 }); if (h.cov) return; const SP = [[0, 0.03, 0.15, 0, 0.3], [-0.13, 0.02, 0.1, -0.35, 0.24], [0.13, 0.02, 0.1, 0.35, 0.24], [0, -0.13, -0.4, 0, 0.3], [-0.14, -0.13, -0.45, -0.4, 0.24], [0.14, -0.13, -0.45, 0.4, 0.24]];
    for (const [x, z, a, b, l] of SP) h.p.push([X(facet(cone(0.075, l, 6)), 1, 1, 1, x, h.yt - 0.04, z, a, 0, -b), 0xeafaff]); h.top = h.yt + 0.24; h.bumps = SP.map(([x, z]) => ({ x, y: h.yt, z, r: 0.08 })); h.kids.push(f => T.K.addTwinks(f, f.hc, [[0.27, 0.27, 0.16], [-0.25, 0.33, 0.1], [0.05, 0.45, 0.02], [-0.28, -0.02, 0.18]], T.K.TWK, 0.8));
  };

  // ───────── 얼굴. 자리는 머리 가운데 기준(눈 ±0.105, -0.03 · 입 -0.13) ─────────
  const HI = '#3a2a20', ell2 = (g, L, col) => L.forEach(([a, b, r]) => g.ell(a, b, r, r, col));
  const brow = (g, k = 1, w = 0.017, col = g.INK) => { g.x.strokeStyle = col; g.both(s => g.line(w, s * 0.152, 0.034 + 0.005 * k, s * 0.058, 0.036 - 0.0105 * k)); g.x.strokeStyle = g.INK; };
  const flat = (g, w = 0.034, y = -0.13) => g.line(g.F.mt * 0.95, -w, y, w, y);
  const cut = (g, w, ...p) => { g.x.strokeStyle = '#b4544a'; g.line(w, ...p); g.x.strokeStyle = g.INK; };
  const bush = (g, col) => { const x = g.x; x.fillStyle = col; x.beginPath(); x.moveTo(-0.262, -0.04); x.lineTo(-0.262, -0.262); x.lineTo(0.262, -0.262); x.lineTo(0.262, -0.04); x.quadraticCurveTo(0.2, -0.105, 0.105, -0.092); x.quadraticCurveTo(0.04, -0.078, 0, -0.098); x.quadraticCurveTo(-0.04, -0.078, -0.105, -0.092); x.quadraticCurveTo(-0.2, -0.105, -0.262, -0.04); x.fill(); g.rrf('#1a1210', -0.04, -0.158, 0.08, 0.024, 0.0115); };
  const glow = (g, rgb, core) => { const x = g.x; g.both(s => { const cx = s * g.F.ex, cy = g.F.ez, r = x.createRadialGradient(cx, cy, 0, cx, cy, 0.075); r.addColorStop(0, rgb + '.95)'); r.addColorStop(0.45, rgb + '.55)'); r.addColorStop(1, rgb + '0)'); g.ell(cx, cy, 0.075, 0.075, r); g.ell(cx, cy, 0.025, 0.036, core); }); };
  FACE[''] = g => { g.eyes(); brow(g, 0.5, 0.013); flat(g, 0.03); };   // 아무것도 안 고른 얼굴
  FACE.stern = g => { g.eyes(); brow(g, 1.6); flat(g); };
  FACE.smirk = g => { g.eyes(); brow(g, -0.6, 0.013); g.smirk(); };
  FACE.glare = g => { const x = g.x; g.eyes(); g.both(s => { x.fillStyle = '#f0c49a'; x.beginPath(); x.moveTo(s * 0.165, 0.03); x.lineTo(s * 0.165, 0.008); x.lineTo(s * 0.055, -0.022); x.lineTo(s * 0.055, 0.03); x.closePath(); x.fill(); g.line(0.021, s * 0.158, 0.014, s * 0.056, -0.018); }); flat(g, 0.03); };
  FACE.tired = g => { const x = g.x; x.strokeStyle = 'rgba(96,64,110,.5)'; g.both(s => g.arc(0.011, s * g.F.ex, g.F.ez - 0.012, 0.05, 1.15 * PI, 1.85 * PI)); x.strokeStyle = g.INK; g.eyes(); g.both(s => { x.fillStyle = '#e6b78c'; x.fillRect(s * g.F.ex - 0.042, -0.018, 0.084, 0.036); g.line(0.014, s * g.F.ex - 0.038, -0.018, s * g.F.ex + 0.038, -0.018); }); g.ell(0, -0.132, 0.017, 0.012, g.INK); };
  FACE.grit = g => { g.eyes(); brow(g, 3, 0.02); g.rrf(g.INK, -0.064, -0.17, 0.128, 0.066, 0.02); g.rrf('#f7f2ea', -0.054, -0.16, 0.108, 0.046, 0.012); for (const a of [-0.027, 0, 0.027]) g.line(0.005, a, -0.16, a, -0.114); g.line(0.005, -0.054, -0.137, 0.054, -0.137); };
  FACE.soot = g => { ell2(g, [[-0.17, -0.075, 0.048], [0.165, 0.09, 0.04], [0.15, -0.13, 0.036], [-0.07, 0.13, 0.042], [-0.14, -0.11, 0.03], [0.04, -0.19, 0.034], [0.19, 0.06, 0.028]], 'rgba(58,48,42,.42)'); g.eyes(); brow(g, 0.6); flat(g); };
  FACE.scar = g => { g.eyes(); brow(g, 1.4); flat(g); cut(g, 0.014, 0.135, 0.095, 0.085, -0.105); for (const [a, b] of [[0.122, 0.055], [0.111, 0.015], [0.094, -0.078]]) cut(g, 0.008, a - 0.022, b + 0.005, a + 0.022, b - 0.005); };
  FACE.wrap = g => { const x = g.x; g.eye(-1); if (g.fem) g.lash(-1); g.poly('#efe6d3', [-0.262, 0.135, 0.262, 0.018, 0.262, -0.098, -0.262, 0.052]); x.strokeStyle = '#c2b28f'; g.line(0.007, -0.262, 0.108, 0.262, -0.02); g.line(0.007, -0.262, 0.08, 0.262, -0.06); x.strokeStyle = g.INK; flat(g); };
  FACE.patch = g => { g.eye(-1); if (g.fem) g.lash(-1); g.line(0.016, -0.15, 0.04, -0.06, 0.03); g.line(0.012, -0.262, 0.115, 0.07, 0.012); g.line(0.012, 0.14, 0.004, 0.262, 0.03); const x = g.x; x.fillStyle = g.INK; x.beginPath(); x.moveTo(0.045, 0.016); x.lineTo(0.165, 0.016); x.quadraticCurveTo(0.165, -0.09, 0.105, -0.094); x.quadraticCurveTo(0.045, -0.09, 0.045, 0.016); x.fill(); x.strokeStyle = 'rgba(255,255,255,.22)'; g.line(0.007, 0.068, 0, 0.142, 0); x.strokeStyle = g.INK; g.smirk(); };
  FACE.goatee = g => { g.eyes(); brow(g, 0.8, 0.015); const x = g.x; x.fillStyle = HI; x.beginPath(); x.moveTo(-0.062, -0.15); x.quadraticCurveTo(0, -0.168, 0.062, -0.15); x.lineTo(0.05, -0.262); x.lineTo(-0.05, -0.262); x.closePath(); x.fill(); g.both(s => { x.beginPath(); x.moveTo(0, -0.094); x.quadraticCurveTo(s * 0.045, -0.084, s * 0.076, -0.112); x.quadraticCurveTo(s * 0.04, -0.108, 0, -0.114); x.fill(); }); flat(g, 0.026, -0.132); };
  FACE.paint = g => { g.x.fillStyle = 'rgba(168,40,36,.9)'; g.x.fillRect(-0.262, -0.072, 0.524, 0.082); g.both(s => { g.rrf('rgba(168,40,36,.9)', s * 0.17 - 0.011, -0.172, 0.022, 0.086, 0.01); g.rrf('rgba(168,40,36,.9)', s * 0.128 - 0.011, -0.146, 0.022, 0.06, 0.01); }); g.eyes(); brow(g, 2.2); flat(g); };
  FACE.cuts = g => { g.eyes(); brow(g, 1.8); flat(g); cut(g, 0.013, -0.2, -0.085, -0.13, -0.125); cut(g, 0.013, -0.06, 0.13, 0.03, 0.1); cut(g, 0.012, 0.13, -0.09, 0.19, -0.135); cut(g, 0.012, 0.14, -0.14, 0.185, -0.085); g.ell(-0.165, 0.07, 0.03, 0.024, 'rgba(120,70,130,.32)'); };
  FACE.monocle = g => { g.eyes(); brow(g, -0.6, 0.013); g.smirk(); g.ell(0.105, -0.03, 0.066, 0.066, 'rgba(205,232,255,.26)'); g.x.strokeStyle = '#d2a637'; g.arc(0.013, 0.105, -0.03, 0.066, 0, 2 * PI); g.x.lineWidth = 0.007; g.x.beginPath(); g.x.moveTo(0.16, -0.07); g.x.quadraticCurveTo(0.235, -0.14, 0.215, -0.262); g.x.stroke(); g.x.strokeStyle = g.INK; };
  FACE.beard = g => { g.eyes(); brow(g, 1, 0.021, HI); bush(g, HI); };
  FACE.elder = g => { g.eyes(); g.x.strokeStyle = 'rgba(90,60,40,.38)'; g.line(0.007, -0.075, 0.12, 0.075, 0.12); g.line(0.007, -0.05, 0.092, 0.05, 0.092); g.both(s => g.line(0.007, s * 0.17, -0.055, s * 0.196, -0.072)); brow(g, 0.6, 0.027, '#e6e2da'); bush(g, '#e6e2da'); };
  FACE.rune = g => { g.eyes(); brow(g, 1); flat(g); g.x.strokeStyle = '#4fc6ff'; g.line(0.011, -0.175, -0.082, -0.175, -0.162); g.line(0.011, -0.175, -0.095, -0.142, -0.113); g.line(0.011, -0.175, -0.125, -0.142, -0.143); g.line(0.011, 0.165, -0.082, 0.165, -0.162); g.line(0.011, 0.137, -0.11, 0.193, -0.11); g.poly(null, [0, 0.135, 0.03, 0.1, 0, 0.065, -0.03, 0.1], 0.011); g.x.strokeStyle = g.INK; };
  FACE.ice = g => { glow(g, 'rgba(96,200,255,', '#f0ffff'); brow(g, 1.6, 0.018); flat(g); };
  FACE.thunder = g => { glow(g, 'rgba(255,200,40,', '#fffbe0'); g.x.strokeStyle = '#ffce2e'; g.both(s => g.poly2 ? 0 : g.line(0.01, s * 0.165, -0.012, s * 0.205, 0.022, s * 0.19, -0.02, s * 0.236, 0.008)); g.x.strokeStyle = g.INK; brow(g, 2.4, 0.019); flat(g); };
  FACE.flame = g => { const x = g.x; g.both(s => { for (const [col, k] of [['#e8321a', 1], ['#ff9a2a', 0.7], ['#fff08a', 0.38]]) { x.fillStyle = col; x.save(); x.translate(s * g.F.ex, g.F.ez - 0.048); x.scale(0.0046 * k, -0.0046 * k); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-11, 0, -11, -9, -6, -14); x.quadraticCurveTo(-5, -10, -3, -10); x.quadraticCurveTo(-3, -18, 3, -23); x.quadraticCurveTo(2, -15, 6, -12); x.bezierCurveTo(11, -7, 9, 0, 0, 0); x.fill(); x.restore(); } g.line(0.02, s * 0.16, 0.08, s * 0.06, 0.036); }); flat(g, 0.036); };   // 웃는 입은 안 어울려서 일자 입(사용자 2026-12-26)
}

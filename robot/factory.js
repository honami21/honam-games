// 공장 꾸미기: 블렌더 모형을 놓고, 움직이는 것(팔, 벨트, 화면, 불빛)을 더함
import * as THREE from './three.module.min.js';
import { geo, mat, mesh, lite } from './blend.js?v=1';
export function build({ world, anim, E, glow, mkRng, HX, HZ, RH, WT, PADS, PILLARS, ROOMS, WALLS, DOORS, PARTS, PT, add }) {
  const big = mat({ scale: .45, grime: .16 }), lit = mat({ glow: 1.6, grime: 0 }), sky = mat({ glow: 1.5, grime: 0 }), lamp = mat({ glow: 3, grime: 0 }), box = mat({ grime: .06 });
  const K = {}, put = (k, m = big, sh = true, x = 0, y = 0, z = 0, ry = 0, p = world) => { const o = K[k] = mesh(p, geo(k), m, sh); o.position.set(x, y, z); o.rotation.y = ry; return o; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g, t, m: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) }; };
  const plane = (p, w, h, m, x, y, z, ry = 0) => { const o = add(p, new THREE.PlaneGeometry(w, h), m, x, y, z, false); o.rotation.y = ry; o.receiveShadow = false; return o; };

  // ----- 움직이지 않는 것 -----
  for (const k of ['line', 'press', 'racks', 'stacks', 'tanks', 'gen', 'comp', 'servers', 'vault', 'ptable', 'desk']) put(k);
  for (const k of ['wallN', 'wallS', 'wallW', 'wallE', 'top']) put(k, big, false);
  for (const k of ['wallNE', 'wallSE', 'wallWE', 'wallEE', 'topE']) put(k, sky, false);
  for (const k of ['screens', 'pressE', 'genE', 'compE', 'valveE', 'vlight']) put(k, lit, false);
  const PIL = PILLARS.map(([x, z]) => ({ b: [x - .5, x + .5, z - .5, z + .5], h: 9, o: [put('pillar', big, true, x, 0, z)] }));
  for (const [x, z, ry] of [[-22, -19.35, 0], [24, -19.35, 0], [27.35, -12, -Math.PI / 2]]) { put('cab', big, true, x, 0, z, ry); put('cabE', lit, false, x, 0, z, ry); }
  put('fork', big, true, 21.3, 0, -3, -.5);
  for (const x of [-21, -7, 7, 21]) for (const z of [-13, -4.5, 4.5, 13]) { put('lamp', big, false, x, 8.5, z); put('lampE', lamp, false, x, 8.5, z); glow(world, 0xffe9c0, 3.2, x, 8.2, z, .55); }
  const part = mat({ scale: .45, grime: .12 }), pre = mat(), HIDE = []; pre.colorWrite = false; pre.transparent = true;     // pre: 비쳐 보일 때 안쪽 면이 겹쳐 보이지 않게 깊이만 먼저
  PARTS.forEach(([ax, c, a, b], i) => { const o = put('part' + i, part), q = put('part' + i, pre, false); q.renderOrder = -1; HIDE.push({ b: ax === 'x' ? [a, b, c - PT, c + PT] : [c - PT, c + PT, a, b], h: RH, o: [o, q] }); });
  // 카메라가 안으로 들어가면 잠깐 감출 것들 (속이 보이지 않게)
  HIDE.push({ b: [14, 19, -12.6, -7.4], h: 3.6, o: [K.press, K.pressE] }, { b: [-10.4, -7.6, 1.6, 4.4], h: 4.8, o: [K.tanks] }, { b: [-13.2, -10.8, 1.8, 4.2], h: 3.8, o: [K.tanks] }, ...PIL);

  // ----- 벨트 -----
  const belt = { boxes: [] };
  const bt = canvas(128, 128, g => { g.fillStyle = '#26292f'; g.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 16) { g.fillStyle = '#1b1d22'; g.fillRect(x, 0, 3, 128); g.fillStyle = '#353941'; g.fillRect(x + 3, 0, 2, 128); } g.fillStyle = '#454a54'; g.fillRect(0, 0, 7, 128); g.fillStyle = '#15171b'; g.fillRect(7, 0, 3, 128); g.fillStyle = 'rgba(200,170,60,.55)'; g.fillRect(0, 7, 128, 3); g.fillRect(0, 118, 128, 3); }).t;
  bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(30, 1); bt.anisotropy = 8;
  const top = add(world, new THREE.PlaneGeometry(30.5, 1.38), new THREE.MeshStandardMaterial({ map: bt, roughness: .8 }), -1.25, .858, -10, false); top.rotation.x = -Math.PI / 2;
  anim.push((tm, dt) => { bt.offset.x -= dt * .8 * (30 / 30.5); });
  function beltBox(x) { const m = mesh(world, geo('~crate'), box); m.position.set(x, 1.02, -10 + (Math.random() - .5) * .3); m.rotation.y = (Math.random() - .5) * .5; belt.boxes.push(m); }
  for (let x = -12; x < 13; x += 5.5) beltBox(x);
  anim.push((tm, dt) => { for (let i = belt.boxes.length - 1; i >= 0; i--) { const b = belt.boxes[i]; b.position.x += dt * .8; if (b.position.x > 13.75) { world.remove(b); belt.boxes.splice(i, 1); } } });
  for (let i = 0; i < 3; i++) { const l = add(world, new THREE.SphereGeometry(.09, 12, 8), E([0xff4d4d, 0xffc93c, 0x53f0a0][i], 3), 14.6 + i * .35, 2.75, -7.40, false); anim.push(tm => { l.material.emissiveIntensity = (Math.floor(tm * 2 + i) % 3 === 0) ? 4 : .5; }); }

  // ----- 용접 팔 두 대 -----
  for (const ax of [-7, 5]) {
    const G = (p, y) => { const g = new THREE.Group(); g.position.y = y; p.add(g); return g; }, base = G(world, 1); base.position.set(ax, 1, -12.3);
    const a1 = G(base, .34), a2 = G(a1, 1.5), a3 = G(a2, 1.3); mesh(base, geo('armB'), big); mesh(a1, geo('arm1'), big); mesh(a2, geo('arm2'), big); mesh(a3, geo('arm3'), big);
    const tip = add(a3, new THREE.SphereGeometry(.035, 8, 6), E(0xffa040, 4), 0, .5, 0, false), sp = glow(a3, 0xffb060, .9, 0, .5, 0, 0), off = ax * .37;
    anim.push(tm => {
      const k = (tm * .42 + off) % 1, w = k < .5 ? 0 : Math.sin((k - .5) * 2 * Math.PI);   // 반은 쉬고 반은 숙여 작업
      base.rotation.y = Math.sin(tm * .42 * 2 * Math.PI + off) * .5; a1.rotation.x = .35 + w * .5; a2.rotation.x = 1.1 + w * .45; a3.rotation.x = .5;
      const weld = w > .8; tip.material.emissiveIntensity = weld ? 3 + Math.sin(tm * 60) * 2 : .3; sp.material.opacity = weld ? .5 + Math.sin(tm * 47) * .3 : 0;
    });
  }
  // ----- 북쪽 벽 큰 화면 -----
  { const q = canvas(512, 160, () => {}), g = q.g; plane(world, 9, 2.8, q.m, -1, 3.6, -HZ + .46); let last = -1;
    anim.push(tm => {
      const n = Math.floor(tm * 2); if (n === last) return; last = n; g.fillStyle = '#07141c'; g.fillRect(0, 0, 512, 160);
      g.fillStyle = '#6fe3ff'; g.font = '700 34px Fredoka, sans-serif'; g.textBaseline = 'top'; g.fillText('LINE A', 18, 14); g.fillStyle = '#53f0a0'; g.fillText(String(1200 + n).padStart(5, '0'), 380, 14);
      for (let i = 0; i < 24; i++) { const h = 20 + ((Math.sin(i * 1.7 + n * .6) + 1) * 34); g.fillStyle = i % 6 === (n % 6) ? '#ffc93c' : '#2aa6c9'; g.fillRect(18 + i * 20, 146 - h, 13, h); } q.t.needsUpdate = true;
    }); }

  // ----- 충전 자리 -----
  const padRings = [];
  for (const z of PADS) {
    put('charger', big, true, -25.3, 0, z);
    const bar = plane(world, .16, 1.2, E(0x53f0c8, 2.2), -26.50, 1.2, z, Math.PI / 2), ring = add(world, new THREE.TorusGeometry(.62, .032, 6, 40), E(0x53f0c8, 2), -25.3, .055, z, false); ring.rotation.x = Math.PI / 2;
    padRings.push({ ring, gl: glow(world, 0x53f0c8, 2.2, -25.3, .25, z, 0), bar, on: 0 });
  }
  anim.push((tm, dt) => { for (const p of padRings) { const k = p.on ? .6 + Math.sin(tm * 5) * .4 : 0; p.ring.material.emissiveIntensity = 1.2 + k * 3; p.gl.material.opacity = k * .5; p.bar.scale.y = p.on ? .3 + ((tm * .4) % 1) * .7 : 1; } });

  // ----- 제어실 화면 -----
  { const rr = mkRng(5), btn = canvas(256, 64, g => { g.fillStyle = '#10141b'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff5a5a', '#ffc93c', '#53f0a0', '#6fe3ff', '#e9f1ff'][rr() * 5 | 0]; g.fillRect(8 + (i % 20) * 12, 10 + ((i / 20) | 0) * 26, 8, 14); } }).m;
    for (const x of [-6, -3, 0, 3, 6]) {
      const p = plane(world, 1.8, .5, btn, x, 1.093, 18.36); p.rotation.set(-Math.PI / 2, 0, 0);
      const col = ['#6fe3ff', '#53f0a0', '#ffc93c'][Math.abs(x / 3) % 3], s = canvas(256, 160, g => { g.fillStyle = '#06121a'; g.fillRect(0, 0, 256, 160); g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 24; i++) { const y = 80 + Math.sin(i * .9 + x) * 28 + (rr() - .5) * 30; i ? g.lineTo(10 + i * 10, y) : g.moveTo(10, y); } g.stroke(); g.fillStyle = col; for (let i = 0; i < 5; i++) g.fillRect(14 + i * 48, 132, 34, 12); }).m;
      const t = new THREE.Group(); t.position.set(x, 1.77, 19.17); t.rotation.x = .18; world.add(t); plane(t, 1.54, .98, s, 0, 0, -.054, Math.PI);
    }
    const ws = canvas(1024, 256, g => { g.fillStyle = '#06121a'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#1e4a5e'; g.lineWidth = 2; for (let i = 0; i < 16; i++) g.strokeRect(20 + (i % 8) * 124, 20 + ((i / 8) | 0) * 112, 110, 96); for (let i = 0; i < 16; i++) { const bx = 26 + (i % 8) * 124, by = 26 + ((i / 8) | 0) * 112; for (let k = 0; k < 6; k++) { const h = 10 + rr() * 60; g.fillStyle = k === 2 ? '#ffc93c' : '#2aa6c9'; g.fillRect(bx + k * 16, by + 84 - h, 10, h); } } });
    plane(world, 13, 3.2, ws.m, 0, 4.4, HZ - .30, Math.PI); }

  // ----- 방: 벽, 문, 지붕, 이름표 -----
  const WALLG = [], ACC = { '제어실': 0x6fe3ff, '서버실': 0x53f0a0, '보관실': 0xffa040, '충전실': 0xc49bff }, mR = ROOMS.map(r => mat({ paint: ACC[r.name], scale: .45, grime: .14, glow: 1.6 })), labels = [], WG = {};
  const draw = (g, txt, col) => { g.fillStyle = '#141a24'; g.fillRect(0, 0, 512, 192); g.strokeStyle = col; g.lineWidth = 13.4; g.strokeRect(11.5, 11.5, 489, 169); g.fillStyle = col; g.font = "120px 'Do Hyeon', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 103); };
  for (const o of WALLS) if (!WG[o.key]) {                // 벽 줄마다 한 덩어리: 방 안에서 볼 때 카메라 쪽 벽은 걷어 냄
    const r = ROOMS[o.ri], g = WG[o.key] = new THREE.Group(); world.add(g); g.userData = { room: r, ax: o.ax, c: o.c, sg: (o.ax === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2) > o.c ? 1 : -1 }; mesh(g, geo('rw' + WALLG.length), mR[o.ri]); WALLG.push(g);
  }
  for (const o of WALLS) HIDE.push({ b: o.b, h: RH, o: [WG[o.key]], wall: true });
  ROOMS.forEach((r, i) => {
    const col = ACC[r.name], hex = '#' + col.toString(16).padStart(6, '0'), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, L = canvas(512, 192, g => draw(g, r.name, hex)); labels.push([L, r.name, hex]);
    const roof = r.roof = new THREE.Group(); world.add(roof); mesh(roof, geo('roof' + i), mR[i], false); plane(roof, 4.2, 1.575, L.m, cx, RH + .26, cz).rotation.x = -Math.PI / 2;
    for (const d of DOORS) if (ROOMS[d.ri] === r) for (const k of [-1, 1]) { const X = d.ax === 'x'; plane(WG[d.key], 1.4, .525, L.m, d.x + (X ? 0 : k * (WT + .025)), 2.86, d.z + (X ? k * (WT + .025) : 0), X ? (k > 0 ? 0 : Math.PI) : k * Math.PI / 2); }
    for (let x = r.x0 + 1.5; x < r.x1 - 1; x += 3) for (const z of [r.z0 + .9, r.z1 - .9]) glow(world, col, 2.6, x, 2.7, z, .16);     // 안쪽 벽 등
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const [L, t, c] of labels) { draw(L.g, t, c); L.t.needsUpdate = true; } });   // 글씨체가 늦게 오면 다시

  // ----- 서버실 불, 금고, 시제품 -----
  const led = [0, 1, 2].map(i => { const m = mat({ glow: 2, grime: 0 }); put('led' + i, m, false); return m.userData.U.uS.value; });
  anim.push(tm => { led[0].z = 1.2 + (Math.sin(tm * 9) > 0 ? 2 : 0); led[1].z = 1.2 + (Math.sin(tm * 5.3 + 1) > .3 ? 2 : 0); led[2].z = .6 + (Math.sin(tm * 2.1) > .8 ? 3 : 0); });
  glow(world, 0x53f0a0, 3.5, -22, 1.2, -16.2, .18);
  const wh = put('vwheel', big, false, 26.70, 1.25, -17); anim.push(tm => { wh.rotation.x = Math.sin(tm * .6) * .5; });
  const core = add(world, new THREE.IcosahedronGeometry(.2, 1), E(0x6fe3ff, 3), 22.6, 1.3, -17.1, false), cg = glow(world, 0x6fe3ff, 1.8, 22.6, 1.3, -17.1, .6);
  add(world, new THREE.SphereGeometry(.42, 28, 14, 0, 6.3, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: .2, roughness: .05, metalness: .6 }), 22.6, 1.03, -17.1, false).receiveShadow = false;
  anim.push((tm, dt) => { core.rotation.y += dt * 1.2; core.rotation.x += dt * .7; core.position.y = 1.3 + Math.sin(tm * 2) * .04; cg.material.opacity = .45 + Math.sin(tm * 3) * .15; });

  // ----- 김, 환풍기, 경고등 -----
  const steam = []; for (let i = 0; i < 7; i++) { const s = glow(world, 0xdfe8f2, 1, 0, 0, 0, 0); s.material.blending = THREE.NormalBlending; s.material.fog = true; steam.push({ s, k: i / 7 }); }
  anim.push((tm, dt) => { for (const p of steam) { p.k = (p.k + dt * .22) % 1; const k = p.k; p.s.position.set(-9 + Math.sin(k * 5 + p.k * 3) * .25 * k + k * .6, 5.9 + k * 2.6, 3 + Math.cos(k * 4) * .2 * k); const sc = .5 + k * 2.2; p.s.scale.set(sc, sc, 1); p.s.material.opacity = Math.sin(k * Math.PI) * .22; } });
  const fan = put('fan', big, false, 5, 2.06, 2.5); anim.push((tm, dt) => { fan.rotation.y += dt * 9; });
  const gl = add(world, new THREE.SphereGeometry(.09, 12, 8), E(0xff5a2a, 3), 3.2, 2.24, 3.8, false), gs = glow(world, 0xff6a30, 1.6, 3.2, 2.24, 3.8, .6);
  anim.push(tm => { const k = (Math.sin(tm * 4) + 1) / 2; gl.material.emissiveIntensity = .5 + k * 4; gs.material.opacity = k * .7; });
  for (const [x, z] of [[-16.5, -10], [13.5, -7.4], [-27.2, -4], [15.6, -.4]]) {
    put('beacon', big, true, x, 0, z); const l = add(world, new THREE.CylinderGeometry(.095, .095, .2, 14), E(0xffa020, 3), x, 2.4, z, false), s = glow(world, 0xffa020, 1.8, x, 2.4, z, .5);
    anim.push(tm => { const k = Math.max(0, Math.sin(tm * 3.2 + x)); l.material.emissiveIntensity = .4 + k * 4; s.material.opacity = k * .7; });
  }
  world.traverse(o => { if (!o.isSprite) o.updateMatrix(); });
  return { belt, beltBox, padRings, WALLG, HIDE, PARTM: [part] };
}

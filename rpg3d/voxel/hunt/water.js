// 저절로 움직이는 것: 개울과 웅덩이, 폭포, 홈통에서 떨어지는 물, 물레, 통방아, 굴뚝 연기와 가마솥 김, 순간이동 문의 소용돌이. 들판에는 개울만 있다
import { T, lit, skin, cube, shared } from './lib.js';
const NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`;
/** 물빛 재질. kind 0 흐르는 물(길이, 너비), 1 떨어지는 물(너비, 높이) */
function wet(kind, opt = {}) {
  const m = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, side: kind ? T.DoubleSide : T.FrontSide }); m.defines = opt.soft ? { SOFT_SHADOW: '' } : {}; m.onBeforeCompile = s => {
    lit(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFlow; varying vec4 vFlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFlow = aFlow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFlow; uniform float uTime; uniform vec3 uSky;\n${NOISE}`).replace('#include <color_fragment>', kind ? `
      /* 떨어지는 물: 세로로 긴 물줄기가 아래로 갈수록 빨라지고 희게 부서진다 */
      vec2 g = vec2(floor(vFlow.x / .05), floor(vFlow.y / .05)); float edge = vFlow.z, fall = vFlow.w, x = g.x * .05, y = g.y * .05, run = uTime * 5.2 + y * (1. + .10 * y) * .55;
      float a = n2(vec2(x * 7., floor((y + uTime * 6.) / .10) * .10 * .55)), b = n2(vec2(x * 3.1 + 9., floor((y + uTime * 4.4) / .10) * .10 * .34)), k = a * .55 + b * .60 + .34 * smoothstep(.62, 1., fall) + .10 * smoothstep(.10, 0., fall);
      float ragged = abs(edge) + (n2(vec2(y * 1.7 + uTime * 5., sign(edge) * 7.)) - .5) * .30; if (ragged > 1.) discard; k += .22 * smoothstep(.72, 1., abs(edge));
      vec3 c = k > .86 ? vec3(.93, .98, 1.) : k > .66 ? vec3(.66, .86, .94) : k > .46 ? vec3(.34, .62, .76) : vec3(.16, .40, .56); diffuseColor = vec4(c * c, k > .46 ? .93 : .74);` : `
      /* 흐르는 물: 5cm 칸으로 끊은 물결. 물가에는 흰 거품, 한가운데는 짙다 */
      vec2 g = floor(vFlow.xy / .05) * .05; float s = g.x, v = g.y, near = vFlow.z - abs(vFlow.y), t = uTime * vFlow.w;
      float a = n2(vec2(s * 1.05 - t * .95, v * 3.1 + .35 * sin(s * .9))), b = n2(vec2(s * 2.3 - t * 1.5 + 7., v * 5.2)), k = a * .62 + b * .38, deep = smoothstep(.05, .95, near + (n2(vec2(s * .8, v * 1.4)) - .5) * .35);
      vec3 c = mix(vec3(.40, .66, .68), vec3(.10, .32, .44), deep); c = mix(c, vec3(.05, .20, .32), smoothstep(.42, .24, k) * .55); c = mix(c, vec3(.55, .80, .86), smoothstep(.60, .64, k) * .60); c = mix(c, vec3(.94, .99, 1.), smoothstep(.735, .75, k) * .9);
      float lace = near - .10 - .16 * n2(vec2(s * 2.6 - t * .5, floor(uTime * 2.) * .13 + sign(v) * 5.)); float foam = 1. - step(0., lace); c = mix(c, vec3(.88, .96, .97), foam * .82);
      vec3 eye = normalize(cameraPosition - vWorld); c = mix(c, uSky, pow(1. - clamp(eye.y, 0., 1.), 4.) * .55); diffuseColor = vec4(c * c, mix(mix(.62, .88, deep), .92, foam));`);
  }; m.customProgramCacheKey = () => 'wet' + kind + !!opt.soft; return m;
}
/** 물 댄 논의 잔잔한 물낯: 하늘을 비추고, 바람결에 잔물결이 지나가며 햇살이 부서진다. deep 은 대숲 그늘을 비추는 깊은 못 */
function still(opt = {}) {
  const m = new T.MeshLambertMaterial({ transparent: true, depthWrite: false }); m.defines = opt.soft ? { SOFT_SHADOW: '' } : {}; m.onBeforeCompile = s => {
    lit(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uSky;\n${NOISE}`).replace('#include <color_fragment>', `
      vec2 g = floor(vWorld.xz / .05) * .05; float t = floor(uTime * 8.) / 8., a = n2(vec2(g.x * .9 + t * .35, g.y * 3.4 - t * .2)), b = n2(vec2(g.x * 2.6 - t * .5, g.y * 7.)), k = a * .65 + b * .35, gust = smoothstep(.45, .75, n2(g * .16 + vec2(t * .22, 0.)));
      vec3 eye = normalize(cameraPosition - vWorld); float slant = pow(1. - clamp(eye.y, 0., 1.), 2.2); vec3 c = ${opt.deep ? 'mix(vec3(.10, .29, .31), sqrt(uSky) * vec3(.58, .80, .80), .10 + .44 * slant)' : 'mix(vec3(.30, .40, .36), sqrt(uSky) * .97, .30 + .62 * slant)'}; c = mix(c, ${opt.deep ? 'vec3(.05, .18, .22)' : 'vec3(.16, .27, .33)'}, smoothstep(.40, .26, k) * .45 * (.35 + .65 * gust)); c = mix(c, vec3(.97, .98, .95), smoothstep(.70, .74, k) * (.18 + .62 * gust)); diffuseColor = vec4(c * c, .74 + .18 * slant);`);
  }; m.customProgramCacheKey = () => 'still' + !!opt.soft + !!opt.deep; return m;
}
/** 고인돌 사이에서 도는 푸른 소용돌이. 5cm 칸으로 끊어 네 빛깔로만 칠하고, 돌에 닿는 가장자리는 불길처럼 이지러진다 */
function swirl() {
  const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }); m.onBeforeCompile = s => {
    s.uniforms.uTime = shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt; uniform float uTime;\n${NOISE}`).replace('#include <color_fragment>', `
      vec2 g = (floor(vAt / .05) + .5) * .05, c = (g - vec2(0., 1.18)) / vec2(1.02, 1.22); float r = length(c), a = atan(c.y, c.x), t = floor(uTime * 12.) / 12.;
      float arm = sin(a * 2. + log(r + .08) * 5.2 + t * 2.1), fine = n2(vec2(a * 2.2 + log(r + .1) * 6. + t * 2.6, r * 7. - t * .8)), k = .5 + .34 * arm + (fine - .5) * .62 + .55 * smoothstep(.34, 0., r) - .22 * smoothstep(.55, 1.1, r);
      float edge = max(abs(g.x) / 1.10, max((g.y - 1.2) / 1.24, (1.2 - g.y) / 1.24)) + (n2(vec2(g.x * 6. + g.y * 5., t * 2.4 + g.y * 4.)) - .5) * .16; if (edge > 1.) discard;
      vec3 q = k > .96 ? vec3(.86, .97, 1.) : k > .70 ? vec3(.44, .78, 1.) : k > .42 ? vec3(.16, .50, .96) : vec3(.07, .26, .72); diffuseColor = vec4(q * q * 1.15, (k > .42 ? .94 : .80) * opacity);`);
  }; m.customProgramCacheKey = () => 'swirl'; return m;
}
function sheet(rows, wide) {          /* 줄마다 [자리들], 줄과 줄을 잇는다. 점 하나는 [x, y, z, 흐름 넷, 법선 셋] */
  const p = [], f = [], n = [], x = []; rows.forEach((row, i) => { row.forEach(([a, b, c, u, v, w, k, nx = 0, ny = 1, nz = 0], j) => { p.push(a, b, c); f.push(u, v, w, k); n.push(nx, ny, nz); if (i && j) { const o = i * wide + j; x.push(o - wide - 1, o - 1, o, o - wide - 1, o, o - wide); } }); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aFlow', new T.Float32BufferAttribute(f, 4)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(x); return g;
}
/** 바위 턱을 넘어 아래로 떨어지는 물 한 장. out 만큼 앞으로 나와, 위는 물러난 데서 흘러온다 */
const curtain = (F, top, foot, wide, out, seed) => { const r = [], N = 22, fa = F.face * Math.PI / 180, fx = Math.sin(fa), fz = Math.cos(fa); for (let i = 0; i <= N; i++) { const k = i / N, y = k < .14 ? top - .25 * (k / .14) ** 2 : top - .25 - (k - .14) / .86 * (top - .25 - foot), o = out + (k < .14 ? -1.5 + 1.75 * (k / .14) : .25 + .45 * Math.sqrt((k - .14) / .86)); r.push([-1, -.5, 0, .5, 1].map(j => [F.x + fz * j * wide / 2 + fx * o, y, F.z - fx * j * wide / 2 + fz * o, j * wide / 2 + seed, top - y + (k < .14 ? 1.6 * (.14 - k) / .14 : 0), j, k, fx, .35, fz])); } return sheet(r, 5); };
const at = (k, seed) => { const q = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453; return q - Math.floor(q); };
/** 순간이동 문의 소용돌이와, 거기서 떠오르는 푸른 빛가루 */
function portal(L, B, group) {
  const gate = L.house.portal, gx = Math.sin(gate.face * Math.PI / 180), gz = Math.cos(gate.face * Math.PI / 180), y = B + (gate.y || 0), ring = new T.Mesh(new T.PlaneGeometry(2.3, 2.5).translate(0, 1.22, 0), swirl()), N = 18, dust = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0x8fd4ff }), N), o = new T.Object3D(); ring.position.set(gate.x, y, gate.z); ring.rotation.y = gate.face * Math.PI / 180; ring.renderOrder = 4; dust.frustumCulled = false; group.add(ring, dust);
  return t => { const pale = group.userData.pale(); ring.material.opacity = 1 - pale; ring.visible = pale < .98; for (let i = 0; i < N; i++) { const life = 2.4 + 1.6 * at(i, 1), f = t / life + at(i, 2), u = f % 1, n = Math.floor(f), side = (at(i, n + 3) - .5) * 1.9, out = (at(i, n + 5) - .35) * 1.1 * u; o.position.set(gate.x + gz * side + gx * out + .08 * Math.sin(t * 2 + i), y + .15 + (at(i, n + 7) * 1.2 + 1.7 * u), gate.z - gx * side + gz * out); o.rotation.set(0, t + i, 0); o.scale.setScalar(.055 * Math.min(1, u * 6) * (1 - u) + .0001); o.updateMatrix(); dust.setMatrixAt(i, o.matrix); } dust.instanceMatrix.needsUpdate = true; };
}
/** 굴뚝 연기와 가마솥 김. list: [x, y, z, 크기, 뭉치의 수, 김인지, 나중에 늘어날 수]. 네모칸 네 개가 한 뭉치로 굴러가며 바람에 흩어진다 */
function puffs(list, group) {
  const N = list.reduce((a, q) => a + (q[6] || q[4]) * 4, 0), m = new T.InstancedMesh(cube(1), skin({ lift: .16 }), N), o = new T.Object3D(), c = new T.Color(); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); m.frustumCulled = m.receiveShadow = false; group.add(m);
  return (t, night, cam) => { let k = 0; for (const [x, y, z, size, many, steam] of list) { if (Math.hypot(x - cam.position.x, z - cam.position.z) > (steam ? 34 : 90)) continue; for (let i = 0; i < many; i++) { const life = steam ? 2.2 : 7.5, f = t / life + (i + .55 * at(i, 1)) / many, u = f % 1, n = Math.floor(f), a = at(i, n + 2) * 6.283 + u * 2., r = u * (steam ? .10 : .42) * (.3 + at(i, n + 4)), px = x + Math.cos(a) * r + u * u * (steam ? .15 : 1.9), py = y + (steam ? 1.05 * u : 4.1 * Math.pow(u, .82)), pz = z + Math.sin(a) * r - u * u * (steam ? .1 : .7), q = size * (.13 + .34 * u) * Math.min(1, u * 8) * Math.pow(1 - u, .7) * (.8 + .4 * at(i, n + 6));
      for (let j = 0; j < 4; j++) { const w = j * 1.571 + a * .6, d = j ? q * (.52 + .3 * at(i * 4 + j, n)) : 0; o.position.set(px + Math.cos(w) * d, py + (at(i * 4 + j, n + 3) - .4) * q * .8, pz + Math.sin(w) * d); o.rotation.set(0, a * .5, 0); o.scale.setScalar(q * (j ? .55 + .35 * at(i * 4 + j, n + 8) : 1)); o.updateMatrix(); m.setMatrixAt(k, o.matrix); const g = (steam ? .70 : .27 + .20 * u) * (1 - .1 * at(i * 4 + j, 5)); c.setRGB(g * 1.02, g * .95, g * .95).multiplyScalar(1 - .55 * night); m.setColorAt(k++, c); } } }
    m.count = k; m.visible = k > 0; if (k) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; };
}
/** 통방아: 물받이에 물이 차면 기울어 쏟고, 가벼워지면 공이가 확으로 떨어진다. [x, y, z, 돌림] 은 굴대의 자리. 떨어지는 때마다 on(x, z) */
function tipper(P, [x, y, z, turn], group) {
  const m = new T.Mesh(P.geo('tipper_arm'), skin()), LONG = 6.4; m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.y = turn; m.castShadow = m.receiveShadow = true; group.add(m); let last = 0;
  return (t, on) => { const u = t / LONG % 1, n = Math.floor(t / LONG); let a = 0; if (u < .62) a = .05 * Math.sin(Math.PI * .5 * u / .62); else if (u < .72) a = .05 + .33 * ((u - .62) / .10) ** 2; else if (u < .84) a = .38 + .02 * Math.sin((u - .72) * 60) * (1 - (u - .72) / .12); else if (u < .885) a = .38 * (1 - ((u - .84) / .045) ** 2); else a = .03 * Math.max(0, Math.sin((u - .885) * 42)) * (1 - (u - .885) / .115); m.rotation.x = a; if (u > .885 && last !== n) { last = n; on?.(x, z); } };
}
/** 들판의 물길: 여울진 턱마다 끊어 층층이 놓고 사이에 떨어지는 물을 세운다. 물 댄 논은 하늘을 비추는 물낯 */
function brook(P, L, B, group, add, flow, drop, calm, rows) {
  const { falls = [], source: F, half } = L.stream; let from = 0; const end = i => { if (i - from > 1) add(sheet(rows.slice(from, i), 5), flow); };
  for (let i = 1; i < rows.length; i++) { const a = rows[i - 1][2], b = rows[i][2]; if (i === rows.cut) { end(i); from = i; continue; } if (a[1] - b[1] < .15) continue; if (rows.cut > i) rows.cut++; rows.splice(i, 0, rows[i].map((p, j) => { const q = p.slice(); q[1] = a[1]; return q; })); end(i + 1); from = i + 1; rows[from] = rows[from].map((p, j) => { const q = p.slice(), u = rows[i - 1][j]; q[0] = u[0]; q[2] = u[2]; q[3] = u[3]; return q; }); i++; } end(rows.length);
  const spray = []; for (const [x, z, y0, y1, dx, dz] of falls) { const wide = half * 2 + .5, r = [], N = 9; for (let i = 0; i <= N; i++) { const k = i / N, u = k < .2 ? -.28 + .30 * (k / .2) : .02 + .30 * Math.sqrt((k - .2) / .8), y = k < .2 ? y0 + .012 - .05 * (k / .2) ** 2 : y0 - .04 - (k - .2) / .8 * (y0 - .04 - y1 + .03); r.push([-1, -.5, 0, .5, 1].map(j => [x - dz * j * wide / 2 + dx * u, y + B, z + dx * j * wide / 2 + dz * u, j * wide / 2 + x, (y0 - y) + .3 * (k < .2 ? k : .2), j * .86, .25 + .75 * k, dx, .5, dz])); } add(sheet(r, 5), drop, 2); spray.push([x + dx * .42, y1 + B, z + dz * .42, dx, dz, wide, 8]); }
  if (F) { const top = F.top + B, foot = F.y + B; add(curtain(F, top, foot, F.wide, 0, 3), drop, 2); add(curtain(F, top, foot, F.wide * .42, .22, 11), drop, 3); const a = F.face * Math.PI / 180; spray.push([F.x + Math.sin(a) * .8, foot, F.z + Math.cos(a) * .8, Math.sin(a), Math.cos(a), F.wide, 26]); }
  for (const { y, rows: q } of L.flood || []) { const p = [], n = [], x = []; q.forEach(([a, b, c], i) => { p.push(a, y, b, a, y, c); n.push(0, 1, 0, 0, 1, 0); if (i) { const o = i * 2; x.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(x); const m = add(g, calm); m.name = 'flood'; }
  const N = spray.reduce((a, q) => a + q[6], 0), foam = new T.InstancedMesh(cube(1), skin({ lift: .16 }), N), o = new T.Object3D(); foam.frustumCulled = false; group.add(foam); const own = [L.house?.portal && portal(L, B, group), L.smoke && (f => (t, cam, night) => f(t, night, cam))(puffs(L.smoke, group))].filter(Boolean), mill = L.tipper && tipper(P, L.tipper, group);
  return { group, step(dt, t, me, cam, night) { for (const f of own) f(t, cam, night); mill?.(t, this.thud);
    let k = 0, id = 0; for (const [x, y, z, dx, dz, wide, many] of spray) { const d = Math.hypot(x - cam.position.x, z - cam.position.z); if (d > (many > 9 ? 60 : 24)) { id += many; continue; } for (let i = 0; i < many; i++, id++) { const big = many > 9 ? 1 : .45, life = .45 + .4 * at(id, 1), f = t / life + at(id, 2), u = f % 1, n = Math.floor(f), s = (at(id, n + 7) - .5) * wide * .9, w = at(id, n + 3) * 6.283, r = (.15 + .6 * u * at(id, n + 5)) * big; o.position.set(x - dz * s + Math.cos(w) * r * .5 + dx * r, y + .03 + 2.4 * big * u * (1 - u) * (.3 + .7 * at(id, n + 9)), z + dx * s + Math.sin(w) * r * .5 + dz * r); o.rotation.set(0, w, 0); o.scale.setScalar((.04 + .07 * at(id, 11)) * (.6 + .5 * big) * (1 - u * .7)); o.updateMatrix(); foam.setMatrixAt(k++, o.matrix); } }
    foam.count = k; foam.visible = k > 0; if (k) foam.instanceMatrix.needsUpdate = true;
  } };
}
export function alive(P, scene, W, soft) {
  const L = W.L, B = L.base, group = new T.Group(), flow = wet(0, { soft }), drop = wet(1, { soft }), add = (g, m, order = 1) => { const q = new T.Mesh(g, m); q.renderOrder = order; q.receiveShadow = true; q.matrixAutoUpdate = false; group.add(q); return q; }; scene.add(group); group.userData.pale = () => W.door?.() || 0;
  /* 개울: 가운데 줄을 따라 띠를 두른다. 웅덩이 안의 토막은 뺀다 */
  const { line, half } = L.stream, H = half + .5, pool = L.pool, rows = []; let s = 0; line.forEach(([x, z, y], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) s += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]); if (pool && Math.hypot(x - pool.x, z - pool.z) < pool.r - .25) return; if (L.pond && Math.hypot((x - L.pond[0]) / L.pond[2], (z - L.pond[1]) / L.pond[3]) < .96) { if (rows.length) rows.cut = rows.length; return; }
    rows.push([1, .5, 0, -.5, -1].map(k => [x + nx * H * k, y + B, z + nz * H * k, s, k * H, half, 1.])); });
  if (!pool) return brook(P, L, B, group, add, flow, drop, still({ soft, deep: !!L.pond }), rows); add(sheet(rows, 5), flow); { const ring = [], N = 40; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, c = Math.cos(a), q = Math.sin(a); ring.push([0, .5, 1.12].map(k => [pool.x + c * pool.r * k, pool.y + B + (k ? 0 : 0), pool.z + q * pool.r * k, a * pool.r * .8, pool.r * (1 - k) * 1. + 0, 0, .35])); }
    /* 웅덩이: 물가까지의 거리만 알면 되므로 '반너비 - 옆 자리' 가 반지름의 나머지가 되게 넣는다 */
    for (const r of ring) for (const p of r) { const d = Math.hypot(p[0] - pool.x, p[2] - pool.z); p[4] = d; p[5] = pool.r; } add(sheet(ring, 3), flow); }
  /* 물레 밑의 물길 */
  const wh = L.wheel, pit = [-1, 1].map(k => [-1, 1].map(j => [wh.x + .25 + j * .85, B - .43, wh.z + k * (wh.r + .4), k * 1.7, j * .85, 1.4, .8])); add(sheet(pit, 2), flow);
  /* 폭포: 바위 턱을 넘어와 웅덩이로 떨어지는 물 한 장과, 그 앞뒤의 성긴 물줄기 */
  const F = L.fall, fa = F.face * Math.PI / 180, fx = Math.sin(fa), fz = Math.cos(fa), top = F.top + B, foot = pool.y + B;

  { const hole = new T.Mesh(new T.PlaneGeometry(3.4, 1.7), new T.MeshBasicMaterial({ color: 0x211d2a })); hole.position.set(F.x - fx * .12, top + .35, F.z - fz * .12); hole.rotation.y = fa; group.add(hole); }          /* 물이 나오는 바위굴의 어둠 */
  add(curtain(F, top, foot, F.wide, 0, 3), drop, 2); add(curtain(F, top, foot, F.wide * .42, .22, 11), drop, 3);
  const small = (x, y0, y1, z, wide, push, seed) => { const r = [], N = 8; for (let i = 0; i <= N; i++) { const k = i / N; r.push([-1, 1].map(j => [x + j * wide / 2, y0 + (y1 - y0) * k * k * .35 + (y1 - y0) * k * .65, z + push * Math.sqrt(k), j * wide / 2 + seed, k * (y0 - y1), j * .8, k * .7, 0, .35, 1])); } return sheet(r, 2); };
  const [fl, fy] = L.flume; const run = [add(small(wh.x, fy + B + .06, wh.y + wh.r + B - .25, fl[0][1] + 1.78, .40, .34, 5), drop, 2), add(small(wh.x, wh.y + B - .4, B - .43, wh.z + wh.r * .96, .5, .12, 8), drop, 2)];
  /* 물레 */
  const wheel = new T.Mesh(P.geo('wheel'), skin()); wheel.position.set(wh.x, wh.y + B, wh.z); wheel.castShadow = wheel.receiveShadow = true; group.add(wheel);
  /* 물보라: 네모칸 하나하나를 때마다 자리 잡아 준다 */
  const gate = portal(L, B, group), N1 = 54, foam = new T.InstancedMesh(cube(1), skin({ lift: .16 }), N1), o = new T.Object3D(), c = new T.Color(); foam.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N1 * 3), 3); foam.frustumCulled = false; foam.receiveShadow = false; group.add(foam);
  const spot = (id, x, y, z) => { const h = L.house[id], a = h.face * Math.PI / 180; return [h.x + Math.cos(a) * x + Math.sin(a) * z, h.y + B + y, h.z - Math.sin(a) * x + Math.cos(a) * z]; }, smoke = puffs([[...spot('smith', 1.95, 5.62, -1.05), 1, 11, 0], [...spot('inn', -2.35, 1.12, 2.95), .42, 5, 1], [...spot('inn', -2.35, 1.12, 3.95), .42, 5, 1]], group);
  /* mill: 물레가 도는지(1). 물의 불이 꺼져 있으면 물이 끊겨 멈춰 선다 */ let spin = null, turn = 0;
  return { group, mill: 1, step(dt, t, me, cam, night) {
    if (spin === null) spin = this.mill; spin += (this.mill - spin) * (1 - Math.exp(-dt * .9)); turn += dt * .62 * spin; wheel.rotation.x = turn; for (const m of run) m.visible = this.mill > 0; let k = 0; const nearFall = Math.hypot(cam.position.x - F.x, cam.position.z - F.z) < 60;
    if (nearFall) for (let i = 0; i < N1; i++) { const life = .55 + .5 * at(i, 1), u = (t / life + at(i, 2)) % 1, n = Math.floor(t / life + at(i, 2)), w = at(i, n + 3) * 6.283, d = .25 + 1.25 * u * at(i, n + 5), x = F.x + fx * .75 + (at(i, n + 7) - .5) * F.wide * .95; o.position.set(x + Math.cos(w) * d * .6, foot + .05 + 2.6 * u * (1 - u) * (.35 + .8 * at(i, n + 9)), F.z + fz * .75 + Math.abs(Math.sin(w)) * d); o.rotation.set(0, w, 0); o.scale.setScalar((.05 + .13 * at(i, 11)) * (1 - u * .7)); o.updateMatrix(); foam.setMatrixAt(k, o.matrix); c.setRGB(.82, .94, 1.).multiplyScalar(1 - .5 * night); foam.setColorAt(k++, c); }
    foam.count = k; foam.instanceMatrix.needsUpdate = foam.instanceColor.needsUpdate = true;
    gate(t); smoke(t, night, cam);
  } };
}

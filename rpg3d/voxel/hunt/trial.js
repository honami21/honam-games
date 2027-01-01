// 승급 시험(장승고개): 해가 지고 다시 뜰 때까지 밀려오는 어둠을 혼자 버틴다. 수치는 table.js 의 TRIAL, 맵은 trial.py, 모형은 gloom.py 와 guard.py, 몸짓은 gloom.js
// 글 없이 알아보는 시계: 불빛이 마당에 새긴 오행의 고리를 따라 기어가다, 장승에 닿을 때마다 그 장승이 눈을 뜬다(나무, 불, 흙, 쇠, 물). 눈 뜬 장승의 빛은 어둠을 밀어내고, 그 둘레에서는 어둠이 탄다
// 어둑시니는 내버려 두면 자라고, 맞거나 빛에 들면 줄어든다. 멀어지면 땅에 스며 미끄러져 와 발밑에서 솟는다(dive). 큰 어둑시니는 울부짖고(wail), 쓰러지면 둘로 갈라진다
import { T, skin, crowd, shared } from './lib.js';
import { KIND, Sign } from './wild.js';
import './gloom.js';
const some = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), pick = l => l[Math.random() * l.length | 0], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const NIGHT = [0x0c0a15, 0x161223, 0x231c36, 0x352b4b, 0x4c3f66, 0x1a1730], MOON = [0xc4d0ff, 0xffffff, 0x8088ea];
/* 값의 뜻은 wild.js. dark 어둠이라 자라고 스민다 */
Object.assign(KIND, {
  gloom: { ko: '어둑시니', yell: 'y-gloom', hp: MONS.gloom.hp, speed: 2.25, every: 1.3, see: 99, lose: 999, body: .46, wall: .3, tall: 1.6, wide: .42, cover: 1.45, more: .05, bite: 1.45, land: 2.05, top: 1.86, hit: .9, chip: 0x4c3f66, light: 1.25, give: -.2, roam: [1, 3], stroll: .6, rest: [1, 4], step: 1, run: 1.8, rise: .9, cry: 'sigh', spot: .44, ring: .76, dark: true, big: [.90, 1.03], ash: { tones: NIGHT, wide: .36, tall: 1.5, fire: .5, glow: MOON }, home: () => [0, -30] },
  shade: { ko: '큰 어둑시니', yell: 'y-shade', hp: MONS.shade.hp, speed: 1.75, every: 2, see: 99, lose: 999, body: .84, wall: .55, tall: 2.75, wide: .72, cover: 2.5, more: .42, bite: 2.15, land: 3, top: 3.12, hit: 1.5, chip: 0x4c3f66, light: .22, give: -.05, roam: [1, 3], stroll: .6, rest: [1, 4], step: 1.6, run: 1.5, rise: 1.4, cry: 'sigh2', spot: .86, ring: 1.4, dark: true, big: [.97, 1.03], ash: { tones: NIGHT, wide: .72, tall: 2.7, fire: .6, glow: MOON }, home: () => [0, -30] },
});
for (const k of ['gloom', 'shade']) KIND[k].foe = { ...MONS[k], id: k, zone: 'trial' };

/** RING 불빛이 기는 고리의 반지름(trial.py 의 WHEEL), AURA 눈 뜬 장승의 빛이 미치는 거리, HOLD 시험하는 동안 나갈 수 없는 둘레(금줄), BRINK 어둠이 스며 나오기 시작하는 금줄 바깥. 시각은 EVE 에 시작해 DAWN 에 끝나고 SUN 까지 밝아 온다(하루를 넘겨 센다) */
const RING = 10.96, AURA = 6.2, HOLD = 14.7, BRINK = 16.9, EVE = 20.5, DAWN = 29, SUN = 30.7, PRELUDE = 3, AFTER = 6.5;
/** 세상을 세우기 전에: 장승마다의 등불 셋을 불 꺼진 채 놓아 둔다 */
export function stage({ land }) { const y = land.base; for (const [k, x, z, yaw, pots] of land.guard) { const c = FLAMES[k].light; land.lamp.push([x + Math.sin(yaw) * 1.7, y + 2.2, z + Math.cos(yaw) * 1.7, 0, 2.1, 0, c], ...pots.map(([a, b]) => [a, y + .85, b, 0, .9, 0, c])); } }

/* ---- 마당에 새긴 그림: 한가운데의 태극, 오행의 글자를 이은 고리와 별. 장승이 눈을 뜨면 그 글자에 빛이 들고, 고리를 따라 기는 불빛이 시계가 된다. 5cm 네모칸으로 끊어 그리고, 멀어 칸이 안 보이면 부드럽게 잇는다 */
const SEALS = [
  '................/.......##......./.......##......./.......##......./.##############./.......##......./......####....../.....######...../....##.##.##..../...##..##..##.../..##...##...##../.##....##....##./.......##......./.......##......./.......##......./................',          // 나무
  '................/.......##......./.......##......./..##...##...##../..##...##...##../...##..##..##.../...##..##.##..../.......##......./......####....../......####....../.....##..##...../....##....##..../...##......##.../..##........##../.##..........##./................',          // 불
  '................/.......##......./.......##......./.......##......./.......##......./...##########.../.......##......./.......##......./.......##......./.......##......./.......##......./.......##......./.##############./.##############./................/................',          // 흙
  '................/.......##......./......####....../.....##..##...../...##......##.../.##..........##./....########..../.......##......./.......##......./..############../.......##......./...##..##..##.../....##.##.##..../.......##......./.##############./................',          // 쇠
  '................/.......##......./.......##......./.......##...##../.####..##..##.../....#..####...../...##..###....../...#...####...../..##...##.##..../..#....##..##.../.##....##...##../.#.....##....##./.......##......./.....#.##......./......###......./................',          // 물
];
const FLOOR = `varying vec2 w; uniform float k, ask, t, on, lit[5]; uniform vec3 hue[5], wink; uniform vec2 knot[5], post[5], me; uniform vec4 wave; uniform sampler2D seal; float px; const float STEP = 1.2566371;
  float ink(float d, float h) { return 1. - smoothstep(h - px, h + px, d); }
  void main() {
    float f = max(fwidth(w.x), fwidth(w.y)); px = max(f * .6, .004); vec2 p = mix((floor(w / .05) + .5) * .05, w, smoothstep(.035, .07, f)); float r = length(p); if (r > 15.6) discard;
    float u = fract(atan(p.x, -p.y) / 6.2831853) * 5., n = floor(u + .5), cut = 0., bed = 0., chalk = 0., s = 0.; int i = int(mod(n + 4., 5.)); vec2 K = knot[i], q = p - K, E = K / ${RING.toFixed(2)}, S = vec2(-E.y, E.x); float far = length(q), L = lit[i], a = abs(r - ${RING.toFixed(2)}); vec3 H = hue[i], c = vec3(0.);
    if (L > .01) { float z = distance(p, post[i]), R = ${AURA.toFixed(2)} * L; if (z < R) { float rim = ink(R - z, .09); c = H; s = max(.10 + .07 * step(.5, fract(z * .8 - t * .3)) * smoothstep(R, 1., z), rim * .6); } }
    if (far < .98) { vec2 g = vec2(dot(q, S), dot(q, E)) / .08 + 8.; float m = max(abs(g.x - 8.), abs(g.y - 8.)) < 8. ? texture2D(seal, vec2((g.x + float(i) * 16.) / 80., g.y / 16.)).r : 0., o = ink(abs(far - .90), .05); bed = .60; chalk = max(m * .80, ink(abs(far - .76), .025) * .5); if (L > .01) { c = mix(H, vec3(1.), m * .6); s = max(s, L * max(max(m, o) * .96, .26)); } }
    else {
      if (a < .42) { float tick = abs(fract(u * 6. + .5) - .5) / 6. * STEP * r; cut = ink(abs(a - .36), .04); if (a < .33) { bed = .50; chalk = ink(tick, .03) * .42; } if (u < k && a < .34) { int j = int(min(u, 4.)); float head = smoothstep(.16, 0., k - u), core = ink(a, .11); c = mix(hue[j], vec3(1.), max(core * .55, head * .85)); s = max(.36 + .56 * core, .95 * head) * (1. - .45 * ink(tick, .035) * (1. - head)); } }
      else if (r > ${RING.toFixed(2)} && r < 14.6) { float x = abs(dot(q, S)); cut = ink(abs(x - .13), .035); if (L > .01 && x < .13) { c = mix(H, vec3(1.), ink(x, .05) * .5); s = L * .85; } }
      else if (r < ${RING.toFixed(2)}) for (int o = 0; o < 2; o++) { float m = n + (o == 0 ? 0. : u > n ? 1. : -1.), d = (u - m) * STEP, y = r * sin(d), h = abs(r * cos(d) - 3.387); if (abs(y) < 9.55 && h < .2) { cut = max(cut, ink(h, .05)); int A = int(mod(m + 3., 5.)), B = int(mod(m + 5., 5.)); float v = min(lit[A], lit[B]); if (v > .01) { float z = v * max(ink(h, .05) * .85, ink(h, .15) * .26); if (z > s) { s = z; c = mix(mix(hue[A], hue[B], y / 20.84 + .5), vec3(1.), ink(h, .03) * .35); } } } }
      if (r < 3.3) { cut = max(cut, ink(abs(abs(r - 3.05) - .08), .03)); cut = max(cut, ink(abs(r - 1.55), .05)); float side = p.x < 0. ? length(p + vec2(.775, 0.)) - .775 : .775 - length(p - vec2(.775, 0.)); bool up = p.x < 0. ? p.y < 0. || side < 0. : p.y < 0. && side < 0.; if (r < 1.55) { cut = max(cut, (p.x < 0.) == (p.y > 0.) ? ink(abs(side), .045) : 0.); }
        if (ask > .01) { float beat = .5 + .5 * sin(t * 2.4); if (abs(r - 3.05) < .08) { c = vec3(.72, .82, 1.); s = ask * (.55 + .42 * beat); } else if (r < 1.5) { c = up ? vec3(.86, .10, .06) : vec3(.07, .20, .82); s = ask * (.34 + .26 * (up ? beat : 1. - beat)); } else if (r < 2.97 && r > 1.6) { c = vec3(.5, .64, 1.); s = ask * (step(.5, fract((r - t * .4) * 1.1)) * .16 + .05); } } }
    }
    if (on > .01) { float z = abs(r - 14.95), v = on * (1. - smoothstep(1.2, 6., distance(p, me))); if (z < .22 && v > .01) { float b = v * max(ink(z, .06), ink(z, .2) * .3); if (b > s) { s = b; c = vec3(.62, .72, 1.); } } }
    if (wave.w > .01) { float z = abs(distance(p, wave.xy) - wave.z); if (z < .8) { float b = wave.w * (z < .22 ? .95 : .45 * (1. - z / .8) + .1); if (b > s) { s = b; c = mix(wink, vec3(1.), z < .22 ? .7 : .1); } } }
    float e = max(cut * .46, bed), g = chalk * (1. - s), A = s + g + e * (1. - s) * (1. - chalk); if (A < .02) discard; gl_FragColor = vec4((c * s + vec3(.34, .29, .25) * g + vec3(.022, .012, .020) * (A - s - g)) / A, A);\n#include <colorspace_fragment>\n }`;
class Floor {
  constructor(S, W, posts) {
    const n = 92, g = new T.PlaneGeometry(33, 33, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, W.height(p.getX(i), p.getZ(i)) + .07); const V = T.Vector2;
    const px = new Uint8Array(80 * 16); SEALS.forEach((q, i) => q.split('/').forEach((row, y) => { for (let x = 0; x < 16; x++) if (row[x] === '#') px[(15 - y) * 80 + i * 16 + x] = 255; })); const seal = new T.DataTexture(px, 80, 16, T.RedFormat); seal.minFilter = T.LinearMipmapLinearFilter; seal.generateMipmaps = true; seal.unpackAlignment = 1; seal.needsUpdate = true;
    this.u = { k: { value: 0 }, ask: { value: 0 }, t: { value: 0 }, on: { value: 0 }, me: { value: new V() }, seal: { value: seal }, lit: { value: [0, 0, 0, 0, 0] }, hue: { value: posts.map(q => new T.Color(FLAMES[q.k].hue[1])) }, wink: { value: new T.Color() }, post: { value: posts.map(q => new V(q.x, q.z)) }, knot: { value: posts.map(q => { const d = Math.hypot(q.x, q.z); return new V(q.x / d * RING, q.z / d * RING); }) }, wave: { value: new T.Vector4(0, 0, 0, 0) } };
    const m = this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: this.u, vertexShader: 'varying vec2 w; void main() { w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FLOOR })); m.renderOrder = 1; m.frustumCulled = false; S.add(m);
  }
}

/** LONG 큰 어둠의 얼굴이 앞뒤로 길어진 만큼, MOUTH 얼굴 한가운데에서 입까지(얼굴 크기 1 일 때의 m) */
const LONG = 1.45, MOUTH = 1.63 * LONG;
/* ---- 마당 밑의 큰 어둠: 땅에 어린 얼굴 하나가 사람을 따라다니다, 발밑에서 입을 벌려 송곳니로 문다. 눈 뜬 장승의 빛 속으로는 들어오지 못하고, 다섯째 장승이 눈을 뜨면 빛에 타 사라진다 */
const FACE = `varying vec2 w; uniform vec2 at, up, post[5]; uniform float R, gape, eye, t, burn, warn, lit[5];
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float fog(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
  void main() {
    vec2 g = (floor(w / .05) + .5) * .05, p = g - at; p = vec2(dot(p, vec2(-up.y, up.x)), dot(p, up) / ${LONG}); float r = length(p); if (r > R * 1.35 + .6 || length(g) > 15.5) discard; float z = R / 4.5, a = atan(p.y, p.x); vec2 q = p / z;          /* 얼굴은 비스듬히 내려다보아도 눌려 보이지 않게 앞뒤로 길다 */
    float d = R * (1. + .09 * sin(a * 5. + t * 1.1) + .06 * sin(a * 9. - t * 1.7) + .045 * sin(a * 17. + t * 2.6)) - r + (fog(p * 1.7 + vec2(t * .5, -t * .3)) - .5) * 1.1 * z; for (int i = 0; i < 5; i++) if (lit[i] > .01) d = min(d, distance(g, post[i]) - ${AURA.toFixed(2)} * lit[i] - .3 + (fog(g * 2. + t * .8) - .5) * .6); d -= burn * (1.6 + R * 1.5 * fog(g * .9)); if (d < 0.) discard;
    float n = fog(p * 1.2 / z + vec2(-t * .25, t * .35)); vec3 c = n > .52 ? vec3(.013, .009, .032) : vec3(.004, .003, .010); if (fog(p * 2.3 / z + vec2(t * .4, t * .2)) > .70) c = vec3(.026, .019, .060); if (d < .24) c = vec3(.085, .070, .20); if (d < .11) c = mix(vec3(.30, .28, .70), vec3(.55, .85, 1.), min(1., burn * 4.));
    float u = (abs(q.x) - 1.72) / 1.24, v = (q.y - 2.25) / 1.3, mid = -.30 + .62 * u + .05 * sin(u * 13. + sign(q.x)), h = pow(max(0., 1. - abs(u)), .62) * .62 * eye * (1. + .3 * u), e = abs(u) > 1. || h < .05 || v > mid + h * .34 ? 9. : (mid + h * .34 - v) / (h * 1.34) + .16 * (1. - u);          /* 위가 잘린 듯 치켜뜬 눈 */
    if (e < .46) c = vec3(1.); else if (e < .70) c = vec3(.55, .63, 1.); else if (e < .92) c = vec3(.21, .24, .82); else if (e < 1.14) c = vec3(.045, .042, .26); if (e < 1.14 && abs(u + .08) < .075) c = vec3(.004, .003, .012);          /* 세로로 찢어진 눈동자 */
    vec2 o = vec2(q.x / (1.42 * mix(.22, 1., gape)), (q.y + 1.63) / 1.72); float an = atan(o.y, o.x), m = length(o) + .05 * sin(an * 7. + 1.);          /* 송곳니가 둘러난 입. 안이 붉게 차오르면 다문다 */
    if (m < 1. && eye > .05) { if (gape < .02) c = m < .40 ? vec3(.55, .63, 1.) : m < .72 ? vec3(.21, .24, .82) : vec3(.045, .042, .26); else { c = vec3(.0015, .001, .003); if (m < warn * .92) c = mix(vec3(.16, .010, .008), vec3(.36, .026, .012), step(.5, fract(m * 5. - t * 1.6))); if (m > 1. - .36 * smoothstep(0., .5, gape) * (1. - abs(fract(an * 2.2282) * 2. - 1.))) c = m > .84 ? vec3(.30, .32, .70) : vec3(.62, .68, .98); if (m > .955) c = mix(vec3(.21, .24, .82), vec3(1., .10, .035), warn); } }
    gl_FragColor = vec4(c, .95);\n#include <colorspace_fragment>\n }`;
class Maw {
  constructor(P, S, g, floor) {
    Object.assign(this, { g, on: false, mode: 'none', k: 0, wait: 0, want: 0, x: 0, z: 0, teeth: 0, dead: 0 }); this.u = { at: { value: new T.Vector2() }, up: { value: new T.Vector2(0, -1) }, R: { value: 0 }, gape: { value: 0 }, eye: { value: 0 }, t: { value: 0 }, burn: { value: 0 }, warn: { value: 0 }, lit: floor.u.lit, post: floor.u.post };
    const m = this.m = new T.Mesh(floor.m.geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: this.u, vertexShader: 'varying vec2 w; void main() { w = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FACE })); m.renderOrder = 1.5; m.frustumCulled = false; m.visible = false; S.add(m);
    const n = 14, f = this.fangs = new T.InstancedMesh(P.geo('shade.fang'), skin({ soft: .5, lift: .25 }), n); f.frustumCulled = false; f.castShadow = f.receiveShadow = true; f.visible = false; S.add(f); this.odd = Array.from({ length: n }, (_, i) => [i % 2 ? some(.62, .76) : some(.95, 1.15), some(-.14, .14), some(0, .05)]);
  }
  /** 얼굴 크기 1 은 반지름 4.5m. 입의 한가운데는 얼굴 한가운데에서 아래로 MOUTH */
  get size() { return this.u.R.value / 4.5; }
  wake(x, z) { Object.assign(this, { on: true, mode: 'rise', k: 0, want: 4.1, dead: 0, x, z }); this.u.burn.value = 0; this.u.eye.value = 0; this.u.R.value = .1; this.g.Ear.play('maw', 0, .8); }
  /** 빛에 타 사라진다(burn 참) 또는 그냥 가라앉는다 */
  gone(burn) { if (!this.on) return; this.on = false; this.dead = burn ? 1 : 2; this.k = 0; this.u.gape.value = burn ? 1 : 0; this.u.warn.value = 0; if (burn) this.g.Ear.play('scream', 0, .85); }
  step(dt, t, cam) {
    const { u, g } = this, { me, F, Ear, W } = g; if (!this.on && !this.dead) { this.m.visible = this.fangs.visible = false; return; } this.m.visible = true; u.t.value = t; this.k += dt;
    if (this.dead) { const k = this.k / (this.dead === 1 ? 2.6 : .8); u.eye.value = Math.max(0, 1 - k * 2.2); if (this.dead === 1) { u.burn.value = k; for (let i = 0; i < 3; i++) { const a = some(0, 6.283), r = u.R.value * Math.sqrt(Math.random()) * (1 - k * .6), x = this.x + Math.sin(a) * r, z = this.z + Math.cos(a) * r; if (Math.hypot(x, z) < 14.5) F.fire.add(x, W.height(x, z) + .1, z, some(-.4, .4), some(1.5, 4.5), some(-.4, .4), some(.05, .11), some(.5, 1.1), pick(MOON)); } } else u.R.value *= Math.exp(-dt * 5); this.teeth = Math.max(0, this.teeth - dt * 3); if (k >= 1) { this.dead = 0; u.R.value = 0; } }
    const s = this.size, [vx, vz] = [u.up.value.x, u.up.value.y]; if (cam && !this.dead) { const a = Math.atan2(me.x - cam.x, me.z - cam.z), b = Math.atan2(vx, vz), c = b + clamp(wrap(a - b), -dt * 1.8, dt * 1.8) * (this.mode === 'stalk' || this.mode === 'rise' ? 1 : 0); u.up.value.set(Math.sin(c), Math.cos(c)); }
    if (this.on) {
      this.want = Math.min(6.4, this.want + dt * .075); u.R.value += (this.want - u.R.value) * Math.min(1, dt * 1.4); const ux = u.up.value.x, uz = u.up.value.y, tx = me.x + ux * MOUTH * s, tz = me.z + uz * MOUTH * s, dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, go = v => { const q = Math.min(d, v * dt); this.x += dx / d * q; this.z += dz / d * q; };
      if (this.mode === 'rise') { go(2); if (this.k > 2.4) u.eye.value = Math.min(1, u.eye.value + dt * 3.5); if (this.k > 3.4) { this.mode = 'stalk'; this.k = 0; this.wait = 1; } }
      else if (this.mode === 'stalk') { u.eye.value = this.k % 3.7 < .13 ? .25 : 1; u.gape.value = Math.max(0, u.gape.value - dt * 2.4); u.warn.value = 0; go(3.7); if ((this.wait -= dt) <= 0 && d < 1.4 && !me.down && !g.lit(me.x, me.z)) { this.mode = 'gape'; this.k = 0; Ear.play('gape'); } }
      else if (this.mode === 'gape') { const k = this.k / 1.25; go(this.k < .4 ? 2.2 : 0); u.gape.value = ease(Math.min(1, k * 1.6)); u.warn.value = Math.min(1, k); this.teeth = .14 * ease(Math.min(1, k * 1.4)); if (k >= 1) { this.mode = 'bite'; this.k = 0; this.bite(); } }
      else if (this.mode === 'bite') { u.warn.value = Math.max(0, 1 - this.k * 5); this.teeth = this.k < .10 ? .14 + .86 * this.k / .10 : 1; u.gape.value = mix(1, .25, clamp((this.k - .05) / .2, 0, 1)); if (this.k > .62) { this.mode = 'sink'; this.k = 0; } }
      else if (this.mode === 'sink') { this.teeth = Math.max(0, 1 - this.k / .5); if (this.k > .6) { this.mode = 'stalk'; this.k = .2; this.wait = some(1.5, 2.9); } }
    }
    u.at.value.set(this.x, this.z); const f = this.fangs, k = this.teeth; f.visible = k > .01; if (!f.visible) return; const ux = u.up.value.x, uz = u.up.value.y, cx = this.x - ux * MOUTH * s, cz = this.z - uz * MOUTH * s, shut = this.mode === 'bite' || this.mode === 'sink' ? clamp(this.k / .12 + (this.mode === 'sink' ? 1 : 0), 0, 1) : 0;
    for (let i = 0; i < 14; i++) { const [big, off, late] = this.odd[i], a = (i + .5) / 14 * 6.2832 + off * .6, px = Math.sin(a) * 1.30 * s * (1 - .16 * shut), pz = Math.cos(a) * 1.60 * LONG * s * (1 - .10 * shut), x = cx - uz * px + ux * pz, z = cz + ux * px + uz * pz, K = clamp(k - late, 0, 1); TILT.set(.10 + .40 * shut, Math.atan2(cx - x, cz - z), 0, 'YXZ'); FANG.makeRotationFromEuler(TILT).scale(SIZE.setScalar(big * Math.max(.8, s))).setPosition(x, W.height(x, z) - 1.72 * s * big * (1 - K), z); f.setMatrixAt(i, FANG); } f.instanceMatrix.needsUpdate = true;
  }
  /** 입을 다문다: 송곳니가 솟고, 입안에 선 사람은 물린다 */
  bite() { const { g, u } = this, { me, W, F } = g, s = this.size, ux = u.up.value.x, uz = u.up.value.y, cx = this.x - ux * MOUTH * s, cz = this.z - uz * MOUTH * s, dx = me.x - cx, dz = me.z - cz, a = (dx * -uz + dz * ux) / (1.42 * s), b = (dx * ux + dz * uz) / (1.72 * LONG * s), y = W.height(cx, cz); g.Ear.play('bite'); for (let i = 0; i < 40; i++) { const q = some(0, 6.283), r = some(.3, 1.5) * s, x = cx + Math.sin(q) * r, z = cz + Math.cos(q) * r; i % 2 ? F.fire.add(x, y + .1, z, Math.sin(q) * some(0, 2), some(2, 6), Math.cos(q) * some(0, 2), some(.05, .11), some(.3, .7), pick(MOON)) : F.bits.add(x, y + .1, z, Math.sin(q) * some(0, 2.4), some(1.5, 5), Math.cos(q) * some(0, 2.4), some(.05, .13), some(.5, 1), pick(NIGHT), y); } if (a * a + b * b < 1.05 && !me.down) g.hurt(some(...KIND.gloom.foe.dmg) * g.bold() * g.soft() * TRIAL.bite, { x: cx, z: cz }); }
}
const FANG = new T.Matrix4(), TILT = new T.Euler(), SIZE = new T.Vector3();

export class Trial {
  /** g: me, foes, W, F, Ear, five, phone, alive, summon(f, x, z, 바라보는 쪽) 솟게 함, ache(f, n, 빛깔) 빛이 준 아픔, blow(f, 배) 때림, hurt(아픔, 그 몬스터) 기술에 맞음, heal(몫) 나음, side(자리), call(종류) 모자라면 하나 더,
   *  hud(scroll.js 의 vigil), rank() 이번 시험의 차례(0~3), tough() 체력의 곱, mild(몬스터) 차림에 따라 세기를 고른 몬스터, soft() 막을 수 없는 기술의 곱(미리보기에서 봐준다), can() 시험을 볼 수 있는지, song() 음악, dawn() 날이 밝음, won() 통과, missed() 쓰러짐 */
  constructor(P, S, g) {
    Object.assign(this, { g, on: false, over: false, after: 0, t: 0, n: 0, due: 0, big: 0, dips: 0, wave: null, swell: [], from: EVE, h0: 0, h1: 0, burn: 0, still: 0 }); const { W } = g, mat = this.mats = []; shared.uEdge.value.setRGB(1.05, .62, .16);          /* 검보라 떼 속의 검은 옷: 테두리를 불빛으로 */
    this.posts = W.L.guard.map(([k, x, z, yaw, pots], i) => { const m = new T.InstancedMesh(crowd(P.geo('lit_' + i), 1), mat[i] = skin({ soft: .5, lift: .5, ghost: true }), 1); mat[i].ghost.set(FLAMES[k].hue[1]); m.setMatrixAt(0, new T.Matrix4().makeRotationY(yaw).setPosition(x, W.height(x, z), z)); m.frustumCulled = false; m.visible = false; S.add(m); return { k, i, x, z, y: W.height(x, z), yaw, pots: pots.map(([a, b]) => [a, W.height(a, b) + .80, b]), m, on: false, u: 0, lamps: W.L.lamp.slice(i * 3, i * 3 + 3) }; });
    this.floor = new Floor(S, W, this.posts); this.signs = Array.from({ length: 5 }, () => new Sign(S, 0xff4a34, 0xffb08a, 10)); this.fans = [0, 1, 2].map(() => new Sign(S, 0xff4a34, 0xffb08a, 24)); this.maw = new Maw(P, S, { ...g, lit: (x, z) => this.lit(x, z), bold: () => this.R.dmg }, this.floor);
    this.gate = { id: 'trial', ko: '승급 시험', tall: 1.5, x: 0, z: 0, y: W.height(0, 0), face: 0, size: 1, state: 'on', way: true, quiet: true, hail: true, cls: 'task big', spot: { tall: .5, wide: 1.9 }, act: () => g.open() };
  }
  get R() { return TRIAL.at[this.g.rank()]; } get beat() { return clamp(Math.floor(this.t / TRIAL.beat), 0, 4); }
  /** 시험을 시작한다: 하늘이 빠르게 저물고 등불이 모두 꺼진다 */
  begin() {
    const { g } = this, { W } = g; if (this.on || this.after || this.over) return; const h = W.hour, deep = h >= EVE || h < 2.5; Object.assign(this, { on: true, t: -PRELUDE, n: 0, due: 0, big: 0, dips: 0, h0: h < 12 && deep ? h + 24 : h, burn: 0 }); this.h1 = deep ? this.h0 : EVE; this.gate.state = 'off'; g.hud.show(); g.song(); g.Ear.play('vigil'); this.cast = Object.fromEntries(['gloom', 'shade'].map(k => { const e = KIND[k].foe; return [k, g.mild({ ...e, lv: e.lv - 10 + this.R.lv, ac: e.ac - this.R.ac, dmg: e.dmg.map(v => Math.round(v * this.R.dmg)) })]; }));
  }
  /** 하나가 쓰러졌다. 큰 것은 둘로 갈라진다 */
  slain(f) { this.n++; if (f.dip2) { f.dip2.off(); f.dip2 = null; } if (f.fan) { f.fan.off(); f.fan = null; } if (f.kind !== 'shade' || !this.on) return; for (const s of [-1, 1]) { const q = this.spare('gloom'); if (!q) return; const a = f.yaw + s * 1.57; this.raise(q, f.x + Math.sin(a) * .9, f.z + Math.cos(a) * .9, f.yaw); } }
  spare(kind) { return this.g.foes.find(f => f.kind === kind && f.state === 'gone' && f.t > .5); }
  raise(f, x, z, yaw) { const { g } = this; g.summon(f, x, z, yaw); f.base ??= f.size; f.foe = this.cast[f.kind]; f.full = f.hp = Math.round(f.r.hp * this.R.hp * g.tough()); Object.assign(f, { size: f.base, dread: 0, sunk: 0, wail: 0, mode: null, was: f.hp, dip: some(2, 7), cast: some(2.5, 5), fan: null, dip2: null }); return f; }
  /** 금줄 밑으로 스며 들어와 (x, z)에서 솟는다 */
  seep(f, x, z, a) { const { me } = this.g; this.raise(f, Math.sin(a) * BRINK, -Math.cos(a) * BRINK, Math.atan2(me.x - x, me.z - z)); return Object.assign(f, { state: 'dive', step: 3, mt: 0, tx: x, tz: z, sunk: 1 }); }
  /** 모자란 만큼 부른다: 한쪽에서 한 무리씩, 금줄 바깥의 어둠에서 스며 온다 */
  gather(dt) {
    if ((this.due -= dt) > 0) return; this.due = some(.35, .7); const { g } = this, { foes, me } = g, i = this.beat, late = this.t - i * TRIAL.beat, most = TRIAL.many[i][g.phone ? 1 : 0] * Math.min(1, .45 + late / 20); let n = 0, b = 0; for (const f of foes) if (f.state !== 'gone') f.kind === 'shade' ? b++ : n++;
    if (TRIAL.beat - late < 2.5) return; if (b < TRIAL.big[i] && (this.big -= .5) <= 0 && late > 4) { this.big = 4; const f = this.spare('shade'), at = f && this.spot(some(0, 6.283)); if (at) this.raise(f, at.x, at.z, Math.atan2(me.x - at.x, me.z - at.z)); }
    const a = some(0, 6.283); for (let k = Math.min(Math.ceil(most - n), 3 + i); k > 0; k--) { const f = this.spare('gloom'); if (!f) return; const b = a + some(-.55, .55), at = this.spot(b); if (at) this.seep(f, at.x, at.z, b); }
  }
  spot(a) { const { me, W } = this.g; for (let i = 0; i < 9; i++) { const r = some(8.8, 13.2), b = a + some(-.2, .2) * i, x = Math.sin(b) * r, z = -Math.cos(b) * r; if (!W.blocked(x, z) && Math.hypot(x - me.x, z - me.z) > 4.6) return { x, z }; } return null; }
  lit(x, z) { for (const p of this.posts) if (p.on && Math.hypot(p.x - x, p.z - z) < AURA) return p; return null; }
  /** 어둠 하나의 한 순간. 제 몸짓을 하느라 걷지 않으면 참. d 는 사람까지의 거리 */
  creep(f, dt, d) {
    const { g } = this, { me } = g, still = () => { f.vx = f.vz = f.kx = f.kz = f.sp = 0; f.ox = f.x; f.oz = f.z; }; f.sunk = Math.max(0, f.sunk - dt * 4.5); if (f.hp < f.was) f.dread = Math.max(0, f.dread - (f.was - f.hp) / f.full * 1.5); f.was = f.hp;
    const p = this.lit(f.x, f.z); if (p) { f.dread = Math.max(0, f.dread - dt * .7); f.scorch = (f.scorch || some(.2, .7)) - dt; if (f.scorch <= 0) { f.scorch = .75; g.five.spray(p.k, f.x, f.y + f.r.hit, f.z, 3, .5); g.ache(f, Math.max(1, Math.round(f.full * (f.kind === 'shade' ? .012 : .07))), FLAMES[p.k].ink); if (!g.alive(f)) return true; } } else if (this.on && !f.stun) f.dread = Math.min(1, f.dread + dt / TRIAL.grow);
    f.size = f.base * (1 + .42 * ease(f.dread)); if (f.stun > 0) { if (f.fan) { f.fan.off(); f.fan = null; } f.mode = null; f.wail = 0; return false; }
    if (f.kind === 'shade') {
      if (f.mode === 'wail') { const was = f.mt; f.mt += dt; f.wail = f.mt < 1.15 ? ease(Math.min(1, f.mt / .8)) * .6 : 1 - ease(clamp((f.mt - 1.5) / .5, 0, 1)); still(); f.pace *= .8; if (was < 1.15 && f.mt >= 1.15) { g.Ear.play('wail', g.side(f)); f.fan?.fire(); f.fan = null; this.breath(f); const a = Math.abs(wrap(Math.atan2(me.x - f.x, me.z - f.z) - f.yaw)); if (d < 5.6 && a < .62) g.hurt(some(...KIND.shade.foe.dmg) * this.R.dmg * g.soft() * 1.7, f); } if (f.mt > 2) { f.mode = null; f.wail = 0; f.cast = some(5, 8); } return true; }
      if ((f.cast -= dt) <= 0 && d < 4.6 && !f.swing) { const s = this.fans.find(s => !s.m.visible); if (s) { f.mode = 'wail'; f.mt = 0; f.yaw = Math.atan2(me.x - f.x, me.z - f.z); f.fan = s; s.show(g.W, f.x, f.z, 5.6, 1.15, f.yaw, .62); g.Ear.play('charge', g.side(f), .6); still(); return true; } f.cast = 1; }
      return false;
    }
    if (this.on && !p && d > 4.6 && d < 12 && (f.dip -= dt) <= 0) { f.dip = some(6, 12); if (this.dips < 2 + this.beat && !me.down) { this.dips++; f.state = 'dive'; f.step = 0; f.mt = 0; f.swing = 0; f.burn = null; still(); g.Ear.play('sink', g.side(f)); return true; } } return false;
  }
  /** 땅에 스며 미끄러져 온다: 스미고(0), 미끄러지고(1), 발밑에서 부풀다가(2) 솟는다. 금줄 바깥에서 스며 들어올 때는 미끄러져 와(3) 그 자리에서 일어선다 */
  dive(f, dt) {
    const { g } = this, { me, W, F } = g, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz) || 1; f.mt += dt; f.vx = f.vz = f.kx = f.kz = f.sp = f.pace = f.swing = 0; f.ox = f.x; f.oz = f.z; f.size += (f.base - f.size) * Math.min(1, dt * 6);
    if (f.step === 0) { f.sunk = Math.min(1, f.mt / .42); if (f.mt > .42) { f.step = 1; f.mt = 0; } return; } f.sunk = 1; if (Math.random() < dt * 26) { const a = some(0, 6.283); F.fire.add(f.x + Math.sin(a) * .55, f.y + .04, f.z + Math.cos(a) * .55, 0, some(.3, 1), 0, some(.025, .05), some(.25, .5), pick(MOON)); }
    if (f.step === 3) { const ax = f.tx - f.x, az = f.tz - f.z, q = Math.hypot(ax, az) || 1, v = Math.min(q, dt * Math.min(6.4, 2 + f.mt * 6)); f.x += ax / q * v; f.z += az / q * v; f.y = W.height(f.x, f.z); if (q < .12 || f.mt > 4) { Object.assign(f, { state: 'rise', t: 0, sunk: 0, hx: f.x, hz: f.z, yaw: Math.atan2(dx, dz) }); g.Ear.play('rise', g.side(f), .5); } return; }
    if (f.step === 1) { const v = Math.min(d, 7.4 * dt * Math.min(1, .35 + f.mt * 2)); f.x += dx / d * v; f.z += dz / d * v; W.push(f, .3); f.y = W.height(f.x, f.z); f.yaw = Math.atan2(dx, dz); if (d < .7 || f.mt > 1.9 || me.down) { f.step = 2; f.mt = 0; const s = this.signs.find(s => !s.m.visible); if (s) { f.dip2 = s; s.show(W, f.x, f.z, 1.3, .58); } g.Ear.play('swellup', g.side(f)); } return; }
    if (f.mt < .58) return; f.dip2?.fire(); f.dip2 = null; this.dips = Math.max(0, this.dips - 1); Object.assign(f, { state: 'on', t: 1, swing: .36, lunge: .1, wait: 1.2, angry: true, squash: -.35 }); g.Ear.play('burst', g.side(f)); F.ash(f.x, f.y, f.z, .7, 14, NIGHT); for (let i = 0; i < 9; i++) { const a = some(0, 6.283); F.fire.add(f.x + Math.sin(a) * .5, f.y + .1, f.z + Math.cos(a) * .5, Math.sin(a), some(1.4, 3.4), Math.cos(a), some(.04, .08), some(.3, .6), pick(MOON)); } if (d < 1.35 && !me.down) { f.swing = .53; g.blow(f, 1.5); }
  }
  /** 울부짖음이 뿜는 달빛 어린 어둠 */
  breath(f) { const { F } = this.g; for (let i = 0; i < 46; i++) { const a = f.yaw + some(-.6, .6), v = some(3, 9), r = some(.5, 1.4), q = [f.x + Math.sin(a) * r, f.y + some(1, 2.1), f.z + Math.cos(a) * r, Math.sin(a) * v, some(-.8, 1), Math.cos(a) * v]; i % 3 ? F.fire.add(...q, some(.05, .12), some(.35, .75), pick(MOON)) : F.bits.add(...q, some(.06, .14), some(.5, .9), pick(NIGHT), f.y); } }
  /** 장승이 눈을 뜬다 */
  open(p) {
    const { g } = this, { F, Ear, five } = g; p.on = true; p.u = 0; p.m.visible = true; p.lamps.forEach((l, i) => this.swell.push({ l, to: i ? 1.05 : 1.4, t: -.15 * i, seen: -1 })); Ear.play('guard', g.side(p), .75); Ear.play('kindle'); five.bloom(p.k, p.x + Math.sin(p.yaw) * 1.2, p.y + 1.4, p.z + Math.cos(p.yaw) * 1.2, 40); for (const [x, y, z] of p.pots) five.spray(p.k, x, y + .2, z, 22, 1.1); F.ash(p.x, p.y + 1, p.z, 1, 26, [0x8a7a66, 0x6b5b4b, 0xa89880]);
    this.wave = { x: p.x, z: p.z, r: .5, k: p.k, hit: new Set() }; this.floor.u.wink.value.set(FLAMES[p.k].hue[1]); g.heal(TRIAL.heal); g.hud.ring(p.i);
  }
  /** 눈 뜬 장승의 빛이 마당을 쓸고 지나간다: 닿은 어둠은 밀려나 굳고, 작은 것은 거의 꺼진다 */
  sweep(dt) { const { g } = this, w = this.wave; w.r += dt * 15; this.floor.u.wave.value.set(w.x, w.z, w.r, clamp((30 - w.r) / 12, 0, 1)); for (const f of g.foes) { if (f.state === 'gone' || f.state === 'rise' || w.hit.has(f)) continue; const x = f.x - w.x, z = f.z - w.z, d = Math.hypot(x, z) || 1; if (d > w.r) continue; w.hit.add(f); if (f.state === 'dive') { f.state = 'on'; f.step = 0; f.dip2?.off(); f.dip2 = null; this.dips = Math.max(0, this.dips - 1); } f.dread = 0; f.swing = 0; f.stun = 1.3; f.kx = x / d * 8 * f.r.light; f.kz = z / d * 8 * f.r.light; g.five.spray(w.k, f.x, f.y + f.r.hit, f.z, 5, .9, [x / d, z / d]); g.ache(f, Math.round(f.full * (this.on ? f.kind === 'shade' ? .25 : .6 : 2)), FLAMES[w.k].ink); } if (w.r > 30) { this.wave = null; this.floor.u.wave.value.w = 0; } }
  /** 시험하는 동안에는 마당을 벗어날 수 없다 */
  hold(p) { if (!this.on && !this.after) return; const d = Math.hypot(p.x, p.z); if (d > HOLD) { p.x *= HOLD / d; p.z *= HOLD / d; } }
  step(dt, t, eye) {
    const { g, floor: { u } } = this, { W, F, five, me } = g; u.t.value = t; u.me.value.set(me.x, me.z); u.on.value += ((this.on || this.after ? 1 : 0) - u.on.value) * Math.min(1, dt * 2); u.ask.value += ((!this.on && !this.after && !this.over && !me.down && g.can() ? 1 : 0) - u.ask.value) * Math.min(1, dt * 3); for (const s of [...this.signs, ...this.fans]) s.step(dt); if (this.gate.state === 'on') this.gate.hail = Math.hypot(me.x, me.z) < 24; if (u.ask.value > .5 && Math.random() < dt * 9) { const a = some(0, 6.283), r = some(.3, 3); F.fire.add(Math.sin(a) * r, this.gate.y + .1, Math.cos(a) * r, 0, some(.5, 1.5), 0, some(.025, .055), some(.8, 1.5), pick(MOON)); }
    for (const p of this.posts) { if (!p.on) continue; p.u = Math.min(1, p.u + dt / 1.3); u.lit.value[p.i] = ease(p.u); const q = p.m.geometry.attributes.aMood; q.setXY(0, 1 - Math.min(1, p.u * 1.25), .25 * Math.max(0, 1 - p.u)); q.needsUpdate = true; if (eye) for (const [i, [x, y, z]] of p.pots.entries()) { const e = Math.hypot(x - eye.x, z - eye.z); five.show(p.k, x, y, z, 1.35 * ease(p.u), 20 + p.i * 2 + i, e < 20 ? 1 : 0); } }
    if (this.swell.length) this.swell = this.swell.filter(s => { s.t += dt; const k = clamp(s.t / 1.1, 0, 1); s.l[3] = s.to * ease(k); if (k - s.seen > .11 || k >= 1) { s.seen = k; W.relight(s.l[0], s.l[2], 4.4 * s.l[4]); } return k < 1; }); if (this.wave) this.sweep(dt); this.maw.step(dt, t, eye);
    if (this.after) { const k = 1 - (this.after -= dt) / AFTER; W.hour = mix(DAWN, SUN, ease(clamp(k, 0, 1))) % 24; if (k > .45) for (const f of g.foes) if (f.state !== 'gone') { f.hp = 0; f.state = 'gone'; f.t = 0; f.back = 1e9; F.crumble(f, 12, f.r.ash); } if (this.after <= 0) { this.after = 0; W.hour = SUN % 24; g.hud.hide(); g.won(); } return; } if (!this.on) return; if (me.down) return this.stop();
    this.t += dt; const { t: s } = this; if (s < 0) { W.hour = mix(this.h0, this.h1, ease(1 + s / PRELUDE)) % 24; return; } W.hour = mix(this.h1, DAWN, s / TRIAL.sec) % 24; u.k.value = Math.min(5, s / TRIAL.beat); g.hud.set(s); this.head(dt); this.gather(dt); const now = Math.floor(s / TRIAL.beat); if (now && !this.posts[now - 1].on) this.open(this.posts[now - 1]); if (s >= TRIAL.sec - TRIAL.beat + 1.5 && !this.maw.on) this.maw.wake(me.x * .5, me.z * .5); if (s >= TRIAL.sec) this.end();
  }
  /** 고리를 기어가는 불빛의 머리에서 튀는 불티 */
  head(dt) { if (Math.random() > dt * 34) return; const a = this.floor.u.k.value / 5 * 6.2832, x = Math.sin(a) * RING, z = -Math.cos(a) * RING, k = this.posts[this.beat].k; this.g.five.spray(k, x, this.g.W.height(x, z) + .1, z, 1, .6); }
  /** 날이 밝는다: 남은 어둠이 모두 타 사라진다 */
  end() { const { g } = this; this.on = false; this.over = true; this.after = AFTER; for (const s of [...this.signs, ...this.fans]) s.off(); this.maw.gone(true); g.song(); g.dawn(); }
  /** 쓰러지거나 나가면 처음부터 */
  stop() { if (!this.on) return; this.on = false; this.maw.gone(false); this.g.hud.hide(); this.g.song(); }
}

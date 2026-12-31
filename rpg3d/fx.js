// 빛 효과: 칼 지나간 자리, 불티, 땅의 충격 고리, 번쩍임. 쇼룸과 게임이 같이 쓴다
import * as T from '../closet/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
// 스킬 색: 노랑, 파랑, 빨강, 보라. 0 은 평타(도깨비불)
export const TINT = [0x58c4ff, 0xffc63a, 0x3f9dff, 0xff4a34, 0xa85cff].map(c => new T.Color(c));
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const add = o => new T.ShaderMaterial({ transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide, fog:false, ...o });
/** 칼 지나간 자리: 칼몸을 따라 띠를 잇는다. 칼끝이 빠를 때만 켜진다 */
export class Trail {
  constructor(scene, H) {
    this.H = H; this.S = []; this.life = .20; this.sub = 5; this.max = 120; const n = this.max, g = new T.BufferGeometry(); this.g = g; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(n * 6), 3).setUsage(T.DynamicDrawUsage));
    const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); g.setDrawRange(0, 0); this.u = { c:{ value:TINT[0].clone() }, t:{ value:0 }, p:{ value:1 } };
    this.mesh = new T.Mesh(g, add({ uniforms:this.u, vertexShader:`attribute vec3 k;varying vec3 q;void main(){q=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:NOISE + `uniform vec3 c;uniform float t,p;varying vec3 q;void main(){float a=q.x,s=q.y,n=ns(vec2(s*5.+t*2.,a*4.-t*7.))*.6+ns(vec2(s*13.,a*9.-t*12.))*.4;float f=pow(1.-a,1.25)*smoothstep(0.,.8,s+n*.2);f*=mix(1.,smoothstep(.12,.62,n+(1.-a)*.45),.8);float w=smoothstep(.72,.98,s)*(1.-a*.7)+pow(1.-a,10.)*.35;vec3 o=mix(c,vec3(1.),clamp(w,0.,.8));gl_FragColor=vec4(o*f*q.z*p*(.42+w*.85),1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.m = new T.Matrix4(); this.last = V();
  }
  update(dt) {
    this.u.t.value += dt; const H = this.H, S = this.S; for (const s of S) s.a += dt / this.life; while (S.length && S[0].a > 1) S.shift();
    if (H.armed > .5) { const m = this.m.multiplyMatrices(H.root.matrixWorld, H.sword.matrix), b = V(.42, 0, -.05).applyMatrix4(m), e = V(1.43, 0, -.02).applyMatrix4(m), v = dt > 0 ? e.distanceTo(this.last) / dt : 0; this.last.copy(e); const k = v > 90 ? 0 : ss(7, 17, v), z = S.at(-1); S.push({ b, e, a:0, s:k, d:z && z.s > .02 ? z.d + z.e.distanceTo(e) : 0 }); this.v = v; }
    const P = this.g.attributes.position, K = this.g.attributes.k, n = S.length; let i = 0; if (n > 1) { const cr = (k, u, a) => { const q = j => S[Math.max(0, Math.min(n - 1, j))][k], u2 = u * u, u3 = u2 * u, [A, B, C, D] = [q(a - 1), q(a), q(a + 1), q(a + 2)]; return V().addScaledVector(A, -.5 * u3 + u2 - .5 * u).addScaledVector(B, 1.5 * u3 - 2.5 * u2 + 1).addScaledVector(C, -1.5 * u3 + 2 * u2 + .5 * u).addScaledVector(D, .5 * u3 - .5 * u2); };
      for (let a = 0; a < n - 1; a++) for (let j = 0; j < this.sub || (a === n - 2 && j === this.sub); j++) { if (i >= this.max) break; const u = j / this.sub, x = S[a], y = S[a + 1], b = cr('b', u, a), e = cr('e', u, a), age = Math.min(1, x.a + (y.a - x.a) * u), s = x.s + (y.s - x.s) * u, far = 1 - Math.min(1, (x.d + (Math.max(x.d, y.d) - x.d) * u) / 1.7), t = Math.max(age, far * far), q = .08 + .92 * Math.pow(t, .75); b.lerp(e, q); P.setXYZ(i * 2, b.x, b.y, b.z); P.setXYZ(i * 2 + 1, e.x, e.y, e.z); K.setXYZ(i * 2, t, 0, s); K.setXYZ(i * 2 + 1, t, 1, s); i++; } }
    this.g.setDrawRange(0, Math.max(0, i - 1) * 6); P.needsUpdate = K.needsUpdate = true; this.mesh.visible = i > 1;
  }
}
/** 불티와 불꽃 */
export class Sparks {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.L = Array.from({ length:n }, () => ({ p:V(), v:V(), l:0 })); const g = this.g = new T.BufferGeometry(), at = (k, s) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * s), s).setUsage(T.DynamicDrawUsage)); at('position', 3); at('col', 3); at('z', 2); this.u = { h:{ value:800 } };
    this.mesh = new T.Points(g, add({ uniforms:this.u, vertexShader:`attribute vec3 col;attribute vec2 z;varying vec3 c;varying float a;uniform float h;void main(){c=col;a=z.y;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=z.x*h/max(.3,-m.z);}`, fragmentShader:`varying vec3 c;varying float a;void main(){vec2 p=gl_PointCoord-.5;p.y=p.y*.8+abs(p.x)*.25*sign(p.y);float d=length(p)*2.;float g=smoothstep(1.,.1,d);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.62,.05,d)*.75)*g*a,1.);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh);
  }
  put(p, v, o) { const q = this.L[this.i = (this.i + 1) % this.n]; q.p.copy(p); q.v.copy(v); Object.assign(q, { l:o.life, L:o.life, s:o.size, c:o.color, g:o.g ?? 0, d:o.drag ?? 1.5, w:o.sway ?? 0, r:Math.random() * 9 }); }
  update(dt, h) { this.u.h.value = h; const P = this.g.attributes.position, C = this.g.attributes.col, Z = this.g.attributes.z; for (let i = 0; i < this.n; i++) { const q = this.L[i]; if (q.l <= 0) { Z.setXY(i, 0, 0); continue; } q.l -= dt; q.v.multiplyScalar(Math.exp(-q.d * dt)); q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.w) { q.p.x += Math.sin(q.l * 9 + q.r) * q.w * dt; q.p.z += Math.cos(q.l * 8 + q.r) * q.w * dt; } if (q.p.y < .02) { q.p.y = .02; q.v.y *= -.35; } const k = Math.max(0, q.l / q.L); P.setXYZ(i, q.p.x, q.p.y, q.p.z); C.setXYZ(i, q.c.r, q.c.g, q.c.b); Z.setXY(i, q.s * (.35 + .65 * k), Math.min(1, k * 1.6)); } P.needsUpdate = C.needsUpdate = Z.needsUpdate = true; }
}
/** 땅에 퍼지는 고리(kind 0)와 갈라진 자국(kind 1) */
export class Rings {
  constructor(scene, n = 5) { this.L = []; const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); for (let i = 0; i < n; i++) { const u = { c:{ value:new T.Color() }, k:{ value:0 }, kind:{ value:0 }, r:{ value:0 } }, m = new T.Mesh(g, add({ uniforms:u, depthTest:true, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4, vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:NOISE + `uniform vec3 c;uniform float k,kind,r;varying vec2 q;void main(){float d=length(q),a=atan(q.y,q.x);float o=0.,w=0.;if(kind<.5){float e=1.-pow(1.-k,2.6),n=ns(vec2(a*5.+r,k*3.))*.5+ns(vec2(a*14.,k*6.+r))*.5;float x=d/(e*.92+.02);o=smoothstep(.42-n*.3,.98,x)*(1.-smoothstep(.98,1.03,x))*pow(1.-k,1.3);w=smoothstep(.86,.99,x)*(1.-smoothstep(1.,1.03,x));o+=(1.-smoothstep(0.,.75,d))*pow(1.-k,5.)*.6;}else{float n=ns(vec2(a*3.2+r,d*2.5))+ns(vec2(a*9.+r,d*7.))*.45,g=abs(fract(a*1.114+n*.42+r)-.5)*2.;float z=smoothstep(1.-.10*(1.-d),1.,g);float l=.55+.45*h2(vec2(floor(a*1.114+n*.42+r+.5),r));z*=1.-smoothstep(l*.55,l*.95,d);o=z*(1.-smoothstep(.35,1.,k))*1.5+(1.-smoothstep(0.,.42,d))*pow(1.-k,3.)*.7;w=z*(1.-k);}gl_FragColor=vec4(mix(c,vec3(1.),clamp(w*.6,0.,.8))*o,1.);}` })); m.visible = false; m.renderOrder = 4; scene.add(m); this.L.push({ m, u, t:1, d:1 }); } this.i = 0; }
  put(p, color, size, dur, kind = 0) { const q = this.L[this.i = (this.i + 1) % this.L.length]; q.m.position.set(p.x, .10, p.z); q.m.scale.setScalar(size); q.u.c.value.copy(color); q.u.kind.value = kind; q.u.r.value = Math.random() * 40; q.t = 0; q.d = dur; q.m.visible = true; }
  update(dt) { for (const q of this.L) { if (!q.m.visible) continue; q.t += dt; q.u.k.value = Math.min(1, q.t / q.d); if (q.t >= q.d) q.m.visible = false; } }
}
/** 캐릭터 하나의 효과를 묶는다 */
export class HeroFx {
  constructor(scene, A) {
    this.A = A; this.trail = new Trail(scene, A.H); this.sparks = new Sparks(scene); this.rings = new Rings(scene); this.light = new T.PointLight(0xffffff, 0, 9, 1.6); scene.add(this.light); this.flash = 0; this.shake = 0; this.buff = 0; this.acc = 0; this.tint = TINT[0];
    A.on.play = a => { if (a.quiet) return; this.tint = TINT[a.skill || 0]; this.trail.u.c.value.copy(this.tint); this.trail.u.p.value = a.skill ? 1.5 : 1; this.trail.life = a.skill === 2 ? .30 : a.skill ? .26 : .20; };
    A.on.hit = (a, left) => this.hit(a, left);
  }
  front(d, y = 0) { const { pos, yaw } = this.A; return V(pos.x + Math.sin(yaw) * d, y, pos.z + Math.cos(yaw) * d); }
  burst(p, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = rnd(o.up?.[0] ?? .2, o.up?.[1] ?? 1), s = rnd(o.v[0], o.v[1]); this.sparks.put(V(p.x + Math.cos(a) * (o.r || 0) * Math.random(), p.y + rnd(0, o.h || .1), p.z + Math.sin(a) * (o.r || 0) * Math.random()), V(Math.cos(a) * s * (1 - u * .5), s * u, Math.sin(a) * s * (1 - u * .5)), { life:rnd(o.life[0], o.life[1]), size:rnd(o.size[0], o.size[1]), color:o.color, g:o.g ?? 5, drag:o.drag ?? 2, sway:o.sway }); } }
  glow(p, c, k) { this.light.position.copy(p); this.light.color.copy(c); this.flash = k; }
  hit(a, left) {
    const c = this.tint, me = this.A.pos; if (a.skill === 1) { const p = this.front(1.35); this.rings.put(p, c, 1.5, .5); this.rings.put(p, c, 1.7, .9, 1); this.burst(p, 46, { v:[2, 6.5], up:[.3, 1], life:[.3, .75], size:[.03, .09], color:c, g:11 }); this.glow(p.setY(.7), c, 8); this.shake = .055; }
    else if (a.skill === 2) { this.rings.put(me, c, 2.6, .55); this.burst(V(me.x, .5, me.z), 24, { v:[3, 6], up:[.05, .35], life:[.25, .5], size:[.03, .08], color:c, g:2, r:1 }); this.glow(V(me.x, 1.1, me.z), c, 6); this.shake = left ? .018 : .035; }
    else if (a.skill === 3) { this.buff = 15; this.rings.put(me, c, 2.1, .7); this.burst(V(me.x, .1, me.z), 60, { v:[1.5, 5], up:[.6, 1], life:[.5, 1.1], size:[.05, .14], color:c, g:-1.5, r:.8, drag:2.5, sway:.6 }); this.glow(V(me.x, 1.2, me.z), c, 9); this.shake = .03; }
    else if (a.skill === 4) { const p = this.front(1.3); this.rings.put(p, c, 3.2, .7); this.rings.put(p, c, 2.6, 1.5, 1); this.burst(p, 90, { v:[2.5, 9], up:[.35, 1], life:[.4, 1.1], size:[.04, .13], color:c, g:10 }); this.burst(p, 40, { v:[.6, 2.4], up:[.8, 1], life:[.7, 1.5], size:[.08, .2], color:c, g:-1.6, r:1.6, sway:.7 }); this.glow(p.setY(.9), c, 17); this.shake = .11; }
  }
  update(dt, h) {
    this.trail.update(dt); const A = this.A, act = A.act; if (this.buff > 0) { this.buff -= dt; this.acc += dt * 34; const H = A.H; while (this.acc > 1) { this.acc--; const b = ['Hips', 'Spine2', 'LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg', 'Head'][Math.random() * 7 | 0], p = H.bones[b].getWorldPosition(V()); p.x += rnd(-.16, .16); p.z += rnd(-.16, .16); this.sparks.put(p, V(0, rnd(.5, 1.3), 0), { life:rnd(.35, .8), size:rnd(.04, .11), color:TINT[3], g:-1, drag:1, sway:.5 }); } }
    if (act?.skill && this.trail.v > 9) { this.acc2 = (this.acc2 || 0) + dt * 90; const m = this.trail.m; while (this.acc2 > 1) { this.acc2--; const p = V(rnd(.6, 1.42), 0, -.04).applyMatrix4(m); this.sparks.put(p, V(rnd(-.5, .5), rnd(0, .9), rnd(-.5, .5)), { life:rnd(.2, .55), size:rnd(.03, .08), color:this.tint, g:-.8, drag:2 }); } }
    this.flash *= Math.exp(-dt * 7); this.light.intensity = this.flash < .05 ? 0 : this.flash; this.shake *= Math.exp(-dt * 9); this.sparks.update(dt, h); this.rings.update(dt);
  }
}

// 색칠 숨바꼭질: 새 맵을 짓는 도구.
// - 물건 모형은 블렌더(tools/hide/build_kit.py)가 만든 kit.bin 에서 가져와 자리마다 놓고, 맵 하나를 몇 덩어리로 합쳐요.
// - 무늬는 그림이 아니라 셈으로 그려요(가까이서도 멀리서도 또렷함). 같은 셈을 여기(JS)에서도 해서 누른 자리의 색을 정확히 뽑아요.
// - 빛은 "세상의 자리와 면의 방향"만으로 정해져요. 벽에 붙은 몸도 같은 셈을 쓰니, 같은 색이면 벽과 똑같이 보여요.
// 화면 라이브러리(three)를 쓰지 않아서 빛 굽는 도구(tools/hide/bake.mjs)도 이 파일을 그대로 읽어요.

// ===== 무늬 =====
export const KIND = { solid: 0, v: 1, h: 2, check: 3, dots: 4, diag: 5, dia: 6, zig: 7, scale: 8, tri: 9, plus: 10, star: 11, flower: 12, brick: 13, plank: 14, grid: 15, wave: 16, heart: 17, hex: 18, ring: 19 };
const hx = c => typeof c === 'number' ? c : parseInt(c.slice(1), 16);
/** 무늬 하나: 종류, 두 색, 한 바퀴 크기(미터), 시작 자리 */
export const S = (k, a, b = a, s = 0.7, o) => ({ k: KIND[k], a: hx(a), b: hx(b), s, ou: 0, ov: 0, ...o });
const fr = x => x - Math.floor(x);
const star5 = (x, y, r, f) => {   // 별까지의 거리 (안쪽이 -)
  const k1x = 0.809016994, k1y = -0.587785252; x = Math.abs(x); let d = 2 * Math.max(x * k1x + y * k1y, 0); x -= d * k1x; y -= d * k1y;
  d = 2 * Math.max(-x * k1x + y * k1y, 0); x -= -d * k1x; y -= d * k1y; x = Math.abs(x); y -= r;
  const bx = f * -k1y, by = f * k1x - 1, h = Math.max(0, Math.min(r, (x * bx + y * by) / (bx * bx + by * by))), px = x - bx * h, py = y - by * h;
  return Math.hypot(px, py) * Math.sign(y * bx - x * by);
};
/** 무늬의 그 자리가 둘째 색이면 1 (화면을 그리는 셈과 같은 식) */
export function pat(k, x, y) {
  const cell = (st = 1) => { const qy = y * 2, r = Math.floor(qy), qx = x * 2 + (st ? 0.5 * (((r % 2) + 2) % 2) : 0); return [fr(qx) - 0.5, fr(qy) - 0.5, r]; };
  switch (k) {
    case 1: return fr(x) >= 0.5 ? 1 : 0;
    case 2: return fr(y) >= 0.5 ? 1 : 0;
    case 3: return (fr(x) >= 0.5) !== (fr(y) >= 0.5) ? 1 : 0;
    case 4: { const [a, b] = cell(); return Math.hypot(a, b) < 0.32 ? 1 : 0; }
    case 5: return fr(x + y) >= 0.5 ? 1 : 0;
    case 6: return (fr(x + y) >= 0.5) !== (fr(x - y) >= 0.5) ? 1 : 0;
    case 7: return fr(y + Math.abs(fr(x) - 0.5)) >= 0.5 ? 1 : 0;
    case 8: { const [a, b, r] = cell(), p = ((r % 2) + 2) % 2, inn = Math.hypot(a, b + 0.5) < 0.5; return inn ? p : 1 - p; }
    case 9: { const [a, b] = cell(); return (1 - 2 * Math.abs(a)) - (b + 0.5) > 0 ? 1 : 0; }
    case 10: { const [a, b] = cell(), X = Math.abs(a), Y = Math.abs(b); return Math.min(Math.max(X - 0.37, Y - 0.13), Math.max(X - 0.13, Y - 0.37)) < 0 ? 1 : 0; }
    case 11: { const [a, b] = cell(); return star5(a, b - 0.02, 0.43, 0.5) < 0 ? 1 : 0; }
    case 12: { const [a, b] = cell(); return Math.hypot(a, b) < 0.31 + 0.08 * Math.cos(5 * Math.atan2(a, b)) ? 1 : 0; }
    case 13: { const qy = y * 4, r = Math.floor(qy), a = fr(x * 2 + 0.5 * (((r % 2) + 2) % 2)), b = fr(qy); return Math.max(Math.abs(a - 0.5) - 0.465, Math.abs(b - 0.5) - 0.43) > 0 ? 1 : 0; }
    case 14: { const r = Math.floor(y * 2); return (fr(x * 0.25 + 0.3 * fr(r * 0.618034)) >= 0.5) !== (fr(y) >= 0.5) ? 1 : 0; }
    case 15: return Math.max(Math.abs(fr(x * 2) - 0.5), Math.abs(fr(y * 2) - 0.5)) > 0.45 ? 1 : 0;
    case 16: return fr(y + 0.09 * Math.sin(6.2831853 * x)) >= 0.5 ? 1 : 0;
    case 17: { let [a, b] = cell(); a = Math.abs(a) / 0.72; b = (b + 0.37) / 0.72; const d = a + b > 1 ? Math.hypot(a - 0.25, b - 0.75) - 0.35355 : Math.min(Math.hypot(a, b - 1), Math.hypot(a - 0.5 * Math.max(a + b, 0), b - 0.5 * Math.max(a + b, 0))) * Math.sign(a - b); return d < 0 ? 1 : 0; }
    case 18: { const s = 1.7320508, a = [x - 3 * Math.floor(x / 3 + 0.5), y - s * Math.floor(y / s + 0.5)], b = [x - 1.5 - 3 * Math.floor((x - 1.5) / 3 + 0.5), y - s / 2 - s * Math.floor((y - s / 2) / s + 0.5)], q = Math.hypot(...a) < Math.hypot(...b) ? a : b, X = Math.abs(q[0]), Y = Math.abs(q[1]); return Math.max(X, X * 0.5 + Y * 0.8660254) < 0.62 ? 1 : 0; }
    case 19: { const [a, b] = cell(), d = Math.hypot(a, b); return Math.min(Math.abs(d - 0.3) - 0.07, d - 0.11) < 0 ? 1 : 0; }
  }
  return 0;
}
export const GLSL_PATTERN = `
float sq(float x,float w){w=max(w,1e-4);x-=.5*w;vec2 q=vec2(x,x+w),I=floor(q)*.5+max(fract(q)-.5,0.);return clamp((I.y-I.x)/w,0.,1.);}
float aa(float d,float w,float m){float s=clamp(.5-d/max(w,1e-4),0.,1.);return mix(s,m,smoothstep(.35,.8,w));}
float star5(vec2 p,float r,float f){const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 b=f*vec2(-k1.y,k1.x)-vec2(0.,1.);float h=clamp(dot(p,b)/dot(b,b),0.,r);return length(p-b*h)*sign(p.y*b.x-p.x*b.y);}
float pat(int k,vec2 p){
  vec2 w=fwidth(p);float a,b,r,l=max(w.x,w.y)*2.;vec2 q;
  if(k==0)return 0.;
  if(k==1)return sq(p.x,w.x);
  if(k==2)return sq(p.y,w.y);
  if(k==3){a=sq(p.x,w.x);b=sq(p.y,w.y);return a+b-2.*a*b;}
  if(k==5)return sq(p.x+p.y,fwidth(p.x+p.y));
  if(k==6){a=sq(p.x+p.y,fwidth(p.x+p.y));b=sq(p.x-p.y,fwidth(p.x-p.y));return a+b-2.*a*b;}
  if(k==7)return sq(p.y+abs(fract(p.x)-.5),w.x+w.y);
  if(k==16)return sq(p.y+.09*sin(6.2831853*p.x),w.y+.5*w.x);
  if(k==14){r=floor(p.y*2.);a=sq(p.x*.25+.3*fract(r*.618034),w.x*.25);b=sq(p.y,w.y);return a+b-2.*a*b;}
  if(k==13){r=floor(p.y*4.);q=abs(fract(vec2(p.x*2.+.5*mod(r,2.),p.y*4.))-.5);a=max(aa(.465-q.x,w.x*2.,.07),aa(.43-q.y,w.y*4.,.14));return mix(a,.19,smoothstep(.35,.9,l*2.));}
  if(k==15){q=abs(fract(p*2.)-.5);a=max(aa(.45-q.x,w.x*2.,.1),aa(.45-q.y,w.y*2.,.1));return mix(a,.19,smoothstep(.35,.9,l));}
  if(k==18){const vec2 s=vec2(3.,1.7320508);vec2 u=p-s*floor(p/s+.5),v=p-s*.5;v-=s*floor(v/s+.5);q=abs(dot(u,u)<dot(v,v)?u:v);return aa(max(q.x,q.x*.5+q.y*.8660254)-.62,max(w.x,w.y),.513);}
  r=floor(p.y*2.);q=vec2(fract(p.x*2.+.5*mod(r,2.)),fract(p.y*2.))-.5;
  if(k==19){a=length(q);return aa(min(abs(a-.3)-.07,a-.11),l,.302);}
  if(k==4)return aa(length(q)-.32,l,.322);
  if(k==8){float e=mod(r,2.);a=aa(length(q+vec2(0.,.5))-.5,l,.5);return mix(1.-e,e,a);}
  if(k==9)return aa((q.y+.5)-(1.-2.*abs(q.x)),l*2.2,.5);
  if(k==10){q=abs(q);return aa(min(max(q.x-.37,q.y-.13),max(q.x-.13,q.y-.37)),l,.317);}
  if(k==11)return aa(star5(q-vec2(0.,.02),.43,.5),l,.28);
  if(k==12)return aa(length(q)-.31-.08*cos(5.*atan(q.x,q.y)),l,.31);
  if(k==17){vec2 h=vec2(abs(q.x),q.y+.37)/.72;float d=h.x+h.y>1.?length(h-vec2(.25,.75))-.35355:sqrt(min(dot(h-vec2(0.,1.),h-vec2(0.,1.)),dot(h-.5*max(h.x+h.y,0.),h-.5*max(h.x+h.y,0.))))*sign(h.x-h.y);return aa(d*.72,l,.3);}
  return 0.;
}`;

// ===== 빛: 자리 p 와 방향 n 만으로 정해지는 밝기 =====
// uVP/uVN: 방 안 곳곳에서 여섯 방향으로 받는 빛 (미리 구워 둔 것), uFl: 바닥이 받는 빛, uSh: 창으로 들어온 햇빛이 닿는지
export const GLSL_LIGHT = `
uniform highp sampler3D uVP,uVN;uniform vec3 uV0,uVs;uniform sampler2D uFl;uniform vec4 uFlR;uniform highp sampler2DShadow uSh;uniform mat4 uSM[2];uniform vec3 uSD[2];uniform vec4 uSun,uAmb;uniform vec3 uFy;uniform float uLit,uSx;
uniform sampler2D uGr;uniform vec4 uFa[6],uFb[6];uniform int uFn;
float sun(vec3 p,vec3 n){
  int s=p.z>0.?0:1;float nl=dot(n,uSD[s]);if(nl<=.001)return 0.;
  vec3 c=(uSM[s]*vec4(p+n*.035,1.)).xyz;c.y=c.y*.5+(s==0?0.:.5);if(c.x<=0.||c.x>=1.||c.z>=1.)return 0.;
  float v=0.;
#ifdef FEW
  for(int i=0;i<4;i++)v+=textureLod(uSh,vec3(c.xy+(vec2(float(i&1),float(i>>1))-.5)*uSx,c.z),0.);return nl*v*.25;
#else
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=textureLod(uSh,vec3(c.xy+vec2(float(i),float(j))*uSx,c.z),0.);return nl*v/9.;
#endif
}
float feet(vec3 p){   // 술래 발밑의 옅은 그늘 (바닥도, 바닥에 누운 몸도 똑같이 받아요)
  float v=1.;for(int i=0;i<uFn;i++){vec3 d=p-uFa[i].xyz;vec2 q=vec2(dot(d.xz,uFb[i].xy),dot(d.xz,uFb[i].zw));v*=1.-uFa[i].w*exp(-dot(q,q))*step(d.y,.06)*smoothstep(-1.2,-.02,d.y);}return v;
}
vec3 light(vec3 p,vec3 n){
  if(uLit<.5)return vec3(1.);
  vec2 o=abs(((p+n*.14).xz-uFlR.xy)*uFlR.zw-.5);if(max(o.x,o.y)>.505)return vec3(1.02,1.,.95)*dot(n*n,vec3(.88,n.y>0.?1.:.6,.95));   // 건물 바깥은 낮의 바깥 빛
  vec3 t=((p+n*.14-uV0)*uVs).xzy,a=texture(uVP,t).rgb,b=texture(uVN,t).rgb;a*=a;b*=b;
  float e=dot(n*n,mix(b,a,step(0.,n)));
  if(n.y>.7&&abs(p.y-(p.z<uFy.y&&abs(p.x)<uFy.x?uFy.z:0.))<.06){float f=textureLod(uFl,(p.xz-uFlR.xy)*uFlR.zw,0.).r;e=f*f;}
  e*=uAmb.w;
  if(abs(n.y)<.6)e*=mix(.84,1.,smoothstep(0.,.22,p.y));
  vec3 q=abs(n);vec2 g=q.y>.6?p.xz:q.x>.6?p.zy:p.xy;
  float k=1.+(texture(uGr,g*1.7).r-.5)*.07;
  e=e/(1.+max(0.,e-.86)*.75);
  return (e*mix(vec3(.9,.92,1.05),uAmb.rgb,smoothstep(.42,.9,e))+uSun.rgb*sun(p,n))*k*(uFn>0&&n.y>.7?feet(p):1.);
}
vec3 haze(vec3 c){return mix(c,vec3(.52,.79,1.),smoothstep(38.,80.,1./gl_FragCoord.w));}
vec3 toS(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
vec3 toL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`;

// ===== 모형 묶음 읽기 =====
/** kit.bin: [머리말 길이][머리말 JSON][점 자리 int16 x3 (1/2000 m)][법선 int8 x3][칸 uint8][무늬 자리 int16 x2 (1/1000 m)][면 uint16 x3] */
export function readKit(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let o = 4 + n; o += (4 - o % 4) % 4; const N = head.verts, F = head.faces, out = {};
  const take = (T, k) => { const a = new T(buf, o, k); o += a.byteLength; o += (4 - o % 4) % 4; return a; };
  const P = take(Int16Array, N * 3), Q = take(Int8Array, N * 3), L = take(Uint8Array, N), U = take(Int16Array, N * 2), I = take(Uint16Array, F * 3);
  for (const k in head.pieces) { const p = head.pieces[k]; out[k] = { ...p, name: k, P: P.subarray(p.v * 3, (p.v + p.vn) * 3), Q: Q.subarray(p.v * 3, (p.v + p.vn) * 3), L: L.subarray(p.v, p.v + p.vn), U: U.subarray(p.v * 2, (p.v + p.vn) * 2), I: I.subarray(p.f * 3, (p.f + p.fn) * 3) }; }
  return out;
}

// ===== 맵 짓기 =====
export const TH = 0.3, DW = 1.5, DH = 2.15;   // 벽 두께, 문 너비와 높이
const ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // r: 0 앞이 +z, 1 앞이 +x, 2 앞이 -z, 3 앞이 -x
export class World {
  constructor(kit, base) {
    this.kit = kit || {}; this.base = base || {}; this.objs = []; this.cols = []; this.cast = []; this.lamps = []; this.wins = []; this.chunks = new Map(); this.H = 3; this.split = null;
    this.stage = null;   // 한 단 높은 바닥 [x 반너비, z 끝, 높이]: 이 안(z 가 더 작은 쪽)의 바닥 빛은 그 높이에서 구워요
    this.roofs = []; this.outs = [];   // 방마다 천장 높이가 다를 때: 낮은 천장 [x0, z0, x1, z1, y] 과 그 위의 바깥
  }
  /** 물건 하나: 부딪히는 상자를 같이 만들어요. o.ghost 면 부딪히지 않아요 */
  obj(b, o = {}) {
    const id = this.objs.length, q = { id, b: b.slice(), ceil: !!o.ceil, ghost: !!o.ghost, tris: [] }; this.objs.push(q);
    if (!o.ghost) { this.cols.push({ x0: b[0], x1: b[3], y0: b[1], y1: b[4], z0: b[2], z1: b[5], wall: !!o.wall }); if (!o.nocast) this.cast.push([...b, o.alb ?? 0.62]); }
    return id;
  }
  chunk(x, z) { const k = this.split ? this.split(x, z) : 0; if (!this.chunks.has(k)) this.chunks.set(k, { pos: [], nor: [], uv: [], a: [], b: [], id: [], idx: [] }); return this.chunks.get(k); }
  _v(c, x, y, z, nx, ny, nz, u, v, st, id) {
    c.pos.push(x, y, z); c.nor.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0); c.uv.push((u - st.ou) / st.s, (v - st.ov) / st.s);
    c.a.push(st.a >> 16, (st.a >> 8) & 255, st.a & 255, st.k); c.b.push(st.b >> 16, (st.b >> 8) & 255, st.b & 255, 0); c.id.push(id); return c.id.length - 1;
  }
  _t(c, id, a, b, d) { const t = this.objs[id].tris; if (!t.length || t[t.length - 1][0] !== c || t[t.length - 1][2] !== c.idx.length) t.push([c, c.idx.length, c.idx.length]); c.idx.push(a, b, d); t[t.length - 1][2] = c.idx.length; }
  _c(id) { const b = this.objs[id].b; return this.chunk((b[0] + b[3]) / 2, (b[2] + b[5]) / 2); }
  /** 네모 한 장 (바깥에서 볼 때 반시계 방향 p0~p3), uv 는 미터 */
  quad(id, P, n, U, st) { const c = this._c(id), i = P.map((p, k) => this._v(c, p[0], p[1], p[2], n[0], n[1], n[2], U[k][0], U[k][1], st, id)); this._t(c, id, i[0], i[1], i[2]); this._t(c, id, i[0], i[2], i[3]); }
  /** 모서리를 깎은 상자. st 는 무늬 하나 또는 면마다 {x, X, y, Y, z, Z, all}. skip 에 적은 면은 안 만들어요. o: 무늬 시작 자리 [x, y, z] */
  box(id, B, bev, st, skip = '', o = [0, 0, 0]) {
    const c = this._c(id), lo = [B[0], B[1], B[2]], hi = [B[3], B[4], B[5]], NAME = ['xX', 'yY', 'zZ'], has = (a, s) => !skip.includes(NAME[a][s > 0 ? 1 : 0]);
    const sty = (a, s) => st.k !== undefined ? st : st[NAME[a][s > 0 ? 1 : 0]] || st.all;
    bev = Math.min(bev, ...[0, 1, 2].map(i => (hi[i] - lo[i]) / 2 - 1e-4));
    const uvOf = (a, p) => a === 0 ? [p[2] - o[2], p[1] - o[1]] : a === 1 ? [p[0] - o[0], p[2] - o[2]] : [p[0] - o[0], p[1] - o[1]];
    const pt = (sg, a) => [0, 1, 2].map(k => { const e = sg[k] > 0 ? hi[k] : lo[k]; return k === a || !has(k, sg[k]) ? e : e - sg[k] * bev; });   // 면 a 에 붙은 꼭짓점 (안 만드는 면 쪽은 깎지 않음)
    const push = (p, a, s, ua) => { const n = [0, 0, 0]; n[a] = s; const u = uvOf(ua, p); return this._v(c, p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], sty(ua, ua === a ? s : 1), id); };
    const tri = (i, j, k, w) => { const p = q => [c.pos[q * 3], c.pos[q * 3 + 1], c.pos[q * 3 + 2]], A = p(i), D = p(j), E = p(k), u = D.map((v, m) => v - A[m]), v = E.map((q, m) => q - A[m]); const d = (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2]; if (Math.abs(d) < 1e-14) return; d > 0 ? this._t(c, id, i, j, k) : this._t(c, id, i, k, j); };
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, w = (a + 2) % 3;
      for (const s of [-1, 1]) {
        if (!has(a, s)) continue;
        const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const g = [0, 0, 0]; g[a] = s; g[u] = i; g[w] = j; return push(pt(g, a), a, s, a); }), n = [0, 0, 0]; n[a] = s;
        tri(q[0], q[1], q[2], n); tri(q[0], q[2], q[3], n);
      }
      if (bev > 0) for (const su of [-1, 1]) for (const sw of [-1, 1]) {   // a 방향으로 뻗은 모서리
        if (!has(u, su) || !has(w, sw)) continue;
        const g0 = [0, 0, 0], g1 = [0, 0, 0]; g0[a] = -1; g1[a] = 1; g0[u] = g1[u] = su; g0[w] = g1[w] = sw; const n = [0, 0, 0]; n[u] = su; n[w] = sw;
        const m = u === 1 ? w : u, ms = m === u ? su : sw, st1 = q => { const x = uvOf(m, q[0]); return this._v(c, ...q[0], ...q[1], x[0], x[1], sty(m, ms), id); }, nu = [0, 0, 0], nw = [0, 0, 0]; nu[u] = su; nw[w] = sw;
        const v = [st1([pt(g0, u), nu]), st1([pt(g1, u), nu]), st1([pt(g1, w), nw]), st1([pt(g0, w), nw])]; tri(v[0], v[1], v[2], n); tri(v[0], v[2], v[3], n);
        if (a === 0) for (const g of [g0, g1]) if (has(0, g[0])) {   // 꼭짓점 세모
          const t = [0, 1, 2].map(k => { const nn = [0, 0, 0]; nn[k] = g[k]; const p = pt(g, k), x = uvOf(m, p); return this._v(c, ...p, ...nn, x[0], x[1], sty(m, ms), id); }); tri(t[0], t[1], t[2], g);
        }
      }
    }
  }
  /** 블렌더 모형 놓기. r: 90도씩 돌리기, a: 자유롭게 돌리기(장식만), s: 늘리기, st: 칸 이름마다 무늬 */
  add(id, name, x, y, z, { r = 0, a = 0, s = 1, st = {}, m = 1, t = 0 } = {}) {
    const k = this.kit[name]; if (!k) return; const c = this._c(id), T = this.objs[id].tris; T.push([c, c.idx.length, c.idx.length]); const [cs, sn] = a ? [Math.cos(a), Math.sin(a)] : ROT[r & 3], [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s], map = new Int32Array(k.vn), ct = Math.cos(t), tt = Math.sin(t);
    const sty = k.slots.map(q => { const v = st[q] || this.base[q]; if (!v) throw new Error('무늬가 없어요: ' + name + '.' + q); return v; });
    for (let i = 0; i < k.vn; i++) {
      let px = k.P[i * 3] / 2000 * sx * m, py = k.P[i * 3 + 1] / 2000 * sy; const pz = k.P[i * 3 + 2] / 2000 * sz; if (t) [px, py] = [px * ct - py * tt, px * tt + py * ct]; let nx = k.Q[i * 3] / sx * m, ny = k.Q[i * 3 + 1] / sy, nz = k.Q[i * 3 + 2] / sz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      map[i] = this._v(c, x + px * cs + pz * sn, y + py, z - px * sn + pz * cs, nx * cs + nz * sn, ny, -nx * sn + nz * cs, k.U[i * 2] / 1000 * (Math.abs(k.Q[i * 3]) > 90 ? sz : sx), k.U[i * 2 + 1] / 1000 * (Math.abs(k.Q[i * 3 + 1]) > 90 ? sz : sy), sty[k.L[i]], id);
    }
    for (let i = 0; i < k.I.length; i += 3) m < 0 ? this._t(c, id, map[k.I[i]], map[k.I[i + 2]], map[k.I[i + 1]]) : this._t(c, id, map[k.I[i]], map[k.I[i + 1]], map[k.I[i + 2]]);
  }
  /** 모형 하나를 바닥에 놓고 크기만큼 부딪히게 해요. 가운데가 (x, z) */
  put(name, x, z, o = {}) {
    const k = this.kit[name], sc = o.s ? (Array.isArray(o.s) ? o.s : [o.s, o.s, o.s]) : [1, 1, 1], [w, h, d] = (o.size || k.size).map((v, i) => v * (o.size ? 1 : sc[i])), y = o.y || 0, t = (o.r || 0) & 1, a = (t ? d : w) / 2, b = (t ? w : d) / 2;
    const id = this.obj([x - a, y, z - b, x + a, y + h, z + b], o); this.add(id, name, x, y, z, o); return id;
  }

  // ----- 벽 -----
  /** ax 'x': x = c 인 벽(z 로 뻗음), 'z': z = c 인 벽(x 로 뻗음). A 는 - 쪽 면, B 는 + 쪽 면의 꾸밈. doors: 문 가운데 자리들, wins: 바깥벽의 창 [{c, w, y0, y1}] (빛이 들어오는 구멍) */
  wall(ax, c, a0, a1, H, A, B, { doors = [], wins = [], y = 0, ends = [false, false] } = {}) {
    const X = ax === 'x', T = TH / 2, W = this, box = (p, q, y0, y1) => X ? [c - T, y0, p, c + T, y1, q] : [p, y0, c - T, q, y1, c + T], ids = [];
    const seg = (p, q, y0, y1, endL, endR, top) => {
      if (q - p < 0.02) return -1;
      const id = W.obj(box(p, q, y0, y1), { wall: true, nocast: wins.length > 0, alb: 0.74 });
      for (const s of [-1, 1]) {
        const L = s < 0 ? A : B; if (!L) continue; const f = c + s * T, n = X ? [s, 0, 0] : [0, 0, s];
        // 벽지·징두리판은 납작하게, 걸레받이·띠·위 몰딩은 1cm 남짓 도드라지게 (벽에 붙은 몸보다는 뒤에 있어요)
        const flat = (h0, h1, st) => { const lo = Math.max(h0, y0), hi = Math.min(h1, y1); if (hi - lo < 0.005) return; const g = (u, v) => X ? [f, v, u] : [u, v, f], fw = X ? s < 0 : s > 0, u = L.o || 0; const Q = fw ? [[p, lo], [q, lo], [q, hi], [p, hi]] : [[q, lo], [p, lo], [p, hi], [q, hi]]; W.quad(id, Q.map(([a, b]) => g(a, b)), n, Q.map(([a, b]) => [a - u, b - (st.base || 0)]), st); };
        const trim = (h0, h1, d, st, bev = 0.004) => { const lo = Math.max(h0, y0), hi = Math.min(h1, y1); if (hi - lo < 0.02) return; const a = s < 0 ? f - d : f, b = s < 0 ? f : f + d; W.box(id, X ? [a, lo, p, b, hi, q] : [p, lo, a, q, hi, b], bev, st, X ? (s < 0 ? 'X' : 'x') + 'zZ' : (s < 0 ? 'Z' : 'z') + 'xX'); };
        if (L.full) { flat(0, L.top ? L.top.y : H, L.full); if (L.base) trim(y, y + 0.11, 0.01, L.base); }
        else { const e = L.top ? L.top.y : H, o = L.y0 ?? y; flat(o + 0.1, o + L.wh, L.wains); flat(o + L.wh, e, L.paper); trim(o, o + 0.11, 0.01, L.trim); trim(o + L.wh - 0.035, o + L.wh + 0.035, 0.0105, L.trim); }
        if (L.top) { flat(L.top.y, H, L.top.st); trim(L.top.y - 0.09, L.top.y, 0.011, L.crown || L.trim); }
        trim(H - 0.09, H, 0.011, L.crown || L.trim);
      }
      // 끝면(문틀 안쪽)과 윗면
      const g = (u, v, w) => X ? [w, v, u] : [u, v, w];
      for (const [e, u, s] of [[endL, p, -1], [endR, q, 1]]) if (e) { const n = X ? [0, 0, s] : [s, 0, 0], lo = c - T, hi = c + T, fw = X ? s > 0 : s < 0, Q = fw ? [[lo, y0], [hi, y0], [hi, y1], [lo, y1]] : [[hi, y0], [lo, y0], [lo, y1], [hi, y1]]; W.quad(id, Q.map(([a, b]) => g(u, b, a)), n, Q.map(([a, b]) => [a - c, b]), W.base.jamb); }
      if (top) { const Q = X ? [[c - T, p], [c - T, q], [c + T, q], [c + T, p]] : [[p, c - T], [p, c + T], [q, c + T], [q, c - T]]; W.quad(id, Q.map(([a, b]) => [a, y1, b]), [0, 1, 0], Q.map(([a, b]) => X ? [b, a - c + 0.175] : [a, b - c + 0.175]), W.base.cap); }
      if (y0 > y + 0.5) { const Q = X ? [[c - T, p], [c + T, p], [c + T, q], [c - T, q]] : [[p, c - T], [q, c - T], [q, c + T], [p, c + T]]; W.quad(id, Q.map(([a, b]) => [a, y0, b]), [0, -1, 0], Q.map(([a, b]) => [a, b]), W.base.jamb); }
      ids.push({ id, p, q, y0, y1 }); return id;
    };
    // 문틀: 양옆 기둥은 옆 벽에, 윗대는 문 위 벽에 붙여요 (벽을 안 보이게 할 때 같이 사라지도록)
    const frame = (id, u0, u1, v0, v1) => { if (id < 0) return; for (const s of [-1, 1]) if (s < 0 ? A : B) { const f = c + s * T, a = s < 0 ? f - 0.0136 : f, b = s < 0 ? f : f + 0.0136; W.box(id, X ? [a, v0, u0, b, v1, u1] : [u0, v0, a, u1, v1, b], 0.004, W.base.frame, X ? (s < 0 ? 'X' : 'x') : s < 0 ? 'Z' : 'z'); } };
    let s = a0, prev = false; const D = [...doors].sort((a, b) => a - b);
    for (const d of D) {
      const l = seg(s, d - DW / 2, y, H, prev, true, true); frame(l, d - DW / 2 - 0.09, d - DW / 2, y, y + DH);
      const h = seg(d - DW / 2, d + DW / 2, y + DH, H, false, false, true); frame(h, d - DW / 2 - 0.09, d + DW / 2 + 0.09, y + DH, y + DH + 0.09);
      s = d + DW / 2; prev = true;
    }
    const last = seg(s, a1, y, H, prev, ends[1], true);
    for (const d of D) { const q = ids.find(k => Math.abs(k.p - (d + DW / 2)) < 1e-6 && k.y0 === y); if (q) frame(q.id, d + DW / 2, d + DW / 2 + 0.09, y, y + DH); }
    // 햇빛이 지나갈 구멍: 창이 있는 벽은 빛 계산에서만 창 둘레로 쪼개요 (화면의 창은 막힌 무늬 유리)
    if (wins.length) {
      const put = (p, q, y0, y1, t = T) => { if (q - p > 1e-3 && y1 - y0 > 1e-3) this.cast.push(X ? [c - t, y0, p, c + t, y1, q, 0.74] : [p, y0, c - t, q, y1, c + t, 0.74]); };
      const open = [...wins.map(w => [w.c - w.w / 2, w.c + w.w / 2, w.y0, w.y1]), ...doors.map(d => [d - DW / 2, d + DW / 2, y, y + DH])], cut = [...new Set([a0, a1, ...open.flatMap(o => [o[0], o[1]])])].sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i], q = cut[i + 1], m = (p + q) / 2; let v = y; for (const o of open.filter(o => m > o[0] && m < o[1]).sort((a, b) => a[2] - b[2])) { put(p, q, v, o[2]); v = o[3]; } put(p, q, v, H); }
      for (const w of wins) {
        const p = w.c - w.w / 2, q = w.c + w.w / 2;
        for (const [m0, m1, n0, n1] of w.bars || [[w.c - 0.035, w.c + 0.035, w.y0, w.y1], [p, q, w.y0 + (w.y1 - w.y0) * 0.68 - 0.025, w.y0 + (w.y1 - w.y0) * 0.68 + 0.025]]) put(m0, m1, n0, n1, 0.03);   // 창살
        this.wins.push({ ax, c, p, q, y0: w.y0, y1: w.y1, s: c > 0 ? 1 : -1 });
      }
    }
    return ids;
  }
  /** 벽 조각 찾기: 벽에 거는 장식은 그 벽 조각에 붙여서, 벽이 안 보일 때 같이 사라지게 해요 */
  on(ids, u, y = 1.5) { const q = ids.find(k => u >= k.p - 1e-6 && u <= k.q + 1e-6 && y >= k.y0 && y <= k.y1); return q ? q.id : ids[0].id; }
  /** 바닥 한 장 */
  floor(x0, z0, x1, z1, y, st, o = [0, 0]) { const id = this.obj([x0, y - 0.01, z0, x1, y, z1], { ghost: true }); this.objs[id].floor = true; this.quad(id, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], [[x0 - o[0], z1 - o[1]], [x1 - o[0], z1 - o[1]], [x1 - o[0], z0 - o[1]], [x0 - o[0], z0 - o[1]]], st); return id; }
  /** 천장 (아래에서만 보여요) */
  ceiling(x0, z0, x1, z1, y, st, o = [0, 0]) { const id = this.obj([x0, y, z0, x1, y + 0.01, z1], { ghost: true, ceil: true }); this.quad(id, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, -1, 0], [[x0 - o[0], z0 - o[1]], [x1 - o[0], z0 - o[1]], [x1 - o[0], z1 - o[1]], [x0 - o[0], z1 - o[1]]], st); this.cast.push([x0, y, z0, x1, y + 0.2, z1, 0.8]); return id; }

  // ----- 다 지은 뒤 -----
  /** 화면에 올릴 덩어리들 */
  finish() {
    const out = []; for (const [k, c] of this.chunks) out.push(c.g = { key: k, pos: new Float32Array(c.pos), nor: new Int8Array(c.nor), uv: new Float32Array(c.uv), a: new Uint8Array(c.a), b: new Uint8Array(c.b), id: new Float32Array(c.id), idx: new Uint32Array(c.idx) });
    for (const q of this.objs) {
      q.v = null; q.t = [];
      for (const [c, s, e] of q.tris) {
        if (e <= s) continue; const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], P = c.pos;
        for (let i = s; i < e; i++) { const v = c.idx[i] * 3; for (let k = 0; k < 3; k++) { const p = P[v + k]; if (p < b[k]) b[k] = p; if (p > b[k + 3]) b[k + 3] = p; } }
        q.t.push([c.g, s, e, b]); if (!q.v) q.v = b.slice(); else for (let k = 0; k < 3; k++) { q.v[k] = Math.min(q.v[k], b[k]); q.v[k + 3] = Math.max(q.v[k + 3], b[k + 3]); }
      }
      q.tris = null;
    }
    for (const c of this.chunks.values()) c.pos = c.nor = c.uv = c.a = c.b = c.id = c.idx = null;
    return out;
  }
  /** 상자 b 에 걸치는 세모마다 fn(덩어리, 꼭짓점 셋, 물건 번호) */
  near(b, fn) {
    const miss = q => q[0] > b[3] || q[3] < b[0] || q[1] > b[4] || q[4] < b[1] || q[2] > b[5] || q[5] < b[2];
    for (const q of this.objs) if (q.v && !miss(q.v)) for (const [g, s, e, bb] of q.t) if (!miss(bb)) for (let i = s; i < e; i += 3) fn(g, g.idx[i], g.idx[i + 1], g.idx[i + 2], q.id);
  }
  /** 눈에 보이는 면 가운데 광선이 처음 닿는 곳: { d, p, n, color }. hide: 지금 안 보이는 물건 번호들 */
  pick(o, d, far = 80, hide = null) {
    let best = far, hit = null; const inv = d.map(v => 1 / (v || 1e-12));
    const miss = b => { let t0 = 0, t1 = best; for (let k = 0; k < 3; k++) { let a = (b[k] - 1e-3 - o[k]) * inv[k], c = (b[k + 3] + 1e-3 - o[k]) * inv[k]; if (a > c) { const t = a; a = c; c = t; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return true; } return false; };
    for (const q of this.objs) {
      if (!q.v || (hide && hide.has(q.id)) || miss(q.v)) continue;
      for (const [g, s, e, bb] of q.t) if (!miss(bb)) for (let i = s; i < e; i += 3) {
        const P = g.pos, A = g.idx[i] * 3, B = g.idx[i + 1] * 3, C = g.idx[i + 2] * 3, e1x = P[B] - P[A], e1y = P[B + 1] - P[A + 1], e1z = P[B + 2] - P[A + 2], e2x = P[C] - P[A], e2y = P[C + 1] - P[A + 1], e2z = P[C + 2] - P[A + 2];
        const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-12) continue;   // 앞에서 보이는 면만
        const tx = o[0] - P[A], ty = o[1] - P[A + 1], tz = o[2] - P[A + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 1e-4 && t < best) { best = t; hit = [g, i, u, v, q]; }
      }
    }
    if (!hit) return null;
    const [g, i, u, v, q] = hit, A = g.idx[i], B = g.idx[i + 1], C = g.idx[i + 2], w = 1 - u - v, U = g.uv, x = U[A * 2] * w + U[B * 2] * u + U[C * 2] * v, y = U[A * 2 + 1] * w + U[B * 2 + 1] * u + U[C * 2 + 1] * v;
    const m = pat(g.a[A * 4 + 3], x, y) ? g.b : g.a, N = g.nor; let n = [0, 1, 2].map(k => (N[A * 4 + k] * w + N[B * 4 + k] * u + N[C * 4 + k] * v)); const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
    return { d: best, p: o.map((k, j) => k + d[j] * best), n, color: (m[A * 4] << 16) | (m[A * 4 + 1] << 8) | m[A * 4 + 2], id: q.id };
  }
}

/** 맵에 놓지 않고 따로 움직이는 모형 (술래의 물총): 이름들을 한 덩어리로 */
export function pieces(kit, base, names) { const w = new World(kit, base), id = w.obj([-1, -1, -1, 1, 1, 1], { ghost: true }); for (const n of names) w.add(id, n, 0, 0, 0); return w.finish()[0]; }

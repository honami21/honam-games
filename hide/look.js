// 색칠 숨바꼭질: 새 맵과 종이 인형을 그리는 재질, 구워 둔 빛, 창으로 드는 햇빛.
// 벽과 몸이 같은 빛 셈(GLSL_LIGHT)을 쓰는 것이 핵심이에요. 여기에 몸만 다르게 보이는 효과를 넣으면 위장이 깨져요.
import * as THREE from './three.module.min.js';
import { GLSL_PATTERN, GLSL_LIGHT } from './world.js';

const HW = 1024;   // 안 보이게 할 물건 표의 너비
export function makeLook(renderer, { phone = false, dir = './light/' } = {}) {
  const tex3 = (w, h, d, data) => { const t = new THREE.Data3DTexture(data, w, h, d); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const enc = v => Math.round(Math.sqrt(v) * 255);
  const flatP = tex3(1, 1, 1, new Uint8Array([enc(0.8), enc(0.98), enc(0.88), 255])), flatN = tex3(1, 1, 1, new Uint8Array([enc(0.74), enc(0.5), enc(0.84), 255]));
  const flatF = new THREE.DataTexture(new Uint8Array([enc(0.95), 0, 0, 255]), 1, 1); flatF.needsUpdate = true;
  // 종이 결: 옅은 얼룩과 짧은 섬유
  const grain = (() => {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 3 + r() * 9, w = r() < 0.5 ? 255 : 0; g.strokeStyle = `rgba(${w},${w},${w},${0.05 + r() * 0.1})`; g.lineWidth = 0.6 + r() * 0.8; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + r() * 2, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); } }
    const im = g.getImageData(0, 0, n, n), d = im.data, big = new Float32Array(n * n); for (let k = 0; k < 40; k++) { const cx = r() * n, cy = r() * n, R = 14 + r() * 30, A = (r() - 0.5) * 26; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const q = (dx * dx + dy * dy) / (R * R); if (q < 1) big[y * n + x] += A * (1 - q) * (1 - q); } }
    const out = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = Math.max(0, Math.min(255, d[i * 4] + (r() - 0.5) * 34 + big[i])); out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v; out[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(out, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  // 햇빛 그림자: 남쪽 절반과 북쪽 절반을 위아래로 나눠 한 장에 담아요 (맵을 열 때 한 번만 그림)
  const SZ = phone ? 1024 : 2048, depth = new THREE.DepthTexture(SZ, SZ, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const sunRT = new THREE.WebGLRenderTarget(SZ, SZ, { depthTexture: depth, depthBuffer: true, generateMipmaps: false });
  const hideTex = new THREE.DataTexture(new Uint8Array(HW * 2), HW, 2, THREE.RedFormat); hideTex.needsUpdate = true;
  const U = {
    uVP: { value: flatP }, uVN: { value: flatN }, uV0: { value: new THREE.Vector3() }, uVs: { value: new THREE.Vector3(1, 1, 1) }, uFl: { value: flatF }, uFlR: { value: new THREE.Vector4(0, 0, 1, 1) },
    uSh: { value: depth }, uSM: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uSD: { value: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)] }, uSx: { value: 1 / SZ },
    uSun: { value: new THREE.Vector4(0.85, 0.72, 0.46, 0) }, uAmb: { value: new THREE.Vector4(1.03, 1.0, 0.95, 1) }, uFy: { value: new THREE.Vector3(-1, -99, 0) }, uLit: { value: 0 }, uGr: { value: grain }, uHide: { value: hideTex },
    uFa: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uFb: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uFn: { value: 0 },
  };
  const head = (phone ? '#define FEW\n' : '');
  const worldMat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `attribute vec4 ca,cb;attribute float oid;uniform sampler2D uHide;varying vec3 vP,vN;varying vec2 vU;flat out vec4 vA,vB;
void main(){vP=position;vN=normal;vU=uv;vA=ca;vB=cb;int i=int(oid+.5);gl_Position=texelFetch(uHide,ivec2(i%${HW},i/${HW}),0).r>.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: head + `varying vec3 vP,vN;varying vec2 vU;flat in vec4 vA,vB;${GLSL_PATTERN}${GLSL_LIGHT}
void main(){float k=pat(int(vA.a*255.+.5),vU);gl_FragColor=vec4(toS(haze(mix(toL(vA.rgb),toL(vB.rgb),k)*light(vP,normalize(vN)))),1.);}`,
  });
  // 종이 인형: 칸에는 색 번호가 들어 있어요 (맨 아랫줄이 색 표). 둘레 36칸을 가까운 만큼 표로 쳐서 가장 많은 두 색을 고르고, 두 색이 비기는 줄을 경계로 삼아요.
  // 칸의 계단이 매끄러운 선이 되고, 경계의 화면 점 하나만 두 색이 섞여요. 멀리서는 화면 점 하나에 드는 칸들의 평균
  const DOLL_V = `varying vec3 vP,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const DOLL_F = head + `varying vec3 vP,vN;varying vec2 vU;uniform sampler2D uSkin;uniform vec4 uHit;uniform vec3 uHitC,uHitP;uniform float uLift;${GLSL_LIGHT}
const vec2 SZ=vec2(1024.,640.);
float cell(vec2 t){return texelFetch(uSkin,ivec2(clamp(t,vec2(0.),SZ-1.)),0).r;}
vec3 pal(float i){int k=int(i*255.+.5)*3;return toL(vec3(texelFetch(uSkin,ivec2(k,640),0).r,texelFetch(uSkin,ivec2(k+1,640),0).r,texelFetch(uSkin,ivec2(k+2,640),0).r));}
vec3 paint(vec2 t,vec2 x,vec2 y){
  vec2 c=floor(t),f=t-c-.5;float m=cell(c),d=0.;for(int i=0;i<9;i++)d+=abs(cell(c+vec2(float(i%3)-1.,float(i/3)-1.))-m);if(d<.001)return pal(m);
  float K[4];vec3 G[4];int n=0;
  vec2 z=c-2.-step(f,vec2(0.));for(int i=0;i<36;i++){
    vec2 u=z+vec2(float(i%6),float(i/6)),o=u-c-f,q=max(1.-o*o/9.,0.),w=q*q*q,g=o*q*q*2./3.;vec3 v=vec3(w.x*w.y,g.x*w.y,w.x*g.y);float k=cell(u);
    int s=0;for(;s<n;s++)if(abs(K[s]-k)<.001)break;if(s<n)G[s]+=v;else if(n<4){K[n]=k;G[n]=v;n++;}}
  int a=0,b=-1;for(int s=1;s<n;s++)if(G[s].x>G[a].x)a=s;for(int s=0;s<n;s++)if(s!=a&&(b<0||G[s].x>G[b].x))b=s;if(b<0)return pal(K[a]);
  vec3 e=G[a]-G[b];float h=.5*(abs(dot(e.yz,x))+abs(dot(e.yz,y)));return mix(pal(K[b]),pal(K[a]),clamp(.5+.5*e.x/max(h,1e-5),0.,1.));}
void main(){vec2 t=vU*SZ,x=dFdx(t),y=dFdy(t);vec3 n=normalize(vN),k=vec3(0.);float lf=uLift;
  if(max(dot(x,x),dot(y,y))>2.6){for(int i=0;i<16;i++)k+=pal(cell(floor(t+x*(float(i%4)-1.5)*.25+y*(float(i/4)-1.5)*.25)));k*=.0625;}
  else k=paint(t,x,y);
  if(uHit.w>.5){vec2 r=vec2(mod(t.x,512.),t.y)*.0025-uHit.xy;float a=atan(r.y,r.x),e=uHit.z-length(r)-.034*sin(a*5.+uHit.x*30.)-.02*sin(a*9.+uHit.y*30.)-.008*sin(a*17.);if(e>0.){k=mix(uHitP*(1.-.25*smoothstep(.03,0.,e)),uHitC,smoothstep(.088,.094,e));lf=.5;}}   // 들켰을 때: 맞은 자리부터 물감이 번지고, 그 뒤를 술래의 빨강이 따라가요
  gl_FragColor=vec4(toS(haze(k*mix(light(vP-n*.035,n),vec3(1.),lf))),1.);}`;
  // lift: 술래만 0.5 (어두운 복도에서도 한눈에 보이는 빨강). 숨는 사람은 늘 0 이라 벽과 똑같은 빛을 받아요
  const dollMat = (tex, lift = 0) => new THREE.ShaderMaterial({ uniforms: { ...U, uSkin: { value: tex }, uLift: { value: lift }, uHit: { value: new THREE.Vector4() }, uHitC: { value: new THREE.Color(0xe5484d) }, uHitP: { value: new THREE.Color() } }, vertexShader: DOLL_V, fragmentShader: DOLL_F });

  // ----- 물총과 물감 (paint.js 가 써요) -----
  const GLOSS = `float gloss(vec3 n,vec3 p,float k){return pow(max(dot(n,normalize(normalize(cameraPosition-p)+vec3(-.25,1.,.3))),0.),k);}`;
  // 물총: 모형의 paint 칸은 쏠 물감 색으로. uAt.w 가 1 이면 빛을 그 자리 하나에서 재요 (1인칭 총이 벽에 닿아도 어두워지지 않게)
  const toyMat = () => new THREE.ShaderMaterial({ uniforms: { ...U, uPaint: { value: new THREE.Color(0xef5b5b) }, uAt: { value: new THREE.Vector4() } },
    vertexShader: `attribute vec4 ca,cb;varying vec3 vP,vN;varying vec2 vU;flat out vec4 vA,vB;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vA=ca;vB=cb;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: head + `varying vec3 vP,vN;varying vec2 vU;flat in vec4 vA,vB;uniform vec3 uPaint;uniform vec4 uAt;${GLSL_PATTERN}${GLSL_LIGHT}${GLOSS}
void main(){int kd=int(vA.a*255.+.5);vec3 n=normalize(vN),c=kd==250?uPaint:mix(toL(vA.rgb),toL(vB.rgb),pat(kd,vU));gl_FragColor=vec4(toS(haze(c*mix(light(mix(vP,uAt.xyz,uAt.w),n),vec3(1.),.5)+gloss(n,vP,40.)*(kd==250?.45:.16))),1.);}` });
  // 튄 자국: splat.png 한 칸 (빨강 가장자리까지의 거리, 초록 높이, 파랑 퍼지는 때). uT: 퍼진 정도, 사라진 정도, 칸. uX, uY: 무늬의 오른쪽과 위가 세상의 어느 쪽인지
  const splatTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); splatTex.needsUpdate = true;
  const SPLAT = `uniform sampler2D uSp;uniform vec3 uPaint,uX,uY;uniform vec4 uT;
vec4 splat(vec2 q,out vec3 bump){vec2 u=(vec2(q.x,-q.y)*.5+.5+uT.zw)*vec2(.25,.5);vec3 s=texture(uSp,u).rgb;float w=max(fwidth(s.r),.004),e=s.r-.5-uT.y*.2,a=smoothstep(-w,w,e)*smoothstep(0.,.06,uT.x-s.b)*(1.-uT.y*uT.y);
  const vec2 d=vec2(.0021875,.004375);float gx=texture(uSp,u+vec2(d.x,0.)).g-texture(uSp,u-vec2(d.x,0.)).g,gy=texture(uSp,u-vec2(0.,d.y)).g-texture(uSp,u+vec2(0.,d.y)).g;bump=-(gx*uX+gy*uY)*1.5;return vec4(uPaint*(.9+.1*smoothstep(0.,.35,e)),a);}`;
  const splatU = () => ({ ...U, uSp: { value: splatTex }, uPaint: { value: new THREE.Color() }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uT: { value: new THREE.Vector4() } });
  const splatMat = () => new THREE.ShaderMaterial({ uniforms: splatU(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: `attribute float oid;uniform sampler2D uHide;varying vec3 vP,vN;varying vec2 vU;void main(){vP=position;vN=normal;vU=uv;int i=int(oid+.5);gl_Position=texelFetch(uHide,ivec2(i%${HW},i/${HW}),0).r>.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position+normal*.003,1.);}`,
    fragmentShader: head + `varying vec3 vP,vN;varying vec2 vU;${GLSL_LIGHT}${GLOSS}${SPLAT}void main(){vec3 b,m=normalize(vN);vec4 c=splat(vU,b);if(c.a<.01)discard;vec3 n=normalize(m+b);gl_FragColor=vec4(toS(haze(c.rgb*light(vP,m)*(1.+dot(n-m,vec3(-.25,.6,.3)))+gloss(n,vP,60.)*.4)),c.a);}` });
  // 화면에 튄 물감 (들킨 사람): 카메라 앞에 붙은 네모
  const lensMat = () => new THREE.ShaderMaterial({ uniforms: splatU(), transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vU;${SPLAT}vec3 toS(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}void main(){vec3 b;vec4 c=splat(vU,b);if(c.a<.01)discard;vec3 n=normalize(vec3(0.,0.,1.)+b);gl_FragColor=vec4(toS(c.rgb*(1.+dot(n-vec3(0.,0.,1.),vec3(-.3,.6,.3)))+pow(max(dot(n,normalize(vec3(-.3,.55,1.))),0.),50.)*.5),c.a);}` });
  // 물방울 (한꺼번에 그려요)
  const dropMat = () => new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `varying vec3 vP,vN,vC;void main(){mat3 m=mat3(instanceMatrix);vec4 w=instanceMatrix*vec4(position,1.);vP=w.xyz;vN=m*(normal/max(vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])),vec3(1e-9)));vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: head + `varying vec3 vP,vN,vC;${GLSL_LIGHT}${GLOSS}void main(){vec3 n=normalize(vN);gl_FragColor=vec4(toS(haze(vC*light(vP,n)+gloss(n,vP,50.)*.6)),1.);}` });

  // ----- 구워 둔 빛 -----
  const cache = new Map();
  const pixels = async url => { const r = await fetch(url); if (!r.ok) throw new Error(url); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, b.width, b.height); };
  async function load(id) {
    if (cache.has(id)) return cache.get(id);
    const go = (async () => {
      const h = await (await fetch(dir + id + '.json')).json(), [p, n, f] = await Promise.all(['_p', '_n', '_f'].map(k => pixels(dir + id + k + '.png')));
      const fl = new THREE.DataTexture(new Uint8Array(f.data.buffer), f.width, f.height); fl.magFilter = fl.minFilter = THREE.LinearFilter; fl.needsUpdate = true;
      return { h, P: tex3(h.nx, h.nz, h.ny, new Uint8Array(p.data.buffer)), N: tex3(h.nx, h.nz, h.ny, new Uint8Array(n.data.buffer)), F: fl };
    })(); cache.set(id, go); go.catch(() => cache.delete(id)); return go;
  }
  function setLight(L) {
    if (!L) { U.uVP.value = flatP; U.uVN.value = flatN; U.uFl.value = flatF; U.uVs.value.set(1, 1, 1); U.uAmb.value.w = 1; return; }
    const h = L.h, s = h.step; U.uVP.value = L.P; U.uVN.value = L.N; U.uFl.value = L.F; U.uAmb.value.w = h.gain || 1;
    U.uV0.value.set(h.x0 - s / 2, h.y0 - (h.sy || s) / 2, h.z0 - s / 2); U.uVs.value.set(1 / (h.nx * s), 1 / (h.ny * (h.sy || s)), 1 / (h.nz * s)); U.uFlR.value.set(h.fx, h.fz, 1 / h.fw, 1 / h.fh);
  }
  // ----- 맵 올리고 내리기 -----
  const castMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), castScene = new THREE.Scene(), cam = new THREE.OrthographicCamera();
  function sunMaps(W) {
    castScene.clear(); const P = [], I = []; for (const b of W.cast) { const o = P.length / 3; for (let i = 0; i < 8; i++) P.push(i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]); for (const q of [0, 1, 3, 2, 4, 6, 7, 5, 0, 4, 5, 1, 2, 3, 7, 6, 0, 2, 6, 4, 1, 5, 7, 3]) I.push(o + q); }
    const idx = []; for (let i = 0; i < I.length; i += 4) idx.push(I[i], I[i + 1], I[i + 2], I[i], I[i + 2], I[i + 3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, castMat); m.frustumCulled = false; castScene.add(m);
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, v = new THREE.Vector3(); renderer.autoClear = false; renderer.setRenderTarget(sunRT); renderer.clear(true, true, false);
    (W.suns || [[0.5, 0.56, 1], [0.5, 0.56, -1]]).forEach((d, s) => {
      const D = U.uSD.value[s].set(...d).normalize(), z0 = s ? -11.4 : -0.4, z1 = s ? 0.4 : 11.4; cam.position.copy(D).multiplyScalar(40); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { v.set(i & 1 ? 20.6 : -20.6, i & 2 ? W.H + 0.2 : 0, i & 4 ? z1 : z0).applyMatrix4(cam.matrixWorldInverse); [v.x, v.y, v.z].forEach((q, k) => { lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }); }
      cam.left = lo[0]; cam.right = hi[0]; cam.bottom = lo[1]; cam.top = hi[1]; cam.near = -hi[2] - 30; cam.far = -lo[2] + 1; cam.updateProjectionMatrix();
      sunRT.viewport.set(0, s ? SZ / 2 : 0, SZ, SZ / 2); sunRT.scissor.copy(sunRT.viewport); sunRT.scissorTest = true; renderer.setRenderTarget(sunRT); renderer.render(castScene, cam);
      U.uSM.value[s].makeScale(0.5, 0.5, 0.5).setPosition(0.5, 0.5, 0.5).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    });
    renderer.setRenderTarget(old); renderer.autoClear = auto; g.dispose(); castScene.clear();
  }
  let group = null, hidden = '', hset = new Set();
  function enter(W, scene) {
    leave(); group = new THREE.Group(); const E = [];
    for (const c of W.finish()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(c.uv, 2)); g.setAttribute('ca', new THREE.BufferAttribute(c.a, 4, true)); g.setAttribute('cb', new THREE.BufferAttribute(c.b, 4, true)); g.setAttribute('oid', new THREE.BufferAttribute(c.id, 1));
      g.setIndex(new THREE.BufferAttribute(c.pos.length / 3 < 65536 ? new Uint16Array(c.idx) : c.idx, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, worldMat); m.matrixAutoUpdate = false; group.add(m); E.push(m);
    }
    scene.add(group); U.uLit.value = 1; W.stage ? U.uFy.value.set(...W.stage) : U.uFy.value.set(-1, -99, 0); sunMaps(W); hideTex.image.data.fill(0); hideTex.needsUpdate = true; hidden = ''; hset = new Set(); return group;
  }
  function leave() { if (group) { group.parent && group.parent.remove(group); group.children.forEach(m => m.geometry.dispose()); group = null; } U.uLit.value = 0; }
  /** 안 보이게 할 물건 번호들 (카메라를 가리는 것) */
  function setHidden(ids) { const k = [...ids].sort((a, b) => a - b).join(); if (k === hidden) return; hidden = k; hset = new Set(ids); const d = hideTex.image.data; d.fill(0); for (const i of ids) d[i] = 255; hideTex.needsUpdate = true; }
  /** 술래 발밑 그늘: [[자리, 도는 각]...] (여섯까지) */
  function feet(L) { U.uFn.value = L.length; L.forEach(([p, r], i) => { const c = Math.cos(r), s = Math.sin(r); U.uFa.value[i].set(p.x, p.y, p.z, 0.42); U.uFb.value[i].set(c / 0.42, -s / 0.42, s / 0.2, c / 0.2); }); }
  return { renderer, feet, U, worldMat, dollMat, toyMat, splatMat, lensMat, dropMat, splatTex, load, setLight, enter, leave, setHidden, get group() { return group; }, get hidden() { return hset; } };
}

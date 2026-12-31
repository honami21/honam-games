// 복셀 묶음 읽기와 복셀 재질. 모형은 tools/rpg3d/voxel-hunt/build.py 가 만든 pack.bin 에서 온다
import * as T from '../../../closet/three.module.min.js';
export { T };
const REC = 19, CORNER = [[0, 0], [1, 0], [1, 1], [0, 1]], AX = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
export async function readPack(url, seen) {
  const r = await fetch(url), all = +r.headers.get('content-length') || 0, rd = r.body.getReader(), bits = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); got += value.length; if (all) seen?.(Math.min(1, got / all)); }
  let blob = new Blob(bits); const h = new Uint8Array(await blob.slice(0, 2).arrayBuffer()); if (h[0] === 0x1f && h[1] === 0x8b) blob = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
  const buf = await blob.arrayBuffer(), dv = new DataView(buf), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { head, buf, dv, base: 4 + n, made: {}, raw(name) { const h = head[name]; return new Uint8Array(buf, 4 + n + h.at, h.bytes); }, geo(name) { return this.made[name] ||= geometry(this, head[name], name); } };
}
function geometry(P, h, name) {
  if (!h) throw new Error('no part ' + name);
  const n = h.n, pos = new Float32Array(n * 12), nor = new Int8Array(n * 16), face = new Uint8Array(n * 16), col = new Uint8Array(n * 16), idx = new Uint32Array(n * 6), dv = P.dv, u8 = new Uint8Array(P.buf), i8 = new Int8Array(P.buf); let o = P.base + h.at;
  for (let f = 0; f < n; f++, o += REC) {
    const x = dv.getInt16(o, true), y = dv.getInt16(o + 2, true), z = dv.getInt16(o + 4, true), k = u8[o + 6], [N, A, B] = AX[k], bits = u8[o + 7], ao = [u8[o + 11], u8[o + 12], u8[o + 13], u8[o + 14]];
    for (let c = 0; c < 4; c++) { const [s, t] = CORNER[c], v = f * 4 + c, p = v * 3, q = v * 4; pos[p] = (x + .5 + N[0] / 2 + A[0] * (s - .5) + B[0] * (t - .5)) * h.u; pos[p + 1] = (y + .5 + N[1] / 2 + A[1] * (s - .5) + B[1] * (t - .5)) * h.u; pos[p + 2] = (z + .5 + N[2] / 2 + A[2] * (s - .5) + B[2] * (t - .5)) * h.u; face[q] = s; face[q + 1] = t; face[q + 2] = bits; face[q + 3] = k; col[q] = u8[o + 8]; col[q + 1] = u8[o + 9]; col[q + 2] = u8[o + 10]; col[q + 3] = ao[c]; nor[q] = i8[o + 16]; nor[q + 1] = i8[o + 17]; nor[q + 2] = i8[o + 18]; nor[q + 3] = u8[o + 15] >> 1; }
    const a = f * 4, j = f * 6; if (ao[0] + ao[2] >= ao[1] + ao[3]) idx.set([a, a + 1, a + 2, a, a + 2, a + 3], j); else idx.set([a + 1, a + 2, a + 3, a + 1, a + 3, a], j);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSoft', new T.BufferAttribute(nor, 4, true)); g.setAttribute('aFace', new T.BufferAttribute(face, 4)); g.setAttribute('aCol', new T.BufferAttribute(col, 4, true)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.faces = n; return g;
}
/** 모든 복셀 재질이 함께 쓰는 값: 주인공이 화면에서 있는 자리(가리는 것을 비치게), 빛나는 칸의 세기, 바람 */
export const shared = { uSee: { value: new T.Vector4(0, 0, -5, 0) }, uGlow: { value: 1 }, uTime: { value: 0 }, uShade: { value: new T.Color(.46, .30, .36) } };
const HEAD = `attribute vec4 aSoft, aFace, aCol; varying vec3 vBaseA, vBaseB, vBaseN, vSoftN; varying vec4 vCell; varying vec2 vSide; varying float vShine; uniform float uTime;
const vec3 NN[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1)); const vec3 AA[6] = vec3[6](vec3(0,1,0), vec3(0,0,1), vec3(0,0,1), vec3(1,0,0), vec3(1,0,0), vec3(0,1,0)); const vec3 BB[6] = vec3[6](vec3(0,0,1), vec3(0,1,0), vec3(1,0,0), vec3(0,0,1), vec3(0,1,0), vec3(1,0,0));\n`;
/** 바깥 모서리마다 둥글게 깎인 듯 빛을 받는 재질. wind: 바람에 흔들리는 정도, see: 주인공을 가리면 비쳐 보이기 */
export function skin({ wind = 0, see = false, rough = .72, cheap = false, soft = .34, lift = 0 } = {}) {
  const m = cheap ? new T.MeshLambertMaterial() : new T.MeshStandardMaterial({ roughness: rough, metalness: 0 }); m.defines = { ...(m.defines || {}), ...(wind ? { WIND: wind.toFixed(4) } : {}), ...(see ? { SEE: '' } : {}), SOFT: soft.toFixed(3), LIFT: lift.toFixed(3) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD + 'flat varying int vBits;').replace('#include <beginnormal_vertex>', `int kk = int(aFace.w + .5); vec3 objectNormal = NN[kk];
      mat3 turn = mat3(1.);
      #ifdef USE_INSTANCING
        turn = mat3(instanceMatrix);
      #endif
      vBaseN = normalize(normalMatrix * turn * NN[kk]); vBaseA = normalize(normalMatrix * turn * AA[kk]); vBaseB = normalize(normalMatrix * turn * BB[kk]); vSoftN = normalMatrix * turn * aSoft.xyz; vSide = aFace.xy; vBits = int(aFace.z + .5); vCell = aCol; vShine = aSoft.w * 2.;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      #ifdef WIND
        vec3 where = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        #ifdef USE_INSTANCING
          where += instanceMatrix[3].xyz;
        #endif
        float sway = WIND * max(0., transformed.y) * max(0., transformed.y); transformed.x += sway * sin(uTime * 1.7 + where.x * .35 + where.z * .22 + transformed.y * .6); transformed.z += sway * .6 * sin(uTime * 1.3 + where.z * .4);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBaseA, vBaseB, vBaseN, vSoftN; varying vec4 vCell; varying vec2 vSide; flat varying int vBits; varying float vShine; uniform vec4 uSee; uniform float uGlow; uniform vec3 uShade;\nfloat dot4(vec2 p) { ivec2 q = ivec2(p) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | ((a & 2)) | ((q.y & 2) >> 1)) + .5) / 16.; }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      #ifdef SEE
        { vec3 q = -vViewPosition; float t = q.z / uSee.z; if (t < uSee.w && t > 0.) { float d = length(q.xy - uSee.xy * t) / (.62 * t + .28); if (1. - smoothstep(.62, 1.25, d) > dot4(gl_FragCoord.xy)) discard; } }
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 paint = pow(vCell.rgb, vec3(2.2)); vec2 px = fwidth(vSide); float fine = 1. - smoothstep(.18, .6, max(px.x, px.y)); vec4 edge = vec4(vSide.x, 1. - vSide.x, vSide.y, 1. - vSide.y); vec4 open = vec4((vBits & 1) != 0, (vBits & 2) != 0, (vBits & 4) != 0, (vBits & 8) != 0); vec4 near = 1. - smoothstep(vec4(0.), vec4(.30), edge), seam = (1. - smoothstep(vec4(.0), vec4(.09), edge)) * (1. - open);
      paint *= 1. - .16 * fine * max(max(seam.x, seam.y), max(seam.z, seam.w)); vec4 lip = near * open * fine; diffuseColor.rgb *= paint * mix(uShade, vec3(1.), smoothstep(.0, 1., vCell.a)) * mix(.32, 1., vCell.a) * (1. + .10 * max(max(lip.x, lip.y), max(lip.z, lip.w)));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(mix(vBaseN, vSoftN, SOFT) + (vBaseA * (lip.y - lip.x) + vBaseB * (lip.w - lip.z)) * .95);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += paint * vShine * uGlow + diffuseColor.rgb * LIFT;`);
  }; m.customProgramCacheKey = () => JSON.stringify(m.defines) + cheap; return m;
}

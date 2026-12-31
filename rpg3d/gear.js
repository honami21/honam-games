// 장비 갈아입기: 부위마다 기본 모습을 숨기고, 장비 모형을 같은 뼈대에 붙인다. 쇼룸과 게임이 같이 쓴다
import * as T from '../closet/three.module.min.js';
import { GLTFLoader } from '../closet/GLTFLoader.js';
// 부위마다 장비를 입으면 숨길 기본 조각
export const SLOT = { helm:[], armor:[], cloak:['cape', 'brooch', 'rope_neck'], glove:['hands'], boots:['boots', 'rope_leg'], weapon:['sword', 'sword_rope'] };
export class Wardrobe {
  constructor(H, onWeapon) { this.H = H; this.sets = {}; this.on = {}; this.onWeapon = onWeapon; this.home = H.parts.skin.parent; this.base = {}; for (const [s, L] of Object.entries(SLOT)) this.base[s] = L.map(n => H.parts[n]).filter(Boolean); this.hair = null; }
  /** 장비 한 벌을 읽어 뼈대에 맞춰 둔다. info: 부위마다 더 숨길 조각(hide)과 투구가 머리카락을 누를 모양(cap) */
  async load(name, url, info = {}) {
    const g = await new GLTFLoader().loadAsync(url), H = this.H, set = this.sets[name] = { info }, M = []; g.scene.traverse(o => { if (o.isMesh) M.push(o); });
    for (const m of M) { const slot = m.name.split(/[._]/)[0]; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (m.material.map) m.material.map.anisotropy = 8; if (m.material.alphaTest) m.material.alphaToCoverage = true; if (m.material.emissiveMap) m.material.emissiveIntensity = 1.7; if (m.isSkinnedMesh) { const b = m.skeleton.bones.map(b => H.bones[b.name]); m.bind(new T.Skeleton(b, m.skeleton.boneInverses), m.bindMatrix); } else { m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); } m.visible = false; (slot === 'weapon' ? H.sword : this.home).add(m); (set[slot] ||= []).push(m); }
    return set;
  }
  /** slot 부위에 name 벌을 입힌다. null 이면 기본 모습 */
  wear(slot, name) {
    this.on[slot] = name; const hide = new Set(); for (const [s, n] of Object.entries(this.on)) if (n && this.sets[n]?.[s]) for (const k of [...SLOT[s], ...(this.sets[n].info[s]?.hide || [])]) hide.add(k);
    for (const k of ['skin', 'hair', 'outfit', 'boots', 'arms', 'hands', 'cape', 'rope_leg', 'rope_neck', 'brooch', 'sword', 'sword_rope']) if (this.H.parts[k]) this.H.parts[k].visible = !hide.has(k);
    for (const [n, set] of Object.entries(this.sets)) for (const s of Object.keys(SLOT)) for (const m of set[s] || []) m.visible = this.on[s] === n;
    if (slot === 'helm') { this.H.sling = name && this.sets[name]?.info.helm?.sling || 0; this.press(name && this.sets[name]?.helm ? this.sets[name].info.helm?.cap : null); } if (slot === 'weapon') this.onWeapon?.();
  }
  /** 투구 안으로 들어가는 머리카락을 머리에 붙게 누른다. cap: 가운데 c, 반지름 r, 앞뒤로 기운 테두리 y = y0 + z * k */
  press(cap) {
    const m = this.H.parts.hair, g = m.geometry; if (!this.hair) this.hair = { p:g.attributes.position.array.slice(), n:g.attributes.normal.array.slice() }; const P = g.attributes.position, A = this.hair.p; P.array.set(A);
    if (cap) { const { c, r, y0, k = 0, soft = .03 } = cap; for (let i = 0; i < P.count; i++) { const x = A[i * 3] - c[0], y = A[i * 3 + 1] - c[1], z = A[i * 3 + 2] - c[2], l = Math.hypot(x / r[0], y / r[1], z / r[2]); if (l <= 1) continue; let w = (A[i * 3 + 1] - (y0 + z * k) + soft) / (2 * soft); w = Math.max(0, Math.min(1, w)); w = w * w * (3 - 2 * w); const f = 1 + (.985 / l - 1) * w; P.setXYZ(i, c[0] + x * f, c[1] + y * f, c[2] + z * f); } }
    P.needsUpdate = true;
  }
}

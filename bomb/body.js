// =====================================================================
//  폭탄돌리기 캐릭터: 몸과 꾸미기 모양 (newbody.js, kit.js, models/player.glb · tools/bomb/copy_body.mjs 로 재난에서 살아남기에서 옮겨 온 것)
//  - 무엇을 샀고 입었는지는 이 게임의 기록(game.js 의 bomb-save)이 정해요. 다른 게임의 꾸미기는 읽지 않아요.
//  - 못 불러오거나 주소에 ?oldbody 를 붙이면 game.js 의 도형 캐릭터가 나와요.
// =====================================================================
import * as THREE from './three.module.min.js';
import { makeKit } from './kit.js?v=2';
import * as NB from './newbody.js?v=1';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// ---- 꾸미기를 서버로 보내는 짧은 글자 ----
// 방 서버는 skin 을 영어 소문자·숫자 40자까지만 받아요. 아이템 이름을 그대로 이으면 60자가 넘어서, 아이템마다 이름에서 뽑은 세 글자로 줄여요
// 'b' + (모자, 옷, 등, 발자국, 얼굴, 머리, 펫, 오라) 세 글자씩 + 머리 색 한 글자 + 성별 한 글자 = 27자. 비어 있으면 000, 머리 색이 없으면 0
const h3 = s => { let n = 7; for (const c of s) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0; return (n % 46655 + 1).toString(36).padStart(3, '0'); };

export async function load(opt) {
  const K = makeKit(opt), ALL = [...K.CATS, ...K.CATS2], DANCES = Object.keys(K.SHOP.dance), BACK = {};   // DANCES: 이 순서가 곧 숫자 키(1~0)이고 서로에게 보내는 번호예요(최대 열 가지)
  for (const c of ALL) { BACK[c] = { '000': '' }; for (const id in K.SHOP[c]) { const k = h3(id); if (BACK[c][k]) throw new Error('꾸미기 줄임 글자가 겹쳐요: ' + c + ' ' + id); BACK[c][k] = id; } }
  const pack = (on, hc, gen) => 'b' + ALL.map(c => K.SHOP[c][on[c]] ? h3(on[c]) : '000').join('') + (hc || '0') + (gen === 'f' ? 'f' : 'm');
  const unpack = s => {      // newbody.js 가 받는 순서로: 모자, 옷, 등, 발자국, 얼굴, 머리, 머리 색, 펫, 오라, 성별
    if (!/^b[a-z0-9]{26}$/.test(s || '')) return ''; const v = ALL.map((c, i) => BACK[c][s.slice(1 + i * 3, 4 + i * 3)] || ''), hc = s[25] === '0' ? '' : s[25];
    return [...v.slice(0, 6), hc, v[6], v[7], s[26] === 'f' ? 'f' : ''].join(',');
  };
  const api = await NB.load(Object.assign({}, K, { fail: opt.fail }));

  // ---- 탈락하면 까맣게 그을려요: 재질을 여럿이 함께 쓰니, 그 사람 것만 어두운 재질로 바꿔 끼워요 ----
  const DARK = new Map();
  const dark = m => { let d = DARK.get(m); if (!d) { d = m.clone(); if (d.color) d.color.multiplyScalar(0.2); if (d.emissive) d.emissive.setRGB(0.006, 0.006, 0.008); if (d.specular) d.specular.setRGB(0.05, 0.05, 0.05); DARK.set(m, d); } return d; };
  function char(f, on) {
    f.char = on;
    f.b.traverse(o => { if (!o.isMesh) return; if (on) { if (!o.userData.lit) { o.userData.lit = o.material; o.material = dark(o.material); } } else if (o.userData.lit) { o.material = o.userData.lit; o.userData.lit = null; } });
  }

  // to: 붙일 장면(상점 미리 보기). 없으면 게임 장면
  function figure(col, name, skin, to) { const f = api.figure(col, name, unpack(skin), to); f.char = false; f.labelY = f.label ? f.label.position.y : 0; return f; }
  // 걷기, 점프, 쓰러지기, 춤은 재난의 poseFigure 와 같아요. hold: 폭탄을 오른손에 들고 앞으로 내밀어요, dance: 추는 춤, still: 상점 미리 보기
  // f.reach: 팔 뻗기. f.rk(0~1)만큼 몸을 앞으로 숙이며 두 팔을 내밀어요
  function pose(f, moving, air, down, dt, hold, dance, still) {
    if (f.danced) { f.danced = false; f.b.position.set(0, 0, 0); f.b.rotation.set(0, 0, 0); for (const p of [f.head, f.torso, f.aL, f.aR, f.lL, f.lR]) p.rotation.set(0, 0, 0); f.aL.position.z = 0; f.aL.scale.y = 1; }
    f.fall = clamp(f.fall + (down ? dt * 5 : -dt * 6), 0, 1);
    if (moving && !air && !down) f.ph += dt * 13;
    const s = moving && !air && !down ? Math.sin(f.ph) * 0.8 : 0, a = air && !down ? 1 : 0, lk = f.legK || 1;
    f.lL.rotation.x = (s - a * 0.5) * lk; f.lR.rotation.x = (-s + a * 0.3) * lk; f.aL.rotation.x = -s * 0.8 - a * 2.4;
    f.aR.rotation.x = hold && !down ? -1.3 : s * 0.8 - a * 2.4;
    const was = f.rk || 0; f.rk = clamp(was + (f.reach && !down ? dt * 12 : -dt * 7), 0, 1);
    if (f.rk || was) { const k = f.rk; f.b.rotation.x = 0.26 * k; f.b.position.z = 0.24 * k; f.aR.rotation.x += (-1.85 - f.aR.rotation.x) * k; f.aL.rotation.x += (-1.7 - f.aL.rotation.x) * k; }
    if (!f.todo && f.char !== !!down) char(f, !!down);
    if (f.pet) f.pet.g.visible = !down; if (f.aura) f.aura.visible = !down;
    if (dance && !down && !moving && !air) { if (f.dance !== dance) { f.dance = dance; f.danceT = 0; } f.danced = true; f.danceT = (f.danceT || 0) + dt; K.poseDance(f, dance, f.danceT); } else f.danceT = 0;
    api.pose(f, dt, moving && !down, air && !down);
    if (still) { K.figAnim(f, false, false, dt, true); return; }
    if (f.label) { const q = -f.g.rotation.x; f.label.position.set(0, f.labelY * Math.cos(q), f.labelY * Math.sin(q)); }   // 몸이 넘어가도 이름표는 머리 위 자리에
    const p = f.g.position; if (!f.todo && f.g.visible) K.figFx(f, p.x, p.y, p.z, moving && !down, air && !down, dt);
  }
  // 견본 차림: 혼자 연습의 상대들이 입어요
  const HK = 'abcdefghijklm', LOOKS = [      // 모자, 옷, 등, 얼굴, 머리, 펫, 머리 색, 성별
    ['catear', 'hoodie', 'wings', 'smile', 'bob', 'cat', 'c', 'f'], ['', 'overall', '', 'freckle', 'short', '', 'd', ''], ['ribbon', 'dress', '', 'lash', 'pony', '', 'e', 'f'],
    ['cap', 'soccer', 'pack', 'grin', 'shaggy', '', 'b', ''], ['beret', 'stripe', '', 'glasses', 'pixie', '', 'g', 'f'], ['headph', 'hoodie', '', 'cool', 'spiky', 'dog', 'h', ''],
    ['flower', 'hanbok', '', 'blush', 'braid', '', 'a', 'f'], ['beanie', 'stripe', 'turtle', 'sleepy', 'curl', '', 'c', ''], ['', 'sailor', '', 'shine', 'twin', 'chick', 'i', 'f'], ['straw', 'overall', '', 'tongue', 'part', '', 'e', '']];
  const look = i => { const n = LOOKS.length, [hat, body, back, face, hair, pet, hc, gen] = LOOKS[i % n], r = Math.floor(i / n); return pack({ hat, body, back, face, hair, pet }, r ? HK[(HK.indexOf(hc) + r * 5) % 13] : hc, gen); };
  return { figure, pose, pack, look, K, ALL, DANCES, SHOP: K.SHOP, tick: K.tickFx };
}

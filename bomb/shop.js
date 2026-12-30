// =====================================================================
//  폭탄돌리기 꾸미기 상점: 이 게임에서 번 코인으로 사고, 이 게임에서만 입어요.
//  - 코인, 산 것, 입은 것은 game.js 의 SAVE(이 기기의 bomb-save)에 있어요. 다른 게임의 기록은 읽지 않아요.
//  - 물건 목록과 값은 kit.js 의 SHOP. 모양만 바꾸고 게임에는 영향이 없어요.
//  - 창은 첫 화면과 광장에서 열 수 있어요.
// =====================================================================
import * as THREE from './three.module.min.js';

const $ = id => document.getElementById(id), pick = a => a[Math.floor(Math.random() * a.length)], coinTxt = n => n.toLocaleString('ko-KR');
export const FREE = ['hair:short', 'hair:bob'];      // 처음부터 가진 머리 (남자는 짧은 머리, 여자는 단발머리로 시작)

// 저장해 둔 기록을 쓸 수 있는 꼴로. 처음이면 코인 0, 짧은 머리
export function readSave(s) {
  s = s && typeof s === 'object' ? s : {}; const n = v => Math.max(0, v | 0), on = s.on && typeof s.on === 'object' ? s.on : null;
  const own = Array.isArray(s.own) ? s.own.filter(k => typeof k === 'string') : []; for (const k of FREE) if (!own.includes(k)) own.push(k);
  return { k: n(s.k), w: n(s.w), coins: n(s.coins), own, on: Object.assign({ hat: '', body: '', back: '', fx: '', face: '', hair: 'short', pet: '', aura: '', dance: '' }, on), hc: typeof s.hc === 'string' && /^[a-m]$/.test(s.hc) ? s.hc : '', gen: s.gen === 'f' ? 'f' : '' };
}

// B: body.js 가 준 것, SAVE: 기록, save(): 저장, wear(): 바뀐 차림을 모두에게 알리기, col(): 내 옷 색 번호, SFX, TOUCH, onOpen(열림)
export function makeShop({ B, SAVE, save, wear, col, SFX, TOUCH, onOpen }) {
  const { SHOP, DANCES } = B, { HAIRFIX, HKEYS, hairColor, FXG, FXK } = B.K;
  const has = id => SAVE.own.includes(id), owns = (c, k) => has(c + ':' + k);
  for (const c in SHOP) if (SAVE.on[c] && !(SHOP[c][SAVE.on[c]] && owns(c, SAVE.on[c]))) SAVE.on[c] = '';      // 없어졌거나 안 산 것은 벗어요
  const W = { open: false, cat: 'hair', sel: '', r: null, scene: null, cam: null, fig: null, look: '', yaw: 0, held: false, drag: 0, parts: [], pT: 0, pI: 0, t: 0 };

  // ---- 미리 보기 ----
  function figure() {
    const on = Object.assign({}, SAVE.on); if (W.sel && W.cat !== 'dance') on[W.cat] = W.sel;
    const look = B.pack(on, SAVE.hc, SAVE.gen); if (look === W.look && W.fig) return; W.look = look;
    if (W.fig) W.scene.remove(W.fig.g);
    W.fig = B.figure(col(), '', look, W.scene); W.fig.g.position.y = -0.95;
  }
  function stage() {
    const cv = $('shopView');
    if (!W.r) {
      W.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); W.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      W.scene = new THREE.Scene(); W.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a92a8, 1.9)); const d = new THREE.DirectionalLight(0xffffff, 1.5); d.position.set(2, 4, 3); W.scene.add(d);
      W.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
      for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(FXG.leaf, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.visible = false; W.scene.add(m); W.parts.push({ m, life: 0, vx: 0, vy: 0, vz: 0, g: 0, rot: 0 }); }
    }
    const q = cv.getBoundingClientRect(), w = Math.round(q.width), h = Math.round(q.height); if (w && h && (W.w !== w || W.h !== h)) { W.w = w; W.h = h; W.r.setSize(w, h, false); W.cam.aspect = w / h; W.cam.updateProjectionMatrix(); }
  }
  const FXZ = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1), LOOK = {      // 탭마다 보는 자리: [카메라 x, y, z, 보는 곳 x, y]
    face: [0, 0.64, 2.1, 0, 0.47], hair: [0, 0.62, 3.0, 0, 0.36], hat: [0, 0.66, 3.2, 0, 0.42] };
  function tick(dt) {
    if (!W.open || !W.fig) return; stage(); W.t += dt;
    const f = W.fig, c = W.cat, fx = f.fx, pd = Math.max(0, (f.petX || 0.8) - 0.8), t = W.t;      // pd: 넓은 등 아이템 때문에 펫이 더 떨어져 선 만큼 넓게 보여 줘요
    let L = LOOK[c] || [0, 0.4, 4.4, 0, 0.2];
    if (c === 'pet') L = [0.32 + pd * 0.4, 0.1, 5 + pd * 3, 0.32 + pd * 0.4, 0.02]; else if (c === 'dance') L = [pd * 0.6, 0.6, 5.4 + pd * 1.5, pd * 0.6, 0.25]; else if (c === 'aura') L = [0, 0.6, 5.4, 0, 0.25];
    if (W.held) f.g.rotation.y = W.yaw;      // 끌어서 돌려 본 뒤에는 그대로 멈춰 있어요
    else f.g.rotation.y = W.yaw = c === 'back' ? Math.PI + Math.sin(t * 0.8) * 0.9 : c === 'pet' ? 0.15 + Math.sin(t * 0.7) * 0.7 : Math.sin(t * 0.8) * (c === 'face' ? 0.55 : 0.8);
    W.cam.position.set(L[0], L[1], L[2]); W.cam.lookAt(L[3], L[4], 0);
    B.pose(f, !!fx && c === 'fx', false, false, dt, false, c === 'dance' ? W.sel || SAVE.on.dance : '', true);
    // 걸음 효과 미리 보기: 발밑에서 조각이 피어올라요
    W.pT -= dt;
    if (fx && c === 'fx' && W.pT <= 0) {
      const K = FXK[fx], q = W.parts[W.pI], a = Math.random() * 6.283, s = K[5] * 0.55 * (0.8 + Math.random() * 0.4); W.pT = 0.07 / (K[6] ? 1.6 : 1); W.pI = (W.pI + 1) % W.parts.length;
      q.m.geometry = FXG[pick(K[0])]; q.m.material.color.set(pick(K[1])); q.m.scale.setScalar(s); q.m.position.set(Math.cos(a) * 0.22, -0.9, Math.sin(a) * 0.22);
      q.vx = Math.cos(a) * 0.4; q.vz = Math.sin(a) * 0.4; q.vy = 0.5 + K[2] * 0.4 + Math.random() * 0.5; q.g = K[3] < 0 ? -0.3 : 1.6; q.rot = Math.random() * 6.283; q.life = 1.1; q.m.visible = true;
    }
    for (const q of W.parts) { if (q.life <= 0) continue; q.life -= dt; q.vy -= q.g * dt; q.rot += dt * 2; const p = q.m.position; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt; q.m.quaternion.copy(W.cam.quaternion).multiply(FXZ.setFromAxisAngle(ZAX, q.rot)); if (q.life <= 0 || p.y < -0.97) { q.life = 0; q.m.visible = false; } }
    W.r.render(W.scene, W.cam);
  }

  // ---- 창 ----
  const danceKey = k => (DANCES.indexOf(k) + 1) % 10;
  function draw() {
    const c = W.cat, L = SHOP[c], dn = c === 'dance', sel = W.sel;
    $('shopCoins').innerHTML = '코인<b>' + coinTxt(SAVE.coins) + '</b>';
    for (const b of $('shopTabs').children) b.classList.toggle('on', b.dataset.c === c);
    $('shopGrid').innerHTML = Object.keys(L).sort((a, b) => FREE.includes(c + ':' + b) - FREE.includes(c + ':' + a) || L[a][1] - L[b][1]).map(k => {
      const own = owns(c, k), on = !dn && SAVE.on[c] === k;
      return '<button type="button" data-k="' + k + '" class="' + (sel === k ? 'sel ' : '') + (on ? 'on' : own ? 'own' : '') + '"><span>' + (dn && !TOUCH ? '<b>' + danceKey(k) + '</b>' : '') + L[k][0] + '</span><i>' + (on ? '착용 중' : own ? '보유' : coinTxt(L[k][1])) + '</i></button>';
    }).join('');
    // 머리 색(무료): 머리 탭에서만. 색이 정해진 머리나 머리가 없을 때는 못 골라요
    const h0 = c === 'hair' ? sel || SAVE.on.hair : '', h = HAIRFIX.includes(h0) ? '' : h0; $('shopModal').classList.toggle('hairTab', c === 'hair');
    $('hairCols').innerHTML = ['', ...HKEYS].map(k => '<button type="button" data-h="' + k + '" class="' + (SAVE.hc === k ? 'on' : '') + (k ? '' : ' auto') + '" style="background:#' + hairColor(h || 'short', k).toString(16).padStart(6, '0') + '"' + (h ? '' : ' disabled') + '></button>').join('');
    for (const b of $('genSel').children) b.classList.toggle('on', b.dataset.g === SAVE.gen);
    const a = $('shopAct');
    if (!sel) { a.textContent = '아이템을 고르세요'; a.disabled = true; }
    else { const own = owns(c, sel), price = L[sel][1], poor = SAVE.coins < price; a.disabled = own ? dn : poor; a.textContent = own && dn ? (TOUCH ? '춤 단추로 추기' : danceKey(sel) + ' 키로 추기') : SAVE.on[c] === sel ? '벗기' : own ? '착용' : (poor ? '코인 부족 · ' : '구매 · ') + coinTxt(price); }
    figure();
  }
  function changed() { save(); wear(); draw(); }
  function open(on) {
    if (W.open === on) return; W.open = on; $('shopModal').classList.toggle('hidden', !on); onOpen(on); if (!on) return;
    stage(); W.sel = ''; W.look = ''; W.held = false; W.t = 0; draw();
  }
  function act() {
    const c = W.cat, k = W.sel; if (!k) return; const price = SHOP[c][k][1];
    if (!owns(c, k)) { if (SAVE.coins < price) return; SAVE.coins -= price; SAVE.own.push(c + ':' + k); SAVE.on[c] = k; SFX.buy(); }
    else if (c === 'dance') return;
    else SAVE.on[c] = SAVE.on[c] === k ? '' : k;
    changed();
  }
  $('shopClose').onclick = () => open(false); $('shopAct').onclick = act;
  $('shopTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; W.cat = b.dataset.c; W.sel = ''; W.held = false; W.t = 0; $('shopGrid').scrollTop = 0; draw(); });
  $('shopGrid').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; W.sel = W.sel === b.dataset.k ? '' : b.dataset.k; draw(); });
  $('hairCols').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SAVE.hc = b.dataset.h; changed(); });
  $('genSel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || SAVE.gen === b.dataset.g) return; SAVE.gen = b.dataset.g;
    const [m, f] = FREE.map(k => k.slice(5)); if (SAVE.on.hair === (SAVE.gen ? m : f)) SAVE.on.hair = SAVE.gen ? f : m;      // 처음 받은 머리를 쓰고 있으면 그 성별의 머리로
    changed();
  });
  // 끌어서 돌려 보기
  { const cv = $('shopView'); let id = null, x = 0;
    cv.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; W.held = true; cv.setPointerCapture(id); });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; W.yaw += (e.clientX - x) * 0.012; x = e.clientX; });
    const end = e => { if (e.pointerId === id) id = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); }

  return { open, tick, W, SHOP, DANCES, owns, get isOpen() { return W.open; }, skin: () => B.pack(SAVE.on, SAVE.hc, SAVE.gen), dances: () => DANCES.filter(k => owns('dance', k)) };
}

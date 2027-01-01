// 주인공의 살림: 레벨, 능력치, 장비, 가방, 창고, 강화, 가게, 현상수배, 저장
// 표는 지금 게임의 것(rpg/data.js)에 table.js 를 더해 읽고, 셈은 rpg/game.js 에서 검사(복셀판에서는 기사)의 것을 옮겼다. 화면은 모른다: 알릴 일은 tell 로 부른다
const KEY = 'rpg-voxel-save', clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1)), odds = p => Math.random() < p, pick = l => l[rnd(0, l.length - 1)];
export const BAG = 60, PAGE = 30, VAULT = 200, SHELF = 40, MELT = 100, HASTE = 1.33, TRY = !['game.ggaebi.kr', 'honam-games.pages.dev'].includes(location.hostname);          /* TRY: 미리보기. 확인할 것을 처음부터 열어 둔다 */
/** 바깥에서 갈아 끼우는 귀: log(글, 빛깔) got(물건, 몇 개) 얻음 coin(냥) banner(글, 작은 글) play(소리) change() 살림이 바뀜 level(레벨) title(별명) 키운 가지가 바뀜
    사용자 규칙(2027-01-01): 게임 안에 설명하는 글을 띄우지 않는다. 이름, 숫자, 단추만. 못 하는 일은 소리와 단추의 도리질로 알리고, 그래도 까닭을 모를 것만 한마디 */
export const tell = { log() { }, got() { }, coin() { }, banner() { }, play() { }, change() { }, level() { }, title() { } };
export let P = null, STORE = null, fresh = false;
/** 낱말 뒤에 맞는 토씨를 붙인다. 꾸민 글이면 by 에 마지막 글자를 준다 */
export const josa = (w, p, by = w) => { const c = by.charCodeAt(by.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? p[0] : p[1]); };
const change = () => { dirty = true; tell.change(); };
/** 퀘스트의 장부(quest.js)가 바뀌었을 때 */
export const touch = () => change();

/* ---- 저장: 지금 게임과 같은 꼴 { v: 2, chars: [캐릭터], store: 창고, t }. 이름만 달라 진짜 기록은 건드리지 않는다 */
let dirty = false, savedAt = 0;
function born() { return { v: 1, name: '', cls: 'sword', lv: 1, exp: 0, hp: 30, sp: TRY ? 100 : 0, str: 10, dex: 10, con: 10, pts: 5, coins: 50, hunt: 0, inv: [{ i: 'potion', n: 5 }, { i: 'ret', n: 3 }, { i: 'tele', n: 3 }], eq: { weapon: { g: 'w', k: 'sword1', en: 0 }, armor: { g: 'a', k: 'armor1', en: 0 } }, kills: 0, deaths: 0, t: Date.now() }; }
/** 미리보기에서는 가게와 강화를 바로 해 볼 수 있게 밑천을 더 준다 */
function gift(p) { p.coins = 5000; p.inv = [{ i: 'potion', n: 30 }, { i: 'haste', n: 3 }, { i: 'ret', n: 5 }, { i: 'tele', n: 5 }, { i: 'wscroll', n: 10 }, { i: 'ascroll', n: 10 }]; return p; }
function read() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 2 && Array.isArray(d.chars) ? d : null; } catch { return null; } }
/** 미리보기에서는 창고에 장비를 하나씩 모두 넣어 둔다 */
function show() { if (!TRY || STORE.all === 1) return; STORE.all = 1; for (const [g, T] of [['w', WEAPONS], ['a', ARMORS], ['c', ACCS]]) for (const k in T) if (STORE.items.length < VAULT) STORE.items.push({ g, k, en: 0 }); }
/** 없어진 물건이나 망가진 칸이 섞여 있어도 나머지는 살린다. 손도끼는 한손검으로 바뀐다 */
const sound = it => { if (it?.g === 'w' && it.k.startsWith('axe')) it.k = it.k.replace('axe', 'blade'); return it && (it.i ? ITEMS[it.i] && it.n > 0 : GDEF(it)) ? it : null; };
export function open() { const d = read(), c = d?.chars[0]; fresh = !c; P = c || (TRY ? gift(born()) : born()); STORE = d?.store && Array.isArray(d.store.items) ? d.store : { items: [], coins: 0 }; P.inv = (P.inv || []).filter(sound); STORE.items = STORE.items.filter(sound); show(); for (const s in P.eq) if (!sound(P.eq[s])) P.eq[s] = null; P.eq.weapon ||= { g: 'w', k: 'sword1', en: 0 }; for (const k of ['sp', 'haste', 'coins', 'exp', 'kills', 'deaths']) P[k] = +P[k] || 0; lamps(); sprout(); P.hp = P.hp > 0 ? Math.min(P.hp, maxHP()) : maxHP(); return P; }
export function save(now) { if (!P) return; const t = Date.now(); if (!now && (!dirty || t - savedAt < 5000)) return; dirty = false; savedAt = P.t = t; try { localStorage.setItem(KEY, JSON.stringify({ v: 2, chars: [P], store: STORE, t })); } catch { } }
export function wipe() { P = null; try { localStorage.removeItem(KEY); } catch { } }

/* ---- 도깨비불(table.js 의 FLAMES). P.flames 되찾은 불: 1 아직 품고 있음, 2 마을 항아리에 켜 둠. P.flame 무기에 담은 불 */
/** 미리보기에서는 흙과 나무의 불만 꺼져 있다: 먼지 대왕과 왕 허수아비를 쓰러뜨려 되찾는 것까지 바로 볼 수 있게(논밭이 열리기 전에는 나무의 불도 켜 둔다). 나무의 불을 켜 준 채 시작했던 앞 판의 저장은 한 번만 꺼 둔다 */
function lamps() { const old = P.flames; P.flames ||= TRY ? { fire: 2, metal: 2, water: 2, ...(UNLOCKED.includes('paddy') ? {} : { wood: 2 }) } : {}; if (TRY && P.tried !== 2 && UNLOCKED.includes('paddy')) { P.tried = 2; if (old?.wood === 2) { delete P.flames.wood; if (P.flame === 'wood') P.flame = 'metal'; } } for (const k in P.flames) if (!FLAMES[k]) delete P.flames[k]; if (P.flame === undefined && TRY) P.flame = P.flames.wood ? 'wood' : 'metal'; if (!P.flames[P.flame]) P.flame = Object.keys(FLAMES).find(k => P.flames[k]) || null; }
export const flame = () => FLAMES[P?.flame] || null, owned = () => Object.keys(FLAMES).filter(k => P.flames[k]), suits = foe => !!P.flame && FLAMES[P.flame].beats === NATURE[foe.id];
/** 불 k 를 무기에 담는다 */
export function hold(k) { if (!P.flames[k] || P.flame === k) return false; P.flame = k; change(); return true; }
/** 우두머리에게서 되찾음. 처음이면 참 */
export function regain(k) { if (!k || P.flames[k]) return false; P.flames[k] = 1; P.flame ||= k; change(); save(true); return true; }
/** 품고 온 불을 마을 항아리에 켠다 */
export function kindle(k) { if (P.flames[k] !== 1) return false; P.flames[k] = 2; change(); save(true); return true; }

/** 미리보기에서만: 레벨이 모자란 채 높은 사냥터에 들어서면 그 사냥터에 맞게 올려 준다 */
export function lift(lv) { if (!TRY || P.lv >= lv) return; for (let n = P.lv + 1; n <= lv; n++) if (n % 5 === 0) P.pts++; P.lv = lv; P.exp = 0; P.hp = maxHP(); change(); save(true); }

/* ---- 능력치 */
export const GDEF = it => (it.g === 'w' ? WEAPONS : it.g === 'c' ? ACCS : ARMORS)[it.k], bless = it => it?.bl ? BLESS.mul : 1, fmt = v => String(Math.round(v * 10) / 10);
export const acc = k => ['neck', 'ring', 'ear'].reduce((v, s) => { const it = P.eq[s]; return it?.g === 'c' ? v + (ACCS[it.k][k] || 0) * bless(it) : v; }, 0), stat = k => P[k] + acc(k), setCount = id => SLOTS.filter(s => P.eq[s]?.g === 'a' && ARMORS[P.eq[s].k].set === id).length;
export const conHP = () => Math.round((stat('con') - 10) * (P.lv + 2)), maxHP = () => Math.round((30 + (P.lv - 1) * 8 + conHP() + acc('hp')) * (1 + trunk('hp') / 100));
export function armor() { let gear = 0; for (const s of SLOTS) { const it = P.eq[s]; if (it?.g === 'a') gear += (ARMORS[it.k].ac + it.en) * bless(it); else if (it?.g === 'c') gear += (ACCS[it.k].ac || 0) * bless(it); } return 10 - Math.round(gear) - Math.floor((stat('dex') - 10) / 3) - (setCount('jeo') >= 2 ? 2 : 0) - trunk('ac'); }
export const strBonus = () => Math.floor((stat('str') - 10) / 2) + acc('dmg'), dexHit = () => (stat('dex') - 10) * 2, dexCrit = () => Math.floor((stat('dex') - 10) / 2), wpnHit = it => it ? Math.round((ENCH.w.hit[Math.min(it.en, ENCH.w.hit.length - 1)] || 0) * bless(it)) : 0;
export const hitBonus = () => dexHit() + acc('hit') + wpnHit(P.eq.weapon) + (setCount('jeo') >= 4 ? 10 : 0), critRate = () => 5 + dexCrit() + acc('crit') + (setCount('jeo') >= 3 ? 3 : 0) + (flame()?.crit || 0) + trunk('crit'), critMul = () => 1.5 + (acc('critdmg') + trunk('cdmg') + leaf('quake', 'cdmg')) / 100;
export function weaponRange(it) { if (!it) return [1, 2]; const en = Math.min(it.en, 8), base = WEAPONS[it.k].dmg + en, m = bless(it); return [Math.round(base * m), Math.round((base + (en >= 7 ? 2 * (en - 6) : 0)) * m)]; }
/** +9 는 +8 보다 25%, +10 은 +9 보다 35% 더 세고, 용기도 1.2배와 1.5배로 찬다 */
export const enMul = it => !it ? 1 : it.en >= 10 ? 1.25 * 1.35 : it.en >= 9 ? 1.25 : 1, spMul = it => !it ? 1 : it.en >= 10 ? 1.5 : it.en >= 9 ? 1.2 : 1;
export const regen = () => acc('regen') + 1 + Math.floor(P.lv / 5) + Math.max(0, Math.floor((stat('con') - 10) / 2));
export const hasted = () => P.haste > 0, quick = () => hasted() ? HASTE : 1, swift = () => 1 + (acc('aspd') + leaf('gust', 'aspd')) / 100, gap = rush => WEAPONS[P.eq.weapon.k].spd / 1.2 / quick() * (rush ? .7 : 1) / swift(), rest = s => Math.max(1, s.cd - acc('cdr')), open4 = s => TRY || P.lv >= s.lv;
/** 걷는 빠르기, 주력 스킬의 빠르기, 준 아픔에서 돌려받는 몫 */
export const pace = () => quick() * (1 + leaf('dash', 'run')), brisk = () => quick() * swift(), drain = () => leaf('gore', 'drain'), feast = () => trunk('feast');
/** 방어도가 0 아래로 내려간 만큼 아픔을 덜어 낸다 */
const soak = ac => ac < 0 ? Math.ceil(-ac / 2) + rnd(0, Math.floor(-ac / 2)) : 0;
/** 내가 때릴 때. 스킬은 거의 빗나가지 않고(skill 이 수이면 그만큼만 더 맞는다: 주력 스킬), 아무리 단단해도 1은 들어간다 */
export function strike(foe, mult = 1, skill = false) {
  if (Math.random() * 100 >= clamp(HITF.base + foe.ac * HITF.ac + (P.lv - foe.lv) * HITF.lv + hitBonus() + (skill === true ? 100 : skill || 0), HITF.min, 95)) return { miss: true, n: 0 };
  const w = P.eq.weapon, crit = Math.random() * 100 < critRate(); let n = Math.round((rnd(...weaponRange(w)) + strBonus()) * enMul(w)); if (crit) n = Math.floor(n * critMul()); n = Math.max(0, n - soak(foe.ac)); if (skill || mult !== 1) n = Math.max(1, Math.floor(Math.max(1, n) * mult)); if (foe.undead && n && setCount('jeo') >= 5) n = Math.ceil(n * 1.2); const fit = suits(foe); if (fit) n = Math.ceil(n * FIT); return { n, crit, fit, block: !n };
}
/** 몬스터가 나를 때릴 때. 빗나가면 0 */
export function struck(foe) { return Math.random() * 100 >= clamp(60 + armor() * 3 + (foe.lv - P.lv) * 2, 5, 95) ? 0 : Math.max(1, rnd(...foe.dmg) - soak(armor())); }
export function addSp(n) { P.sp = Math.min(COURAGE.max, P.sp + (n > 0 ? n * spMul(P.eq.weapon) * (1 + trunk('rage') / 100) : n)); }
export function gainExp(n) {
  if (P.lv >= MAX_LV) return; P.exp += n; let up = 0; while (P.lv < MAX_LV && P.exp >= needExp(P.lv)) { P.exp -= needExp(P.lv); P.lv++; up++; if (P.lv % 5 === 0) P.pts++; } if (P.lv >= MAX_LV) P.exp = 0;
  if (up) { P.hp = maxHP(); tell.level(P.lv, Math.floor(P.lv / 5) > Math.floor((P.lv - up) / 5)); } change();
}
/** 쓰러지면 다음 레벨까지의 5%를 잃는다. 잃은 만큼을 돌려준다 */
export function fall() { const n = Math.min(P.exp, Math.floor(needExp(P.lv) * .05)); P.exp -= n; P.deaths++; P.hp = 0; change(); return n; }
export const earn = n => { P.coins += n; change(); };
export function raise(k) { if (P.pts <= 0) return; const was = maxHP(); P[k]++; P.pts--; P.hp = Math.min(maxHP(), P.hp + Math.max(0, maxHP() - was)); tell.play('tick'); change(); }

/* ---- 스킬트리(tree.js 의 TREE). P.tree 찍은 점수 { 마디: 점수 }, P.main 스스로 고른 주력(비어 있으면 가장 많이 키운 가지)
   마디의 이름: 줄기는 crit, hp …, 스킬은 rush, rope …, 가지는 '가지.자리'(m 주력, 0~2 변형, l 가지 패시브, t 핵심). 변형은 셋 가운데 하나에만 점수가 들어간다 */
export const NODES = (() => { const o = {}, add = (id, d) => o[id] = { id, ...d }; for (const k in TREE.trunk) add(k, { row: -1, max: TREE.trunk[k].max, of: TREE.trunk[k] }); for (const k in TREE.side) add(k, { row: -1, side: true, max: TREE.side[k].max, of: TREE.side[k] }); for (const k in TREE.limbs) { const l = TREE.limbs[k]; add(k + '.m', { limb: k, row: 0, max: 15, of: l }); l.turns.forEach((of, i) => add(k + '.' + i, { limb: k, row: 1, max: 5, of, turn: i })); add(k + '.l', { limb: k, row: 2, max: 10, of: l.leaf }); add(k + '.t', { limb: k, row: 3, max: 5, of: l.top }); } return o; })();
const sum = of => Object.entries(P.tree).reduce((n, [id, v]) => of(id) ? n + v : n, 0);
export const pt = id => P.tree[id] || 0, spent = () => sum(() => true), grown = k => sum(id => id.startsWith(k + '.')), points = () => (TRY ? TREE.all : P.lv - 1) + (P.extra || 0), left = () => points() - spent();
const trunk = k => pt(k) * TREE.trunk[k].per, leaf = (k, what) => { const n = pt(k + '.l'); return n ? TREE.limbs[k].leaf[what](n) : 0; };
/** 가지 k 에서 고른 변형의 번호. 없으면 -1 */
export const turnOf = k => [0, 1, 2].findIndex(i => pt(k + '.' + i) > 0);
/** 가장 많이 키운 가지. 주력을 하나도 안 배웠으면 null */
export const best = () => { let b = null, most = 0; for (const k in TREE.limbs) { const n = pt(k + '.m') ? grown(k) : 0; if (n > most || n && n === most && k === P.main) { most = n; b = k; } } return b; };
export const main = () => P.main && pt(P.main + '.m') ? P.main : best(), title = () => { const k = best(), f = flame(); return k ? (f ? f.tag + ' ' : '') + TREE.limbs[k].name + ' 기사' : CLS_NAME[P.cls]; };
/** 저장에서 읽은 점수를 다듬는다. 미리보기에서는 회오리 베기를 배운 채 시작한다 */
function sprout() { const old = P.tree, t = P.tree = {}; for (const id in old || (TRY ? { 'whirl.m': 5 } : {})) { const d = NODES[id], n = Math.min(d?.max || 0, Math.floor(old ? +old[id] : 5) || 0); if (n > 0 && !(d.row === 1 && turnOf(d.limb) >= 0)) t[id] = n; } if (left() < 0) P.tree = {};
  /* 미리보기에서는 새로 생긴 스킬도 하나씩 배운 채로 시작한다 */ const K = Object.keys(TREE.side); if (TRY && P.hung !== K.length) { P.hung = K.length; for (const k of K) { if (pt(k)) continue; if (left() < 1) { const q = Object.keys(TREE.trunk).reverse().find(q => pt(q)); if (!q) continue; if (!--P.tree[q]) delete P.tree[q]; } P.tree[k] = 1; } } }
/** 지금 찍을 수 없는 까닭: max 다 찍음, lv 레벨 n, need 앞 마디에 n 점, sum 모두 더해 n 점, none 점수가 없음. 찍을 수 있으면 null */
export function bar(id) { const d = NODES[id]; if (pt(id) >= d.max) return { why: 'max' }; if (d.side && spent() < d.of.need) return { why: 'sum', n: d.of.need, have: spent() }; if (d.row >= 0) { const [lv, n] = TREE.rows[d.row], have = d.row === 3 ? grown(d.limb) : pt(d.limb + '.m'); if (!TRY && P.lv < lv) return { why: 'lv', n: lv }; if (have < n) return { why: 'need', n, have }; } return left() < 1 ? { why: 'none' } : null; }
const grow = f => { const was = title(), hp = maxHP(); f(); P.hp = clamp(P.hp + Math.max(0, maxHP() - hp), 1, maxHP()); const now = title(); change(); save(true); if (now !== was && best()) tell.title(now); return true; };
/** 마디에 점수를 하나(n 이 있으면 그만큼까지) 건다. 같은 가지의 다른 변형을 누르면 걸어 둔 점수가 그리로 옮겨 간다 */
export function learn(id, n = 1) { const d = NODES[id], o = d.row === 1 ? turnOf(d.limb) : -1; if (o >= 0 && o !== d.turn) return grow(() => { const was = d.limb + '.' + o; P.tree[id] = P.tree[was]; delete P.tree[was]; tell.play('swap'); }); if (bar(id)) { tell.play('no'); return false; } return grow(() => { for (; n > 0 && !bar(id); n--) P.tree[id] = pt(id) + 1; tell.play(pt(id) >= d.max ? 'bloom' : 'lamp'); }); }
/** 오른쪽 단추에 둘 주력을 고른다. 1 2 3 의 스킬이면 다음 번호와 자리를 바꾼다 */
export function wield(k) { if (TREE.side[k]) { const b = belt(), i = b.indexOf(k), j = (i + 1) % b.length; if (i < 0 || i === j) return false; [b[i], b[j]] = [b[j], b[i]]; tell.trade?.(i + 1, j + 1); tell.play('wear'); change(); return true; } if (!pt(k + '.m') || main() === k) return false; P.main = k; tell.play('wear'); change(); return true; }
/** 등불을 모두 거둔다. 미리보기에서는 거저 */
export const price = () => TRY ? 0 : P.lv * TREE.fee;
export function prune() { if (!spent()) return false; if (P.coins < price()) return no('엽전이 모자라요'); return grow(() => { P.coins -= price(); P.tree = {}; delete P.main; tell.play('unlamp'); }); }
/** 창을 열 때의 점수를 적어 두었다가 그대로 되돌린다 */
export const snap = () => ({ tree: JSON.stringify(P.tree), main: P.main, title: title() }), same = s => s.tree === JSON.stringify(P.tree) && s.main === P.main;
export function restore(s) { if (same(s)) return false; return grow(() => { P.tree = JSON.parse(s.tree); if (s.main) P.main = s.main; else delete P.main; tell.play('unlamp'); }); }
/** 미리보기에서만: 가지 k 를 끝까지 키우고, 남는 점수는 줄기에 고루 */
export function fill(k, turn = 0) { if (!TRY) return false; return grow(() => { P.tree = { [k + '.m']: 15, [k + '.' + turn]: 5, [k + '.l']: 10, [k + '.t']: 5, rush: 3, rope: 5, crit: 5, cdmg: 5, hp: 5 }; delete P.main; tell.play('bloom'); }); }
/** 주력 스킬의 지금 값. 무기 +7 부터 한 단계씩 더 센 것으로 친다. at 을 주면 그 점수일 때의 값 */
export const extra = () => { const w = P.eq.weapon; return w ? clamp(w.en - 6, 0, 4) : 0; };
export function force(k, at = pt(k + '.m')) { const l = TREE.limbs[k], n = at ? at + extra() : 0, wide = 1 + leaf('whirl', 'wide'); return { n, mult: l.mult * (1 + l.grow * Math.max(0, n - 1)), reach: k === 'dash' ? l.reach : l.reach * (k === 'gust' ? 1 + (wide - 1) / 2 : wide), wide: (l.wide || 0) * wide, beat: l.beat, back: l.back || TREE.back }; }
/** 주력이 얼마나 자랐는지: 0 주력, 1 변형, 2 가지 패시브, 3 핵심. 이펙트의 빛깔이 된다 */
export const stage = k => pt(k + '.t') ? 3 : pt(k + '.l') ? 2 : turnOf(k) >= 0 ? 1 : 0;
/** 1 2 3 에 놓인 스킬: 배운 차례대로 */
export function belt() { const own = Object.keys(TREE.side).filter(k => pt(k)), b = (P.belt || []).filter(k => own.includes(k)); for (const k of own) if (!b.includes(k)) b.push(k); return P.belt = b; }
/** 그 스킬의 지금 값(at 을 주면 그 점수일 때) */
export function craft(k, at = pt(k)) { const o = { id: k, cost: 0 }; for (const [q, v] of Object.entries(TREE.side[k])) o[q] = typeof v === 'function' && q !== 'say' ? v(at) : v; return o; }
/** 지금 쓰는 스킬: 주력, 1, 2, 3 */
export function arts() { const k = main(), l = k && TREE.limbs[k]; return [{ k: 'q', limb: k, name: l ? l.skill : '', img: k ? 'sk-' + k : null, cost: TREE.cost, cd: 0, open: !!k }, ...belt().map(k => ({ ...craft(k), open: true }))]; }

/* ---- 가방과 장비 */
export const gearImg = it => it.g === 'w' ? 'w-' + it.k : it.g === 'a' ? 'a-' + it.k : it.g === 'c' ? 'c-' + it.k : ITEMS[it.i].img, baseName = it => it.i ? ITEMS[it.i].name : GDEF(it).name, itemName = it => it.i ? ITEMS[it.i].name + (it.n > 1 ? ` ${it.n}개` : '') : (it.en ? `+${it.en} ` : '') + (it.bl ? '축복받은 ' : '') + GDEF(it).name;
export const count = id => P.inv.find(x => x.i === id)?.n || 0, full = it => P.inv.length >= BAG && !(it?.i && count(it.i));
export function give(it) { if (full(it)) return false; const s = it.i && P.inv.find(x => x.i === it.i); if (s) s.n += it.n || 1; else P.inv.push(it.i ? { i: it.i, n: it.n || 1 } : { g: it.g, k: it.k, en: it.en || 0, ...(it.bl ? { bl: 1 } : {}) }); change(); return true; }
export function take(id, n = 1) { const s = P.inv.find(x => x.i === id); if (!s || s.n < n) return false; s.n -= n; if (!s.n) P.inv.splice(P.inv.indexOf(s), 1); change(); return true; }
const no = text => { if (text) tell.log(text, 'warn'); tell.play('no'); return false; };
export function wear(ix) {
  const it = P.inv[ix]; if (!it?.g) return false; if (it.g === 'w' && WEAPONS[it.k].type !== 'sword') return no('양손검만 쓸 수 있어요'); const d = GDEF(it), slot = it.g === 'w' ? 'weapon' : d.slot; if (it.g === 'a' && d.cloth) return no('기사는 입을 수 없어요'); if (slot === 'shield') return no('양손검과 함께 들 수 없어요');
  P.inv.splice(ix, 1); if (P.eq[slot]) P.inv.push(P.eq[slot]); P.eq[slot] = it; P.hp = Math.min(P.hp, maxHP()); tell.play('wear'); change(); return true;
}
export function strip(slot) { if (!P.eq[slot] || slot === 'weapon') return false; if (full()) return no('가방이 가득 찼어요'); P.inv.push(P.eq[slot]); P.eq[slot] = null; P.hp = Math.min(P.hp, maxHP()); tell.play('wear'); change(); return true; }
/* 정렬: 물약, 주문서, 부적, 무기, 방어구(칸 순서), 장신구. 같은 종류는 좋은 것 먼저 */
const ORDER = ['potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll'], rank = it => { if (it.i) return [0, ORDER.indexOf(it.i), 0, 0]; const d = GDEF(it); return [{ w: 1, a: 2, c: 3 }[it.g], it.g === 'w' ? 0 : SLOTS.indexOf(d.slot), -(d.tier || 0), -(it.en || 0)]; };
export function sort(list) { list.sort((a, b) => { const x = rank(a), y = rank(b), i = x.findIndex((v, i) => v !== y[i]); return i < 0 ? 0 : x[i] - y[i]; }); tell.play('tick'); change(); }
/* 물건의 단축키 Q E R T. 디아블로 4 처럼 Q 는 물약, T 는 마을로 */
export const USES = ['potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll'], keys = () => { if (P.keys?.length !== 4 || P.keys.join() === 'potion,haste,ret,tele') P.keys = ['potion', 'haste', 'tele', 'ret']; return P.keys; };
export function setKey(k, id) { const ks = keys(); if (id && !USES.includes(id)) return no(); const was = id ? ks.indexOf(id) : -1; if (was >= 0) ks[was] = ks[k] === id ? null : ks[k]; ks[k] = id; tell.play('tick'); change(); return true; }

/* ---- 강화. 안전선 위로는 [성공, 그대로, 한 단계 내려감, 깨짐] 가운데 하나 */
export function charm(it, scroll) {
  const kind = scroll === 'wscroll' ? 'w' : 'a'; if (!it?.g) return null; const rule = ENCH[kind]; if (it.g !== kind || it.en >= rule.max || !take(scroll)) return no();
  const risky = it.en >= rule.safe, chance = enchOdds(kind, it.en), r = Math.random() * 100, res = !risky || r < chance[0] ? 'ok' : r < chance[0] + chance[1] ? 'none' : r < chance[0] + chance[1] + chance[2] ? 'down' : 'break';
  return { it, risky, chance, res, done() { if (res === 'ok') it.en++; else if (res === 'down') it.en--; else if (res === 'break') { const s = SLOTS.find(s => P.eq[s] === it), i = P.inv.indexOf(it); if (s) P.eq[s] = s === 'weapon' ? { g: 'w', k: 'sword1', en: 0 } : null; else if (i >= 0) P.inv.splice(i, 1); } P.hp = Math.min(P.hp, maxHP()); change(); save(true); } };
}

/* ---- 가게: 꽃분 할머니(잡화점), 쇠돌 아저씨(대장간) */
export const SHOPS = { shop: { name: '꽃분 할머니 · 잡화', list: ['potion', 'haste', 'ret', 'tele'].map(i => ({ i })) }, smith: { name: '쇠돌 아저씨 · 대장간', list: [{ g: 'w', k: 'sword1' }, ...Object.keys(ARMORS).filter(k => ARMORS[k].price && !ARMORS[k].cloth && ARMORS[k].slot !== 'shield').map(k => ({ g: 'a', k }))] } };
export const priceOf = it => it.i ? ITEMS[it.i].price : GDEF(it).price, sellOf = it => { if (it.i) return ITEMS[it.i].sell; const d = GDEF(it); return it.g === 'c' ? d.tier === 1 ? 150 : 400 : Math.round(({ 1: 12, 2: 70, 3: 300 }[d.tier] || 70) * (1 + it.en * .5) * (it.g === 'w' ? 1.5 : 1)); };
export const buyMax = it => clamp(Math.min(Math.floor(P.coins / priceOf(it)), it.i ? full(it) ? 0 : 99 : BAG - P.inv.length, 99), 0, 99);
export function buy(it, n) { n = Math.min(n, buyMax(it)); if (n < 1) return false; if (it.i) give({ i: it.i, n }); else for (let i = 0; i < n; i++) give({ ...it, en: 0 }); P.coins -= n * priceOf(it); tell.play('coin'); tell.got(it, n); change(); save(true); return true; }
export function sell(it, n) { const i = P.inv.indexOf(it); if (i < 0) return false; n = it.i ? clamp(n, 1, it.n) : 1; const got = sellOf(it) * n; P.coins += got; if (it.i && it.n > n) it.n -= n; else P.inv.splice(i, 1); tell.play('coin'); tell.coin(got); change(); save(true); return true; }
/** 녹이기: 강화된 장비를 녹이면 강화 단계만큼 부적을 돌려받는다 */
export function melt(it) { const i = P.inv.indexOf(it), fee = it.en * MELT, sc = it.g === 'w' ? 'wscroll' : 'ascroll'; if (i < 0 || !it.en) return false; if (P.coins < fee) return no('엽전이 모자라요'); P.inv.splice(i, 1); P.coins -= fee; give({ i: sc, n: it.en }); tell.play('clang'); tell.got({ i: sc }, it.en); change(); save(true); return true; }
/* ---- 창고: 복덩 할아버지 */
export function keep(it, n) { const i = P.inv.indexOf(it); if (i < 0) return false; const same = it.i && STORE.items.find(x => x.i === it.i); if (!same && STORE.items.length >= VAULT) return no('창고가 가득 찼어요'); const all = !it.i || n >= it.n; if (all) P.inv.splice(i, 1); else it.n -= n; if (same) same.n += all ? it.n : n; else STORE.items.push(it.i ? { i: it.i, n: all ? it.n : n } : it); tell.play('wear'); change(); save(true); return true; }
export function fetch1(it, n) { const i = STORE.items.indexOf(it); if (i < 0) return false; const all = !it.i || n >= it.n; if (!give(it.i ? { i: it.i, n: all ? it.n : n } : it)) return no('가방이 가득 찼어요'); if (all) STORE.items.splice(i, 1); else it.n -= n; tell.play('wear'); change(); save(true); return true; }
/** dir 1 맡기기, -1 찾기. 비우면 전부 */
export function bank(dir, v) { const have = dir > 0 ? P.coins : STORE.coins, n = v > 0 ? Math.min(Math.floor(v), have) : have; if (n <= 0) return false; P.coins -= dir * n; STORE.coins += dir * n; tell.play('coin'); change(); save(true); return true; }

/* ---- 오늘의 현상수배: 날마다 우두머리 셋. 모두 잡으면 저승 무기 하나를 골라 받는다 */
export function bounty() {
  const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (P.bounty?.day === day) return P.bounty; const all = BOUNTY.bosses, ok = all.filter(k => MONS[k].lv <= P.lv + BOUNTY.over), pool = (ok.length >= 3 ? ok : all.slice(0, 3)).slice(); let h = 7; for (const c of day + P.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const R = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  while (pool.length > 3) pool.splice(Math.floor(R() * (pool.length - 1)), 1); pool.sort((a, b) => MONS[a].lv - MONS[b].lv); P.bounty = { day, list: pool, done: [0, 0, 0], got: 0 }; return P.bounty;
}
export const wanted = k => { const b = bounty(), i = b.list.indexOf(k); return i >= 0 && !b.done[i]; }, caught = () => bounty().done.filter(Boolean).length;
export function claim(k) { if (!wanted(k)) return false; const b = bounty(), exp = Math.round(needExp(P.lv) * .05), coin = MONS[k].lv * 30; b.done[b.list.indexOf(k)] = 1; P.coins += coin; tell.banner('현상수배 완료!', `엽전 ${coin.toLocaleString()} · 경험치 ${exp.toLocaleString()}`); tell.play('coin'); gainExp(exp); save(true); return true; }
export function reward(k) { const b = bounty(); if (b.got || caught() < 3 || !BOUNTY.reward.includes(k)) return false; if (!give({ g: 'w', k, en: 0 })) return no('가방이 가득 찼어요'); b.got = k; tell.got({ g: 'w', k }, 1); tell.banner(WEAPONS[k].name); tell.play('win'); change(); save(true); return true; }

/* ---- 떨어지는 것. [{ coin } 또는 { item }, rare 드문 것] */
export function spoils(foe) {
  const z = ZONES.find(q => q.id === foe.zone), d = z.drop, rm = foe.rare ? RARE.drop : 1, bag = [], k = foe.boss ? 20 : foe.rare ? RARE.coin : 1, gear = () => { const k = pick(Object.keys(ARMORS).filter(k => ARMORS[k].tier === z.tier)); return { item: { g: 'a', k, en: 0, ...(odds(BLESS.rate) ? { bl: 1 } : {}) }, rare: 1 }; }, one = (i, rare) => ({ item: { i, n: 1 }, ...(rare ? { rare: 1 } : {}) });
  if (k > 1 || odds(.7)) bag.push({ coin: rnd(d.coin[0] * k, d.coin[1] * k) });
  if (foe.boss) { bag.push(gear()); if (d.bossWpn && odds(d.bossWpn)) bag.push({ item: { g: 'w', k: WEAPONS[P.eq.weapon.k].type + d.wpnTier, en: 0, ...(odds(BLESS.rate) ? { bl: 1 } : {}) }, rare: 1 }); if (odds(ACC_DROP)) bag.push({ item: { g: 'c', k: pick(Object.keys(ACCS).filter(k => !ACCS[k].boss)), en: 0, ...(odds(BLESS.rate) ? { bl: 1 } : {}) }, rare: 1 }); for (let i = rnd(3, 5); i--;) bag.push(one(odds(1 / 3) ? 'wscroll' : 'ascroll', 1)); return bag; }
  if (odds(d.w * rm)) bag.push(one('wscroll', 1)); if (odds(d.a * rm)) bag.push(one('ascroll', 1)); if (odds(d.gear * rm)) bag.push(gear()); if (odds(.03)) bag.push(one('potion')); if (odds(foe.rare ? .3 : .035)) bag.push(one('haste', 1)); if (odds(.02)) bag.push(one('ret')); if (odds(.02)) bag.push(one('tele')); return bag;
}

/* ---- 풀이 글: 칸에 커서를 올리면 뜨는 설명 */
const dim = t => `<span class="dim">${t}</span>`, blest = it => it.bl ? `<br><b class="gold">축복 · 능력치 ${BLESS.mul}배</b>` : '';
function setText(d) { const S = d.set && SETS[d.set]; if (!S) return ''; const n = setCount(d.set); return `<br><b class="blue">${S.name} (${n}/${S.n})</b>` + S.fx.map(([k, t]) => `<br><span class="${n >= k ? 'blue' : 'dim'}">${k}개: ${t}</span>`).join(''); }
export function about(it) {
  if (it.i) return `<b>${ITEMS[it.i].name}</b><br>` + { potion: `HP ${ITEMS.potion.heal} 회복`, haste: `걷기·공격 속도 +${Math.round((HASTE - 1) * 100)}% · ${ITEMS.haste.sec / 60}분`, ret: '마을로', tele: '사냥터 안 아무 곳으로', wscroll: '무기 강화 +1', ascroll: '방어구 강화 +1' }[it.i];
  const d = GDEF(it), head = `<b>${itemName(it)}</b><br>`;
  if (it.g === 'w') return head + `${WTYPE[d.type]} · ${d.tier}단계<br>데미지 ${it.bl ? weaponRange(it)[0] : d.dmg + (it.en ? '+' + Math.min(it.en, 8) : '')} · 한 대 ${d.spd}초` + (enMul(it) > 1 ? `<br>최종 데미지 +${Math.round((enMul(it) - 1) * 100)}%` : '') + (wpnHit(it) ? `<br>명중 +${wpnHit(it)}%` : '') + (spMul(it) > 1 ? `<br>용기 충전 ${spMul(it)}배` : '') + blest(it) + setText(d) + '<br>' + dim(`안전 강화 +${ENCH.w.safe} · 최대 +${ENCH.w.max}`);
  if (it.g === 'c') { const v = k => d[k] && fmt(d[k] * bless(it)), on = [['hp', '최대 HP +'], ['str', '힘 +'], ['dex', '민첩 +'], ['con', '체력 +'], ['hit', '명중 +', '%'], ['crit', '치명타 +', '%'], ['dmg', '데미지 +'], ['regen', '회복 +'], ['ac', '방어도 '], ['aspd', '공격 속도 +', '%'], ['cdr', '스킬 대기 시간 -', '초']].filter(([k]) => v(k)).map(([k, a, b = '']) => a + v(k) + b); return head + `${SLOT_NAME[d.slot]}<br>${on.join(' · ')}${blest(it)}`; }
  return head + `${SLOT_NAME[d.slot]} · ${d.tier}단계${d.cloth ? ' · 궁수·마법사용' : ''}<br>방어도 ${it.bl ? fmt((d.ac + it.en) * bless(it)) : d.ac + (it.en ? '+' + it.en : '')}${blest(it)}${setText(d)}<br>` + dim(`안전 강화 +${ENCH.a.safe} · 최대 +${ENCH.a.max}`);
}
/** 세부 능력치: 능력치, 장비, 장신구, 세트, 물약을 모두 합친 값 */
export function detail(rush) { const [a, b] = weaponRange(P.eq.weapon), s = strBonus(), m = enMul(P.eq.weapon), mv = 1.2 * pace(); return [['공격 데미지', `${Math.round((a + s) * m)}~${Math.round((b + s) * m)}`], ['명중', `+${hitBonus()}%`], ['치명타 확률', `${critRate()}%`], ['치명타 데미지', `${Math.round(critMul() * 100)}%`], ['AC', armor()], ['최대 HP', maxHP()], ['HP 회복', `${regen()} / 2초`], ['공격 속도', `초당 ${(1 / gap(rush)).toFixed(2)}회`], ['이동 속도', `+${Math.round((mv - 1) * 100)}%`], ...(drain() ? [['흡혈', `${fmt(drain() * 100)}%`]] : []), ...(trunk('feast') ? [['처치 회복', `HP ${fmt(trunk('feast'))}%`]] : []), ...(acc('cdr') ? [['스킬 다시 쓰기', `-${fmt(acc('cdr'))}초`]] : [])]; }

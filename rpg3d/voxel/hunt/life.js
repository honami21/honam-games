// 주인공의 살림: 레벨, 능력치, 장비, 가방, 창고, 강화, 가게, 현상수배, 저장
// 표는 지금 게임의 것(rpg/data.js)에 table.js 를 더해 읽고, 셈은 rpg/game.js 의 것을 옮겼다. 화면은 모른다: 알릴 일은 tell 로 부른다
import { BORN, FIERCE, isNight } from './day.js';
const KEY = 'rpg-voxel-save', clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1)), odds = p => Math.random() < p, pick = l => l[rnd(0, l.length - 1)];
export const BAG = 60, PAGE = 30, VAULT = 200, SHELF = 40, MELT = 100, HASTE = 1.33, MANY = 4;
/** TRY: 미리보기의 도움을 받는 기사. 확인할 것을 처음부터 열어 둔다. 첫 화면의 '새로 시작' 으로 만든 기사(real)는 미리보기에서도 정식 사이트와 똑같이 맨손으로 시작한다 */
const PREVIEW = !['game.ggaebi.kr', 'honam-games.pages.dev'].includes(location.hostname); export let TRY = PREVIEW;
/** 바깥에서 갈아 끼우는 귀: log(글, 빛깔) got(물건, 몇 개) 얻음 coin(냥) banner(글, 작은 글) play(소리) change() 살림이 바뀜 level(레벨) title(별명) 키운 가지가 바뀜
    사용자 규칙(2027-01-01): 게임 안에 설명하는 글을 띄우지 않는다. 이름, 숫자, 단추만. 못 하는 일은 소리와 단추의 도리질로 알리고, 그래도 까닭을 모를 것만 한마디 */
export const tell = { log() { }, got() { }, coin() { }, banner() { }, play() { }, change() { }, level() { }, title() { } };
export let P = null, STORE = null, fresh = false;
/** 지금 셈하는 사람의 직업(table.js 의 CLASSES)과 스킬트리. 첫 화면에서 다른 사람을 셈할 때는 P 를 따라 바뀐다 */
const mine = () => CLASSES[P.cls] || CLASSES.sword, tree = () => TREES[P.cls] || TREES.sword; export const cloth = () => !!mine().cloth;
/** 방패를 드는 직업(전사)이 처음 드는 방패. 방패를 들지 않는 직업이면 null */
const board = (cls = P.cls) => { const k = CLASSES[cls]?.shield; return k ? { g: 'a', k, en: 0 } : null; };
/** 낱말 뒤에 맞는 토씨를 붙인다. 꾸민 글이면 by 에 마지막 글자를 준다 */
export const josa = (w, p, by = w) => { const c = by.charCodeAt(by.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? p[0] : p[1]); };
const change = () => { dirty = true; tell.change(); };
/** 퀘스트의 장부(quest.js)가 바뀌었을 때 */
export const touch = () => change();

/* ---- 저장: 지금 게임과 같은 꼴 { v: 2, chars: [기사], at 지금 하는 기사의 번호, store: 창고, t }. 이름만 달라 진짜 기록은 건드리지 않는다
   store2: 미리보기에서 '새로 시작' 으로 만든 기사들의 창고. 본보기 장비가 든 창고와 섞이지 않게 따로 둔다 */
let dirty = false, savedAt = 0, book = null, seat = 0;
function born(cls = 'sword') { return { v: 1, name: '', cls, lv: 1, exp: 0, hp: Math.round(30 * (CLASSES[cls].hp || 1)), sp: TRY ? 100 : 0, ...(TRY ? {} : { taught: [] }), str: 10, dex: 10, con: 10, pts: 5, coins: 50, hunt: 0, inv: [{ i: 'potion', n: 5 }, { i: 'ret', n: 3 }, { i: 'tele', n: 3 }], eq: { weapon: { g: 'w', k: CLASSES[cls].first, en: 0 }, armor: { g: 'a', k: CLASSES[cls].robe, en: 0 }, ...(CLASSES[cls].shield ? { shield: board(cls) } : {}) }, kills: 0, deaths: 0, hour: BORN, t: Date.now() }; }
/** 미리보기에서는 가게와 강화를 바로 해 볼 수 있게 밑천을 더 준다 */
function gift(p) { p.coins = 5000; p.inv = [{ i: 'potion', n: 30 }, { i: 'haste', n: 3 }, { i: 'ret', n: 5 }, { i: 'tele', n: 5 }, { i: 'wscroll', n: 10 }, { i: 'ascroll', n: 10 }]; return p; }
function read() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 2 && Array.isArray(d.chars) ? d : null; } catch { return null; } }
/** 미리보기에서는 창고에 장비를 하나씩 모두 넣어 두고, 가방에는 우두머리 무기 둘과 글이 붙은 장비를 넣어 준다 */
const SAMPLE = { sword: [{ g: 'w', k: 'totem', en: 0, w: [['whirl.m', 2], ['whirl.w', 8], ['dmg', 6]] }, { g: 'w', k: 'scythe', en: 0, w: [['gore.m', 3], ['cdmg', 16], ['rage', 8]] }, { g: 'w', k: 'sword2', en: 10, w: [['quake.m', 3], ['cdmg', 18]] }, { g: 'a', k: 'helm2', en: 0, w: [['whirl.m', 2], ['hp', 7], ['crit', 3]] }, { g: 'a', k: 'cloak2', en: 0, w: [['rope', 2], ['crowd', 8]] }, { g: 'a', k: 'glove2', en: 0, w: [['whirl.w', 8]] }],
  bow: [{ g: 'w', k: 'bowtotem', en: 0, w: [['rain.m', 2], ['rain.w', 8], ['dmg', 6]] }, { g: 'w', k: 'bowsickle', en: 0, w: [['fan.m', 3], ['cdmg', 16], ['rage', 8]] }, { g: 'w', k: 'bow2', en: 10, w: [['pierce.m', 3], ['cdmg', 18]] }, { g: 'a', k: 'hood2', en: 0, w: [['rain.m', 2], ['hp', 7], ['crit', 3]] }, { g: 'a', k: 'cloak2', en: 0, w: [['rope', 2], ['crowd', 8]] }, { g: 'a', k: 'glove2', en: 0, w: [['hawk.w', 8]] }],
  mage: [{ g: 'w', k: 'stafftotem', en: 0, w: [['bolt.m', 2], ['bolt.w', 8], ['dmg', 6]] }, { g: 'w', k: 'staffsickle', en: 0, w: [['soul.m', 3], ['cdmg', 16], ['rage', 8]] }, { g: 'w', k: 'staff2', en: 10, w: [['star.m', 3], ['cdmg', 18]] }, { g: 'a', k: 'hood2', en: 0, w: [['bolt.m', 2], ['hp', 7], ['crit', 3]] }, { g: 'a', k: 'cloak2', en: 0, w: [['rope', 2], ['crowd', 8]] }, { g: 'a', k: 'glove2', en: 0, w: [['ice.w', 8]] }],
  tank: [{ g: 'w', k: 'bladetotem', en: 0, w: [['stomp.m', 2], ['stomp.w', 8], ['dmg', 6]] }, { g: 'w', k: 'bladesickle', en: 0, w: [['flag.m', 3], ['cdmg', 16], ['rage', 8]] }, { g: 'w', k: 'blade2', en: 10, w: [['thorn.m', 3], ['cdmg', 18]] }, { g: 'a', k: 'shield2', en: 0, w: [['hp', 7], ['ward', 4]] }, { g: 'a', k: 'helm2', en: 0, w: [['thorn.m', 2], ['hp', 7], ['crit', 3]] }, { g: 'a', k: 'cloak2', en: 0, w: [['rope', 2], ['crowd', 8]] }, { g: 'a', k: 'glove2', en: 0, w: [['thorn.w', 8]] }] },
  SHELVED = { sword: [{ g: 'w', k: 'sword1', en: 7, w: [['dash.m', 2]] }, { g: 'w', k: 'sword2', en: 8, w: [['gust.m', 3], ['gust.w', 11]] }, { g: 'w', k: 'sword3', en: 9, w: [['gore.m', 4], ['gore.w', 11], ['dmg', 10]] }], bow: [{ g: 'w', k: 'bow1', en: 7, w: [['trap.m', 2]] }, { g: 'w', k: 'bow2', en: 8, w: [['hawk.m', 3], ['hawk.w', 8]] }, { g: 'w', k: 'bow3', en: 9, w: [['pierce.m', 4], ['pierce.w', 15], ['dmg', 10]] }], mage: [{ g: 'w', k: 'staff1', en: 7, w: [['fire.m', 2]] }, { g: 'w', k: 'staff2', en: 8, w: [['ice.m', 3], ['ice.w', 8]] }, { g: 'w', k: 'staff3', en: 9, w: [['star.m', 4], ['star.w', 11], ['dmg', 10]] }], tank: [{ g: 'w', k: 'blade1', en: 7, w: [['disc.m', 2]] }, { g: 'w', k: 'blade2', en: 8, w: [['ram.m', 3], ['ram.w', 11]] }, { g: 'w', k: 'blade3', en: 9, w: [['flag.m', 4], ['flag.w', 11], ['dmg', 10]] }, { g: 'a', k: 'shield3', en: 0, w: [['ward', 6], ['hp', 10], ['regen', 5]] }] };
function show() {
  if (!TRY) return; if (STORE.all && typeof STORE.all !== 'object') { const had = STORE.all === 2; STORE.all = had ? { sword: 1 } : { list: 1 }; if (had) for (const c of book.chars) if (!c.real && c.cls === 'sword') c.sample = 1; } const all = STORE.all ||= {}, cls = P.cls, put = (to, l) => { for (const it of l) if (to.length < (to === P.inv ? BAG : VAULT)) to.push(JSON.parse(JSON.stringify(it))); };
  if (!Object.keys(all).length) put(STORE.items, [['w', WEAPONS], ['a', ARMORS], ['c', ACCS]].flatMap(([g, T]) => Object.keys(T).filter(k => !T[k].lord).map(k => ({ g, k, en: 0 })))); if (!all[cls]) { all[cls] = 1; put(STORE.items, SHELVED[cls]); } if (!P.sample) { P.sample = 1; put(P.inv, SAMPLE[cls]); }
}
/** 없어진 물건이나 망가진 칸이 섞여 있어도 나머지는 살린다. 손도끼는 한손검으로 바뀐다 */
const sound = it => { if (it?.g === 'w' && it.k.startsWith('axe')) it.k = it.k.replace('axe', 'blade'); if (it?.w) { it.w = Array.isArray(it.w) && GDEF(it) ? it.w.filter(([k, v]) => WORD[k] && v > 0).slice(0, 3).map(([k, v]) => [k, Math.min(v, span(k, it)[1])]) : []; if (!it.w.length) delete it.w; } return it && (it.i ? ITEMS[it.i] && it.n > 0 : GDEF(it)) ? it : null; };
/* 누구로 할지는 이 파일을 읽자마자 정한다: 스킬트리의 표(TREE)가 그 직업의 것이어야 다른 파일들이 제 것을 읽는다 */
{
  const d = read(); book = { ...d, v: 2, chars: (d?.chars || []).filter(Boolean) }; fresh = !book.chars.length; seat = clamp(Math.floor(+book.at) || 0, 0, Math.max(0, book.chars.length - 1)); for (const c of book.chars) if (!CLASSES[c.cls]) c.cls = 'sword';
  if (PREVIEW) { const aid = book.chars.filter(c => !c.real); if (!aid.length) delete book.store; Object.keys(CLASSES).forEach((cls, i) => { if (aid.some(c => c.cls === cls)) return; book.chars.splice(i, 0, gift(born(cls))); if (!fresh) seat = i || seat + 1; }); }          /* 미리보기에는 도움을 받는 사람이 직업마다 하나씩 맨 앞에 있다. 새 직업이 생기면 그 사람부터 앉힌다 */
  if (!book.chars.length) book.chars.push(born()); P = book.chars[seat]; TRY = PREVIEW && !P.real; TREE = tree();
}
/** 저장을 열어 지금 하는 사람을 앉힌다 */
export function open() {
  const k = PREVIEW && !TRY ? 'store2' : 'store'; STORE = book[k] = Array.isArray(book[k]?.items) ? book[k] : { items: [], coins: 0 }; STORE.items = STORE.items.filter(sound); ready(); show(); return P;
}
/** 옛 판에서 저장했거나 망가진 데가 있어도 P 를 쓸 수 있게 다듬는다 */
function ready() { P.inv = (P.inv || []).filter(sound); P.eq ||= {}; for (const s in P.eq) if (!sound(P.eq[s])) P.eq[s] = null; if (P.eq.weapon && WEAPONS[P.eq.weapon.k].type !== mine().type) P.eq.weapon = null; P.eq.weapon ||= { g: 'w', k: mine().first, en: 0 }; if (board()) P.eq.shield ||= board(); for (const k of ['sp', 'haste', 'coins', 'exp', 'kills', 'deaths']) P[k] = +P[k] || 0; lamps(); sprout(); if (!(P.hour >= 0 && P.hour < 24)) P.hour = BORN; P.hp = P.hp > 0 ? Math.min(P.hp, maxHP()) : maxHP(); }
const write = () => { savedAt = book.t = Date.now(); book.at = seat; try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { } };
export function save(now) { if (!P || !book || !now && (!dirty || Date.now() - savedAt < 5000)) return; dirty = false; P.t = Date.now(); write(); }
/* ---- 첫 화면에서 기사를 고르고, 새로 세우고, 지운다. 고른 뒤에는 쪽을 다시 열어야 그 기사로 바뀐다(P 를 붙들고 있는 곳이 많다) */
/** 기사들: [{ lv, title 별명, arm 손에 든 무기, on 지금 앉은 기사 }] */
export function roster() { const was = [P, TRY]; try { return book.chars.map((c, i) => { P = c; TRY = PREVIEW && !c.real; if (c !== was[0]) ready(); return { lv: c.lv, cls: c.cls, title: title(), arm: c.eq.weapon.k, board: c.eq.shield?.k, on: i === seat, aid: TRY }; }); } finally { [P, TRY] = was; } }
export function sit(i) { if (!book.chars[i]) return false; seat = i; write(); return true; }
/** 새로 세울 자리가 있는지(미리보기의 도움을 받는 사람은 세지 않는다). 그 직업의 맨손인 사람을 세우고 앉힌다 */
export const room = () => book.chars.filter(c => !PREVIEW || c.real).length < MANY;
export function enlist(cls) { if (!room()) return false; const was = TRY; TRY = false; const c = born(cls); TRY = was; if (PREVIEW) c.real = 1; seat = book.chars.push(c) - 1; write(); return true; }
/** 맨 처음 온 사람이 직업을 고를 때: 아직 아무것도 하지 않은 그 사람을 고른 직업으로 다시 세운다 */
export function recast(cls) { book.chars[seat] = born(cls); write(); }
/** 이야기 속의 {직업} 을 지금 하는 사람의 것으로(tale.js) */
export const called = s => s.replaceAll('{직업}', CLS_NAME[P.cls]);
export function dismiss(i) { if (!book.chars[i]) return; book.chars.splice(i, 1); if (seat > i || seat >= book.chars.length) seat = Math.max(0, seat - 1); write(); }

/* ---- 도깨비불(table.js 의 FLAMES). P.flames 되찾은 불: 1 아직 품고 있음, 2 마을 항아리에 켜 둠, .5 미리보기에서 빌려 쓰는 것(담을 수는 있어도 되찾은 것은 아님). P.flame 무기에 담은 불 */
/** 미리보기에서는 다섯을 모두 담아 볼 수 있다. 흙과 나무는 빌려 쓰는 것이라, 먼지 대왕과 왕 허수아비를 쓰러뜨려 되찾는 것도 그대로 볼 수 있다 */
function lamps() { P.flames ||= TRY ? { fire: 2, metal: 2, water: 2 } : {}; delete P.tried; for (const k in P.flames) if (!FLAMES[k]) delete P.flames[k]; if (TRY) { for (const k in FLAMES) P.flames[k] ||= .5; P.flame ||= 'metal'; } if (!P.flames[P.flame]) P.flame = Object.keys(FLAMES).find(k => P.flames[k]) || null; }
export const flame = () => FLAMES[P?.flame] || null, owned = () => Object.keys(FLAMES).filter(k => P.flames[k]), suits = foe => !!P.flame && FLAMES[P.flame].beats === NATURE[foe.id];
/** 불 k 를 무기에 담는다 */
export function hold(k) { if (!P.flames[k] || P.flame === k) return false; P.flame = k; change(); return true; }
/** 우두머리에게서 되찾음. 처음이면 참 */
export function regain(k) { if (!k || P.flames[k] >= 1) return false; P.flames[k] = 1; P.flame ||= k; change(); save(true); return true; }
/** 품고 온 불을 마을 항아리에 켠다 */
export function kindle(k) { if (P.flames[k] !== 1) return false; P.flames[k] = 2; change(); save(true); return true; }

/** 미리보기에서만: 레벨이 모자란 채 높은 사냥터에 들어서면 그 사냥터에 맞게 올려 준다 */
export function lift(lv) { if (!TRY || P.lv >= lv) return; for (let n = P.lv + 1; n <= lv; n++) if (n % 5 === 0) P.pts++; P.lv = lv; P.exp = 0; P.hp = maxHP(); change(); save(true); }

/* ---- 능력치 */
export const GDEF = it => (it.g === 'w' ? WEAPONS : it.g === 'c' ? ACCS : ARMORS)[it.k], bless = it => it?.bl ? BLESS.mul : 1, fmt = v => String(Math.round(v * 10) / 10);
export const acc = k => ['neck', 'ring', 'ear'].reduce((v, s) => { const it = P.eq[s]; return it?.g === 'c' ? v + (ACCS[it.k][k] || 0) * bless(it) : v; }, 0), stat = k => P[k] + acc(k), setCount = id => SLOTS.filter(s => P.eq[s]?.g === 'a' && ARMORS[P.eq[s].k].set === id).length;
export const conHP = () => Math.round((stat('con') - 10) * (P.lv + 2)), maxHP = () => Math.round((30 + (P.lv - 1) * 8 + conHP() + acc('hp')) * (mine().hp || 1) * (1 + (trunk('hp') + worn('hp')) / 100));
/** 방패로 막을 확률(%): 방패에 적힌 것과, 체력 10 을 넘는 만큼(15 까지) */
export const shut = () => { const it = P.eq.shield; return board() && it ? ARMORS[it.k].blk * bless(it) + clamp(stat('con') - 10, 0, 15) : 0; };
export function armor() { let gear = 0; for (const s of SLOTS) { const it = P.eq[s]; if (it?.g === 'a') gear += (ARMORS[it.k].ac + it.en) * bless(it); else if (it?.g === 'c') gear += (ACCS[it.k].ac || 0) * bless(it); } return 10 - Math.round(gear) - Math.floor((stat('dex') - 10) / 3) - (setCount('jeo') >= 2 ? 2 : 0) - trunk('ac') - Math.round(worn('ac')); }
export const strBonus = () => Math.floor((stat('str') - 10) / 2) + acc('dmg'), dexHit = () => (stat('dex') - 10) * 2, dexCrit = () => Math.floor((stat('dex') - 10) / 2), wpnHit = it => it ? Math.round((ENCH.w.hit[Math.min(it.en, ENCH.w.hit.length - 1)] || 0) * bless(it)) : 0;
export const hitBonus = () => dexHit() + acc('hit') + wpnHit(P.eq.weapon) + (setCount('jeo') >= 4 ? 10 : 0), critRate = () => 5 + dexCrit() + acc('crit') + (setCount('jeo') >= 3 ? 3 : 0) + (flame()?.crit || 0) + trunk('crit') + leaf('crit') + worn('crit'), critMul = () => 1.5 + (acc('critdmg') + trunk('cdmg') + leaf('cdmg') + worn('cdmg')) / 100;
export function weaponRange(it) { if (!it) return [1, 2]; const en = Math.min(it.en, 8), base = WEAPONS[it.k].dmg + en, m = bless(it); return [Math.round(base * m), Math.round((base + (en >= 7 ? 2 * (en - 6) : 0)) * m)]; }
/** +9 는 +8 보다 25%, +10 은 +9 보다 35% 더 세고, 용기도 1.2배와 1.5배로 찬다 */
export const enMul = it => !it ? 1 : it.en >= 10 ? 1.25 * 1.35 : it.en >= 9 ? 1.25 : 1, spMul = it => !it ? 1 : it.en >= 10 ? 1.5 : it.en >= 9 ? 1.2 : 1;
export const regen = () => acc('regen') + 1 + Math.floor(P.lv / 5) + Math.max(0, Math.floor((stat('con') - 10) / 2)) + Math.round(worn('regen'));
export const hasted = () => P.haste > 0, quick = () => hasted() ? HASTE : 1, swift = () => 1 + (acc('aspd') + leaf('aspd') + worn('aspd')) / 100, gap = () => WEAPONS[P.eq.weapon.k].spd / 1.2 / quick() / swift(), soon = () => acc('cdr') + worn('cdr'), rest = s => Math.max(1, s.cd - soon());
/** 걷는 빠르기, 주력 스킬의 빠르기, 준 아픔에서 돌려받는 몫 */
export const pace = () => quick() * (1 + leaf('run') + worn('run') / 100), brisk = () => quick() * swift(), drain = () => leaf('drain'), feast = () => trunk('feast') + worn('feast');
/** 글로 더해지는 데미지의 곱. many 는 한 번에 맞힌 수 */
const might = (foe, many) => 1 + (worn('dmg') + (foe.boss ? worn('lord') : 0) + (isNight(P.hour) ? worn('night') : 0) + (many > 4 ? worn('crowd') : 0)) / 100;
/** 맞을 때 덜 아픈 곱, 잡아서 얻는 경험치 */
export const soften = () => (1 - Math.min(50, worn('ward')) / 100) * (1 - leaf('hard')), learned = n => Math.round(n * (1 + worn('exp') / 100));
/** 방어도가 0 아래로 내려간 만큼 아픔을 덜어 낸다 */
const soak = ac => ac < 0 ? Math.ceil(-ac / 2) + rnd(0, Math.floor(-ac / 2)) : 0;
/** 내가 때릴 때. 스킬(sure 가 0보다 크다)은 sure 만큼 더 잘 맞고, 아무리 단단해도 1은 들어간다. many 는 한 번에 맞힌 수 */
export function strike(foe, mult = 1, sure = 0, many = 1) {
  if (Math.random() * 100 >= clamp(HITF.base + foe.ac * HITF.ac + (P.lv - foe.lv) * HITF.lv + hitBonus() + sure, HITF.min, 95)) return { miss: true, n: 0 };
  const w = P.eq.weapon, crit = Math.random() * 100 < critRate(); let n = Math.round((rnd(...weaponRange(w)) + strBonus()) * enMul(w) * might(foe, many)); if (crit) n = Math.floor(n * critMul()); n = Math.max(0, n - soak(foe.ac)); if (sure || mult !== 1) n = Math.max(1, Math.floor(Math.max(1, n) * mult)); if (foe.undead && n && setCount('jeo') >= 5) n = Math.ceil(n * 1.2); const fit = suits(foe); if (fit) n = Math.ceil(n * FIT * (1 + worn('fit') / 100)); return { n, crit, fit, block: !n };
}
/** 몬스터가 나를 때릴 때. 빗나가면 0 */
export function struck(foe) { return Math.random() * 100 >= clamp(60 + armor() * 3 + (foe.lv - P.lv) * 2, 5, 95) ? 0 : Math.max(1, rnd(...foe.dmg) - soak(armor())); }
/** 승급 시험의 몬스터는 차림에 따라 세기를 고른다: 그때쯤의 방어도 ac 로 받을 아픔과 지금 받을 아픔을 견주어, 그 차이를 열에 여섯쯤 메운다(방어도 하나에 아픔이 크게 갈린다). 미리보기에서는 갑옷이 없어도 ac 인 것처럼 */
const dent = (foe, a) => { const low = a < 0 ? Math.ceil(-a / 2) : 0, more = a < 0 ? Math.floor(-a / 2) : 0; let sum = 0, n = 0; for (let d = foe.dmg[0]; d <= foe.dmg[1]; d++) for (let q = 0; q <= more; q++, n++) sum += Math.max(1, d - low - q); return sum / n; }, pain = (foe, a) => clamp(60 + a * 3 + (foe.lv - P.lv) * 2, 5, 95) * dent(foe, a);
export function mild(foe, ac) { const a = armor(), by = k => foe.dmg.map(v => Math.max(1, Math.round(v * k))); return TRY && a > ac ? { ...foe, lv: foe.lv - Math.round((a - ac) * 1.5), dmg: by(dent(foe, ac) / dent(foe, a)) } : { ...foe, dmg: by(Math.min(1.6, (pain(foe, ac) / pain(foe, a)) ** .6)) }; }
export function addSp(n) { P.sp = Math.min(COURAGE.max, P.sp + (n > 0 ? n * spMul(P.eq.weapon) * (1 + (trunk('rage') + worn('rage')) / 100) : n)); }
export function gainExp(n) {
  if (P.lv >= MAX_LV) return; P.exp += n; let up = 0; while (P.lv < MAX_LV && P.exp >= NEED(P.lv)) { P.exp -= NEED(P.lv); P.lv++; up++; if (P.lv % 5 === 0) P.pts++; } if (P.lv >= MAX_LV) P.exp = 0;
  if (up) { P.hp = maxHP(); tell.level(P.lv, Math.floor(P.lv / 5) > Math.floor((P.lv - up) / 5)); } change();
}
/** 쓰러지면 다음 레벨까지의 5%를 잃는다(승급 시험에서는 잃지 않는다: free). 잃은 만큼을 돌려준다 */
export function fall(free) { const n = free ? 0 : Math.min(P.exp, Math.floor(NEED(P.lv) * .05)); P.exp -= n; P.deaths++; P.hp = 0; change(); return n; }
/* ---- 승급 시험(table.js 의 TRIAL). P.rank 통과한 수 */
/** trialNo 다음에 볼 시험의 차례(0~3). trialOk 지금 볼 수 있는지: 미리보기에서는 늘, 모두 통과했으면 마지막 것을 다시 */
export const trialNo = () => Math.min(TRIAL.at.length - 1, P.rank || 0), trialOk = () => TRY || P.lv >= TRIAL.at[trialNo()].lv;
/** 통과했다. 새로 오른 단계를 돌려준다. 이미 모두 올랐거나 레벨이 모자라면 0 */
export function promote() { const n = P.rank || 0; if (n >= TRIAL.at.length || P.lv < TRIAL.at[n].lv && !TRY) return 0; P.rank = n + 1; if (!TRY) P.extra = (P.extra || 0) + 1; change(); save(true); return P.rank; }
export const earn = n => { P.coins += n; change(); };
export function raise(k) { if (P.pts <= 0) return; const was = maxHP(); P[k]++; P.pts--; P.hp = Math.min(maxHP(), P.hp + Math.max(0, maxHP() - was)); tell.play('tick'); change(); }

/* ---- 스킬트리(tree.js 의 TREE). P.tree 찍은 점수 { 마디: 점수 }, P.main 스스로 고른 주력(비어 있으면 가장 많이 키운 가지)
   마디의 이름: 줄기는 crit, hp …, 스킬은 rush, rope …, 가지는 '가지.자리'(m 주력, 0~2 변형, l 가지 패시브, t 핵심). 변형은 셋 가운데 하나에만 점수가 들어간다 */
const nodes = T => { const o = {}, add = (id, d) => o[id] = { id, ...d }; for (const k in T.trunk) add(k, { row: -1, max: T.trunk[k].max, of: T.trunk[k] }); for (const k in T.side) add(k, { row: -1, side: true, max: T.side[k].max, of: T.side[k] }); for (const k in T.limbs) { const l = T.limbs[k]; add(k + '.m', { limb: k, row: 0, max: 15, of: l }); l.turns.forEach((of, i) => add(k + '.' + i, { limb: k, row: 1, max: 5, of, turn: i })); add(k + '.l', { limb: k, row: 2, max: 10, of: l.leaf }); add(k + '.t', { limb: k, row: 3, max: 5, of: l.top }); } return o; }, GROVE = Object.fromEntries(Object.entries(TREES).map(([k, T]) => [k, nodes(T)])); export const NODES = GROVE[P.cls];
const sum = of => Object.entries(P.tree).reduce((n, [id, v]) => of(id) ? n + v : n, 0);
export const pt = id => P.tree[id] || 0, spent = () => sum(() => true), grown = k => sum(id => id.startsWith(k + '.')), points = () => (TRY ? TREE.all : P.lv - 1) + (P.extra || 0), left = () => points() - spent();
/** trunk 줄기 마디의 값, leaf 가지 패시브가 올려 주는 것(what)을 모두 더한 값 */
const trunk = k => pt(k) * TREE.trunk[k].per, leaf = what => { let v = 0; const L = tree().limbs; for (const k in L) { const f = L[k].leaf[what], n = f ? pt(k + '.l') : 0; if (n) v += f(n); } return v; };
/** 가지 k 에서 고른 변형의 번호. 없으면 -1 */
export const turnOf = k => [0, 1, 2].findIndex(i => pt(k + '.' + i) > 0);
/** 가장 많이 키운 가지. 주력을 하나도 안 배웠으면 null */
export const best = () => { let b = null, most = 0; for (const k in tree().limbs) { const n = pt(k + '.m') ? grown(k) : 0; if (n > most || n && n === most && k === P.main) { most = n; b = k; } } return b; };
export const main = () => P.main && pt(P.main + '.m') ? P.main : best(), title = () => { const k = best(), f = flame(); const n = k && tree().limbs[k].name; return k ? (f ? f.tag === n ? n + '덤불 ' : f.tag + ' ' + n + ' ' : n + ' ') + CLS_NAME[P.cls] : CLS_NAME[P.cls]; };          /* 가시 가지에 가시 불이면 '가시덤불 전사' */
/** 저장에서 읽은 점수를 다듬는다. 미리보기에서는 첫 가지의 주력을 배운 채 시작한다 */
function sprout() { const N = GROVE[P.cls], old = P.tree, t = P.tree = {}; for (const id in old || (TRY ? { [Object.keys(tree().limbs)[0] + '.m']: 5 } : {})) { const d = N[id], n = Math.min(d?.max || 0, Math.floor(old ? +old[id] : 5) || 0); if (n > 0 && !(d.row === 1 && turnOf(d.limb) >= 0)) t[id] = n; } if (left() < 0) P.tree = {};
  /* 미리보기에서는 새로 생긴 스킬도 하나씩 배운 채로 시작한다 */ const K = Object.keys(tree().side); if (TRY && P.hung !== K.length) { P.hung = K.length; for (const k of K) { if (pt(k)) continue; if (left() < 1) { const q = Object.keys(TREE.trunk).reverse().find(q => pt(q)); if (!q) continue; if (!--P.tree[q]) delete P.tree[q]; } P.tree[k] = 1; } } }
/** 지금 찍을 수 없는 까닭: max 다 찍음, lv 레벨 n, need 앞 마디에 n 점, sum 모두 더해 n 점, none 점수가 없음. 찍을 수 있으면 null */
export function bar(id) { const d = NODES[id]; if (pt(id) >= d.max) return { why: 'max' }; if (d.side && spent() < d.of.need) return { why: 'sum', n: d.of.need, have: spent() }; if (d.row >= 0) { const [lv, n] = TREE.rows[d.row], have = d.row === 3 ? grown(d.limb) : pt(d.limb + '.m'); if (!TRY && (P.rank || 0) < d.row) return { why: 'rank', n: lv }; if (have < n) return { why: 'need', n, have }; } return left() < 1 ? { why: 'none' } : null; }
const grow = f => { const was = title(), hp = maxHP(); f(); P.hp = clamp(P.hp + Math.max(0, maxHP() - hp), 1, maxHP()); const now = title(); change(); save(true); if (now !== was && best()) tell.title(now); return true; };
/** 마디에 점수를 하나(n 이 있으면 그만큼까지) 건다. 같은 가지의 다른 변형을 누르면 걸어 둔 점수가 그리로 옮겨 간다 */
export function learn(id, n = 1) { const d = NODES[id], o = d.row === 1 ? turnOf(d.limb) : -1; if (o >= 0 && o !== d.turn) return grow(() => { const was = d.limb + '.' + o; P.tree[id] = P.tree[was]; delete P.tree[was]; tell.play('swap'); }); if (bar(id)) { tell.play('no'); return false; } return grow(() => { for (; n > 0 && !bar(id); n--) P.tree[id] = pt(id) + 1; tell.play(pt(id) >= d.max ? 'bloom' : 'lamp'); }); }
/** 오른쪽 단추에 둘 주력을 고른다. Q E R 의 스킬이면 다음 글쇠와 자리를 바꾼다 */
export function wield(k) { if (TREE.side[k]) { const b = belt(), i = b.indexOf(k), j = (i + 1) % b.length; if (i < 0 || i === j) return false; [b[i], b[j]] = [b[j], b[i]]; tell.trade?.(i + 1, j + 1); tell.play('wear'); change(); return true; } if (!pt(k + '.m') || main() === k) return false; P.main = k; tell.play('wear'); change(); return true; }
/** 등불을 모두 거둔다. 미리보기에서는 거저 */
export const price = () => TRY ? 0 : P.lv * TREE.fee;
export function prune() { if (!spent()) return false; if (P.coins < price()) return no('엽전이 모자라요'); return grow(() => { P.coins -= price(); P.tree = {}; delete P.main; tell.play('unlamp'); }); }
/** 창을 열 때의 점수를 적어 두었다가 그대로 되돌린다 */
export const snap = () => ({ tree: JSON.stringify(P.tree), main: P.main, title: title() }), same = s => s.tree === JSON.stringify(P.tree) && s.main === P.main;
export function restore(s) { if (same(s)) return false; return grow(() => { P.tree = JSON.parse(s.tree); if (s.main) P.main = s.main; else delete P.main; tell.play('unlamp'); }); }
/** 미리보기에서만: 가지 k 를 끝까지 키우고, 남는 점수는 줄기에 고루 */
export function fill(k, turn = 0) { if (!TRY) return false; return grow(() => { P.tree = { [k + '.m']: 15, [k + '.' + turn]: 5, [k + '.l']: 10, [k + '.t']: 5, [Object.keys(TREE.side)[0]]: 3, rope: 3, gods: 5, crit: 5, cdmg: 5, hp: 2 }; delete P.main; tell.play('bloom'); }); }
/* ---- 장비에 붙는 글(table.js 의 WORDS, POOL). 이름은 가지.m 주력 +n, 가지.w 주력의 넓이(질풍은 거리), rush rope gods 곁의 스킬 +n, 나머지는 WORDS 의 것. 창고를 함께 쓰므로 다른 직업의 글도 모두 안다 */
const LIMBS = Object.keys(TREE.limbs), RUNS = { dash: 1, ram: 1 };          /* 내달리는 주력: 넓이의 글이 거리를 늘인다 */
export const WORD = (() => { const o = { ...WORDS }; for (const k in BRANCH) { const l = BRANCH[k]; o[k + '.m'] = { limb: k, level: true, say: plus(l.skill, ''), v: LEVELS }; o[k + '.w'] = { limb: k, say: plus(l.name + (RUNS[k] || k === 'disc' ? ' 거리' : ' 넓이')), v: WIDTH[+/gust|dash|pierce|fan|ram|disc/.test(k)] }; } for (const T of Object.values(TREES)) for (const k in T.side) o[k] = { level: true, say: plus(T.side[k].name, ''), v: LEVELS }; return o; })();
export const slotOf = it => it.g === 'w' ? 'weapon' : GDEF(it).slot;
/** 그 장비에 그 글이 붙을 때의 [적어도, 많아도] */
const span = (k, it) => { const v = WORD[k].v, n = clamp(GDEF(it).tier, 1, 3) - 1; return (v[slotOf(it)] || v.other || v)[n]; };
/** 그 장비에 적힌 글 [[글, 값]]. 축복받은 것은 1.2배이고, 단계를 올리는 글은 그대로 */
export const words = it => (it?.w || []).map(([k, v]) => [k, WORD[k].level ? v : Math.round(v * bless(it) * 10) / 10]);
/** 입은 장비의 글 k 를 모두 더한 값 */
export function worn(k) { let n = 0; for (const s of SLOTS) { const it = P.eq[s]; if (it?.w) for (const [q, v] of it.w) if (q === k) n += WORD[k].level ? v : v * bless(it); } return n; }
/** 갈래의 글이 있으면 그 가지. 이름 앞에 붙는다(회오리 무쇠 대검) */
export const bent = it => { const w = it?.w?.find(([k]) => WORD[k].limb); return w ? WORD[w[0]].limb : null; };
/** 장비의 격: 글이 몇 줄인지(0~3), 우두머리 무기는 4 */
export const grade = it => !it?.g ? 0 : GDEF(it).lord ? 4 : it.w?.length || 0, ink = it => { const d = it?.g && GDEF(it).lord; return d ? Object.values(FLAMES).find(f => f.boss === d).ink : LINE[grade(it)]; };
/** 장비에 글을 새긴다. who 는 떨어뜨린 것(mob 몬스터, gold 황금 몬스터, boss 우두머리) */
export function inscribe(it, who = 'mob') {
  const limb = odds(MINE) && main() || pick(LIMBS), pool = [...POOL[slotOf(it)]], w = []; let r = Math.random() * 100, n = 1; for (const v of LINES[who]) { if ((r -= v) < 0) break; n++; }
  for (n = Math.min(n, 3); n > 0 && pool.length; n--) { const k = pick(pool), id = k === 'main' ? limb + '.m' : k === 'wide' ? limb + '.w' : k === 'side' ? pick(Object.keys(TREE.side)) : k, q = WORD[id].step || 1, [a, b] = span(id, it); for (let i = pool.length; i--;) if (pool[i] === k) pool.splice(i, 1); w.push([id, Math.round(rnd(Math.round(a / q), Math.round(b / q)) * q * 10) / 10]); }
  const at = Object.keys(WORD); it.w = w.sort((a, b) => !!WORD[b[0]].level - !!WORD[a[0]].level || !!WORD[b[0]].limb - !!WORD[a[0]].limb || at.indexOf(a[0]) - at.indexOf(b[0])); return it;
}
/** 들고 있는 우두머리 무기가 주력 k 의 모양을 어떻게 바꾸는지(tree.js 의 TREE.lords). 없으면 null */
export const shape = (k, it = P.eq.weapon) => { const d = it && WEAPONS[it.k]?.type === mine().type && WEAPONS[it.k].lord; return d ? { lord: d, ...TREE.lords[d][k] } : null; };
/** 주력 스킬의 지금 값. 무기 +7 부터 한 단계씩, 글에 적힌 만큼 더 센 것으로 친다. at 을 주면 그 점수일 때의 값 */
export const extra = () => { const w = P.eq.weapon; return w ? clamp(w.en - 6, 0, 4) : 0; };
/** 장비가 그 마디를 몇 단계 올려 주는지(주력과 곁의 스킬만) */
export const boost = id => { const d = NODES[id]; return d.side ? worn(id) : d.row === 0 ? extra() + worn(id) : 0; };
/* 글 가지.w 는 질풍이면 돌진하는 거리, 날아가는 주력(검풍, 관통, 부채)이면 너비와 그 절반만큼의 거리, 나머지는 닿는 둘레를 넓힌다 */
const FLYING = { gust: 1, pierce: 1, fan: 1 };
export function force(k, at = pt(k + '.m')) { const l = TREE.limbs[k], n = at ? at + extra() + worn(k + '.m') : 0, wide = 1 + leaf('wide') + (RUNS[k] ? 0 : worn(k + '.w') / 100); return { n, mult: l.mult * (1 + l.grow * Math.max(0, n - 1)), reach: RUNS[k] ? l.reach * (1 + worn(k + '.w') / 100) : l.reach * (FLYING[k] ? 1 + (wide - 1) / 2 : wide), wide: (l.wide || 0) * wide, more: wide, beat: l.beat, back: l.back || TREE.back }; }
/** 주력이 얼마나 자랐는지: 0 주력, 1 변형, 2 가지 패시브, 3 핵심. 이펙트의 빛깔이 된다 */
export const stage = k => pt(k + '.t') ? 3 : pt(k + '.l') ? 2 : turnOf(k) >= 0 ? 1 : 0;
/** Q E R 에 놓인 스킬: 배운 차례대로 */
export function belt() { const own = Object.keys(TREE.side).filter(k => pt(k)), b = (P.belt || []).filter(k => own.includes(k)); for (const k of own) if (!b.includes(k)) b.push(k); return P.belt = b; }
/** 그 스킬의 지금 값(at 을 주면 그 점수일 때). 글에 적힌 만큼 더 자란 것으로 친다 */
export function craft(k, at = pt(k)) { const S = TREE.side[k], o = { id: k, cost: 0 }, up = n => n ? n + worn(k) : n; for (const [q, v] of Object.entries(S)) o[q] = typeof v === 'function' && q !== 'say' ? v(up(at)) : v; o.say = n => S.say(up(n)); const f = o.forms?.[P.flame]; if (f) Object.assign(o, { kind: P.flame, form: f, name: f.name, img: f.img, say: n => f.say(f, S.mult(up(n))) }); return o; }
/** 지금 쓰는 스킬: 주력, 1, 2, 3 */
export function arts() { const k = main(), l = k && TREE.limbs[k]; return [{ k: 'q', limb: k, name: l ? l.skill : '', img: k ? 'sk-' + k : null, cost: TREE.cost, cd: 0, open: !!k }, ...belt().map(k => ({ ...craft(k), open: !TREE.side[k].forms || !!flame() }))]; }

/* ---- 가방과 장비 */
export const gearImg = it => it.g === 'w' ? 'w-' + it.k : it.g === 'a' ? 'a-' + it.k : it.g === 'c' ? 'c-' + it.k : ITEMS[it.i].img, baseName = it => it.i ? ITEMS[it.i].name : GDEF(it).name, itemName = it => it.i ? ITEMS[it.i].name + (it.n > 1 ? ` ${it.n}개` : '') : (it.en ? `+${it.en} ` : '') + (it.bl ? '축복받은 ' : '') + (bent(it) && !GDEF(it).lord ? BRANCH[bent(it)].name + ' ' : '') + GDEF(it).name;
export const count = id => P.inv.find(x => x.i === id)?.n || 0, full = it => P.inv.length >= BAG && !(it?.i && count(it.i));
export function give(it) { if (full(it)) return false; const s = it.i && P.inv.find(x => x.i === it.i); if (s) s.n += it.n || 1; else P.inv.push(it.i ? { i: it.i, n: it.n || 1 } : { g: it.g, k: it.k, en: it.en || 0, ...(it.bl ? { bl: 1 } : {}), ...(it.w ? { w: it.w } : {}) }); change(); return true; }
export function take(id, n = 1) { const s = P.inv.find(x => x.i === id); if (!s || s.n < n) return false; s.n -= n; if (!s.n) P.inv.splice(P.inv.indexOf(s), 1); change(); return true; }
const no = text => { if (text) tell.log(text, 'warn'); tell.play('no'); return false; };
/** 입을 수 없는 까닭 */
const unfit = it => { const { type } = mine(), d = GDEF(it), ko = WTYPE[type]; return it.g === 'w' ? d.type === type ? '' : ko + '만 쓸 수 있어요' : it.g === 'c' ? '' : d.slot === 'shield' ? board() ? '' : josa(ko, ['과', '와']) + ' 함께 들 수 없어요' : !ANY_SLOT[d.slot] && !!d.cloth !== cloth() ? josa(CLS_NAME[P.cls], ['은', '는']) + ' 입을 수 없어요' : ''; }, wearable = it => !unfit(it);
export function wear(ix) {
  const it = P.inv[ix], why = it?.g && unfit(it); if (!it?.g) return false; if (why) return no(why); const slot = slotOf(it);
  P.inv.splice(ix, 1); if (P.eq[slot]) P.inv.push(P.eq[slot]); P.eq[slot] = it; P.hp = Math.min(P.hp, maxHP()); tell.play('wear'); change(); return true;
}
export function strip(slot) { if (!P.eq[slot] || slot === 'weapon' || slot === 'shield' && board()) return false; if (full()) return no('가방이 가득 찼어요'); P.inv.push(P.eq[slot]); P.eq[slot] = null; P.hp = Math.min(P.hp, maxHP()); tell.play('wear'); change(); return true; }
/* 정렬: 물약, 주문서, 부적, 무기, 방어구(칸 순서), 장신구. 같은 종류는 좋은 것 먼저 */
const ORDER = ['potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll'], rank = it => { if (it.i) return [0, ORDER.indexOf(it.i), 0, 0]; const d = GDEF(it); return [{ w: 1, a: 2, c: 3 }[it.g], it.g === 'w' ? 0 : SLOTS.indexOf(d.slot), -(d.tier || 0), -(it.en || 0), -grade(it)]; };
export function sort(list) { list.sort((a, b) => { const x = rank(a), y = rank(b), i = x.findIndex((v, i) => v !== y[i]); return i < 0 ? 0 : x[i] - y[i]; }); tell.play('tick'); change(); }
/* 물건의 단축키 1 2 3 4 */
export const USES = ['potion', 'haste', 'ret', 'tele', 'wscroll', 'ascroll'], keys = () => { if (P.keys?.length !== 4 || P.keys.join() === 'potion,haste,ret,tele') P.keys = ['potion', 'haste', 'tele', 'ret']; return P.keys; };
export function setKey(k, id) { const ks = keys(); if (id && !USES.includes(id)) return no(); const was = id ? ks.indexOf(id) : -1; if (was >= 0) ks[was] = ks[k] === id ? null : ks[k]; ks[k] = id; tell.play('tick'); change(); return true; }

/* ---- 강화. 안전선 위로는 [성공, 그대로, 한 단계 내려감, 깨짐] 가운데 하나 */
export function charm(it, scroll) {
  const kind = scroll === 'wscroll' ? 'w' : 'a'; if (!it?.g) return null; const rule = ENCH[kind]; if (it.g !== kind || it.en >= rule.max || !take(scroll)) return no();
  const risky = it.en >= rule.safe, chance = enchOdds(kind, it.en), r = Math.random() * 100, res = !risky || r < chance[0] ? 'ok' : r < chance[0] + chance[1] ? 'none' : r < chance[0] + chance[1] + chance[2] ? 'down' : 'break';
  return { it, risky, chance, res, done() { if (res === 'ok') it.en++; else if (res === 'down') it.en--; else if (res === 'break') { const s = SLOTS.find(s => P.eq[s] === it), i = P.inv.indexOf(it); if (s) P.eq[s] = s === 'weapon' ? { g: 'w', k: mine().first, en: 0 } : s === 'shield' ? board() : null; else if (i >= 0) P.inv.splice(i, 1); } P.hp = Math.min(P.hp, maxHP()); change(); save(true); } };
}

/* ---- 가게: 꽃분 할머니(잡화점), 쇠돌 아저씨(대장간) */
export const SHOPS = { shop: { name: '꽃분 할머니 · 잡화', list: ['potion', 'haste', 'ret', 'tele'].map(i => ({ i })) }, smith: { name: '쇠돌 아저씨 · 대장간', get list() { return [{ g: 'w', k: mine().first }, ...Object.keys(ARMORS).map(k => ({ g: 'a', k })).filter(it => GDEF(it).price && wearable(it))]; } } };
export const priceOf = it => it.i ? ITEMS[it.i].price : GDEF(it).price, sellOf = it => { if (it.i) return ITEMS[it.i].sell; const d = GDEF(it); return Math.round((it.g === 'c' ? d.tier === 1 ? 150 : 400 : ({ 1: 12, 2: 70, 3: 300 }[d.tier] || 70) * (1 + it.en * .5) * (it.g === 'w' ? 1.5 : 1)) * (d.lord ? 4 : 1 + .5 * (it.w?.length || 0))); };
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
export function claim(k) { if (!wanted(k)) return false; const b = bounty(), exp = Math.round(NEED(P.lv) * .05), coin = MONS[k].lv * 30; b.done[b.list.indexOf(k)] = 1; P.coins += coin; tell.banner('현상수배 완료!', `엽전 ${coin.toLocaleString()} · 경험치 ${exp.toLocaleString()}`); tell.play('coin'); gainExp(exp); save(true); return true; }
export function reward(k) { const b = bounty(); if (b.got || caught() < 3 || !BOUNTY.reward.includes(k)) return false; const it = inscribe({ g: 'w', k, en: 0 }, 'boss'); if (!give(it)) return no('가방이 가득 찼어요'); b.got = k; tell.got(it, 1); tell.banner(WEAPONS[k].name); tell.play('win'); change(); save(true); return true; }

/* ---- 떨어지는 것. [{ coin } 또는 { item }, rare 드문 것, tone 빛기둥의 빛깔, lord 우두머리 무기] */
/** 내 직업이 쓰는 장비 하나: 방어구 다섯 칸과 무기가 고루 나온다. only 면 방어구만 */
function gear(tier, who, only) { const fits = d => d.tier === tier && (d.slot !== 'shield' || board()) && (ANY_SLOT[d.slot] || !!d.cloth === cloth()), k = pick([...Object.keys(ARMORS).filter(k => fits(ARMORS[k])), ...(only ? [] : [''])]); return found(k ? { g: 'a', k } : { g: 'w', k: WEAPONS[P.eq.weapon.k].type + tier }, who); }
const found = (it, who) => { const item = inscribe({ ...it, en: 0, ...(odds(BLESS.rate) ? { bl: 1 } : {}) }, who); return { item, rare: 1, tone: ink(item), ...(GDEF(item).lord ? { lord: 1 } : {}) }; };
export function spoils(foe) {
  const z = ZONES.find(q => q.id === foe.zone), d = z.drop, rm = foe.rare ? RARE.drop : 1, bag = [], k = foe.boss ? 20 : foe.rare ? RARE.coin : 1, one = (i, rare) => ({ item: { i, n: 1 }, ...(rare ? { rare: 1 } : {}) }), tier = z.tier + (d.fine && odds(d.fine) ? 1 : 0);
  const n = k * (foe.night ? FIERCE.coin : 1) * (1 + worn('coin') / 100); if (k > 1 || odds(.7)) bag.push({ coin: Math.max(1, Math.round(d.coin[0] * n + Math.random() * (d.coin[1] - d.coin[0]) * n)) });
  if (foe.boss) {
    const mine = WEAPONS[P.eq.weapon.k].type, w = Object.keys(WEAPONS).find(k => WEAPONS[k].lord === foe.id && WEAPONS[k].type === mine); bag.push(gear(tier, 'boss', true)); if (d.bossWpn && odds(d.bossWpn)) bag.push(found({ g: 'w', k: mine + d.wpnTier }, 'boss'));
    if (w) { const no = P.dry ||= {}, n = (no[foe.id] || 0) + 1; if (odds(PRIZE.rate) || n >= PRIZE.sure) { no[foe.id] = 0; bag.push(found({ g: 'w', k: w }, 'boss')); } else no[foe.id] = n; }
    if (odds(ACC_DROP)) bag.push(found({ g: 'c', k: pick(Object.keys(ACCS).filter(k => !ACCS[k].boss)) }, 'boss')); for (let i = rnd(3, 5); i--;) bag.push(one(odds(1 / 3) ? 'wscroll' : 'ascroll', 1)); return bag;
  }
  if (odds(d.w * rm)) bag.push(one('wscroll', 1)); if (odds(d.a * rm)) bag.push(one('ascroll', 1)); if (odds(d.gear * (foe.rare ? 40 : 1) * (1 + worn('luck') / 100))) bag.push(gear(tier, foe.rare ? 'gold' : 'mob')); if (odds(.03)) bag.push(one('potion')); if (odds(foe.rare ? .3 : .035)) bag.push(one('haste', 1)); if (odds(.02)) bag.push(one('ret')); if (odds(.02)) bag.push(one('tele')); return bag;
}

/* ---- 견주기: 그 장비를 입으면 공격과 버티는 힘이 몇 배가 되는지. 내 레벨의 떼를 주력으로 몰아 잡는다고 보고 셈한다 */
function punch() {
  const w = P.eq.weapon, k = main(), f = k && force(k), l = k && TREE.limbs[k], [a, b] = weaponRange(w), ac = 10.7 - .8 * P.lv, hit = clamp(HITF.base + ac * HITF.ac + hitBonus() + 15, HITF.min, 95) / 100, one = ((a + b) / 2 + strBonus()) * enMul(w) * (1 + Math.min(1, critRate() / 100) * (critMul() - 1)) * (1 + (worn('dmg') + .15 * worn('lord') + .33 * worn('night') + .75 * worn('crowd') + .45 * worn('fit')) / 100), more = w && WEAPONS[w.k].lord ? 1.28 : 1;
  return hit * Math.max(1, one - soakOn(ac)) * (1 + .15 * (trunk('rage') + worn('rage')) / 100 + .02 * soon()) * (f ? f.mult / f.beat * (f.reach / l.reach) ** 1.2 * ((f.wide || 1) / (l.wide || 1)) ** .8 * brisk() * more : 1 / gap());
}
const soakOn = ac => ac < 0 ? -ac * .75 : 0;
function bear() { const lv = P.lv, hit = clamp(60 + armor() * 3, 5, 95) / 100, one = Math.max(1, 1.5 + .53 * lv - soakOn(armor())) * soften(); return maxHP() * (1 + .03 * regen() + .12 * feast()) / (hit * one * (1 - shut() / 100)); }
/** [공격, 방어] 가 얼마나 달라지는지(0.12 는 12% 좋아짐). 입을 수 없거나 이미 입은 것이면 null */
export function weigh(it) { if (!it?.g || !wearable(it)) return null; const s = slotOf(it), was = P.eq[s]; if (was === it) return null; const a = punch(), b = bear(); P.eq[s] = it; const c = punch(), d = bear(); P.eq[s] = was; return [c / a - 1, d / b - 1]; }

/** 지금 입은 것보다 나은지: 공격을 먼저, 버티는 힘은 절반만 친다 */
export const better = it => { const v = weigh(it); return !!v && (1 + v[0]) * (1 + v[1]) ** .5 > 1.02; };

/** 한꺼번에 팔 장비: 글이 n 줄인 것(1 은 글이 없는 것까지). 강화하거나 축복받은 것, 우두머리 무기, 지금 입은 것보다 나은 것은 뺀다 */
export const spare = n => P.inv.filter(it => it.g && !it.en && !it.bl && grade(it) < 4 && Math.max(1, grade(it)) === n && !better(it));
export function sellAll(list) { const got = list.reduce((n, it) => n + sellOf(it), 0); if (!list.length) return false; P.inv = P.inv.filter(it => !list.includes(it)); P.coins += got; tell.play('coin'); tell.coin(got); change(); save(true); return true; }

/* ---- 풀이 글: 칸에 커서를 올리면 뜨는 설명 */
const dim = t => `<span class="dim">${t}</span>`, blest = it => it.bl ? `<br><b class="gold">축복 · 능력치 ${BLESS.mul}배</b>` : '';
function setText(d) { const S = d.set && SETS[d.set]; if (!S) return ''; const n = setCount(d.set); return `<br><b class="blue">${S.name} (${n}/${S.n})</b>` + S.fx.map(([k, t]) => `<br><span class="${n >= k ? 'blue' : 'dim'}">${k}개: ${t}</span>`).join(''); }
/** 글 줄들. 내가 키우는 가지의 글은 밝고, 다른 가지의 글은 어둡다 */
const verses = it => words(it).map(([k, v]) => { const d = WORD[k]; return `<span class="word${d.limb ? d.limb === main() ? ' mine' : ' else' : ''}">${d.say(v)}</span>`; }).join('');
/** 글 줄은 저마다 한 줄을 차지하므로, 그 뒤에 잇는 것은 앞의 <br> 를 뺀다 */
const after = (t, it) => it.w || GDEF(it).lord ? t.replace(/^<br>/, '') : t;
/** 우두머리 무기: 지금의 주력이 어떻게 달라지는지 */
const twist = it => { const k = main(), d = k && shape(k, it); return d ? `<span class="twist">${TREE.limbs[k].skill}<br>${d.say(d).replace(' · ', '<br>')}</span>` : ''; };
export function about(it) {
  if (it.i) return `<b>${ITEMS[it.i].name}</b><br>` + { potion: `HP ${ITEMS.potion.heal} 회복`, haste: `걷기·공격 속도 +${Math.round((HASTE - 1) * 100)}% · ${ITEMS.haste.sec / 60}분`, ret: '마을로', tele: '사냥터 안 아무 곳으로', wscroll: '무기 강화 +1', ascroll: '방어구 강화 +1' }[it.i];
  const d = GDEF(it), c = ink(it), head = `<b style="color:${c || '#efe6d6'}">${itemName(it)}</b><br>`, tale = it.w ? `<span class="words" style="color:${c}">${verses(it)}</span>` : '';
  if (it.g === 'w') return head + `${WTYPE[d.type]} · ${d.lord ? MONS[d.lord].name : d.tier + '단계'}<br>데미지 ${it.bl ? weaponRange(it)[0] : d.dmg + (it.en ? '+' + Math.min(it.en, 8) : '')} · 한 대 ${d.spd}초` + (enMul(it) > 1 ? `<br>최종 데미지 +${Math.round((enMul(it) - 1) * 100)}%` : '') + (wpnHit(it) ? `<br>명중 +${wpnHit(it)}%` : '') + (spMul(it) > 1 ? `<br>용기 충전 ${spMul(it)}배` : '') + (it.en > ENCH.w.safe ? `<br>주력 스킬 +${clamp(it.en - 6, 0, 4)}` : '') + tale + twist(it) + after(blest(it) + setText(d) + '<br>' + dim(`안전 강화 +${ENCH.w.safe} · 최대 +${ENCH.w.max}`), it);
  if (it.g === 'c') { const v = k => d[k] && fmt(d[k] * bless(it)), on = [['hp', '최대 HP +'], ['str', '힘 +'], ['dex', '민첩 +'], ['con', '체력 +'], ['hit', '명중 +', '%'], ['crit', '치명타 +', '%'], ['dmg', '데미지 +'], ['regen', '회복 +'], ['ac', '방어도 '], ['aspd', '공격 속도 +', '%'], ['cdr', '스킬 대기 시간 -', '초']].filter(([k]) => v(k)).map(([k, a, b = '']) => a + v(k) + b); return head + `${SLOT_NAME[d.slot]}<br>${on.join(' · ')}${tale}${after(blest(it), it)}`; }
  return head + `${d.cloth && CLOTH_SLOT_NAME[d.slot] || SLOT_NAME[d.slot]} · ${d.tier}단계${d.cloth ? ' · 궁수·마법사용' : ''}<br>방어도 ${it.bl ? fmt((d.ac + it.en) * bless(it)) : d.ac + (it.en ? '+' + it.en : '')}${d.blk ? `<br>막기 확률 ${fmt(d.blk * bless(it))}%` : ''}${tale}` + after(blest(it) + setText(d) + '<br>' + dim(`안전 강화 +${ENCH.a.safe} · 최대 +${ENCH.a.max}`), it);
}
/** 세부 능력치: 능력치, 장비, 장신구, 세트, 물약을 모두 합친 값 */
export function detail() { const [a, b] = weaponRange(P.eq.weapon), s = strBonus(), m = enMul(P.eq.weapon), up = 1 + worn('dmg') / 100, mv = 1.2 * pace(); return [['공격 데미지', `${Math.round((a + s) * m * up)}~${Math.round((b + s) * m * up)}`], ['명중', `+${hitBonus()}%`], ['치명타 확률', `${fmt(critRate())}%`], ['치명타 데미지', `${Math.round(critMul() * 100)}%`], ['AC', armor()], ...(board() ? [['막기 확률', `${fmt(shut())}%`]] : []), ['최대 HP', maxHP()], ['HP 회복', `${regen()} / 2초`], ['공격 속도', `초당 ${(1 / gap()).toFixed(2)}회`], ['이동 속도', `+${Math.round((mv - 1) * 100)}%`], ...(drain() ? [['흡혈', `${fmt(drain() * 100)}%`]] : []), ...(feast() ? [['처치 회복', `HP ${fmt(feast())}%`]] : []), ...(soon() ? [['스킬 다시 쓰기', `-${fmt(soon())}초`]] : []), ...[['rage', '용기 회복', trunk('rage')], ['ward', '받는 데미지', 0, '-'], ['lord', '우두머리 데미지'], ['fit', '상성 데미지'], ['crowd', '다섯 마리부터'], ['night', '밤에 데미지'], ['coin', '엽전'], ['exp', '경험치'], ['luck', '장비 발견']].map(([k, ko, more = 0, sign = '+']) => [ko, worn(k) + more, sign]).filter(([, v]) => v).map(([ko, v, sign]) => [ko, `${sign}${fmt(v)}%`])]; }

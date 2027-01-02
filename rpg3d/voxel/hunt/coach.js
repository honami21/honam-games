// 첫걸음 안내: 새 기사가 처음 해 볼 일이 생길 때마다 누를 것만 잠깐 보여 준다. 말은 한두 낱말뿐이고, 해 보면 사라져 다시 나오지 않는다
// 한 번에 하나만 뜬다. 화면에 있는 단추면 그 바로 위(위쪽 단추면 아래)에, 아니면 아래 가운데에. 배운 것은 살림의 taught 에 남는다. 손가락으로 할 때는 글자판 대신 단추가 깜빡이고, 달리기는 막대가 시늉한다
const HOLD = { hit: .15, main: .4, drink: .05, roll: .1, move: 1.1, quest: 8, tree: 1.2, gear: 1.2, flame: 1.5 }, LONG = 12, REST = 16, TIMES = 4;
const KEYS = { move: ['W', 'A', 'S', 'D', 'l'], hit: ['l'], main: ['r'], tree: ['K'], gear: ['I'], flame: ['Tab'], roll: ['Space'], quest: ['l'] }, WORD = { move: '이동', hit: '공격', drink: '물약', tree: '스킬', gear: '가방', flame: '도깨비불', quest: '길 안내' };
const SPOT = { main: '[data-at="art:0"]', roll: '.rolls .key', tree: '[data-open=tree]', gear: '[data-open=inv]', flame: '.held .key', quest: '#guide .q' }, ORDER = ['drink', 'roll', 'main', 'hit', 'move', 'tree', 'gear', 'flame', 'quest'];
export class Coach {
  /** g: my(살림), Ear, touch() 손가락으로 하는가, hop 스페이스로 몸을 빼는 법의 이름, sense() 지금의 형편: { stop 숨길 때, done [이미 해 본 것], slot 물약이 든 칸, name 주력 스킬의 이름, 그리고 안내마다 지금 필요한가 } */
  constructor(g) { Object.assign(this, { g, wait: 0, beat: {}, rest: {}, seen: {}, now: null, t: 0, walked: 0, el: document.createElement('div') }); this.el.id = 'hint'; document.body.append(this.el); }
  get known() { return this.g.my.taught; }
  /** 해 보았다 */
  did(k) { if (this.known.includes(k)) return; this.known.push(k); if (this.now === k) { this.el.classList.add('did'); this.g.Ear.play('tick'); this.hide(.3); } }
  hide(late = 0) { const { now } = this; if (!now) return; this.now = null; this.mark?.classList.remove('call'); this.mark = null; clearTimeout(this.gone); this.gone = setTimeout(() => { if (!this.now) this.el.className = ''; }, late * 1000); if (!late) this.el.classList.remove('on'); }
  step(dt, me) {
    if (this.known.length >= ORDER.length && !this.now) return; if (me.speed > 1 && !me.dash) this.walked += me.speed * dt; if (this.walked > 3) this.did('move'); this.t += dt; if (this.now) this.put(); if ((this.wait -= dt) > 0) return; this.wait = .1; const s = this.g.sense();
    for (const k of s.done) if (k) this.did(k); if (s.stop) return this.hide(); for (const k of ORDER) { if (this.known.includes(k)) continue; this.beat[k] = s[k] ? (this.beat[k] || 0) + .1 : 0; this.rest[k] = Math.max(0, (this.rest[k] || 0) - .1); }
    if (this.now) { const k = this.now; this.lost = s[k] ? 0 : (this.lost || 0) + .1; if (this.lost > .8 && this.t > 1.2) this.hide(); else if (this.t > LONG) { this.rest[k] = REST; if ((this.seen[k] = (this.seen[k] || 0) + 1) >= TIMES) this.known.push(k); this.hide(); } }
    const next = ORDER.find(k => !this.known.includes(k) && this.beat[k] > HOLD[k] && !this.rest[k]); if (next && (!this.now || ORDER.indexOf(next) < ORDER.indexOf(this.now))) this.show(next, s);
  }
  show(k, s) {
    this.hide(); clearTimeout(this.gone); this.now = k; this.t = this.lost = 0; const touch = this.g.touch(), word = k === 'main' ? s.name : k === 'roll' ? this.g.hop : WORD[k], at = k === 'drink' ? `[data-at="key:${s.slot}"]` : k === 'hit' && touch ? '#fight' : SPOT[k]; this.mark = at ? document.querySelector(at) : null; this.mark?.classList.add('call');
    const cap = c => c === 'l' || c === 'r' ? `<kbd class="mouse ${c}"></kbd>` : `<kbd>${c}</kbd>`, keys = k === 'drink' ? ['1234'[s.slot]] : KEYS[k]; this.el.innerHTML = (touch ? k === 'move' ? '<span class="stick"><i></i></span>' : '' : k === 'move' ? `<span class="wasd">${keys.slice(0, 4).map(cap).join('')}</span>${cap('l')}` : keys.map(cap).join('')) + `<b>${word}</b>`; this.el.className = touch && k === 'move' ? 'thumb' : ''; this.big = [this.el.offsetWidth, this.el.offsetHeight]; this.put(); void this.el.offsetWidth; this.el.classList.add('on');
  }
  /** 자리: 단추의 위나 아래, 없으면 아래 가운데 */
  put() {
    const [w, h] = this.big, W = innerWidth, H = innerHeight; let x = W / 2, y; if (this.mark) { const r = this.mark.getBoundingClientRect(), of = q => document.querySelector(q).getBoundingClientRect(), box = this.g.touch() ? null : this.mark.closest('#dock, #menu')?.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top > H * .4 ? (box || r).top - h - (box && this.mark.closest('#dock') ? 26 : 14) : Math.max(r.bottom, of('#menu').top < H * .4 ? of('#menu').bottom : 0, of('#guide').bottom) + 12; } else if (this.el.classList.contains('thumb')) { x = W * .22; y = H - h - Math.max(96, H * .17); } else { const r = document.querySelector('#dock').getBoundingClientRect(); y = (r.height ? r.top : H) - h - 30; }
    this.el.style.transform = `translate(${Math.round(Math.min(Math.max(x - w / 2, 12), W - w - 12))}px, ${Math.round(y)}px)`;
  }
}

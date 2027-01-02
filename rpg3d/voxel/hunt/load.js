// 로딩 화면. 놀이 코드(game.js)가 오기 전, 쪽의 첫 장부터 보여야 해서 publish.py 가 이 파일을 줄여 네 쪽(html)의 #loading 바로 뒤에 박는다. 고친 뒤에는 publish.py 를 돌려야 바뀐다
// 들어갈 맵의 그림(load/, check/poster.js 로 게임 안에서 찍어 shots.py 로 줄인 것)이 큰 칸에서 작은 칸으로 또렷해지고, 불러온 만큼 다섯 도깨비불이 아래에서부터 차오른다
// 맵을 떠날 때는 지금 화면이 큰 칸으로 뭉쳤다가 다음 맵의 큰 칸으로 바뀐다(leave). 다음 쪽은 바로 그 모습에서 시작하므로 쪽이 바뀌는 틈이 보이지 않는다
// 맵을 짓는 동안에는 쪽이 멈춰 있다. 움직이는 것은 모두 브라우저가 따로 돌리는 것(투명도, 자리와 크기)으로만 한다
window.LOAD = (() => {
  const DIR = 'hunt/load/', PICS = {}, ROWS = [216, 108, 54, 27], box = document.getElementById('loading');          /* PICS 는 publish.py 가 채운다. 맵: [파일, 세로 27칸짜리 작은 그림] */
  const make = (tag, cls, to) => { const e = document.createElement(tag); if (cls) e.className = cls; to.append(e); return e; };
  /** 마을을 그냥 열면 첫 화면이라 밤의 마을 그림을 건다(main.js 의 FIRST) */
  const pick = (map, q) => map !== 'village' || /[?&](go|from|back|woke|still|hour|night)\b/.test(q) ? map : 'title';
  const shrink = (src, w, h) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); return c; };
  /** 큰 칸짜리 그림 하나와 아래위의 그늘. 맵을 떠날 때의 마지막 모습이고 들어올 때의 첫 모습이다 */
  const base = (k, to, late) => { const shot = make('div', 'shot', to), im = make('img', '', shot); im.decoding = 'sync'; im.src = PICS[k]?.[1] || ''; const dim = make('b', 'dim', to); if (late) for (const e of [im, dim]) { e.classList.add('in'); e.style.setProperty('--n', late); } return shot; };
  /** 칸을 반씩 줄여 가며 얹는다. 나중 것일수록 늦게 나타난다 */
  const pile = (list, shot) => list.forEach((e, i) => { e.classList.add('in'); e.style.setProperty('--n', i); shot.append(e); });
  const k0 = pick(document.body.dataset.map, location.search), shot = base(k0, box), fires = make('div', 'fires', box), five = ['fire', 'metal', 'wood', 'earth', 'water'].map(k => { const i = make('i', k, fires); make('u', '', make('b', '', i)); return i; }); let was = 0, gone = false; if (k0 !== 'title') shot.classList.add('near');
  const im = window.SHOT || Object.assign(new Image(), { src: DIR + PICS[k0]?.[0] }); im.decode().then(() => { if (gone || was >= 1) return; let src = im; const list = ROWS.slice(0, -1).map(h => src = shrink(src, Math.round(h * im.naturalWidth / im.naturalHeight), h)); im.className = 'full'; pile([...list.reverse(), im], shot); }).catch(() => { });
  return {
    /** 불러온 만큼(0~1). 한꺼번에 여럿이 차면 차례로 차오른다 */
    to(k) { if (k <= was) return; was = k; let n = 0; five.forEach((e, i) => { const v = Math.max(0, Math.min(1, k * 5 - i)).toFixed(3); if (e.v === v || !+v) return; e.v = v; e.style.setProperty('--d', n++); e.style.setProperty('--k', v); e.classList.toggle('lit', +v === 1); }); },
    /** 맵의 이름. 다 불러온 뒤에는 wins.js 의 title 이 같은 자리에서 이어 받는다 */
    name(ko, lv) { const p = make('p', 'place', box); p.append(ko); if (lv) make('small', '', p).textContent = lv; },
    /** 바뀐 것이 화면에 한 번 나갈 때까지 기다린다. 오래 걸리는 일을 시작하기 전에 */
    breath: () => new Promise(r => { if (document.hidden) return r(); const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }),
    done() { this.to(1); document.body.classList.add('ready'); setTimeout(() => { if (!gone) box.replaceChildren(); }, 1600); },
    /** 다른 맵으로. cv 는 지금 화면(이미 어두워져 있으면 없이) */
    leave(url, cv) { gone = true; const [, map, q] = /(\w+)\.html(.*)$/.exec(url); let src = cv; box.replaceChildren(); box.className = 'go'; if (cv) pile(ROWS.map(h => src = shrink(src, Math.round(h * cv.width / cv.height), h)), make('div', 'shot', box)); base(pick(map, q), box, cv ? 4.4 : .01); },
  };
})();

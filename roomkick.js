// 깨비샘과 쉬는 시간 · 여러 명이 하는 방 공용 (대기실 인원 표시, 방장 내보내기)
// - KROOM.dev(): 이 기기 번호. 서버에 hello 와 함께 보내면 내보낸 사람이 같은 방에 다시 못 들어와요.
// - KROOM.count(el, n, max): "3 / 20명" 표시
// - KROOM.deco(box, o): 대기실 이름표에 내보내기 X 를 붙여요. 이름표에는 data-kid="사람 id" 가 있어야 해요.
//     o = { host: 내가 방장인지, me: 내 id, kick: id => 서버에 내보내기 보내기, always: 이름을 눌러야 X 가 나오는 대신 늘 보이기 }
//   이름을 누르면 X 가 나오고, X 를 누르면 내보내요. (이름 누르기가 이미 다른 일을 하는 게임은 always 로 X 를 늘 보여요)
(() => {
  const css = document.createElement('style');
  css.textContent =
    '.kx{all:unset;box-sizing:border-box;display:inline-block;position:relative;flex:none;width:18px;height:18px;margin:0 -4px 0 6px;border-radius:50%;background:#e5484d;cursor:pointer;vertical-align:-3px;animation:kxIn .15s ease-out}' +
    '.kx::before,.kx::after{content:"";position:absolute;left:4px;top:8px;width:10px;height:2px;border-radius:1px;background:#fff;transform:rotate(45deg)}.kx::after{transform:rotate(-45deg)}' +
    '.kx:hover{background:#ff5a5f}.kx:active{transform:scale(.88)}' +
    '[data-kid].kopen{cursor:pointer}' +
    '.kcount{text-align:center;font-size:14px;opacity:.75;margin:2px 0 0;letter-spacing:.02em}.kcount b{font-family:Fredoka,sans-serif;font-weight:700}' +
    '@keyframes kxIn{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}' +
    '@media (max-width:760px),(max-height:500px){.kx{width:16px;height:16px;vertical-align:-3px}.kx::before,.kx::after{left:3px;top:7px}.kcount{font-size:12px}}';
  document.head.appendChild(css);

  const store = () => { try { let d = localStorage.getItem('kroom-dev'); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem('kroom-dev', d); } return d; } catch (e) { return ''; } };
  const S = new WeakMap();   // 이름표 칸마다: 지금 X 가 열린 사람, 설정

  function bind(box) {
    if (S.has(box)) return S.get(box);
    const st = { open: '', o: {} };
    S.set(box, st);
    box.addEventListener('click', e => {        // 이름표 자체의 클릭보다 먼저 받아요
      const o = st.o; if (!o.host) return;
      const x = e.target.closest('.kx');
      if (x) { e.preventDefault(); e.stopPropagation(); const id = x.parentElement.dataset.kid; st.open = ''; if (id && o.kick) o.kick(id); return; }
      if (o.always) return;
      const c = e.target.closest('[data-kid]');
      if (!c || !box.contains(c) || c.dataset.kid === o.me) { if (st.open) { st.open = ''; put(box); } return; }
      st.open = st.open === c.dataset.kid ? '' : c.dataset.kid; put(box);
    }, true);
    return st;
  }
  function put(box) {
    const st = S.get(box), o = st.o;
    for (const c of box.querySelectorAll('[data-kid]')) {
      const id = c.dataset.kid, show = !!o.host && id !== o.me && (o.always || id === st.open);
      let x = c.querySelector(':scope > .kx');
      if (!o.host || id === o.me) c.classList.remove('kopen'); else c.classList.add('kopen');
      if (show && !x) { x = document.createElement('span'); x.className = 'kx'; x.setAttribute('role', 'button'); x.title = '내보내기'; x.setAttribute('aria-label', '내보내기'); c.appendChild(x); }
      else if (!show && x) x.remove();
    }
  }

  window.KROOM = {
    dev: store,
    count(el, n, max) { if (el) el.innerHTML = '<b>' + n + '</b> / ' + max + '명'; },
    deco(box, o) {
      if (!box) return;
      const st = bind(box); st.o = o || {};
      if (st.open && ![...box.querySelectorAll('[data-kid]')].some(c => c.dataset.kid === st.open)) st.open = '';
      put(box);
    },
    // 서버가 보내는 까닭(err why)에 맞는 글
    msg: { kicked: '방장이 방에서 내보냈어요', banned: '이 방에는 다시 들어갈 수 없어요' }
  };
})();

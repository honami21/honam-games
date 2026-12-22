// 깨비샘과 쉬는 시간 · 방 게임 공용 (게임 중 화면 맨 위 왼쪽에 방 번호 표시)
// 튕긴 친구가 방 번호를 물어보고 다시 들어올 수 있게, 게임하는 동안 늘 보여요. (대기실에는 큰 글씨가 따로 있어요)
// - KCODE(() => 지금 보일 방 번호, 안 보일 때는 ''): 위쪽 단추 줄(.topbar)에 붙고, 색은 그 게임의 단추를 따라가요.
(() => {
  const css = document.createElement('style');
  css.textContent =
    '.kcode{box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;margin:0 auto 0 8px;padding:0 13px;border-radius:20px;font-size:15px;line-height:1;white-space:nowrap;pointer-events:none;user-select:none;-webkit-user-select:none}' +
    '.kcode:first-child,.kcode.first,.left>.kcode{margin-left:0}.kcode.off{display:none}' +
    '.kcode b{font-family:Fredoka,"Do Hyeon",sans-serif;font-weight:600;font-size:18px;letter-spacing:1.5px;margin-right:-1.5px}' +
    '@media (max-width:760px),(max-height:520px){.kcode{font-size:13px;padding:0 9px;gap:5px;margin-left:6px}.kcode b{font-size:15px;letter-spacing:1px;margin-right:-1px}.kcode i{display:none}}';
  document.head.appendChild(css);

  window.KCODE = get => {
    const bar = document.querySelector('.topbar'), like = document.getElementById('fs-btn');
    if (!bar || !like) return;
    const el = document.createElement('span'); el.className = 'kcode off';
    el.innerHTML = '<span>방<i style="font-style:normal"> 번호</i></span><b></b>';
    const num = el.querySelector('b'), left = bar.querySelector(':scope > .left');
    if (left) left.appendChild(el); else bar.insertBefore(el, bar.querySelector(':scope > .right'));
    const cs = getComputedStyle(like);
    el.style.background = cs.backgroundColor; el.style.color = cs.color; el.style.fontFamily = cs.fontFamily;
    el.style.border = cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor;
    let was = '', edge = 0;
    const tick = () => {
      let c = ''; try { c = String(get() || ''); } catch (e) {}
      if (c) el.classList.toggle('first', ![...el.parentElement.children].some(x => x !== el && !x.classList.contains('right') && x.offsetWidth));   // 앞에 보이는 단추가 없으면 맨 왼쪽에 붙임
      if (c !== was) { was = c; num.textContent = c; el.classList.toggle('off', !c); }
      const r = c ? Math.ceil(el.getBoundingClientRect().right) : 0;      // 가운데 표시가 겹치지 않게 비켜 갈 수 있도록: html.kcode-on, --kcode-r(방 번호 오른쪽 끝)
      if (r !== edge) { edge = r; const h = document.documentElement; h.classList.toggle('kcode-on', !!c); h.style.setProperty('--kcode-r', r + 'px'); }
    };
    setInterval(tick, 400); tick();
  };
})();

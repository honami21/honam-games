// 모든 창이 화면 안에 다 들어오는지 여러 화면 크기에서 재 본다: node windows.js <저장소> [그림 폴더] [찍을 것=shop-up@1366x650,help@844x390]
//  진짜 글꼴로 재려면 FONTS=<DoHyeon.ttf, Fredoka.ttf 가 있는 폴더>. 잘리는 창이 있으면 끝값 1. 3D는 그리지 않아서 약 20초
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, want = ''] = process.argv.slice(2), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.jpg': 'image/jpeg' };
const PC = ['1920x950', '1536x730', '1366x768', '1366x650', '1366x600', '1280x580', '1280x540'], TAB = ['1180x820', '820x1180', '1024x600', '1133x744'], PH = ['932x430', '844x390', '800x360', '740x340', '667x375', '568x320', '430x932', '390x844', '390x664', '360x640', '320x568'];
(async () => {
  const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), F = process.env.FONTS; let bad = 0; const shots = want.split(',').filter(Boolean);
  const face = (n, f, w) => "@font-face{font-family:'" + n + "';font-weight:" + w + ";src:url(https://fonts.gstatic.com/" + f + ")}";
  await Promise.all([[PC, false], [TAB, true], [PH, true]].map(async ([sizes, touch]) => {
    const pg = await (await br.newContext({ viewport: { width: 1000, height: 700 }, hasTouch: touch, isMobile: touch })).newPage(); pg.on('pageerror', e => { console.log('ERR', e.message); bad++; });
    await pg.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (F && /fonts\.googleapis/.test(u)) return r.fulfill({ contentType: 'text/css', body: face('Do Hyeon', 'DoHyeon.ttf', 400) + face('Fredoka', 'Fredoka.ttf', '300 700') }); if (F && /fonts\.gstatic/.test(u)) return r.fulfill({ contentType: 'font/ttf', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(F, path.basename(u))) }); return r.abort(); });
    await pg.goto('http://localhost:' + srv.address().port + '/defense/?debug&preview', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.__td, null, { timeout: 50000 });
    await pg.evaluate(async () => {
      const R = __td.renderer, draw = R.render; R.render = (...a) => { if (window.__draw) draw.apply(R, a); }; const $ = i => document.getElementById(i), hide = () => document.querySelectorAll('.screen,.modal').forEach(e => e.classList.add('hidden')), show = i => { hide(); $(i).classList.remove('hidden'); };
      const rows = n => Array.from({ length: n }, (_, i) => '<div class="rrow"><span class="no">' + (i + 1) + '</span><span class="nm">하나<small>어느초등학교</small></span><span class="sc">1234<small>12웨이브</small></span></div>').join('');
      const res = (k, rank, end) => { show('resultModal'); $('resTitle').textContent = k === 'clear' ? '기지를 지켰어요' : '기지가 무너졌어요'; $('resTitle').className = k === 'clear' ? 'win' : 'lose'; $('resStars').classList.toggle('hidden', k !== 'clear'); $('resStars').innerHTML = '<svg viewBox="0 0 24 24" class="on"><path d="M12 2l3 7 7 .6-5.300 4.700 1.600 7.200L12 17.600 5.700 21.500l1.600-7.200L2 9.600 9 9z"/></svg>'.repeat(3); $('resBody').innerHTML = '어려움 · 4명<br>남은 기지 체력 <b>20</b> / 20'; $('resParts').innerHTML = '<i class="pi"></i>부품<b>+15</b><span style="color:#9fb6d6">보유 10014</span>'; $('resRank').classList.toggle('hidden', !rank); $('resEndless').classList.toggle('hidden', !end); $('rkMsg').textContent = ''; };
      window.__W = {
        start: () => { hide(); $('startScreen').classList.remove('hidden'); $('startMsg').textContent = ''; }, 'start-msg': () => { hide(); $('startScreen').classList.remove('hidden'); $('startMsg').textContent = '그런 방이 없어요. 코드를 다시 확인해 주세요'; },
        solo: () => { hide(); $('soloBtn').click(); }, room: () => { hide(); $('soloBtn').click(); $('lobby').classList.remove('solo'); for (const i of ['codeRow', 'kCount', 'chips']) $(i).classList.remove('hidden'); $('codeTxt').textContent = '4821'; $('kCount').innerHTML = '<b>4</b> / 4명'; $('chips').innerHTML = ['하나둘셋넷다섯여', '두리', '세나', '네오네오'].map((n, i) => '<span class="chip' + (i ? '' : ' host') + '"><i style="background:#6fe3ff"></i>' + n + (i ? '' : ' · 방장') + '</span>').join(''); $('lobbyHint').textContent = '쉬움을 깨면 보통과 다음 맵이 열려요'; },
        set: () => show('setModal'), help: () => { hide(); $('helpBtn').click(); }, rank: () => { show('rankModal'); $('rankList').innerHTML = rows(20); },
        ...Object.fromEntries(['up', 'new', 'res', 'skin'].map(t => ['shop-' + t, () => { hide(); $('shopBtn').click(); document.querySelector('#shopTabs [data-t=' + t + ']').click(); }])),
        'shop-draw': () => { __W['shop-skin'](); $('pullBtn').click(); },
        clear: () => res('clear', true, true), 'clear-friend': () => res('clear', true, false), lost: () => res('lost', true, false), 'clear-preview': () => res('clear', false, true)
      };
      window.__M = () => { const m = [...document.querySelectorAll('.screen,.modal')].filter(e => !e.classList.contains('hidden')).pop(), c = m.querySelector('.card').getBoundingClientRect(), H = innerHeight, W = innerWidth, clip = [...m.querySelectorAll('button')].filter(b => b.offsetParent && b.scrollWidth > b.clientWidth + 1).map(b => b.id || b.textContent.slice(0, 8)); const list = m.querySelector('#shopList,#rankList'); return { t: Math.round(c.top), b: Math.round(H - c.bottom), l: Math.round(c.left), r: Math.round(W - c.right), h: Math.round(c.height), scroll: m.scrollHeight - m.clientHeight, list: list ? list.clientHeight : 0, clip }; };
      await document.fonts.ready;
    });
    for (const s of sizes) {
      const [w, h] = s.split('x').map(Number); await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(60); const line = [];
      for (const k of await pg.evaluate(() => Object.keys(__W))) { const m = await pg.evaluate(async k => { __W[k](); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __M(); }, k); const cut = m.t < 0 || m.b < 0 || m.l < 0 || m.r < 0 || m.scroll > 0; if (cut) bad++; line.push((cut ? '!!' : '') + k + ' ' + m.t + '/' + m.b + (m.list ? ' 목록' + m.list : '') + (m.clip.length ? ' 글자잘림:' + m.clip.join('·') : '')); if (out && shots.includes(k + '@' + s)) { await pg.evaluate(() => { window.__draw = 1; }); await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(out, 'win-' + k + '-' + s + '.png') }); await pg.evaluate(() => { window.__draw = 0; }); } }
      console.log(s + (touch ? ' 터치' : '') + ' | ' + line.join(' | '));
    }
  })); console.log(bad ? '잘리는 창 ' + bad + '개' : '모두 화면 안에 들어옴'); if (bad) process.exitCode = 1; await br.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });

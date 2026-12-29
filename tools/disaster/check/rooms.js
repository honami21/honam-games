// 방 검사: 진짜 서버 코드(disaster-server)를 내 컴퓨터에서 돌리고, 방장과 친구 화면을 이어 맵 고르기와 판 넘기기를 본다.
// 쓰는 법: node rooms.js draw [경기 수]              고른 맵마다 5판·10판 경기를 많이 뽑아 고른 맵만, 고르게 나오는지 (화면 없이 빠르게)
//          node rooms.js buttons                    맵 스위치를 차례로 눌러 방장과 친구 화면이 맞는지. 대기실 사진도 찍는다
//          node rooms.js play <맵> <판 수>           예) play island,city 5   한 경기를 끝까지 (시간은 짧게 줄인다)
//          node rooms.js swing                      아마존에서 방장이 원숭이와 덩굴을 탈 때 친구 화면에도 보이는지
//          node rooms.js solo <맵>                   혼자 하기에서 나오는 맵
//          node rooms.js old                        새로고침하지 않은 예전 화면: 방에 못 들어오고 안내가 나오는지, 새 화면은 저절로 새로고침하고 이어서 들어가는지
//   SERVER_JS=<파일> 다른 서버 코드, OLD=<주소> old 에서 예전 화면으로 열 주소
const { open, sleep, OUT, BASE, fs, path } = require('./lib'), os = require('os'), { pathToFileURL } = require('url');
let WS; try { WS = require('ws'); } catch (e) { WS = require(path.join(process.env.CHECK_HOME || path.join(os.homedir(), '.cache', 'disaster-check'), 'node_modules', 'ws')); }
const SRC = process.env.SERVER_JS || path.join(__dirname, '../../../disaster-server/src/index.js'), [what = 'draw', a1, a2] = process.argv.slice(2);
const VER = +(/const VER = (\d+)/.exec(fs.readFileSync(SRC, 'utf8')) || [0, 0])[1];
const ALL = ['island', 'city', 'mars', 'school', 'amazon'], KO = { amazon: '아마존', island: '섬', city: '도시', mars: '화성', school: '교실', mix: '전체' }, ko = v => v.split(',').map(k => KO[k] || k).join('+');
async function room(fast) {                       // 서버 코드 불러오기. fast: 한 판을 몇 초로
  let s = fs.readFileSync(SRC, 'utf8'); const cut = (re, to) => { if (!re.test(s)) throw new Error('서버 코드에서 못 찾음: ' + re); s = s.replace(re, to); };
  if (fast) { cut(/const LOOK_SEC = \d+/, 'const LOOK_SEC = 1.5'); cut(/const END_SEC = \d+/, 'const END_SEC = 1'); cut(/const FINAL_SEC = \d+/, 'const FINAL_SEC = 2'); cut(/const warnSec = .*/, 'const warnSec = () => 1;'); cut(/const disSec = .*/, 'const disSec = () => 2;'); }
  const f = path.join(os.tmpdir(), 'rooms-' + process.pid + '.mjs'); fs.writeFileSync(f, s); const M = await import(pathToFileURL(f)); fs.unlinkSync(f); return M.DisasterRoom;
}
async function serve(fast) {
  const Room = await room(fast), rooms = new Map(), wss = new WS.WebSocketServer({ port: 0, host: 'localhost' }); await new Promise(r => wss.on('listening', r));
  wss.on('connection', (sock, req) => {
    const code = req.url.split('/').pop(); if (!rooms.has(code)) { const r = new Room(); r.code = code; rooms.set(code, r); }
    const r = rooms.get(code), w = { send: s => sock.send(s), close: (c, why) => sock.close(c, why) };
    sock.on('message', d => { try { r.onMsg(w, d.toString()); } catch (e) { console.log('서버 오류', e); process.exitCode = 1; } }); sock.on('close', () => r.onClose(w));
  });
  return { url: 'ws://localhost:' + wss.address().port, rooms };
}
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  틀림:', msg); } return ok; };
const tap = (page, sel) => page.evaluate(sel => document.querySelector(sel).click(), sel);
const lit = page => page.evaluate(() => { const L = [...document.querySelectorAll('#lobbyMap button.on')].map(b => b.dataset.m), all = L.includes('mix'); return all && L.length === 6 ? 'mix' : all || L.length === 5 ? '짝이 안 맞음 ' + L : L.join(','); });     // 전체는 셋과 함께 켜져야 한다
const state = page => page.evaluate(() => { const { S, MAP } = window.__dz; return { mode: S.mode, map: S.room && S.room.map, rmap: S.room && S.room.rmap, phase: S.room && S.room.phase, mr: S.room && S.room.mr, shown: MAP }; });
async function pair(srv, map) {                   // 방장과 친구를 한 방에
  const q = 'newbody&lo&server=' + encodeURIComponent(srv.url) + (map ? '&map=' + map : ''), W = { width: +(process.env.W || 1280), height: +(process.env.H || 720) };
  const [h, g] = await Promise.all([open({ query: q, ...W }), open({ query: q.replace(/&map=.*/, ''), ...W })]);
  await h.page.evaluate(() => { document.getElementById('nameInput').value = '방장'; document.getElementById('createBtn').click(); }); await h.page.waitForFunction(() => window.__dz.S.mode === 'lobby', { timeout: 20000 });
  const code = await h.page.evaluate(() => window.__dz.S.code);
  await g.page.evaluate(c => { document.getElementById('nameInput').value = '친구'; document.getElementById('codeInput').value = c; document.getElementById('joinBtn').click(); }, code); await g.page.waitForFunction(() => window.__dz.S.mode === 'lobby', { timeout: 20000 });
  return { h, g, code, room: srv.rooms.get(code), end: () => Promise.all([h.browser.close(), g.browser.close()]) };
}
const errs = async (...L) => {                    // 오류가 없는지. 저장소를 다 받지 않은 폴더에서는 사이트 공용 파일이 없을 수 있어, 못 찾은 파일은 게임 폴더 것만 본다
  for (const [who, o] of L) {
    for (const l of o.logs.filter(l => /pageerror|\[error\]/.test(l) && !/fonts\.g|favicon|ERR_|status of 404|Manifest fetch/.test(l))) check(false, who + ' ' + l.slice(0, 200));
    for (const u of await o.page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).map(r => r.name))) if (/\/disaster\//.test(u)) check(false, who + ' 못 찾은 파일 ' + u); else (errs.out = errs.out || new Set()).add(new URL(u).pathname);
  }
  if (errs.out && process.env.V) console.log('  게임 폴더 밖에서 못 찾은 파일', [...errs.out].join(' '));
};

const RUN = {
  async draw() {
    const Room = await room(false), N = +(a1 || 4000);
    for (const [ask, want] of [['island', 'island'], ['city', 'city'], ['school', 'school'], ['island,city', 'island,city'], ['school,city', 'city,school'], ['mars,island', 'island,mars'], ['city,mars,island', 'island,city,mars'], ['mix', 'mix'], ['school,city,mars,island', 'island,city,mars,school'], ['amazon', 'amazon'], ['amazon,island', 'island,amazon'], ['amazon,school,city,mars,island', 'mix'], ['island,island', 'island'], ['island,<b>', 'island'], ['바다', 'island'], ['', 'island']]) {
      const r = new Room(), ws = { send() {}, close() {} }; r.loop = () => {}; r.onMsg(ws, JSON.stringify({ t: 'hello', create: true, name: '가', map: ask, v: VER, rounds: 5 }));
      check(r.map === want, '만들 때 ' + ask + ' → ' + r.map); const pool = want === 'mix' ? ALL : want.split(','), out = [];
      for (const rounds of [5, 10]) {
        const n = {}, first = {}; let same = 0, all = 0, turns = 0;
        for (let k = 0; k < N; k++) { const seen = new Set(); let prev = ''; for (let i = 1; i <= rounds; i++) { r.start(i === 1); const m = r.rmap; if (!pool.includes(m)) { check(false, ask + ' 인데 ' + m); return; } n[m] = (n[m] || 0) + 1; if (i === 1) first[m] = (first[m] || 0) + 1; else { turns++; if (m === prev) same++; } prev = m; seen.add(m); } if (seen.size === pool.length) all++; }
        const pc = (x, t) => Math.round(x / t * 100) + '%'; out.push(rounds + '판: ' + pool.map(m => KO[m] + ' ' + pc(n[m] || 0, N * rounds)).join(' ') + ', 첫 판 ' + pool.map(m => pc(first[m] || 0, N)).join(' ') + ', 앞 판과 같은 맵 ' + pc(same, turns) + ', 고른 맵이 다 나온 경기 ' + pc(all, N));
        if (pool.length > 1) for (const m of pool) check(Math.abs((n[m] || 0) / N / rounds - 1 / pool.length) < 0.03, ask + ' ' + m + ' 가 치우침');
      }
      console.log(ko(ask || '(빈 값)').padEnd(10), '|', out.join(' | '));
    }
    // 판 번호가 예전인 화면은 방에 들이지 않는다: 번호를 보내는 화면에는 'old', 번호를 모르는 화면에는 새로고침하라는 빈 대기실
    for (const [hello, want] of [[{ v: VER }, 'welcome,room'], [{ v: VER + 1 }, 'welcome,room'], [{ v: VER - 1 }, 'err:old,close4001'], [{ maps: 4 }, 'welcome,room:새로고침 해 주세요,close4001'], [{}, 'welcome,room:새로고침 해 주세요,close4001']]) {
      const r = new Room(), got = [], n0 = r.players.size; r.loop = () => {}; r.onMsg({ send: s => { const m = JSON.parse(s); got.push(m.t + (m.why ? ':' + m.why : m.t === 'room' && m.code ? ':' + m.code : '')); }, close: c => got.push('close' + c) }, JSON.stringify({ t: 'hello', create: true, name: '가', map: 'mix', ...hello }));
      const inRoom = r.players.size - n0; check(String(got) === want && inRoom === (/^welcome,room$/.test(want) ? 1 : 0), JSON.stringify(hello) + ' → ' + got + ' 방 안 ' + inRoom); console.log('판 번호', JSON.stringify(hello).padEnd(12), '→', String(got), '| 방 안', inRoom);
    }
    // 방장이 아닌 사람, 경기 중, 모르는 값은 못 바꾼다
    const r = new Room(), A = { send() {}, close() {} }, B = { send() {}, close() {} }; r.loop = () => {}; const say = (w, o) => r.onMsg(w, JSON.stringify(o));
    say(A, { t: 'hello', create: true, name: '가', map: 'mix', v: VER }); say(B, { t: 'hello', name: '나', v: VER });
    say(B, { t: 'map', m: 'island,city', n: 4 }); check(r.map === 'mix', '방장이 아닌데 바뀜'); say(A, { t: 'map', m: '바다', n: 4 }); check(r.map === 'mix', '모르는 맵으로 바뀜'); say(A, { t: 'map', m: 'city,island', n: 4 }); check(r.map === 'island,city', '방장이 바꿨는데 ' + r.map);
    say(A, { t: 'start' }); say(A, { t: 'map', m: 'mars', n: 4 }); check(r.map === 'island,city', '경기 중에 바뀜');
  },
  async buttons() {
    const P = await pair(await serve(false), 'mix'), { h, g } = P;
    const same = async (want, face, why) => { await sleep(350); const a = await lit(h.page), b = await lit(g.page), s = await state(h.page), t = await state(g.page); console.log(why.padEnd(18), '방장', ko(a).padEnd(6), '친구', ko(b).padEnd(6), '서버', ko(P.room.map).padEnd(6), '배경', KO[s.shown], KO[t.shown]); check(a === want && b === want && P.room.map === want, why + ': ' + want + ' 이어야 함'); check(s.shown === face && t.shown === face, why + ': 배경이 ' + s.shown + '/' + t.shown); };
    const press = async m => tap(h.page, '#lobbyMap [data-m=' + m + ']'), shot = async (n) => { await sleep(700); await h.page.screenshot({ path: path.join(OUT, 'room_' + n + (process.env.PHONE ? '_' + process.env.PHONE : '') + '.png') }); };
    const start = () => h.page.evaluate(() => [document.getElementById('startBtn').disabled, document.getElementById('lobbyHint').textContent].join(' '));
    await same('mix', 'island', '처음(전체)'); await shot('all');
    await press('mars'); await same('island,city,school,amazon', 'island', '화성 끔'); await press('school'); await same('island,city,amazon', 'island', '교실 끔'); await press('amazon'); await same('island,city', 'island', '아마존도 끔'); await shot('two'); await g.page.screenshot({ path: path.join(OUT, 'room_guest.png') });
    await press('island'); await same('city', 'city', '섬 끔'); await press('school'); await same('city,school', 'city', '교실 켬'); await press('amazon'); await same('city,school,amazon', 'city', '아마존 켬'); await press('mars'); await press('island'); await same('mix', 'island', '화성, 섬도 켬(다섯 다)');
    await press('mix'); await sleep(350); console.log('전체를 끔          방장', (await lit(h.page)) || '모두 꺼짐', '친구', ko(await lit(g.page)), '시작 막힘', await start()); check(await lit(h.page) === '' && /^true 맵을/.test(await start()), '모두 껐는데 시작할 수 있음'); check(P.room.map === 'mix' && await lit(g.page) === 'mix', '모두 껐을 때 서버가 바뀜'); await shot('none');
    await tap(h.page, '#startBtn'); await sleep(300); check(P.room.phase === 'lobby', '맵 없이 시작됨');
    await press('school'); await same('school', 'school', '교실만 켬'); check(/^false 시작하면/.test(await start()), '맵을 켰는데 시작이 막힘'); await shot('school'); await press('school'); await press('school'); await same('school', 'school', '교실을 껐다 켬'); await press('mix'); await same('mix', 'island', '전체를 켬');
    await h.page.evaluate(() => { for (const m of ['city', 'mars', 'city', 'mars', 'city']) document.querySelector('#lobbyMap [data-m=' + m + ']').click(); }); await same('island,mars,school,amazon', 'island', '빠르게 다섯 번');
    await tap(g.page, '#lobbyMap [data-m=city]'); await same('island,mars,school,amazon', 'island', '친구가 누름');
    check(await h.page.evaluate(() => localStorage.getItem('disaster-map')) === 'island,mars,school,amazon', '고른 맵이 저장되지 않음');
    await h.page.evaluate(() => { document.getElementById('setLeave').click(); }); await sleep(600); check((await state(h.page)).mode === 'menu', '나가지 못함');
    await g.page.waitForFunction(() => !document.querySelector('#lobbyMap button').disabled, { timeout: 40000 }).catch(() => {}); await tap(g.page, '#lobbyMap [data-m=city]'); await sleep(400);
    console.log('방장이 나간 뒤 친구가 도시를 누름 → 서버', ko(P.room.map), '친구', ko(await lit(g.page))); check(P.room.map === 'mix', '새 방장이 마지막 맵을 넣으면 전체여야 함');
    await h.page.evaluate(() => { document.getElementById('createBtn').click(); }); await h.page.waitForFunction(() => window.__dz.S.mode === 'lobby', { timeout: 20000 }); await sleep(400);
    const again = await lit(h.page), s2 = await state(h.page); console.log('방장이 새 방을 만듦 → 켜진 단추', ko(again), '배경', KO[s2.shown]); check(again === 'island,mars,school,amazon' && s2.map === 'island,mars,school,amazon', '새 방이 마지막에 고른 맵으로 열리지 않음');
    await errs(['방장', h], ['친구', g]); await P.end();
  },
  async swing() {                                 // 아마존: 방장이 원숭이·덩굴을 탈 때 친구 화면에도 보이는지
    const srv = await serve(false), P = await pair(srv, 'amazon'), { h, g } = P; await tap(h.page, '#startBtn'); await sleep(2500);
    for (const o of [h, g]) await o.page.waitForFunction(() => window.__dz.NM.amazon && window.__dz.S.mode === 'play', { timeout: 20000 });
    for (const [k, a] of [['banana', 17], ['vine', 16]]) {
      const r = await h.page.evaluate(k => { const D = window.__dz, b = D.nearDeck(1); if (!b) return false; D.giveItem(k); D.startSwing(b, k === 'banana'); return true; }, k); check(r, k + ': 옮겨 갈 나무가 없음');
      const L = []; for (let i = 0; i < 14; i++) { L.push(await g.page.evaluate(() => { const o = [...window.__dz.others.values()][0]; return [o.a, +o.x.toFixed(1), +o.y.toFixed(1), +o.z.toFixed(1)]; })); if (i === 6) await g.page.screenshot({ path: path.join(OUT, 'room_swing_' + k + '.png') }); await sleep(120); }
      await sleep(1500); const A = await h.page.evaluate(() => { const m = window.__dz.me; return [m.x, m.y, m.z].map(v => +v.toFixed(1)); }), B = await g.page.evaluate(() => { const o = [...window.__dz.others.values()][0]; return [o.x, o.y, o.z].map(v => +v.toFixed(1)); });
      console.log(k, '친구가 본 동작', [...new Set(L.map(v => v[0]))].join(','), '도착 방장', A.join(' '), '친구가 본 자리', B.join(' ')); check(L.some(v => v[0] === a), k + ': 친구 화면에 동작이 안 보임'); check(Math.hypot(...A.map((v, i) => v - B[i])) < 0.6, k + ': 도착 자리가 다름');
    }
    await errs(['방장', h], ['친구', g]); await P.end();
  },
  async play() {
    const srv = await serve(true), P = await pair(srv, 'mix'), { h, g } = P, want = a1 || 'island,city', N = +(a2 || 5), pool = want === 'mix' ? ALL : want.split(',');
    for (const m of ALL) if (!pool.includes(m)) { await tap(h.page, '#lobbyMap [data-m=' + m + ']'); await sleep(60); } await tap(h.page, '#lobbyRounds [data-n="' + N + '"]'); await sleep(500);
    check(P.room.map === want && P.room.rounds === N, '서버 ' + P.room.map + ' ' + P.room.rounds); const seen = [], t0 = Date.now(); await tap(h.page, '#startBtn');
    while (Date.now() - t0 < 100000) {
      await sleep(250); if (P.room.phase === 'final') break; if (P.room.phase !== 'warn' && P.room.phase !== 'dis' || seen[P.room.mr - 1]) continue;
      const mr = P.room.mr, r = P.room.rmap, a = await state(h.page), b = await state(g.page); if (P.room.mr !== mr) continue; seen[mr - 1] = r;
      check(pool.includes(r), mr + '판에 ' + r); check(a.shown === r && b.shown === r && a.mode === 'play' && b.mode === 'play', mr + '판 서버 ' + r + ' 방장 ' + a.shown + ' 친구 ' + b.shown);
    }
    check(P.room.phase === 'final', '끝나지 않음'); check(seen.filter(Boolean).length === N, seen.length + '판만 봄'); await sleep(2800); const s = await state(h.page), l = await lit(h.page); check(s.mode === 'lobby' && l === want, '끝난 뒤 대기실 ' + s.mode + ' ' + l);
    console.log(ko(want), N + '판:', seen.map(m => KO[m]).join(' '), '| 끝난 뒤 대기실에 켜진 단추', ko(l)); await errs(['방장', h], ['친구', g]); await P.end();
  },
  async old() {
    const srv = await serve(false), q = 'newbody&lo&server=' + encodeURIComponent(srv.url), W = { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, h = await open({ query: q + '&map=school', ...W });
    await h.page.evaluate(() => { document.getElementById('nameInput').value = '방장'; document.getElementById('createBtn').click(); }); await h.page.waitForFunction(() => window.__dz.S.mode === 'lobby', { timeout: 20000 }); const code = await h.page.evaluate(() => window.__dz.S.code), room = srv.rooms.get(code), inside = () => [...room.players.values()].filter(p => p.ws).length;
    const join = (p, c, make) => p.evaluate(([c, make]) => { document.getElementById('nameInput').value = '친구'; if (!make) document.getElementById('codeInput').value = c; document.getElementById(make ? 'createBtn' : 'joinBtn').click(); }, [c, make]);
    if (process.env.OLD) {                       // 진짜 예전 화면. 번호를 모르는 것(교실 맵 이전)은 방 번호 자리에 안내가 나오고, 번호를 아는 것은 저절로 새로고침한다
      const g = await open({ query: q, ...W, base: process.env.OLD }), look = () => g.page.evaluate(() => ({ mode: window.__dz.S.mode, code: document.getElementById('codeTxt').textContent, msg: document.getElementById('startMsg').textContent, nav: performance.getEntriesByType('navigation')[0].type }));
      await join(g.page, code); await sleep(4000); const s = await look(), plain = s.code === '새로고침 해 주세요'; console.log('예전 화면', JSON.stringify(s), '| 방 안', inside()); check(inside() === 1 && (plain ? s.mode === 'lobby' : s.mode === 'menu' && s.nav === 'reload' && /새 버전/.test(s.msg)), '예전 화면에 안내가 안 보이거나 방에 들어옴');
      await g.page.screenshot({ path: path.join(OUT, 'room_old' + (process.env.PHONE ? '_' + process.env.PHONE : '') + '.png') }); await g.browser.close();
      if (!plain) {                              // 새 파일이 올라간 뒤: 열어 둔 예전 화면이 새 화면으로 바뀌며 이어서 들어가야 한다
        let at = process.env.OLD; const px = require('http').createServer(async (r, w) => { const a = await fetch(new URL(r.url, at)); w.writeHead(a.status, { 'Content-Type': a.headers.get('content-type') || 'application/octet-stream', 'Cache-Control': 'no-store' }); w.end(Buffer.from(await a.arrayBuffer())); }); await new Promise(ok => px.listen(0, ok));
        const f = await open({ query: q, ...W, base: `http://localhost:${px.address().port}/disaster/` }); at = BASE;
        await join(f.page, code); await f.page.waitForFunction(() => window.__dz && window.__dz.S.mode === 'lobby', { timeout: 25000, polling: 200 }).catch(() => {}); await sleep(500); const s = await f.page.evaluate(() => ({ mode: window.__dz.S.mode, code: window.__dz.S.code, lays: (window.__dz.LAYS || []).length })); console.log('열어 둔 예전 화면이 새 파일을 만나면', JSON.stringify(s), '| 방 안', inside()); check(s.mode === 'lobby' && s.code === code && inside() === 2, '예전 화면이 새 화면으로 바뀌어 들어가지 못함'); await f.page.evaluate(() => document.getElementById('setLeave').click()); await sleep(500); await f.browser.close(); px.close();
      }
    }
    // 번호를 보내는 화면이 예전 것일 때: 한 번 새로고침하고 이어서 들어간다. 그래도 예전 것이면 글로 알린다
    const R = room.constructor.prototype, hello = R.hello; let no = 1, asked = 0; R.hello = function (ws, m) { asked++; if (no-- > 0) return this.reject(ws, 'old'); return hello.call(this, ws, m); };
    const g = await open({ query: q, ...W }), st = () => g.page.evaluate(() => ({ mode: window.__dz.S.mode, code: window.__dz.S.code, msg: document.getElementById('startMsg').textContent, nav: performance.getEntriesByType('navigation')[0].type }));
    await join(g.page, code); await g.page.waitForFunction(() => window.__dz && window.__dz.S.mode === 'lobby', { timeout: 15000 }).catch(() => {}); await sleep(300); let s = await st(); console.log('새로고침 뒤', JSON.stringify(s), '| 방 안', inside(), '| 물은 횟수', asked); check(s.mode === 'lobby' && s.code === code && s.nav === 'reload' && inside() === 2, '새로고침한 뒤 이어서 들어가지 못함');
    await g.page.evaluate(() => document.getElementById('setLeave').click()); await sleep(300); no = 9; await join(g.page, code); await sleep(1500); s = await st(); console.log('또 예전이면', JSON.stringify(s)); check(s.mode === 'menu' && /새 버전/.test(s.msg), '두 번째에는 글로 알려야 함'); R.hello = hello;
    await errs(['방장', h], ['친구', g]); await h.browser.close(); await g.browser.close();
  },
  async solo() {
    const o = await open({ query: 'newbody&lo&fast&map=' + (a1 || 'city,mars') }), want = (a1 || 'city,mars'), pool = want === 'mix' ? ALL : want.split(','), seen = [];
    const menu = (await state(o.page)).shown; await tap(o.page, '#soloBtn');
    for (let i = 0; i < 12; i++) { await sleep(300); const s = await o.page.evaluate(() => { const D = window.__dz, r = D.S.room; return [r.rmap, D.MAP]; }); seen.push(s[0]); check(pool.includes(s[0]) && s[0] === s[1], '혼자 하기에 ' + s); await o.page.evaluate(() => { document.getElementById('setLeave').click(); document.getElementById('soloBtn').click(); }); }
    console.log('혼자 하기', ko(want), '| 처음 화면', KO[menu], '| 새로 시작할 때마다:', seen.map(m => KO[m]).join(' ')); check(menu === (want === 'mix' ? 'island' : pool[0]), '처음 화면 ' + menu); await errs(['나', o]); await o.browser.close();
  },
};
RUN[what]().then(() => { console.log(bad ? '틀린 곳 ' + bad : what + ' 모두 맞음'); process.exit(bad ? 1 : 0); }).catch(e => { console.error('FAIL', e); process.exit(1); });

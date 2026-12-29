// 시험용 공통 도구: 게임을 머리 없는 크롬으로 열고, 시간을 한 장씩 넘기며 찍는다.
// 주의: 진짜 마우스를 잡지 않게 포인터 잠금을 막아 둔다. 사용자의 저장 내용은 건드리지 않는다(임시 프로필).
const fs = require('fs'), path = require('path'), os = require('os');
// 준비물
//  1) 게임 서버: node tools/disaster/check/serve.js  (저장소 폴더를 http://localhost:8377 로 보여 준다)
//  2) puppeteer-core: 저장소에는 넣지 않는다. CHECK_HOME(기본: 홈 폴더의 .cache/disaster-check)에서 npm i puppeteer-core
//  3) 크롬: 다른 자리에 있으면 CHROME 환경 변수로 알려 준다
// 찍은 그림은 CHECK_OUT(기본: CHECK_HOME/out)에 나온다. 저장소 안에는 아무것도 쓰지 않는다.
const HOME = process.env.CHECK_HOME || path.join(os.homedir(), '.cache', 'disaster-check');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { puppeteer = require(path.join(HOME, 'node_modules', 'puppeteer-core')); }
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.CHECK_BASE || 'http://localhost:8377/disaster/';
const OUT = process.env.CHECK_OUT || path.join(HOME, 'out'); fs.mkdirSync(OUT, { recursive: true });
const DANCES = ['yay', 'duck', 'robot', 'horse', 'spin', 'floss', 'disco', 'ldance', 'flip', 'headspin'];

// 이 도구들은 주소에 'newbody' 를 적으면 새 몸, 안 적으면 예전 각진 모형으로 연다(게임에서는 새 몸이 기본이고 ?oldbody 가 예전 모형)
const flag = q => /(^|&)newbody(&|$)/.test(q) ? q.replace(/(^|&)newbody(&|$)/, (m, a, b) => a && b ? '&' : '') : 'oldbody&' + q;
async function open({ query = 'newbody&hi', width = 1280, height = 720, save = null, gpu = true, base = null } = {}) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, defaultViewport: { width, height, deviceScaleFactor: 1 },
    args: ['--mute-audio', '--window-size=' + width + ',' + height, ...(gpu ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] : [])] });
  const page = await browser.newPage(); const logs = [];
  // PHONE=wide|tall 이면 휴대폰(손가락 조작)으로 연다
  if (process.env.PHONE) { const t = process.env.PHONE === 'tall'; await page.emulate({ viewport: { width: t ? 390 : 844, height: t ? 800 : 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true, isLandscape: !t }, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' }); }
  page.on('console', m => { const t = m.text(); if (!/Download the React|favicon/.test(t)) logs.push('[' + m.type() + '] ' + t); });
  page.on('pageerror', e => logs.push('[pageerror] ' + e.message));
  page.on('requestfailed', r => logs.push('[requestfailed] ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  await page.evaluateOnNewDocument((save) => {
    // 포인터 잠금 금지(시험 화면이 마우스를 가져가지 않게)
    const no = () => {}; Element.prototype.requestPointerLock = no; HTMLCanvasElement.prototype.requestPointerLock = no;
    if (save) try { localStorage.setItem('disaster-save', JSON.stringify(save)); } catch (e) {}
    // 그리기 횟수와 삼각형 수 세기(그림자를 그리는 것까지 포함한 실제 값). 성능 비교(perf.js)에 쓴다
    const GC = window.__gl = { calls: 0, tris: 0 }, tri = (mode, n) => mode === 4 ? n / 3 : mode === 5 || mode === 6 ? Math.max(0, n - 2) : 0;
    for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!P) continue; const q = P.prototype, de = q.drawElements, da = q.drawArrays, dei = q.drawElementsInstanced, dai = q.drawArraysInstanced;
      q.drawElements = function (m, n, t, o) { GC.calls++; GC.tris += tri(m, n); return de.call(this, m, n, t, o); };
      q.drawArrays = function (m, f, n) { GC.calls++; GC.tris += tri(m, n); return da.call(this, m, f, n); };
      if (dei) q.drawElementsInstanced = function (m, n, t, o, k) { GC.calls++; GC.tris += tri(m, n) * k; return dei.call(this, m, n, t, o, k); };
      if (dai) q.drawArraysInstanced = function (m, f, n, k) { GC.calls++; GC.tris += tri(m, n) * k; return dai.call(this, m, f, n, k); };
    }
    // 가짜 시계: __vt.on 을 켜면 화면 갱신이 __vt.step(ms) 를 부를 때만 한 장씩 넘어간다
    const realRAF = window.requestAnimationFrame.bind(window), pn = performance.now.bind(performance), dn = Date.now.bind(Date);
    let now = 0, d0 = 0; const q = [];
    window.__vt = { on: false, hold: null, real: pn, get ready() { return q.length > 0; }, start() { now = pn(); d0 = dn() - now; this.on = true; }, step(ms) { now += ms; const L = q.splice(0); for (const f of L) f(now); },
      holdDate() { this.hold = Math.round(d0 + now); } };   // holdDate: 날짜 시계만 멈춘다(혼자 하기의 단계가 넘어가지 않게). 화면 시계는 계속 간다
    window.requestAnimationFrame = f => { if (window.__vt.on) { q.push(f); return 0; } return realRAF(f); };
    performance.now = () => window.__vt.on ? now : pn();
    Date.now = () => window.__vt.on ? (window.__vt.hold != null ? window.__vt.hold : Math.round(d0 + now)) : dn();
  }, save);
  await page.goto((base || BASE) + '?' + flag(query), { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__dz, { timeout: 20000 });
  return { browser, page, logs };
}
// 혼자 하기로 들어간다(혼자 하기는 대기실 없이 바로 '둘러보기'로 시작한다)
async function lobby(page, { wantNB = true } = {}) {
  if (wantNB) await page.waitForFunction(() => !!window.__dz.NB.sets, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => { document.getElementById('soloBtn').click(); });
  await page.waitForFunction(() => window.__dz.S.mode !== 'menu' && !!window.__dz.me.fig, { timeout: 20000 });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { flag, open, lobby, sleep, DANCES, BASE, OUT, CHROME, puppeteer, fs, path };

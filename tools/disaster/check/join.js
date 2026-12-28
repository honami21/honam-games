// 여러 장을 세로로 이어 붙여 한 장으로 만든다(자세 사진을 한꺼번에 훑어보려고).
// 쓰는 법: node join.js <나올 파일> <너비> <그림...>      그림 이름은 CHECK_OUT 폴더 기준이어도 된다
//   이름표를 빼려면 JOIN_LABEL=0, 그림마다 제목 줄을 넣으려면 그림 앞에 '=제목' 을 준다(예: =남자 a.png =여자 b.png)
const { puppeteer, CHROME, OUT, fs, path } = require('./lib');
const [out, wS, ...list] = process.argv.slice(2);
(async () => {
  const w = +wS, label = process.env.JOIN_LABEL !== '0', items = []; let cap = '';
  for (const f of list) { if (f[0] === '=') { cap = f.slice(1); continue; } const p = fs.existsSync(f) ? path.resolve(f) : path.join(OUT, f); if (fs.existsSync(p)) items.push([p, cap]); cap = ''; }
  const html = '<body style="margin:0;background:#1b223a">' + items.map(([f, c]) => (c ? '<div style="font:700 ' + Math.round(w / 52) + 'px \'Malgun Gothic\',sans-serif;color:#fff;text-align:center;padding:' + Math.round(w / 90) + 'px 0">' + c + '</div>' : '') + '<div style="position:relative"><img src="file:///' + f.replace(/\\/g, '/') + '" style="width:' + w + 'px;display:block">' + (label && !c ? '<span style="position:absolute;left:4px;top:3px;font:13px monospace;color:#ff0;background:#0009;padding:1px 4px">' + path.basename(f, '.png') + '</span>' : '') + '</div>').join('') + '</body>';
  const tmp = path.join(OUT, '_join.html'); fs.writeFileSync(tmp, html);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, defaultViewport: { width: w, height: 600, deviceScaleFactor: 1 }, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage(); await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' });
  const file = path.isAbsolute(out) ? out : path.join(OUT, out); await page.screenshot({ path: file, fullPage: true }); await browser.close(); console.log(file, items.length);
})().catch(e => { console.error('FAIL', e); process.exit(1); });

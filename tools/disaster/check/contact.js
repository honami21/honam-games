// 찍은 프레임을 일정 간격으로 골라 한 장에 늘어놓는다(영상 내용을 눈으로 훑어보기 위한 것)
// 쓰는 법: node contact.js <폴더> <몇 장마다> <가로 칸> <나올 파일> [시작] [끝] [칸 너비]
const { puppeteer, CHROME, OUT, fs, path } = require('./lib');
const [dir, everyS = '30', colsS = '6', out = 'contact.png', fromS = '0', toS = '1e9', wS = '320'] = process.argv.slice(2);
(async () => {
  const files = fs.readdirSync(dir).filter(f => /\.(jpg|png)$/.test(f)).sort().filter((f, i) => i >= +fromS && i <= +toS && (i - +fromS) % +everyS === 0);
  const cols = +colsS, w = +wS, h = Math.round(w * 9 / 16), rows = Math.ceil(files.length / cols);
  const html = '<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(' + cols + ',' + w + 'px);gap:2px">' + files.map(f => '<div style="position:relative"><img src="file:///' + path.resolve(dir, f).replace(/\\/g, '/') + '" style="width:' + w + 'px;height:' + h + 'px;display:block"><span style="position:absolute;left:3px;top:2px;font:11px monospace;color:#ff0;background:#0008">' + f.replace(/\D/g, '') + '</span></div>').join('') + '</body>';
  const tmp = path.join(OUT, '_contact.html'); fs.writeFileSync(tmp, html);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, defaultViewport: { width: cols * (w + 2), height: rows * (h + 2), deviceScaleFactor: 1 }, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage(); await page.goto('file:///' + tmp.replace(/\\/g, '/'), { waitUntil: 'load' }); await page.screenshot({ path: out }); await browser.close(); console.log(out, files.length);
})().catch(e => { console.error('FAIL', e); process.exit(1); });

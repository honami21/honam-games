// 앞뒤 사진을 나란히 붙인다(왼쪽 지금, 오른쪽 새 모습).  node pair.js <나올 파일> <칸 너비> <왼쪽 이름> <오른쪽 이름> <왼쪽1> <오른쪽1> [<왼쪽2> <오른쪽2> ...]
const { puppeteer, CHROME, fs, path } = require('./lib.js');
(async () => {
  const [, , out, w0, la, lb, ...files] = process.argv, w = +w0, h = Math.round(w * 9 / 16), src = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true });
  try {
    const p = await b.newPage(), rows = files.length / 2; await p.setViewport({ width: w * 2 + 12, height: rows * h + (rows - 1) * 12 + 56 });
    await p.setContent('<style>*{margin:0;box-sizing:border-box}body{background:#fff;font:700 26px "Malgun Gothic",sans-serif;color:#222}.g{display:grid;grid-template-columns:' + w + 'px ' + w + 'px;gap:12px}.t{height:44px;line-height:44px;text-align:center}img{width:' + w + 'px;height:' + h + 'px;display:block}</style><div class="g"><div class="t">' + la + '</div><div class="t">' + lb + '</div>' + files.map(f => '<img src="' + src(f) + '">').join('') + '</div>', { waitUntil: 'load' });
    await p.screenshot({ path: out }); console.log(out, fs.statSync(out).size);
  } finally { await b.close(); }
})().catch(e => { console.error('FAIL', e); process.exit(1); });

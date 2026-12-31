// 몰이사냥 장면을 몇 걸음마다 잘라 한 장에 늘어놓는다. node hunt-film.js URL 나올그림(.png 빼고) 준비할코드 걸음간격 장수 [너비x높이] [줄당]
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [url, name, setup, every, count, size = '320x240', row = 4] = process.argv.slice(2), [cw, ch] = size.split('x').map(Number), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 854, height: 432 } }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 600)));
  await p.goto(url); await p.waitForFunction(() => !document.getElementById('loading')); await p.evaluate(() => Main.pause(true));
  const png = await p.evaluate(async ([setup, every, count, cw, ch, row]) => {
    const W = Math.min(row, count) * (cw + 4), H = Math.ceil(count / row) * (ch + 4), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), pic = document.getElementById('picture'); (0, eval)(setup);
    for (let i = 0; i < count; i++) { for (let k = 0; k < every; k++) Game.step(); Game.part = 1; const v = Game.view(); if (v.face !== undefined) Draw.face(v.face); Draw.draw(v); const [vw, vh] = Draw.view, X = Math.max(0, Math.min(vw - cw, Game.me.px * 48 - v.x + vw / 2 - cw / 2)), Y = Math.max(0, Math.min(vh - ch, Game.me.py * 40 - v.y + vh / 2 - ch * .62)), k = pic.width / vw; x.drawImage(pic, X * k, Y * k, cw * k, ch * k, (i % row) * (cw + 4), (i / row | 0) * (ch + 4), cw, ch); }
    return c.toDataURL('image/png');
  }, [setup, +every, +count, cw, ch, +row]);
  fs.writeFileSync(`${name}.png`, Buffer.from(png.split(',')[1], 'base64')); await b.close();
})();

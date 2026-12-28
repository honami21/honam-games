// 섞어 입은 차림 만들기: 상점 아이템을 고르게 섞은 차림 문자열을 줄마다 하나씩 찍는다. 다른 검사에 넘겨 쓴다
// 쓰는 법: node mix.js <개수> [씨앗] [칸,칸...]     예) node arms.js mf $(node mix.js 60 1)
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '../../../disaster/game.js'), 'utf8'), i = s.indexOf('const SHOP = {'), j = s.indexOf('\n};', i);
const SHOP = new Function('return ' + s.slice(i + 13, j + 3).replace(/;\s*$/, ''))();
const [n = '20', seed = '1', cats = 'hair,hat,body,back'] = process.argv.slice(2); let r = +seed * 2654435761 >>> 0;
const rnd = () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 칸마다 카드를 섞듯이 뽑아서 모든 아이템이 고르게 나온다
const deck = {}, draw = c => { let d = deck[c]; if (!d || !d.length) { d = deck[c] = Object.keys(SHOP[c]); for (let k = d.length - 1; k > 0; k--) { const q = Math.floor(rnd() * (k + 1)); [d[k], d[q]] = [d[q], d[k]]; } } return d.pop(); };
console.log(Array.from({ length: +n }, () => cats.split(',').map(c => c + '=' + draw(c)).join(',')).join('\n'));

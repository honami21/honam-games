// 쓰는 그림과 안 쓰는 그림: 표와 코드에 나오는 이름을 모두 모은다
const fs=require('fs'),D='/home/user/honam-games/rpg3d/voxel/hunt/',vm=require('vm');
const src=fs.readdirSync(D).filter(f=>/\.(js|css)$/.test(f)).map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
const c=vm.createContext({window:{},location:{hostname:'x'},document:{},localStorage:{getItem(){}},Math,Object,Array,console});
for(const f of ['/home/user/honam-games/rpg/data.js',D+'table.js',D+'tree.js',D+'tale.js',D+'tale2.js'])vm.runInContext(fs.readFileSync(f,'utf8').replace(/\bconst\b (?=[A-Z])/g,'var '),c);
const used=new Set();const add=(p,o)=>{for(const k in o||{})used.add(p+k)};add('w-',c.WEAPONS);add('a-',c.ARMORS);add('c-',c.ACCS);for(const k in c.ITEMS)used.add(c.ITEMS[k].img);add('f-',c.FLAMES);add('n-',c.FLAMES);
for(const k in c.TREE.limbs){used.add('sk-'+k);for(const t of [0,1,2,'l','t'])used.add('sk-'+k+'-'+t)}for(const k in c.TREE.side){used.add('sk-'+k);for(const f of Object.values(c.TREE.side[k].forms||{}))used.add(f.img)}for(const k in c.TREE.trunk)used.add('tr-'+k);
const all=fs.readdirSync(D+'item').map(f=>f.replace('.webp',''));
console.log('안 쓰는 물건 그림:',all.filter(n=>!used.has(n)&&!new RegExp("['\"`/(]"+n+"['\"`.]").test(src)).join(' '));
console.log('이름으로 나오는 것:',all.filter(n=>!used.has(n)&&new RegExp("['\"`/(]"+n+"['\"`.]").test(src)).join(' '));
console.log('없는 그림:',[...used].filter(n=>!all.includes(n)).join(' '));
console.log('안 쓰는 틀:',fs.readdirSync(D+'ui').filter(f=>!src.includes('ui/'+f)&&!src.includes(f)).join(' '));

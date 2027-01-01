import fs from 'fs';
const d = '/home/user/honam-games/rpg3d/voxel/hunt/', js = fs.readdirSync(d).filter(f => f.endsWith('.js')), all = js.map(f => [f, fs.readFileSync(d + f, 'utf8')]);
const snd = all.find(a => a[0] === 'sound.js')[1], body = snd.slice(snd.indexOf('const PLAY = {'), snd.indexOf('}, REST ='));
const names = new Set(); for (const m of body.matchAll(/(?:^|[,{/]\s*|\*\/ )'?([a-z][a-z0-9-]*)'?: (?:\(?[a-z, =.7k]*\)?) =>/gm)) names.add(m[1]);
const rest = all.filter(a => a[0] !== 'sound.js').map(a => a[1]).join('\n');
console.log(names.size, 'sounds; never named elsewhere:', [...names].filter(n => !rest.includes(`'${n}'`) && !rest.includes(`"${n}"`) && !rest.includes('`' + n)).join(' '));

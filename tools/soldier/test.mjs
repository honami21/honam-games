import * as L from './lib.mjs';
const POSE = {
  stand: [0, .94, .04, 0, 1.44, 0, 0, 1.64, -.03, .19, 1.42, .02, .27, 1.2, .06, .14, 1.34, -.14, -.19, 1.42, 0, -.2, 1.22, -.22, -.04, 1.36, -.46, .1, .92, .04, .11, .48, .06, .12, .04, .12, -.1, .92, .04, -.11, .48, -.04, -.12, .04, -.1],
  crouch: [0, .5, .14, 0, .98, .02, 0, 1.17, -.04, .19, .96, .04, .27, .75, .08, .14, .88, -.12, -.19, .96, .02, -.2, .74, -.22, -.04, .9, -.44, .1, .48, .14, .12, .06, .02, .12, .06, .48, -.1, .48, .14, -.12, .5, -.28, -.12, .04, -.26],
  prone: [0, .12, .74, 0, .2, .22, 0, .28, 0, .19, .2, .22, .3, .05, .08, .12, .17, -.02, -.19, .2, .22, -.24, .05, -.1, -.03, .15, -.36, .1, .11, .76, .16, .08, 1.2, .2, .06, 1.66, -.1, .11, .76, -.16, .08, 1.2, -.2, .06, 1.66],
  dead: [0, .12, 1.0, 0, .14, .48, 0, .12, .25, .2, .13, .5, .42, .08, .62, .55, .06, .85, -.2, .13, .5, -.45, .08, .5, -.6, .06, .3, .1, .11, 1.02, .16, .1, 1.46, .22, .08, 1.9, -.1, .11, 1.02, -.2, .16, 1.42, -.14, .08, 1.86],
};
export { POSE };
const file = process.argv[2], out = process.argv[3] || '/tmp/mdl/out';
const prims = await L.loadMerged(file); L.normalize(prims, { flip: process.argv[4] !== 'noflip' });
// merge
let nv = 0; for (const p of prims) nv += p.P.length/3;
const P = new Float32Array(nv*3), N = new Float32Array(nv*3), C = new Float32Array(nv*3), Is = []; let o = 0;
for (const p of prims) { P.set(p.P, o*3); N.set(p.N, o*3); for (let i = 0; i < p.P.length/3; i++) C.set(p.color.slice(0,3), (o+i)*3); for (const i of p.I) Is.push(i+o); o += p.P.length/3; }
const I = Uint32Array.from(Is);
const Jr = L.estimateRest(prims); console.log(JSON.stringify(Jr.map(v=>v.map(x=>+x.toFixed(3)))));
await L.render(out+'-rest.png', P, N, I, C, { views: [0, Math.PI/2], joints: Jr });
const { BI, BW } = L.weights(P, Jr);
// weight debug colors
const pal = [[.9,.9,.9],[1,.8,.3],[1,0,0],[.6,0,0],[0,0,1],[0,0,.6],[0,.8,0],[0,.4,0],[.8,0,.8],[.4,0,.4]];
const WC = new Float32Array(nv*3); for (let i = 0; i < nv; i++) { const a = pal[BI[i*4]], b = pal[BI[i*4+1]], w = BW[i*4+1]/255; for (let k=0;k<3;k++) WC[i*3+k] = a[k]*(1-w)+b[k]*w; }
await L.render(out+'-weights.png', P, N, I, WC, { views: [0, Math.PI/2] });
const rF = L.frames(Jr);
for (const k of ['stand','crouch','prone','dead']) {
  const J = POSE[k], { Q, M } = L.deform(P, N, BI, BW, rF, L.frames(J));
  const jl = []; for (let i = 0; i < 45; i += 3) jl.push([J[i],J[i+1],J[i+2]]);
  await L.render(out+'-'+k+'.png', Q, M, I, C, { views: [0.6, Math.PI/2, Math.PI], joints: jl, cy: k==='prone'||k==='dead' ? 0.4 : 0.9, w: 300 });
}

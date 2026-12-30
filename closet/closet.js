// 세 게임이 부르는 입구: 몸(newbody.js)에 중세 꾸미기(medieval.js)와 게임 분위기 꾸미기(themes.js)까지 더해서 불러와요.
import * as NB from './newbody.js?v=2';
import { add } from './medieval.js?v=2';
import { add as addThemes } from './themes.js?v=2';
let added = false;
export function load(kit) { if (!added) { added = true; add(NB.tools); addThemes(NB.tools); } return NB.load(kit); }

// 시험 무대: 게임 장면 안에 시험용 모형을 세우고, 카메라를 직접 잡고, 시간을 멈춘 채 자세를 준다.
const { open, lobby, sleep, DANCES, fs, path, OUT } = require('./lib');

// 페이지 안에 넣는 도구
function installT() {
  const D = window.__dz, THREE_V3 = D.camera.position.constructor;
  const T = window.T = { figs: [], view: null, fov: 58 };
  // 카메라 가로채기: 게임이 카메라를 잡은 직후(updateMatrixWorld 직전)에 내 값으로 덮어쓴다
  const cam = D.camera, orig = cam.updateMatrixWorld.bind(cam);
  cam.updateMatrixWorld = function (force) {
    if (T.view) { const v = T.view; cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); if (cam.fov !== T.fov) { cam.fov = T.fov; cam.updateProjectionMatrix(); } }
    return orig(force);
  };
  T.hud = on => { let st = document.getElementById('t-hud'); if (!st) { st = document.createElement('style'); st.id = 't-hud'; document.head.appendChild(st); } st.textContent = on ? '' : 'body > *:not(#view) { display: none !important; }'; };
  T.clear = () => { for (const f of T.figs) if (f.g.parent) f.g.parent.remove(f.g); T.figs = []; };
  T.add = (col, skin, x, z, yaw, y) => { const f = D.makeFigure(col, '', skin); f.g.position.set(x, y == null ? D.terr(x, z) : y, z); f.g.rotation.y = yaw || 0; f.home = f.g.position.clone(); T.figs.push(f); return T.figs.length - 1; };
  // 자세 주기: o = { ph(걷는 박자), moving, air, fall(0~1), push, dance, t(춤 시간) }
  T.pose = (i, o) => {
    const f = T.figs[i]; f.g.position.copy(f.home); if (o.ph != null) f.ph = o.ph; f.fall = o.fall || 0;
    if (o.dance) { f.dance = o.dance; f.danceT = o.t || 0; }
    f.capeV = o.cape != null ? o.cape : o.fall ? 0 : o.air ? 0.68 : o.moving ? 0.48 : 0;   // 망토가 바람에 들린 정도(게임에서는 서서히 바뀐다)
    D.poseFigure(f, !!o.moving, !!o.air, (o.fall || 0) > 0, 0, o.push || 0, o.dance || '');
  };
  T.hideMe = () => { if (D.me.fig) D.me.fig.g.scale.setScalar(1e-4); };
  // 촬영장: 높은 곳에 바닥을 하나 깔아 건물이나 나무에 가리지 않게 한다(게임의 빛과 그림자는 그대로 받는다)
  T.studio = async (y = 40, color = 0xb9c7a6) => {
    const THREE = await import('/disaster/three.module.min.js'), scene = D.me.fig.g.parent;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.2, 48), new THREE.MeshLambertMaterial({ color })); m.position.set(0, y - 0.1, 0); m.receiveShadow = true; scene.add(m); T.floor = m; T.y = y; T.THREE = THREE; T.scene = scene; return y;
  };
  return true;
}

async function stage({ query = 'newbody&hi&map=island&seed=7', width = 1280, height = 720, save = null, hud = false, base = null } = {}) {
  const o = await open({ query, width, height, save, base });
  await lobby(o.page);
  await sleep(400);
  await o.page.evaluate(installT);
  await o.page.evaluate((hud) => { window.__vt.start(); window.T.hud(hud); }, hud);
  await o.page.waitForFunction(() => window.__vt.ready, { polling: 30, timeout: 15000 });          // 진짜 시계로 잡혀 있던 마지막 화면 갱신이 가짜 시계로 넘어올 때까지. 안 기다리면 step 을 불러도 아무것도 안 움직일 때가 있다
  o.step = (ms = 0) => o.page.evaluate(ms => { window.__vt.step(ms); }, ms);
  o.shot = async (file) => { await o.step(0); await o.page.screenshot({ path: file }); };
  return o;
}
module.exports = { stage, installT, DANCES, sleep, OUT, fs, path };

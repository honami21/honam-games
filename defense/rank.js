// 얼음기지 방어전 · 랭킹 (Firebase Firestore, 다른 게임과 같은 저장소)
// 점수 = 막은 웨이브 x 100 x 난이도 배수(쉬움 1, 보통 1.5, 어려움 2.5) + 12웨이브를 깼을 때 남은 기지 체력
const firebaseConfig = {
  apiKey:            "AIzaSyDw2EvTh7PVBrPnkii2F1kPGcqbzcIo41s",
  authDomain:        "honamsaem-class-games.firebaseapp.com",
  projectId:         "honamsaem-class-games",
  storageBucket:     "honamsaem-class-games.firebasestorage.app",
  messagingSenderId: "251087835017",
  appId:             "1:251087835017:web:af1ce84cadb772bdca1b58"
};
const COL = 'defense-scores';
export const DIFF_MULT = { easy: 1, normal: 1.5, hard: 2.5 };
export const scoreOf = (cleared, diff, hp) => Math.round(cleared * 100 * (DIFF_MULT[diff] || 1)) + Math.max(0, Math.min(20, hp | 0));
let fb = null;
async function getFb() {
  if (fb) return fb;
  const app = await import('https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js');
  const fs = await import('https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js');
  fb = { fs, db: fs.getFirestore(app.initializeApp(firebaseConfig)) };
  return fb;
}
// 같은 학교·이름·인원의 기록이 이미 있으면 더 높을 때만 새로 저장. 돌려주는 값: { id, kept(예전 기록이 남음), best }
export async function saveScore(r) {
  const { fs, db } = await getFb(), K = window.KRANK;
  let prev = null;
  try {
    const docs = (await fs.getDocs(fs.query(fs.collection(db, COL), fs.where('name', '==', r.name)))).docs.filter(d => (d.data().crew || 1) === r.crew);
    prev = K.bestOf(docs, r.school, r.name);
  } catch (e) { console.warn('이전 기록 확인 실패', e); }
  if (prev && (prev.data().score || 0) >= r.score) return { id: prev.id, kept: true, best: prev.data().score || 0 };
  const ref = await fs.addDoc(fs.collection(db, COL), { school: r.school, name: r.name, score: r.score, wave: r.wave, hp: r.hp, diff: r.diff, crew: r.crew, map: r.map, createdAt: fs.serverTimestamp() });
  return { id: ref.id, kept: false, best: r.score, renew: !!prev };
}
// 인원별 순위 50명
export async function loadRanks(crew) {
  const { fs, db } = await getFb();
  const snap = await fs.getDocs(fs.query(fs.collection(db, COL), fs.orderBy('score', 'desc'), fs.limit(600)));
  return window.KRANK.dedupe(snap.docs.filter(d => (d.data().crew || 1) === crew)).slice(0, 50).map(d => Object.assign({ id: d.id }, d.data()));
}

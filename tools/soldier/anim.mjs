import fs from 'fs';
globalThis.window = globalThis; globalThis.self = globalThis;
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const load = f => { const b = fs.readFileSync(f); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };
const MAP = [['Hips'], ['RightArm', 'LeftArm'], ['Head', 'HeadTop_End', 0.45], ['RightArm'], ['RightForeArm'], ['RightHand', 'RightHandMiddle1'], ['LeftArm'], ['LeftForeArm'], ['LeftHand', 'LeftHandMiddle1'],
  ['RightUpLeg'], ['RightLeg'], ['RightFoot', 'RightToeBase', 0.5, 'sole'], ['LeftUpLeg'], ['LeftLeg'], ['LeftFoot', 'LeftToeBase', 0.5, 'sole']];
export function sample(file, fps = 30) {
  const g = load(file), bones = {}; g.traverse(o => { if (o.name.startsWith('mixamorig')) bones[o.name.slice(9)] = o; });
  g.updateMatrixWorld(true);
  const clip = g.animations[0], mixer = new THREE.AnimationMixer(g), act = mixer.clipAction(clip); act.play();
  const n = Math.max(2, Math.round(clip.duration * fps)), out = [], v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    mixer.setTime(Math.min(clip.duration * i / n, clip.duration - 1e-4)); g.updateMatrixWorld(true);
    const J = [];
    for (const [a, b, k, sole] of MAP) {
      bones[a].getWorldPosition(v); if (b) { bones[b].getWorldPosition(w); v.lerp(w, k ?? 0.5); }
      J.push(-v.x, v.y, -v.z, sole ? 1 : 0);
    }
    out.push(J);
  }
  return { frames: out, dur: clip.duration };
}

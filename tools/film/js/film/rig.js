// Hands that go where they are told: a two-bone reach for a boss's arms, and a staff held at any angle.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), Q = new THREE.Quaternion();
const a0 = V(), b0 = V(1, 0, 0), c0 = V(), a1 = V(), b1 = V(), c1 = V(), T = V(), P = V();
// side: 'L' or 'R'; at: where the palm goes (world); pole: which way the elbow points (world direction)
export function reach(b, side, at, pole) {
  const arm = b['arm' + side], el = b['el' + side], sp = b.sp25, u = sp.ua, l = sp.fa + 0.075 * sp.hand; b.root.updateMatrixWorld(true);
  T.copy(at); b.torso.worldToLocal(T).sub(arm.position); const d = Math.max(0.12, Math.min((u + l) * 0.998, T.length())), k = Math.acos(Math.max(-1, Math.min(1, (d * d - u * u - l * l) / (2 * u * l))));
  el.rotation.set(-k, 0, 0); a0.set(0, -u - l * Math.cos(k), l * Math.sin(k)).normalize(); c0.crossVectors(a0, b0); M0.makeBasis(a0, b0, c0);
  a1.copy(T).normalize(); P.copy(pole).transformDirection(new THREE.Matrix4().copy(b.torso.matrixWorld).invert()); c1.copy(P).addScaledVector(a1, -P.dot(a1)).normalize().negate(); b1.crossVectors(c1, a1); M1.makeBasis(a1, b1, c1);
  arm.quaternion.setFromRotationMatrix(M1.multiply(M0.transpose())); arm.updateMatrixWorld(true); return (u + l) * 0.998 >= T.length();
}
// the staff's shaft along dir (world), its crook turned toward up
export function point(piv, dir, up) { const z = dir.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); M1.makeBasis(x, y, z); piv.parent.getWorldQuaternion(Q).invert(); piv.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromRotationMatrix(M1)); piv.updateMatrixWorld(true); }
export { V };

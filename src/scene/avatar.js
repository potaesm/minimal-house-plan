import * as THREE from 'three';

const skin = new THREE.MeshStandardMaterial({ color: '#e0b48f', roughness: 0.75 });
const shirt = new THREE.MeshStandardMaterial({ color: '#b5654a', roughness: 0.85 });
const trousers = new THREE.MeshStandardMaterial({ color: '#3f4a5a', roughness: 0.85 });
const shoes = new THREE.MeshStandardMaterial({ color: '#2e2620', roughness: 0.6 });
const hair = new THREE.MeshStandardMaterial({ color: '#2b1d14', roughness: 0.9 });

const UP = new THREE.Vector3(0, 1, 0);

function mesh(geometry, material, x, y, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  part.castShadow = true;
  return part;
}

// A rounded limb tapering from one joint to the next.
function limb(from, to, fromRadius, toRadius, material) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const along = b.clone().sub(a);
  const middle = a.clone().add(b).multiplyScalar(0.5);
  const shaft = mesh(new THREE.CylinderGeometry(toRadius, fromRadius, along.length(), 16, 1, true), material, ...middle);
  shaft.quaternion.setFromUnitVectors(UP, along.normalize());
  return [shaft, mesh(new THREE.SphereGeometry(fromRadius, 16, 12), material, ...a), mesh(new THREE.SphereGeometry(toRadius, 16, 12), material, ...b)];
}

// Turned profile of [radius, height] points, flattened front to back.
function torso(profile, material) {
  const part = mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32), material, 0, 0);
  part.scale.z = 0.62;
  return part;
}

// A standing figure 1.6 m tall that faces -z.
export function buildAvatar() {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const shoe = mesh(new THREE.SphereGeometry(0.06, 16, 12), shoes, side * 0.085, 0.04, -0.035);
    shoe.scale.set(0.95, 0.65, 1.8);
    group.add(
      ...limb([side * 0.08, 0.8, 0], [side * 0.085, 0.44, -0.005], 0.082, 0.056, trousers),
      ...limb([side * 0.085, 0.44, -0.005], [side * 0.085, 0.08, 0.005], 0.055, 0.04, trousers),
      shoe,
      ...limb([side * 0.175, 1.27, 0], [side * 0.225, 1.01, 0.005], 0.055, 0.037, shirt),
      ...limb([side * 0.225, 1.01, 0.005], [side * 0.245, 0.77, -0.01], 0.033, 0.025, skin),
      mesh(new THREE.SphereGeometry(0.033, 12, 10), skin, side * 0.248, 0.73, -0.012),
    );
  }
  const head = mesh(new THREE.SphereGeometry(0.1, 32, 24), skin, 0, 1.485);
  head.scale.set(0.95, 1.12, 1);
  const hairCap = mesh(new THREE.SphereGeometry(0.108, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.495, 0.008);
  hairCap.scale.set(0.97, 1.12, 1.02);
  hairCap.rotation.x = 0.45;
  group.add(
    torso([[0, 0.72], [0.12, 0.75], [0.158, 0.83], [0.135, 0.92], [0, 0.94]], trousers),
    torso([[0, 0.9], [0.138, 0.91], [0.13, 0.98], [0.15, 1.12], [0.182, 1.23], [0.17, 1.3], [0.11, 1.345], [0.05, 1.365], [0, 1.37]], shirt),
    ...limb([0, 1.34, 0], [0, 1.43, 0], 0.048, 0.042, skin),
    head,
    hairCap,
  );
  group.scale.setScalar(1.6 / 1.614);
  group.visible = false;
  return group;
}

import * as THREE from 'three';

const part = (geometry, color, y, x = 0) => {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.set(x, y, 0);
  mesh.castShadow = true;
  return mesh;
};

// A simple standing figure (about 1.6 m tall) that faces -z.
export function buildAvatar() {
  const group = new THREE.Group();
  group.add(
    part(new THREE.BoxGeometry(0.11, 0.78, 0.13), '#3f4a5a', 0.39, -0.07),
    part(new THREE.BoxGeometry(0.11, 0.78, 0.13), '#3f4a5a', 0.39, 0.07),
    part(new THREE.BoxGeometry(0.36, 0.55, 0.2), '#b5654a', 1.05),
    part(new THREE.BoxGeometry(0.09, 0.5, 0.1), '#b5654a', 1.07, -0.23),
    part(new THREE.BoxGeometry(0.09, 0.5, 0.1), '#b5654a', 1.07, 0.23),
    part(new THREE.SphereGeometry(0.11, 20, 14), '#e0b48f', 1.5),
  );
  group.visible = false;
  return group;
}

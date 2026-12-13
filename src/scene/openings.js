import * as THREE from 'three';
import { wallOpenings } from '../model/geometry.js';
import { materials } from './materials.js';
import { localSide, placeInWall } from './walls.js';

const FRAME = 0.05;

function box(w, h, d, material, x, y, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function frame(group, o, depth) {
  const { from, to, sill, height } = o;
  const w = to - from;
  const mid = (from + to) / 2;
  const top = sill + height;
  group.add(
    box(FRAME, height, depth, materials.frame, from + FRAME / 2, sill + height / 2),
    box(FRAME, height, depth, materials.frame, to - FRAME / 2, sill + height / 2),
    box(w, FRAME, depth, materials.frame, mid, top - FRAME / 2),
  );
  if (sill > 0) group.add(box(w, FRAME, depth, materials.frame, mid, sill + FRAME / 2));
}

function glazed(group, o, depth) {
  frame(group, o, depth);
  const mid = (o.from + o.to) / 2;
  const glass = box(o.to - o.from, o.height, 0.02, materials.glass, mid, o.sill + o.height / 2);
  glass.userData.noShadow = true;
  group.add(glass, box(FRAME / 2, o.height, depth, materials.frame, mid, o.sill + o.height / 2));
}

function vent(group, o, depth) {
  frame(group, o, depth);
  const slats = 4;
  const inner = o.height - FRAME * 2;
  const mid = (o.from + o.to) / 2;
  for (let i = 0; i < slats; i++) {
    const slat = box(o.to - o.from - FRAME * 2, 0.012, depth * 0.9, materials.frame, mid, o.sill + FRAME + (inner * (i + 0.5)) / slats);
    slat.rotation.x = 0.5;
    group.add(slat);
  }
}

function doorLeaf(house, wall, o, depth) {
  const group = new THREE.Group();
  frame(group, o, depth);
  const width = o.to - o.from - FRAME * 2;
  const hingeAtStart = o.hinge === 'start';
  const pivot = new THREE.Group();
  pivot.position.set(hingeAtStart ? o.from + FRAME : o.to - FRAME, 0, 0);
  const leaf = box(width, o.height - FRAME, 0.04, materials.timber, hingeAtStart ? width / 2 : -width / 2, (o.height - FRAME) / 2);
  pivot.add(leaf);
  const angle = THREE.MathUtils.degToRad(house.doorOpenDeg);
  pivot.rotation.y = localSide(wall, o.swing) * angle * (hingeAtStart ? -1 : 1);
  group.add(pivot);
  return group;
}

export function buildOpenings(house, wall) {
  const group = new THREE.Group();
  const depth = wall.thickness + 0.02;
  for (const o of wallOpenings(wall)) {
    if (o.type === 'door') group.add(doorLeaf(house, wall, o, depth));
    else if (o.type === 'vent') vent(group, o, depth);
    else glazed(group, o, depth);
  }
  placeInWall(group, wall);
  return group;
}

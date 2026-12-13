import * as THREE from 'three';
import { isGap, wallOpenings, wallSpan } from '../model/geometry.js';
import { materials } from './materials.js';

// Wall meshes are built in a local frame: u along the wall, y up, z across the wall.
export function buildWall(house, wall) {
  const { length } = wallSpan(wall);
  const openings = wallOpenings(wall);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  for (const gap of openings.filter(isGap)) {
    shape.lineTo(gap.from, 0);
    shape.lineTo(gap.from, gap.height);
    shape.lineTo(gap.to, gap.height);
    shape.lineTo(gap.to, 0);
  }
  shape.lineTo(length, 0);
  shape.lineTo(length, house.wallHeight);
  shape.lineTo(0, house.wallHeight);

  for (const win of openings.filter((o) => !isGap(o))) {
    const hole = new THREE.Path();
    hole.moveTo(win.from, win.sill);
    hole.lineTo(win.to, win.sill);
    hole.lineTo(win.to, win.sill + win.height);
    hole.lineTo(win.from, win.sill + win.height);
    shape.holes.push(hole);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, { depth: wall.thickness, bevelEnabled: false });
  geometry.translate(0, 0, -wall.thickness / 2);
  const mesh = new THREE.Mesh(geometry, materials.wall);
  mesh.name = `wall-${wall.id}`;

  const group = new THREE.Group();
  group.add(mesh);
  placeInWall(group, wall);
  return group;
}

export function placeInWall(object, wall) {
  const { axis, start, fixed } = wallSpan(wall);
  if (axis === 'x') {
    object.position.set(start, 0, fixed);
  } else {
    object.position.set(fixed, 0, start);
    object.rotation.y = -Math.PI / 2;
  }
}

// Local +z points south for walls along x and west for walls along z.
export function localSide(wall, side) {
  const sign = side === 'positive' ? 1 : -1;
  return wallSpan(wall).axis === 'x' ? sign : -sign;
}

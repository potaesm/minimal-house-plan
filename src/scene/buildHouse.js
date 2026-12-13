import * as THREE from 'three';
import { roofSkirts, slabGeometry, wallSpan } from '../model/geometry.js';
import { buildItems } from './furniture.js';
import { materials } from './materials.js';
import { buildOpenings } from './openings.js';
import { buildWall, placeInWall } from './walls.js';

const GROUND_Y = -0.15;
const APRON = 0.8;

function buildGround(house) {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), materials.ground);
  ground.name = 'ground';
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(house.width / 2, GROUND_Y, house.depth / 2);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(house.width, -GROUND_Y, house.depth), materials.slab);
  slab.position.set(house.width / 2, GROUND_Y / 2, house.depth / 2);
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(house.width + APRON * 2, 0.06, house.depth + APRON * 2),
    materials.apron,
  );
  apron.position.set(house.width / 2, GROUND_Y + 0.03, house.depth / 2);
  group.add(ground, apron, slab);
  group.traverse((o) => (o.receiveShadow = true));
  return group;
}

function buildFloors(house) {
  const group = new THREE.Group();
  for (const room of house.rooms) {
    for (const [x, z, w, d] of room.rects) {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), materials[room.floor]);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(x + w / 2, 0.003, z + d / 2);
      floor.receiveShadow = true;
      group.add(floor);
    }
  }
  return group;
}

function buildColumns(house) {
  const group = new THREE.Group();
  for (const { position: [x, z], size } of house.columns) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(size, house.wallHeight, size), materials.frame);
    column.position.set(x, house.wallHeight / 2, z);
    group.add(column);
  }
  return group;
}

function buildSkirt(skirt) {
  const { axis, start, fixed, length } = wallSpan(skirt);
  const topAt = (u) => skirt.topAt(axis === 'x' ? start + u : fixed);
  const shape = new THREE.Shape();
  shape.moveTo(0, skirt.y0);
  shape.lineTo(length, skirt.y0);
  shape.lineTo(length, topAt(length));
  shape.lineTo(0, topAt(0));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: skirt.thickness, bevelEnabled: false });
  geometry.translate(0, 0, -skirt.thickness / 2);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, materials.timber));
  placeInWall(group, skirt);
  return group;
}

function buildRoof(house) {
  const group = new THREE.Group();
  group.name = 'roof';
  const { roof, ceiling, soffit } = materials;
  for (const layer of house.roofLayers) {
    const g = slabGeometry(layer);
    const underside = layer.id === 'deck' ? ceiling : soffit;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(g.length, g.thickness, g.depth), [roof, roof, roof, underside, roof, roof]);
    slab.name = `roof-${layer.id}`;
    slab.position.set(...g.center);
    slab.rotation.z = g.angle;
    group.add(slab);
  }
  for (const skirt of roofSkirts(house)) group.add(buildSkirt(skirt));
  return group;
}

export function buildHouse(house) {
  const root = new THREE.Group();
  const structure = new THREE.Group();
  for (const wall of house.walls) structure.add(buildWall(house, wall), buildOpenings(house, wall));

  const furniture = buildItems(house.furniture.filter((item) => !item.builtIn));
  const builtIn = buildItems(house.furniture.filter((item) => item.builtIn));
  const outdoor = buildItems(house.outdoor);
  const columns = buildColumns(house);
  const roof = buildRoof(house);

  root.add(buildGround(house), buildFloors(house), structure, columns, furniture, builtIn, outdoor, roof);
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noShadow || o.material === materials.glass) return;
    o.castShadow = o.name !== 'ground';
    o.receiveShadow = true;
  });
  return { root, roof, furniture };
}

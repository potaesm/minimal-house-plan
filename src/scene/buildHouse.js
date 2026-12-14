import * as THREE from 'three';
import { boardPolygons, dadoSegments, roofSkirts, seamPositions, slabGeometry, wallSpan } from '../model/geometry.js';
import { buildItems } from './furniture.js';
import { materials } from './materials.js';
import { buildOpenings } from './openings.js';
import { buildWall, placeInWall } from './walls.js';

const GROUND_Y = -0.15;
const APRON = 0.8;

const rectPath = (path, [x, z, w, d]) => {
  path.moveTo(x, z);
  path.lineTo(x + w, z);
  path.lineTo(x + w, z + d);
  path.lineTo(x, z + d);
  return path;
};

// The floor slab, with a recess left open for every sunken room.
function buildSlab(house) {
  const shape = rectPath(new THREE.Shape(), [0, 0, house.width, house.depth]);
  for (const room of house.rooms.filter((r) => r.level < 0)) {
    for (const rect of room.rects) shape.holes.push(rectPath(new THREE.Path(), rect));
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: -GROUND_Y, bevelEnabled: false });
  geometry.rotateX(Math.PI / 2);
  return new THREE.Mesh(geometry, materials.slab);
}

function buildGround(house) {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), materials.ground);
  ground.name = 'ground';
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(house.width / 2, GROUND_Y, house.depth / 2);
  const slab = buildSlab(house);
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
      floor.position.set(x + w / 2, (room.level ?? 0) + 0.003, z + d / 2);
      floor.receiveShadow = true;
      group.add(floor);
    }
  }
  return group;
}

function buildColumns(house) {
  const group = new THREE.Group();
  for (const { position: [x, z], size } of house.columns) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(size / 2, size / 2, house.wallHeight, 32), materials.wall);
    column.position.set(x, house.wallHeight / 2, z);
    // The same brown band as the walls, wrapped round the foot of the column.
    const { bottom, top } = house.dado;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(size / 2 + 0.006, size / 2 + 0.006, top - bottom, 32), materials.dado);
    band.position.set(x, (bottom + top) / 2, z);
    group.add(column, band);
  }
  return group;
}

function buildSkirt(skirt, boards) {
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
  group.add(new THREE.Mesh(geometry, materials.timberShade));
  const depth = skirt.thickness + boards.relief * 2;
  for (const points of boardPolygons(length, skirt.y0, topAt(0), topAt(length), boards)) {
    const outline = new THREE.Shape(points.map(([u, y]) => new THREE.Vector2(u, y)));
    const board = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
    board.translate(0, 0, -depth / 2);
    group.add(new THREE.Mesh(board, materials.timber));
  }
  placeInWall(group, skirt);
  return group;
}

// A ceiling light fitting (trim, glowing lens) with the light it throws: a spot when recessed, all round when surface-mounted.
function buildLight({ type, position: [x, z], height }) {
  const disc = (radius, depth, material, y) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 24), material);
    mesh.position.set(x, y, z);
    mesh.userData.noShadow = true;
    return mesh;
  };
  const group = new THREE.Group();
  if (type === 'surface') {
    const light = new THREE.PointLight('#ffd9a8', 7, 4.2, 2);
    light.position.set(x, height - 0.35, z);
    group.add(disc(0.2, 0.04, materials.frame, height - 0.02), disc(0.17, 0.04, materials.downlight, height - 0.055), light);
    return group;
  }
  const light = new THREE.SpotLight('#ffd9a8', 18, 5, Math.PI / 4, 0.6, 2);
  light.position.set(x, height - 0.03, z);
  light.target.position.set(x, 0, z);
  // Soft fill standing in for the light bounced around the room.
  const fill = new THREE.PointLight('#ffd9a8', 3, 3.8, 2);
  fill.position.set(x, height - 0.5, z);
  group.add(disc(0.09, 0.012, materials.frame, height - 0.006), disc(0.065, 0.006, materials.downlight, height - 0.015), light, light.target, fill);
  return group;
}

// Thin painted skin just proud of the outer wall faces.
function buildDado(house) {
  const { bottom, top } = house.dado;
  const skin = 0.006;
  const group = new THREE.Group();
  for (const { face, at, from, to } of dadoSegments(house)) {
    const alongX = face === 'north' || face === 'south';
    const outward = face === 'south' || face === 'east' ? 1 : -1;
    const length = to - from;
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(alongX ? length : skin, top - bottom, alongX ? skin : length),
      materials.dado,
    );
    const across = at + (outward * skin) / 2;
    panel.position.set(alongX ? from + length / 2 : across, (bottom + top) / 2, alongX ? across : from + length / 2);
    group.add(panel);
  }
  return group;
}

function buildRoof(house) {
  const group = new THREE.Group();
  group.name = 'roof';
  const { roof, ceiling, soffit } = materials;
  for (const layer of house.roofLayers) {
    const g = slabGeometry(layer);
    const underside = layer.id === 'deck' ? ceiling : soffit;
    // The flat cap is painted the same brown as the wall band.
    const skin = layer.id === 'deck' ? materials.dado : roof;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(g.length, g.thickness, g.depth), [skin, skin, skin, underside, skin, skin]);
    slab.name = `roof-${layer.id}`;
    slab.position.set(...g.center);
    slab.rotation.z = g.angle;
    const { width, height } = house.roofSeams;
    for (const z of seamPositions(layer, house.roofSeams)) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(g.length, height, width), roof);
      seam.position.set(0, (g.thickness + height) / 2, z - g.center[2]);
      slab.add(seam);
    }
    group.add(slab);
  }
  for (const skirt of roofSkirts(house)) group.add(buildSkirt(skirt, house.skirtBoards));
  for (const light of house.lights) group.add(buildLight(light));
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

  root.add(buildGround(house), buildFloors(house), structure, buildDado(house), columns, furniture, builtIn, outdoor, roof);
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noShadow || o.material === materials.glass) return;
    o.castShadow = o.name !== 'ground';
    o.receiveShadow = true;
  });
  return { root, roof, furniture };
}

import * as THREE from 'three';
import { materials as m } from './materials.js';

function box([w, h, d], material, [x, y, z]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function cylinder(r, h, material, [x, y, z], segments = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// Each builder gets the item size and returns meshes centred on the item footprint, standing on y = 0.
// The front of the object looks towards +z.
const builders = {
  bed: ([w, h, d]) => {
    const double = w > 1.3;
    const pillowWidth = double ? w * 0.4 : w * 0.75;
    const pillowXs = double ? [-w * 0.24, w * 0.24] : [0];
    return [
      box([w, 0.3, d], m.timber, [0, 0.15, 0]),
      box([w - 0.08, h - 0.3, d - 0.08], m.linen, [0, 0.3 + (h - 0.3) / 2, 0.02]),
      box([w, 0.9, 0.06], m.timber, [0, 0.45, -d / 2 + 0.03]),
      ...pillowXs.map((x) => box([pillowWidth, 0.12, 0.38], m.rug, [x, h + 0.06, -d / 2 + 0.3])),
      box([w - 0.08, 0.03, d * 0.45], m.fabric, [0, h + 0.015, d * 0.2]),
    ];
  },
  sofa: ([w, h, d]) => [
    box([w, 0.4, d], m.fabric, [0, 0.2, 0]),
    box([w, h - 0.4, 0.2], m.fabric, [0, 0.4 + (h - 0.4) / 2, -d / 2 + 0.1]),
    box([0.18, 0.25, d - 0.2], m.fabric, [-w / 2 + 0.09, 0.525, 0.1]),
    box([0.18, 0.25, d - 0.2], m.fabric, [w / 2 - 0.09, 0.525, 0.1]),
  ],
  // L-shaped sofa bed: seat along the back with a chaise on the local +x end.
  sofaBed: ([w, h, d]) => {
    const seat = 0.8;
    return [
      box([w, 0.4, seat], m.fabric, [0, 0.2, -d / 2 + seat / 2]),
      box([0.5, 0.4, d], m.fabric, [w / 2 - 0.25, 0.2, 0]),
      box([w, h - 0.4, 0.2], m.fabric, [0, 0.4 + (h - 0.4) / 2, -d / 2 + 0.1]),
      box([0.18, 0.25, seat - 0.2], m.fabric, [-w / 2 + 0.09, 0.525, -d / 2 + 0.2 + (seat - 0.2) / 2]),
      box([w - 0.68, 0.1, seat - 0.2], m.linen, [-0.09, 0.45, -d / 2 + 0.2 + (seat - 0.2) / 2]),
      box([0.5 - 0.06, 0.1, d - 0.2], m.linen, [w / 2 - 0.25, 0.45, 0.1]),
    ];
  },
  table: ([w, h, d]) => [
    box([w, 0.05, d], m.timber, [0, h - 0.025, 0]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) =>
      box([0.05, h - 0.05, 0.05], m.frame, [sx * (w / 2 - 0.06), (h - 0.05) / 2, sz * (d / 2 - 0.06)]),
    ),
  ],
  // Two doors with handles on the front (+z). Width runs along x.
  closet: ([w, h, d]) => [
    box([w, h, d], m.wardrobe, [0, h / 2, 0]),
    ...[-1, 1].flatMap((side) => [
      box([w / 2 - 0.03, h - 0.12, 0.02], m.timber, [side * (w / 4), h / 2, d / 2 + 0.01]),
      box([0.02, 0.35, 0.02], m.frame, [side * 0.05, h / 2, d / 2 + 0.03]),
    ]),
  ],
  fridge: ([w, h, d]) => [
    box([w, h, d], m.ceramic, [0, h / 2, 0]),
    box([w - 0.02, 0.012, 0.01], m.steel, [0, h * 0.68, d / 2 + 0.005]),
    box([0.025, 0.35, 0.03], m.steel, [w / 2 - 0.07, h * 0.84, d / 2 + 0.025]),
    box([0.025, 0.5, 0.03], m.steel, [w / 2 - 0.07, h * 0.4, d / 2 + 0.025]),
  ],
  // 40-inch 16:10 TV (0.86 x 0.54 m panel) on a low cabinet; the cabinet width runs along local x.
  tv: ([w, , d]) => {
    const [panelW, panelH, panelD] = [0.86, 0.54, 0.04];
    const base = 0.4;
    return [
      box([w, base, d], m.wardrobe, [0, base / 2, 0]),
      box([0.3, 0.03, 0.16], m.frame, [0, base + 0.015, 0]),
      box([0.05, 0.05, 0.05], m.frame, [0, base + 0.055, 0]),
      box([panelW, panelH, panelD], m.frame, [0, base + 0.08 + panelH / 2, 0]),
      box([panelW - 0.03, panelH - 0.03, 0.005], m.screen, [0, base + 0.08 + panelH / 2, panelD / 2 + 0.002]),
    ];
  },
  chair: ([w, h, d]) => [
    box([w, 0.05, d], m.timber, [0, h * 0.5, 0]),
    box([w, h * 0.5, 0.04], m.timber, [0, h * 0.75, -d / 2 + 0.02]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) =>
      box([0.04, h * 0.5, 0.04], m.frame, [sx * (w / 2 - 0.03), h * 0.25, sz * (d / 2 - 0.03)]),
    ),
  ],
  rug: (size) => [box(size, m.rug, [0, size[1] / 2, 0])],
  // Dish-washing counter: sunk steel basin with gooseneck faucet, drainboard and dish rack on the local -x half,
  // two pairs of cabinet doors across the front.
  counter: ([w, h, d]) => {
    const half = w / 2;
    const body = h - 0.04;
    const doorWidth = half / 2 - 0.03;
    const topW = w + 0.02;
    const topD = d + 0.02;
    const basin = { x: -0.45, width: 0.46, depth: 0.32, drop: 0.2 };
    const bx0 = basin.x - basin.width / 2;
    const bx1 = basin.x + basin.width / 2;
    const lip = (topD - basin.depth) / 2;
    const top = (width, depth, x, z) => box([width, 0.04, depth], m.stone, [x, h - 0.02, z]);
    const wall = (sx, sz, x, z) => box([sx, basin.drop, sz], m.steel, [x, h - basin.drop / 2, z]);
    const tray = h + 0.01;
    return [
      top(bx0 + topW / 2, topD, (-topW / 2 + bx0) / 2, 0),
      top(topW / 2 - bx1, topD, (bx1 + topW / 2) / 2, 0),
      top(basin.width, lip, basin.x, topD / 2 - lip / 2),
      top(basin.width, lip, basin.x, -topD / 2 + lip / 2),
      box([basin.width, 0.01, basin.depth], m.steel, [basin.x, h - basin.drop, 0]),
      wall(0.01, basin.depth, bx0, 0),
      wall(0.01, basin.depth, bx1, 0),
      wall(basin.width, 0.01, basin.x, basin.depth / 2),
      wall(basin.width, 0.01, basin.x, -basin.depth / 2),
      box([0.22, 0.006, 0.34], m.steel, [bx1 + 0.11, h + 0.003, 0]),
      box([0.2, 0.02, 0.14], m.steel, [bx1 + 0.11, tray, 0.02]),
      ...[-2, -1, 0, 1, 2].map((i) => {
        const plate = cylinder(0.07, 0.006, m.ceramic, [bx1 + 0.11 + i * 0.035, h + 0.105, 0.02], 20);
        plate.rotation.z = Math.PI / 2;
        return plate;
      }),
      cylinder(0.017, 0.3, m.steel, [basin.x, h + 0.15, -topD / 2 + lip / 2], 12),
      box([0.03, 0.03, 0.22], m.steel, [basin.x, h + 0.3, -topD / 2 + lip / 2 + 0.1]),
      cylinder(0.014, 0.06, m.steel, [basin.x, h + 0.27, -topD / 2 + lip / 2 + 0.2], 12),
      box([0.025, 0.07, 0.015], m.steel, [bx0 + 0.04, h + 0.035, -topD / 2 + lip / 2]),
      box([w, body, d], m.timber, [0, body / 2, 0]),
      ...[-1, 1].flatMap((pair) =>
        [-1, 1].flatMap((side) => {
          const x = pair * (w / 4) + side * (half / 4);
          return [
            box([doorWidth, body - 0.1, 0.02], m.cabinetDoor, [x, body / 2, d / 2 + 0.01]),
            box([0.02, 0.25, 0.02], m.frame, [x - side * (doorWidth / 2 - 0.04), body * 0.6, d / 2 + 0.03]),
          ];
        }),
      ),
    ];
  },
  // Wall-mounted hand basin; the wall is behind it (-z).
  basin: ([w, h, d]) => [
    box([w, 0.12, d], m.ceramic, [0, h - 0.06, 0]),
    box([w - 0.1, 0.02, d - 0.1], m.steel, [0, h + 0.001, 0.02]),
    cylinder(0.02, 0.22, m.steel, [0, h - 0.34, -d / 2 + 0.05], 12),
    cylinder(0.015, 0.14, m.steel, [0, h + 0.07, -d / 2 + 0.05], 12),
    box([0.02, 0.02, 0.1], m.steel, [0, h + 0.13, -d / 2 + 0.1]),
  ],
  mirror: ([w, h, d]) => [
    box([w, h, d], m.frame, [0, h / 2, 0]),
    box([w - 0.05, h - 0.05, 0.004], m.mirror, [0, h / 2, d / 2 + 0.002]),
  ],
  // Handheld bidet sprayer in its wall holder with a hanging hose; local y = 0 is the mounting height.
  bidet: ([, , d]) => {
    const wallZ = -d / 2;
    return [
      box([0.08, 0.1, 0.012], m.steel, [0, 0.05, wallZ + 0.006]),
      box([0.05, 0.04, 0.04], m.steel, [0, 0.12, wallZ + 0.03]),
      cylinder(0.014, 0.17, m.steel, [0, 0.2, wallZ + 0.035], 12),
      cylinder(0.02, 0.03, m.ceramic, [0, 0.3, wallZ + 0.035], 12),
      cylinder(0.007, 0.3, m.frame, [0.03, -0.1, wallZ + 0.03], 8),
    ];
  },
  // Wall-mounted shower: mixer, arm and head.
  shower: ([, h, d]) => {
    const head = cylinder(0.08, 0.02, m.steel, [0, h - 0.1, -d / 2 + 0.22]);
    head.rotation.x = 0.5;
    return [
      box([0.1, 0.1, 0.06], m.steel, [0, 1.1, -d / 2 + 0.03]),
      cylinder(0.02, 0.06, m.frame, [0, 1.1, -d / 2 + 0.08], 12),
      cylinder(0.012, h - 1.1, m.steel, [0, 1.1 + (h - 1.1) / 2, -d / 2 + 0.03], 12),
      box([0.02, 0.02, 0.22], m.steel, [0, h - 0.07, -d / 2 + 0.12]),
      head,
    ];
  },
  toilet: ([w, , d]) => [
    box([w, 0.4, 0.16], m.ceramic, [0, 0.45, -d / 2 + 0.08]),
    cylinder(w / 2 - 0.01, 0.4, m.ceramic, [0, 0.2, -d / 2 + 0.16 + (w / 2 - 0.01)]),
  ],
  curb: ([w, h, d]) => [box([w, h, d], m.stone, [0, h / 2, 0])],
  drain: ([w, h]) => [cylinder(w / 2, h, m.steel, [0, h / 2, 0], 16)],
  // Wall-mounted split air conditioner; local y = 0 is the mounting height.
  aircon: ([w, h, d]) => [
    box([w, h, d], m.ceramic, [0, h / 2, 0]),
    box([w - 0.1, 0.03, 0.02], m.frame, [0, h * 0.2, d / 2 + 0.005]),
    box([0.04, 0.012, 0.01], m.screen, [w / 2 - 0.1, h * 0.65, d / 2 + 0.005]),
  ],
  // Outdoor condenser unit with a round fan grille on the front (+z).
  condenser: ([w, h, d]) => {
    const fan = cylinder(h * 0.4, 0.02, m.screen, [-w * 0.12, h / 2, d / 2], 24);
    fan.rotation.x = Math.PI / 2;
    return [
      box([w, 0.05, d], m.steel, [0, 0.025, 0]),
      box([w, h - 0.05, d], m.ceramic, [0, 0.05 + (h - 0.05) / 2, 0]),
      fan,
      box([0.05, h * 0.7, 0.02], m.frame, [w * 0.32, h / 2, d / 2 + 0.005]),
    ];
  },
  paver: ([w, h, d]) => [box([w, h, d], m.stone, [0, h / 2 - 0.14, 0])],
  plant: ([w, h]) => {
    const parts = [cylinder(w / 2, 0.4, m.pot, [0, 0.2, 0])];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, h - 0.4, 8), m.leaf);
      leaf.position.set(Math.cos(a) * 0.1, 0.4 + (h - 0.4) / 2 - 0.05, Math.sin(a) * 0.1);
      leaf.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      parts.push(leaf);
    }
    return parts;
  },
};

export function buildItems(items) {
  const group = new THREE.Group();
  for (const item of items) {
    const [w, h, d] = item.size;
    const sideways = item.facing === 'west' || item.facing === 'east';
    const item3d = new THREE.Group();
    item3d.name = item.id;
    item3d.add(...builders[item.kind](sideways ? [d, h, w] : item.size));
    item3d.position.set(item.position[0], item.elevation ?? 0, item.position[1]);
    item3d.rotation.y = { north: Math.PI, west: -Math.PI / 2, east: Math.PI / 2 }[item.facing] ?? 0;
    group.add(item3d);
  }
  return group;
}

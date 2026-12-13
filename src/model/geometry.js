// Pure helpers over the HOUSE data (no Three.js) so they can be unit-tested and shared by 3D and drawings.

export function wallSpan(wall) {
  const [x1, z1] = wall.from;
  const [x2, z2] = wall.to;
  const axis = z1 === z2 ? 'x' : 'z';
  const [a, b, fixed] = axis === 'x' ? [x1, x2, z1] : [z1, z2, x1];
  const start = Math.min(a, b);
  const end = Math.max(a, b);
  return { axis, start, end, length: end - start, fixed };
}

export const isGap = (opening) => !opening.sill;

export function wallOpenings(wall) {
  const { start } = wallSpan(wall);
  return wall.openings
    .map((o) => {
      const sill = o.sill ?? 0;
      const from = o.center - o.width / 2 - start;
      return { ...o, sill, from, to: from + o.width };
    })
    .sort((a, b) => a.from - b.from);
}

export const wallColliders = (house) =>
  house.walls.flatMap((wall) => {
    const { axis, length, start, fixed } = wallSpan(wall);
    const gaps = wallOpenings(wall).filter(isGap);
    const solids = [];
    let cursor = 0;
    for (const gap of gaps) {
      if (gap.from > cursor) solids.push([cursor, gap.from]);
      cursor = gap.to;
    }
    if (cursor < length) solids.push([cursor, length]);
    const half = wall.thickness / 2;
    return solids.map(([a, b]) =>
      axis === 'x'
        ? { minX: start + a, maxX: start + b, minZ: fixed - half, maxZ: fixed + half }
        : { minX: fixed - half, maxX: fixed + half, minZ: start + a, maxZ: start + b },
    );
  });

export const furnitureColliders = (house) =>
  [
    ...house.furniture,
    ...house.outdoor,
    ...house.columns.map((c) => ({ position: c.position, size: [c.size, house.wallHeight, c.size] })),
  ]
    .filter((item) => item.solid !== false)
    .map((item) => item.collider ?? item)
    .map(({ position: [x, z], size: [w, , d] }) => ({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    }));

export const WALKER_RADIUS = 0.2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const touches = (x, z, radius, colliders) =>
  colliders.some((c) => {
    const dx = x - clamp(x, c.minX, c.maxX);
    const dz = z - clamp(z, c.minZ, c.maxZ);
    return dx * dx + dz * dz < radius * radius;
  });

// Moves one axis at a time so the walker slides along walls instead of sticking.
export function moveWithCollisions({ x, z }, dx, dz, colliders, radius) {
  const nx = touches(x + dx, z, radius, colliders) ? x : x + dx;
  const nz = touches(nx, z + dz, radius, colliders) ? z : z + dz;
  return { x: nx, z: nz };
}

const inRect = (x, z, [rx, rz, w, d]) => x >= rx && x <= rx + w && z >= rz && z <= rz + d;

export function roomAt(house, x, z) {
  if (x < 0 || x > house.width || z < 0 || z > house.depth) return null;
  return house.rooms.find((room) => room.rects.some((r) => inRect(x, z, r))) ?? null;
}

export const roomArea = (room) => room.rects.reduce((sum, [, , w, d]) => sum + w * d, 0);

export const layerBottomAt = (layer, x) =>
  layer.bottom[0] + ((layer.bottom[1] - layer.bottom[0]) * (x - layer.x[0])) / (layer.x[1] - layer.x[0]);

// Box size, tilt and centre for a roof layer (a slab tilted about the z axis).
export function slabGeometry(layer) {
  const [x0, x1] = layer.x;
  const [z0, z1] = layer.z;
  const angle = Math.atan2(layer.bottom[1] - layer.bottom[0], x1 - x0);
  const midBottom = (layer.bottom[0] + layer.bottom[1]) / 2;
  return {
    angle,
    length: (x1 - x0) / Math.cos(angle),
    depth: z1 - z0,
    thickness: layer.thickness,
    center: [
      (x0 + x1) / 2 - (Math.sin(angle) * layer.thickness) / 2,
      midBottom + (Math.cos(angle) * layer.thickness) / 2,
      (z0 + z1) / 2,
    ],
  };
}

export const roofTop = (house) => Math.max(...house.roofLayers.map((l) => Math.max(...l.bottom) + l.thickness));

// Solid panels that close the gap between the flat cap and each raised roof layer on all four sides.
export function roofSkirts(house, thickness = 0.1, inset = 0.05) {
  const deck = house.roofLayers.find((l) => l.id === 'deck');
  const y0 = deck.bottom[1] + deck.thickness;
  const [z0, z1] = [deck.z[0] + inset, deck.z[1] - inset];
  return house.roofLayers
    .filter((l) => l.id !== 'deck')
    .flatMap((layer) => {
      const [xa, xb] = [Math.max(layer.x[0], deck.x[0]) + inset, Math.min(layer.x[1], deck.x[1]) - inset];
      const common = { layer: layer.id, thickness, y0, topAt: (x) => layerBottomAt(layer, x) + 0.02 };
      return [
        { ...common, id: `${layer.id}-north`, from: [xa, z0], to: [xb, z0] },
        { ...common, id: `${layer.id}-south`, from: [xa, z1], to: [xb, z1] },
        { ...common, id: `${layer.id}-west`, from: [xa, z0], to: [xa, z1] },
        { ...common, id: `${layer.id}-east`, from: [xb, z0], to: [xb, z1] },
      ];
    });
}

export function roofExtent(house) {
  const xs = house.roofLayers.flatMap((l) => l.x);
  const zs = house.roofLayers.flatMap((l) => l.z);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

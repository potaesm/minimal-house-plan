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

const solidBoxes = (items) =>
  items
    .filter((item) => item.solid !== false)
    .map((item) => item.collider ?? item)
    .map(({ position: [x, z], size: [w, , d] }) => ({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    }));

// Loose furniture can be hidden; built-in items, outdoor items and columns are always there.
export const looseFurnitureColliders = (house) => solidBoxes(house.furniture.filter((item) => !item.builtIn));

export const fixedColliders = (house) =>
  solidBoxes([
    ...house.furniture.filter((item) => item.builtIn),
    ...house.outdoor,
    ...house.columns.map((c) => ({ position: c.position, size: [c.size, house.wallHeight, c.size] })),
  ]);

export const furnitureColliders = (house) => [...looseFurnitureColliders(house), ...fixedColliders(house)];

export const floorLevelAt = (house, x, z) => roomAt(house, x, z)?.level ?? 0;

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

const walkable = (x, z, radius, colliders) => !touches(x, z, radius, colliders);

const clearLine = (a, b, radius, colliders) => {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!walkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, radius, colliders)) return false;
  }
  return true;
};

// Shortest walkable path (grid A*, then straightened) from `from` to `to`; null when the goal is unreachable.
// A goal inside furniture or a wall moves to the nearest free spot.
export function findPath(from, to, colliders, radius, cell = 0.1) {
  const pad = 1.5;
  const xs = [from.x, to.x, ...colliders.flatMap((c) => [c.minX, c.maxX])];
  const zs = [from.z, to.z, ...colliders.flatMap((c) => [c.minZ, c.maxZ])];
  const x0 = Math.min(...xs) - pad;
  const z0 = Math.min(...zs) - pad;
  const cols = Math.ceil((Math.max(...xs) + pad - x0) / cell) + 1;
  const rows = Math.ceil((Math.max(...zs) + pad - z0) / cell) + 1;
  const toCell = (p) => [Math.round((p.x - x0) / cell), Math.round((p.z - z0) / cell)];
  const toPoint = ([i, j]) => ({ x: x0 + i * cell, z: z0 + j * cell });
  const free = new Map();
  const isFree = (i, j) => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return false;
    const key = j * cols + i;
    if (!free.has(key)) free.set(key, walkable(x0 + i * cell, z0 + j * cell, radius, colliders));
    return free.get(key);
  };

  const start = toCell(from);
  let goal = toCell(to);
  if (!isFree(...goal)) {
    let best = null;
    const reach = Math.round(1.5 / cell);
    for (let dj = -reach; dj <= reach; dj++) {
      for (let di = -reach; di <= reach; di++) {
        const d = di * di + dj * dj;
        if ((!best || d < best.d) && isFree(goal[0] + di, goal[1] + dj)) best = { d, cell: [goal[0] + di, goal[1] + dj] };
      }
    }
    if (!best) return null;
    goal = best.cell;
  }

  const key = (i, j) => j * cols + i;
  const cost = new Map([[key(...start), 0]]);
  const parent = new Map();
  const heap = [[0, start]];
  const push = (item) => {
    heap.push(item);
    let n = heap.length - 1;
    while (n > 0 && heap[(n - 1) >> 1][0] > heap[n][0]) {
      [heap[(n - 1) >> 1], heap[n]] = [heap[n], heap[(n - 1) >> 1]];
      n = (n - 1) >> 1;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let n = 0;
      for (;;) {
        let m = n;
        for (const c of [2 * n + 1, 2 * n + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c;
        if (m === n) break;
        [heap[m], heap[n]] = [heap[n], heap[m]];
        n = m;
      }
    }
    return top;
  };

  let found = false;
  while (heap.length) {
    const [, [i, j]] = pop();
    if (i === goal[0] && j === goal[1]) {
      found = true;
      break;
    }
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const [ni, nj] = [i + di, j + dj];
        if (!isFree(ni, nj) || (di && dj && !(isFree(i + di, j) && isFree(i, j + dj)))) continue;
        const next = cost.get(key(i, j)) + (di && dj ? 1.414 : 1);
        if (next >= (cost.get(key(ni, nj)) ?? Infinity)) continue;
        cost.set(key(ni, nj), next);
        parent.set(key(ni, nj), [i, j]);
        push([next + Math.hypot(goal[0] - ni, goal[1] - nj), [ni, nj]]);
      }
    }
  }
  if (!found) return null;

  const cells = [goal];
  while (parent.has(key(...cells[0]))) cells.unshift(parent.get(key(...cells[0])));
  const points = cells.map(toPoint);
  points[0] = { x: from.x, z: from.z };

  const path = [points[0]];
  let anchor = 0;
  while (anchor < points.length - 1) {
    let far = anchor + 1;
    for (let k = points.length - 1; k > anchor + 1; k--) {
      if (clearLine(points[anchor], points[k], radius, colliders)) {
        far = k;
        break;
      }
    }
    path.push(points[far]);
    anchor = far;
  }
  return path.slice(1);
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

// z positions of a layer's seams: one along each edge and the rest spread evenly at about `spacing`.
export function seamPositions(layer, { spacing, width }) {
  const [z0, z1] = layer.z;
  if (!layer.seams) return [];
  const span = z1 - z0 - width;
  const count = Math.round(span / spacing);
  return Array.from({ length: count + 1 }, (_, i) => z0 + width / 2 + (span * i) / count);
}

// Keeps the part of a polygon of [u, y] points on one side of a horizontal line.
function clipAtHeight(points, y, keepAbove) {
  const inside = ([, v]) => (keepAbove ? v >= y : v <= y);
  return points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const kept = inside(p) ? [p] : [];
    if (inside(p) !== inside(q)) kept.push([p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y]);
    return kept;
  });
}

// Level boards filling a panel whose top edge slopes from `top0` to `top1`; each board is a polygon of [u, y] points.
export function boardPolygons(length, y0, top0, top1, { spacing, width }) {
  const panel = [[0, y0], [length, y0], [length, top1], [0, top0]];
  const boards = [];
  for (let y = y0; y < Math.max(top0, top1) - 0.01; y += spacing) {
    const board = clipAtHeight(clipAtHeight(panel, y, true), y + width, false);
    if (board.length > 2) boards.push(board);
  }
  return boards;
}

// The painted stretches of each dado run, leaving out any opening that reaches down into the band.
export function dadoSegments(house) {
  return house.dado.runs.flatMap((run) => {
    const wall = house.walls.find((w) => w.id === run.wall);
    const { start } = wallSpan(wall);
    const gaps = wallOpenings(wall)
      .filter((o) => o.sill < house.dado.top)
      .map((o) => [start + o.from, start + o.to]);
    let cursor = run.from;
    const segments = [];
    for (const [a, b] of gaps) {
      if (a > cursor) segments.push({ ...run, from: cursor, to: Math.min(a, run.to) });
      cursor = Math.max(cursor, b);
    }
    if (cursor < run.to) segments.push({ ...run, from: cursor });
    return segments;
  });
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
      const [xa, xb] = [layer.panelStart ?? Math.max(layer.x[0], deck.x[0]) + inset, Math.min(layer.x[1], deck.x[1]) - inset];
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

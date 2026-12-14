import { describe, expect, it } from 'vitest';
import { HOUSE } from '../data/house.js';
import {
  boardPolygons,
  dadoSegments,
  findPath,
  floorLevelAt,
  furnitureColliders,
  isGap,
  layerBottomAt,
  moveWithCollisions,
  roofSkirts,
  roomArea,
  seamPositions,
  WALKER_RADIUS,
  roomAt,
  wallColliders,
  wallOpenings,
  wallSpan,
} from './geometry.js';

const colliders = [...wallColliders(HOUSE), ...furnitureColliders(HOUSE)];

function walk(from, to, steps = 200) {
  let p = { ...from };
  const dx = (to.x - from.x) / steps;
  const dz = (to.z - from.z) / steps;
  for (let i = 0; i < steps; i++) p = moveWithCollisions(p, dx, dz, colliders, WALKER_RADIUS);
  return p;
}

describe('house data', () => {
  it('lays level boards that follow a sloping top edge', () => {
    const boards = boardPolygons(2, 0, 0.3, 0.1, { spacing: 0.1, width: 0.07 });
    expect(boards).toHaveLength(3);
    for (const [u, y] of boards.flat()) expect(y).toBeLessThanOrEqual(0.3 - u * 0.1 + 1e-9);
  });

  it('stops the painted band at the doors', () => {
    const east = dadoSegments(HOUSE).filter((s) => s.wall === 'east');
    expect(east.map((s) => [s.from, s.to].map((v) => +v.toFixed(2)))).toEqual([[0, 1.95], [2.75, 5]]);
  });

  it('spreads roof seams evenly from edge to edge', () => {
    const layer = HOUSE.roofLayers.find((l) => l.id === 'main');
    const seams = seamPositions(layer, HOUSE.roofSeams);
    expect(seams[0]).toBeCloseTo(layer.z[0] + HOUSE.roofSeams.width / 2);
    expect(seams.at(-1)).toBeCloseTo(layer.z[1] - HOUSE.roofSeams.width / 2);
  });

  it('keeps the shower floor below the toilet floor', () => {
    expect(floorLevelAt(HOUSE, 5.2, 3.6)).toBe(0);
    expect(floorLevelAt(HOUSE, 5.2, 4.45)).toBeLessThan(0);
  });

  it('stacks the roof layers without them touching', () => {
    const layers = HOUSE.roofLayers;
    layers.forEach((a, i) =>
      layers.slice(i + 1).forEach((b) => {
        const lo = Math.max(a.x[0], b.x[0]);
        const hi = Math.min(a.x[1], b.x[1]);
        if (lo >= hi) return;
        const gaps = [lo, hi].map((x) => {
          const [upper, lower] = layerBottomAt(a, x) > layerBottomAt(b, x) ? [a, b] : [b, a];
          return layerBottomAt(upper, x) - (layerBottomAt(lower, x) + lower.thickness);
        });
        gaps.forEach((gap) => expect(gap, `${a.id} vs ${b.id}`).toBeGreaterThan(0));
      }),
    );
  });

  it('closes the gap under every raised roof layer on all four sides', () => {
    const skirts = roofSkirts(HOUSE);
    expect(skirts.length).toBe(8);
    for (const s of skirts) {
      expect(s.topAt(s.from[0])).toBeGreaterThan(s.y0);
      expect(s.topAt(s.to[0])).toBeGreaterThan(s.y0);
    }
  });

  it('keeps every opening inside its wall and below the ceiling', () => {
    for (const wall of HOUSE.walls) {
      const { length } = wallSpan(wall);
      for (const o of wallOpenings(wall)) {
        expect(o.from, `${wall.id} opening start`).toBeGreaterThanOrEqual(0.05);
        expect(o.to, `${wall.id} opening end`).toBeLessThanOrEqual(length - 0.05);
        expect(o.sill + o.height).toBeLessThan(HOUSE.wallHeight);
      }
    }
  });

  it('does not overlap openings on the same wall', () => {
    for (const wall of HOUSE.walls) {
      const list = wallOpenings(wall);
      list.slice(1).forEach((o, i) => expect(o.from, wall.id).toBeGreaterThanOrEqual(list[i].to));
    }
  });

  it('gives every door a swing side and hinge', () => {
    const doors = HOUSE.walls.flatMap((w) => w.openings).filter((o) => o.type === 'door');
    expect(doors.length).toBe(3);
    for (const d of doors) expect(d.swing && d.hinge).toBeTruthy();
  });

  it('keeps rooms inside the footprint and not overlapping each other', () => {
    const rects = HOUSE.rooms.flatMap((r) => r.rects.map((rect) => ({ id: r.id, rect })));
    for (const { id, rect: [x, z, w, d] } of rects) {
      expect(x, id).toBeGreaterThanOrEqual(0);
      expect(z, id).toBeGreaterThanOrEqual(0);
      expect(x + w, id).toBeLessThanOrEqual(HOUSE.width);
      expect(z + d, id).toBeLessThanOrEqual(HOUSE.depth);
    }
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach((b) => {
        const [ax, az, aw, ad] = a.rect;
        const [bx, bz, bw, bd] = b.rect;
        const e = 1e-9;
        const overlap = ax < bx + bw - e && bx < ax + aw - e && az < bz + bd - e && bz < az + ad - e;
        expect(overlap, `${a.id} vs ${b.id}`).toBe(false);
      }),
    );
  });

  it('keeps furniture out of walls', () => {
    for (const item of furnitureColliders(HOUSE).slice(0, HOUSE.furniture.length)) {
      for (const wall of wallColliders(HOUSE)) {
        const e = 1e-9;
        const overlap =
          item.minX < wall.maxX - e && wall.minX < item.maxX - e && item.minZ < wall.maxZ - e && wall.minZ < item.maxZ - e;
        expect(overlap).toBe(false);
      }
    }
  });
});

describe('rooms', () => {
  it('finds the room at a point', () => {
    expect(roomAt(HOUSE, 1.6, 3.5)?.id).toBe('bedroom');
    expect(roomAt(HOUSE, 5.2, 4.0)?.id).toBe('toilet');
    expect(roomAt(HOUSE, 4.0, 1.0)?.id).toBe('living');
    expect(roomAt(HOUSE, -2, 1)).toBeNull();
  });

  it('computes areas', () => {
    expect(roomArea(HOUSE.rooms.find((r) => r.id === 'bedroom'))).toBeCloseTo(7.56, 1);
  });

  it('has a spawn point that is not blocked', () => {
    for (const v of HOUSE.viewpoints) {
      const p = moveWithCollisions({ x: v.position[0], z: v.position[1] }, 0, 0, colliders, WALKER_RADIUS);
      expect(p).toEqual({ x: v.position[0], z: v.position[1] });
    }
  });
});

describe('collisions', () => {
  it('lets you walk through the open porch and the recessed glass door', () => {
    const end = walk({ x: -2, z: 1.55 }, { x: 2.4, z: 1.55 });
    expect(end.x).toBeCloseTo(2.4, 1);
  });

  it('blocks the glass wall beside the sliding door opening', () => {
    const end = walk({ x: 0.8, z: 0.28 }, { x: 2.4, z: 0.1 });
    expect(end.x).toBeLessThan(1.5);
  });

  it('blocks walking through a solid wall', () => {
    const end = walk({ x: -2, z: 3.9 }, { x: 1, z: 3.9 });
    expect(end.x).toBeLessThan(0);
  });

  it('lets you walk through the bedroom door', () => {
    const end = walk({ x: 2.5, z: 1.6 }, { x: 2.5, z: 3.0 });
    expect(end.z).toBeCloseTo(3.0, 1);
  });

  it('blocks the bedroom north wall away from the door', () => {
    expect(walk({ x: 1.0, z: 1.6 }, { x: 1.0, z: 3.0 }).z).toBeLessThan(2.0);
  });

  it('blocks the wall next to the bedroom door', () => {
    const end = walk({ x: 3.6, z: 4.0 }, { x: 2.0, z: 4.0 });
    expect(end.x).toBeGreaterThan(3.0);
  });

  it('lets you go through the east door and the toilet door', () => {
    expect(walk({ x: 7, z: 2.35 }, { x: 5.4, z: 2.35 }).x).toBeCloseTo(5.4, 1);
    expect(walk({ x: 5.02, z: 2.5 }, { x: 5.02, z: 3.7 }).z).toBeCloseTo(3.7, 1);
  });

  it('lets you walk past the toilet and basin and step over the kerb into the shower zone', () => {
    expect(walk({ x: 5.02, z: 3.7 }, { x: 5.02, z: 4.5 }).z).toBeCloseTo(4.5, 1);
  });

  it('slides along a wall instead of sticking', () => {
    const end = walk({ x: 4.0, z: 3.5 }, { x: 5.0, z: 4.3 });
    expect(end.x).toBeLessThan(4.3);
    expect(end.z).toBeGreaterThan(3.9);
  });

  it('only counts isGap for openings without a sill', () => {
    expect(isGap({ sill: 0 })).toBe(true);
    expect(isGap({ sill: 1 })).toBe(false);
  });
});

describe('findPath', () => {
  const length = (from, path) => path.reduce((sum, p, i) => sum + Math.hypot(p.x - (path[i - 1] ?? from).x, p.z - (path[i - 1] ?? from).z), 0);

  it('goes through the bedroom door instead of the wall', () => {
    const from = { x: 2.5, z: 1.6 };
    const path = findPath(from, { x: 2.2, z: 2.7 }, colliders, WALKER_RADIUS);
    expect(path).not.toBeNull();
    const end = path.at(-1);
    expect(end.x).toBeCloseTo(2.2, 1);
    expect(end.z).toBeCloseTo(2.7, 1);
    const arrived = path.reduce((p, point) => walk(p, point), from);
    expect(arrived.x).toBeCloseTo(2.2, 1);
    expect(arrived.z).toBeCloseTo(2.7, 1);
  });

  it('finds the way into the toilet through its narrow door', () => {
    expect(findPath({ x: 5.0, z: 2.5 }, { x: 5.0, z: 3.7 }, colliders, WALKER_RADIUS)).not.toBeNull();
  });

  it('moves a goal inside furniture to the nearest free spot', () => {
    const path = findPath({ x: 2.5, z: 1.6 }, { x: 0.97, z: 3.1 }, colliders, WALKER_RADIUS);
    expect(path).not.toBeNull();
    const end = path.at(-1);
    expect(walk(end, end, 1)).toEqual(end);
  });

  it('is a straight line in open space', () => {
    const from = { x: -3, z: 1 };
    const path = findPath(from, { x: -1, z: 1 }, colliders, WALKER_RADIUS);
    expect(path).toHaveLength(1);
    expect(length(from, path)).toBeCloseTo(2, 1);
  });
});

import { roofSkirts, roofTop, wallOpenings, wallSpan } from '../model/geometry.js';
import { openingSchedule } from './marks.js';
import { SHEET, createSheet, drawingAreaMidY } from './sheet.js';
import { INK, MUTED, dimension, line, rect, svg, tag, text } from './svg.js';

export const ELEVATIONS = [
  { side: 'south', title: 'South elevation', number: 'A-201' },
  { side: 'west', title: 'West elevation (front)', number: 'A-202' },
  { side: 'north', title: 'North elevation', number: 'A-203' },
  { side: 'east', title: 'East elevation', number: 'A-204' },
];

// Horizontal position of a plan coordinate as seen from outside that side.
const project = {
  south: (house, x) => x,
  north: (house, x) => house.width - x,
  west: (house, z) => z,
  east: (house, z) => house.depth - z,
};

const ROOF_FILL = '#33373c';
const quad = (pts) => pts.map(([x, y]) => `${x},${-y}`).join(' ');

export function createElevation(house, side, title, number) {
  const alongX = side === 'south' || side === 'north';
  const span = alongX ? house.width : house.depth;
  const proj = (v) => project[side](house, v);
  const top = roofTop(house);
  const H = house.wallHeight;
  const { markOf } = openingSchedule(house);

  const walls = house.walls.filter((w) => w.side === side);
  const openings = walls.flatMap((wall) =>
    wallOpenings(wall).map((o) => ({ ...o, recessed: wall.recessed, c: proj(o.center) })),
  );
  const recessedAreas = walls
    .filter((w) => w.recessed)
    .map((w) => [proj(w.from[1]), proj(w.to[1])].sort((a, b) => a - b));

  const open = openSpans(walls, span, proj);

  const children = [
    rect(-1.5, 0, span + 3, 0.8, { fill: '#e9efe5' }),
    rect(0, -H, span, H, { fill: '#f3f0e9', stroke: INK, 'stroke-width': 0.025 }),
    ...[...recessedAreas, ...open].map(([a, b]) => rect(a, -H, b - a, H, { fill: '#e2ddd0' })),
    ...house.columns.map((c) => columnShape(c, house, side)),
    ...openings.map(openingShape),
    ...(alongX ? roofAlongX(house, side) : roofAcross(house, side)),
    line(-1.4, 0, span + 1.4, 0, { 'stroke-width': 0.04 }),
    ...openings.map((o) => tag(o.c, -(o.sill + o.height) - 0.35, markOf(o))),
    dimension([span, 0], [span, -H], `${H.toFixed(2)} m`, 0.9),
    dimension([0, 0], [span, 0], `${span.toFixed(2)} m`, 0.55),
    levelMark(-1.3, 0, '±0.000', 'FFL'),
    levelMark(-1.3, -H, `+${H.toFixed(3)}`, 'Top of wall'),
    levelMark(-1.3, -top, `+${top.toFixed(3)}`, 'Top of roof'),
    text(span / 2, 1.1, `${title.toUpperCase()}   ${SHEET.scale}`, { 'font-weight': 700, 'font-size': 0.26 }),
    line(span / 2 - 1.5, 1.25, span / 2 + 1.5, 1.25, { 'stroke-width': 0.03 }),
  ];
  return createSheet(house, {
    title,
    number,
    content: children,
    origin: [6.5 - span / 2, drawingAreaMidY() + (top + 1.4) / 2 - 0.9],
    side: [
      text(13.2, 1.2, 'GENERAL NOTES', { 'font-size': 0.2, 'font-weight': 700, 'text-anchor': 'start' }),
      ...[
        'Dimensions in metres; levels relative to FFL ±0.000.',
        'Marks refer to the opening schedule on sheet A-101.',
        'Roof is shown as seen from this side; see the plan for the roof outline.',
        'Structure, services and finishes to be confirmed by the engineer.',
      ].map((n, i) => text(13.2, 1.6 + i * 0.3, `${i + 1}. ${n}`, { 'font-size': 0.14, 'text-anchor': 'start' })),
    ],
  });
}

// Level marker: triangle on a short line, with the level and its name.
function levelMark(x, y, level, name) {
  return svg('g', {}, [
    line(x - 0.2, y, x + 1.7, y, { stroke: MUTED, 'stroke-width': 0.012 }),
    svg('path', { d: `M ${x} ${y} l -0.1 -0.17 l 0.2 0 Z`, fill: INK }),
    text(x + 0.2, y - 0.08, `${level}  ${name}`, { 'font-size': 0.13, 'text-anchor': 'start' }),
  ]);
}

// Parts of the facade not covered by any wall (an open porch side).
function openSpans(walls, span, proj) {
  const ranges = walls
    .map((w) => [proj(w.from[w.from[0] === w.to[0] ? 1 : 0]), proj(w.to[w.from[0] === w.to[0] ? 1 : 0])].sort((a, b) => a - b))
    .sort((a, b) => a[0] - b[0]);
  const gaps = [];
  let cursor = 0;
  for (const [a, b] of ranges) {
    if (a > cursor + 0.01) gaps.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < span - 0.01) gaps.push([cursor, span]);
  return gaps;
}

function columnShape({ position: [x, z], size }, house, side) {
  const c = { south: x, north: house.width - x, west: z, east: house.depth - z }[side];
  return rect(c - size / 2, -house.wallHeight, size, house.wallHeight, { fill: INK });
}

function roofAlongX(house, side) {
  const mapX = (x) => (side === 'south' ? x : house.width - x);
  const layers = house.roofLayers.map((layer) => {
    const [x0, x1] = layer.x;
    const [b0, b1] = layer.bottom;
    const t = layer.thickness;
    return svg('polygon', {
      points: quad([[mapX(x0), b0], [mapX(x1), b1], [mapX(x1), b1 + t], [mapX(x0), b0 + t]]),
      fill: ROOF_FILL,
      stroke: '#fff',
      'stroke-width': 0.012,
    });
  });
  return [...skirtShapes(house, 'x', mapX), ...layers];
}

// Seen end-on, each layer is a band; the nearest layer is drawn last.
const SKIRT_FILL = '#a8764a';

// Side panels that close the roof gaps: seen along x as slanted bands, seen end-on as plain bands.
function skirtShapes(house, axis, mapX) {
  return roofSkirts(house)
    .filter((s) => wallSpan(s).axis === axis)
    .map((s) => {
      const { start, end, fixed } = wallSpan(s);
      if (axis === 'x') {
        const [a, b] = [mapX(start), mapX(end)];
        return svg('polygon', { points: quad([[a, s.y0], [b, s.y0], [b, s.topAt(end)], [a, s.topAt(start)]]), fill: SKIRT_FILL });
      }
      const [a, b] = [mapX(start), mapX(end)].sort((p, q) => p - q);
      return rect(a, -s.topAt(fixed), b - a, s.topAt(fixed) - s.y0, { fill: SKIRT_FILL });
    });
}

function roofAcross(house, side) {
  const order = [...house.roofLayers].sort((a, b) => (side === 'west' ? b.x[0] - a.x[0] : a.x[1] - b.x[1]));
  const mapZ = side === 'west' ? (z) => z : (z) => house.depth - z;
  const bands = order.map((layer, i) => {
    const [z0, z1] = layer.z;
    const [a, b] = side === 'west' ? [z0, z1] : [house.depth - z1, house.depth - z0];
    const low = Math.min(...layer.bottom);
    const high = Math.max(...layer.bottom) + layer.thickness;
    return rect(a, -high, b - a, high - low, {
      fill: ['#33373c', '#4a4f55', '#5f656c'][i % 3],
      stroke: '#fff',
      'stroke-width': 0.012,
    });
  });
  return [...skirtShapes(house, 'z', mapZ), ...bands];
}

function openingShape(o) {
  const w = o.to - o.from;
  const topY = o.sill + o.height;
  const isDoor = o.type === 'door';
  const isVent = o.type === 'vent';
  const parts = [
    rect(o.c - w / 2, -topY, w, o.height, {
      fill: isDoor ? '#a8764a' : isVent ? '#e4e4e4' : '#cfe8f5',
      stroke: INK,
      'stroke-width': 0.02,
    }),
  ];
  if (isVent) {
    for (let i = 1; i < 4; i++) parts.push(line(o.c - w / 2, -(o.sill + (o.height * i) / 4), o.c + w / 2, -(o.sill + (o.height * i) / 4), { stroke: MUTED, 'stroke-width': 0.015 }));
  } else if (!isDoor) {
    parts.push(line(o.c, -o.sill, o.c, -topY, { stroke: MUTED, 'stroke-width': 0.015 }));
  }
  return svg('g', {}, parts);
}

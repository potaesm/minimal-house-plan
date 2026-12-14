import { isGap, roofExtent, roomArea, wallOpenings, wallSpan } from '../model/geometry.js';
import { t } from '../i18n/index.js';
import { openingSchedule } from './marks.js';
import { SHEET, createSheet, drawingAreaMidY } from './sheet.js';
import { INK, MUTED, dimension, line, rect, svg, table, tag, text } from './svg.js';

export const APRON = 0.8;
const APRON_FILL = '#d8d0c2';
const FLOOR_FILL = { wood: '#f1e6d4', tile: '#e4ebee', wet: '#cfdde4' };

function wallSolids(wall) {
  const { axis, start, length, fixed } = wallSpan(wall);
  const half = wall.thickness / 2;
  const gaps = wallOpenings(wall).filter(isGap);
  const spans = [];
  let cursor = 0;
  for (const g of gaps) {
    if (g.from > cursor) spans.push([cursor, g.from]);
    cursor = g.to;
  }
  if (cursor < length) spans.push([cursor, length]);
  return spans.map(([a, b]) =>
    axis === 'x'
      ? rect(start + a, fixed - half, b - a, wall.thickness, { fill: INK })
      : rect(fixed - half, start + a, wall.thickness, b - a, { fill: INK }),
  );
}

function openingSymbol(house, wall, o) {
  const { axis, start, fixed } = wallSpan(wall);
  const half = wall.thickness / 2;
  const at = (u, across = 0) => (axis === 'x' ? [start + u, fixed + across] : [fixed + across, start + u]);
  const [x0, y0] = at(o.from, -half);
  const [x1, y1] = at(o.to, half);
  const box = rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), {
    fill: '#fff',
    stroke: INK,
    'stroke-width': 0.02,
  });
  if (o.type === 'door') return doorSwing(house, wall, o);
  const lineAt = (across, width) => {
    const [p, q] = [at(o.from, across), at(o.to, across)];
    return line(p[0], p[1], q[0], q[1], { stroke: '#2f80c8', 'stroke-width': width });
  };
  if (o.type === 'glass-door') return svg('g', {}, [box, lineAt(-half / 3, 0.025), lineAt(half / 3, 0.025)]);
  return svg('g', {}, [box, lineAt(0, 0.03)]);
}

function doorSwing(house, wall, o) {
  const { axis, start, fixed } = wallSpan(wall);
  const width = o.to - o.from;
  const hingeU = o.hinge === 'start' ? o.from : o.to;
  const along = o.hinge === 'start' ? 1 : -1;
  const side = o.swing === 'positive' ? 1 : -1;
  const dirAlong = axis === 'x' ? [along, 0] : [0, along];
  const dirSide = axis === 'x' ? [0, side] : [side, 0];
  const hinge = axis === 'x' ? [start + hingeU, fixed] : [fixed, start + hingeU];
  const theta = (house.doorOpenDeg * Math.PI) / 180;
  const closed = [hinge[0] + dirAlong[0] * width, hinge[1] + dirAlong[1] * width];
  const open = [
    hinge[0] + (dirAlong[0] * Math.cos(theta) + dirSide[0] * Math.sin(theta)) * width,
    hinge[1] + (dirAlong[1] * Math.cos(theta) + dirSide[1] * Math.sin(theta)) * width,
  ];
  const cross = (closed[0] - hinge[0]) * (open[1] - hinge[1]) - (closed[1] - hinge[1]) * (open[0] - hinge[0]);
  return svg('g', {}, [
    line(hinge[0], hinge[1], open[0], open[1], { 'stroke-width': 0.04 }),
    svg('path', {
      d: `M ${closed[0]} ${closed[1]} A ${width} ${width} 0 0 ${cross > 0 ? 1 : 0} ${open[0]} ${open[1]}`,
      fill: 'none',
      stroke: MUTED,
      'stroke-width': 0.012,
      'stroke-dasharray': '0.06 0.04',
    }),
  ]);
}

// Ceiling light symbol: a circle with a cross.
function lightSymbol(r) {
  return [
    svg('circle', { r, fill: '#fff', stroke: INK, 'stroke-width': 0.015 }),
    line(-r, 0, r, 0, { 'stroke-width': 0.012 }),
    line(0, -r, 0, r, { 'stroke-width': 0.012 }),
  ];
}

function roomLabel(room) {
  const [x, z] = room.labelAt;
  const parts = [text(x, z, t(`room.${room.id}`), { 'font-weight': 600, 'font-size': room.id === 'sink' ? 0.14 : 0.2 })];
  const level = room.level ? ` ${room.level.toFixed(2)}` : '';
  if (room.note) parts.push(text(x, z + 0.22, t(`note.${room.note}`) + level, { fill: MUTED, 'font-size': 0.13, 'font-style': 'italic' }));
  if (!room.hideArea) parts.push(text(x, z + (room.note ? 0.42 : 0.24), `${roomArea(room).toFixed(1)} ${t('unit.m')}²`, { fill: MUTED, 'font-size': 0.15 }));
  return parts;
}

const OUTWARD = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

// Mark beside an opening: outside for exterior walls, on the swing side (or inside, for the recessed glass wall) otherwise.
function openingTag(wall, o, mark) {
  const { axis, start, fixed } = wallSpan(wall);
  const along = start + (o.from + o.to) / 2;
  const sign = o.swing === 'negative' ? -1 : 1;
  const dir = wall.side && !wall.recessed ? OUTWARD[wall.side] : axis === 'x' ? [0, sign] : [sign, 0];
  const distance = wall.thickness / 2 + 0.32;
  return axis === 'x'
    ? tag(along, fixed + dir[1] * distance, mark)
    : tag(fixed + dir[0] * distance, along, mark);
}

function legend(x, y) {
  const row = (i, symbol, label) =>
    svg('g', { transform: `translate(${x} ${y + 0.45 + i * 0.31})` }, [
      symbol,
      text(0.7, 0.05, label, { 'font-size': 0.14, 'text-anchor': 'start' }),
    ]);
  const swatch = (attrs) => rect(0, -0.1, 0.5, 0.2, attrs);
  return [
    heading(x, y, t('legend.title')),
    row(0, swatch({ fill: INK }), t('legend.wall')),
    row(1, swatch({ fill: '#fff', stroke: '#2f80c8', 'stroke-width': 0.03 }), t('legend.window')),
    row(2, svg('path', { d: 'M 0 0.1 L 0 -0.1 A 0.2 0.2 0 0 1 0.2 0.1', fill: 'none', stroke: INK, 'stroke-width': 0.02 }), t('legend.door')),
    row(3, line(0, 0, 0.5, 0, { stroke: MUTED, 'stroke-dasharray': '0.08 0.05', 'stroke-width': 0.015 }), t('legend.roof')),
    row(4, swatch({ fill: APRON_FILL, stroke: MUTED, 'stroke-width': 0.015 }), t('legend.apron')),
    row(5, svg('g', { transform: 'translate(0.25 0)' }, lightSymbol(0.1)), t('legend.downlight')),
    row(6, svg('g', { transform: 'translate(0.25 0)' }, lightSymbol(0.14)), t('legend.ceilingLight')),
    row(7, svg('circle', { cx: 0.25, r: 0.15, fill: '#fff', stroke: INK, 'stroke-width': 0.015 }), t('legend.mark')),
  ];
}

const heading = (x, y, label) => text(x, y, label, { 'font-size': 0.2, 'font-weight': 700, 'text-anchor': 'start' });

function scaleBar(x, y) {
  return svg('g', { transform: `translate(${x} ${y})` }, [
    rect(0, 0, 1, 0.08, { fill: INK }),
    rect(1, 0, 1, 0.08, { fill: '#fff', stroke: INK, 'stroke-width': 0.015 }),
    ...[0, 1, 2].map((v) => text(v, 0.3, String(v), { 'font-size': 0.14 })),
    text(2.3, 0.3, 'm', { 'font-size': 0.14, 'text-anchor': 'start' }),
    text(0, -0.15, `${t('plan.graphicScale')} ${SHEET.scale}`, { 'font-size': 0.13, 'text-anchor': 'start', fill: MUTED }),
  ]);
}

// Chain of dimensions between the given positions, plus the overall dimension further out.
function dimensionChain(positions, at, vertical, offset, overallOffset) {
  const pt = (v) => (vertical ? [at, v] : [v, at]);
  const parts = positions.slice(1).map((v, i) => {
    const length = v - positions[i];
    return dimension(pt(positions[i]), pt(v), `${length.toFixed(2)}`, offset);
  });
  const first = positions[0];
  const last = positions[positions.length - 1];
  parts.push(dimension(pt(first), pt(last), `${(last - first).toFixed(2)} m`, overallOffset));
  return parts;
}


function schedules(house, x, y) {
  const { rows } = openingSchedule(house);
  const openings = [[t('sched.mark'), t('sched.description'), t('sched.size'), t('sched.sill'), t('sched.qty')], ...rows.map((r) => [r.mark, r.description, r.size, r.sill, String(r.qty)])];
  const rooms = [
    [t('sched.room'), t('sched.area'), t('sched.floor')],
    ...house.rooms.map((room) => [t(`room.${room.id}`), roomArea(room).toFixed(2), t(`floor.${room.floor}`)]),
  ];
  const roomsY = y + 0.65 + openings.length * 0.34;
  const notesY = roomsY + 0.65 + rooms.length * 0.34;
  const notes = [1, 2, 3, 4].map((n) => t(`notes.plan.${n}`, { h: house.wallHeight.toFixed(2) }));

  return [
    heading(x, y, t('sched.openings')),
    table(x, y + 0.2, [0.8, 2.4, 1.7, 1.2, 0.6], openings),
    heading(x, roomsY, t('sched.rooms')),
    table(x, roomsY + 0.2, [2.4, 1.4, 2.9], rooms),
    heading(x, notesY, t('notes.title')),
    ...notes.map((n, i) => text(x, notesY + 0.4 + i * 0.3, `${i + 1}. ${n}`, { 'font-size': 0.14, 'text-anchor': 'start' })),
  ];
}

export function createPlan(house) {
  const { width: W, depth: D } = house;
  const roof = roofExtent(house);
  const { markOf } = openingSchedule(house);
  const marker = svg('g', { visibility: 'hidden', 'data-marker': '' }, [
    svg('path', { d: 'M 0 0 L -0.45 -0.9 A 1 1 0 0 1 0.45 -0.9 Z', fill: 'rgba(224,64,64,0.25)' }),
    svg('circle', { r: 0.14, fill: '#e04040', stroke: '#fff', 'stroke-width': 0.03 }),
  ]);


  const content = [
    rect(-APRON, -APRON, W + APRON * 2, D + APRON * 2, { fill: APRON_FILL, stroke: MUTED, 'stroke-width': 0.015 }),
    text(W / 4, -APRON / 2 + 0.05, `${t('plan.apron')} ${APRON.toFixed(2)}`, { fill: MUTED, 'font-size': 0.13 }),
    rect(roof.x0, roof.z0, roof.x1 - roof.x0, roof.z1 - roof.z0, {
      fill: 'none',
      stroke: MUTED,
      'stroke-width': 0.012,
      'stroke-dasharray': '0.12 0.06',
    }),
    ...house.rooms.flatMap((room) => room.rects.map(([x, z, w, d]) => rect(x, z, w, d, { fill: FLOOR_FILL[room.floor] }))),
    // Level change around a sunken floor.
    ...house.rooms.filter((room) => room.level).flatMap((room) => room.rects.map(([x, z, w, d]) => rect(x, z, w, d, { fill: 'none', stroke: INK, 'stroke-width': 0.025 }))),
    ...house.walls.flatMap(wallSolids),
    ...house.columns.map(({ position: [x, z], size }) => svg('circle', { cx: x, cy: z, r: size / 2, fill: INK })),
    ...house.walls.flatMap((wall) => wallOpenings(wall).map((o) => openingSymbol(house, wall, o))),
    ...house.walls.flatMap((wall) => wallOpenings(wall).map((o) => openingTag(wall, o, markOf(o)))),
    ...house.lights.map(({ type, position: [x, z] }) => svg('g', { transform: `translate(${x} ${z})` }, lightSymbol(type === 'surface' ? 0.17 : 0.1))),
    ...house.rooms.flatMap(roomLabel),
    ...dimensionChain(house.planDimensions.x, D, false, 0.75, 1.25),
    ...dimensionChain(house.planDimensions.z, W, true, -1.2, -1.8),
    svg('g', { transform: `translate(${W + 2.6} ${-0.2})` }, [
      svg('path', { d: 'M 0 0.35 L 0 -0.25 M -0.1 -0.1 L 0 -0.25 L 0.1 -0.1', stroke: INK, 'stroke-width': 0.03, fill: 'none' }),
      text(0, -0.35, 'N', { 'font-weight': 700, 'font-size': 0.22 }),
    ]),
    text(W / 2, D + 2.1, `${t('plan.title').toUpperCase()}   ${SHEET.scale}`, { 'font-weight': 700, 'font-size': 0.26 }),
    line(W / 2 - 1.3, D + 2.25, W / 2 + 1.3, D + 2.25, { 'stroke-width': 0.03 }),
    marker,
  ];

  const sideX = 13.2;
  const element = createSheet(house, {
    title: t('plan.title'),
    number: 'A-101',
    content,
    origin: [2.4, drawingAreaMidY() - (D + 2.3 + 0.9) / 2 + 0.9],
    side: [...legend(sideX, 1.2), scaleBar(sideX + 0.1, 4.25), ...schedules(house, sideX, 4.85)],
  });

  return {
    element,
    setMarker(pose) {
      if (!pose) return marker.setAttribute('visibility', 'hidden');
      const deg = (-pose.yaw * 180) / Math.PI;
      marker.setAttribute('transform', `translate(${pose.x} ${pose.z}) rotate(${deg})`);
      marker.setAttribute('visibility', 'visible');
    },
  };
}

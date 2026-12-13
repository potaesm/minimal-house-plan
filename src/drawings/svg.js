const NS = 'http://www.w3.org/2000/svg';

export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  for (const child of [children].flat()) node.append(child);
  return node;
}

export const INK = '#1f2328';
export const MUTED = '#6b7280';

export const line = (x1, y1, x2, y2, attrs = {}) =>
  svg('line', { x1, y1, x2, y2, stroke: INK, 'stroke-width': 0.02, ...attrs });

export const rect = (x, y, width, height, attrs = {}) => svg('rect', { x, y, width, height, ...attrs });

export const text = (x, y, content, attrs = {}) =>
  svg('text', { x, y, 'font-size': 0.2, 'text-anchor': 'middle', fill: INK, ...attrs }, content);

// Dimension line with end ticks and a label; `offset` is drawn perpendicular to the measured line.
export function dimension([x1, y1], [x2, y2], label, offset = 0) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const [nx, ny] = [-uy, ux];
  const [ax, ay, bx, by] = [x1 + nx * offset, y1 + ny * offset, x2 + nx * offset, y2 + ny * offset];
  const tick = 0.1;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const outward = Math.sign(offset) || 1;
  const [mx, my] = [(ax + bx) / 2 + nx * 0.18 * outward, (ay + by) / 2 + ny * 0.18 * outward];
  let rotation = angle > 90.001 || angle < -90.001 ? angle + 180 : angle;
  if (Math.abs(rotation - 90) < 0.001) rotation = -90;
  return svg('g', { stroke: MUTED, 'stroke-width': 0.015 }, [
    line(x1, y1, ax, ay, { stroke: MUTED, 'stroke-width': 0.008, 'stroke-dasharray': '0.05 0.05' }),
    line(x2, y2, bx, by, { stroke: MUTED, 'stroke-width': 0.008, 'stroke-dasharray': '0.05 0.05' }),
    line(ax, ay, bx, by, { stroke: MUTED, 'stroke-width': 0.015 }),
    line(ax - (ux - nx) * tick, ay - (uy - ny) * tick, ax + (ux - nx) * tick, ay + (uy - ny) * tick, { stroke: MUTED, 'stroke-width': 0.015 }),
    line(bx - (ux - nx) * tick, by - (uy - ny) * tick, bx + (ux - nx) * tick, by + (uy - ny) * tick, { stroke: MUTED, 'stroke-width': 0.015 }),
    text(mx, my, label, {
      fill: MUTED,
      'font-size': 0.17,
      stroke: 'none',
      transform: `rotate(${rotation} ${mx} ${my})`,
    }),
  ]);
}

// Round mark for a door, window or room reference.
export function tag(x, y, label) {
  return svg('g', {}, [
    svg('circle', { cx: x, cy: y, r: 0.2, fill: '#fff', stroke: INK, 'stroke-width': 0.015 }),
    text(x, y + 0.045, label, { 'font-size': 0.13, 'font-weight': 700 }),
  ]);
}

// Simple table: `widths` are column widths in metres, `rows` start with the header row.
export function table(x, y, widths, rows, rowHeight = 0.34) {
  const total = widths.reduce((a, b) => a + b, 0);
  const cells = [];
  rows.forEach((row, r) => {
    const top = y + r * rowHeight;
    cells.push(rect(x, top, total, rowHeight, { fill: r === 0 ? '#eceff1' : '#fff', stroke: INK, 'stroke-width': 0.012 }));
    let left = x;
    row.forEach((value, c) => {
      cells.push(text(left + 0.1, top + rowHeight * 0.65, value, { 'font-size': 0.14, 'text-anchor': 'start', 'font-weight': r === 0 ? 700 : 400 }));
      left += widths[c];
      if (c < row.length - 1) cells.push(line(left, top, left, top + rowHeight, { 'stroke-width': 0.012 }));
    });
  });
  return svg('g', {}, cells);
}

export function drawing(viewBox, title, children) {
  return svg(
    'svg',
    { viewBox: viewBox.join(' '), role: 'img', 'aria-label': title, 'font-family': "'Noto Serif Thai', Inter, system-ui, sans-serif" },
    children,
  );
}

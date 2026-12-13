import { t } from '../i18n/index.js';
import { INK, MUTED, drawing, line, rect, svg, text } from './svg.js';

// A3 landscape sheet drawn at 1:50, so one drawing unit is one metre of building (20 mm on paper).
export const SHEET = { width: 21, height: 14.85, margin: 0.5, titleHeight: 1.6, scale: '1:50' };

const DATE = new Date().toISOString().slice(0, 10);

function titleBlock(house, { title, number }) {
  const { width, height, margin, titleHeight } = SHEET;
  const x0 = margin;
  const y0 = height - margin - titleHeight;
  const cells = [
    [t('title.project'), `${house.name} ${house.width} × ${house.depth} ${t('unit.m')}`, 5],
    [t('title.drawing'), title, 5.5],
    [t('title.scale'), `${SHEET.scale} @ A3`, 2],
    [t('title.sheet'), number, 1.5],
    [t('title.date'), DATE, 2.2],
    [t('title.revision'), 'A', 1.2],
    [t('title.status'), t('title.concept'), 2.6],
  ];
  const parts = [rect(x0, y0, width - margin * 2, titleHeight, { fill: '#fff', stroke: INK, 'stroke-width': 0.035 })];
  let left = x0;
  for (const [label, value, w] of cells) {
    if (left > x0) parts.push(line(left, y0, left, y0 + titleHeight, { 'stroke-width': 0.02 }));
    parts.push(text(left + 0.12, y0 + 0.3, label, { 'font-size': 0.12, fill: MUTED, 'text-anchor': 'start' }));
    parts.push(text(left + 0.12, y0 + 0.95, value, { 'font-size': label === t('title.drawing') ? 0.34 : 0.22, 'font-weight': 600, 'text-anchor': 'start' }));
    left += w;
  }
  parts.push(text(x0 + 5 + 0.12, y0 + 1.4, t('title.disclaimer'), { 'font-size': 0.12, fill: MUTED, 'text-anchor': 'start' }));
  return svg('g', {}, parts);
}

// `content` is drawn with its model origin at `origin`; `side` nodes are placed in sheet coordinates.
export function createSheet(house, { title, number, content, origin, side = [] }) {
  const { width, height, margin } = SHEET;
  const frame = rect(margin, margin, width - margin * 2, height - margin * 2, { fill: 'none', stroke: INK, 'stroke-width': 0.05 });
  return drawing([0, 0, width, height], title, [
    rect(0, 0, width, height, { fill: '#fff' }),
    frame,
    svg('g', { transform: `translate(${origin[0]} ${origin[1]})` }, content),
    ...side,
    titleBlock(house, { title, number }),
  ]);
}

// Vertical centre of the area above the title block.
export const drawingAreaMidY = () => (SHEET.margin + (SHEET.height - SHEET.margin - SHEET.titleHeight)) / 2;

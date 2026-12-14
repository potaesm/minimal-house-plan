import { t } from '../i18n/index.js';
import { wallOpenings } from '../model/geometry.js';

const PREFIX = { door: 'D', 'glass-door': 'SD', window: 'W', vent: 'V' };

const mm = (m) => Math.round(m * 1000);
// Rounded to millimetres so identical openings share a mark despite floating-point noise.
const keyOf = (o) => `${o.type}|${mm(o.to - o.from)}|${mm(o.height)}|${mm(o.sill)}`;

// Door and window marks, shared by the plan, the elevations and the schedule.
export function openingSchedule(house) {
  const rows = new Map();
  const counts = {};
  for (const wall of house.walls) {
    for (const o of wallOpenings(wall)) {
      const key = keyOf(o);
      const row = rows.get(key);
      if (row) {
        row.qty += 1;
        continue;
      }
      counts[o.type] = (counts[o.type] ?? 0) + 1;
      rows.set(key, {
        mark: `${PREFIX[o.type]}${counts[o.type]}`,
        description: t(`open.${o.type}`),
        size: `${mm(o.to - o.from)} × ${mm(o.height)}`,
        sill: String(mm(o.sill)),
        qty: 1,
      });
    }
  }
  return { rows: [...rows.values()], markOf: (o) => rows.get(keyOf(o)).mark };
}

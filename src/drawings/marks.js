import { wallOpenings } from '../model/geometry.js';

const PREFIX = { door: 'D', 'glass-door': 'SD', window: 'W', vent: 'V' };
const NAMES = { door: 'Swing door', 'glass-door': 'Sliding glass door', window: 'Sliding window', vent: 'Louvred air vent' };

const keyOf = (o) => `${o.type}|${o.to - o.from}|${o.height}|${o.sill}`;
const mm = (m) => Math.round(m * 1000);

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
        description: NAMES[o.type],
        size: `${mm(o.to - o.from)} × ${mm(o.height)}`,
        sill: String(mm(o.sill)),
        qty: 1,
      });
    }
  }
  return { rows: [...rows.values()], markOf: (o) => rows.get(keyOf(o)).mark };
}

import { ROAD_WIDTH, angleDelta } from './config.js';

// A folded canyon hook: a launch straight, east hairpin and climbing double S.
export const CONTROL_POINTS = [
  [600, 568], [855, 568], [970, 536], [1005, 450], [995, 345],
  [923, 293], [823, 300], [742, 370], [650, 387], [558, 333],
  [563, 249], [475, 188], [320, 183], [207, 224], [157, 310],
  [163, 405], [228, 453], [341, 438], [423, 478], [437, 542]
];

function catmull(a, b, c, d, t) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

export function createTrack() {
  const points = [];
  let length = 0;
  for (let i = 0; i < CONTROL_POINTS.length; i++) {
    const n = CONTROL_POINTS.length;
    const controls = [-1, 0, 1, 2].map(k => CONTROL_POINTS[(i + k + n) % n]);
    for (let j = 0; j < 32; j++) {
      const t = j / 32;
      const x = catmull(...controls.map(p => p[0]), t);
      const y = catmull(...controls.map(p => p[1]), t);
      if (points.length) length += Math.hypot(x - points.at(-1).x, y - points.at(-1).y);
      points.push({ x, y, s: length });
    }
  }
  length += Math.hypot(points[0].x - points.at(-1).x, points[0].y - points.at(-1).y);
  points.forEach((p, i) => {
    const next = points[(i + 1) % points.length];
    p.angle = Math.atan2(next.y - p.y, next.x - p.x);
  });
  function sample(distance, lane = 0) {
    const s = ((distance % length) + length) % length;
    let low = 0;
    let high = points.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (points[mid].s <= s) low = mid;
      else high = mid - 1;
    }
    const a = points[low];
    const b = points[(low + 1) % points.length];
    const span = (low === points.length - 1 ? length : b.s) - a.s;
    const t = (s - a.s) / span;
    const angle = a.angle;
    return {
      x: a.x + (b.x - a.x) * t - Math.sin(angle) * lane,
      y: a.y + (b.y - a.y) * t + Math.cos(angle) * lane,
      angle, s
    };
  }
  function nearest(x, y) {
    let best = Infinity;
    let result;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const next = points[(i + 1) % points.length];
      const dx = next.x - p.x;
      const dy = next.y - p.y;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)));
      const px = p.x + dx * t;
      const py = p.y + dy * t;
      const d = (x - px) ** 2 + (y - py) ** 2;
      if (d < best) {
        best = d;
        result = { x: px, y: py, s: p.s + Math.hypot(dx, dy) * t,
          angle: p.angle, offset: -(x - px) * Math.sin(p.angle) + (y - py) * Math.cos(p.angle) };
      }
    }
    return { ...result, distance: Math.sqrt(best) };
  }
  function curvature(s, ahead = 65) {
    return Math.abs(angleDelta(sample(s + ahead).angle, sample(s).angle));
  }
  return { points, length, sample, nearest, curvature, width: ROAD_WIDTH,
    boost: { start: 105, end: 218 }, brakeZones: [310, 1040, 1530, 1940] };
}

/** Невеликі геометричні утиліти без зовнішніх залежностей. */

export type LngLat = [number, number];

const M_PER_DEG_LAT = 110_540;
const M_PER_DEG_LNG_EQ = 111_320;

/** Локальна рівнокутна проєкція в метри навколо широти lat0 — достатньо точна в межах міста. */
export function makeProjector(lat0: number) {
  const kx = M_PER_DEG_LNG_EQ * Math.cos((lat0 * Math.PI) / 180);
  return (p: LngLat): [number, number] => [p[0] * kx, p[1] * M_PER_DEG_LAT];
}

export function distanceMeters(a: LngLat, b: LngLat): number {
  const project = makeProjector((a[1] + b[1]) / 2);
  const pa = project(a);
  const pb = project(b);
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1]);
}

/** Відстань від точки до відрізка (усе в метрах, у проєкції). */
function pointToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Полілінія, заздалегідь спроєктована в метри, для швидких запитів відстані. */
export class ProjectedLine {
  private readonly xs: Float64Array;
  private readonly ys: Float64Array;
  readonly project: (p: LngLat) => [number, number];

  constructor(coords: LngLat[]) {
    const lat0 = coords.reduce((s, c) => s + c[1], 0) / Math.max(1, coords.length);
    this.project = makeProjector(lat0);
    this.xs = new Float64Array(coords.length);
    this.ys = new Float64Array(coords.length);
    coords.forEach((c, i) => {
      const [x, y] = this.project(c);
      this.xs[i] = x;
      this.ys[i] = y;
    });
  }

  distanceTo(p: LngLat): number {
    const [px, py] = this.project(p);
    let min = Infinity;
    for (let i = 0; i < this.xs.length - 1; i++) {
      const d = pointToSegment(px, py, this.xs[i], this.ys[i], this.xs[i + 1], this.ys[i + 1]);
      if (d < min) min = d;
    }
    return min;
  }
}

/** Кумулятивні довжини вздовж лінії (м) — для анімації появи маршруту. */
export function cumulativeLengths(coords: LngLat[]): number[] {
  const out = [0];
  for (let i = 1; i < coords.length; i++) out.push(out[i - 1] + distanceMeters(coords[i - 1], coords[i]));
  return out;
}

/** Частина лінії від початку до відстані `d` (з інтерпольованою кінцевою точкою). */
export function sliceLine(coords: LngLat[], cum: number[], d: number): LngLat[] {
  if (coords.length < 2) return coords.slice();
  if (d <= 0) return [coords[0], coords[0]];
  const total = cum[cum.length - 1];
  if (d >= total) return coords.slice();
  let i = 1;
  while (i < cum.length && cum[i] < d) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const t = (d - cum[i - 1]) / seg;
  const a = coords[i - 1];
  const b = coords[i];
  return [...coords.slice(0, i), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]];
}

export function pointAt(coords: LngLat[], cum: number[], d: number): LngLat {
  const part = sliceLine(coords, cum, d);
  return part[part.length - 1];
}

export function bboxOf(coords: LngLat[]): [number, number, number, number] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of coords) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

/** Розширює bbox на `meters` у всі боки. */
export function expandBbox(b: [number, number, number, number], meters: number): [number, number, number, number] {
  const lat0 = (b[1] + b[3]) / 2;
  const dLat = meters / M_PER_DEG_LAT;
  const dLng = meters / (M_PER_DEG_LNG_EQ * Math.cos((lat0 * Math.PI) / 180));
  return [b[0] - dLng, b[1] - dLat, b[2] + dLng, b[3] + dLat];
}

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

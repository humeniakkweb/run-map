import type { Map as MLMap, GeoJSONSource, GeoJSONFeature } from 'maplibre-gl';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import { ENV_GLOW_RADIUS_M } from './config';
import { facadeGlowRamp } from '../theme/tokens';
import { ANCHOR_LABELS, SOURCE_ID } from './MapStyle';
import type { BuildingLayer } from './BuildingLayer';
import { ProjectedLine, bboxOf, easeOutCubic, expandBbox, type LngLat } from './geo';

const SRC = 'env-glow-src';
const LAYER = 'env-glow-buildings';
const MAX_FEATURES = 2400;
/** На скільки метрів «оболонка» світіння ширша за будівлю — щоб не було z-fighting. */
const SHELL_M = 0.6;
/**
 * Світло йде знизу, з вулиці: фасад ділимо на яруси за висотою (м),
 * і кожен вищий ярус отримує менше світла. Дах не підсвічується.
 */
const TIERS: { from: number; to: number; k: number }[] = [
  { from: 0, to: 6, k: 0.9 },
  { from: 6, to: 14, k: 0.6 },
  { from: 14, to: 26, k: 0.32 },
  { from: 26, to: 42, k: 0.12 },
];

type Ring = Position[];

/**
 * Environmental Glow: фасади поблизу активного маршруту отримують локальне м'ятне
 * підсвічування — імітацію відбиття неону від поверхонь, яке слабшає з відстанню.
 *
 * Реалізація засобами MapLibre, без Three.js:
 *   1. querySourceFeatures бере реальні контури будівель із завантажених тайлів у bbox маршруту;
 *   2. для кожної рахується відстань центроїда до полілінії маршруту → інтенсивність (1 − d/R)^2;
 *   3. будівлі з ненульовою інтенсивністю малюються окремим fill-extrusion шаром-«оболонкою»,
 *      на SHELL_M ширшою за оригінал, з кольором за інтенсивністю.
 * Перерахунок — лише при зміні маршруту або коли догрузились нові тайли (на idle, з обмеженням частоти),
 * тож під час руху камери шар коштує як звичайний fill-extrusion.
 */
export class EnvironmentalGlow {
  private line: ProjectedLine | null = null;
  private bbox: [number, number, number, number] | null = null;
  private intensity = 0;
  private raf = 0;
  private lastRun = 0;
  private lastCount = -1;
  private pending = 0;

  constructor(
    private readonly map: MLMap,
    private readonly buildings: BuildingLayer,
  ) {}

  add() {
    const m = this.map;
    m.addSource(SRC, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    m.addLayer(
      {
        id: LAYER,
        type: 'fill-extrusion',
        source: SRC,
        paint: {
          'fill-extrusion-color': this.colorExpr(0),
          'fill-extrusion-height': this.heightExpr(this.buildings.getFactor()),
          'fill-extrusion-base': ['*', ['get', 'b'], this.buildings.getFactor()],
          'fill-extrusion-vertical-gradient': false,
        },
      },
      // над дахами; RouteGlow додається пізніше, тож лінія маршруту ляже вище
      ANCHOR_LABELS,
    );
    this.buildings.onFactor((f) => {
      if (!m.getLayer(LAYER)) return;
      m.setPaintProperty(LAYER, 'fill-extrusion-height', this.heightExpr(f));
      m.setPaintProperty(LAYER, 'fill-extrusion-base', ['*', ['get', 'b'], f]);
    });
    m.on('idle', this.onIdle);
  }

  private heightExpr(f: number): ExpressionSpecification {
    return ['*', ['get', 'h'], f];
  }

  /** Колір фасаду за інтенсивністю світла `g` (0..1), помножений на загальну яскравість k. */
  private colorExpr(k: number): ExpressionSpecification {
    return [
      'interpolate',
      ['linear'],
      ['*', ['get', 'g'], k],
      ...facadeGlowRamp.flat(),
    ] as ExpressionSpecification;
  }

  /** Новий маршрут: рахуємо будівлі й плавно «вмикаємо» світло. */
  setRoute(coords: LngLat[]) {
    this.line = new ProjectedLine(coords);
    this.bbox = expandBbox(bboxOf(coords), ENV_GLOW_RADIUS_M);
    this.lastCount = -1;
    this.recompute();
    this.fadeTo(1, 900);
  }

  clear() {
    this.line = null;
    this.bbox = null;
    this.fadeTo(0, 400, () => this.setData([]));
  }

  private onIdle = () => {
    if (!this.line) return;
    const now = performance.now();
    if (now - this.lastRun < 1200) {
      window.clearTimeout(this.pending);
      this.pending = window.setTimeout(() => this.recompute(), 1200);
      return;
    }
    this.recompute();
  };

  private recompute() {
    if (!this.line || !this.bbox || !this.map.getSource(SOURCE_ID)) return;
    this.lastRun = performance.now();
    const [minX, minY, maxX, maxY] = this.bbox;
    let raw: GeoJSONFeature[];
    try {
      raw = this.map.querySourceFeatures(SOURCE_ID, { sourceLayer: 'building' });
    } catch {
      return;
    }
    // нічого нового не завантажилось — не перебудовуємо дані
    if (raw.length === this.lastCount) return;
    this.lastCount = raw.length;

    const out: Feature<Polygon | MultiPolygon>[] = [];
    const seen = new Set<string>();
    const line = this.line;

    for (const f of raw) {
      const g = f.geometry;
      if (g.type !== 'Polygon' && g.type !== 'MultiPolygon') continue;
      const outer: Ring = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0]?.[0];
      if (!outer || outer.length < 3) continue;
      const p0 = outer[0];
      if (p0[0] < minX || p0[0] > maxX || p0[1] < minY || p0[1] > maxY) continue;
      if (f.properties?.hide_3d === true) continue;

      const c = centroid(outer);
      const h = Number(f.properties?.render_height ?? 8);
      const key = `${c[0].toFixed(6)},${c[1].toFixed(6)},${h}`;
      if (seen.has(key)) continue; // той самий шматок будівлі з сусіднього тайла
      seen.add(key);

      const d = line.distanceTo(c);
      if (d >= ENV_GLOW_RADIUS_M) continue;
      const glow = Math.pow(1 - d / ENV_GLOW_RADIUS_M, 2);
      if (glow < 0.04) continue;

      const base = Number(f.properties?.render_min_height ?? 0);
      const geometry = inflate(g, c, line.project);
      for (const t of TIERS) {
        const from = Math.max(base, t.from);
        const to = Math.min(h, t.to);
        const tg = glow * t.k;
        if (to - from < 0.5 || tg < 0.04) continue;
        out.push({ type: 'Feature', properties: { g: +tg.toFixed(3), h: to, b: from }, geometry });
      }
    }

    out.sort((a, b) => (b.properties!.g as number) - (a.properties!.g as number));
    this.setData(out.slice(0, MAX_FEATURES));
  }

  private setData(features: Feature<Polygon | MultiPolygon>[]) {
    const fc: FeatureCollection<Polygon | MultiPolygon> = { type: 'FeatureCollection', features };
    (this.map.getSource(SRC) as GeoJSONSource | undefined)?.setData(fc);
  }

  private fadeTo(target: number, duration: number, done?: () => void) {
    cancelAnimationFrame(this.raf);
    const from = this.intensity;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      this.intensity = from + (target - from) * easeOutCubic(t);
      if (this.map.getLayer(LAYER)) this.map.setPaintProperty(LAYER, 'fill-extrusion-color', this.colorExpr(this.intensity));
      if (t < 1) this.raf = requestAnimationFrame(step);
      else done?.();
    };
    this.raf = requestAnimationFrame(step);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.pending);
    this.map.off('idle', this.onIdle);
  }
}

function centroid(ring: Ring): LngLat {
  let x = 0, y = 0;
  const n = ring.length - 1 || 1; // останній = перший
  for (let i = 0; i < n; i++) {
    x += ring[i][0];
    y += ring[i][1];
  }
  return [x / n, y / n];
}

/** Розширює контур на SHELL_M метрів від центроїда. */
function inflate(g: Polygon | MultiPolygon, c: LngLat, project: (p: LngLat) => [number, number]): Polygon | MultiPolygon {
  const [cx, cy] = project(c);
  const outer = g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0];
  let r = 1;
  for (const p of outer) {
    const [x, y] = project(p as LngLat);
    r = Math.max(r, Math.hypot(x - cx, y - cy));
  }
  const s = 1 + SHELL_M / r;
  const scaleRing = (ring: Ring): Ring => ring.map((p) => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s]);
  return g.type === 'Polygon'
    ? { type: 'Polygon', coordinates: g.coordinates.map(scaleRing) }
    : { type: 'MultiPolygon', coordinates: g.coordinates.map((poly) => poly.map(scaleRing)) };
}

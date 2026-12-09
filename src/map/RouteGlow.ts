import type { Map as MLMap, GeoJSONSource } from 'maplibre-gl';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { FeatureCollection, LineString, Point } from 'geojson';
import { PALETTE } from './config';
import { ANCHOR_LABELS } from './MapStyle';
import { BUILDING_WALLS } from './BuildingLayer';
import { cumulativeLengths, easeInOutCubic, pointAt, sliceLine, type LngLat } from './geo';

const SRC_LINE = 'route-line-src';
const SRC_HEAD = 'route-head-src';

export const ROUTE_LAYERS = {
  outerGlow: 'route-outer-glow',
  innerGlow: 'route-inner-glow',
  line: 'route-line',
  core: 'route-core',
  headGlow: 'route-head-glow',
  head: 'route-head',
} as const;

const byZoom = (z12: number, z18: number): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.5],
  ['zoom'],
  12,
  z12,
  18,
  z18,
];

const emptyLine = (): FeatureCollection<LineString> => ({ type: 'FeatureCollection', features: [] });
const lineFC = (coords: LngLat[]): FeatureCollection<LineString> => ({
  type: 'FeatureCollection',
  features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }],
});
const pointFC = (p: LngLat | null): FeatureCollection<Point> => ({
  type: 'FeatureCollection',
  features: p ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: p } }] : [],
});

/**
 * Чотиришарове світіння маршруту — «тонка лінія неонової м'ятної енергії»:
 *   Outer Glow — широке м'яке світло (під будівлями: «пляма» світла на вулиці)
 *   Inner Glow — концентроване м'ятне світіння
 *   Route Line — основна лінія (token accent #00F5B5)
 *   Light Core — тонке світле ядро (token routeCore #C4FFEB)
 * + «комета», що біжить уздовж маршруту після появи.
 */
export class RouteGlow {
  private raf = 0;
  private coords: LngLat[] = [];
  private cum: number[] = [];

  constructor(private readonly map: MLMap) {}

  add() {
    const m = this.map;
    m.addSource(SRC_LINE, { type: 'geojson', data: emptyLine() });
    m.addSource(SRC_HEAD, { type: 'geojson', data: pointFC(null) });

    const lineLayout = { 'line-cap': 'round', 'line-join': 'round' } as const;

    // під будівлями — світло «розливається» по вулиці й ховається за фасадами
    m.addLayer(
      {
        id: ROUTE_LAYERS.outerGlow,
        type: 'line',
        source: SRC_LINE,
        layout: lineLayout,
        paint: {
          'line-color': PALETTE.glow,
          'line-width': byZoom(24, 84),
          'line-blur': byZoom(18, 66),
          'line-opacity': 0.2,
        },
      },
      BUILDING_WALLS,
    );
    // над будівлями — сама лінія маршруту
    m.addLayer(
      {
        id: ROUTE_LAYERS.innerGlow,
        type: 'line',
        source: SRC_LINE,
        layout: lineLayout,
        paint: {
          'line-color': PALETTE.glow,
          'line-width': byZoom(7, 20),
          'line-blur': byZoom(4, 13),
          'line-opacity': 0.6,
        },
      },
      ANCHOR_LABELS,
    );
    m.addLayer(
      {
        id: ROUTE_LAYERS.line,
        type: 'line',
        source: SRC_LINE,
        layout: lineLayout,
        paint: { 'line-color': PALETTE.accent, 'line-width': byZoom(1.8, 4.6) },
      },
      ANCHOR_LABELS,
    );
    m.addLayer(
      {
        id: ROUTE_LAYERS.core,
        type: 'line',
        source: SRC_LINE,
        layout: lineLayout,
        paint: { 'line-color': PALETTE.core, 'line-width': byZoom(0.6, 1.5), 'line-opacity': 0.95 },
      },
      ANCHOR_LABELS,
    );
    m.addLayer(
      {
        id: ROUTE_LAYERS.headGlow,
        type: 'circle',
        source: SRC_HEAD,
        paint: {
          'circle-color': PALETTE.glow,
          'circle-radius': byZoom(9, 22),
          'circle-blur': 1,
          'circle-opacity': 0.8,
          'circle-pitch-alignment': 'map',
        },
      },
      ANCHOR_LABELS,
    );
    m.addLayer(
      {
        id: ROUTE_LAYERS.head,
        type: 'circle',
        source: SRC_HEAD,
        paint: {
          'circle-color': PALETTE.core,
          'circle-radius': byZoom(2.4, 5),
          'circle-pitch-alignment': 'map',
        },
      },
      ANCHOR_LABELS,
    );
  }

  private setLine(coords: LngLat[] | null) {
    (this.map.getSource(SRC_LINE) as GeoJSONSource | undefined)?.setData(coords ? lineFC(coords) : emptyLine());
  }
  private setHead(p: LngLat | null) {
    (this.map.getSource(SRC_HEAD) as GeoJSONSource | undefined)?.setData(pointFC(p));
  }

  /** Анімована поява маршруту від старту до станції. `onRevealed` — коли лінія домальована. */
  show(coords: LngLat[], onRevealed?: () => void) {
    this.stop();
    this.coords = coords;
    this.cum = cumulativeLengths(coords);
    const total = this.cum[this.cum.length - 1];
    const duration = Math.min(2600, Math.max(1200, 900 + total / 3));
    const t0 = performance.now();

    const reveal = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const d = total * easeInOutCubic(t);
      const part = sliceLine(this.coords, this.cum, d);
      this.setLine(part);
      this.setHead(part[part.length - 1]);
      if (t < 1) {
        this.raf = requestAnimationFrame(reveal);
      } else {
        onRevealed?.();
        this.loopHead(total);
      }
    };
    this.raf = requestAnimationFrame(reveal);
  }

  /** «Комета» повторно пробігає маршрутом — підкреслює напрямок руху. */
  private loopHead(total: number) {
    const speed = Math.max(total / 3.2, 280); // м/с у «екранному» часі
    let t0 = performance.now();
    const tick = (now: number) => {
      let d = ((now - t0) / 1000) * speed;
      if (d > total + speed * 0.8) {
        t0 = now;
        d = 0;
      }
      this.setHead(d <= total ? pointAt(this.coords, this.cum, d) : null);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  clear() {
    this.stop();
    this.coords = [];
    this.cum = [];
    this.setLine(null);
    this.setHead(null);
  }

  destroy() {
    this.stop();
  }
}

import type { Map as MLMap } from 'maplibre-gl';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import { PALETTE } from './config';
import { ANCHOR_LABELS, SOURCE_ID } from './MapStyle';
import { easeInOutCubic } from './geo';

export const BUILDING_WALLS = 'building-walls';
export const BUILDING_ROOFS = 'building-roofs';

/** Висота з даних OpenMapTiles (render_height), помножена на коефіцієнт 2D↔3D. */
export const heightExpr = (factor: number, extra = 0): ExpressionSpecification => [
  '*',
  ['+', ['coalesce', ['get', 'render_height'], 8], extra],
  factor,
];
export const baseExpr = (factor: number): ExpressionSpecification => [
  '*',
  ['coalesce', ['get', 'render_min_height'], 0],
  factor,
];

const ROOF_THICKNESS_M = 0.5;

type Listener = (factor: number) => void;

/**
 * Об'ємні будівлі з реальних контурів OSM. Стіни #1A1A1A, дахи — окремий тонкий
 * «ковпак» #252525 на висоті даху, бо fill-extrusion фарбує стіни й дах одним кольором.
 * Перехід 2D↔3D — плавна анімація коефіцієнта висоти.
 */
export class BuildingLayer {
  private factor = 1;
  private raf = 0;
  private listeners: Listener[] = [];

  constructor(private readonly map: MLMap) {}

  add(initialFactor = 1) {
    this.factor = initialFactor;
    const f = this.factor;
    this.map.addLayer(
      {
        id: BUILDING_WALLS,
        type: 'fill-extrusion',
        source: SOURCE_ID,
        'source-layer': 'building',
        // на z13 у тайлах лише злиті контури без висот — показуємо будівлі з z14
        minzoom: 14,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': PALETTE.building,
          'fill-extrusion-height': heightExpr(f),
          'fill-extrusion-base': baseExpr(f),
          'fill-extrusion-vertical-gradient': true,
          'fill-extrusion-opacity': 1,
        },
      },
      ANCHOR_LABELS,
    );
    this.map.addLayer(
      {
        id: BUILDING_ROOFS,
        type: 'fill-extrusion',
        source: SOURCE_ID,
        'source-layer': 'building',
        minzoom: 14,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': PALETTE.roof,
          'fill-extrusion-height': heightExpr(f, ROOF_THICKNESS_M),
          'fill-extrusion-base': heightExpr(f),
          'fill-extrusion-vertical-gradient': false,
        },
      },
      ANCHOR_LABELS,
    );
  }

  /** Інші модулі (EnvironmentalGlow) підписуються, щоб їхні шари росли разом з будівлями. */
  onFactor(listener: Listener) {
    this.listeners.push(listener);
  }

  getFactor() {
    return this.factor;
  }

  private apply(f: number) {
    this.factor = f;
    const m = this.map;
    if (!m.getLayer(BUILDING_WALLS)) return;
    m.setPaintProperty(BUILDING_WALLS, 'fill-extrusion-height', heightExpr(f));
    m.setPaintProperty(BUILDING_WALLS, 'fill-extrusion-base', baseExpr(f));
    m.setPaintProperty(BUILDING_ROOFS, 'fill-extrusion-height', heightExpr(f, ROOF_THICKNESS_M));
    m.setPaintProperty(BUILDING_ROOFS, 'fill-extrusion-base', heightExpr(f));
    this.listeners.forEach((l) => l(f));
  }

  /** Плавно «піднімає» (1) або «кладе» (0) будівлі. */
  animateTo(target: number, duration = 900) {
    cancelAnimationFrame(this.raf);
    const from = this.factor;
    if (from === target) return;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      this.apply(from + (target - from) * easeInOutCubic(t));
      if (t < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.listeners = [];
  }
}

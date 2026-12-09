import type { StyleSpecification } from 'maplibre-gl';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import { OPENFREEMAP, PALETTE } from './config';
import type { FeatureCollection, Point } from 'geojson';

/**
 * Темний «кінематографічний» стиль поверх тайлів OpenFreeMap (схема OpenMapTiles).
 * Будівлі сюди не входять — їх додає BuildingLayer, маршрут — RouteGlow.
 * Шари-якорі, до яких інші модулі вставляють свої шари:
 *   ANCHOR_BELOW_BUILDINGS — останній шар під будівлями
 *   ANCHOR_LABELS          — перший шар підписів (усе, що має бути над будівлями, йде перед ним)
 */
export const SOURCE_ID = 'openmaptiles';
export const ANCHOR_LABELS = 'road-labels';

/**
 * Кілька ключових орієнтирів Києва замість повного шару підписів — мінімум шуму.
 * Райони й Дніпро видно здалеку, Майдан і Хрещатик — зблизька (див. шари landmarks-*).
 */
const LANDMARKS: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: [
    { name: 'ДНІПРО', lngLat: [30.5528, 50.4588], kind: 'water' },
    { name: 'ПОДІЛ', lngLat: [30.5168, 50.4628], kind: 'district' },
    { name: 'ПЕЧЕРСЬК', lngLat: [30.5405, 50.4395], kind: 'district' },
    { name: 'Майдан Незалежності', lngLat: [30.5242, 50.4504], kind: 'place' },
    { name: 'Хрещатик', lngLat: [30.5207, 50.4458], kind: 'place' },
  ].map((l) => ({
    type: 'Feature' as const,
    properties: { name: l.name, kind: l.kind },
    geometry: { type: 'Point' as const, coordinates: l.lngLat },
  })),
};

const lineGeom: ExpressionSpecification = ['==', ['geometry-type'], 'LineString'];
const roadClass = (...classes: string[]): ExpressionSpecification => [
  'all',
  lineGeom,
  ['match', ['get', 'class'], classes, true, false],
];

/** Ширина лінії залежно від зуму (px), експоненційно — як у класичних стилях. */
const width = (z12: number, z18: number): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.6],
  ['zoom'],
  12,
  z12,
  18,
  z18,
];

export function createMapStyle(): StyleSpecification {
  return {
    version: 8,
    name: 'PLUGO Dark',
    glyphs: OPENFREEMAP.glyphs,
    sources: {
      [SOURCE_ID]: { type: 'vector', url: OPENFREEMAP.tiles },
      landmarks: { type: 'geojson', data: LANDMARKS },
    },
    light: {
      anchor: 'viewport',
      color: '#E8F2EF',
      intensity: 0.12,
      position: [1.5, 200, 42],
    },
    sky: {
      'sky-color': PALETTE.background,
      'horizon-color': '#071311',
      'fog-color': PALETTE.background,
      'sky-horizon-blend': 0.7,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.75,
      'atmosphere-blend': 0,
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': PALETTE.background } },
      {
        id: 'park',
        type: 'fill',
        source: SOURCE_ID,
        'source-layer': 'park',
        paint: { 'fill-color': PALETTE.park },
      },
      {
        id: 'landcover-green',
        type: 'fill',
        source: SOURCE_ID,
        'source-layer': 'landcover',
        filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false],
        paint: { 'fill-color': PALETTE.park, 'fill-opacity': 0.7 },
      },
      {
        id: 'water',
        type: 'fill',
        source: SOURCE_ID,
        'source-layer': 'water',
        paint: { 'fill-color': PALETTE.water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'waterway',
        paint: { 'line-color': PALETTE.water, 'line-width': width(1, 6) },
      },
      {
        id: 'road-path',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        minzoom: 15,
        filter: roadClass('path', 'track'),
        paint: { 'line-color': PALETTE.roadPath, 'line-width': width(0.4, 1.4), 'line-dasharray': [2, 2] },
      },
      {
        id: 'road-service',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        minzoom: 14,
        filter: roadClass('service'),
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': PALETTE.roadMinor, 'line-width': width(0.5, 5) },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        filter: roadClass('minor', 'tertiary'),
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': PALETTE.road, 'line-width': width(0.8, 12), 'line-opacity': 0.7 },
      },
      {
        id: 'road-major',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        filter: roadClass('primary', 'secondary', 'trunk'),
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': PALETTE.road, 'line-width': width(1.4, 20) },
      },
      {
        id: 'road-motorway',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        filter: roadClass('motorway'),
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': PALETTE.road, 'line-width': width(1.8, 24) },
      },
      {
        id: 'rail',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        filter: roadClass('rail', 'transit'),
        paint: { 'line-color': PALETTE.roadPath, 'line-width': width(0.6, 2.4), 'line-dasharray': [3, 3] },
      },
      // ── сюди BuildingLayer і RouteGlow вставляють свої шари ──
      {
        id: ANCHOR_LABELS,
        type: 'symbol',
        source: SOURCE_ID,
        'source-layer': 'transportation_name',
        minzoom: 16,
        filter: ['match', ['get', 'class'], ['primary', 'trunk'], true, false],
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:uk'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10.5,
          'text-letter-spacing': 0.08,
          'text-transform': 'uppercase',
          'symbol-spacing': 420,
        },
        paint: { 'text-color': PALETTE.label, 'text-halo-color': PALETTE.background, 'text-halo-width': 1.4 },
      },
      ...(['far', 'near'] as const).map((band) => ({
        id: `landmarks-${band}`,
        type: 'symbol' as const,
        source: 'landmarks',
        // далеко — райони й Дніпро, зблизька — Майдан і Хрещатик
        minzoom: band === 'far' ? 12 : 14.6,
        maxzoom: band === 'far' ? 16.6 : 24,
        filter: (band === 'far'
          ? ['match', ['get', 'kind'], ['district', 'water'], true, false]
          : ['==', ['get', 'kind'], 'place']) as ExpressionSpecification,
        layout: {
          'text-field': ['get', 'name'] as ExpressionSpecification,
          'text-font': ['Noto Sans Regular'],
          'text-size': band === 'far' ? 13 : 12,
          'text-letter-spacing': band === 'far' ? 0.32 : 0.04,
          'text-padding': 8,
        },
        paint: {
          'text-color': (['match', ['get', 'kind'], 'water', PALETTE.labelWater, PALETTE.labelMajor] as ExpressionSpecification),
          'text-halo-color': PALETTE.background,
          'text-halo-width': 1.6,
        },
      })),
    ],
  };
}

import type { StyleSpecification } from 'maplibre-gl';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import { OPENFREEMAP, PALETTE } from './config';

/**
 * Темний «кінематографічний» стиль поверх тайлів OpenFreeMap (схема OpenMapTiles).
 * Будівлі сюди не входять — їх додає BuildingLayer, маршрут — RouteGlow.
 * Шари-якорі, до яких інші модулі вставляють свої шари:
 *   ANCHOR_BELOW_BUILDINGS — останній шар під будівлями
 *   ANCHOR_LABELS          — перший шар підписів (усе, що має бути над будівлями, йде перед ним)
 */
export const SOURCE_ID = 'openmaptiles';
export const ANCHOR_LABELS = 'road-labels';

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
    },
    light: {
      anchor: 'viewport',
      color: '#ffffff',
      intensity: 0.18,
      position: [1.4, 210, 38],
    },
    sky: {
      'sky-color': PALETTE.background,
      'horizon-color': '#1a0f07',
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
        paint: { 'fill-color': PALETTE.park, 'fill-opacity': 0.8 },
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
        paint: { 'line-color': '#1B1B1B', 'line-width': width(0.4, 1.6), 'line-dasharray': [2, 2] },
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
        paint: { 'line-color': PALETTE.road, 'line-width': width(0.8, 12), 'line-opacity': 0.85 },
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
        paint: { 'line-color': '#383838', 'line-width': width(1.8, 24) },
      },
      {
        id: 'rail',
        type: 'line',
        source: SOURCE_ID,
        'source-layer': 'transportation',
        filter: roadClass('rail', 'transit'),
        paint: { 'line-color': '#1E1E1E', 'line-width': width(0.6, 3), 'line-dasharray': [3, 3] },
      },
      // ── сюди BuildingLayer і RouteGlow вставляють свої шари ──
      {
        id: ANCHOR_LABELS,
        type: 'symbol',
        source: SOURCE_ID,
        'source-layer': 'transportation_name',
        minzoom: 15,
        filter: ['match', ['get', 'class'], ['primary', 'secondary', 'trunk', 'motorway'], true, false],
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 10.5,
          'text-letter-spacing': 0.08,
          'text-transform': 'uppercase',
          'symbol-spacing': 420,
        },
        paint: { 'text-color': PALETTE.label, 'text-halo-color': PALETTE.background, 'text-halo-width': 1.4 },
      },
    ],
  };
}

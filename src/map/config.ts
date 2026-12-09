import type { LngLatLike } from 'maplibre-gl';
import { color } from '../theme/tokens';

/** Кольори карти — з design tokens (src/theme/tokens.ts). */
export const PALETTE = {
  background: color.background,
  building: color.buildingWall,
  roof: color.buildingRoof,
  road: color.road,
  roadMinor: color.roadMinor,
  roadPath: color.roadPath,
  water: color.water,
  park: color.park,
  accent: color.accent,
  accentSecondary: color.accentSecondary,
  core: color.routeCore,
  glow: color.glow,
  label: color.mapLabel,
  labelMajor: color.mapLabelMajor,
  labelWater: color.mapLabelWater,
} as const;

/** Векторні тайли OpenFreeMap (схема OpenMapTiles, дані OpenStreetMap). */
export const OPENFREEMAP = {
  tiles: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
} as const;

/** Демо-місто: Київ. Старт — Хрещатик біля Майдану Незалежності. */
export const START_POINT: { name: string; lngLat: [number, number] } = {
  name: 'Старт · Майдан Незалежності',
  lngLat: [30.52296, 50.44896],
};

export const INITIAL_VIEW: {
  center: LngLatLike;
  zoom: number;
  pitch: number;
  bearing: number;
} = {
  center: [30.5226, 50.4482],
  zoom: 16.2,
  pitch: 60,
  bearing: -25,
};

export const VIEW_3D = { pitch: 60, bearing: -25 } as const;
export const MAX_PITCH = 85;

/** Радіус (м), у якому фасади «ловлять» світло маршруту. */
export const ENV_GLOW_RADIUS_M = 140;

/** Валюта демо-цін. */
export const CURRENCY = { code: 'UAH', symbol: '₴' } as const;

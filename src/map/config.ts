import type { LngLatLike } from 'maplibre-gl';

/** Палітра PLUGO — єдине джерело кольорів для карти й UI. */
export const PALETTE = {
  background: '#080808',
  building: '#1A1A1A',
  roof: '#252525',
  road: '#303030',
  roadMinor: '#222222',
  water: '#0B0F13',
  park: '#0C100C',
  accent: '#FF7800',
  core: '#FFE0B8',
  label: '#5C5C5C',
} as const;

/** Векторні тайли OpenFreeMap (схема OpenMapTiles, дані OpenStreetMap). */
export const OPENFREEMAP = {
  tiles: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
} as const;

/** Демо-місто: Чикаго. */
export const START_POINT: { name: string; lngLat: [number, number] } = {
  name: 'Старт · Michigan Ave',
  lngLat: [-87.62444, 41.88371],
};

export const INITIAL_VIEW: {
  center: LngLatLike;
  zoom: number;
  pitch: number;
  bearing: number;
} = {
  center: [-87.6296, 41.8862],
  zoom: 15.1,
  pitch: 62,
  bearing: -28,
};

export const VIEW_3D = { pitch: 62, bearing: -28 } as const;
export const MAX_PITCH = 85;

/** Радіус (м), у якому фасади «ловлять» світло маршруту. */
export const ENV_GLOW_RADIUS_M = 190;

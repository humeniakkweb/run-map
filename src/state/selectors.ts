import { useMemo } from 'react';
import { DEMO_STATIONS, type ChargingStation } from '@/data/stations';
import type { Vehicle } from '@/data/vehicles';
import { START_POINT } from '@/map/config';
import { distanceMeters } from '@/map/geo';
import { isCompatible, useApp, useVehicle, type Filters } from './store';

/** Відстань від демо-позиції користувача (Майдан) — по прямій, м. */
export const distanceTo = (s: ChargingStation) => distanceMeters(START_POINT.lngLat, s.lngLat);

const SPEED_MIN: Record<Filters['speed'], number> = { any: 0, fast: 50, ultra: 150 };

export function matches(s: ChargingStation, f: Filters, v: Vehicle | undefined) {
  if (f.availableNow && !(s.status === 'available' || s.status === 'limited')) return false;
  if (f.connectors.length && !s.connectors.some((c) => f.connectors.includes(c))) return false;
  if (s.powerKw < SPEED_MIN[f.speed]) return false;
  if (s.pricePerKwh > f.priceMax) return false;
  if (distanceTo(s) / 1000 > f.distanceMaxKm) return false;
  if (f.open24 && !s.open24) return false;
  if (f.compatible && !isCompatible(s, v)) return false;
  return true;
}

export function activeFilterCount(f: Filters) {
  let n = 0;
  if (f.availableNow) n++;
  if (f.connectors.length) n++;
  if (f.speed !== 'any') n++;
  if (f.priceMax < 20) n++;
  if (f.distanceMaxKm < 10) n++;
  if (f.open24) n++;
  if (f.compatible) n++;
  return n;
}

/** Станції після фільтрів, відсортовані за відстанню. */
export function useFilteredStations() {
  const filters = useApp((s) => s.filters);
  const vehicle = useVehicle();
  return useMemo(
    () => DEMO_STATIONS.filter((s) => matches(s, filters, vehicle)).sort((a, b) => distanceTo(a) - distanceTo(b)),
    [filters, vehicle],
  );
}

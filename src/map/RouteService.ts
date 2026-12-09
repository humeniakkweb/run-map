import type { LngLat } from './geo';

export interface DrivingRoute {
  coordinates: LngLat[];
  /** метри */
  distance: number;
  /** секунди */
  duration: number;
  provider: string;
}

/** Маршрут недоступний: сервіс не відповів або не знайшов дороги. Прямої лінії замість нього не малюємо. */
export class RouteUnavailableError extends Error {
  constructor(
    message: string,
    readonly reason: 'network' | 'no-route' | 'timeout' | 'aborted',
  ) {
    super(message);
    this.name = 'RouteUnavailableError';
  }
}

interface Provider {
  name: string;
  /** база OSRM-сумісного API, без /route/... */
  base: string;
}

/**
 * Автомобільні маршрути реальними дорогами через OSRM-сумісні сервіси.
 * Демо-сервери: спочатку project-osrm.org, далі FOSSGIS (routing.openstreetmap.de).
 * Для продакшну PLUGO підставте власний OSRM/Valhalla/GraphHopper тут.
 */
const PROVIDERS: Provider[] = [
  { name: 'OSRM · project-osrm.org', base: 'https://router.project-osrm.org/route/v1/driving' },
  { name: 'OSRM · FOSSGIS', base: 'https://routing.openstreetmap.de/routed-car/route/v1/driving' },
];

const TIMEOUT_MS = 9000;

async function requestOnce(p: Provider, from: LngLat, to: LngLat, outer: AbortSignal): Promise<DrivingRoute> {
  const url =
    `${p.base}/${from[0].toFixed(6)},${from[1].toFixed(6)};${to[0].toFixed(6)},${to[1].toFixed(6)}` +
    '?overview=full&geometries=geojson&steps=false&alternatives=false';

  const ctrl = new AbortController();
  const onOuterAbort = () => ctrl.abort();
  outer.addEventListener('abort', onOuterAbort);
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new RouteUnavailableError(`${p.name}: HTTP ${res.status}`, 'network');
    const json = (await res.json()) as {
      code?: string;
      routes?: { distance: number; duration: number; geometry: { coordinates: LngLat[] } }[];
    };
    const r = json.routes?.[0];
    if (json.code !== 'Ok' || !r || r.geometry.coordinates.length < 2) {
      throw new RouteUnavailableError(`${p.name}: маршрут не знайдено`, 'no-route');
    }
    return { coordinates: r.geometry.coordinates, distance: r.distance, duration: r.duration, provider: p.name };
  } catch (err) {
    if (err instanceof RouteUnavailableError) throw err;
    if (outer.aborted) throw new RouteUnavailableError('Запит скасовано', 'aborted');
    if (ctrl.signal.aborted) throw new RouteUnavailableError(`${p.name}: час очікування вичерпано`, 'timeout');
    throw new RouteUnavailableError(`${p.name}: мережа недоступна`, 'network');
  } finally {
    window.clearTimeout(timer);
    outer.removeEventListener('abort', onOuterAbort);
  }
}

export class RouteService {
  private cache = new Map<string, DrivingRoute>();

  async getDrivingRoute(from: LngLat, to: LngLat, signal: AbortSignal): Promise<DrivingRoute> {
    const key = `${from.join(',')}>${to.join(',')}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    let last: RouteUnavailableError | null = null;
    for (const p of PROVIDERS) {
      try {
        const route = await requestOnce(p, from, to, signal);
        this.cache.set(key, route);
        return route;
      } catch (err) {
        last = err as RouteUnavailableError;
        if (last.reason === 'aborted' || last.reason === 'no-route') break;
      }
    }
    throw last ?? new RouteUnavailableError('Сервіс маршрутів недоступний', 'network');
  }
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} м` : `${(m / 1000).toFixed(1).replace('.', ',')} км`;
}

export function formatDuration(s: number): string {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} хв`;
  return `${Math.floor(min / 60)} год ${min % 60} хв`;
}

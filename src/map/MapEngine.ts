import { Map as MLMap, AttributionControl, type PaddingOptions } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { INITIAL_VIEW, MAX_PITCH, START_POINT } from './config';
import { createMapStyle } from './MapStyle';
import { BuildingLayer } from './BuildingLayer';
import { RouteGlow } from './RouteGlow';
import { EnvironmentalGlow } from './EnvironmentalGlow';
import { ChargingStations, DEMO_STATIONS, type ChargingStation } from './ChargingStations';
import { CameraController, type ViewMode } from './CameraController';
import { RouteService, RouteUnavailableError, type DrivingRoute } from './RouteService';

export type RouteState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; route: DrivingRoute }
  | { status: 'error'; message: string };

export interface MapEngineEvents {
  onReady?: () => void;
  onFatal?: (message: string) => void;
  onSelect?: (station: ChargingStation | null) => void;
  onRoute?: (state: RouteState) => void;
  onCamera?: (cam: { bearing: number; pitch: number }) => void;
  onMode?: (mode: ViewMode) => void;
  onCinematic?: (on: boolean) => void;
}

export interface MapEngineOptions {
  container: HTMLElement;
  /** Відступи під UI-картки, щоб камера центрувала вміст у вільній частині екрана. */
  getPadding: () => PaddingOptions;
  stations?: ChargingStation[];
  events?: MapEngineEvents;
}

/**
 * Точка входу картографічного модуля PLUGO. Жодних залежностей від React —
 * engine можна вбудувати в будь-який UI повноцінного застосунку.
 */
export class MapEngine {
  readonly map: MLMap;
  readonly stations: ChargingStations;
  private readonly buildings: BuildingLayer;
  private readonly routeGlow: RouteGlow;
  private readonly envGlow: EnvironmentalGlow;
  readonly camera: CameraController;
  private readonly routes = new RouteService();
  private readonly ev: MapEngineEvents;
  private selected: ChargingStation | null = null;
  private routeAbort: AbortController | null = null;
  private camRaf = 0;
  private loaded = false;
  private visibleIds: Set<string> | null = null;
  private destroyed = false;

  constructor(opts: MapEngineOptions) {
    this.ev = opts.events ?? {};
    this.map = new MLMap({
      container: opts.container,
      style: createMapStyle(),
      ...INITIAL_VIEW,
      maxPitch: MAX_PITCH,
      minZoom: 10,
      maxZoom: 19.5,
      attributionControl: false,
      // preserveDrawingBuffer: Liquid Glass-компоненти читають кадр карти, щоб заломлювати його
      canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
      dragRotate: true,
      touchPitch: true,
      pitchWithRotate: true,
      fadeDuration: 200,
    });
    this.map.addControl(
      new AttributionControl({
        compact: true,
        customAttribution:
          '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · ' +
          '<a href="https://project-osrm.org" target="_blank" rel="noopener">OSRM</a>',
      }),
      'bottom-left',
    );

    this.buildings = new BuildingLayer(this.map);
    this.routeGlow = new RouteGlow(this.map);
    this.envGlow = new EnvironmentalGlow(this.map, this.buildings);
    this.stations = new ChargingStations(this.map, (id) => this.selectStation(id), opts.stations ?? DEMO_STATIONS);
    this.camera = new CameraController(this.map, this.buildings, opts.getPadding, (on) => this.ev.onCinematic?.(on));

    this.map.on('load', () => {
      if (this.destroyed) return;
      // порядок важливий: будівлі → світіння фасадів → маршрут (лінія лягає над усім)
      this.buildings.add(1);
      this.envGlow.add();
      this.routeGlow.add();
      this.stations.add();
      if (this.visibleIds) this.stations.setVisible(this.visibleIds);
      this.loaded = true;
      // атрибуція згорнута до кнопки (i) — розгортається за натисканням
      this.map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
      this.ev.onReady?.();
      this.emitCamera();
    });

    this.map.on('error', (e) => {
      const msg = (e.error && e.error.message) || '';
      console.warn('[PLUGO map]', msg);
      if (!this.loaded) this.ev.onFatal?.('Не вдалося завантажити картографічні дані. Перевірте з\'єднання.');
    });

    this.map.on('move', () => {
      cancelAnimationFrame(this.camRaf);
      this.camRaf = requestAnimationFrame(() => this.emitCamera());
    });

    this.map.on('click', () => {
      if (this.selected) this.deselect();
    });
  }

  private emitCamera() {
    this.ev.onCamera?.({ bearing: this.map.getBearing(), pitch: this.map.getPitch() });
  }

  // ── станції й маршрути ───────────────────────────────────────────────

  get selectedId() {
    return this.selected?.id ?? null;
  }

  /** Фільтри застосунку: які маркери показувати. */
  setVisibleStations(ids: Iterable<string>) {
    this.visibleIds = new Set(ids);
    if (this.loaded) this.stations.setVisible(this.visibleIds);
  }

  /** Переліт до точки (геолокація, «до мене»). */
  flyTo(lngLat: [number, number], zoom = 16.2) {
    this.camera.stopCinematic();
    this.map.flyTo({ center: lngLat, zoom, speed: 0.9, essential: true });
  }

  selectStation(id: string) {
    if (this.selected?.id === id) return;
    const s = this.stations.get(id);
    if (!s) return;
    this.selected = s;
    this.stations.setSelected(id);
    this.ev.onSelect?.(s);
    this.camera.flyToStation(s.lngLat);
    void this.buildRoute(s);
  }

  retryRoute() {
    if (this.selected) void this.buildRoute(this.selected);
  }

  private async buildRoute(s: ChargingStation) {
    this.routeAbort?.abort();
    const abort = new AbortController();
    this.routeAbort = abort;
    this.routeGlow.clear();
    this.envGlow.clear();
    this.ev.onRoute?.({ status: 'loading' });

    // даємо камері долетіти до станції, паралельно рахуючи маршрут
    const arrived = new Promise<void>((resolve) => {
      const t = window.setTimeout(resolve, 2600);
      this.map.once('moveend', () => {
        window.clearTimeout(t);
        resolve();
      });
    });

    try {
      const [route] = await Promise.all([this.routes.getDrivingRoute(START_POINT.lngLat, s.lngLat, abort.signal), arrived]);
      if (abort.signal.aborted || this.selected?.id !== s.id) return;
      this.ev.onRoute?.({ status: 'ready', route });
      // кадр після оновлення UI: картка на мобільному згортається, і її висота вже інша
      await new Promise((r) => window.setTimeout(r, 40));
      if (abort.signal.aborted || this.selected?.id !== s.id) return;
      this.camera.fitRoute(route.coordinates);
      this.routeGlow.show(route.coordinates, () => {
        if (this.selected?.id === s.id) this.envGlow.setRoute(route.coordinates);
      });
    } catch (err) {
      if (abort.signal.aborted) return;
      const message =
        err instanceof RouteUnavailableError && err.reason === 'no-route'
          ? 'Сервіс не знайшов автомобільного маршруту до цієї станції.'
          : 'Сервіс маршрутів зараз недоступний. Пряму лінію замість дороги не показуємо.';
      this.ev.onRoute?.({ status: 'error', message });
    }
  }

  deselect() {
    if (!this.selected && !this.routeAbort) return;
    this.routeAbort?.abort();
    this.routeAbort = null;
    this.selected = null;
    this.stations.setSelected(null);
    this.routeGlow.clear();
    this.envGlow.clear();
    this.ev.onSelect?.(null);
    this.ev.onRoute?.({ status: 'idle' });
  }

  // ── камера ────────────────────────────────────────────────────────────

  setMode(mode: ViewMode) {
    this.camera.stopCinematic();
    this.camera.setMode(mode);
    this.ev.onMode?.(mode);
  }

  toggleCinematic() {
    if (this.camera.isCinematic()) {
      this.camera.stopCinematic();
      return;
    }
    if (this.camera.getMode() === '2d') this.ev.onMode?.('3d');
    const stops = [START_POINT.lngLat, ...this.stations.stations.map((s) => s.lngLat)];
    this.camera.startCinematic(stops);
  }

  resize() {
    this.map.resize();
  }

  destroy() {
    this.destroyed = true;
    this.routeAbort?.abort();
    cancelAnimationFrame(this.camRaf);
    this.camera.destroy();
    this.routeGlow.destroy();
    this.envGlow.destroy();
    this.buildings.destroy();
    this.stations.destroy();
    this.map.remove();
  }
}

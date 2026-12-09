import { LngLatBounds, type Map as MLMap, type PaddingOptions } from 'maplibre-gl';
import { INITIAL_VIEW, MAX_PITCH, VIEW_3D } from './config';
import type { BuildingLayer } from './BuildingLayer';
import type { LngLat } from './geo';

export type ViewMode = '2d' | '3d';

/**
 * Камера: 2D/3D, плавні перельоти до станції й маршруту, обертання, Cinematic Mode.
 * `getPadding` дає відступи під плаваючі картки UI (на мобільному — знизу, на десктопі — справа).
 */
export class CameraController {
  private mode: ViewMode = '3d';
  private cinematicRaf = 0;
  private cinematicOn = false;
  private tourTimer = 0;
  private tourIndex = 0;

  constructor(
    private readonly map: MLMap,
    private readonly buildings: BuildingLayer,
    private readonly getPadding: () => PaddingOptions,
    private readonly onCinematicChange: (on: boolean) => void,
  ) {
    // будь-який жест користувача зупиняє кінорежим
    const stopOnUser = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent && this.cinematicOn) this.stopCinematic();
    };
    map.on('dragstart', stopOnUser);
    map.on('zoomstart', stopOnUser);
    map.on('rotatestart', stopOnUser);
    map.on('pitchstart', stopOnUser);
  }

  getMode() {
    return this.mode;
  }

  setMode(mode: ViewMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    const m = this.map;
    if (mode === '2d') {
      m.dragRotate.disable();
      m.touchZoomRotate.disableRotation();
      m.touchPitch.disable();
      m.keyboard.disableRotation();
      m.easeTo({ pitch: 0, bearing: 0, duration: 1000, essential: true });
      this.buildings.animateTo(0, 1000);
    } else {
      m.dragRotate.enable();
      m.touchZoomRotate.enableRotation();
      m.touchPitch.enable();
      m.keyboard.enableRotation();
      m.easeTo({ pitch: VIEW_3D.pitch, bearing: VIEW_3D.bearing, duration: 1200, essential: true });
      this.buildings.animateTo(1, 1100);
    }
  }

  private viewPitch() {
    return this.mode === '3d' ? 64 : 0;
  }

  /**
   * Відступи UI як зсув центру. Не передаємо `padding` у flyTo: у MapLibre він зберігається
   * в камері й потім додається до padding у fitBounds — маршрут виходив дрібним.
   */
  private uiOffset(): [number, number] {
    const p = this.getPadding();
    return [((p.left ?? 0) - (p.right ?? 0)) / 2, ((p.top ?? 0) - (p.bottom ?? 0)) / 2];
  }

  /** Плавне наближення до станції. */
  flyToStation(lngLat: LngLat) {
    this.stopCinematic();
    this.map.flyTo({
      center: lngLat,
      zoom: 16.6,
      pitch: this.viewPitch(),
      bearing: this.mode === '3d' ? this.map.getBearing() : 0,
      offset: this.uiOffset(),
      speed: 0.9,
      curve: 1.5,
      essential: true,
    });
  }

  /** Показати весь маршрут. */
  fitRoute(coords: LngLat[]) {
    const b = coords.reduce((acc, c) => acc.extend(c), new LngLatBounds(coords[0], coords[0]));
    const pad = this.getPadding();
    this.map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    const padding = {
      top: (pad.top ?? 0) + 28,
      bottom: (pad.bottom ?? 0) + 28,
      left: (pad.left ?? 0) + 24,
      right: (pad.right ?? 0) + 24,
    };
    // У 3D повертаємо камеру так, щоб маршрут займав якомога більше екрана
    // (на вертикальному мобільному це часто означає «маршрут уздовж екрана»).
    let bearing = 0;
    if (this.mode === '3d') {
      const current = this.map.getBearing();
      let best = -Infinity;
      for (let i = -4; i <= 4; i++) {
        const cand = current + i * 22.5;
        const cam = this.map.cameraForBounds(b, { padding, bearing: cand });
        // невеликий штраф за поворот — без зайвого «кружляння» камери
        const score = (cam?.zoom ?? -Infinity) - Math.abs(i) * 0.04;
        if (score > best) {
          best = score;
          bearing = cand;
        }
      }
    }
    // cameraForBounds рахує кадр для пласкої камери; з нахилом ближня частина маршруту
    // «розтягується» до низу екрана, тож трохи віддаляємо, щоб маршрут влазив повністю.
    const cam = this.map.cameraForBounds(b, { padding, bearing });
    if (!cam) return;
    const tilt = this.mode === '3d' ? 52 : 0;
    this.map.easeTo({
      center: cam.center,
      zoom: Math.min(16.4, (cam.zoom ?? 15) - (tilt ? 0.45 : 0)),
      bearing,
      pitch: tilt,
      duration: 1600,
      essential: true,
    });
  }

  zoomBy(delta: number) {
    this.map.easeTo({ zoom: this.map.getZoom() + delta, duration: 350 });
  }

  rotateBy(deg: number) {
    if (this.mode === '2d') return;
    this.map.easeTo({ bearing: this.map.getBearing() + deg, duration: 600 });
  }

  resetNorth() {
    this.map.easeTo({ bearing: 0, duration: 700 });
  }

  tiltBy(deg: number) {
    if (this.mode === '2d') return;
    const p = Math.max(0, Math.min(MAX_PITCH, this.map.getPitch() + deg));
    this.map.easeTo({ pitch: p, duration: 450 });
  }

  home() {
    this.stopCinematic();
    this.map.flyTo({
      ...INITIAL_VIEW,
      pitch: this.mode === '3d' ? INITIAL_VIEW.pitch : 0,
      bearing: this.mode === '3d' ? INITIAL_VIEW.bearing : 0,
      speed: 0.8,
      essential: true,
    });
  }

  // ── Cinematic Camera Mode ────────────────────────────────────────────
  // Повільна орбіта навколо точки + переліт до наступної станції кожні ~9 с.

  isCinematic() {
    return this.cinematicOn;
  }

  startCinematic(stops: LngLat[]) {
    if (this.cinematicOn) return;
    if (this.mode === '2d') this.setMode('3d');
    this.cinematicOn = true;
    this.onCinematicChange(true);
    this.orbit();
    const next = () => {
      if (!this.cinematicOn || !stops.length) return;
      this.tourIndex = (this.tourIndex + 1) % stops.length;
      cancelAnimationFrame(this.cinematicRaf);
      this.map.flyTo({
        center: stops[this.tourIndex],
        zoom: 16.2 + Math.random() * 0.6,
        pitch: 66 + Math.random() * 8,
        bearing: this.map.getBearing() + 70 + Math.random() * 60,
        duration: 5200,
        curve: 1.25,
        essential: true,
      });
      this.map.once('moveend', () => {
        if (this.cinematicOn) this.orbit();
      });
      this.tourTimer = window.setTimeout(next, 5200 + 8000);
    };
    this.tourTimer = window.setTimeout(next, 7000);
  }

  private orbit() {
    let last = performance.now();
    const step = (now: number) => {
      if (!this.cinematicOn) return;
      const dt = Math.min(64, now - last);
      last = now;
      this.map.setBearing(this.map.getBearing() + dt * 0.006);
      this.cinematicRaf = requestAnimationFrame(step);
    };
    this.cinematicRaf = requestAnimationFrame(step);
  }

  stopCinematic() {
    if (!this.cinematicOn) return;
    this.cinematicOn = false;
    cancelAnimationFrame(this.cinematicRaf);
    window.clearTimeout(this.tourTimer);
    this.map.stop();
    this.onCinematicChange(false);
  }

  destroy() {
    this.cinematicOn = false;
    cancelAnimationFrame(this.cinematicRaf);
    window.clearTimeout(this.tourTimer);
  }
}

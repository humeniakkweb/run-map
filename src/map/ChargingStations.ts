import { Marker, type Map as MLMap } from 'maplibre-gl';
import { START_POINT } from './config';
import { DEMO_STATIONS, STATUS_LABEL, type ChargingStation } from '@/data/stations';

export { DEMO_STATIONS, STATUS_LABEL };
export type { ChargingStation, StationStatus, Connector } from '@/data/stations';

/**
 * Власні мінімалістичні DOM-маркери станцій. Вибраний маркер — з м'ятним
 * неоновим світінням і пульсацією (CSS у styles.css, класи .plugo-marker*).
 * Відфільтровані станції ховаються (setVisible), а не видаляються — щоб не смикати DOM.
 */
export class ChargingStations {
  private markers = new Map<string, { marker: Marker; el: HTMLButtonElement }>();
  private startMarker: Marker | null = null;
  private selectedId: string | null = null;

  constructor(
    private readonly map: MLMap,
    private readonly onSelect: (id: string) => void,
    readonly stations: ChargingStation[] = DEMO_STATIONS,
  ) {}

  add() {
    for (const s of this.stations) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `plugo-marker plugo-marker--${s.status}`;
      el.setAttribute('aria-label', `${s.name}, ${s.powerKw} кВт, ${STATUS_LABEL[s.status]} (Demo)`);
      el.innerHTML =
        '<span class="plugo-marker__pulse"></span><span class="plugo-marker__ring"></span>' +
        `<span class="plugo-marker__dot"></span><span class="plugo-marker__kw">${s.powerKw}<small>кВт</small></span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelect(s.id);
      });
      const marker = new Marker({ element: el, anchor: 'center', pitchAlignment: 'viewport', rotationAlignment: 'viewport' })
        .setLngLat(s.lngLat)
        .addTo(this.map);
      this.markers.set(s.id, { marker, el });
    }

    const start = document.createElement('div');
    start.className = 'plugo-start';
    start.innerHTML = `<span class="plugo-start__dot"></span><span class="plugo-start__label">${START_POINT.name}</span>`;
    this.startMarker = new Marker({ element: start, anchor: 'center' }).setLngLat(START_POINT.lngLat).addTo(this.map);
  }

  get(id: string) {
    return this.stations.find((s) => s.id === id) ?? null;
  }

  /** Показує лише станції з `ids` (вибрана лишається видимою завжди). */
  setVisible(ids: Set<string>) {
    this.markers.forEach(({ el }, id) => {
      const show = ids.has(id) || id === this.selectedId;
      el.classList.toggle('is-hidden', !show);
      el.tabIndex = show ? 0 : -1;
    });
  }

  setSelected(id: string | null) {
    if (this.selectedId) this.markers.get(this.selectedId)?.el.classList.remove('is-selected');
    this.selectedId = id;
    if (id) {
      const m = this.markers.get(id);
      m?.el.classList.add('is-selected');
      m?.el.classList.remove('is-hidden');
      this.markers.forEach(({ el }, key) => (el.style.zIndex = key === id ? '3' : '1'));
    }
  }

  destroy() {
    this.markers.forEach(({ marker }) => marker.remove());
    this.markers.clear();
    this.startMarker?.remove();
  }
}

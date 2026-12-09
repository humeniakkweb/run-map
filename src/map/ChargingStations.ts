import { Marker, type Map as MLMap } from 'maplibre-gl';
import { START_POINT } from './config';
import type { LngLat } from './geo';

export type StationStatus = 'available' | 'limited' | 'busy' | 'offline';
export type Connector = 'CCS1' | 'NACS' | 'CHAdeMO' | 'J1772';

export interface ChargingStation {
  id: string;
  name: string;
  address: string;
  lngLat: LngLat;
  powerKw: number;
  connectors: Connector[];
  portsAvailable: number;
  portsTotal: number;
  /** USD за кВт·год */
  pricePerKwh: number;
  status: StationStatus;
  /** Усі станції цього етапу — демонстраційні */
  demo: true;
}

/** DEMO-дані: вигадані станції, прив'язані до реальних вулиць Чикаго. Не є реальними зарядними. */
export const DEMO_STATIONS: ChargingStation[] = [
  { id: 'riverwalk', name: 'PLUGO Riverwalk Hub', address: 'E Wacker Dr & N Michigan Ave', lngLat: [-87.62501, 41.88693], powerKw: 350, connectors: ['CCS1', 'NACS'], portsAvailable: 4, portsTotal: 6, pricePerKwh: 0.48, status: 'available', demo: true },
  { id: 'millennium', name: 'Millennium Park Garage', address: '5 S Columbus Dr', lngLat: [-87.62102, 41.88218], powerKw: 150, connectors: ['CCS1', 'CHAdeMO'], portsAvailable: 1, portsTotal: 8, pricePerKwh: 0.42, status: 'limited', demo: true },
  { id: 'navy-pier', name: 'Navy Pier East Lot', address: '600 E Grand Ave', lngLat: [-87.60873, 41.89196], powerKw: 250, connectors: ['NACS', 'CCS1'], portsAvailable: 5, portsTotal: 10, pricePerKwh: 0.45, status: 'available', demo: true },
  { id: 'streeterville', name: 'Streeterville Point', address: 'E Ontario St & N St Clair St', lngLat: [-87.62275, 41.89341], powerKw: 50, connectors: ['J1772', 'CCS1'], portsAvailable: 0, portsTotal: 4, pricePerKwh: 0.36, status: 'busy', demo: true },
  { id: 'river-north', name: 'River North Supercharge', address: 'N Clark St & W Kinzie St', lngLat: [-87.63111, 41.88941], powerKw: 350, connectors: ['NACS'], portsAvailable: 7, portsTotal: 12, pricePerKwh: 0.5, status: 'available', demo: true },
  { id: 'fulton', name: 'West Loop · Fulton Market', address: 'W Fulton Market & N Green St', lngLat: [-87.64877, 41.88674], powerKw: 150, connectors: ['CCS1', 'NACS'], portsAvailable: 2, portsTotal: 6, pricePerKwh: 0.44, status: 'available', demo: true },
  { id: 'union', name: 'Union Station Parking', address: 'S Canal St & W Jackson Blvd', lngLat: [-87.63931, 41.87801], powerKw: 100, connectors: ['CCS1', 'J1772'], portsAvailable: 1, portsTotal: 5, pricePerKwh: 0.39, status: 'limited', demo: true },
  { id: 'roosevelt', name: 'South Loop · Roosevelt', address: 'W Roosevelt Rd & S State St', lngLat: [-87.62693, 41.86741], powerKw: 250, connectors: ['NACS', 'CCS1'], portsAvailable: 3, portsTotal: 8, pricePerKwh: 0.46, status: 'available', demo: true },
  { id: 'museum', name: 'Museum Campus', address: '1400 S Lake Shore Dr', lngLat: [-87.61522, 41.86633], powerKw: 50, connectors: ['CHAdeMO', 'J1772'], portsAvailable: 0, portsTotal: 4, pricePerKwh: 0.34, status: 'offline', demo: true },
  { id: 'oak-st', name: 'Gold Coast · Oak St', address: 'E Oak St & N Rush St', lngLat: [-87.62657, 41.90083], powerKw: 150, connectors: ['CCS1', 'NACS'], portsAvailable: 2, portsTotal: 4, pricePerKwh: 0.47, status: 'available', demo: true },
  { id: 'old-town', name: 'Old Town · Wells St', address: 'N Wells St & W North Ave', lngLat: [-87.63472, 41.91071], powerKw: 100, connectors: ['CCS1', 'J1772'], portsAvailable: 3, portsTotal: 4, pricePerKwh: 0.38, status: 'available', demo: true },
  { id: 'lincoln-park', name: 'Lincoln Park Zoo Lot', address: '2400 N Cannon Dr', lngLat: [-87.63306, 41.92197], powerKw: 250, connectors: ['NACS', 'CCS1'], portsAvailable: 6, portsTotal: 8, pricePerKwh: 0.45, status: 'available', demo: true },
];

export const STATUS_LABEL: Record<StationStatus, string> = {
  available: 'Вільно',
  limited: 'Мало місць',
  busy: 'Усі зайняті',
  offline: 'Не працює',
};

/**
 * Власні мінімалістичні DOM-маркери станцій. Вибраний маркер — з помаранчевим
 * світінням і пульсацією (CSS у styles.css, класи .plugo-marker*).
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

  setSelected(id: string | null) {
    if (this.selectedId) this.markers.get(this.selectedId)?.el.classList.remove('is-selected');
    this.selectedId = id;
    if (id) {
      const m = this.markers.get(id);
      m?.el.classList.add('is-selected');
      // вибраний маркер — над іншими
      this.markers.forEach(({ el }, key) => (el.style.zIndex = key === id ? '3' : '1'));
    }
  }

  destroy() {
    this.markers.forEach(({ marker }) => marker.remove());
    this.markers.clear();
    this.startMarker?.remove();
  }
}

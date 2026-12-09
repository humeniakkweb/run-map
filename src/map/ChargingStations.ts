import { Marker, type Map as MLMap } from 'maplibre-gl';
import { START_POINT } from './config';
import type { LngLat } from './geo';

export type StationStatus = 'available' | 'limited' | 'busy' | 'offline';
export type Connector = 'CCS2' | 'Type 2' | 'CHAdeMO' | 'GB/T';

export interface ChargingStation {
  id: string;
  name: string;
  address: string;
  lngLat: LngLat;
  powerKw: number;
  connectors: Connector[];
  portsAvailable: number;
  portsTotal: number;
  /** грн за кВт·год */
  pricePerKwh: number;
  status: StationStatus;
  /** Усі станції цього етапу — демонстраційні */
  demo: true;
}

/** DEMO-дані: вигадані станції, прив'язані до реальних вулиць Києва. Не є реальними зарядними. */
export const DEMO_STATIONS: ChargingStation[] = [
  { id: 'khreshchatyk', name: 'PLUGO Хрещатик Хаб', address: 'вул. Хрещатик, біля вул. Богдана Хмельницького', lngLat: [30.52162, 50.44676], powerKw: 180, connectors: ['CCS2', 'Type 2'], portsAvailable: 4, portsTotal: 6, pricePerKwh: 17.9, status: 'available', demo: true },
  { id: 'besarabka', name: 'Бессарабська площа', address: 'Бессарабська пл. · вул. Басейна', lngLat: [30.52079, 50.44166], powerKw: 120, connectors: ['CCS2', 'CHAdeMO'], portsAvailable: 1, portsTotal: 6, pricePerKwh: 16.5, status: 'limited', demo: true },
  { id: 'zoloti-vorota', name: 'Золоті ворота', address: 'вул. Володимирська · вул. Ярославів Вал', lngLat: [30.51368, 50.44863], powerKw: 60, connectors: ['CCS2', 'Type 2'], portsAvailable: 2, portsTotal: 4, pricePerKwh: 14.9, status: 'available', demo: true },
  { id: 'arsenalna', name: 'Печерськ · Арсенальна', address: 'вул. Івана Мазепи, біля м. Арсенальна', lngLat: [30.54515, 50.44405], powerKw: 150, connectors: ['CCS2'], portsAvailable: 0, portsTotal: 4, pricePerKwh: 17.5, status: 'busy', demo: true },
  { id: 'lavrska', name: 'Печерськ · Лаврська', address: 'вул. Лаврська', lngLat: [30.55163, 50.43958], powerKw: 240, connectors: ['CCS2', 'GB/T'], portsAvailable: 5, portsTotal: 8, pricePerKwh: 18.9, status: 'available', demo: true },
  { id: 'klovska', name: 'Кловський узвіз', address: 'Кловський узвіз · вул. Шовковична', lngLat: [30.53262, 50.43712], powerKw: 90, connectors: ['CCS2', 'Type 2'], portsAvailable: 3, portsTotal: 4, pricePerKwh: 15.9, status: 'available', demo: true },
  { id: 'olimpiyskyi', name: 'НСК «Олімпійський»', address: 'вул. Велика Васильківська', lngLat: [30.51996, 50.43459], powerKw: 200, connectors: ['CCS2', 'CHAdeMO'], portsAvailable: 6, portsTotal: 10, pricePerKwh: 17.2, status: 'available', demo: true },
  { id: 'poshtova', name: 'Поштова площа', address: 'вул. Петра Сагайдачного, біля Поштової пл.', lngLat: [30.5264, 50.4579], powerKw: 150, connectors: ['CCS2', 'Type 2'], portsAvailable: 2, portsTotal: 6, pricePerKwh: 16.9, status: 'limited', demo: true },
  { id: 'kontraktova', name: 'Поділ · Контрактова', address: 'Контрактова пл. · вул. Сагайдачного', lngLat: [30.51525, 50.46493], powerKw: 120, connectors: ['CCS2', 'Type 2'], portsAvailable: 3, portsTotal: 6, pricePerKwh: 16.5, status: 'available', demo: true },
  { id: 'nyzhnii-val', name: 'Поділ · Нижній Вал', address: 'вул. Нижній Вал', lngLat: [30.50893, 50.46602], powerKw: 50, connectors: ['CHAdeMO', 'Type 2'], portsAvailable: 0, portsTotal: 2, pricePerKwh: 13.9, status: 'offline', demo: true },
  { id: 'lvivska', name: 'Львівська площа', address: 'Львівська пл. · вул. Січових Стрільців', lngLat: [30.50991, 50.45424], powerKw: 90, connectors: ['CCS2', 'Type 2'], portsAvailable: 2, portsTotal: 4, pricePerKwh: 15.5, status: 'available', demo: true },
  { id: 'livyi-bereh', name: 'Лівий берег', address: 'Броварський просп., біля м. Лівобережна', lngLat: [30.59797, 50.45166], powerKw: 300, connectors: ['CCS2', 'GB/T'], portsAvailable: 7, portsTotal: 12, pricePerKwh: 19.9, status: 'available', demo: true },
];

export const STATUS_LABEL: Record<StationStatus, string> = {
  available: 'Вільно',
  limited: 'Мало місць',
  busy: 'Усі зайняті',
  offline: 'Не працює',
};

/**
 * Власні мінімалістичні DOM-маркери станцій. Вибраний маркер — з м'ятним
 * неоновим світінням і пульсацією (CSS у styles.css, класи .plugo-marker*).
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

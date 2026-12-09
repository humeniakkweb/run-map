import type { LngLat } from '@/map/geo';

/**
 * DEMO-дані зарядних станцій Києва. Назви вигадані, прив'язані до реальних вулиць;
 * тарифи, порти, рейтинги й статуси — демонстраційні.
 */

export type StationStatus = 'available' | 'limited' | 'busy' | 'offline';
export type Connector = 'CCS2' | 'Type 2' | 'CHAdeMO' | 'GB/T';
export type PortStatus = 'available' | 'occupied' | 'offline';
export type StationConcept = 'hub' | 'garage' | 'street' | 'riverside';

export interface ChargingPortInfo {
  id: string;
  label: string;
  connector: Connector;
  powerKw: number;
  status: PortStatus;
}

export interface ChargingStation {
  id: string;
  name: string;
  address: string;
  district: string;
  lngLat: LngLat;
  /** Максимальна потужність станції */
  powerKw: number;
  connectors: Connector[];
  ports: ChargingPortInfo[];
  portsAvailable: number;
  portsTotal: number;
  /** грн за кВт·год */
  pricePerKwh: number;
  /** грн за хвилину простою після завершення */
  idleFeePerMin: number;
  status: StationStatus;
  rating: number;
  reviews: number;
  open24: boolean;
  hours: string;
  amenities: string[];
  concept: StationConcept;
  /** Усі станції цього етапу — демонстраційні */
  demo: true;
}

type Seed = Omit<ChargingStation, 'ports' | 'portsAvailable' | 'portsTotal' | 'connectors' | 'status' | 'demo'> & {
  ports: [Connector, number, PortStatus][];
  offline?: boolean;
};

function build(seed: Seed): ChargingStation {
  const ports: ChargingPortInfo[] = seed.ports.map(([connector, powerKw, status], i) => ({
    id: `${seed.id}-${i + 1}`,
    label: `${String.fromCharCode(65 + Math.floor(i / 2))}${(i % 2) + 1}`,
    connector,
    powerKw,
    status: seed.offline ? 'offline' : status,
  }));
  const free = ports.filter((p) => p.status === 'available').length;
  const status: StationStatus = seed.offline ? 'offline' : free === 0 ? 'busy' : free / ports.length <= 0.34 ? 'limited' : 'available';
  const { ports: _ignored, offline: _o, ...rest } = seed;
  void _ignored;
  void _o;
  return {
    ...rest,
    ports,
    portsAvailable: free,
    portsTotal: ports.length,
    connectors: [...new Set(ports.map((p) => p.connector))],
    status,
    demo: true,
  };
}

const SEEDS: Seed[] = [
  {
    id: 'khreshchatyk', name: 'PLUGO Хрещатик Хаб', address: 'вул. Хрещатик, біля вул. Богдана Хмельницького', district: 'Центр',
    lngLat: [30.52162, 50.44676], powerKw: 180, pricePerKwh: 17.9, idleFeePerMin: 2, rating: 4.8, reviews: 412, open24: true, hours: 'Цілодобово',
    amenities: ['Кав\'ярня', 'Wi-Fi', 'Укриття'], concept: 'hub',
    ports: [['CCS2', 180, 'available'], ['CCS2', 180, 'occupied'], ['CCS2', 120, 'available'], ['Type 2', 22, 'available'], ['Type 2', 22, 'available'], ['CCS2', 180, 'occupied']],
  },
  {
    id: 'besarabka', name: 'Бессарабська площа', address: 'Бессарабська пл. · вул. Басейна', district: 'Центр',
    lngLat: [30.52079, 50.44166], powerKw: 120, pricePerKwh: 16.5, idleFeePerMin: 2, rating: 4.5, reviews: 268, open24: false, hours: '07:00 – 23:00',
    amenities: ['ТРЦ', 'Паркінг'], concept: 'garage',
    ports: [['CCS2', 120, 'available'], ['CHAdeMO', 50, 'occupied'], ['CCS2', 120, 'occupied'], ['Type 2', 22, 'occupied'], ['CCS2', 60, 'offline'], ['Type 2', 22, 'occupied']],
  },
  {
    id: 'zoloti-vorota', name: 'Золоті ворота', address: 'вул. Володимирська · вул. Ярославів Вал', district: 'Шевченківський',
    lngLat: [30.51368, 50.44863], powerKw: 60, pricePerKwh: 14.9, idleFeePerMin: 1.5, rating: 4.3, reviews: 97, open24: true, hours: 'Цілодобово',
    amenities: ['Кав\'ярня'], concept: 'street',
    ports: [['CCS2', 60, 'available'], ['Type 2', 22, 'available'], ['CCS2', 60, 'occupied'], ['Type 2', 11, 'occupied']],
  },
  {
    id: 'arsenalna', name: 'Печерськ · Арсенальна', address: 'вул. Івана Мазепи, біля м. Арсенальна', district: 'Печерськ',
    lngLat: [30.54515, 50.44405], powerKw: 150, pricePerKwh: 17.5, idleFeePerMin: 2, rating: 4.6, reviews: 153, open24: true, hours: 'Цілодобово',
    amenities: ['Укриття'], concept: 'street',
    ports: [['CCS2', 150, 'occupied'], ['CCS2', 150, 'occupied'], ['CCS2', 150, 'occupied'], ['Type 2', 22, 'occupied']],
  },
  {
    id: 'lavrska', name: 'Печерськ · Лаврська', address: 'вул. Лаврська', district: 'Печерськ',
    lngLat: [30.55163, 50.43958], powerKw: 240, pricePerKwh: 18.9, idleFeePerMin: 2.5, rating: 4.9, reviews: 521, open24: true, hours: 'Цілодобово',
    amenities: ['Лаунж', 'Wi-Fi', 'WC', 'Укриття'], concept: 'hub',
    ports: [['CCS2', 240, 'available'], ['CCS2', 240, 'available'], ['GB/T', 120, 'available'], ['CCS2', 240, 'occupied'], ['Type 2', 22, 'available'], ['CCS2', 240, 'occupied'], ['GB/T', 120, 'available'], ['Type 2', 22, 'occupied']],
  },
  {
    id: 'klovska', name: 'Кловський узвіз', address: 'Кловський узвіз · вул. Шовковична', district: 'Печерськ',
    lngLat: [30.53262, 50.43712], powerKw: 90, pricePerKwh: 15.9, idleFeePerMin: 1.5, rating: 4.4, reviews: 88, open24: false, hours: '06:00 – 00:00',
    amenities: ['Паркінг'], concept: 'garage',
    ports: [['CCS2', 90, 'available'], ['Type 2', 22, 'available'], ['CCS2', 90, 'available'], ['Type 2', 22, 'occupied']],
  },
  {
    id: 'olimpiyskyi', name: 'НСК «Олімпійський»', address: 'вул. Велика Васильківська', district: 'Голосіївський',
    lngLat: [30.51996, 50.43459], powerKw: 200, pricePerKwh: 17.2, idleFeePerMin: 2, rating: 4.7, reviews: 304, open24: true, hours: 'Цілодобово',
    amenities: ['ТРЦ', 'Паркінг', 'WC'], concept: 'garage',
    ports: [['CCS2', 200, 'available'], ['CHAdeMO', 50, 'available'], ['CCS2', 200, 'available'], ['CCS2', 200, 'occupied'], ['Type 2', 22, 'available'], ['Type 2', 22, 'occupied'], ['CCS2', 120, 'available'], ['CHAdeMO', 50, 'occupied'], ['Type 2', 22, 'available'], ['CCS2', 120, 'occupied']],
  },
  {
    id: 'poshtova', name: 'Поштова площа', address: 'вул. Петра Сагайдачного, біля Поштової пл.', district: 'Поділ',
    lngLat: [30.5264, 50.4579], powerKw: 150, pricePerKwh: 16.9, idleFeePerMin: 2, rating: 4.5, reviews: 176, open24: true, hours: 'Цілодобово',
    amenities: ['Набережна', 'Кав\'ярня'], concept: 'riverside',
    ports: [['CCS2', 150, 'available'], ['Type 2', 22, 'occupied'], ['CCS2', 150, 'occupied'], ['Type 2', 22, 'occupied'], ['CCS2', 100, 'occupied'], ['Type 2', 22, 'available']],
  },
  {
    id: 'kontraktova', name: 'Поділ · Контрактова', address: 'Контрактова пл. · вул. Сагайдачного', district: 'Поділ',
    lngLat: [30.51525, 50.46493], powerKw: 120, pricePerKwh: 16.5, idleFeePerMin: 1.5, rating: 4.6, reviews: 211, open24: false, hours: '07:00 – 01:00',
    amenities: ['Кав\'ярня', 'Wi-Fi'], concept: 'street',
    ports: [['CCS2', 120, 'available'], ['Type 2', 22, 'available'], ['CCS2', 120, 'occupied'], ['Type 2', 22, 'available'], ['CCS2', 60, 'occupied'], ['Type 2', 22, 'available']],
  },
  {
    id: 'nyzhnii-val', name: 'Поділ · Нижній Вал', address: 'вул. Нижній Вал', district: 'Поділ',
    lngLat: [30.50893, 50.46602], powerKw: 50, pricePerKwh: 13.9, idleFeePerMin: 1, rating: 3.9, reviews: 41, open24: true, hours: 'Цілодобово',
    amenities: [], concept: 'street', offline: true,
    ports: [['CHAdeMO', 50, 'offline'], ['Type 2', 22, 'offline']],
  },
  {
    id: 'lvivska', name: 'Львівська площа', address: 'Львівська пл. · вул. Січових Стрільців', district: 'Шевченківський',
    lngLat: [30.50991, 50.45424], powerKw: 90, pricePerKwh: 15.5, idleFeePerMin: 1.5, rating: 4.2, reviews: 64, open24: false, hours: '08:00 – 22:00',
    amenities: ['Паркінг'], concept: 'garage',
    ports: [['CCS2', 90, 'available'], ['Type 2', 22, 'available'], ['CCS2', 90, 'occupied'], ['Type 2', 22, 'occupied']],
  },
  {
    id: 'livyi-bereh', name: 'Лівий берег', address: 'Броварський просп., біля м. Лівобережна', district: 'Дніпровський',
    lngLat: [30.59797, 50.45166], powerKw: 300, pricePerKwh: 19.9, idleFeePerMin: 2.5, rating: 4.8, reviews: 389, open24: true, hours: 'Цілодобово',
    amenities: ['Лаунж', 'WC', 'Магазин', 'Укриття'], concept: 'hub',
    ports: [['CCS2', 300, 'available'], ['CCS2', 300, 'available'], ['GB/T', 150, 'available'], ['CCS2', 300, 'occupied'], ['CCS2', 300, 'available'], ['Type 2', 22, 'available'], ['GB/T', 150, 'occupied'], ['CCS2', 300, 'occupied'], ['Type 2', 22, 'available'], ['CCS2', 150, 'available'], ['CHAdeMO', 50, 'available'], ['CCS2', 150, 'occupied']],
  },
];

export const DEMO_STATIONS: ChargingStation[] = SEEDS.map(build);

export const stationById = (id: string | null | undefined) => DEMO_STATIONS.find((s) => s.id === id) ?? null;

export const STATUS_LABEL: Record<StationStatus, string> = {
  available: 'Вільно',
  limited: 'Мало місць',
  busy: 'Усі зайняті',
  offline: 'Не працює',
};

export const PORT_STATUS_LABEL: Record<PortStatus, string> = {
  available: 'Вільний',
  occupied: 'Зайнятий',
  offline: 'Не працює',
};

export const ALL_CONNECTORS: Connector[] = ['CCS2', 'Type 2', 'CHAdeMO', 'GB/T'];

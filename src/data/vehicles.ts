import type { Connector } from './stations';

/** Демонстраційні автомобілі. Характеристики — приблизні публічні значення, рівень заряду — демо. */
export interface Vehicle {
  id: string;
  make: string;
  model: string;
  trim: string;
  /** корисна ємність батареї, кВт·год */
  batteryKwh: number;
  maxDcKw: number;
  maxAcKw: number;
  connectors: Connector[];
  /** витрата, кВт·год / 100 км */
  consumption: number;
  /** демо-рівень заряду 0..1 */
  soc: number;
  /** колір кузова для візуалізації */
  paint: string;
  plate: string;
  builtIn?: boolean;
}

export const DEMO_VEHICLES: Vehicle[] = [
  {
    id: 'tesla-m3', make: 'Tesla', model: 'Model 3', trim: 'Long Range AWD', batteryKwh: 75, maxDcKw: 250, maxAcKw: 11,
    connectors: ['CCS2', 'Type 2'], consumption: 15.2, soc: 0.42, paint: '#D9DEE0', plate: 'AA 0420 EV', builtIn: true,
  },
  {
    id: 'taycan', make: 'Porsche', model: 'Taycan', trim: '4S Performance Plus', batteryKwh: 83.7, maxDcKw: 270, maxAcKw: 11,
    connectors: ['CCS2', 'Type 2'], consumption: 20.4, soc: 0.68, paint: '#2B3A3A', plate: 'KA 9119 PT', builtIn: true,
  },
  {
    id: 'ioniq5', make: 'Hyundai', model: 'IONIQ 5', trim: 'Long Range RWD', batteryKwh: 77.4, maxDcKw: 233, maxAcKw: 11,
    connectors: ['CCS2', 'Type 2'], consumption: 17.9, soc: 0.27, paint: '#8E9A94', plate: 'AI 5005 HY', builtIn: true,
  },
];

/** Каталог для «Додати автомобіль» (демо). */
export const VEHICLE_CATALOG: Omit<Vehicle, 'id' | 'soc' | 'plate'>[] = [
  { make: 'Nissan', model: 'Leaf', trim: 'e+ 62 kWh', batteryKwh: 59, maxDcKw: 100, maxAcKw: 6.6, connectors: ['CHAdeMO', 'Type 2'], consumption: 17.1, paint: '#B7C3C7' },
  { make: 'Volkswagen', model: 'ID.4', trim: 'Pro 77 kWh', batteryKwh: 77, maxDcKw: 135, maxAcKw: 11, connectors: ['CCS2', 'Type 2'], consumption: 18.3, paint: '#4F5A60' },
  { make: 'BYD', model: 'Song Plus', trim: 'EV Flagship', batteryKwh: 71.8, maxDcKw: 110, maxAcKw: 7, connectors: ['GB/T'], consumption: 16.9, paint: '#6E2B2B' },
  { make: 'Kia', model: 'EV6', trim: 'GT-Line AWD', batteryKwh: 77.4, maxDcKw: 233, maxAcKw: 11, connectors: ['CCS2', 'Type 2'], consumption: 18.0, paint: '#1F2A2E' },
];

export const vehicleName = (v: Pick<Vehicle, 'make' | 'model'>) => `${v.make} ${v.model}`;

export const rangeKm = (v: Vehicle) => Math.round(((v.soc * v.batteryKwh) / v.consumption) * 100);

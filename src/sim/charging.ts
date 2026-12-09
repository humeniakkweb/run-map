/**
 * Демонстраційна симуляція заряджання. Усі показники виводяться з однієї моделі:
 *   потужність = min(порт, авто) × крива (знижується після ~50% і різко після 80%);
 *   енергія += потужність × Δt;  SoC += енергія / ємність;  вартість = енергія × тариф.
 * Час прискорено: 1 секунда реального часу = 1 хвилина симуляції (×60).
 */

export const SIM_SPEED = 60;

export type ChargePhase = 'connect' | 'init' | 'charging' | 'completed';

export interface ChargingSession {
  id: string;
  stationId: string;
  portId: string;
  vehicleId: string;
  bookingId?: string;
  phase: ChargePhase;
  /** ISO реального початку заряджання */
  startedAt: string;
  /** хвилини симуляції */
  simMinutes: number;
  socStart: number;
  soc: number;
  targetSoc: number;
  energyKwh: number;
  powerKw: number;
  costUah: number;
  tariff: number;
  /** ліміт потужності: min(порт, авто), кВт */
  limitKw: number;
  batteryKwh: number;
  /** історія потужності для графіка: [хвилина, кВт] */
  powerLog: [number, number][];
  stoppedByUser?: boolean;
}

/** Частка максимальної потужності залежно від рівня заряду. */
export function taper(soc: number) {
  if (soc < 0.5) return 1;
  if (soc < 0.8) return 1 - ((soc - 0.5) / 0.3) * 0.45; // 1 → 0.55
  return Math.max(0.12, 0.55 - ((soc - 0.8) / 0.2) * 0.43); // 0.55 → 0.12
}

export function powerAt(soc: number, limitKw: number) {
  return Math.max(1.5, limitKw * taper(soc));
}

/** Крок симуляції на dtMin хвилин. Повертає новий стан. */
export function step(s: ChargingSession, dtMin: number): ChargingSession {
  if (s.phase !== 'charging') return s;
  let soc = s.soc;
  let energy = s.energyKwh;
  let t = s.simMinutes;
  let power = s.powerKw;
  // дрібні під-кроки — щоб крива була гладкою навіть при «стрибку» часу після паузи вкладки
  const n = Math.max(1, Math.ceil(dtMin / 0.25));
  const h = dtMin / n;
  for (let i = 0; i < n; i++) {
    if (soc >= s.targetSoc) break;
    power = powerAt(soc, s.limitKw);
    const dE = (power * h) / 60;
    energy += dE;
    soc = Math.min(1, soc + dE / s.batteryKwh);
    t += h;
  }
  const done = soc >= s.targetSoc - 1e-4;
  const log = s.powerLog.length && t - s.powerLog[s.powerLog.length - 1][0] < 0.5 ? s.powerLog : [...s.powerLog, [t, power] as [number, number]];
  return {
    ...s,
    soc,
    energyKwh: energy,
    simMinutes: t,
    powerKw: done ? 0 : power,
    costUah: energy * s.tariff,
    powerLog: log.slice(-240),
    phase: done ? 'completed' : 'charging',
  };
}

/** Скільки хвилин симуляції лишилось до цільового рівня. */
export function remainingMinutes(s: Pick<ChargingSession, 'soc' | 'targetSoc' | 'limitKw' | 'batteryKwh'>) {
  let soc = s.soc;
  let t = 0;
  const h = 0.5;
  while (soc < s.targetSoc && t < 24 * 60) {
    soc += (powerAt(soc, s.limitKw) * h) / 60 / s.batteryKwh;
    t += h;
  }
  return t;
}

/** Оцінка енергії й вартості для бронювання тривалістю durationMin. */
export function estimate(opts: { socStart: number; limitKw: number; batteryKwh: number; tariff: number; durationMin: number; targetSoc?: number }) {
  let soc = opts.socStart;
  let energy = 0;
  const target = opts.targetSoc ?? 1;
  for (let t = 0; t < opts.durationMin && soc < target; t += 0.5) {
    const dE = (powerAt(soc, opts.limitKw) * 0.5) / 60;
    energy += dE;
    soc += dE / opts.batteryKwh;
  }
  return { energyKwh: energy, costUah: energy * opts.tariff, socEnd: Math.min(target, soc) };
}

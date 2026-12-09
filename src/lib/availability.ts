import type { ChargingStation } from '@/data/stations';
import type { Booking } from '@/state/store';
import { hash01 } from './format';

export type Availability = { ok: true } | { ok: false; reason: string; suggestion?: Date };

function withinHours(station: ChargingStation, start: Date, durationMin: number) {
  if (station.open24) return true;
  const m = station.hours.match(/(\d{2}):(\d{2})\s*–\s*(\d{2}):(\d{2})/);
  if (!m) return true;
  const open = +m[1] * 60 + +m[2];
  let close = +m[3] * 60 + +m[4];
  if (close <= open) close += 24 * 60;
  const s = start.getHours() * 60 + start.getMinutes();
  return s >= open && s + durationMin <= close;
}

/** Демо-перевірка доступності: години роботи, власні бронювання та детерміноване «зайнято». */
export function checkAvailability(station: ChargingStation, portId: string, start: Date, durationMin: number, bookings: Booking[]): Availability {
  if (start.getTime() < Date.now() - 60_000) return { ok: false, reason: 'Цей час уже минув' };
  if (!withinHours(station, start, durationMin)) return { ok: false, reason: `Станція працює ${station.hours}` };
  const end = start.getTime() + durationMin * 60_000;
  const clash = bookings.find((b) => b.status === 'upcoming' && b.portId === portId && new Date(b.start).getTime() < end && new Date(b.start).getTime() + b.durationMin * 60_000 > start.getTime());
  if (clash) return { ok: false, reason: 'У вас уже є бронювання цього порту на цей час' };
  const busy = hash01(`${portId}|${start.toDateString()}|${start.getHours()}`) < 0.22;
  if (busy) {
    const next = new Date(start);
    next.setHours(start.getHours() + 1, 0, 0, 0);
    return { ok: false, reason: 'Порт зайнятий у цей час (Demo)', suggestion: next };
  }
  return { ok: true };
}

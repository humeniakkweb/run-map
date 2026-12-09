/** Форматування для українського інтерфейсу. */

const nf1 = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });

export const uah = (n: number) => `${nf2.format(n)} ₴`;
export const uah0 = (n: number) => `${nf0.format(Math.round(n))} ₴`;
export const kwh = (n: number) => `${nf1.format(n)} кВт·год`;
export const num1 = (n: number) => nf1.format(n);
export const num2 = (n: number) => nf2.format(n);
/** Ціле — без дробу, інакше один знак після коми (83,7). */
export const numSmart = (n: number) => (Number.isInteger(n) ? String(n) : nf1.format(n));
export const num0 = (n: number) => nf0.format(Math.round(n));

export function km(m: number) {
  return m < 1000 ? `${Math.round(m)} м` : `${nf1.format(m / 1000)} км`;
}

export function minutes(min: number) {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m} хв`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} год ${m % 60} хв` : `${h} год`;
}

export function clock(iso: string | number | Date) {
  return new Date(iso).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

export function day(iso: string | number | Date) {
  return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
}

export function dayShort(iso: string | number | Date) {
  return new Date(iso).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
}

export function weekday(iso: string | number | Date) {
  return new Date(iso).toLocaleDateString('uk-UA', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** «Сьогодні», «Завтра» або дата. */
export function relativeDay(iso: string | number | Date) {
  const d = new Date(iso);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(d) - start(today)) / 86_400_000);
  if (diff === 0) return 'Сьогодні';
  if (diff === 1) return 'Завтра';
  if (diff === -1) return 'Вчора';
  return day(d);
}

/** ISO без секунд у локальному часі — формат, з яким працює GlassDateReel. */
export function localIso(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Детермінований псевдовипадковий хеш рядка → 0..1 (для демо-доступності). */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

import { CalendarPlus, ChevronLeft, Clock, Heart, Navigation, ShieldCheck, Star, Zap } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { LiquidGlass } from '@/components/ui/LiquidGlass';
import { notify } from '@/components/ui/Toast';
import { ChargingPort, StationVisual, StatusPill } from '@/components/ui/cards';
import { DemoBadge, Metric, PrimaryButton } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { cx, hash01, km, num1, num2 } from '@/lib/format';
import { distanceTo } from '@/state/selectors';
import { isCompatible, useApp, useUi, useVehicle } from '@/state/store';

/** Часові слоти на найближчі години (демо-доступність, детермінована). */
function slots(stationId: string) {
  const out: { at: Date; free: boolean }[] = [];
  const d = new Date();
  d.setMinutes(0, 0, 0);
  for (let i = 1; i <= 10; i++) {
    const at = new Date(d.getTime() + i * 3_600_000);
    out.push({ at, free: hash01(`${stationId}|${at.getHours()}`) > 0.28 });
  }
  return out;
}

export function StationDetails({ id }: { id: string }) {
  const s = stationById(id);
  const vehicle = useVehicle();
  const favorites = useApp((st) => st.favorites);
  const toggleFavorite = useApp((st) => st.toggleFavorite);
  const { pop, push, setTab, select, setView } = useUi();
  if (!s) return null;
  const fav = favorites.includes(s.id);
  const compatible = isCompatible(s, vehicle);
  const connectorCounts = s.connectors.map((c) => ({ c, n: s.ports.filter((p) => p.connector === c).length, max: Math.max(...s.ports.filter((p) => p.connector === c).map((p) => p.powerKw)) }));

  const route = () => {
    setTab('map');
    setView('map');
    select(s.id);
  };

  return (
    <div className="flex h-full flex-col bg-bg">
      <div className="scroll-y min-h-0 flex-1 pb-[calc(110px+var(--safe-b))]">
        <div className="relative">
          <StationVisual concept={s.concept} className="h-[260px] w-full" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[calc(12px+var(--safe-t))]">
            <GlassButton size="md" aria-label="Назад" className="w-10 !px-0" onClick={pop} icon={<ChevronLeft />} iconPosition="start" />
            <GlassButton
              size="md"
              aria-label={fav ? 'Прибрати з улюблених' : 'Додати в улюблені'}
              className="w-10 !px-0"
              onClick={() => notify.success(toggleFavorite(s.id) ? 'Додано в улюблені' : 'Прибрано з улюблених', s.name)}
              icon={<Heart className={fav ? 'fill-mint text-mint' : undefined} />}
              iconPosition="start"
            />
          </div>
        </div>

        <div className="-mt-6 px-5">
          <div className="flex items-center gap-2">
            <StatusPill status={s.status} />
            <DemoBadge />
            {s.open24 && <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10.5px] font-bold text-muted">24/7</span>}
          </div>
          <h1 className="mt-1.5 text-[28px] leading-8 font-extrabold tracking-tight text-ink">{s.name}</h1>
          <p className="mt-1 text-[14px] text-muted">{s.address} · {s.district}</p>
          <div className="mt-2 flex items-center gap-3 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1">
              <Star size={14} className="fill-highlight text-highlight" />
              <span className="num font-semibold text-ink">{num1(s.rating)}</span> ({s.reviews})
            </span>
            <span>·</span>
            <span><span className="num text-ink">{km(distanceTo(s))}</span> від вас</span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-[22px] border border-white/[0.06] bg-surface p-4">
            <Metric label="Потужність" value={String(s.powerKw)} unit="кВт" />
            <Metric label="Вільні порти" value={`${s.portsAvailable}/${s.portsTotal}`} accent={s.portsAvailable > 0} />
            <Metric label="Тариф" value={num2(s.pricePerKwh)} unit="₴/кВт·год" />
          </div>

          {!compatible && (
            <p className="mt-3 rounded-2xl border border-warning/30 bg-warning/10 px-3 py-2 text-[13px] text-warning">
              Роз'єми станції не підходять до {vehicle.make} {vehicle.model} ({vehicle.connectors.join(', ')}).
            </p>
          )}

          <h2 className="mt-7 mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Тарифи · Demo</h2>
          <div className="divide-y divide-white/[0.06] rounded-[22px] border border-white/[0.06] bg-surface">
            {[
              ['Енергія', `${num2(s.pricePerKwh)} ₴ / кВт·год`],
              ['Простій після заряджання', `${num2(s.idleFeePerMin)} ₴ / хв (після 10 хв)`],
              ['Бронювання', 'Безкоштовно'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 text-[14px]">
                <span className="text-muted">{k}</span>
                <span className="font-semibold text-ink">{v}</span>
              </div>
            ))}
          </div>

          <h2 className="mt-7 mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Роз'єми</h2>
          <div className="flex flex-wrap gap-2">
            {connectorCounts.map(({ c, n, max }) => (
              <span key={c} className={cx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold', vehicle.connectors.includes(c) ? 'border-mint/40 bg-mint/[0.08] text-ink' : 'border-white/[0.08] text-muted')}>
                <Zap size={13} className="text-mint" /> {c} · до {max} кВт · ×{n}
              </span>
            ))}
          </div>

          <h2 className="mt-7 mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Порти</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {s.ports.map((p) => (
              <ChargingPort key={p.id} port={p} compatible={vehicle.connectors.includes(p.connector)} />
            ))}
          </div>

          <h2 className="mt-7 mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Слоти на сьогодні</h2>
          <div className="scroll-x -mx-5 flex gap-2 px-5">
            {slots(s.id).map(({ at, free }) => (
              <button
                key={at.toISOString()}
                type="button"
                disabled={!free || s.status === 'offline'}
                onClick={() => push({ name: 'booking', stationId: s.id })}
                className={cx('shrink-0 rounded-2xl border px-3.5 py-2.5 text-center', free ? 'border-mint/35 bg-mint/[0.06]' : 'border-white/[0.06] opacity-40')}
              >
                <div className="num text-[16px] font-semibold text-ink">{at.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}</div>
                <div className={cx('text-[11px] font-semibold', free ? 'text-mint' : 'text-muted')}>{free ? 'Вільно' : 'Зайнято'}</div>
              </button>
            ))}
          </div>

          <div className="mt-7 grid grid-cols-2 gap-2.5">
            <div className="rounded-[20px] border border-white/[0.06] bg-surface p-3.5">
              <Clock size={16} className="text-mint" />
              <div className="mt-2 text-[12px] text-muted">Години роботи</div>
              <div className="text-[14px] font-semibold text-ink">{s.hours}</div>
            </div>
            <div className="rounded-[20px] border border-white/[0.06] bg-surface p-3.5">
              <ShieldCheck size={16} className="text-mint" />
              <div className="mt-2 text-[12px] text-muted">Поруч</div>
              <div className="text-[14px] font-semibold text-ink">{s.amenities.length ? s.amenities.join(', ') : '—'}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-3 pb-[calc(10px+var(--safe-b))]">
        <LiquidGlass material="regular" radius={30} className="mx-auto flex max-w-[520px] items-center gap-2 p-2">
          <GlassButton size="lg" onClick={route} icon={<Navigation />} iconPosition="start">
            Маршрут
          </GlassButton>
          <PrimaryButton className="flex-1" disabled={s.status === 'offline'} onClick={() => push({ name: 'booking', stationId: s.id })} icon={<CalendarPlus />}>
            Забронювати
          </PrimaryButton>
        </LiquidGlass>
      </div>
    </div>
  );
}

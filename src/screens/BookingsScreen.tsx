import { useState } from 'react';
import { CalendarClock, ChevronRight, Navigation, PlugZap, CircleX } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { GlassConfirm } from '@/components/ui/GlassModal';
import { GlassSegmentedControl } from '@/components/ui/GlassSegmentedControl';
import { notify } from '@/components/ui/Toast';
import { StationVisual } from '@/components/ui/cards';
import { DemoBadge, EmptyState, PrimaryButton, ScreenHeader, TabTitle } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { useT } from '@/lib/i18n';
import { clock, cx, hash01, num1, relativeDay, uah } from '@/lib/format';
import { useStartCharging } from '@/app/useStartCharging';
import { useApp, useUi, type Booking, type BookingStatus } from '@/state/store';

const STATUS: Record<BookingStatus, { label: string; cls: string }> = {
  upcoming: { label: 'Заплановано', cls: 'bg-mint/15 text-mint' },
  active: { label: 'Заряджається', cls: 'bg-mint text-on-mint' },
  completed: { label: 'Завершено', cls: 'bg-white/[0.08] text-muted' },
  cancelled: { label: 'Скасовано', cls: 'bg-error/12 text-error' },
};

function BookingRow({ b, onClick }: { b: Booking; onClick: () => void }) {
  const s = stationById(b.stationId);
  const port = s?.ports.find((p) => p.id === b.portId);
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-[22px] border border-white/[0.06] bg-surface p-3 text-left transition-transform active:scale-[0.985]">
      {s && <StationVisual concept={s.concept} label={false} className="size-14 shrink-0 rounded-2xl" />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cx('rounded-md px-1.5 py-0.5 text-[10.5px] font-bold', STATUS[b.status].cls)}>{STATUS[b.status].label}</span>
          <span className="text-[11px] text-faint">#{b.code}</span>
        </div>
        <div className="mt-1 truncate text-[16px] font-bold text-ink">{s?.name}</div>
        <div className="text-[12.5px] text-muted">
          {relativeDay(b.start)}, <span className="num text-ink">{clock(b.start)}</span> · {b.durationMin} хв · порт {port?.label}
        </div>
      </div>
      <ChevronRight size={18} className="shrink-0 text-faint" />
    </button>
  );
}

export function BookingsScreen() {
  const t = useT();
  const bookings = useApp((s) => s.bookings);
  const { push, setTab } = useUi();
  const [tab, setTabLocal] = useState<'upcoming' | 'past'>('upcoming');
  const list = bookings
    .filter((b) => (tab === 'upcoming' ? b.status === 'upcoming' || b.status === 'active' : b.status === 'completed' || b.status === 'cancelled'))
    .sort((a, b) => (tab === 'upcoming' ? +new Date(a.start) - +new Date(b.start) : +new Date(b.start) - +new Date(a.start)));

  return (
    <div className="flex h-full flex-col bg-bg">
      <TabTitle title={t('bookings')} subtitle="Демо-бронювання" />
      <div className="px-5 pb-4">
        <GlassSegmentedControl label="Період" value={tab} onChange={setTabLocal} options={[{ value: 'upcoming', label: 'Майбутні' }, { value: 'past', label: 'Минулі' }]} />
      </div>
      <div className="scroll-y min-h-0 flex-1 space-y-2.5 px-4 pb-[calc(var(--tabbar-h)+40px+var(--safe-b))]">
        {list.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title={tab === 'upcoming' ? 'Немає запланованих сесій' : 'Історія порожня'}
            text={tab === 'upcoming' ? 'Оберіть станцію на карті й забронюйте зручний час — порт чекатиме на вас.' : 'Тут з’являться завершені та скасовані бронювання.'}
            action={tab === 'upcoming' && <PrimaryButton size="md" onClick={() => setTab('map')}>Знайти станцію</PrimaryButton>}
          />
        ) : (
          list.map((b) => <BookingRow key={b.id} b={b} onClick={() => push({ name: 'booking-details', id: b.id })} />)
        )}
      </div>
    </div>
  );
}

/** Демо-код доступу: детермінований візерунок, не справжній QR. */
function AccessCode({ code }: { code: string }) {
  const n = 21;
  const cells = Array.from({ length: n * n }, (_, i) => {
    const x = i % n;
    const y = Math.floor(i / n);
    const finder = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    if (finder) {
      const fx = x >= n - 7 ? x - (n - 7) : x;
      const fy = y >= n - 7 ? y - (n - 7) : y;
      return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
    }
    return hash01(`${code}-${i}`) > 0.52;
  });
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="size-40 rounded-xl bg-white p-2" role="img" aria-label={`Демо-код доступу ${code}`}>
      {cells.map((on, i) => (on ? <rect key={i} x={i % n} y={Math.floor(i / n)} width="1" height="1" fill="#050505" /> : null))}
    </svg>
  );
}

export function BookingDetails({ id }: { id: string }) {
  const b = useApp((s) => s.bookings.find((x) => x.id === id));
  const vehicle = useApp((s) => s.vehicles.find((v) => v.id === b?.vehicleId));
  const cancel = useApp((s) => s.cancelBooking);
  const session = useApp((s) => s.session);
  const { pop, setTab, select, setView } = useUi();
  const startCharging = useStartCharging();
  const [ask, setAsk] = useState(false);
  if (!b) return null;
  const s = stationById(b.stationId)!;
  const port = s.ports.find((p) => p.id === b.portId);
  const canStart = b.status === 'upcoming' && !session;

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Бронювання" subtitle={`#${b.code}`} onBack={pop} right={<DemoBadge />} />
      <div className="scroll-y min-h-0 flex-1 px-5 pb-10">
        <div className="flex flex-col items-center rounded-[28px] border border-white/[0.06] bg-surface p-5">
          <span className={cx('rounded-md px-2 py-0.5 text-[11px] font-bold', STATUS[b.status].cls)}>{STATUS[b.status].label}</span>
          <h2 className="mt-2 text-center text-[22px] font-extrabold tracking-tight text-ink">{s.name}</h2>
          <p className="text-center text-[13px] text-muted">{s.address}</p>
          <div className={cx('mt-5', b.status === 'cancelled' && 'opacity-30 grayscale')}>
            <AccessCode code={b.code} />
          </div>
          <p className="mt-2 text-[11.5px] text-faint">Демо-код · покажіть на станції</p>
        </div>

        <div className="mt-4 divide-y divide-white/[0.06] rounded-[22px] border border-white/[0.06] bg-surface">
          {[
            ['Дата', `${relativeDay(b.start)}, ${clock(b.start)}`],
            ['Тривалість', `${b.durationMin} хв`],
            ['Порт', port ? `${port.label} · ${port.connector} · ${port.powerKw} кВт` : '—'],
            ['Автомобіль', vehicle ? vehicleName(vehicle) : '—'],
            ['Оцінка енергії', `≈ ${num1(b.estKwh)} кВт·год`],
            ['Оцінка вартості', `≈ ${uah(b.estCost)}`],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 px-4 py-3 text-[14px]">
              <span className="text-muted">{k}</span>
              <span className="text-right font-semibold text-ink">{v}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {canStart && (
            <PrimaryButton icon={<PlugZap />} onClick={() => startCharging({ stationId: b.stationId, portId: b.portId, bookingId: b.id })}>
              Почати заряджання
            </PrimaryButton>
          )}
          <GlassButton size="lg" icon={<Navigation />} iconPosition="start" onClick={() => { setTab('map'); setView('map'); select(b.stationId); }}>
            Маршрут до станції
          </GlassButton>
          {b.status === 'upcoming' && (
            <GlassButton size="lg" icon={<CircleX />} iconPosition="start" className="text-error" onClick={() => setAsk(true)}>
              Скасувати бронювання
            </GlassButton>
          )}
        </div>
      </div>
      <GlassConfirm
        open={ask}
        onOpenChange={setAsk}
        title="Скасувати бронювання?"
        description={`${s.name}, ${relativeDay(b.start)} о ${clock(b.start)}. Порт стане доступним іншим водіям.`}
        cancelLabel="Залишити"
        confirmLabel="Скасувати бронювання"
        onConfirm={() => {
          cancel(b.id);
          notify.success('Бронювання скасовано', 'Демо: кошти не списувалися');
        }}
      />
    </div>
  );
}

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck2, Check, CircleCheck, Clock, CreditCard, Zap } from 'lucide-react';
import { GlassActionButton } from '@/components/liquid-glass';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm';
import { GlassSegmentedControl } from '@/components/ui/GlassSegmentedControl';
import { notify } from '@/components/ui/Toast';
import { ChargingPort, StationCard } from '@/components/ui/cards';
import { DemoBadge, PrimaryButton, ScreenHeader, SecondaryButton } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { checkAvailability } from '@/lib/availability';
import { clock, cx, localIso, num1, relativeDay, uah } from '@/lib/format';
import { estimate } from '@/sim/charging';
import { useApp, useUi, useVehicle, type Booking } from '@/state/store';

const STEPS = ['Порт', 'Час', 'Підсумок'];
type Duration = '30' | '60' | '90' | '120';

function nextSlot() {
  const d = new Date(Date.now() + 30 * 60_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  return d;
}

export function BookingFlow({ stationId, portId: initialPort }: { stationId: string; portId?: string }) {
  const station = stationById(stationId);
  const vehicle = useVehicle();
  const bookings = useApp((s) => s.bookings);
  const addBooking = useApp((s) => s.addBooking);
  const payment = useApp((s) => s.payments.find((p) => p.isDefault));
  const { pop, setTab, push } = useUi();

  const firstPort = station?.ports.find((p) => p.status === 'available' && vehicle.connectors.includes(p.connector))?.id;
  const [step, setStep] = useState(0);
  const [portId, setPortId] = useState<string | undefined>(initialPort ?? firstPort);
  const [start, setStart] = useState(() => localIso(nextSlot()));
  const [duration, setDuration] = useState<Duration>('60');
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);

  const port = station?.ports.find((p) => p.id === portId);
  const est = useMemo(() => {
    if (!station || !port) return null;
    const limit = Math.min(port.powerKw, port.connector === 'Type 2' ? vehicle.maxAcKw : vehicle.maxDcKw);
    return estimate({ socStart: vehicle.soc, limitKw: limit, batteryKwh: vehicle.batteryKwh, tariff: station.pricePerKwh, durationMin: +duration, targetSoc: 1 });
  }, [station, port, vehicle, duration]);

  if (!station) return null;
  const now = new Date();
  const max = new Date(now.getTime() + 14 * 86_400_000);

  const verify = () =>
    new Promise<void>((resolve, reject) => {
      window.setTimeout(() => {
        const r = checkAvailability(station, portId!, new Date(start), +duration, bookings);
        if (r.ok) {
          setChecked(true);
          resolve();
        } else {
          setChecked(false);
          notify.warning(r.reason, r.suggestion ? `Найближчий варіант: ${clock(r.suggestion)}` : undefined);
          if (r.suggestion) setStart(localIso(r.suggestion));
          reject(new Error(r.reason));
        }
      }, 650);
    });

  const confirm = () =>
    new Promise<void>((resolve) => {
      window.setTimeout(() => {
        const b = addBooking({ stationId, portId: portId!, vehicleId: vehicle.id, start: new Date(start).toISOString(), durationMin: +duration, estKwh: est?.energyKwh ?? 0, estCost: est?.costUah ?? 0 });
        setDone(b);
        resolve();
        window.setTimeout(() => setStep(3), 650);
      }, 700);
    });

  return (
    <div className="flex h-full flex-col bg-bg">
      {step < 3 && (
        <>
          <ScreenHeader title="Бронювання" subtitle={station.name} onBack={() => (step === 0 ? pop() : setStep(step - 1))} right={<DemoBadge />} />
          <div className="flex gap-1.5 px-5 pb-4" aria-label={`Крок ${step + 1} з 3`}>
            {STEPS.map((s, i) => (
              <div key={s} className="flex-1">
                <div className={cx('h-1 rounded-full transition-colors', i <= step ? 'bg-mint' : 'bg-white/[0.08]')} />
                <div className={cx('mt-1.5 text-[11px] font-bold', i === step ? 'text-ink' : 'text-faint')}>{s}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="scroll-y min-h-0 flex-1 px-5 pb-8">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
              <h2 className="text-[20px] font-extrabold text-ink">Оберіть зарядний порт</h2>
              <p className="mt-1 mb-4 text-[13px] text-muted">Сумісні з {vehicleName(vehicle)}: {vehicle.connectors.join(', ')}</p>
              <div role="radiogroup" aria-label="Порти" className="grid grid-cols-2 gap-2.5">
                {station.ports.map((p) => (
                  <ChargingPort key={p.id} port={p} selected={p.id === portId} compatible={vehicle.connectors.includes(p.connector)} onSelect={() => { setPortId(p.id); setChecked(false); }} />
                ))}
              </div>
              {!firstPort && <p className="mt-4 rounded-2xl bg-warning/10 px-3 py-2 text-[13px] text-warning">Зараз немає вільних сумісних портів. Оберіть іншу станцію або автомобіль.</p>}
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} className="space-y-6">
              <div>
                <h2 className="text-[20px] font-extrabold text-ink">Дата й час</h2>
                <p className="mt-1 text-[13px] text-muted">До 14 днів наперед · крок 15 хв</p>
              </div>
              <div className="grid place-items-center rounded-[26px] border border-white/[0.06] bg-surface py-4">
                <GlassDateReel
                  mode="datetime"
                  aria-label="Початок бронювання"
                  value={start}
                  onValueChange={(v) => {
                    if (v) {
                      setStart(v);
                      setChecked(false);
                    }
                  }}
                  min={localIso(now)}
                  max={localIso(max)}
                  minuteStep={15}
                  hourCycle={24}
                  locale="uk-UA"
                />
              </div>
              <div>
                <h3 className="mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Тривалість</h3>
                <GlassSegmentedControl<Duration>
                  label="Тривалість"
                  value={duration}
                  onChange={(d) => { setDuration(d); setChecked(false); }}
                  options={[
                    { value: '30', label: '30 хв' },
                    { value: '60', label: '1 год' },
                    { value: '90', label: '1,5 год' },
                    { value: '120', label: '2 год' },
                  ]}
                />
              </div>
              <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4">
                <div className="flex items-center gap-2 text-[14px] text-ink">
                  <Clock size={16} className="text-mint" />
                  <span className="font-semibold">{relativeDay(start)}, {clock(start)}</span>
                  <span className="text-muted">— {clock(new Date(new Date(start).getTime() + +duration * 60_000))}</span>
                </div>
                <div className="mt-3">
                  <GlassActionButton
                    material="tinted"
                    size="lg"
                    className="w-full bg-white/[0.12] text-ink"
                    resetKey={`${start}|${duration}|${portId}`}
                    onAction={verify}
                    pendingLabel="Перевіряємо…"
                    successLabel="Вільно — можна бронювати"
                    errorLabel="Зайнято — спробуйте ще"
                  >
                    Перевірити доступність
                  </GlassActionButton>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && port && est && (
            <motion.div key="s2" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} className="space-y-4">
              <h2 className="text-[20px] font-extrabold text-ink">Підсумок</h2>
              <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4">
                <StationCard station={station} compact />
              </div>
              <div className="divide-y divide-white/[0.06] rounded-[22px] border border-white/[0.06] bg-surface">
                {[
                  ['Порт', `${port.label} · ${port.connector} · ${port.powerKw} кВт`],
                  ['Час', `${relativeDay(start)}, ${clock(start)} – ${clock(new Date(new Date(start).getTime() + +duration * 60_000))}`],
                  ['Автомобіль', `${vehicleName(vehicle)} · ${Math.round(vehicle.soc * 100)}%`],
                  ['Очікувана енергія', `≈ ${num1(est.energyKwh)} кВт·год → ${Math.round(est.socEnd * 100)}%`],
                  ['Орієнтовна вартість', `≈ ${uah(est.costUah)}`],
                  ['Оплата', payment?.label ?? 'Не обрано'],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4 px-4 py-3 text-[14px]">
                    <span className="text-muted">{k}</span>
                    <span className="text-right font-semibold text-ink">{v}</span>
                  </div>
                ))}
              </div>
              <p className="flex items-start gap-2 text-[12.5px] text-muted">
                <CreditCard size={15} className="mt-0.5 shrink-0" /> Демонстраційне бронювання: кошти не списуються, реальний порт не резервується. Безкоштовне скасування.
              </p>
              <GlassSlideToConfirm size="lg" className="w-full" fillClassName="bg-mint text-on-mint" pendingLabel="Бронюємо…" successLabel="Заброньовано" onConfirm={confirm}>
                Проведіть, щоб забронювати
              </GlassSlideToConfirm>
            </motion.div>
          )}

          {step === 3 && done && (
            <motion.div key="s3" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-full flex-col items-center pt-[calc(60px+var(--safe-t))] text-center">
              <div className="relative mb-6 grid size-28 place-items-center">
                <motion.div className="absolute inset-0 rounded-full bg-mint/25 blur-2xl" animate={{ scale: [0.8, 1.2, 1] }} transition={{ duration: 1.2 }} />
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className="relative grid size-24 place-items-center rounded-full bg-mint text-on-mint">
                  <CircleCheck size={48} strokeWidth={2} />
                </motion.div>
              </div>
              <DemoBadge />
              <h2 className="mt-3 text-[30px] leading-9 font-extrabold tracking-tight text-ink">Заброньовано</h2>
              <p className="mt-2 text-[15px] text-muted">
                {station.name} · порт {port?.label}
                <br />
                {relativeDay(done.start)}, {clock(done.start)} · {done.durationMin} хв
              </p>
              <div className="mt-6 rounded-2xl border border-mint/30 bg-mint/[0.06] px-5 py-3">
                <div className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Код бронювання</div>
                <div className="num mt-1 text-[26px] font-semibold tracking-[0.12em] text-highlight">{done.code}</div>
              </div>
              <div className="mt-auto flex w-full flex-col gap-2.5 pt-10 pb-[calc(12px+var(--safe-b))]">
                <PrimaryButton onClick={() => { setTab('bookings'); push({ name: 'booking-details', id: done.id }); }} icon={<CalendarCheck2 />}>
                  Мої бронювання
                </PrimaryButton>
                <SecondaryButton onClick={() => setTab('map')}>На карту</SecondaryButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {step < 2 && (
        <div className="border-t border-white/[0.06] bg-bg/90 px-5 pt-3 pb-[calc(12px+var(--safe-b))]">
          {step === 0 ? (
            <PrimaryButton className="w-full" disabled={!port} onClick={() => setStep(1)} icon={<Zap />}>
              Далі · {port ? `порт ${port.label}` : 'оберіть порт'}
            </PrimaryButton>
          ) : (
            <PrimaryButton className="w-full" disabled={!checked} onClick={() => setStep(2)} icon={<Check />}>
              {checked ? 'Далі до підсумку' : 'Спершу перевірте доступність'}
            </PrimaryButton>
          )}
        </div>
      )}
    </div>
  );
}

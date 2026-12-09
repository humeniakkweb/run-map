import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Cable, CalendarClock, Check, Loader2, QrCode, Receipt, ShieldCheck, TriangleAlert, Zap } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm';
import { CarSide, CarTop } from '@/components/ui/CarVisual';
import { Chart } from '@/components/ui/Chart';
import { GlassSegmentedControl } from '@/components/ui/GlassSegmentedControl';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { notify } from '@/components/ui/Toast';
import { StationCard } from '@/components/ui/cards';
import { DemoBadge, Metric, PrimaryButton, SecondaryButton, TabTitle } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { useT } from '@/lib/i18n';
import { clock, cx, minutes, num1, num2, numSmart, relativeDay, uah } from '@/lib/format';
import { SIM_SPEED, remainingMinutes } from '@/sim/charging';
import { isCompatible, useApp, useUi, useVehicle } from '@/state/store';
import { distanceTo } from '@/state/selectors';
import { useStartCharging } from '@/app/useStartCharging';
import { DEMO_STATIONS } from '@/data/stations';

export function ChargeScreen() {
  const session = useApp((s) => s.session);
  if (!session) return <ChargeStart />;
  return (
    <AnimatePresence mode="wait">
      <motion.div key={session.phase} className="h-full" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
        {session.phase === 'connect' && <ConnectStep />}
        {session.phase === 'init' && <InitStep />}
        {session.phase === 'charging' && <LiveCharging />}
        {session.phase === 'completed' && <Completed />}
      </motion.div>
    </AnimatePresence>
  );
}

function ChargeStart() {
  const t = useT();
  const vehicle = useVehicle();
  const bookings = useApp((s) => s.bookings);
  const push = useUi((s) => s.push);
  const start = useStartCharging();
  const upcoming = bookings.filter((b) => b.status === 'upcoming').sort((a, b) => +new Date(a.start) - +new Date(b.start))[0];
  const nearby = useMemo(
    () => DEMO_STATIONS.filter((s) => s.portsAvailable > 0 && s.status !== 'offline' && isCompatible(s, vehicle)).sort((a, b) => distanceTo(a) - distanceTo(b)).slice(0, 3),
    [vehicle],
  );
  return (
    <div className="scroll-y h-full bg-bg pb-[calc(var(--tabbar-h)+48px+var(--safe-b))]">
      <TabTitle title={t('charge')} subtitle={vehicleName(vehicle)} right={<DemoBadge />} />
      <div className="relative mx-5 overflow-hidden rounded-[30px] border border-white/[0.06] bg-[radial-gradient(120%_80%_at_50%_100%,rgba(0,245,181,0.14),transparent_60%),#0c0e0e] px-4 pt-5 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[12px] font-semibold text-muted">Рівень заряду · Demo</div>
            <div className="num text-[44px] leading-none font-semibold text-ink">
              {Math.round(vehicle.soc * 100)}
              <span className="text-[20px] text-muted">%</span>
            </div>
          </div>
          <div className="text-right text-[12px] text-muted">
            <div><span className="num text-ink">{numSmart(vehicle.batteryKwh)}</span> кВт·год</div>
            <div>до <span className="num text-ink">{vehicle.maxDcKw}</span> кВт DC</div>
          </div>
        </div>
        <CarSide paint={vehicle.paint} trails className="mt-2 h-[130px] w-full" />
      </div>

      <div className="mx-5 mt-5 grid gap-2.5">
        <PrimaryButton icon={<QrCode />} onClick={() => push({ name: 'scan' })}>
          Сканувати QR на станції
        </PrimaryButton>
        <p className="px-1 text-center text-[12px] text-faint">Камера вмикається лише після вашого дозволу</p>
      </div>

      {upcoming && (
        <section className="mx-5 mt-6">
          <h2 className="mb-2 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">З бронювання</h2>
          <button type="button" onClick={() => start({ stationId: upcoming.stationId, portId: upcoming.portId, bookingId: upcoming.id })} className="flex w-full items-center gap-3 rounded-[22px] border border-mint/30 bg-mint/[0.06] p-4 text-left">
            <CalendarClock className="shrink-0 text-mint" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold text-ink">{stationById(upcoming.stationId)?.name}</div>
              <div className="text-[12.5px] text-muted">{relativeDay(upcoming.start)}, {clock(upcoming.start)} · #{upcoming.code}</div>
            </div>
            <Zap size={18} className="text-mint" />
          </button>
        </section>
      )}

      <section className="mx-5 mt-6">
        <h2 className="mb-2 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Вільні поруч, сумісні з авто</h2>
        <div className="space-y-2.5">
          {nearby.map((s) => (
            <StationCard key={s.id} station={s} compact onClick={() => start({ stationId: s.id })} />
          ))}
        </div>
      </section>
    </div>
  );
}

function SessionHeader({ title }: { title: string }) {
  const s = useApp((st) => st.session)!;
  const station = stationById(s.stationId);
  const port = station?.ports.find((p) => p.id === s.portId);
  return (
    <header className="px-5 pt-[calc(18px+var(--safe-t))] pb-3">
      <div className="flex items-center gap-2">
        <DemoBadge />
        <span className="text-[12px] font-semibold text-muted">Симуляція ×{SIM_SPEED}</span>
      </div>
      <h1 className="mt-1 text-[28px] leading-8 font-extrabold tracking-tight text-ink">{title}</h1>
      <p className="text-[13px] text-muted">
        {station?.name} · порт {port?.label} · {port?.connector} · {port?.powerKw} кВт
      </p>
    </header>
  );
}

function CancelSession() {
  const clear = useApp((s) => s.clearSession);
  return (
    <SecondaryButton onClick={() => { clear(); notify.info('Сесію скасовано', 'Заряджання не почалось'); }}>Скасувати</SecondaryButton>
  );
}

function ConnectStep() {
  const patch = useApp((s) => s.patchSession);
  const s = useApp((st) => st.session)!;
  const vehicle = useApp((st) => st.vehicles.find((v) => v.id === s.vehicleId));
  return (
    <div className="flex h-full flex-col bg-bg pb-[calc(var(--tabbar-h)+40px+var(--safe-b))]">
      <SessionHeader title="Під'єднайте авто" />
      <div className="relative mx-5 flex flex-1 items-center justify-center overflow-hidden rounded-[30px] border border-white/[0.06] bg-[#0b0d0d]">
        <CarSide paint={vehicle?.paint} className="w-[88%] max-w-[360px]" />
        <motion.div
          className="absolute top-[38%] right-[6%] flex items-center gap-2"
          animate={{ x: [-8, -26, -8] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        >
          <span className="grid size-11 place-items-center rounded-2xl border border-mint/50 bg-black/70 text-mint shadow-[0_0_24px_rgba(0,245,181,0.5)]">
            <Cable size={22} />
          </span>
        </motion.div>
      </div>
      <ol className="mx-5 mt-4 space-y-2 text-[14px] text-muted">
        <li>1. Відкрийте лючок зарядного порту автомобіля.</li>
        <li>2. Вставте конектор до клацання.</li>
        <li>3. Підтвердьте нижче — станція почне перевірку.</li>
      </ol>
      <div className="mx-5 mt-4 flex gap-2">
        <CancelSession />
        <PrimaryButton className="flex-1" icon={<Check />} onClick={() => patch({ phase: 'init' })}>
          Кабель під'єднано
        </PrimaryButton>
      </div>
    </div>
  );
}

const INIT_STEPS = ['Автентифікація станції', 'Перевірка сумісності роз’єму', 'Узгодження потужності', 'Старт подачі енергії'];

function InitStep() {
  const s = useApp((st) => st.session)!;
  const patch = useApp((st) => st.patchSession);
  const clear = useApp((st) => st.clearSession);
  const vehicle = useApp((st) => st.vehicles.find((v) => v.id === s.vehicleId));
  const port = stationById(s.stationId)?.ports.find((p) => p.id === s.portId);
  const compatible = !!port && !!vehicle && vehicle.connectors.includes(port.connector);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!compatible && done >= 1) return;
    if (done >= INIT_STEPS.length) {
      const t = window.setTimeout(() => patch({ phase: 'charging', startedAt: new Date().toISOString() }), 400);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setDone((d) => d + 1), 750);
    return () => window.clearTimeout(t);
  }, [done, compatible, patch]);

  return (
    <div className="flex h-full flex-col bg-bg pb-[calc(var(--tabbar-h)+40px+var(--safe-b))]">
      <SessionHeader title="Ініціалізація" />
      <div className="flex flex-1 flex-col items-center justify-center">
        <ProgressRing value={done / INIT_STEPS.length} size={190} label="Ініціалізація">
          <Zap size={42} className="breathe text-mint" fill="currentColor" />
        </ProgressRing>
      </div>
      <ul className="mx-5 space-y-2.5">
        {INIT_STEPS.map((label, i) => {
          const failed = i === 1 && !compatible && done >= 1;
          return (
            <li key={label} className={cx('flex items-center gap-3 rounded-2xl border px-4 py-3 text-[14px]', failed ? 'border-error/40 bg-error/10 text-error' : i < done ? 'border-mint/25 bg-mint/[0.05] text-ink' : 'border-white/[0.06] bg-surface text-muted')}>
              {failed ? <TriangleAlert size={18} /> : i < done ? <Check size={18} className="text-mint" /> : i === done ? <Loader2 size={18} className="animate-spin text-mint" /> : <span className="size-[18px] rounded-full border border-white/15" />}
              {failed ? `Роз’єм ${port?.connector} не підходить до ${vehicle?.model}` : label}
            </li>
          );
        })}
      </ul>
      {!compatible && done >= 1 && (
        <div className="mx-5 mt-4">
          <PrimaryButton className="w-full" onClick={() => clear()}>Обрати іншу станцію</PrimaryButton>
        </div>
      )}
    </div>
  );
}

function LiveCharging() {
  const s = useApp((st) => st.session)!;
  const patch = useApp((st) => st.patchSession);
  const vehicle = useApp((st) => st.vehicles.find((v) => v.id === s.vehicleId));
  const left = remainingMinutes(s);
  const chart = useMemo(() => {
    const pts = s.powerLog.filter((_, i, a) => i % Math.max(1, Math.ceil(a.length / 14)) === 0).slice(-14);
    return pts.map(([m, p]) => ({ label: `${Math.round(m)}′`, value: p }));
  }, [s.powerLog]);
  type Target = '80' | '90' | '100';

  return (
    <div className="scroll-y h-full bg-bg pb-[calc(var(--tabbar-h)+48px+var(--safe-b))]">
      <SessionHeader title="Заряджання" />
      <div className="relative mx-5 flex items-center justify-center gap-2 overflow-hidden rounded-[32px] border border-white/[0.06] bg-[radial-gradient(90%_70%_at_50%_45%,rgba(0,245,181,0.12),transparent_70%),#0a0c0c] py-5">
        <CarTop soc={s.soc} charging paint={vehicle?.paint} className="h-[250px] w-auto" />
        <ProgressRing value={s.soc} size={168} stroke={9} label="Рівень заряду">
          <div className="text-center">
            <div className="num text-[44px] leading-none font-semibold text-ink">
              {Math.round(s.soc * 100)}
              <span className="text-[18px] text-muted">%</span>
            </div>
            <div className="mt-1 text-[11.5px] text-muted">ціль {Math.round(s.targetSoc * 100)}%</div>
          </div>
        </ProgressRing>
      </div>

      <div className="mx-5 mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Потужність" value={num1(s.powerKw)} unit="кВт" accent /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Енергія" value={num2(s.energyKwh)} unit="кВт·год" /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Залишилось" value={String(Math.ceil(left))} unit="хв (сим.)" /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Вартість" value={num2(s.costUah)} unit={`₴ · ${num2(s.tariff)}/кВт·год`} /></div>
      </div>

      <div className="mx-5 mt-4 rounded-[22px] border border-white/[0.06] bg-surface p-4">
        <div className="mb-1 flex items-center justify-between text-[12px] font-semibold text-muted">
          <span>Потужність, кВт</span>
          <span>за {minutes(s.simMinutes)} сим.</span>
        </div>
        {chart.length > 1 ? <Chart data={chart} kind="line" format={(v) => `${num1(v)} кВт`} height={130} ariaLabel="Графік потужності заряджання" /> : <div className="skeleton h-[130px] rounded-xl" />}
      </div>

      <div className="mx-5 mt-4">
        <h3 className="mb-2 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Зупинити на</h3>
        <GlassSegmentedControl<Target>
          label="Цільовий рівень заряду"
          value={String(Math.round(s.targetSoc * 100)) as Target}
          onChange={(v) => patch({ targetSoc: Math.max(s.soc + 0.01, +v / 100) })}
          options={[{ value: '80', label: '80%' }, { value: '90', label: '90%' }, { value: '100', label: '100%' }]}
        />
      </div>

      <div className="mx-5 mt-5">
        <GlassSlideToConfirm
          size="lg"
          className="w-full"
          fillClassName="bg-error text-white"
          pendingLabel="Зупиняємо…"
          successLabel="Зупинено"
          onConfirm={() => new Promise<void>((r) => window.setTimeout(() => { patch({ phase: 'completed', powerKw: 0, stoppedByUser: true }); r(); }, 700))}
        >
          Проведіть, щоб зупинити
        </GlassSlideToConfirm>
      </div>
    </div>
  );
}

function Completed() {
  const s = useApp((st) => st.session)!;
  const finish = useApp((st) => st.finishSession);
  const clear = useApp((st) => st.clearSession);
  const notifyOn = useApp((st) => st.settings.notifications.charging);
  const push = useUi((st) => st.push);
  const station = stationById(s.stationId);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    finish();
    if (notifyOn) notify.success('Заряджання завершено', `${num1(s.energyKwh)} кВт·год · ${uah(s.costUah)} (Demo)`);
  }, [finish, notifyOn, s.energyKwh, s.costUah]);

  return (
    <div className="scroll-y h-full bg-bg pb-[calc(var(--tabbar-h)+48px+var(--safe-b))]">
      <div className="flex flex-col items-center px-5 pt-[calc(36px+var(--safe-t))] text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 15 }} className="relative grid size-24 place-items-center">
          <div className="absolute inset-0 rounded-full bg-mint/30 blur-2xl" />
          <div className="relative grid size-20 place-items-center rounded-full bg-mint text-on-mint">
            <ShieldCheck size={40} />
          </div>
        </motion.div>
        <DemoBadge className="mt-4" />
        <h1 className="mt-2 text-[30px] font-extrabold tracking-tight text-ink">Заряджання завершено</h1>
        <p className="text-[14px] text-muted">{station?.name}{s.stoppedByUser ? ' · зупинено вами' : ' · досягнуто цілі'}</p>
      </div>
      <div className="mx-5 mt-6 grid grid-cols-2 gap-2.5">
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Енергія" value={num2(s.energyKwh)} unit="кВт·год" accent /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="До сплати" value={num2(s.costUah)} unit="₴" /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Заряд" value={`${Math.round(s.socStart * 100)}→${Math.round(s.soc * 100)}`} unit="%" /></div>
        <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4"><Metric label="Тривалість" value={String(Math.round(s.simMinutes))} unit="хв (сим.)" /></div>
      </div>
      <div className="mx-5 mt-6 flex flex-col gap-2.5">
        <PrimaryButton icon={<Receipt />} onClick={() => push({ name: 'receipt', id: s.id })}>
          Квитанція
        </PrimaryButton>
        <GlassButton size="lg" onClick={() => clear()}>
          Готово
        </GlassButton>
      </div>
    </div>
  );
}

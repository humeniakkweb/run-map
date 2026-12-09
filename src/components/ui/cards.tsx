import { BatteryCharging, Check, Plug, Star, Zap } from 'lucide-react';
import { PORT_STATUS_LABEL, STATUS_LABEL, type ChargingPortInfo, type ChargingStation, type StationConcept } from '@/data/stations';
import { rangeKm, vehicleName, type Vehicle } from '@/data/vehicles';
import { cx, km, num1, numSmart } from '@/lib/format';
import { distanceTo } from '@/state/selectors';
import { CarSide } from './CarVisual';
import { DemoBadge } from './primitives';

const STATUS_DOT: Record<ChargingStation['status'], string> = {
  available: 'bg-mint',
  limited: 'bg-warning',
  busy: 'bg-error',
  offline: 'bg-faint',
};

export function StatusPill({ status }: { status: ChargingStation['status'] }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-ink">
      <span className={cx('size-2 rounded-full', STATUS_DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Концептуальна візуалізація станції (не фото) — абстрактна сцена під тип локації. */
export function StationVisual({ concept, className, label = true }: { concept: StationConcept; className?: string; label?: boolean }) {
  const hue = { hub: '#00F5B5', garage: '#00B88A', street: '#C4FFEB', riverside: '#3fd9c0' }[concept];
  return (
    <div className={cx('relative overflow-hidden bg-[#0a0c0c]', className)}>
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id={`sv-${concept}`} cx="0.5" cy="0.75" r="0.7">
            <stop offset="0" stopColor={hue} stopOpacity="0.35" />
            <stop offset="1" stopColor={hue} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`sf-${concept}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b2020" />
            <stop offset="1" stopColor="#0a0c0c" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="#070808" />
        {concept === 'garage' && Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 70 - 10} y="0" width="10" height="150" fill="#111414" />)}
        {concept === 'riverside' && <path d="M0 170 C80 150 160 185 240 165 S360 150 400 160 V220 H0 Z" fill="#0b1316" />}
        {concept === 'street' && Array.from({ length: 5 }, (_, i) => <rect key={i} x={20 + i * 80} y={40 + (i % 2) * 20} width="50" height={140 - (i % 2) * 20} fill="#0f1212" />)}
        <ellipse cx="200" cy="200" rx="220" ry="90" fill={`url(#sv-${concept})`} />
        <path d="M0 196 H400" stroke={hue} strokeOpacity="0.25" />
        {/* канопі */}
        <path d={concept === 'hub' ? 'M70 70 L330 70 L350 84 L50 84 Z' : 'M90 86 L310 86 L320 94 L80 94 Z'} fill={`url(#sf-${concept})`} stroke={hue} strokeOpacity="0.6" />
        <path d={concept === 'hub' ? 'M70 84 H330' : 'M90 94 H310'} stroke={hue} strokeWidth="2" />
        {/* стовпці зарядних */}
        {[130, 200, 270].map((x) => (
          <g key={x}>
            <rect x={x - 12} y="118" width="24" height="78" rx="6" fill="#121616" stroke="#ffffff" strokeOpacity="0.1" />
            <rect x={x - 7} y="126" width="14" height="10" rx="2" fill={hue} opacity="0.85" />
            <path d={`M${x + 12} 150 C${x + 26} 150 ${x + 24} 176 ${x + 34} 190`} stroke={hue} strokeOpacity="0.6" fill="none" />
          </g>
        ))}
      </svg>
      {label && (
        <span className="absolute top-2 left-1/2 -translate-x-1/2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-muted">Концептуальна візуалізація</span>
      )}
    </div>
  );
}

/** Картка станції: рядок списку або вміст шторки. */
export function StationCard({ station: s, onClick, compact, routeLine }: { station: ChargingStation; onClick?: () => void; compact?: boolean; routeLine?: string }) {
  const body = (
    <div className="flex items-start gap-3">
      <StationVisual concept={s.concept} label={false} className="size-14 shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <StatusPill status={s.status} />
          <DemoBadge />
        </div>
        <h3 className={cx('mt-0.5 truncate font-extrabold tracking-tight text-ink', compact ? 'text-[16px]' : 'text-[18px]')}>{s.name}</h3>
        <p className="truncate text-[12.5px] text-muted">{routeLine ?? `${km(distanceTo(s))} · ${s.address}`}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1 text-ink">
            <Zap size={13} className="text-mint" />
            <span className="num font-semibold">{s.powerKw}</span> кВт
          </span>
          <span>
            <span className="num font-semibold text-ink">{num1(s.pricePerKwh)}</span> ₴/кВт·год
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={12} className="fill-highlight text-highlight" />
            <span className="num text-ink">{num1(s.rating)}</span>
          </span>
          <span>
            <span className="num text-ink">{s.portsAvailable}</span>/{s.portsTotal} портів
          </span>
        </div>
      </div>
    </div>
  );
  if (!onClick) return body;
  return (
    <button type="button" onClick={onClick} className="w-full rounded-[22px] border border-white/[0.06] bg-surface p-3.5 text-left transition-transform active:scale-[0.985]">
      {body}
    </button>
  );
}

/** Порт зарядної станції — вибирається в бронюванні. */
export function ChargingPort({ port, selected, onSelect, compatible = true }: { port: ChargingPortInfo; selected?: boolean; onSelect?: () => void; compatible?: boolean }) {
  const disabled = port.status !== 'available' || !compatible;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={!!selected}
      disabled={!onSelect || disabled}
      onClick={onSelect}
      className={cx(
        'relative flex min-h-[92px] flex-col justify-between rounded-[20px] border p-3 text-left transition-all',
        selected ? 'border-mint bg-mint/[0.08] shadow-[0_0_24px_-6px_rgba(0,245,181,0.55)]' : 'border-white/[0.07] bg-surface',
        disabled && 'opacity-45',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="num text-[18px] font-semibold text-ink">{port.label}</span>
        {selected ? (
          <span className="grid size-5 place-items-center rounded-full bg-mint text-on-mint">
            <Check size={13} strokeWidth={3} />
          </span>
        ) : (
          <Plug size={16} className={port.status === 'available' ? 'text-mint' : 'text-faint'} />
        )}
      </div>
      <div>
        <div className="text-[13px] font-bold text-ink">
          {port.connector} · <span className="num">{port.powerKw}</span> кВт
        </div>
        <div className={cx('text-[11.5px] font-semibold', port.status === 'available' ? (compatible ? 'text-mint' : 'text-warning') : 'text-muted')}>
          {port.status === 'available' && !compatible ? 'Несумісний з авто' : PORT_STATUS_LABEL[port.status]}
        </div>
      </div>
    </button>
  );
}

export function BatteryBar({ soc, className }: { soc: number; className?: string }) {
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div className="h-full rounded-full bg-gradient-to-r from-mint-deep to-mint" style={{ width: `${Math.round(soc * 100)}%` }} />
    </div>
  );
}

/** Картка автомобіля в гаражі. */
export function VehicleCard({ vehicle: v, selected, onSelect }: { vehicle: Vehicle; selected?: boolean; onSelect?: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cx(
        'relative w-full overflow-hidden rounded-[26px] border p-4 text-left transition-all',
        selected ? 'border-mint/60 bg-[linear-gradient(160deg,rgba(0,245,181,0.10),rgba(17,19,19,1)_55%)]' : 'border-white/[0.06] bg-surface',
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[12px] font-semibold text-muted">{v.make}</p>
          <h3 className="text-[20px] leading-6 font-extrabold tracking-tight text-ink">{v.model}</h3>
          <p className="text-[12.5px] text-muted">{v.trim}</p>
        </div>
        {selected ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-[11px] font-extrabold text-on-mint">
            <Check size={12} strokeWidth={3} /> Обраний
          </span>
        ) : (
          <DemoBadge />
        )}
      </div>
      <CarSide paint={v.paint} glow={selected} className="mx-auto -my-1 h-[104px] w-full max-w-[320px]" />
      <div className="flex items-end justify-between gap-4">
        <div className="flex-1">
          <div className="mb-1.5 flex items-center gap-1.5 text-[12px] text-muted">
            <BatteryCharging size={14} className="text-mint" />
            <span className="num text-[15px] font-semibold text-ink">{Math.round(v.soc * 100)}%</span>
            <span>· ≈{rangeKm(v)} км</span>
          </div>
          <BatteryBar soc={v.soc} />
        </div>
        <div className="text-right text-[12px] text-muted">
          <div>
            <span className="num font-semibold text-ink">{numSmart(v.batteryKwh)}</span> кВт·год · <span className="num font-semibold text-ink">{v.maxDcKw}</span> кВт DC
          </div>
          <div>{v.connectors.join(' · ')}</div>
        </div>
      </div>
      <span className="sr">{vehicleName(v)}</span>
    </button>
  );
}


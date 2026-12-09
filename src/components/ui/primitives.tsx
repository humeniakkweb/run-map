import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { cx } from '@/lib/format';
import { LiquidGlass } from './LiquidGlass';

/** Позначка демонстраційних даних — обов'язкова для всіх демо-операцій. */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center rounded-md border border-mint/35 bg-mint/10 px-1.5 py-0.5 text-[10px] font-extrabold tracking-[0.12em] text-highlight uppercase', className)}>
      Demo
    </span>
  );
}

/** Скляна капсула: місто, автомобіль, статуси над картою. */
export function GlassCapsule({ children, onClick, label, className, material = 'clear' }: { children: ReactNode; onClick?: () => void; label?: string; className?: string; material?: 'clear' | 'regular' | 'tinted' }) {
  const body = (
    <LiquidGlass material={material} radius={999} press={!!onClick} className={cx('flex h-11 items-center gap-2 px-3.5 text-[13px] font-semibold text-ink', className)}>
      {children}
    </LiquidGlass>
  );
  if (!onClick) return body;
  return (
    <button type="button" onClick={onClick} aria-label={label} className="rounded-full text-left">
      {body}
    </button>
  );
}

/** Заголовок екрана-шару: кнопка «назад», назва, дія справа. */
export function ScreenHeader({ title, onBack, right, subtitle }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="flex items-center gap-3 px-4 pt-[calc(12px+var(--safe-t))] pb-3">
      {onBack && (
        <GlassButton size="md" className="w-10 !px-0" aria-label="Назад" onClick={onBack} icon={<ChevronLeft />} iconPosition="start" />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[22px] leading-7 font-extrabold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="truncate text-[13px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

/** Великий заголовок кореневого екрана вкладки. */
export function TabTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-5 pt-[calc(18px+var(--safe-t))] pb-4">
      <div>
        {subtitle && <p className="text-[13px] font-semibold text-muted">{subtitle}</p>}
        <h1 className="text-[32px] leading-9 font-extrabold tracking-tight text-ink">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** Рядок списку налаштувань. */
export function ListRow({ icon: Icon, title, detail, onClick, trailing, danger }: { icon?: LucideIcon; title: string; detail?: string; onClick?: () => void; trailing?: ReactNode; danger?: boolean }) {
  const inner = (
    <>
      {Icon && (
        <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', danger ? 'bg-error/12 text-error' : 'bg-white/[0.06] text-highlight')}>
          <Icon size={18} strokeWidth={1.9} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate text-[15px] font-semibold', danger ? 'text-error' : 'text-ink')}>{title}</span>
        {detail && <span className="block truncate text-[12.5px] text-muted">{detail}</span>}
      </span>
      {trailing ?? (onClick && <ChevronRight size={18} className="shrink-0 text-faint" />)}
    </>
  );
  const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left';
  return onClick ? (
    <button type="button" onClick={onClick} className={cx(cls, 'transition-colors active:bg-white/[0.04]')}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Група рядків — чиста поверхня, не скло (контент лишається читабельним). */
export function Section({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mx-4 mb-5', className)}>
      {title && <h2 className="mb-2 px-1 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">{title}</h2>}
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[22px] border border-white/[0.06] bg-surface">{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-12 text-center">
      <div className="relative mb-5 grid size-20 place-items-center">
        <div className="absolute inset-0 rounded-full bg-mint/10 blur-xl" />
        <div className="relative grid size-16 place-items-center rounded-full border border-mint/25 bg-surface text-mint">
          <Icon size={28} strokeWidth={1.7} />
        </div>
      </div>
      <h3 className="text-[18px] font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[280px] text-[14px] leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SkeletonLoader({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cx('space-y-3', className)} aria-busy="true" aria-label="Завантаження">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[20px] border border-white/[0.05] bg-surface p-4">
          <div className="skeleton size-12 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-3/5 rounded-full" />
            <div className="skeleton h-3 w-2/5 rounded-full" />
          </div>
          <div className="skeleton h-6 w-12 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Показник: підпис + велика цифра Space Grotesk. */
export function StatCard({ icon: Icon, label, value, unit, delta, accent }: { icon?: LucideIcon; label: string; value: string; unit?: string; delta?: string; accent?: boolean }) {
  return (
    <div className="rounded-[22px] border border-white/[0.06] bg-surface p-4">
      <div className="flex items-center gap-2 text-[12px] font-semibold text-muted">
        {Icon && <Icon size={15} className={accent ? 'text-mint' : 'text-muted'} />}
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className={cx('num text-[28px] leading-none font-semibold', accent ? 'text-mint' : 'text-ink')}>{value}</span>
        {unit && <span className="text-[12px] font-semibold text-muted">{unit}</span>}
      </div>
      {delta && <p className="mt-1.5 text-[11.5px] text-muted">{delta}</p>}
    </div>
  );
}

/** Метрика в рядку (на темному фоні без картки). */
export function Metric({ label, value, unit, accent, className }: { label: string; value: string; unit?: string; accent?: boolean; className?: string }) {
  return (
    <div className={className}>
      <div className="text-[11.5px] font-semibold text-muted">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={cx('num text-[22px] leading-none font-semibold', accent ? 'text-mint' : 'text-ink')}>{value}</span>
        {unit && <span className="text-[11.5px] font-semibold text-muted">{unit}</span>}
      </div>
    </div>
  );
}

/** Головна дія: тонована м'ятна кнопка набору (one style for primary CTAs). */
export function PrimaryButton({ children, onClick, icon, disabled, className, size = 'lg' }: { children: ReactNode; onClick?: () => void; icon?: ReactNode; disabled?: boolean; className?: string; size?: 'md' | 'lg' }) {
  return (
    <GlassButton material="tinted" size={size} disabled={disabled} onClick={onClick} icon={icon} className={cx('bg-mint font-bold text-on-mint', className)}>
      {children}
    </GlassButton>
  );
}

export function SecondaryButton({ children, onClick, icon, disabled, className, size = 'lg', label }: { children?: ReactNode; onClick?: () => void; icon?: ReactNode; disabled?: boolean; className?: string; size?: 'md' | 'lg'; label?: string }) {
  return (
    <GlassButton size={size} disabled={disabled} onClick={onClick} icon={icon} aria-label={label} className={className}>
      {children}
    </GlassButton>
  );
}

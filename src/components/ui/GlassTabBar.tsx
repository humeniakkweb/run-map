import { Activity, CalendarClock, Map as MapIcon, User, Zap, type LucideIcon } from 'lucide-react';
import { GlassButton, GlassLens } from '@/components/liquid-glass';
import { cx } from '@/lib/format';
import type { TabId } from '@/state/store';
import { useT } from '@/lib/i18n';
import { LiquidGlass } from './LiquidGlass';

const SIDE: { id: Exclude<TabId, 'charge'>; icon: LucideIcon }[] = [
  { id: 'map', icon: MapIcon },
  { id: 'bookings', icon: CalendarClock },
  { id: 'activity', icon: Activity },
  { id: 'profile', icon: User },
];

/**
 * Плаваюча капсульна навігація. Активний пункт отримує скляну лінзу (GlassLens з kit),
 * яка «перетікає» між пунктами. Центральна Charge — окремий круглий м'ятний елемент.
 */
export function GlassTabBar({ tab, onTab, charging }: { tab: TabId; onTab: (t: TabId) => void; charging: boolean }) {
  const t = useT();
  const item = (it: (typeof SIDE)[number]) => {
    const on = tab === it.id;
    const Icon = it.icon;
    const label = t(it.id);
    return (
      <button
        key={it.id}
        type="button"
        role="tab"
        aria-selected={on}
        aria-label={label}
        onClick={() => onTab(it.id)}
        className={cx(
          'relative flex h-[52px] flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-bold select-none',
          on ? 'text-ink [[data-glass-traveling]_&]:text-muted' : 'text-muted',
        )}
      >
        {on && <span data-glass-highlight="" aria-hidden className="absolute inset-0 rounded-full bg-white/[0.13] [[data-glass-moving]_&]:opacity-0" />}
        <Icon size={20} strokeWidth={on ? 2.2 : 1.8} className={cx('relative z-20', on && 'text-mint')} />
        <span className="relative z-20 leading-none">{label}</span>
      </button>
    );
  };

  return (
    <nav aria-label="Основна навігація" className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(10px+var(--safe-b))]">
      <div className="pointer-events-auto relative w-full max-w-[390px]">
        <LiquidGlass material="regular" radius={999} className="p-1.5">
          <div role="tablist" data-glass-host="" className="relative isolate flex items-center">
            <GlassLens value={tab === 'charge' ? null : tab} />
            {item(SIDE[0])}
            {item(SIDE[1])}
            <div className="w-[72px] shrink-0" aria-hidden />
            {item(SIDE[2])}
            {item(SIDE[3])}
          </div>
        </LiquidGlass>
        <div className="absolute -top-5 left-1/2 -translate-x-1/2">
          <span className={cx('absolute inset-0 rounded-full bg-mint/40 blur-xl', (tab === 'charge' || charging) && 'breathe')} aria-hidden />
          <GlassButton
            material="tinted"
            size="xl"
            aria-label={charging ? `${t('charge')} · активне` : t('charge')}
            aria-current={tab === 'charge' ? 'page' : undefined}
            onClick={() => onTab('charge')}
            icon={<Zap fill="currentColor" />}
            iconPosition="start"
            className={cx('relative w-16 !px-0 bg-mint text-on-mint', tab === 'charge' && 'ring-2 ring-highlight/70 ring-offset-2 ring-offset-black')}
          />
        </div>
      </div>
    </nav>
  );
}

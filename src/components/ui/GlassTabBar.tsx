import { Activity, CalendarClock, Map as MapIcon, User, Zap, type LucideIcon } from 'lucide-react';
import { GlassLens } from '@/components/liquid-glass';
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
 * Компактна плаваюча навігація з самих іконок. Активний пункт — скляна лінза (GlassLens з kit),
 * що перетікає між пунктами; центральна Charge — круглий м'ятний елемент у ряду.
 * Підписи доступні скрінрідерам через aria-label і показуються як підказка (title).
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
        title={label}
        onClick={() => onTab(it.id)}
        className={cx('relative grid size-12 shrink-0 cursor-pointer place-items-center rounded-full select-none', on ? 'text-mint [[data-glass-traveling]_&]:text-muted' : 'text-muted hover:text-ink')}
      >
        {on && <span data-glass-highlight="" aria-hidden className="absolute inset-0 rounded-full bg-white/[0.08] [[data-glass-moving]_&]:opacity-0" />}
        <Icon size={21} strokeWidth={on ? 2.3 : 1.9} className="relative z-20" fill={on && it.id === 'map' ? 'currentColor' : 'none'} fillOpacity={0.25} />
      </button>
    );
  };

  return (
    <nav aria-label="Основна навігація" className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex justify-center pb-[calc(14px+var(--safe-b))]">
      <LiquidGlass material="regular" radius={999} className="pointer-events-auto p-1.5">
        <div role="tablist" data-glass-host="" className="relative isolate flex items-center gap-1.5">
          <GlassLens value={tab === 'charge' ? null : tab} />
          {item(SIDE[0])}
          {item(SIDE[1])}
          <button
            type="button"
            aria-label={charging ? `${t('charge')} · активне` : t('charge')}
            aria-current={tab === 'charge' ? 'page' : undefined}
            title={t('charge')}
            onClick={() => onTab('charge')}
            className={cx(
              'relative z-20 mx-1 grid size-[52px] shrink-0 place-items-center rounded-full bg-mint text-on-mint transition-transform active:scale-90',
              'shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55),inset_0_-2px_6px_rgba(0,80,60,0.35),0_0_24px_rgba(0,245,181,0.35)]',
              (tab === 'charge' || charging) && 'ring-2 ring-highlight/60 ring-offset-2 ring-offset-[#111313]',
            )}
          >
            <Zap size={22} strokeWidth={2.4} />
            {charging && <span className="breathe absolute inset-0 rounded-full bg-highlight/30" aria-hidden />}
          </button>
          {item(SIDE[2])}
          {item(SIDE[3])}
        </div>
      </LiquidGlass>
    </nav>
  );
}

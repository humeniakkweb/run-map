import { useMemo, useState } from 'react';
import { Activity as ActivityIcon, ChevronRight, Coins, Gauge, Wallet, Zap } from 'lucide-react';
import { Chart, type ChartPoint } from '@/components/ui/Chart';
import { GlassSegmentedControl } from '@/components/ui/GlassSegmentedControl';
import { DemoBadge, EmptyState, StatCard, TabTitle } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { useT } from '@/lib/i18n';
import { clock, dayShort, num0, num1, num2, uah } from '@/lib/format';
import { useApp, useUi } from '@/state/store';

type Metric = 'energy' | 'cost';
type Period = 'weeks' | 'months';

export function ActivityScreen() {
  const t = useT();
  const history = useApp((s) => s.history);
  const push = useUi((s) => s.push);
  const [metric, setMetric] = useState<Metric>('energy');
  const [period, setPeriod] = useState<Period>('weeks');

  const sorted = useMemo(() => [...history].sort((a, b) => +new Date(b.startedAt) - +new Date(a.startedAt)), [history]);
  const totals = useMemo(() => {
    const cost = history.reduce((a, h) => a + h.costUah, 0);
    const energy = history.reduce((a, h) => a + h.energyKwh, 0);
    return { cost, energy, n: history.length, avg: energy ? cost / energy : 0 };
  }, [history]);

  const series = useMemo<ChartPoint[]>(() => {
    const now = new Date();
    const buckets: { label: string; from: number; to: number }[] = [];
    if (period === 'weeks') {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      for (let i = 7; i >= 0; i--) {
        const to = end.getTime() - i * 7 * 86_400_000;
        const from = to - 7 * 86_400_000;
        buckets.push({ label: dayShort(from + 86_400_000).replace('.', ''), from, to });
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const from = new Date(now.getFullYear(), now.getMonth() - i, 1).getTime();
        const to = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime();
        buckets.push({ label: new Date(from).toLocaleDateString('uk-UA', { month: 'short' }).replace('.', ''), from, to });
      }
    }
    return buckets.map((b) => ({
      label: b.label,
      value: history.filter((h) => +new Date(h.startedAt) >= b.from && +new Date(h.startedAt) < b.to).reduce((a, h) => a + (metric === 'energy' ? h.energyKwh : h.costUah), 0),
    }));
  }, [history, metric, period]);

  return (
    <div className="scroll-y h-full bg-bg pb-[calc(var(--tabbar-h)+48px+var(--safe-b))]">
      <TabTitle title={t('activity')} subtitle="Ваша статистика" right={<DemoBadge />} />
      <div className="mx-4 grid grid-cols-2 gap-2.5">
        <StatCard icon={Wallet} label="Витрати" value={num0(totals.cost)} unit="₴" accent />
        <StatCard icon={Zap} label="Енергія" value={num0(totals.energy)} unit="кВт·год" />
        <StatCard icon={ActivityIcon} label="Сесій" value={String(totals.n)} />
        <StatCard icon={Coins} label="Середня ціна" value={num2(totals.avg)} unit="₴/кВт·год" />
      </div>

      <section className="mx-4 mt-4 rounded-[24px] border border-white/[0.06] bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <GlassSegmentedControl<Metric> label="Показник" size="sm" value={metric} onChange={setMetric} options={[{ value: 'energy', label: 'Енергія' }, { value: 'cost', label: 'Витрати' }]} />
          <GlassSegmentedControl<Period> label="Період" size="sm" value={period} onChange={setPeriod} options={[{ value: 'weeks', label: '8 тижнів' }, { value: 'months', label: '6 місяців' }]} />
        </div>
        <Chart key={`${metric}-${period}`} data={series} kind="bar" format={(v) => (metric === 'energy' ? `${num1(v)} кВт·год` : uah(v))} height={170} ariaLabel={metric === 'energy' ? 'Енергія за період' : 'Витрати за період'} />
      </section>

      <h2 className="mx-5 mt-6 mb-2 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Історія заряджань</h2>
      {sorted.length === 0 ? (
        <EmptyState icon={Gauge} title="Ще немає сесій" text="Після першого заряджання тут з’явиться історія та квитанції." />
      ) : (
        <div className="mx-4 divide-y divide-white/[0.06] overflow-hidden rounded-[22px] border border-white/[0.06] bg-surface">
          {sorted.map((h) => {
            const st = stationById(h.stationId);
            return (
              <button key={h.id} type="button" onClick={() => push({ name: 'session', id: h.id })} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-white/[0.03]">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint/10 text-mint">
                  <Zap size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold text-ink">{st?.name ?? 'Станція'}</span>
                  <span className="block text-[12px] text-muted">
                    {dayShort(h.startedAt)}, {clock(h.startedAt)} · {Math.round(h.durationMin)} хв
                  </span>
                </span>
                <span className="text-right">
                  <span className="num block text-[14.5px] font-semibold text-ink">{uah(h.costUah)}</span>
                  <span className="num block text-[12px] text-muted">{num1(h.energyKwh)} кВт·год</span>
                </span>
                <ChevronRight size={16} className="text-faint" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { Copy } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { Chart } from '@/components/ui/Chart';
import { notify } from '@/components/ui/Toast';
import { DemoBadge, ScreenHeader } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { clock, day, num1, num2, uah } from '@/lib/format';
import { useApp, useUi } from '@/state/store';

/** Квитанція / деталі завершеної сесії. ПДВ 20% входить у вартість (демо-розрахунок). */
export function ReceiptScreen({ id, title = 'Квитанція' }: { id: string; title?: string }) {
  const rec = useApp((s) => s.history.find((h) => h.id === id));
  const vehicle = useApp((s) => s.vehicles.find((v) => v.id === rec?.vehicleId));
  const payment = useApp((s) => s.payments.find((p) => p.isDefault));
  const pop = useUi((s) => s.pop);
  if (!rec) return null;
  const st = stationById(rec.stationId);
  const end = new Date(new Date(rec.startedAt).getTime() + rec.durationMin * 60_000);
  const vat = rec.costUah - rec.costUah / 1.2;
  const curve = Array.from({ length: 10 }, (_, i) => {
    const soc = rec.socFrom + ((rec.socTo - rec.socFrom) * i) / 9;
    const k = soc < 0.5 ? 1 : soc < 0.8 ? 1 - ((soc - 0.5) / 0.3) * 0.45 : 0.4;
    return { label: `${Math.round(soc * 100)}%`, value: rec.peakPowerKw * k };
  });
  const lines: [string, string][] = [
    ['Станція', st?.name ?? '—'],
    ['Адреса', st?.address ?? '—'],
    ['Порт', `${rec.portLabel} · ${rec.connector}`],
    ['Автомобіль', vehicle ? vehicleName(vehicle) : '—'],
    ['Початок', `${day(rec.startedAt)}, ${clock(rec.startedAt)}`],
    ['Завершення', clock(end)],
    ['Тривалість', `${Math.round(rec.durationMin)} хв`],
    ['Заряд', `${Math.round(rec.socFrom * 100)}% → ${Math.round(rec.socTo * 100)}%`],
    ['Середня потужність', `${num1(rec.avgPowerKw)} кВт`],
    ['Енергія', `${num2(rec.energyKwh)} кВт·год`],
    ['Тариф', `${num2(rec.tariff)} ₴/кВт·год`],
    ['у т.ч. ПДВ 20%', uah(vat)],
  ];
  const copy = async () => {
    const text = [`PLUGO · ${title} (DEMO)`, ...lines.map(([k, v]) => `${k}: ${v}`), `Разом: ${uah(rec.costUah)}`, `ID: ${rec.id}`].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify.success('Квитанцію скопійовано');
    } catch {
      notify.error('Не вдалося скопіювати', 'Браузер заборонив доступ до буфера');
    }
  };

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title={title} subtitle={`ID ${rec.id.slice(-8).toUpperCase()}`} onBack={pop} right={<DemoBadge />} />
      <div className="scroll-y min-h-0 flex-1 px-5 pb-10">
        <div className="rounded-[28px] border border-white/[0.06] bg-surface p-5">
          <div className="text-[12px] font-semibold text-muted">Разом до сплати</div>
          <div className="num mt-1 text-[42px] leading-none font-semibold text-ink">{uah(rec.costUah)}</div>
          <div className="mt-2 text-[12.5px] text-muted">
            <span className="num text-mint">{num2(rec.energyKwh)}</span> кВт·год × {num2(rec.tariff)} ₴
          </div>
          <div className="mt-4">
            <Chart data={curve} kind="line" format={(v) => `${num1(v)} кВт`} height={110} ariaLabel="Крива потужності сесії" />
          </div>
        </div>
        <div className="mt-4 divide-y divide-white/[0.06] rounded-[22px] border border-white/[0.06] bg-surface">
          {lines.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5 text-[13.5px]">
              <span className="text-muted">{k}</span>
              <span className="text-right font-semibold text-ink">{v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-2.5 text-[13.5px]">
            <span className="text-muted">Оплата</span>
            <span className="font-semibold text-ink">{payment?.label ?? '—'}</span>
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] leading-relaxed text-faint">
          Демонстраційна квитанція. Оплату не здійснено, фіскальний чек не формується.
        </p>
        <div className="mt-4 flex justify-center">
          <GlassButton size="lg" icon={<Copy />} iconPosition="start" onClick={copy}>
            Скопіювати
          </GlassButton>
        </div>
      </div>
    </div>
  );
}

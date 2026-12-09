import { useMemo } from 'react';
import { BatteryCharging, MapPinned, Zap } from 'lucide-react';
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search';
import type { ChargingStation } from '@/data/stations';
import { km } from '@/lib/format';
import { distanceTo } from '@/state/selectors';

export type SearchPick = { kind: 'station'; id: string } | { kind: 'district'; name: string } | { kind: 'action'; id: 'available' | 'compatible' | 'fast' };

/**
 * Скляний пошук (kit GlassSearch): станції (з урахуванням фільтрів), райони Києва та швидкі дії.
 * Результати й ранжування — всередині компонента; ми лише даємо шари.
 */
export function GlassSearchBar({ stations, onPick, className }: { stations: ChargingStation[]; onPick: (p: SearchPick) => void; className?: string }) {
  const layers = useMemo<GlassSearchLayer[]>(() => {
    const districts = [...new Set(stations.map((s) => s.district))];
    return [
      {
        value: 'stations',
        label: 'Станції',
        icon: <Zap />,
        items: stations.map((s) => ({
          value: `station:${s.id}`,
          label: s.name,
          description: `${km(distanceTo(s))} · ${s.powerKw} кВт · ${s.address}`,
          keywords: [s.district, s.address, ...s.connectors],
        })),
      },
      {
        value: 'districts',
        label: 'Райони',
        icon: <MapPinned />,
        items: districts.map((d) => ({ value: `district:${d}`, label: d, description: `${stations.filter((s) => s.district === d).length} станцій` })),
      },
      {
        value: 'actions',
        label: 'Швидкі фільтри',
        icon: <BatteryCharging />,
        items: [
          { value: 'action:available', label: 'Лише вільні зараз', keywords: ['вільно', 'available'] },
          { value: 'action:compatible', label: 'Сумісні з моїм авто', keywords: ['роз\'єм', 'сумісні'] },
          { value: 'action:fast', label: 'Швидкі від 50 кВт', keywords: ['dc', 'швидкі'] },
        ],
      },
    ];
  }, [stations]);

  return (
    <GlassSearch
      label="Пошук станцій"
      placeholder="Станція, вулиця або район"
      layers={layers}
      empty="Нічого не знайдено — спробуйте змінити фільтри"
      tint={0.55}
      className={className}
      onAction={(item) => {
        const [kind, ...rest] = item.value.split(':');
        const v = rest.join(':');
        if (kind === 'station') onPick({ kind: 'station', id: v });
        else if (kind === 'district') onPick({ kind: 'district', name: v });
        else if (kind === 'action') onPick({ kind: 'action', id: v as 'available' | 'compatible' | 'fast' });
      }}
    />
  );
}

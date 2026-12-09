import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import Checkbox from '@/components/liquid-glass/controls/Checkbox';
import RangeSlider from '@/components/liquid-glass/controls/RangeSlider';
import Switch from '@/components/liquid-glass/controls/Switch';
import { GlassSegmentedControl } from '@/components/ui/GlassSegmentedControl';
import { LiquidGlass } from '@/components/ui/LiquidGlass';
import { PrimaryButton } from '@/components/ui/primitives';
import { ALL_CONNECTORS } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { activeFilterCount, useFilteredStations } from '@/state/selectors';
import { useApp, useVehicle, type Speed } from '@/state/store';
import { spring } from '@/theme/tokens';

const MINT = '#00F5B5';

/** Фільтри станцій. Змінюють маркери на карті й результати пошуку одразу. */
export function FiltersPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const f = useApp((s) => s.filters);
  const set = useApp((s) => s.setFilters);
  const reset = useApp((s) => s.resetFilters);
  const vehicle = useVehicle();
  const results = useFilteredStations();
  const n = activeFilterCount(f);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="filters" className="pointer-events-auto absolute inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Закрити фільтри" className="absolute inset-0 bg-black/45" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label="Фільтри"
            className="relative w-full max-w-[460px] px-2 pb-[calc(8px+var(--safe-b))]"
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 160 }}
            transition={spring.sheet}
          >
            <LiquidGlass material="regular" radius={32} className="flex max-h-[86dvh] flex-col">
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <div>
                  <h2 className="text-[22px] font-extrabold tracking-tight text-ink">Фільтри</h2>
                  <p className="text-[12.5px] text-muted">Знайдено <span className="num text-mint">{results.length}</span> станцій</p>
                </div>
                <GlassButton size="md" aria-label="Закрити" className="w-10 !px-0" onClick={onClose} icon={<X />} iconPosition="start" />
              </div>

              <div className="scroll-y min-h-0 flex-1 space-y-5 px-5 pb-4">
                <div className="space-y-3.5">
                  <Switch checked={f.availableNow} onChange={(v) => set({ availableNow: v })} label="Вільні зараз" description="Є хоча б один вільний порт" color={MINT} theme="dark" />
                  <Switch checked={f.open24} onChange={(v) => set({ open24: v })} label="Цілодобово 24/7" color={MINT} theme="dark" />
                  <Switch checked={f.compatible} onChange={(v) => set({ compatible: v })} label="Сумісні з моїм авто" description={`${vehicleName(vehicle)} · ${vehicle.connectors.join(', ')}`} color={MINT} theme="dark" />
                </div>

                <div>
                  <h3 className="mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Тип роз'єму</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {ALL_CONNECTORS.map((c) => (
                      <Checkbox
                        key={c}
                        checked={f.connectors.includes(c)}
                        onChange={(on) => set({ connectors: on ? [...f.connectors, c] : f.connectors.filter((x) => x !== c) })}
                        label={c}
                        color={MINT}
                        theme="dark"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">Швидкість заряджання</h3>
                  <GlassSegmentedControl<Speed>
                    label="Швидкість заряджання"
                    value={f.speed}
                    onChange={(v) => set({ speed: v })}
                    options={[
                      { value: 'any', label: 'Будь-яка' },
                      { value: 'fast', label: 'Від 50 кВт' },
                      { value: 'ultra', label: 'Від 150 кВт' },
                    ]}
                  />
                </div>

                <RangeSlider label="Ціна до, ₴/кВт·год" value={f.priceMax} min={13} max={20} step={0.5} onChange={(v) => set({ priceMax: v })} color={MINT} theme="dark" size="sm" />
                <RangeSlider label="Відстань до, км" value={f.distanceMaxKm} min={1} max={10} step={0.5} onChange={(v) => set({ distanceMaxKm: v })} color={MINT} theme="dark" size="sm" />
              </div>

              <div className="flex items-center gap-2 border-t border-white/[0.06] px-4 pt-3 pb-4">
                <GlassButton size="lg" disabled={n === 0} onClick={reset}>
                  Скинути
                </GlassButton>
                <PrimaryButton className="flex-1" onClick={onClose}>
                  Показати {results.length}
                </PrimaryButton>
              </div>
            </LiquidGlass>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

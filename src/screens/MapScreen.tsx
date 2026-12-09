import { AnimatePresence, motion } from 'motion/react';
import { BatteryCharging, CalendarPlus, Heart, Info, List, Map as MapIcon, MapPin, Route as RouteIcon, SlidersHorizontal, TriangleAlert, X, Zap } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { GlassBottomSheet } from '@/components/ui/GlassBottomSheet';
import { GlassMapControls } from '@/components/ui/GlassMapControls';
import { GlassSearchBar, type SearchPick } from '@/components/ui/GlassSearchBar';
import { LiquidGlass } from '@/components/ui/LiquidGlass';
import { notify } from '@/components/ui/Toast';
import { StationCard } from '@/components/ui/cards';
import { EmptyState, GlassCapsule, Metric, PrimaryButton, SkeletonLoader } from '@/components/ui/primitives';
import { stationById } from '@/data/stations';
import { vehicleName } from '@/data/vehicles';
import { cx, km } from '@/lib/format';
import { mapRef } from '@/map/engineRef';
import { START_POINT } from '@/map/config';
import { activeFilterCount, useFilteredStations } from '@/state/selectors';
import { useApp, useUi, useVehicle } from '@/state/store';
import { useMapCamera } from '@/app/mapCamera';
import { FiltersPanel } from './FiltersPanel';

export function MapScreen() {
  const stations = useFilteredStations();
  const vehicle = useVehicle();
  const filters = useApp((s) => s.filters);
  const setFilters = useApp((s) => s.setFilters);
  const { view, setView, selectedStationId, select, filtersOpen, setFiltersOpen, mapReady } = useUi();
  const cam = useMapCamera();
  const nFilters = activeFilterCount(filters);
  const station = stationById(selectedStationId);
  const firstName = useApp((st) => st.profile.name.trim().split(/\s+/)[0] || 'there');

  const onPick = (p: SearchPick) => {
    if (p.kind === 'station') {
      setView('map');
      select(p.id);
    } else if (p.kind === 'district') {
      const inD = stations.filter((s) => s.district === p.name);
      if (inD.length) {
        const lng = inD.reduce((a, s) => a + s.lngLat[0], 0) / inD.length;
        const lat = inD.reduce((a, s) => a + s.lngLat[1], 0) / inD.length;
        setView('map');
        mapRef.current?.flyTo([lng, lat], 15.2);
      }
    } else {
      if (p.id === 'available') setFilters({ availableNow: true });
      if (p.id === 'compatible') setFilters({ compatible: true });
      if (p.id === 'fast') setFilters({ speed: 'fast' });
      notify.info('Фільтр застосовано', 'Маркери й результати оновлено');
    }
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      mapRef.current?.flyTo(START_POINT.lngLat);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        const inKyiv = p[0] > 30.2 && p[0] < 30.85 && p[1] > 50.3 && p[1] < 50.6;
        if (inKyiv) mapRef.current?.flyTo(p);
        else {
          mapRef.current?.flyTo(START_POINT.lngLat);
          notify.info('Ви поза демо-зоною', 'Показуємо демонстраційну позицію біля Майдану');
        }
      },
      () => {
        mapRef.current?.flyTo(START_POINT.lngLat);
        notify.info('Геолокація недоступна', 'Показуємо демонстраційну позицію біля Майдану');
      },
      { timeout: 6000 },
    );
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* туман зверху: карта «виринає» з темряви, UI читається */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-[linear-gradient(180deg,#050505_0%,rgba(5,5,5,0.92)_30%,rgba(5,5,5,0.55)_62%,rgba(5,5,5,0)_100%)]" />

      {/* верх: логотип, привітання, авто, пошук і фільтри */}
      <div className="pointer-events-auto absolute inset-x-0 top-0 mx-auto max-w-[520px] px-4 pt-[calc(14px+var(--safe-t))]">
        <div className="mb-3.5 flex items-center gap-3">
          <div className="relative grid size-11 shrink-0 place-items-center rounded-[14px] bg-mint text-on-mint shadow-[inset_0_1.5px_0_rgba(255,255,255,0.55),0_0_22px_rgba(0,245,181,0.35)]" aria-label="PLUGO" role="img">
            <Zap size={22} strokeWidth={2.4} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-[12px] font-semibold text-muted">
              <MapPin size={12} className="text-mint" /> Київ · {stations.length} станцій
            </p>
            <h1 className="truncate text-[22px] leading-7 font-extrabold tracking-tight text-ink">Hey {firstName}!</h1>
          </div>
          <GlassCapsule onClick={() => useUi.getState().push({ name: 'garage' })} label={`Автомобіль: ${vehicleName(vehicle)}, заряд ${Math.round(vehicle.soc * 100)}%`}>
            <BatteryCharging size={16} className="text-mint" />
            <span className="max-w-[92px] truncate">{vehicle.model}</span>
            <span className="num text-mint">{Math.round(vehicle.soc * 100)}%</span>
          </GlassCapsule>
        </div>
        <div className="flex items-center gap-2">
          <GlassSearchBar stations={stations} onPick={onPick} className="min-w-0 flex-1" />
          <GlassButton
            size="lg"
            aria-label={view === 'list' ? 'Показати карту' : 'Показати списком'}
            aria-pressed={view === 'list'}
            className={view === 'list' ? 'w-12 !px-0 text-mint' : 'w-12 !px-0'}
            onClick={() => setView(view === 'list' ? 'map' : 'list')}
            icon={view === 'list' ? <MapIcon /> : <List />}
            iconPosition="start"
          />
          <div className="relative">
            <GlassButton size="lg" aria-label={`Фільтри${nFilters ? `, активних: ${nFilters}` : ''}`} className="w-12 !px-0" onClick={() => setFiltersOpen(true)} icon={<SlidersHorizontal />} iconPosition="start" />
            {nFilters > 0 && (
              <span className="num pointer-events-none absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-mint text-[11px] font-bold text-on-mint">{nFilters}</span>
            )}
          </div>
        </div>
        {nFilters > 0 && (
          <button type="button" onClick={() => useApp.getState().resetFilters()} className="mt-2 inline-flex h-8 items-center gap-1 rounded-full bg-white/[0.08] px-3 text-[12px] font-semibold text-ink">
            Фільтрів: {nFilters} · скинути <X size={13} />
          </button>
        )}
      </div>

      {/* керування картою */}
      {view === 'map' && mapReady && (
        <div className={cx('pointer-events-auto absolute right-3 top-[calc(150px+var(--safe-t))]', station && 'max-[719px]:hidden')}>
          <GlassMapControls
            mode={cam.mode}
            bearing={cam.bearing}
            cinematic={cam.cinematic}
            onMode={(m) => mapRef.current?.setMode(m)}
            onZoom={(d) => mapRef.current?.camera.zoomBy(d)}
            onNorth={() => mapRef.current?.camera.resetNorth()}
            onRotate={() => mapRef.current?.camera.rotateBy(45)}
            onLocate={locate}
            onCinematic={() => mapRef.current?.toggleCinematic()}
          />
        </div>
      )}

      {/* список */}
      <AnimatePresence>
        {view === 'list' && (
          <motion.div
            key="list"
            className="pointer-events-auto absolute inset-x-0 top-[calc(140px+var(--safe-t))] bottom-0 mx-auto max-w-[560px] px-3"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
          >
            <LiquidGlass material="regular" radius={30} className="flex h-full flex-col overflow-hidden">
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <p className="text-[13px] font-semibold text-muted">
                  <span className="num text-ink">{stations.length}</span> станцій · за відстанню
                </p>
                <DemoNote />
              </div>
              <div className="scroll-y min-h-0 flex-1 space-y-2.5 px-3 pb-[calc(var(--tabbar-h)+32px+var(--safe-b))]">
                {!mapReady ? (
                  <SkeletonLoader rows={4} />
                ) : stations.length === 0 ? (
                  <EmptyState icon={SlidersHorizontal} title="Немає станцій за фільтрами" text="Розширте радіус, ціну або вимкніть частину фільтрів." action={<PrimaryButton size="md" onClick={() => useApp.getState().resetFilters()}>Скинути фільтри</PrimaryButton>} />
                ) : (
                  stations.map((s) => (
                    <StationCard
                      key={s.id}
                      station={s}
                      compact
                      onClick={() => {
                        setView('map');
                        select(s.id);
                      }}
                    />
                  ))
                )}
              </div>
            </LiquidGlass>
          </motion.div>
        )}
      </AnimatePresence>

      {/* шторка вибраної станції */}
      <div className="pointer-events-auto">
        <GlassBottomSheet
          open={!!station && view === 'map'}
          onClose={() => select(null)}
          onExpand={() => station && useUi.getState().push({ name: 'station', id: station.id })}
          label={station ? `Станція ${station.name}` : 'Станція'}
        >
          {station && <StationSheetBody stationId={station.id} />}
        </GlassBottomSheet>
      </div>

      <FiltersPanel open={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </div>
  );
}

function DemoNote() {
  return <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10.5px] font-semibold text-muted">Дані — Demo</span>;
}

function StationSheetBody({ stationId }: { stationId: string }) {
  const station = stationById(stationId)!;
  const route = useUi((s) => s.route);
  const favorites = useApp((s) => s.favorites);
  const toggleFavorite = useApp((s) => s.toggleFavorite);
  const fav = favorites.includes(stationId);
  const push = useUi((s) => s.push);

  return (
    <div data-station-sheet="">
      <StationCard station={station} compact onClick={() => push({ name: 'station', id: stationId })} />
      <div className="mt-3 rounded-[18px] bg-black/25 px-3 py-2.5" aria-live="polite">
        {route.status === 'loading' && (
          <div className="flex items-center gap-2.5 text-[13px] text-muted">
            <RouteIcon size={16} className="text-mint" />
            <span className="skeleton h-3 w-32 rounded-full" />
            Будуємо маршрут дорогами…
          </div>
        )}
        {route.status === 'ready' && (
          <div className="flex items-center gap-5">
            <Metric label="Відстань" value={km(route.route.distance).split(' ')[0]} unit={km(route.route.distance).split(' ')[1]} />
            <Metric label="У дорозі" value={String(Math.max(1, Math.round(route.route.duration / 60)))} unit="хв" accent />
            <p className="ml-auto text-right text-[10.5px] leading-tight text-faint">Маршрут: OSRM<br />від демо-позиції</p>
          </div>
        )}
        {route.status === 'error' && (
          <div className="flex items-start gap-2 text-[12.5px] text-warning">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" />
            <div>
              {route.message}
              <button type="button" className="ml-1 font-bold text-mint underline" onClick={() => mapRef.current?.retryRoute()}>
                Повторити
              </button>
            </div>
          </div>
        )}
        {route.status === 'idle' && (
          <div className="flex items-center gap-2 text-[12.5px] text-muted">
            <Info size={14} /> Маршрут з'явиться після вибору
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <GlassButton size="lg" aria-label={fav ? 'Прибрати з улюблених' : 'Додати в улюблені'} className="w-12 !px-0" onClick={() => {
          const on = toggleFavorite(stationId);
          notify.success(on ? 'Додано в улюблені' : 'Прибрано з улюблених', station.name);
        }} icon={<Heart className={fav ? 'fill-mint text-mint' : undefined} />} iconPosition="start" />
        <PrimaryButton className="flex-1" disabled={station.status === 'offline'} onClick={() => push({ name: 'booking', stationId })} icon={<CalendarPlus />}>
          Забронювати
        </PrimaryButton>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { MapEngine } from '@/map/MapEngine';
import { mapRef } from '@/map/engineRef';
import { useUi } from '@/state/store';
import { useFilteredStations } from '@/state/selectors';
import { useMapCamera } from './mapCamera';

const MOBILE_MAX = 720;

/**
 * Інтерактивна 3D-карта Києва — фон усього застосунку. Створюється один раз;
 * екрани над нею лише керують нею через mapRef і стан.
 */
export function MapLayer() {
  const el = useRef<HTMLDivElement>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const stations = useFilteredStations();
  const selected = useUi((s) => s.selectedStationId);

  useEffect(() => {
    const container = el.current;
    if (!container) return;
    let engine: MapEngine;
    try {
      engine = new MapEngine({
        container,
        getPadding: () => {
          const w = container.clientWidth;
          const sheet = document.querySelector<HTMLElement>('[data-station-sheet]');
          const sheetH = sheet ? sheet.getBoundingClientRect().height : 0;
          const tabbar = 96;
          if (w < MOBILE_MAX) return { top: 150, left: 12, right: 64, bottom: Math.max(tabbar, sheetH + tabbar - 8) };
          return { top: 140, left: 40, right: 90, bottom: Math.max(tabbar + 20, sheetH + tabbar) };
        },
        events: {
          onReady: () => useUi.getState().setMapReady(),
          onFatal: setFatal,
          onSelect: (s) => useUi.getState().select(s?.id ?? null),
          onRoute: (r) => useUi.getState().setRoute(r),
          onCamera: (c) => useMapCamera.setState({ bearing: c.bearing }),
          onMode: (m) => useMapCamera.setState({ mode: m }),
          onCinematic: (on) => useMapCamera.setState({ cinematic: on }),
        },
      });
    } catch (err) {
      console.error(err);
      setFatal('Цей браузер не підтримує WebGL, потрібний для 3D-карти.');
      return;
    }
    mapRef.current = engine;
    if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __plugo?: MapEngine }).__plugo = engine;
    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(container);
    return () => {
      ro.disconnect();
      engine.destroy();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    mapRef.current?.setVisibleStations(stations.map((s) => s.id));
  }, [stations]);

  useEffect(() => {
    const e = mapRef.current;
    if (!e) return;
    if (selected && e.selectedId !== selected) e.selectStation(selected);
    if (!selected && e.selectedId) e.deselect();
  }, [selected]);

  return (
    <div className="absolute inset-0">
      {/* MapLibre ставить контейнеру position: relative — тому розмір задаємо через h-full, а не inset */}
      <div ref={el} className="h-full w-full" aria-label="3D-карта Києва" />
      {fatal && (
        <div role="alert" className="absolute inset-0 z-10 grid place-items-center bg-bg p-8 text-center text-[15px] text-muted">
          {fatal}
        </div>
      )}
    </div>
  );
}

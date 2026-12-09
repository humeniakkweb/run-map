import { useCallback, useEffect, useRef, useState } from 'react';
import { MapEngine, type RouteState } from '../map/MapEngine';
import type { ChargingStation } from '../map/ChargingStations';
import type { ViewMode } from '../map/CameraController';
import { MapControls } from './MapControls';
import { StationPopup } from './StationPopup';
import { IconBolt } from './icons';

const MOBILE_MAX = 720;

/**
 * React-обгортка над MapEngine. Для інтеграції в повноцінний застосунок PLUGO
 * достатньо змонтувати <PlugoMap /> (або використати MapEngine напряму).
 */
export function PlugoMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const popupOpenRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  const [station, setStation] = useState<ChargingStation | null>(null);
  const [route, setRoute] = useState<RouteState>({ status: 'idle' });
  const [mode, setMode] = useState<ViewMode>('3d');
  const [bearing, setBearing] = useState(0);
  const [cinematic, setCinematic] = useState(false);

  popupOpenRef.current = station !== null;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let engine: MapEngine;
    try {
      engine = new MapEngine({
        container: el,
        getPadding: () => {
          const w = el.clientWidth;
          const open = popupOpenRef.current;
          if (w < MOBILE_MAX) {
            // реальна висота картки (вона компактна, але залежить від вмісту)
            const card = el.parentElement?.querySelector<HTMLElement>('.popup');
            const cardH = open ? (card?.offsetHeight ?? 320) + 10 : 90;
            return { top: 84, left: 12, right: 64, bottom: cardH };
          }
          return { top: 40, left: 40, right: open ? 420 : 40, bottom: 110 };
        },
        events: {
          onReady: () => setReady(true),
          onFatal: setFatal,
          onSelect: setStation,
          onRoute: setRoute,
          onCamera: (c) => setBearing(c.bearing),
          onMode: setMode,
          onCinematic: setCinematic,
        },
      });
    } catch (err) {
      console.error(err);
      setFatal('Цей браузер не підтримує WebGL, потрібний для 3D-карти.');
      return;
    }
    engineRef.current = engine;
    // ?debug — доступ до engine з консолі для QA
    if (import.meta.env?.DEV || new URLSearchParams(location.search).has('debug')) {
      (window as unknown as { __plugo?: MapEngine }).__plugo = engine;
    }

    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const e = () => engineRef.current;
  const onMode = useCallback((m: ViewMode) => e()?.setMode(m), []);

  return (
    <div className={station ? 'plugo has-popup' : 'plugo'}>
      <div ref={containerRef} className="plugo__map" />

      <header className="brand">
        <span className="brand__mark"><IconBolt size={15} /></span>
        <span className="brand__name">PLUGO</span>
        <span className="brand__chip">Київ · Demo</span>
      </header>

      {ready && (
        <MapControls
          mode={mode}
          bearing={bearing}
          cinematic={cinematic}
          onMode={onMode}
          onZoom={(d) => e()?.camera.zoomBy(d)}
          onRotate={(d) => e()?.camera.rotateBy(d)}
          onResetNorth={() => e()?.camera.resetNorth()}
          onHome={() => e()?.camera.home()}
          onCinematic={() => e()?.toggleCinematic()}
        />
      )}

      {ready && !station && !cinematic && (
        <p className="hint">Оберіть станцію — прокладемо маршрут дорогами</p>
      )}
      {cinematic && <p className="hint hint--cine">Cinematic Mode · торкніться карти, щоб зупинити</p>}

      {station && (
        <StationPopup
          key={station.id}
          station={station}
          route={route}
          onClose={() => e()?.deselect()}
          onRetry={() => e()?.retryRoute()}
        />
      )}

      {!ready && !fatal && (
        <div className="overlay" aria-live="polite">
          <span className="spinner spinner--lg" aria-hidden="true" />
          <span className="sr">Завантаження карти</span>
        </div>
      )}
      {fatal && (
        <div className="overlay overlay--error" role="alert">
          <p>{fatal}</p>
          <button type="button" className="btn-primary" onClick={() => location.reload()}>Оновити</button>
        </div>
      )}
    </div>
  );
}

import type { ViewMode } from '../map/CameraController';
import { IconFilm, IconHome, IconMinus, IconPause, IconPlus, IconRotate } from './icons';

interface Props {
  mode: ViewMode;
  bearing: number;
  cinematic: boolean;
  onMode: (m: ViewMode) => void;
  onZoom: (delta: number) => void;
  onRotate: (deg: number) => void;
  onResetNorth: () => void;
  onHome: () => void;
  onCinematic: () => void;
}

/** Плаваючі елементи керування камерою. На мобільному — вертикально справа, на десктопі — внизу по центру. */
export function MapControls(p: Props) {
  return (
    <nav className="controls" aria-label="Керування картою">
      <div className="controls__group controls__seg" role="group" aria-label="Режим карти">
        <button type="button" aria-pressed={p.mode === '2d'} className={p.mode === '2d' ? 'is-on' : ''} onClick={() => p.onMode('2d')}>
          2D
        </button>
        <button type="button" aria-pressed={p.mode === '3d'} className={p.mode === '3d' ? 'is-on' : ''} onClick={() => p.onMode('3d')}>
          3D
        </button>
      </div>

      <div className="controls__group controls__group--extra">
        <button type="button" aria-label="Наблизити" onClick={() => p.onZoom(1)}>
          <IconPlus />
        </button>
        <button type="button" aria-label="Віддалити" onClick={() => p.onZoom(-1)}>
          <IconMinus />
        </button>
      </div>

      <div className="controls__group">
        <button
          type="button"
          className="compass"
          aria-label={`Компас: ${Math.round(((p.bearing % 360) + 360) % 360)}°. Повернути на північ`}
          onClick={p.onResetNorth}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${-p.bearing}deg)` }}>
            <path className="compass__n" d="M12 2.5l3.2 9.5H8.8z" />
            <path className="compass__s" d="M12 21.5l-3.2-9.5h6.4z" />
          </svg>
        </button>
        <button type="button" aria-label="Обернути камеру на 45°" disabled={p.mode === '2d'} onClick={() => p.onRotate(45)}>
          <IconRotate />
        </button>
      </div>

      <div className="controls__group controls__group--extra">
        <button type="button" aria-label="До центру демо-зони" onClick={p.onHome}>
          <IconHome />
        </button>
        <button
          type="button"
          aria-pressed={p.cinematic}
          aria-label={p.cinematic ? 'Зупинити Cinematic Mode' : 'Cinematic Mode'}
          className={p.cinematic ? 'is-on' : ''}
          onClick={p.onCinematic}
        >
          {p.cinematic ? <IconPause /> : <IconFilm />}
        </button>
      </div>
    </nav>
  );
}

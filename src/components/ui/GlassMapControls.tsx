import type { ReactNode } from 'react';
import { LocateFixed, Minus, Play, Plus, RotateCw, Square } from 'lucide-react';
import type { ViewMode } from '@/map/CameraController';
import { cx } from '@/lib/format';
import { LiquidGlass } from './LiquidGlass';

function Group({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <LiquidGlass material="regular" radius={18} role={label ? 'group' : undefined} aria-label={label} className="flex flex-col gap-1 p-1">
      {children}
    </LiquidGlass>
  );
}

function Btn({ children, label, onClick, active, pressed }: { children: ReactNode; label: string; onClick: () => void; active?: boolean; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className={cx(
        'grid size-11 place-items-center rounded-[14px] text-[14px] font-extrabold transition-[background,transform,color] duration-200 active:scale-90',
        active ? 'bg-mint text-on-mint shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_0_18px_rgba(0,245,181,0.35)]' : 'text-ink hover:bg-white/[0.07]',
      )}
    >
      {children}
    </button>
  );
}

/** Керування картою: 2D/3D, масштаб, компас і поворот, геолокація й кінорежим — окремими скляними групами. */
export function GlassMapControls({ mode, bearing, cinematic, onMode, onZoom, onNorth, onRotate, onLocate, onCinematic }: {
  mode: ViewMode;
  bearing: number;
  cinematic: boolean;
  onMode: (m: ViewMode) => void;
  onZoom: (d: number) => void;
  onNorth: () => void;
  onRotate: () => void;
  onLocate: () => void;
  onCinematic: () => void;
}) {
  return (
    <nav aria-label="Керування картою" className="flex flex-col gap-2">
      <Group label="Режим карти">
        <Btn label="2D" pressed={mode === '2d'} active={mode === '2d'} onClick={() => onMode('2d')}>
          <span className={mode === '2d' ? '' : 'text-muted'}>2D</span>
        </Btn>
        <Btn label="3D" pressed={mode === '3d'} active={mode === '3d'} onClick={() => onMode('3d')}>
          <span className={mode === '3d' ? '' : 'text-muted'}>3D</span>
        </Btn>
      </Group>
      <Group>
        <Btn label="Наблизити" onClick={() => onZoom(1)}>
          <Plus size={20} />
        </Btn>
        <Btn label="Віддалити" onClick={() => onZoom(-1)}>
          <Minus size={20} />
        </Btn>
      </Group>
      <Group>
        <Btn label="На північ" onClick={onNorth}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${-bearing}deg)`, transition: 'transform .15s linear' }}>
            <path d="M12 2.5l3.6 9.5H8.4z" fill="var(--c-accent)" />
            <path d="M12 21.5l-3.6-9.5h7.2z" fill="var(--c-text-secondary)" />
          </svg>
        </Btn>
        <Btn label="Повернути камеру на 45°" onClick={onRotate}>
          <RotateCw size={19} />
        </Btn>
      </Group>
      <Group>
        <Btn label="Моє місцезнаходження" onClick={onLocate}>
          <LocateFixed size={19} />
        </Btn>
        <Btn label={cinematic ? 'Зупинити кінорежим' : 'Кінорежим'} pressed={cinematic} onClick={onCinematic}>
          {cinematic ? <Square size={15} fill="currentColor" className="text-mint" /> : <Play size={18} />}
        </Btn>
      </Group>
      <span className="sr">Компас: {Math.round(((bearing % 360) + 360) % 360)}°</span>
    </nav>
  );
}

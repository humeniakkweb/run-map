import { Clapperboard, Compass, LocateFixed, Minus, Plus } from 'lucide-react';
import { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from '@/components/liquid-glass';
import type { ViewMode } from '@/map/CameraController';

/** Плаваючі контролери карти: 2D/3D, масштаб, компас, геолокація, кінорежим — одне тіло скла. */
export function GlassMapControls({ mode, bearing, cinematic, onToggleMode, onZoom, onNorth, onLocate, onCinematic }: {
  mode: ViewMode;
  bearing: number;
  cinematic: boolean;
  onToggleMode: () => void;
  onZoom: (d: number) => void;
  onNorth: () => void;
  onLocate: () => void;
  onCinematic: () => void;
}) {
  return (
    <GlassButtonGroup orientation="vertical" material="clear" tint={0.5} aria-label="Керування картою" className="text-ink">
      <GlassButtonGroupItem aria-label={mode === '3d' ? 'Перемкнути на 2D' : 'Перемкнути на 3D'} onClick={onToggleMode}>
        <span className="num text-[13px] font-bold">{mode === '3d' ? '3D' : '2D'}</span>
      </GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem aria-label="Наблизити" onClick={() => onZoom(1)}>
        <Plus />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem aria-label="Віддалити" onClick={() => onZoom(-1)}>
        <Minus />
      </GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem aria-label="На північ" onClick={onNorth}>
        <Compass style={{ transform: `rotate(${-bearing - 45}deg)`, transition: 'transform .15s linear' }} />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem aria-label="Моє місцезнаходження" onClick={onLocate}>
        <LocateFixed />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem aria-label={cinematic ? 'Зупинити кінорежим' : 'Кінорежим'} aria-pressed={cinematic} onClick={onCinematic}>
        <Clapperboard className={cinematic ? 'text-mint' : undefined} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  );
}

import { create } from 'zustand';
import type { ViewMode } from '@/map/CameraController';

/** Часто змінні параметри камери — окремо від основного стану, щоб не перемальовувати весь UI. */
export const useMapCamera = create<{ bearing: number; mode: ViewMode; cinematic: boolean }>()(() => ({
  bearing: -25,
  mode: '3d',
  cinematic: false,
}));

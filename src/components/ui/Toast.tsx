import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast';

/** Один тостер на застосунок (kit GlassToaster). Виклики — через `notify` з будь-якого місця. */
export function AppToaster() {
  return <GlassToaster side="top" align="center" aria-label="Сповіщення" title="Сповіщення" labels={{ less: 'Згорнути', clear: 'Очистити' }} offset={12} />;
}

export const notify = {
  info: (title: string, description?: string) => toast.info(title, { description }),
  success: (title: string, description?: string) => toast.success(title, { description }),
  warning: (title: string, description?: string) => toast.warning(title, { description }),
  error: (title: string, description?: string) => toast.error(title, { description }),
  undo: (title: string, onUndo: () => void, description?: string) => toast(title, { description, action: { label: 'Повернути', onAction: onUndo } }),
};

import type { ReactNode } from 'react';
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from '@/components/liquid-glass/glass-dialog';

/** Підтвердження незворотної дії (kit GlassDialog, alert). Головна дія — м'ятна, а не системна синя. */
export function GlassConfirm({ open, onOpenChange, title, description, cancelLabel = 'Скасувати', confirmLabel, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  cancelLabel?: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <GlassDialog alert open={open} onOpenChange={(o: boolean) => onOpenChange(o)}>
      <GlassDialogContent>
        <GlassDialogTitle>{title}</GlassDialogTitle>
        {description && <GlassDialogDescription>{description}</GlassDialogDescription>}
        <GlassDialogFooter>
          <GlassDialogClose>{cancelLabel}</GlassDialogClose>
          <GlassDialogClose className="bg-mint! font-bold text-on-mint!" onClick={onConfirm}>
            {confirmLabel}
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}

/** Модальне вікно зі списком/формою. Довгий вміст гортається в дочірньому блоці, не в панелі. */
export function GlassModal({ open, onOpenChange, title, description, children, footer }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <GlassDialog open={open} onOpenChange={(o: boolean) => onOpenChange(o)}>
      <GlassDialogContent>
        <GlassDialogTitle>{title}</GlassDialogTitle>
        {description && <GlassDialogDescription>{description}</GlassDialogDescription>}
        <div className="scroll-y -mx-1 max-h-[52vh] min-h-0 px-1">{children}</div>
        <GlassDialogFooter>{footer ?? <GlassDialogClose>Закрити</GlassDialogClose>}</GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}

export { GlassDialogClose };

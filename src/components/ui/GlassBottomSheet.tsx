import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { spring } from '@/theme/tokens';
import { LiquidGlass } from './LiquidGlass';

/**
 * Плаваюча шторка над картою. Тягнеться: вгору — розгорнути (onExpand), вниз — закрити.
 * Матеріал Regular: карта просвічує, текст лишається читабельним.
 */
export function GlassBottomSheet({ open, onClose, onExpand, children, label, bottomOffset = 'calc(var(--tabbar-h) + 18px + var(--safe-b))' }: {
  open: boolean;
  onClose: () => void;
  onExpand?: () => void;
  children: ReactNode;
  label: string;
  bottomOffset?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const end = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 600) onClose();
    else if (onExpand && (info.offset.y < -60 || info.velocity.y < -600)) onExpand();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          key="sheet"
          role="dialog"
          aria-label={label}
          className="absolute inset-x-0 z-30 mx-auto w-full max-w-[420px] px-3"
          style={{ bottom: bottomOffset }}
          initial={{ y: 80, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 90, opacity: 0, scale: 0.97 }}
          transition={spring.sheet}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.18, bottom: 0.6 }}
          onDragEnd={end}
        >
          <LiquidGlass material="regular" radius={30} className="px-4 pt-2.5 pb-4">
            <button type="button" onClick={onExpand} aria-label="Розгорнути" className="mx-auto mb-2 block h-5 w-16">
              <span className="mx-auto block h-1 w-10 rounded-full bg-white/25" />
            </button>
            {children}
          </LiquidGlass>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

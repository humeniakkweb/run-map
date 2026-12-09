import type { ReactNode } from 'react';
import { GlassTabs } from '@/components/liquid-glass';

/** Сегментований перемикач з лінзою, що «перетікає» (kit GlassTabs) у палітрі PLUGO. */
export function GlassSegmentedControl<T extends string>({ value, onChange, options, label, size = 'md', className }: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: ReactNode }[];
  label: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  return (
    <GlassTabs
      aria-label={label}
      value={value}
      onValueChange={onChange}
      options={options}
      size={size}
      highlightClassName="bg-white/[0.16] dark:bg-white/[0.16]"
      className={className}
    />
  );
}

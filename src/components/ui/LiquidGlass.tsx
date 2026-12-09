import { useEffect, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { cx } from '@/lib/format';

export type GlassMaterial = 'clear' | 'regular' | 'tinted';

export interface LiquidGlassProps extends HTMLAttributes<HTMLDivElement> {
  /** clear — максимум прозорості над картою; regular — баланс; tinted — м'ятний акцент */
  material?: GlassMaterial;
  /** радіус кутів, px */
  radius?: number;
  /** liquid morphing при натисканні */
  press?: boolean;
  children?: ReactNode;
}

/**
 * Матеріал Liquid Glass для плаваючих панелей (шторка, капсули, таб-бар).
 * Кнопки, вкладки, пошук і перемикачі — з Liquid Glass UI kit (src/components/liquid-glass).
 * Відблиск (specular) стежить за вказівником: --hx / --hy.
 */
export function LiquidGlass({ material = 'regular', radius, press, className, style, onPointerMove, onPointerLeave, children, ...rest }: LiquidGlassProps) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--hx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el.style.setProperty('--hy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    onPointerMove?.(e);
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty('--hx');
    e.currentTarget.style.removeProperty('--hy');
    onPointerLeave?.(e);
  };
  const st = { ...style, ...(radius != null ? { '--lg-radius': `${radius}px` } : null) } as CSSProperties;
  return (
    <div className={cx('lg', `lg--${material}`, press && 'lg-press', className)} style={st} onPointerMove={move} onPointerLeave={leave} {...rest}>
      {children}
    </div>
  );
}

const XMAP = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="g"><stop offset="0" stop-color="#ff0000"/><stop offset=".16" stop-color="#800000"/><stop offset=".84" stop-color="#800000"/><stop offset="1" stop-color="#000000"/></linearGradient><rect width="100" height="100" fill="url(#g)"/></svg>',
)}`;
const YMAP = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00ff00"/><stop offset=".22" stop-color="#008000"/><stop offset=".78" stop-color="#008000"/><stop offset="1" stop-color="#000000"/></linearGradient><rect width="100" height="100" fill="url(#g)"/></svg>',
)}`;

function Refract({ id, scale }: { id: string; scale: number }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feImage href={XMAP} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="dx" />
      <feImage href={YMAP} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="dy" />
      <feComposite in="dx" in2="dy" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
}

/**
 * SVG-фільтри заломлення країв (feDisplacementMap). Працюють у backdrop-filter лише в Chromium,
 * тому вмикаються класом .lg-refract на <html> тільки там; деінде — розмиття без заломлення.
 */
export function GlassFilters() {
  useEffect(() => {
    const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands ?? [];
    const chromium = brands.some((b) => /Chromium/i.test(b.brand));
    document.documentElement.classList.toggle('lg-refract', chromium);
  }, []);
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }}>
      <defs>
        <Refract id="lg-refract" scale={18} />
        <Refract id="lg-refract-strong" scale={34} />
      </defs>
    </svg>
  );
}

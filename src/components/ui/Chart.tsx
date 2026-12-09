import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

export interface ChartPoint {
  label: string;
  value: number;
}

/**
 * Тонкий інтерактивний графік: стовпчики або лінія. Натискання/наведення показує значення.
 * Розміри — у реальних пікселях контейнера (ResizeObserver).
 */
export function Chart({ data, kind = 'bar', format, height = 160, ariaLabel }: { data: ChartPoint[]; kind?: 'bar' | 'line'; format: (v: number) => string; height?: number; ariaLabel: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [active, setActive] = useState<number>(data.length - 1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setActive(data.length - 1), [data.length]);

  const padT = 28;
  const padB = 22;
  const h = height;
  const max = Math.max(1, ...data.map((d) => d.value)) * 1.1;
  const step = w / Math.max(1, data.length);
  const y = (v: number) => padT + (h - padT - padB) * (1 - v / max);
  const sel = data[active];
  const pts = data.map((d, i) => [step * i + step / 2, y(d.value)] as const);
  const line = pts.map(([x, yy], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${yy.toFixed(1)}`).join(' ');

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: h }}>
      <svg width={w} height={h} role="img" aria-label={ariaLabel} className="block overflow-visible">
        {[0.33, 0.66, 1].map((t) => (
          <line key={t} x1={0} x2={w} y1={y(max * t / 1.1)} y2={y(max * t / 1.1)} stroke="rgba(255,255,255,0.05)" />
        ))}
        {kind === 'bar' &&
          data.map((d, i) => {
            const bw = Math.min(22, step * 0.46);
            const x = step * i + (step - bw) / 2;
            const top = y(d.value);
            return (
              <motion.rect
                key={d.label}
                x={x}
                width={bw}
                rx={bw / 2.4}
                initial={{ y: h - padB, height: 0 }}
                animate={{ y: top, height: Math.max(2, h - padB - top) }}
                transition={{ type: 'spring', stiffness: 140, damping: 20, delay: i * 0.03 }}
                fill={i === active ? '#00F5B5' : 'rgba(196,255,235,0.18)'}
              />
            );
          })}
        {kind === 'line' && (
          <>
            <motion.path d={line} fill="none" stroke="#00F5B5" strokeWidth={1.8} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: 'easeOut' }} />
            {pts.map(([x, yy], i) => (
              <circle key={i} cx={x} cy={yy} r={i === active ? 4.5 : 2} fill={i === active ? '#C4FFEB' : '#00B88A'} />
            ))}
          </>
        )}
        {sel && (
          <line x1={pts[active][0]} x2={pts[active][0]} y1={padT - 6} y2={h - padB} stroke="rgba(196,255,235,0.25)" strokeDasharray="2 3" />
        )}
        {data.map((d, i) => (
          <text key={d.label} x={step * i + step / 2} y={h - 5} textAnchor="middle" fontSize="10.5" fill={i === active ? '#F2F4F3' : '#5E6664'} fontFamily="Manrope">
            {d.label}
          </text>
        ))}
      </svg>
      {sel && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-white/[0.08] px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap text-ink" style={{ left: Math.min(w - 40, Math.max(40, pts[active][0])) }}>
          <span className="num">{format(sel.value)}</span>
        </div>
      )}
      <div className="absolute inset-0 flex">
        {data.map((d, i) => (
          <button key={d.label} type="button" className="h-full flex-1" aria-label={`${d.label}: ${format(d.value)}`} onPointerEnter={() => setActive(i)} onClick={() => setActive(i)} />
        ))}
      </div>
    </div>
  );
}

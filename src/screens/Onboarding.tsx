import { useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ArrowRight, Zap } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { CarSide } from '@/components/ui/CarVisual';
import { LiquidGlass } from '@/components/ui/LiquidGlass';
import { StationVisual } from '@/components/ui/cards';
import { PrimaryButton } from '@/components/ui/primitives';
import { cx } from '@/lib/format';
import { useApp } from '@/state/store';

export function Splash() {
  return (
    <motion.div className="absolute inset-0 z-[100] grid place-items-center bg-bg" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.6 }}>
      <div className="flex flex-col items-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16 }} className="relative grid size-24 place-items-center">
          <div className="breathe absolute inset-0 rounded-[30px] bg-mint/40 blur-2xl" />
          <div className="relative grid size-20 place-items-center rounded-[26px] bg-mint text-on-mint shadow-[inset_0_2px_0_rgba(255,255,255,0.5)]">
            <Zap size={40} fill="currentColor" />
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6 text-[30px] font-extrabold tracking-[0.3em] text-ink">
          PLUGO
        </motion.div>
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.4, duration: 1.1, ease: 'easeInOut' }} className="mt-5 h-[2px] w-28 origin-left rounded-full bg-gradient-to-r from-transparent via-mint to-transparent" />
      </div>
    </motion.div>
  );
}

const SLIDES = [
  { title: 'Find your next charge', text: 'Зарядні станції на 3D-карті Києва: фільтри, сумісність з вашим авто й маршрути реальними дорогами.' },
  { title: 'Reserve your power', text: 'Бронюйте порт на зручний час — він чекатиме на вас. Без черг і несподіванок.' },
  { title: 'Drive without limits', text: 'Заряджайте, стежте за потужністю й вартістю наживо та тримайте історію під рукою.' },
];

function Visual({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="relative h-full w-full">
        <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
          {Array.from({ length: 9 }, (_, k) => (
            <path key={k} d={`M${-40 + k * 60} 300 L${120 + k * 22} 60`} stroke="rgba(255,255,255,0.06)" />
          ))}
          {Array.from({ length: 6 }, (_, k) => (
            <path key={`h${k}`} d={`M0 ${90 + k * 38} H400`} stroke="rgba(255,255,255,0.05)" />
          ))}
          <path d="M60 280 C120 220 160 210 210 160 S300 90 330 70" stroke="#00F5B5" strokeWidth="3" fill="none" />
          <path d="M60 280 C120 220 160 210 210 160 S300 90 330 70" stroke="#00F5B5" strokeWidth="14" opacity="0.25" fill="none" style={{ filter: 'blur(6px)' }} />
          {[
            [330, 70],
            [140, 120],
            [250, 200],
          ].map(([x, y], k) => (
            <g key={k}>
              <circle cx={x} cy={y} r="16" fill="#00F5B5" opacity="0.15" />
              <circle cx={x} cy={y} r="6" fill={k === 0 ? '#C4FFEB' : '#00F5B5'} />
            </g>
          ))}
        </svg>
        <CarSide paint="#D9DEE0" trails className="absolute bottom-0 left-1/2 w-[92%] -translate-x-1/2" />
      </div>
    );
  if (i === 1)
    return (
      <div className="relative h-full w-full">
        <StationVisual concept="hub" label={false} className="absolute inset-0 rounded-[36px]" />
        <div className="absolute inset-x-6 bottom-6">
          <LiquidGlass material="regular" radius={24} className="flex items-center justify-between p-4">
            <div>
              <div className="text-[12px] text-muted">Порт A1 · CCS2 · 240 кВт</div>
              <div className="text-[18px] font-bold text-ink">Сьогодні, 18:30</div>
            </div>
            <span className="rounded-full bg-mint px-3 py-1.5 text-[12px] font-extrabold text-on-mint">Заброньовано</span>
          </LiquidGlass>
        </div>
      </div>
    );
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#00F5B5" stopOpacity="0" />
            <stop offset="1" stopColor="#00F5B5" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path d="M170 60 L40 300 M230 60 L360 300" stroke="url(#road)" strokeWidth="2" />
        {Array.from({ length: 6 }, (_, k) => (
          <rect key={k} x={197} y={80 + k * 38} width="6" height={10 + k * 4} fill="#C4FFEB" opacity={0.15 + k * 0.12} />
        ))}
      </svg>
      <CarSide paint="#2B3A3A" trails className="absolute bottom-2 left-1/2 w-[96%] -translate-x-1/2" />
    </div>
  );
}

export function Onboarding() {
  const complete = useApp((s) => s.completeOnboarding);
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const next = () => (last ? complete() : setI(i + 1));
  const drag = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 && !last) setI(i + 1);
    if (info.offset.x > 60 && i > 0) setI(i - 1);
  };
  return (
    <motion.div className="absolute inset-0 z-[90] flex flex-col bg-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.5 }}>
      <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_30%,rgba(0,245,181,0.12),transparent_70%)]" aria-hidden />
      <div className="relative flex items-center justify-between px-5 pt-[calc(14px+var(--safe-t))]">
        <div className="flex items-center gap-2 text-[15px] font-extrabold tracking-[0.25em] text-ink">
          <span className="grid size-8 place-items-center rounded-xl bg-mint text-on-mint">
            <Zap size={16} fill="currentColor" />
          </span>
          PLUGO
        </div>
        <GlassButton size="md" onClick={complete}>
          Пропустити
        </GlassButton>
      </div>
      <motion.div className="relative mx-auto mt-4 aspect-[4/3] w-full max-w-[440px] flex-shrink-0 px-5" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} onDragEnd={drag}>
        <AnimatePresence mode="wait">
          <motion.div key={i} className="h-full w-full" initial={{ opacity: 0, x: 40, filter: 'blur(8px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -40, filter: 'blur(8px)' }} transition={{ duration: 0.45 }}>
            <Visual i={i} />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div className="relative mx-auto flex w-full max-w-[440px] flex-1 flex-col px-6 pt-6 pb-[calc(20px+var(--safe-b))]">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
            <h1 className="text-[40px] leading-[1.02] font-extrabold tracking-tight text-ink">{SLIDES[i].title}</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">{SLIDES[i].text}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-auto flex items-center justify-between pt-6">
          <div className="flex gap-2" role="tablist" aria-label="Слайди">
            {SLIDES.map((s, k) => (
              <button key={s.title} type="button" role="tab" aria-selected={k === i} aria-label={`Слайд ${k + 1}`} onClick={() => setI(k)} className={cx('h-2 rounded-full transition-all', k === i ? 'w-7 bg-mint' : 'w-2 bg-white/20')} />
            ))}
          </div>
          <PrimaryButton onClick={next} icon={<ArrowRight />}>
            {last ? 'Почати' : 'Далі'}
          </PrimaryButton>
        </div>
      </div>
    </motion.div>
  );
}

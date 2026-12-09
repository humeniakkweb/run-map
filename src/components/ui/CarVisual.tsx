import { useId } from 'react';

/**
 * Концептуальна візуалізація електромобіля (власна векторна ілюстрація, не модель конкретного бренду).
 * `paint` — колір кузова; `glow` — м'ятне підсвічування та світлові шлейфи.
 */
export function CarSide({ paint = '#C9D1D3', glow = true, trails = false, className }: { paint?: string; glow?: boolean; trails?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 360 140" className={className} role="img" aria-label="Візуалізація електромобіля">
      <defs>
        <linearGradient id={`body${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={paint} stopOpacity="0.95" />
          <stop offset="0.55" stopColor={paint} stopOpacity="0.55" />
          <stop offset="1" stopColor="#0b0d0d" />
        </linearGradient>
        <linearGradient id={`glass${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a3433" />
          <stop offset="1" stopColor="#070909" />
        </linearGradient>
        <linearGradient id={`trail${id}`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#00F5B5" stopOpacity="0.8" />
          <stop offset="1" stopColor="#00F5B5" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`floor${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#00F5B5" stopOpacity="0.35" />
          <stop offset="1" stopColor="#00F5B5" stopOpacity="0" />
        </radialGradient>
        <filter id={`blur${id}`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {glow && <ellipse cx="182" cy="122" rx="170" ry="12" fill={`url(#floor${id})`} />}
      {trails && (
        <g opacity="0.9">
          <path d="M0 74 H70" stroke={`url(#trail${id})`} strokeWidth="2" strokeLinecap="round" />
          <path d="M0 88 H40" stroke={`url(#trail${id})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
          <path d="M8 60 H86" stroke={`url(#trail${id})`} strokeWidth="1" strokeLinecap="round" opacity="0.5" />
        </g>
      )}
      {/* кузов */}
      <path d="M22 98 C22 84 36 76 62 72 L112 63 C136 43 168 33 206 33 C242 33 268 43 292 61 L322 67 C338 70 348 79 348 91 L348 99 Q348 106 341 106 L24 106 Q18 106 18 100 Z" fill={`url(#body${id})`} />
      {/* лінія плеча — specular */}
      <path d="M64 78 C120 70 230 66 330 74" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
      {/* скління */}
      <path d="M120 64 C142 47 170 39 204 39 C234 39 256 47 276 61 L270 66 L124 66 Z" fill={`url(#glass${id})`} stroke="#ffffff" strokeOpacity="0.18" />
      <path d="M196 39 L192 66" stroke="#0b0d0d" strokeWidth="3" />
      {/* світлова смуга спереду й ззаду */}
      <path d="M322 71 L344 80" stroke="#00F5B5" strokeWidth="3" strokeLinecap="round" />
      {glow && <path d="M322 71 L344 80" stroke="#00F5B5" strokeWidth="8" strokeLinecap="round" opacity="0.5" filter={`url(#blur${id})`} />}
      <path d="M22 84 L38 80" stroke="#C4FFEB" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      {/* колеса */}
      {[94, 284].map((x) => (
        <g key={x}>
          <circle cx={x} cy="104" r="24" fill="#070808" />
          <circle cx={x} cy="104" r="20" fill="#101313" stroke="#2b3232" strokeWidth="2" />
          <circle cx={x} cy="104" r="12" fill="none" stroke="#4a5555" strokeWidth="1.5" />
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} d={`M${x} 104 L${x + 12 * Math.cos((a * Math.PI) / 180)} ${104 + 12 * Math.sin((a * Math.PI) / 180)}`} stroke="#3b4545" strokeWidth="2.5" />
          ))}
          <circle cx={x} cy="104" r="3" fill="#C4FFEB" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

/** Вигляд згори для екрана заряджання: батарея заповнюється за `soc`, енергія тече від порту. */
export function CarTop({ soc, charging, paint = '#C9D1D3', className }: { soc: number; charging: boolean; paint?: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const packTop = 92;
  const packH = 150;
  const fillH = Math.max(0, Math.min(1, soc)) * packH;
  return (
    <svg viewBox="0 0 200 340" className={className} role="img" aria-label={`Автомобіль, заряд ${Math.round(soc * 100)}%`}>
      <defs>
        <linearGradient id={`tb${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0b0d0d" />
          <stop offset="0.5" stopColor={paint} stopOpacity="0.5" />
          <stop offset="1" stopColor="#0b0d0d" />
        </linearGradient>
        <linearGradient id={`cell${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#00B88A" />
          <stop offset="1" stopColor="#00F5B5" />
        </linearGradient>
        <clipPath id={`pack${id}`}>
          <rect x="62" y={packTop} width="76" height={packH} rx="14" />
        </clipPath>
        <filter id={`gl${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {/* кузов */}
      <path d="M100 14 C136 14 158 30 162 64 L166 270 C166 304 146 326 100 326 C54 326 34 304 34 270 L38 64 C42 30 64 14 100 14 Z" fill={`url(#tb${id})`} stroke="#ffffff" strokeOpacity="0.12" />
      <path d="M58 78 C70 64 130 64 142 78 L146 112 L54 112 Z" fill="#0a0c0c" stroke="#ffffff" strokeOpacity="0.1" />
      <path d="M56 236 L144 236 L138 268 C126 276 74 276 62 268 Z" fill="#0a0c0c" stroke="#ffffff" strokeOpacity="0.1" />
      {/* батарея */}
      <rect x="62" y={packTop} width="76" height={packH} rx="14" fill="#060707" stroke="#00F5B5" strokeOpacity="0.25" />
      <g clipPath={`url(#pack${id})`}>
        <rect x="62" y={packTop + packH - fillH} width="76" height={fillH} fill={`url(#cell${id})`} opacity="0.85" style={{ transition: 'y .8s ease, height .8s ease' }} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M62 ${packTop + 15 * (i + 1)} H138`} stroke="#050505" strokeWidth="2" />
        ))}
        <path d={`M100 ${packTop} V${packTop + packH}`} stroke="#050505" strokeWidth="2" />
      </g>
      {charging && <rect x="62" y={packTop + packH - fillH} width="76" height="10" fill="#C4FFEB" opacity="0.7" filter={`url(#gl${id})`} className="breathe" />}
      {/* порт і кабель */}
      <circle cx="36" cy="252" r="5" fill={charging ? '#00F5B5' : '#2b3232'} />
      {charging && (
        <>
          <path d="M36 252 C10 252 6 290 0 330" stroke="#00F5B5" strokeWidth="3" fill="none" opacity="0.35" />
          <path d="M36 252 C10 252 6 290 0 330" stroke="#C4FFEB" strokeWidth="2" fill="none" className="energy-flow" />
          <path d={`M36 252 C50 252 56 240 62 ${packTop + packH - 8}`} stroke="#C4FFEB" strokeWidth="1.5" fill="none" className="energy-flow" opacity="0.8" />
        </>
      )}
      {/* фари */}
      <path d="M64 24 C80 18 120 18 136 24" stroke="#C4FFEB" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
      <path d="M60 318 C80 324 120 324 140 318" stroke="#00F5B5" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
      {/* колеса */}
      {[
        [30, 70],
        [170, 70],
        [30, 262],
        [170, 262],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 7} y={y - 22} width="14" height="44" rx="5" fill="#050606" stroke="#2b3232" />
      ))}
    </svg>
  );
}

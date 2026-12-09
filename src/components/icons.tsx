/** Лінійні іконки (stroke) — одна стилістика для всього UI. */
type P = { size?: number };
const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconPlus = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconMinus = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 12h14" /></svg>
);
export const IconRotate = ({ size }: P) => (
  <svg {...base(size)}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
);
export const IconHome = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" /><path d="M12 1v3M12 20v3M1 12h3M20 12h3" /></svg>
);
export const IconFilm = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 4l14 8-14 8z" /></svg>
);
export const IconPause = ({ size }: P) => (
  <svg {...base(size)}><path d="M8 5v14M16 5v14" /></svg>
);
export const IconClose = ({ size }: P) => (
  <svg {...base(size)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const IconBolt = ({ size }: P) => (
  <svg {...base(size)}><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
);
export const IconAlert = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18h.01" /></svg>
);
export const IconArrow = ({ size }: P) => (
  <svg {...base(size)}><path d="M7 17L17 7M9 7h8v8" /></svg>
);

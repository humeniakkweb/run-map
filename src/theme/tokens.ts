/**
 * PLUGO design tokens — Neon Mint · Liquid Glass (Stage 02).
 * Єдине джерело кольорів: їх читають і стиль карти (MapLibre), і UI (через CSS-змінні,
 * які applyCssTokens() записує в :root). У CSS немає жодного «сирого» кольору акценту.
 */
export const color = {
  // бренд
  accent: '#00F5B5', //       Primary Accent
  accentSecondary: '#00B88A', // Secondary Accent
  routeCore: '#C4FFEB', //    Route Core / Highlight
  highlight: '#C4FFEB',
  glow: '#00F5B5', //         Glow
  onAccent: '#00261C', //     текст на акцентних кнопках

  // поверхні карти
  background: '#050505',
  buildingWall: '#101112',
  buildingRoof: '#191B1C',
  /**
   * Те, що реально йде в fill-extrusion. MapLibre додає до будівель ambient і направлене
   * світло (≈ +0.03–0.05 яскравості), тож без компенсації #101112 на екрані виходить сірим.
   * Ці значення дають на екрані майже чорний матовий графіт, близький до токенів вище.
   */
  buildingWallRender: '#08090A',
  buildingRoofRender: '#0F1112',
  road: '#202324',
  roadMinor: '#17191A',
  roadPath: '#121314',
  water: '#080D10',
  park: '#070A09',
  mapLabel: '#4A5053',
  mapLabelMajor: '#6B7275',
  mapLabelWater: '#2E4A52',

  // поверхні UI
  surface: '#111313',
  surfaceRaised: '#171A1A',
  surfaceSunken: '#0B0C0C',

  // текст
  textPrimary: '#F2F4F3',
  textSecondary: '#929B98',
  textTertiary: '#5E6664',

  // UI
  glass: 'rgba(12, 13, 14, 0.74)',
  glassStrong: 'rgba(12, 13, 14, 0.88)',
  line: 'rgba(255, 255, 255, 0.08)',

  // статуси станцій (не акцент — окрема семантика)
  statusAvailable: '#00F5B5',
  statusLimited: '#FFCC66',
  statusBusy: '#FF5252',
  statusOffline: '#4C5255',
  warning: '#FFCC66',
  error: '#FF5252',
} as const;

/**
 * Environmental Glow: колір фасаду за інтенсивністю світла 0..1 — від графіту стіни
 * до приглушеної м'яти (ніколи не чистий акцент, щоб будівля не ставала «зеленою»).
 */
export const facadeGlowRamp: [number, string][] = [
  [0, color.buildingWallRender],
  [0.2, '#0F1B18'],
  [0.45, '#0E2C25'],
  [0.7, '#0C4537'],
  [1, '#0A5E49'],
];

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/** Записує токени в CSS-змінні: --c-accent, --c-text-primary, … */
export function applyCssTokens(root: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(color)) root.style.setProperty(`--c-${kebab(k)}`, v);
}

/** Типографіка: Manrope — інтерфейс, Space Grotesk — цифрові показники. */
export const font = {
  sans: "'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif",
  numeric: "'Space Grotesk', 'Manrope', ui-monospace, sans-serif",
} as const;

/** Liquid Glass матеріали — параметри для CSS (див. styles.css, .lg--*). */
export const glass = {
  clear: { tint: 'rgba(17, 19, 19, 0.22)', blur: 8, saturate: 1.9 },
  regular: { tint: 'rgba(17, 19, 19, 0.6)', blur: 22, saturate: 1.6 },
  tinted: { tint: 'rgba(0, 245, 181, 0.16)', blur: 16, saturate: 1.8 },
} as const;

/** Пружини для Motion — одна «фізика» на весь застосунок. */
export const spring = {
  soft: { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 },
  snappy: { type: 'spring', stiffness: 420, damping: 34 },
  sheet: { type: 'spring', stiffness: 320, damping: 36, mass: 1 },
} as const;

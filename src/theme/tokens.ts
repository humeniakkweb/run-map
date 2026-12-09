/**
 * PLUGO design tokens — Neon Mint.
 * Єдине джерело кольорів: їх читають і стиль карти (MapLibre), і UI (через CSS-змінні,
 * які applyCssTokens() записує в :root). У CSS немає жодного «сирого» кольору акценту.
 */
export const color = {
  // бренд
  accent: '#00F5B5', //       Primary Accent
  accentSecondary: '#00B88A', // Secondary Accent
  routeCore: '#C4FFEB', //    Route Core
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

  // текст
  textPrimary: '#F5F5F5',
  textSecondary: '#777D80',

  // UI
  glass: 'rgba(12, 13, 14, 0.74)',
  glassStrong: 'rgba(12, 13, 14, 0.88)',
  line: 'rgba(255, 255, 255, 0.08)',

  // статуси станцій (не акцент — окрема семантика)
  statusAvailable: '#00F5B5',
  statusLimited: '#E8C66A',
  statusBusy: '#FF6B6B',
  statusOffline: '#4C5255',
  warning: '#E8C66A',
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

export const ITEM_COLORS = [
  "oklch(0.7 0.18 250)",   // vivid blue
  "oklch(0.72 0.16 160)",  // emerald
  "oklch(0.78 0.18 80)",   // amber
  "oklch(0.68 0.19 310)",  // purple
  "oklch(0.72 0.2 25)",    // coral
  "oklch(0.75 0.14 200)",  // cyan
  "oklch(0.7 0.2 350)",    // rose
  "oklch(0.76 0.16 120)",  // lime
  "oklch(0.65 0.18 280)",  // indigo
  "oklch(0.74 0.17 55)",   // orange
  "oklch(0.68 0.15 230)",  // steel blue
  "oklch(0.73 0.18 140)",  // teal
];

export function buildColorMap(rankedNames: string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (let i = 0; i < rankedNames.length; i++) {
    map.set(rankedNames[i], ITEM_COLORS[i % ITEM_COLORS.length]);
  }
  return map;
}

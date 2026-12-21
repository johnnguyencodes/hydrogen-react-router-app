// Masonry preset names -> Tailwind grid classes for post `masonry` blocks.
//
// Shopify stores only the preset name (see MASONRY_PRESETS in the metafield
// editor's schema/definitions.ts, which this mirrors). Tailwind only generates
// classes it finds as literal strings in source, so every class string must be
// written out in full here, never built from parts.
//
// Short codes (column span / breakpoint span / start offset) in comments are
// the legacy codes from the old imageData20250822.ts layout.

export const MASONRY_PRESETS = {
  // 12
  full: 'col-span-12',
  // 12/sm6
  half: 'col-span-12 sm:col-span-6',
  // 12/md4
  third: 'col-span-12 md:col-span-4',
  // 12/md8
  'two-thirds': 'col-span-12 md:col-span-8',
  // 12/lg6@4
  'center-half': 'col-span-12 lg:col-span-6 lg:col-start-4',
  // 12/md8@3
  'center-two-thirds': 'col-span-12 md:col-span-8 md:col-start-3',
  // 6/md4
  'small-third': 'col-span-6 md:col-span-4',
  // 6/md3
  'small-quarter': 'col-span-6 md:col-span-3',
} as const;

export type MasonryPreset = keyof typeof MASONRY_PRESETS;

export function isMasonryPreset(value: unknown): value is MasonryPreset {
  return typeof value === 'string' && Object.hasOwn(MASONRY_PRESETS, value);
}

/** Class string for a preset name; unknown names fall back to `full`. */
export function getMasonryPresetClass(preset: unknown): string {
  return isMasonryPreset(preset)
    ? MASONRY_PRESETS[preset]
    : MASONRY_PRESETS.full;
}

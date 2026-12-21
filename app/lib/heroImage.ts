/**
 * Hero banner images: Shopify CDN renditions, so a phone downloads a few
 * hundred pixels of width instead of the 4096 px original.
 */
export const HERO_WIDTHS = [640, 960, 1280, 1600, 2000, 2560];

/** The banner spans the window (it is cropped to the column only above 1560px). */
export const HERO_SIZES = '100vw';

export function shopifyWidthUrl(url: string, width: number): string {
  const u = new URL(url);
  u.searchParams.set('width', String(width));
  return u.href;
}

export function heroSrcSet(url: string, widths = HERO_WIDTHS): string {
  return widths.map((w) => `${shopifyWidthUrl(url, w)} ${w}w`).join(', ');
}

/** A `links()` entry that preloads the first hero image so the browser finds it in the HTML. */
export function heroPreloadLink(url: string) {
  return {
    rel: 'preload',
    as: 'image',
    href: shopifyWidthUrl(url, 1280),
    imageSrcSet: heroSrcSet(url),
    imageSizes: HERO_SIZES,
    fetchPriority: 'high',
  } as const;
}

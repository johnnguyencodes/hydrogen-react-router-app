import {humanizeHandle} from './photoMetaDataAttributes';

type AltMeta = Pick<
  PhotographyImageWithMetadata['meta'],
  'date' | 'cameraBody' | 'cameraBodyDisplayName'
>;

/**
 * The alt text for a photo. John writes a real alt per photo (the photo
 * metaobject's `alt` field, or the file's alt text in Shopify); that wins.
 * A photo with none gets a description built from where it appears: the
 * `context` title ("<context> photo"), else the camera body and date, else a
 * plain "Photograph". Never empty, and never a generic placeholder.
 */
export function photoAlt(
  alt: string | null | undefined,
  meta?: Partial<AltMeta>,
  context?: string,
): string {
  const real = alt?.trim();
  if (real) return real;
  const title = context?.trim();
  if (title) return `${title} photo`;
  const camera =
    meta?.cameraBodyDisplayName ||
    (meta?.cameraBody && meta.cameraBody !== 'unknown'
      ? humanizeHandle(meta.cameraBody)
      : '');
  const date = meta?.date && meta.date !== 'unknown' ? meta.date : '';
  if (camera && date) return `Photo taken with ${camera} on ${date}`;
  if (camera) return `Photo taken with ${camera}`;
  if (date) return `Photo taken on ${date}`;
  return 'Photograph';
}

/** True when `photoAlt` had to build the text (no real alt was written). */
export function usesAltFallback(alt: string | null | undefined): boolean {
  return !alt?.trim();
}

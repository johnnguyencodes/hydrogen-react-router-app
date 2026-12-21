import type {GearEntry, GearType} from '~/lib/gear';

const FIELD_BY_GEAR_TYPE: Record<
  GearType,
  keyof PhotographyImageWithMetadata['meta']
> = {
  camerabody: 'cameraBody',
  lens: 'lens',
  filmstock: 'filmStockBrand',
  filmformat: 'filmFormat',
};

type GearLike = Pick<GearEntry, 'type' | 'handle' | 'mainPhoto'>;

/** True when the gear has no main photo and no photo references its handle. */
export function isBlankGear(
  entry: GearLike,
  photos: PhotographyImageWithMetadata[],
): boolean {
  if (entry.mainPhoto) return false;
  const field = FIELD_BY_GEAR_TYPE[entry.type];
  return !photos.some((photo) => photo.meta[field] === entry.handle);
}

/** Drops blank gear entries, keeping the input order. */
export function filterVisibleGear<T extends GearLike>(
  entries: T[],
  photos: PhotographyImageWithMetadata[],
): T[] {
  return entries.filter((entry) => !isBlankGear(entry, photos));
}

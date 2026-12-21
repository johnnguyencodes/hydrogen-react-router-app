export type FieldValue = {value: string | null} | null | undefined;

export type PlantPhotoNode =
  | {
      __typename?: string;
      alt?: FieldValue;
      date?: FieldValue;
      imageUrl?: FieldValue;
      imageWidth?: FieldValue;
      imageHeight?: FieldValue;
      image?: {
        reference?: {
          __typename?: string;
          image?: {
            url: string;
            width?: number | null;
            height?: number | null;
            altText?: string | null;
          } | null;
        } | null;
      } | null;
    }
  | null
  | undefined;

export type PlantPhoto = {
  url: string;
  width: number | null;
  height: number | null;
  alt: string;
  date: string;
};

export type JournalEntryNode =
  | {
      __typename?: string;
      id?: string;
      date?: FieldValue;
      title?: FieldValue;
      bodyHtml?: FieldValue;
      sortKey?: FieldValue;
      photos?: {references?: {nodes?: PlantPhotoNode[] | null} | null} | null;
    }
  | null
  | undefined;

export type PlantJournalEntry = {
  id: string;
  date: string;
  title: string;
  bodyHtml: string;
  sortKey: string;
  photos: PlantPhoto[];
};

function parseDimension(field: FieldValue): number | null {
  const value = field?.value;
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function toPlantPhoto(node: PlantPhotoNode): PlantPhoto | null {
  const mediaImage = node?.image?.reference?.image;
  const mediaUrl = mediaImage?.url;
  const url = mediaUrl ?? node?.imageUrl?.value;
  if (!url) return null;

  const rawDate = node?.date?.value ?? '';
  const date = rawDate.length > 10 ? rawDate.slice(0, 10) : rawDate;

  const width = mediaUrl
    ? (mediaImage?.width ?? null)
    : parseDimension(node?.imageWidth);
  const height = mediaUrl
    ? (mediaImage?.height ?? null)
    : parseDimension(node?.imageHeight);

  const alt = node?.alt?.value || mediaImage?.altText || '';

  return {url, width, height, alt, date};
}

export function toPlantPhotos(
  nodes: PlantPhotoNode[] | null | undefined,
): PlantPhoto[] {
  const photos: PlantPhoto[] = [];
  for (const node of nodes ?? []) {
    const photo = toPlantPhoto(node);
    if (photo) photos.push(photo);
  }
  return photos;
}

export function toPlantJournalEntries(
  nodes: JournalEntryNode[] | null | undefined,
): PlantJournalEntry[] {
  const entries: PlantJournalEntry[] = [];
  for (const node of nodes ?? []) {
    if (!node) continue;
    const date = node.date?.value;
    if (!date) continue;
    entries.push({
      id: node.id ?? date,
      date,
      title: node.title?.value ?? '',
      bodyHtml: node.bodyHtml?.value ?? '',
      sortKey: node.sortKey?.value ?? '',
      photos: toPlantPhotos(node.photos?.references?.nodes),
    });
  }
  return entries;
}

export function latestPhotoDate(photos: PlantPhoto[]): string {
  let latest = '';
  for (const photo of photos) {
    if (photo.date && photo.date > latest) latest = photo.date;
  }
  return latest;
}

/**
 * The photos taken on the most recent date. `plant.carousel` can hold several
 * shoots; the page shows only the latest one, as it did before the metaobjects.
 */
export function latestDatePhotos(photos: PlantPhoto[]): PlantPhoto[] {
  const latest = latestPhotoDate(photos);
  return latest ? photos.filter((photo) => photo.date === latest) : [];
}

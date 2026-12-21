import type {GearEntry, GearType} from '~/lib/gear';
import type {PostSummary} from '~/lib/posts';
import {stripHtml} from '~/lib/plantPageUtils';

/** What a homepage card is about. Gear uses its metaobject type. */
export type FeedKind =
  | 'plant-journal'
  | 'photography-post'
  | 'plant-post'
  | GearType;

export const FEED_LABELS: Record<FeedKind, string> = {
  'plant-journal': 'Plant journal',
  'photography-post': 'Photography',
  'plant-post': 'Plant blog',
  camerabody: 'Camera',
  lens: 'Lens',
  filmstock: 'Film stock',
  filmformat: 'Film format',
};

export type FeedImage = {
  url: string;
  width: number;
  height: number;
  altText: string;
};

export type FeedItem = {
  /** Unique across the whole feed, e.g. `post:first-landscapes`. */
  key: string;
  kind: FeedKind;
  title: string;
  /** YYYY-MM-DD. */
  date: string;
  sortKey: string;
  /** Place among same-kind items of the same date; set by mergeFeed. */
  rank: number;
  excerpt: string;
  href: string;
  image: FeedImage | null;
};

export type FeedPage = {
  items: FeedItem[];
  /** Pass back as `after` for the next page; null when this is the last page. */
  nextCursor: string | null;
};

export const FEED_PAGE_SIZE = 24;
export const EXCERPT_MAX_LENGTH = 220;

/** Cuts text to `max` characters at a word boundary, adding an ellipsis. */
export function truncateExcerpt(
  text: string,
  max: number = EXCERPT_MAX_LENGTH,
): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s.,;:!?-]+$/, '')}…`;
}

function toDay(value: string | null | undefined): string {
  if (!value) return '';
  return value.length > 10 ? value.slice(0, 10) : value;
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

type FeedOrderKey = Pick<FeedItem, 'date' | 'rank' | 'kind' | 'key'>;

/**
 * Which of two items with the same key is newer: later date, then the higher
 * sort_key. Used to keep each plant's latest journal entry.
 */
function isNewer(a: FeedItem, b: FeedItem): boolean {
  return (cmp(b.date, a.date) || cmp(b.sortKey, a.sortKey)) < 0;
}

/**
 * Feed order: newest date first. Within a date the kinds are interleaved
 * (rank 0 of every kind, then rank 1 of every kind, ...), so cards of one kind
 * don't clump; ties go to kind, then key. Every item has a unique key, so this
 * is a total order.
 */
export function compareFeedItems(a: FeedOrderKey, b: FeedOrderKey): number {
  return (
    cmp(b.date, a.date) ||
    a.rank - b.rank ||
    cmp(a.kind, b.kind) ||
    cmp(a.key, b.key)
  );
}

/**
 * Merges the per-type lists into one newest-first list. Items without a date
 * or a photo are dropped (before paging, so every page is full); when several
 * items share a key, the newest one is kept (this is how each plant gets one
 * card, at its latest journal entry). Then each item gets its rank: its place
 * among the items of the same kind and date (sort_key descending, then key).
 */
export function mergeFeed(...lists: FeedItem[][]): FeedItem[] {
  const byKey = new Map<string, FeedItem>();
  for (const list of lists) {
    for (const item of list) {
      if (!item.date || !item.image?.url) continue;
      const kept = byKey.get(item.key);
      if (!kept || isNewer(item, kept)) byKey.set(item.key, item);
    }
  }
  const groups = new Map<string, FeedItem[]>();
  for (const item of byKey.values()) {
    const group = `${item.date}|${item.kind}`;
    const list = groups.get(group);
    if (list) list.push(item);
    else groups.set(group, [item]);
  }
  const ranked: FeedItem[] = [];
  for (const list of groups.values()) {
    list.sort((a, b) => cmp(b.sortKey, a.sortKey) || cmp(a.key, b.key));
    list.forEach((item, rank) => ranked.push({...item, rank}));
  }
  return ranked.sort(compareFeedItems);
}

export function encodeFeedCursor(item: FeedOrderKey): string {
  return JSON.stringify([item.date, item.rank, item.kind, item.key]);
}

export function decodeFeedCursor(
  cursor: string | null | undefined,
): FeedOrderKey | null {
  if (!cursor) return null;
  try {
    const parsed: unknown = JSON.parse(cursor);
    if (Array.isArray(parsed) && parsed.length === 4) {
      const [date, rank, kind, key] = parsed as unknown[];
      if (
        typeof date === 'string' &&
        typeof rank === 'number' &&
        Number.isInteger(rank) &&
        typeof kind === 'string' &&
        typeof key === 'string'
      ) {
        return {date, rank, kind: kind as FeedKind, key};
      }
    }
  } catch {
    // fall through
  }
  return null;
}

/**
 * The page of `size` items that come strictly after `cursor` in feed order
 * (the first page when there is no cursor). The cursor is the order key of the
 * last item already shown, not an offset, so deleting content or publishing
 * it on a new date between loads causes neither duplicates nor gaps. (A card
 * published on an already-shown date can shift ranks on that date; the client
 * still drops duplicate keys.)
 */
export function pageFeed(
  sorted: FeedItem[],
  cursor: string | null | undefined,
  size: number = FEED_PAGE_SIZE,
): FeedPage {
  const after = decodeFeedCursor(cursor);
  const start = after
    ? sorted.findIndex((item) => compareFeedItems(item, after) > 0)
    : 0;
  if (start < 0) return {items: [], nextCursor: null};
  const items = sorted.slice(start, start + size);
  const hasMore = start + size < sorted.length;
  const last = items[items.length - 1];
  return {
    items,
    nextCursor: hasMore && last ? encodeFeedCursor(last) : null,
  };
}

/** Appends a loaded page to the items already shown, skipping keys already there. */
export function appendFeedPage(
  shown: FeedItem[],
  page: FeedItem[],
): FeedItem[] {
  const seen = new Set(shown.map((item) => item.key));
  const added = page.filter((item) => !seen.has(item.key));
  return added.length ? [...shown, ...added] : shown;
}

// ---------------------------------------------------------------------------
// Per-type adapters
// ---------------------------------------------------------------------------

export function postToFeedItem(post: PostSummary): FeedItem | null {
  if (post.section !== 'photography' && post.section !== 'plants') return null;
  const photography = post.section === 'photography';
  const hero = post.heroPhoto;
  return {
    key: `post:${post.slug}`,
    kind: photography ? 'photography-post' : 'plant-post',
    title: post.title,
    date: toDay(post.date),
    sortKey: post.sortKey,
    rank: 0,
    excerpt: truncateExcerpt(post.excerpt),
    href: photography
      ? `/photography/journal/${post.slug}`
      : `/plants/blog/${post.slug}`,
    image:
      hero && hero.image.url
        ? {
            url: hero.image.url,
            width: hero.image.width,
            height: hero.image.height,
            altText: hero.alt || post.title,
          }
        : null,
  };
}

/** The photo fields that tie a photo to each gear type. */
const GEAR_PHOTO_FIELD = {
  camerabody: 'cameraBody',
  lens: 'lens',
  filmstock: 'filmStockBrand',
  filmformat: 'filmFormat',
} as const satisfies Record<
  GearType,
  keyof PhotographyImageWithMetadata['meta']
>;

/**
 * The newest photo taken with each piece of gear, keyed `<type>:<handle>`.
 * Newest is the latest `date`, then the highest `index`; `photos` comes from
 * fetchAllPhotos (sort_key descending), so on a full tie the earlier one wins.
 */
export function newestPhotoByGear(
  photos: PhotographyImageWithMetadata[],
): Map<string, PhotographyImageWithMetadata> {
  const newest = new Map<string, PhotographyImageWithMetadata>();
  const isNewer = (
    a: PhotographyImageWithMetadata,
    b: PhotographyImageWithMetadata,
  ) =>
    a.meta.date !== b.meta.date
      ? a.meta.date > b.meta.date
      : Number(a.meta.index || 0) > Number(b.meta.index || 0);
  for (const photo of photos) {
    if (!photo.image.url) continue;
    for (const [type, field] of Object.entries(GEAR_PHOTO_FIELD)) {
      const handle = photo.meta[field];
      if (!handle) continue;
      const key = `${type}:${handle}`;
      const kept = newest.get(key);
      if (!kept || isNewer(photo, kept)) newest.set(key, photo);
    }
  }
  return newest;
}

/**
 * A gear card. Without a main_photo it falls back to `fallback`, the newest
 * photo taken with that gear (see newestPhotoByGear); with neither, no image.
 */
export function gearToFeedItem(
  entry: GearEntry,
  fallback?: PhotographyImageWithMetadata | null,
): FeedItem {
  let image: FeedImage | null = null;
  if (entry.mainPhoto) {
    image = {...entry.mainPhoto, altText: entry.displayName};
  } else if (fallback?.image.url) {
    image = {
      ...fallback.image,
      altText: fallback.alt || `Photo taken with ${entry.displayName}`,
    };
  }
  return {
    key: `${entry.type}:${entry.handle}`,
    kind: entry.type,
    title: entry.displayName,
    date: toDay(entry.date),
    sortKey: '',
    rank: 0,
    excerpt: truncateExcerpt(entry.summary),
    href: `/photography/film-and-gear/${entry.handle}`,
    image,
  };
}

type FieldValue = {value?: string | null} | null | undefined;

type ImageLike = {
  url: string;
  width?: number | null;
  height?: number | null;
  altText?: string | null;
};

/** The shape of one `plant_journal_entry` node in the homepage query. */
export type JournalEntryFeedNode = {
  handle: string;
  date?: FieldValue;
  title?: FieldValue;
  bodyHtml?: FieldValue;
  sortKey?: FieldValue;
  plant?: {
    reference?: {
      handle?: string;
      title?: string;
      featuredImage?: ImageLike | null;
    } | null;
  } | null;
  photos?: {
    references?: {
      nodes?: Array<{
        alt?: FieldValue;
        imageUrl?: FieldValue;
        imageWidth?: FieldValue;
        imageHeight?: FieldValue;
        image?: {reference?: {image?: ImageLike | null} | null} | null;
      } | null> | null;
    } | null;
  } | null;
};

/**
 * A plant card for one journal entry, linking to the plant. The key is the
 * plant, so mergeFeed keeps only each plant's latest entry. Entries whose
 * plant is not on the storefront (the reference comes back null) are dropped.
 * The image is the entry's first photo, else the plant's featured image.
 */
export function journalEntryToFeedItem(
  node: JournalEntryFeedNode,
): FeedItem | null {
  const plant = node.plant?.reference;
  const date = toDay(node.date?.value);
  if (!plant?.handle || !date) return null;
  const plantTitle = plant.title || plant.handle;

  let image: FeedImage | null = null;
  const photo = node.photos?.references?.nodes?.find(Boolean);
  if (photo) {
    const file = photo.image?.reference?.image;
    const url = file?.url ?? photo.imageUrl?.value ?? '';
    if (url) {
      image = {
        url,
        width: Number(file?.width ?? photo.imageWidth?.value ?? 0),
        height: Number(file?.height ?? photo.imageHeight?.value ?? 0),
        altText:
          photo.alt?.value || file?.altText || `${plantTitle} journal image`,
      };
    }
  }
  if (!image && plant.featuredImage?.url) {
    image = {
      url: plant.featuredImage.url,
      width: plant.featuredImage.width ?? 0,
      height: plant.featuredImage.height ?? 0,
      altText: plant.featuredImage.altText || plantTitle,
    };
  }

  const body = stripHtml(node.bodyHtml?.value ?? '');
  return {
    key: `plant:${plant.handle}`,
    kind: 'plant-journal',
    title: plantTitle,
    date,
    sortKey: node.sortKey?.value ?? '',
    rank: 0,
    excerpt: truncateExcerpt(body || (node.title?.value ?? '')),
    href: `/plants/${plant.handle}`,
    image,
  };
}

export function compact<T>(items: Array<T | null | undefined>): T[] {
  return items.filter((item): item is T => item != null);
}

// ---------------------------------------------------------------------------
// Column placement
// ---------------------------------------------------------------------------

/** What the height estimate reads; any card list can use the placement. */
export type CardSize = Pick<FeedItem, 'title' | 'excerpt' | 'image'>;

/** Column widths (px) the estimate assumes for the 2- and 3-column layouts. */
export const FEED_COLUMN_WIDTH = {2: 380, 3: 400} as const;

/**
 * A rough card height in px for a column `width` wide, from data alone: the
 * title lines, the label line, the image at its aspect ratio and the excerpt
 * lines (padding and the 12 px gap included). It only has to be close enough
 * to pick the shortest column; it is the same on server and client, so the
 * placement never changes after hydration.
 */
export function estimateCardHeight(item: CardSize, width: number): number {
  const textWidth = Math.max(width - 32, 80);
  const lines = (text: string, charWidth: number) =>
    Math.max(1, Math.ceil((text.length * charWidth) / textWidth));
  const header = 16 + lines(item.title, 11) * 28 + 20;
  const image =
    item.image && item.image.width > 0 && item.image.height > 0
      ? (width * item.image.height) / item.image.width
      : item.image
        ? width
        : 0;
  const excerpt = item.excerpt ? 20 + lines(item.excerpt, 8.5) * 24 : 0;
  return header + image + excerpt + 12;
}

/**
 * Places cards newest first into `columns` stacks, each card going to the
 * column that is currently shortest (the leftmost on a tie), so the feed reads
 * across first: card 1 left, 2 middle, 3 right, then wherever there is room.
 * A card's column depends only on the cards before it, so appending a page
 * never moves cards already shown.
 */
export function placeInColumns<T extends CardSize>(
  items: T[],
  columns: number,
  width: number,
): T[][] {
  const stacks: T[][] = Array.from({length: columns}, () => []);
  const heights: number[] = new Array<number>(columns).fill(0);
  for (const item of items) {
    let shortest = 0;
    for (let c = 1; c < columns; c++) {
      if (heights[c] < heights[shortest]) shortest = c;
    }
    stacks[shortest].push(item);
    heights[shortest] += estimateCardHeight(item, width);
  }
  return stacks;
}

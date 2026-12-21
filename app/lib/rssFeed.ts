import {Cache, gql} from '@shopify/hydrogen';
import {formatLongDate} from '~/lib/plantPageUtils';
import {getPost, listPosts, type PostSummary} from '~/lib/posts';
import {escapeXml, type RssItem} from '~/lib/rss';
import {summarize} from '~/lib/summarize';
import type {RequestStorefrontClient} from '~/lib/storefront';

export const SITE_URL = 'https://www.johnnguyen.codes';
export const FEED_PATH = '/rss.xml';
export const FEED_MAX_ITEMS = 50;
export const FEED_IMAGE_WIDTH = 1200;
export const FEED_TITLE = 'John Nguyen Codes';
// The same description the homepage uses for its meta tag.
export const FEED_DESCRIPTION = 'John Nguyen’s photography and plant journal.';

type FeedImage = {url: string; width: number; height: number; alt: string};

/** An entry before it is turned into an RSS item. */
export type FeedEntry = {
  title: string;
  /** Path on the site, e.g. `/plants/blog/slug`. */
  path: string;
  /** Unique fragment appended to the path for the guid, if the page is shared. */
  guidFragment?: string;
  /** YYYY-MM-DD. */
  date: string;
  sortKey: string;
  summary: string;
  image: FeedImage | null;
};

/** `YYYY-MM-DD` to noon UTC, so the calendar day holds in every time zone. */
export function dayToDate(value: string): Date | null {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** The Shopify CDN url at the feed width. */
export function sizedImageUrl(url: string, width = FEED_IMAGE_WIDTH): string {
  const u = new URL(url);
  u.searchParams.set('width', String(width));
  return u.toString();
}

export function imageMimeType(url: string): string {
  const path = new URL(url).pathname.toLowerCase();
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.webp')) return 'image/webp';
  if (path.endsWith('.gif')) return 'image/gif';
  if (path.endsWith('.avif')) return 'image/avif';
  return 'image/jpeg';
}

export function journalSummary(
  bodyHtml: string,
  plantTitle: string,
  date: string,
): string {
  const text = summarize(bodyHtml);
  if (text) return text;
  return `${plantTitle} journal, ${formatLongDate(date).replace(/^(\w{3})\w*/, '$1')}`;
}

export function entryToItem(entry: FeedEntry): RssItem | null {
  const pubDate = dayToDate(entry.date);
  if (!pubDate) return null;
  const link = `${SITE_URL}${entry.path}`;
  const guid = entry.guidFragment ? `${link}#${entry.guidFragment}` : link;
  const summary = `<p>${escapeXml(entry.summary)}</p>`;
  let descriptionHtml = summary;
  let image: RssItem['image'];
  if (entry.image) {
    const {width, height} = entry.image;
    const outWidth = width > 0 ? Math.min(width, FEED_IMAGE_WIDTH) : 0;
    const outHeight =
      width > 0 && height > 0 ? Math.round((height * outWidth) / width) : 0;
    const src = sizedImageUrl(entry.image.url);
    const size =
      outWidth && outHeight ? ` width="${outWidth}" height="${outHeight}"` : '';
    descriptionHtml =
      `<p><img src="${escapeXml(src)}" alt="${escapeXml(entry.image.alt)}"${size} /></p>` +
      summary;
    image = {
      url: src,
      type: imageMimeType(entry.image.url),
      width: outWidth,
      height: outHeight,
      alt: entry.image.alt,
    };
  }
  return {title: entry.title, link, guid, pubDate, descriptionHtml, image};
}

/** Newest first (date, then sort_key), capped. Entries with no valid date are dropped. */
export function entriesToItems(
  entries: FeedEntry[],
  max = FEED_MAX_ITEMS,
): RssItem[] {
  const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return [...entries]
    .sort(
      (a, b) =>
        cmp(b.date.slice(0, 10), a.date.slice(0, 10)) ||
        cmp(b.sortKey, a.sortKey) ||
        cmp(a.path, b.path),
    )
    .slice(0, max)
    .map(entryToItem)
    .filter((item): item is RssItem => item !== null);
}

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

type FieldValue = {value: string} | null | undefined;

const FEED_JOURNAL_ENTRIES_QUERY = gql(`
  query FeedJournalEntries($first: Int!, $after: String) {
    metaobjects(type: "plant_journal_entry", first: $first, after: $after) {
      nodes {
        handle
        date: field(key: "date") { value }
        title: field(key: "title") { value }
        bodyHtml: field(key: "body_html") { value }
        sortKey: field(key: "sort_key") { value }
        plant: field(key: "plant") {
          reference {
            ... on Product {
              handle
              title
              featuredImage { url width height altText }
            }
          }
        }
        photos: field(key: "photos") {
          references(first: 1) {
            nodes {
              ... on Metaobject {
                alt: field(key: "alt") { value }
                image: field(key: "image") {
                  reference {
                    ... on MediaImage {
                      image { url width height altText }
                    }
                  }
                }
              }
            }
          }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`);

type JournalNode = {
  handle: string;
  date?: FieldValue;
  title?: FieldValue;
  bodyHtml?: FieldValue;
  sortKey?: FieldValue;
  plant?: {
    reference?: {
      handle?: string;
      title?: string;
      featuredImage?: {
        url: string;
        width?: number | null;
        height?: number | null;
        altText?: string | null;
      } | null;
    } | null;
  } | null;
  photos?: {
    references?: {
      nodes?: Array<{
        alt?: FieldValue;
        image?: {
          reference?: {
            image?: {
              url: string;
              width?: number | null;
              height?: number | null;
              altText?: string | null;
            } | null;
          } | null;
        } | null;
      } | null> | null;
    } | null;
  } | null;
};

export function journalNodeToEntry(node: JournalNode): FeedEntry | null {
  const plant = node.plant?.reference;
  const date = (node.date?.value ?? '').slice(0, 10);
  if (!plant?.handle || !date) return null;
  const plantTitle = plant.title || plant.handle;
  const entryTitle = node.title?.value?.trim();

  const photo = node.photos?.references?.nodes?.find(Boolean);
  const file = photo?.image?.reference?.image;
  let image: FeedImage | null = file?.url
    ? {
        url: file.url,
        width: Number(file.width ?? 0),
        height: Number(file.height ?? 0),
        alt: photo?.alt?.value || file.altText || `${plantTitle} journal image`,
      }
    : null;
  // No entry photo: use the plant's own image, like the homepage cards.
  const featured = plant.featuredImage;
  if (!image && featured?.url) {
    image = {
      url: featured.url,
      width: Number(featured.width ?? 0),
      height: Number(featured.height ?? 0),
      alt: featured.altText || plantTitle,
    };
  }

  return {
    title: entryTitle
      ? `${plantTitle}: ${entryTitle}`
      : `${plantTitle} journal`,
    path: `/plants/${plant.handle}`,
    guidFragment: `journal-${node.handle}`,
    date,
    sortKey: node.sortKey?.value ?? '',
    summary: journalSummary(node.bodyHtml?.value ?? '', plantTitle, date),
    image,
  };
}

async function loadJournalEntries(
  storefront: RequestStorefrontClient,
): Promise<FeedEntry[]> {
  const entries: FeedEntry[] = [];
  let after: string | undefined;
  for (let page = 0; page < 40; page++) {
    const {data, errors} = await storefront.graphql(
      FEED_JOURNAL_ENTRIES_QUERY,
      {variables: {first: 250, after}, cache: Cache.long()},
    );
    if (errors) console.error(errors);
    if (!data) throw new Error('Plant journal entries are unavailable.');
    for (const node of data.metaobjects.nodes) {
      const entry = journalNodeToEntry(node as JournalNode);
      if (entry) entries.push(entry);
    }
    const {hasNextPage, endCursor} = data.metaobjects.pageInfo;
    if (!hasNextPage || !endCursor) break;
    after = endCursor;
  }
  return entries;
}

function postPath(post: PostSummary): string {
  return post.section === 'photography'
    ? `/photography/journal/${post.slug}`
    : `/plants/blog/${post.slug}`;
}

function postToEntry(post: PostSummary): FeedEntry {
  const hero = post.heroPhoto;
  return {
    title: post.title,
    path: postPath(post),
    date: post.date,
    sortKey: post.sortKey,
    summary: summarize(post.excerpt),
    image: hero?.image.url
      ? {
          url: hero.image.url,
          width: hero.image.width,
          height: hero.image.height,
          alt: hero.alt || post.title,
        }
      : null,
  };
}

/** The text of a post's text blocks, for posts with no excerpt. */
async function bodySummary(
  storefront: RequestStorefrontClient,
  post: PostSummary,
): Promise<string> {
  const full = await getPost(storefront, post.slug);
  const text = (full?.blocks ?? [])
    .map((block) => (block.type === 'text' ? block.html : ''))
    .join(' ');
  return summarize(text) || post.title;
}

/**
 * The newest published posts and journal entries as RSS items. Drafts never
 * come back from `listPosts`; a journal entry whose plant is not on the
 * storefront is left out. Only the entries that make the cut and have no
 * excerpt cost an extra (cached) post query.
 */
export async function loadRssItems(
  storefront: RequestStorefrontClient,
): Promise<RssItem[]> {
  const [photography, plants, journal] = await Promise.all([
    listPosts(storefront, 'photography'),
    listPosts(storefront, 'plants'),
    loadJournalEntries(storefront),
  ]);
  const posts = [...photography, ...plants];
  const entries = [...posts.map(postToEntry), ...journal];
  const newest = entriesToItems(entries, FEED_MAX_ITEMS);
  // Fill in the body summary for the posts left with no excerpt.
  const needBody = posts.filter((p) => !p.excerpt.trim());
  if (needBody.length) {
    const kept = new Set(newest.map((item) => item.link));
    await Promise.all(
      needBody
        .filter((p) => kept.has(`${SITE_URL}${postPath(p)}`))
        .map(async (p) => {
          const entry = entries.find((e) => e.path === postPath(p));
          if (entry) entry.summary = await bodySummary(storefront, p);
        }),
    );
  }
  return entriesToItems(entries, FEED_MAX_ITEMS);
}

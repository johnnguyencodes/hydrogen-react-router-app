import {Cache, gql} from '@shopify/hydrogen';
import {GEAR_TYPES, fetchAllGearOfType} from '~/lib/gear';
import {filterVisibleGear} from '~/lib/gearVisibility';
import {listPosts} from '~/lib/posts';
import {fetchAllPhotos} from '~/lib/photographyPageUtils';
import type {RequestStorefrontClient} from '~/lib/storefront';
import {
  compact,
  gearToFeedItem,
  journalEntryToFeedItem,
  mergeFeed,
  newestPhotoByGear,
  postToFeedItem,
  type FeedItem,
  type JournalEntryFeedNode,
} from '~/lib/homepageFeed';

const HOMEPAGE_JOURNAL_ENTRIES_QUERY = gql(`
  query HomepageJournalEntries($first: Int!, $after: String) {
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

async function loadJournalEntryItems(
  storefront: RequestStorefrontClient,
): Promise<FeedItem[]> {
  const items: FeedItem[] = [];
  let after: string | undefined;
  for (let page = 0; page < 40; page++) {
    const {data, errors} = await storefront.graphql(
      HOMEPAGE_JOURNAL_ENTRIES_QUERY,
      {variables: {first: 250, after}, cache: Cache.long()},
    );
    if (errors) console.error(errors);
    if (!data) throw new Error('Plant journal entries are unavailable.');
    for (const node of data.metaobjects.nodes) {
      const item = journalEntryToFeedItem(node as JournalEntryFeedNode);
      if (item) items.push(item);
    }
    const {hasNextPage, endCursor} = data.metaobjects.pageInfo;
    if (!hasNextPage || !endCursor) break;
    after = endCursor;
  }
  return items;
}

async function loadPostItems(
  storefront: RequestStorefrontClient,
): Promise<FeedItem[]> {
  const [photography, plants] = await Promise.all([
    listPosts(storefront, 'photography'),
    listPosts(storefront, 'plants'),
  ]);
  return compact([...photography, ...plants].map(postToFeedItem));
}

/**
 * Gear cards. Blank gear (no main_photo and no photo using it) is left out.
 * Entries without a main_photo use the newest photo taken with
 * them, from the same cached photo list the gear and photos pages load.
 */
async function loadGearItems(
  storefront: RequestStorefrontClient,
): Promise<FeedItem[]> {
  const [lists, photos] = await Promise.all([
    Promise.all(GEAR_TYPES.map((type) => fetchAllGearOfType(storefront, type))),
    fetchAllPhotos(storefront).catch((error: unknown) => {
      console.error(error);
      return [];
    }),
  ]);
  const newest = newestPhotoByGear(photos);
  return lists
    .flat()
    .filter((entry) => filterVisibleGear([entry], photos).length > 0)
    .map((entry) =>
      gearToFeedItem(entry, newest.get(`${entry.type}:${entry.handle}`)),
    );
}

/**
 * Every homepage feed item, newest first. Storefront can't sort metaobjects by
 * a field, so each type is loaded in full (Cache.long) and merged here. A type
 * that fails to load is left out rather than failing the homepage.
 */
export async function loadHomepageFeed(
  storefront: RequestStorefrontClient,
): Promise<FeedItem[]> {
  const sources = await Promise.allSettled([
    loadJournalEntryItems(storefront),
    loadPostItems(storefront),
    loadGearItems(storefront),
  ]);
  const lists: FeedItem[][] = [];
  for (const source of sources) {
    if (source.status === 'fulfilled') lists.push(source.value);
    else console.error(source.reason);
  }
  return mergeFeed(...lists);
}

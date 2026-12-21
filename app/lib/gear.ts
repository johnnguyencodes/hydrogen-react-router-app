import {Cache, gql, type StorefrontApi} from '@shopify/hydrogen';
import type {RequestStorefrontClient} from '~/lib/storefront';
import {
  REFERENCE_FIELD_BY_METAOBJECT_TYPE,
  resolvePhotoImage,
} from '~/lib/photographyPageUtils';

/** The four gear metaobject types. Handles are unique across all of them. */
export const GEAR_TYPES = [
  'camerabody',
  'lens',
  'filmstock',
  'filmformat',
] as const;
export type GearType = (typeof GEAR_TYPES)[number];

export type GearEntry = {
  type: GearType;
  handle: string;
  displayName: string;
  summary: string;
  bodyHtml: string;
  sortOrder: number | null;
  date: string;
  mainPhoto: {url: string; width: number; height: number} | null;
};

export const GEAR_BY_HANDLE_QUERY = gql(`
  query GearByHandle($type: String!, $handle: String!) {
    metaobject(handle: {type: $type, handle: $handle}) {
      handle
      type
      displayName: field(key: "display_name") { value }
      summary: field(key: "summary") { value }
      bodyHtml: field(key: "body_html") { value }
      sortOrder: field(key: "sort_order") { value }
      date: field(key: "date") { value }
      mainPhoto: field(key: "main_photo") {
        reference {
          ... on Metaobject {
            imageUrl: field(key: "image_url") { value }
            imageWidth: field(key: "image_width") { value }
            imageHeight: field(key: "image_height") { value }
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
`);

export const GEAR_LIST_QUERY = gql(`
  query GearList($type: String!, $first: Int!, $after: String) {
    metaobjects(type: $type, first: $first, after: $after) {
      nodes {
        handle
        type
        displayName: field(key: "display_name") { value }
        summary: field(key: "summary") { value }
        bodyHtml: field(key: "body_html") { value }
        sortOrder: field(key: "sort_order") { value }
        date: field(key: "date") { value }
        mainPhoto: field(key: "main_photo") {
          reference {
            ... on Metaobject {
              imageUrl: field(key: "image_url") { value }
              imageWidth: field(key: "image_width") { value }
              imageHeight: field(key: "image_height") { value }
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
      pageInfo { hasNextPage endCursor }
    }
  }
`);

type GearNode = NonNullable<
  StorefrontApi.ResultOf<typeof GEAR_BY_HANDLE_QUERY>['metaobject']
>;

/** Narrows a raw metaobject node into the shape the pages use. */
export function toGearEntry(node: GearNode): GearEntry | null {
  const type = node.type as GearType;
  if (!GEAR_TYPES.includes(type)) return null;
  const ref = node.mainPhoto?.reference;
  const photo = ref && 'image' in ref ? resolvePhotoImage(ref) : null;
  const sortOrder = node.sortOrder?.value;
  return {
    type,
    handle: node.handle,
    displayName: node.displayName?.value || node.handle,
    summary: node.summary?.value ?? '',
    bodyHtml: node.bodyHtml?.value ?? '',
    sortOrder:
      sortOrder != null && sortOrder !== '' && !Number.isNaN(Number(sortOrder))
        ? Number(sortOrder)
        : null,
    date: node.date?.value ?? '',
    mainPhoto: photo?.url ? photo : null,
  };
}

/** The first gear entry that exists, in GEAR_TYPES order; handles are unique. */
export function firstGearHit<T>(
  results: Array<T | null | undefined>,
): T | null {
  return results.find((r): r is T => r != null) ?? null;
}

/** Looks the handle up in all four types in parallel; null if none has it. */
export async function fetchGearByHandle(
  storefront: RequestStorefrontClient,
  handle: string,
): Promise<GearEntry | null> {
  const results = await Promise.all(
    GEAR_TYPES.map(async (type) => {
      const {data, errors} = await storefront.graphql(GEAR_BY_HANDLE_QUERY, {
        variables: {type, handle},
        cache: Cache.long(),
      });
      if (errors) console.error(errors);
      return data?.metaobject ? toGearEntry(data.metaobject) : null;
    }),
  );
  return firstGearHit(results);
}

/** sort_order ascending (entries without one last), then display name. */
export function sortGear<
  T extends {sortOrder: number | null; displayName: string},
>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    const ao = a.sortOrder ?? Number.POSITIVE_INFINITY;
    const bo = b.sortOrder ?? Number.POSITIVE_INFINITY;
    if (ao !== bo) return ao < bo ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });
}

export async function fetchAllGearOfType(
  storefront: RequestStorefrontClient,
  type: GearType,
): Promise<GearEntry[]> {
  const entries: GearEntry[] = [];
  let after: string | undefined;
  for (let page = 0; page < 10; page++) {
    const {data, errors} = await storefront.graphql(GEAR_LIST_QUERY, {
      variables: {type, first: 100, after},
      cache: Cache.long(),
    });
    if (errors) console.error(errors);
    if (!data) throw new Error(`Gear metaobjects (${type}) are unavailable.`);
    for (const node of data.metaobjects.nodes) {
      const entry = toGearEntry(node as GearNode);
      if (entry) entries.push(entry);
    }
    const {hasNextPage, endCursor} = data.metaobjects.pageInfo;
    if (!hasNextPage || !endCursor) break;
    after = endCursor;
  }
  return sortGear(entries);
}

/** Photos whose reference of this gear's type points at the gear's handle. */
export function photosForGear(
  photos: PhotographyImageWithMetadata[],
  type: GearType,
  handle: string,
): PhotographyImageWithMetadata[] {
  const field = REFERENCE_FIELD_BY_METAOBJECT_TYPE[type];
  return photos.filter((photo) => photo.meta[field] === handle);
}

/** Adapts a gear entry to the card shape PhotographyArticleSection renders. */
export function gearToCard(entry: GearEntry): PageSeoData {
  return {
    status: 'active',
    title: entry.displayName,
    description: entry.summary,
    url: `/photography/film-and-gear/${entry.handle}`,
    relativeUrlPath: `/photography/film-and-gear/${entry.handle}`,
    pageType: 'photography',
    publishedAt: entry.date,
    updatedAt: entry.date,
    media: entry.mainPhoto
      ? [{...entry.mainPhoto, altText: entry.displayName}]
      : [],
  };
}

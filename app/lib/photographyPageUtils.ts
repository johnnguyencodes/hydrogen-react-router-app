import {withPageTitle} from './seo';
import type {LoaderFunctionArgs} from 'react-router';
import {Cache, gql, type StorefrontApi} from '@shopify/hydrogen';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {
  storefrontClientContext,
  type RequestStorefrontClient,
} from '~/lib/storefront';

// Maps a page's metaobjectType (the URL segment's category) to the field on
// each `photo` metaobject that should be matched against the URL's handle.
// 'allphotos' has no entry, since that page shows every photo unfiltered.
export const REFERENCE_FIELD_BY_METAOBJECT_TYPE: Record<
  string,
  keyof PhotographyImageWithMetadata['meta']
> = {
  camerabody: 'cameraBody',
  lens: 'lens',
  filmstock: 'filmStockBrand',
  filmformat: 'filmFormat',
};

type PhotoNode = StorefrontApi.ResultOf<
  typeof ALL_PHOTOS_QUERY
>['metaobjects']['nodes'][number];
type PhotoReference = NonNullable<NonNullable<PhotoNode['lens']>['reference']>;

// The query only selects Metaobject fields on `reference`, so narrow the
// reference union to the Metaobject branch.
function asMetaobject(ref: PhotoReference | null | undefined) {
  return ref && 'handle' in ref ? ref : undefined;
}

export function filterPhotographyNodes<
  T extends {kind?: {value?: string | null} | null},
>(nodes: T[]): T[] {
  return nodes.filter((node) => node.kind?.value === 'photography');
}

export function sortNodesBySortKeyDesc<
  T extends {sortKey?: {value?: string | null} | null},
>(nodes: T[]): T[] {
  return [...nodes].sort((a, b) => {
    const av = a.sortKey?.value ?? '';
    const bv = b.sortKey?.value ?? '';
    if (av === bv) return 0;
    return av < bv ? 1 : -1;
  });
}

function mediaImageOf(node: {
  image?: {reference?: unknown} | null;
}):
  | {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      altText?: string | null;
    }
  | undefined {
  const ref = node.image?.reference;
  if (ref && typeof ref === 'object' && 'image' in ref) {
    return (ref as {image?: Record<string, unknown>}).image as
      | {
          url?: string | null;
          width?: number | null;
          height?: number | null;
          altText?: string | null;
        }
      | undefined;
  }
  return undefined;
}

export function resolvePhotoImage(node: {
  image?: {reference?: unknown} | null;
  imageUrl?: {value?: string | null} | null;
  imageWidth?: {value?: string | null} | null;
  imageHeight?: {value?: string | null} | null;
}): {url: string; width: number; height: number} {
  const mediaImage = mediaImageOf(node);
  if (mediaImage?.url) {
    return {
      url: mediaImage.url,
      width: mediaImage.width ?? 0,
      height: mediaImage.height ?? 0,
    };
  }
  return {
    url: node.imageUrl?.value ?? '',
    width: Number(node.imageWidth?.value ?? 0),
    height: Number(node.imageHeight?.value ?? 0),
  };
}

export async function fetchAllPhotos(
  storefront: RequestStorefrontClient,
): Promise<PhotographyImageWithMetadata[]> {
  let nodes: PhotoNode[] = [];
  let after: string | undefined;
  for (let page = 0; page < 20; page++) {
    const {data, errors} = await storefront.graphql(ALL_PHOTOS_QUERY, {
      variables: {first: 250, after},
      cache: Cache.long(),
    });
    if (errors) console.error(errors);
    if (!data) throw new Error('Photo metaobjects are unavailable.');

    nodes = nodes.concat(data.metaobjects.nodes);

    const {hasNextPage, endCursor} = data.metaobjects.pageInfo;
    if (!hasNextPage || !endCursor) break;
    after = endCursor;
  }

  return filterPhotographyNodes(sortNodesBySortKeyDesc(nodes)).map((node) => ({
    alt: node.alt?.value || mediaImageOf(node)?.altText || '',
    image: resolvePhotoImage(node),
    meta: {
      fileType: node.fileType?.value ?? '',
      date: node.date?.value ?? '',
      index: node.index?.value ?? '',
      filmFormat: asMetaobject(node.filmFormat?.reference)?.handle ?? '',
      filmFormatDisplayName:
        asMetaobject(node.filmFormat?.reference)?.displayName?.value ??
        undefined,
      cameraBody: asMetaobject(node.cameraBody?.reference)?.handle ?? '',
      cameraBodyDisplayName:
        asMetaobject(node.cameraBody?.reference)?.displayName?.value ??
        undefined,
      lens: asMetaobject(node.lens?.reference)?.handle ?? '',
      lensDisplayName:
        asMetaobject(node.lens?.reference)?.displayName?.value ?? undefined,
      filmStockBrand: asMetaobject(node.filmStock?.reference)?.handle ?? '',
      filmStockDisplayName:
        asMetaobject(node.filmStock?.reference)?.displayName?.value ??
        undefined,
      isoNumber: node.iso?.value ?? '',
      aperture: node.aperture?.value ?? '',
      shutterspeed: node.shutterspeed?.value ?? '',
    },
  }));
}

export function buildPhotoLookup(
  photos: PhotographyImageWithMetadata[],
): Map<string, PhotographyImageWithMetadata> {
  return new Map(
    photos.map((photo) => [`${photo.meta.date}-${photo.meta.index}`, photo]),
  );
}

// Resolves a journal article's masonry layout (date/index/className only)
// against the fetched photos, skipping any entry whose photo isn't found
// (e.g. before a migration has run) instead of throwing.
export function resolveMasonryImages(
  layout: MasonryLayoutEntry[],
  photosByKey: Map<string, PhotographyImageWithMetadata>,
): MasonryGalleryImage[] {
  return layout.flatMap((entry) => {
    const photo = photosByKey.get(`${entry.date}-${entry.index}`);
    return photo ? [{...photo, className: entry.className}] : [];
  });
}

export async function loadPhotographyPageData(
  args: LoaderFunctionArgs,
  seoData: PageSeoData,
) {
  const {context} = args;

  const allPhotos = await fetchAllPhotos(context.get(storefrontClientContext));

  const metaobjectType = seoData.metaobjectType ?? 'allphotos';
  const referenceField = REFERENCE_FIELD_BY_METAOBJECT_TYPE[metaobjectType];

  const images = referenceField
    ? allPhotos.filter(
        (photo) =>
          photo.meta[referenceField] === seoData.relativeUrlPath.split('/')[3],
      )
    : allPhotos;

  return {
    criticalData: {
      images,
      seo: seoData,
    },
  };
}

export async function loadPhotographyJournalData(seoData: PageSeoData) {
  return {
    criticalData: {
      seo: seoData,
    },
  };
}

export function createPhotographyPageMeta(matches: any, data: any) {
  const rootSeo = matches?.[1]?.data?.seo;
  const pageSeo = data?.criticalData?.seo;

  return getSeoMeta(rootSeo, withPageTitle(pageSeo));
}

export const ALL_PHOTOS_QUERY = gql(`
  query AllPhotos($first: Int!, $after: String) {
    metaobjects(type: "photo", first: $first, after: $after) {
      nodes {
        alt: field(key: "alt") { value }
        imageUrl: field(key: "image_url") { value }
        imageWidth: field(key: "image_width") { value }
        imageHeight: field(key: "image_height") { value }
        kind: field(key: "kind") { value }
        sortKey: field(key: "sort_key") { value }
        image: field(key: "image") {
          reference {
            ... on MediaImage {
              image {
                url
                width
                height
                altText
              }
            }
          }
        }
        date: field(key: "date") { value }
        index: field(key: "index") { value }
        fileType: field(key: "file_type") { value }
        iso: field(key: "iso") { value }
        aperture: field(key: "aperture") { value }
        shutterspeed: field(key: "shutterspeed") { value }
        cameraBody: field(key: "camera_body") {
          reference {
            ... on Metaobject {
              handle
              displayName: field(key: "display_name") { value }
            }
          }
        }
        lens: field(key: "lens") {
          reference {
            ... on Metaobject {
              handle
              displayName: field(key: "display_name") { value }
            }
          }
        }
        filmStock: field(key: "film_stock") {
          reference {
            ... on Metaobject {
              handle
              displayName: field(key: "display_name") { value }
            }
          }
        }
        filmFormat: field(key: "film_format") {
          reference {
            ... on Metaobject {
              handle
              displayName: field(key: "display_name") { value }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`);

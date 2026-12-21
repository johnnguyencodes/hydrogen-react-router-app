import {Cache, gql} from '@shopify/hydrogen';
import type {PostBlock, PostPhoto} from '~/components/PostBlocks';
import type {RequestStorefrontClient} from '~/lib/storefront';

export type PostSection = 'photography' | 'plants';

/** The photo fields a post list needs for a card: no gear, no blocks. */
export type PostHeroPhoto = PhotographyImage & {handle: string};

export type PostSummary = {
  slug: string;
  title: string;
  section: PostSection | null;
  /** ISO date (YYYY-MM-DD) as stored on the metaobject. */
  date: string;
  excerpt: string;
  tags: string[];
  sortKey: string;
  heroPhoto: PostHeroPhoto | null;
};

export type Post = PostSummary & {
  seoDescription: string;
  blocks: PostBlock[];
  /** hero_photo plus every photo in `photos`, keyed by handle for PostBlocks. */
  photos: PostPhoto[];
};

// Gear references resolve one level deeper than the photo itself.
const POST_PHOTO_FRAGMENT = gql(`
  fragment PostPhoto on Metaobject {
    handle
    alt: field(key: "alt") { value }
    imageFile: field(key: "image") {
      reference {
        ... on MediaImage {
          image { url width height altText }
        }
      }
    }
    imageUrl: field(key: "image_url") { value }
    imageWidth: field(key: "image_width") { value }
    imageHeight: field(key: "image_height") { value }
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
`);

const POST_HERO_FRAGMENT = gql(`
  fragment PostHero on Metaobject {
    handle
    alt: field(key: "alt") { value }
    imageFile: field(key: "image") {
      reference {
        ... on MediaImage {
          image { url width height altText }
        }
      }
    }
    imageUrl: field(key: "image_url") { value }
    imageWidth: field(key: "image_width") { value }
    imageHeight: field(key: "image_height") { value }
  }
`);

const POST_SUMMARY_FRAGMENT = gql(
  `
  fragment PostSummary on Metaobject {
    handle
    title: field(key: "title") { value }
    section: field(key: "section") { value }
    date: field(key: "date") { value }
    excerpt: field(key: "excerpt") { value }
    tags: field(key: "tags") { value }
    sortKey: field(key: "sort_key") { value }
    draft: field(key: "draft") { value }
    heroPhoto: field(key: "hero_photo") {
      reference {
        ... on Metaobject { ...PostHero }
      }
    }
  }
`,
  [POST_HERO_FRAGMENT],
);

const POSTS_QUERY = gql(
  `
  query Posts($first: Int!, $after: String) {
    metaobjects(type: "post", first: $first, after: $after) {
      nodes { ...PostSummary }
      pageInfo { hasNextPage endCursor }
    }
  }
`,
  [POST_SUMMARY_FRAGMENT],
);

const POST_QUERY = gql(
  `
  query Post($handle: String!) {
    metaobject(handle: {type: "post", handle: $handle}) {
      ...PostSummary
      seoDescription: field(key: "seo_description") { value }
      blocks: field(key: "blocks") { value }
      photos: field(key: "photos") {
        references(first: 250) {
          nodes {
            ... on Metaobject { ...PostPhoto }
          }
        }
      }
      heroFull: field(key: "hero_photo") {
        reference {
          ... on Metaobject { ...PostPhoto }
        }
      }
    }
  }
`,
  [POST_SUMMARY_FRAGMENT, POST_PHOTO_FRAGMENT],
);

type FieldValue = {value: string} | null | undefined;

type PhotoNodeLike = {
  handle: string;
  alt?: FieldValue;
  imageFile?: {
    reference?: {
      image?: {
        url: string;
        width?: number | null;
        height?: number | null;
        altText?: string | null;
      } | null;
    } | null;
  } | null;
  imageUrl?: FieldValue;
  imageWidth?: FieldValue;
  imageHeight?: FieldValue;
};

type GearRef = {
  reference?: {
    handle?: string;
    displayName?: FieldValue;
  } | null;
} | null;

type FullPhotoNodeLike = PhotoNodeLike & {
  date?: FieldValue;
  index?: FieldValue;
  fileType?: FieldValue;
  iso?: FieldValue;
  aperture?: FieldValue;
  shutterspeed?: FieldValue;
  cameraBody?: GearRef;
  lens?: GearRef;
  filmStock?: GearRef;
  filmFormat?: GearRef;
};

function toHero(node: PhotoNodeLike): PostHeroPhoto | null {
  // The `image` file reference wins; the old image_url/width/height fields are
  // the fallback for photos not yet migrated to files.
  const file = node.imageFile?.reference?.image;
  const url = file?.url ?? node.imageUrl?.value ?? '';
  if (!url) return null;
  return {
    handle: node.handle,
    alt: node.alt?.value ?? file?.altText ?? '',
    image: {
      url,
      width: Number(file?.width ?? node.imageWidth?.value ?? 0),
      height: Number(file?.height ?? node.imageHeight?.value ?? 0),
    },
  };
}

function toPostPhoto(node: FullPhotoNodeLike): PostPhoto | null {
  const hero = toHero(node);
  if (!hero) return null;
  const name = (ref: GearRef | undefined) => ({
    handle: ref?.reference?.handle ?? '',
    displayName: ref?.reference?.displayName?.value ?? undefined,
  });
  const filmFormat = name(node.filmFormat);
  const cameraBody = name(node.cameraBody);
  const lens = name(node.lens);
  const filmStock = name(node.filmStock);
  return {
    ...hero,
    // Same alt rule as the legacy photos: empty when the field is empty.
    alt: node.alt?.value ?? '',
    meta: {
      fileType: node.fileType?.value ?? '',
      date: node.date?.value ?? '',
      index: node.index?.value ?? '',
      filmFormat: filmFormat.handle,
      filmFormatDisplayName: filmFormat.displayName,
      cameraBody: cameraBody.handle,
      cameraBodyDisplayName: cameraBody.displayName,
      lens: lens.handle,
      lensDisplayName: lens.displayName,
      filmStockBrand: filmStock.handle,
      filmStockDisplayName: filmStock.displayName,
      isoNumber: node.iso?.value ?? '',
      aperture: node.aperture?.value ?? '',
      shutterspeed: node.shutterspeed?.value ?? '',
    },
  };
}

function parseJson(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function parseTags(value: string | null | undefined): string[] {
  const parsed = parseJson(value);
  return Array.isArray(parsed)
    ? parsed.filter((t): t is string => typeof t === 'string' && t !== '')
    : [];
}

export function parseBlocks(value: string | null | undefined): PostBlock[] {
  const parsed = parseJson(value);
  return Array.isArray(parsed) ? (parsed as PostBlock[]) : [];
}

type SummaryNodeLike = {
  handle: string;
  title?: FieldValue;
  section?: FieldValue;
  date?: FieldValue;
  excerpt?: FieldValue;
  tags?: FieldValue;
  sortKey?: FieldValue;
  draft?: FieldValue;
  heroPhoto?: {reference?: PhotoNodeLike | null} | null;
};

function toSection(value: string | undefined): PostSection | null {
  return value === 'photography' || value === 'plants' ? value : null;
}

function isDraft(node: SummaryNodeLike): boolean {
  return node.draft?.value === 'true';
}

function toSummary(node: SummaryNodeLike): PostSummary {
  const hero = node.heroPhoto?.reference;
  return {
    slug: node.handle,
    title: node.title?.value ?? node.handle,
    section: toSection(node.section?.value),
    date: node.date?.value ?? '',
    excerpt: node.excerpt?.value ?? '',
    tags: parseTags(node.tags?.value),
    sortKey: node.sortKey?.value ?? '',
    heroPhoto: hero ? toHero(hero) : null,
  };
}

/**
 * Newest first by `sort_key`. Ties fall back to the date, then the slug, so the
 * order never depends on the order Shopify returned the posts in.
 */
export function sortPostsNewestFirst<T extends PostSummary>(posts: T[]): T[] {
  const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  return [...posts].sort(
    (a, b) =>
      cmp(b.sortKey, a.sortKey) || cmp(b.date, a.date) || cmp(a.slug, b.slug),
  );
}

/** Posts of one section, newest first. */
export function selectPosts<T extends PostSummary>(
  posts: T[],
  section: PostSection,
): T[] {
  return sortPostsNewestFirst(posts.filter((p) => p.section === section));
}

/**
 * Every published post of a section, newest first. Storefront can't sort
 * metaobjects by a field, so this loads them all (250 per page) and sorts here.
 * Drafts are DRAFT status in Shopify and never come back; the `draft` field
 * check is a second guard.
 */
export async function listPosts(
  storefront: RequestStorefrontClient,
  section: PostSection,
): Promise<PostSummary[]> {
  const all: PostSummary[] = [];
  let after: string | undefined;
  for (;;) {
    const {data, errors} = await storefront.graphql(POSTS_QUERY, {
      variables: {first: 250, after},
      cache: Cache.long(),
    });
    if (errors) console.error(errors);
    if (!data) throw new Error('Post metaobjects are unavailable.');
    for (const node of data.metaobjects.nodes) {
      if (node && !isDraft(node as SummaryNodeLike)) {
        all.push(toSummary(node as SummaryNodeLike));
      }
    }
    const pageInfo: {hasNextPage: boolean; endCursor?: string | null} =
      data.metaobjects.pageInfo;
    if (!pageInfo.hasNextPage || !pageInfo.endCursor) break;
    after = pageInfo.endCursor;
  }
  return selectPosts(all, section);
}

/** One post with its photos resolved, or null when there is no such post. */
export async function getPost(
  storefront: RequestStorefrontClient,
  slug: string,
): Promise<Post | null> {
  const {data, errors} = await storefront.graphql(POST_QUERY, {
    variables: {handle: slug},
    cache: Cache.long(),
  });
  if (errors) console.error(errors);
  const node = data?.metaobject as
    | (SummaryNodeLike & {
        seoDescription?: FieldValue;
        blocks?: FieldValue;
        photos?: {
          references?: {nodes: (FullPhotoNodeLike | null)[]} | null;
        } | null;
        heroFull?: {reference?: FullPhotoNodeLike | null} | null;
      })
    | null
    | undefined;
  if (!node || isDraft(node)) return null;

  const summary = toSummary(node);
  const byHandle = new Map<string, PostPhoto>();
  const candidates = [
    node.heroFull?.reference,
    ...(node.photos?.references?.nodes ?? []),
  ];
  for (const candidate of candidates) {
    const photo = candidate ? toPostPhoto(candidate) : null;
    if (photo && !byHandle.has(photo.handle)) byHandle.set(photo.handle, photo);
  }

  return {
    ...summary,
    seoDescription: node.seoDescription?.value ?? '',
    blocks: parseBlocks(node.blocks?.value),
    photos: [...byHandle.values()],
  };
}

/** Adapts a post summary to the card shape PhotographyArticleSection renders. */
export function postToCard(post: PostSummary, basePath: string): PageSeoData {
  const hero = post.heroPhoto;
  const relativeUrlPath = `${basePath}/${post.slug}`;
  return {
    status: 'active',
    title: post.title,
    description: post.excerpt,
    url: relativeUrlPath,
    relativeUrlPath,
    pageType: 'article',
    tags: post.tags.join(','),
    publishedAt: post.date,
    updatedAt: post.date,
    media: hero?.image.url
      ? [
          {
            url: hero.image.url,
            width: hero.image.width,
            height: hero.image.height,
            altText: hero.alt || post.title,
          },
        ]
      : [],
  };
}

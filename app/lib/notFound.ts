import {Cache, gql} from '@shopify/hydrogen';
import {data, type RouterContextProvider} from 'react-router';
import {storefrontClientContext} from '~/lib/storefront';

export type NotFoundPhoto = {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
};

/** The body of every 404 thrown by `notFound`, read back by the root ErrorBoundary. */
export type NotFoundData = {message: string; photo: NotFoundPhoto | null};

type PhotoCandidate = {
  url?: string | null;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
};

/** Plain pick so tests can pass their own `random`. Empty list gives null. */
export function pickRandom<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) return null;
  const index = Math.min(items.length - 1, Math.floor(random() * items.length));
  return items[index];
}

export function toNotFoundPhoto(
  image: PhotoCandidate | null | undefined,
  fallbackAlt = '',
): NotFoundPhoto | null {
  if (!image?.url) return null;
  return {
    url: image.url,
    alt: image.altText || fallbackAlt,
    width: image.width ?? null,
    height: image.height ?? null,
  };
}

/**
 * Reads what the root ErrorBoundary got from a thrown 404. Plain `Response`
 * 404s (and anything unexpected) come back with no photo.
 */
export function parseNotFoundData(value: unknown): NotFoundData {
  if (value && typeof value === 'object' && 'message' in value) {
    const {message, photo} = value as Partial<NotFoundData>;
    return {
      message: typeof message === 'string' ? message : '',
      photo: photo?.url ? photo : null,
    };
  }
  return {message: typeof value === 'string' ? value : '', photo: null};
}

const NOT_FOUND_PHOTOS_QUERY = gql(`
  query NotFoundPhotos($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 50, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        title
        images(first: 1) {
          nodes {
            url
            altText
            width
            height
          }
        }
      }
    }
  }
`);

/** One random plant photo, or null when there is none or the query fails. */
async function randomPlantPhoto(
  context: Readonly<RouterContextProvider>,
): Promise<NotFoundPhoto | null> {
  try {
    const storefront = context.get(storefrontClientContext);
    const {data: result, errors} = await storefront.graphql(
      NOT_FOUND_PHOTOS_QUERY,
      {cache: Cache.long()},
    );
    if (errors) console.error(errors);
    const photos: NotFoundPhoto[] = [];
    for (const product of result?.products.nodes ?? []) {
      const photo = toNotFoundPhoto(product.images.nodes[0], product.title);
      if (photo) photos.push(photo);
    }
    return pickRandom(photos);
  } catch (error) {
    // A 404 page without a photo beats a 500.
    console.error(error);
    return null;
  }
}

/**
 * Builds the 404 every route throws (`throw await notFound(context, ...)`). The
 * photo is chosen here, on the server, and travels in the error payload, so
 * the browser renders the same one and hydration matches.
 */
export async function notFound(
  context: Readonly<RouterContextProvider>,
  message = 'Not found',
) {
  const photo = await randomPlantPhoto(context);
  return data<NotFoundData>({message, photo}, {status: 404});
}

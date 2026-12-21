import {withPageTitle} from '~/lib/seo';
import {gql} from '@shopify/hydrogen';
// React and Remix imports
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import type {Route} from './+types/plants.$handle';
import {
  latestDatePhotos,
  latestPhotoDate,
  toPlantPhotos,
} from '../lib/plantPhotos';
import {CarouselImages} from '~/components/CarouselImages';
import {
  extractMetafieldValues,
  preparePlantData,
  returnFormattedDate,
  formatLongDate,
} from '../lib/plantPageUtils';
import {PlantPageDescription} from '~/components/PlantPageDescription';
import {PlantPageSpecs} from '~/components/PlantPageSpecs';
import {PlantPageJournalComponent} from '~/components/PlantPageJournalComponent';
import {PlantPageTitle} from '~/components/PlantPageTitle';
import useFancybox from '~/lib/useFancybox';
import {Fancybox} from '@fancyapps/ui';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {CacheDefault} from '~/lib/shop';
import {classicResult, storefrontClientContext} from '~/lib/storefront';
import {fancyboxOptions} from '~/lib/fancyboxOptions';

// =========================
//
// Loader Function
// =========================

/**
 * Remix runs this loader on the server before rendering the page.
 * We split data loading into critical (needed to render the page)
 * and deferred (optional, loaded later if needed).
 */
export async function loader(args: LoaderFunctionArgs) {
  const criticalData = await loadCriticalData(args); // Must-have data, required immediately to render
  const deferredData = loadDeferredData(args); // Optional data, can be loaded in parallel

  // Return both, including the deferred data wrapped as a promise
  return {
    ...criticalData,
    journalPromise: deferredData.journalPromise,
  };
}

/**
 * Critical data loader: fetches the Shopify product and core metafields.
 * If the product doesn't exist, throw a 404.
 */
async function loadCriticalData(args: LoaderFunctionArgs) {
  const {context, params} = args;
  const {handle} = params;
  const storefront = context.get(storefrontClientContext);

  if (!handle) {
    throw new Error('Expected product handle to be defined');
  }

  const variables = {
    handle,
    metafieldIdentifiers: [
      {namespace: 'plant', key: 'llifle-database-link'},
      // Metafield definition
      // Namespace and key: "plant.acquisition"
      // Data type: JSON
      // Examples:
      //
      //   {
      //     "method": "Seed Grown",
      //     "pText": "Something about acquiring seeds",
      //     "aText": "Text for link if needed",
      //     "aHref": "URL for link if needed",
      //     "date": "YYYY-MM-DD"
      //   }
      //
      //  OR
      //
      // {
      //   "method": "Purchased from",
      //   "pText": "something about the purchase",
      //   "aText": "Name of store",
      //   "aHret": "https://url.com",
      //   "date": "YYYY-MM-DD"
      // }
      //
      // OR
      //
      //   {
      //     "method": "Cutting",
      //     "pText": "Something about the cutting",
      //     "aText": "Text for link if needed",
      //     "aHref": "URL for link if needed",
      //     "date": "YYYY-MM-DD"
      //   }
      {namespace: 'plant', key: 'acquisition'},
      // Metafield definition
      // Namespace and key: "plant.measurement"
      // Data type: JSON
      // Examples:
      //
      // [{
      //   "height": "xx cm",
      //    "width": "xx cm",
      //    "pot": "x.x in/\" plastic pot",
      //    "date": "2025-01-01"
      //  }]
      {namespace: 'plant', key: 'measurement'},
      {namespace: 'plant', key: 'watering-frequency'},
      {namespace: 'seo', key: 'meta-description'},
    ],
  };

  // Shopify storefront query using product handle
  const {product} = classicResult(
    await storefront.graphql(PRODUCT_QUERY, {
      variables,
      cache: CacheDefault(),
    }),
  );

  if (!product?.id) {
    throw new Response(null, {status: 404});
  }

  const metafieldValues = extractMetafieldValues(
    product.metafields.filter(Boolean) as PlantCriticalMetafield[],
  );

  const {metaDescription} = metafieldValues;

  const firstImage = product.images?.nodes?.[0];

  const plantPageSeoData = {
    title: product.title,
    description:
      metaDescription ||
      `Photos, measurements and care notes for ${product.title}.`,
    url: `https://www.johnnguyen.codes/plants/${product.handle}`,
    relativeUrlPath: `/plants/${product.handle}`,
    media: firstImage
      ? [
          {
            url: firstImage.url,
            width: firstImage.width,
            height: firstImage.height,
            altText: firstImage.altText,
          },
        ]
      : [],
  };

  return {
    product,
    seo: plantPageSeoData,
  };
}

/**
 * Load data that is *optional* and can be deferred initial render.
 * This runs in parallel with `loadCriticalData`, and will be awaited by <Await />.
 */
function loadDeferredData({context, params}: LoaderFunctionArgs) {
  const {handle} = params;
  const storefront = context.get(storefrontClientContext);

  if (!handle) {
    throw new Error('Expected handle to be defined in loadDeferredData');
  }

  const queryOptions = {
    variables: {
      handle,
    },
    cache: CacheDefault(),
  };

  const journalPromise = storefront
    .graphql(JOURNAL_QUERY, queryOptions)
    .then(classicResult)
    .then((data) => {
      const entries = data?.product?.journalEntries?.references;
      const hasMoreEntries = entries?.pageInfo.hasNextPage;
      const hasMorePhotos = entries?.nodes.some(
        (node) =>
          'photos' in node && node.photos?.references?.pageInfo.hasNextPage,
      );
      if (hasMoreEntries || hasMorePhotos) {
        console.warn(
          `Plant journal for ${handle} has more than 250 entries or photos; the rest are not shown.`,
        );
      }
      return data;
    });

  return {journalPromise};
  // to make this actual deferred data, wrap the return in `defer({journalPromise})` and then
  // use <Suspense> and <Await> to stream in data after critical data is retrieved
  // <Suspense fallback={<JournalSkeleton />}>
  // <Await resolve={journalPromise}>
  //   {(journalPromise) => <JournalComponent data={journalPromise} />}
  // </Await>
  // </Suspense>
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  const pageSeo = data?.seo;

  return getSeoMeta(rootSeo, withPageTitle(pageSeo));
};

// =========================
// React Component
// =========================

/**
 * Hydrated on the client after server-side rendering.
 * Uses the `product` returned from the loader.
 *
 * The component receives the critical product data and deferred journalPromise from useLoaderData().
 * Hydrated client-side after SSR
 */

export default function Plant() {
  // state, state setters, and state handlers
  const {product, journalPromise} = useLoaderData<typeof loader>();
  const [fancyboxRef] = useFancybox(fancyboxOptions);

  // preparing metafield data
  const metafieldValues = extractMetafieldValues(
    product.metafields.filter(Boolean) as PlantCriticalMetafield[],
  );
  const {llifleDatabaseLink, wateringFrequency} = metafieldValues;

  const {parsedAcquisition, parsedMeasurement} = preparePlantData({
    acquisition: metafieldValues.acquisition,
    measurement: metafieldValues.measurement,
  });

  // `plant.carousel` can hold several shoots; show only the latest, in list order
  const allCarouselPhotos = toPlantPhotos(product.carousel?.references?.nodes);
  const latestCarouselDateString = latestPhotoDate(allCarouselPhotos);
  const carouselImages = latestDatePhotos(allCarouselPhotos);
  const hasCarouselImages = carouselImages.length > 0;

  const additionalDescription = latestCarouselDateString
    ? `<p class="p1">(Plant photos taken on ${formatLongDate(latestCarouselDateString)})`
    : '';
  const modifiedProductDescription =
    product.descriptionHtml + additionalDescription;
  const datePlantAcquired =
    typeof parsedAcquisition?.date === 'string'
      ? returnFormattedDate(parsedAcquisition.date)
      : '';
  const dateMeasurementTaken =
    typeof parsedMeasurement[0]?.date === 'string'
      ? returnFormattedDate(parsedMeasurement[0].date)
      : '';

  /**
   * HTML markup starts here
   */

  return (
    <div className="plant-page xxs:mx-5 2xl:mx-0" ref={fancyboxRef}>
      <div
        className={
          hasCarouselImages
            ? 'grid lg:grid-cols-[1fr_440px] lg:grid-rows-[min-content_1fr] gap-5 gap-x-10 relative'
            : 'grid gap-5 gap-x-10 relative'
        }
      >
        {/* Render core product info immediately */}
        <PlantPageTitle
          productTitle={product.title}
          hasCarousel={hasCarouselImages}
        />
        <CarouselImages
          images={carouselImages}
          productTitle={product.title}
          width={500}
          height={500}
        />
        <PlantPageDescription
          modifiedProductDescription={modifiedProductDescription}
          hasCarousel={hasCarouselImages}
        />
      </div>
      <div className="block border border-[var(--color-fg-text)] my-10"></div>
      <PlantPageSpecs
        productTitle={product.title}
        llifleDatabaseLink={llifleDatabaseLink}
        parsedAcquisition={parsedAcquisition}
        datePlantAcquired={datePlantAcquired}
        parsedMeasurement={parsedMeasurement}
        dateMeasurementTaken={dateMeasurementTaken}
        wateringFrequency={wateringFrequency}
      />
      <PlantPageJournalComponent
        journalPromise={journalPromise}
        productTitle={product.title}
      />
      <div className="w-full xl:mt-10"></div>
    </div>
  );
}

// =========================
// GraphQL Definitions
// =========================

/**
 * Critical product data with specific metafields defined in loadCriticalData
 */
const PRODUCT_QUERY = gql(`
  query PlantProduct($handle: String!, $metafieldIdentifiers: [HasMetafieldsIdentifier!]!) {
    product(handle: $handle) {
      id
      title
      handle
      descriptionHtml
      images(first: 1) {
        nodes {
          id
          url
          altText
          width
          height
        }
      }
      metafields(identifiers: $metafieldIdentifiers) {
        namespace
        key
        value
        type
      }
      carousel: metafield(namespace: "plant", key: "carousel") {
        references(first: 250) {
          pageInfo {
            hasNextPage
          }
          nodes {
            ... on Metaobject {
              ...PlantPhotoFields
            }
          }
        }
      }
    }
  }

  fragment PlantPhotoFields on Metaobject {
    alt: field(key: "alt") { value }
    date: field(key: "date") { value }
    imageUrl: field(key: "image_url") { value }
    imageWidth: field(key: "image_width") { value }
    imageHeight: field(key: "image_height") { value }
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
  }
`);

/**
 * Deferred journal query: the `plant.journal_entries` list of
 * `plant_journal_entry` metaobjects, each with its photos resolved.
 * The Storefront API pages a reference list at 250 items, so
 * `hasNextPage` is checked in the loader.
 */
const JOURNAL_QUERY = gql(`
  query PlantJournal($handle: String!) {
    product(handle: $handle) {
      journalEntries: metafield(namespace: "plant", key: "journal_entries") {
        references(first: 250) {
          pageInfo {
            hasNextPage
          }
          nodes {
            ... on Metaobject {
              id
              date: field(key: "date") { value }
              title: field(key: "title") { value }
              bodyHtml: field(key: "body_html") { value }
              sortKey: field(key: "sort_key") { value }
              photos: field(key: "photos") {
                references(first: 250) {
                  pageInfo {
                    hasNextPage
                  }
                  nodes {
                    ... on Metaobject {
                      ...PlantPhotoFields
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment PlantPhotoFields on Metaobject {
    alt: field(key: "alt") { value }
    date: field(key: "date") { value }
    imageUrl: field(key: "image_url") { value }
    imageWidth: field(key: "image_width") { value }
    imageHeight: field(key: "image_height") { value }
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
  }
`);

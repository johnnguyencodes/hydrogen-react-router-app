import {pageMeta, toDescription} from '~/lib/seo';
import {gql, type StorefrontApi} from '@shopify/hydrogen';
import {redirect, useLoaderData} from 'react-router';
import {CollectionViewedTracker} from '~/components/AnalyticsTrackers';
import type {Route} from './+types/plants.collections.$handle';
import {getPaginationVariables} from '~/lib/hydrogen-classic/Pagination';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {ProductItem} from '~/components/ProductItem';
import {CacheDefault} from '~/lib/shop';
import {classicResult, storefrontClientContext} from '~/lib/storefront';
import {EmptyState} from '~/components/EmptyState';
import {notFound} from '~/lib/notFound';

export type ProductItemFragment = NonNullable<
  StorefrontApi.ResultOf<typeof COLLECTION_QUERY>['collection']
>['products']['nodes'][number];

export const meta: Route.MetaFunction = ({data}) => {
  if (!data) return [];
  const {collection} = data;
  return pageMeta({
    title: collection.title,
    description:
      toDescription(collection.description) ||
      `Plants in the ${collection.title} collection.`,
  });
};

export async function loader(args: Route.LoaderArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  return {...deferredData, ...criticalData};
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context, params, request}: Route.LoaderArgs) {
  const {handle} = params;
  const storefront = context.get(storefrontClientContext);
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 24,
  });

  if (!handle) {
    throw redirect('/collections');
  }

  const [{collection}] = await Promise.all([
    storefront
      .graphql(COLLECTION_QUERY, {
        variables: {handle, ...paginationVariables},
        cache: CacheDefault(),
        // Add other queries here, so that they are loaded in parallel
      })
      .then(classicResult),
  ]);

  if (!collection) {
    throw await notFound(context, `Collection ${handle} not found`);
  }

  // The API handle might be localized, so redirect to the localized handle
  redirectIfHandleIsLocalized(request, {handle, data: collection});

  return {
    collection,
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  return {};
}

export default function Collection() {
  const {collection} = useLoaderData<typeof loader>();

  return (
    <div className="collection xxs:mx-5 2xl:mx-0">
      <h1 className="text-3xl mt-4 font-medium leading-tight max-w-[30ch] text-balance text-[var(--color-fg-blue)]">
        {collection.title}
      </h1>
      {collection.description ? (
        <p className="collection-description text-[var(--color-fg-text)] mt-3 max-w-prose">
          {collection.description}
        </p>
      ) : null}
      {collection.products.nodes.length === 0 ? (
        <EmptyState
          message="No plants in this collection yet"
          to="/plants/collections/all-plants"
          linkLabel="Back to all plants"
        />
      ) : null}
      <PaginatedResourceSection<ProductItemFragment>
        connection={collection.products}
        resourcesClassName="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 mt-5 mb-5"
        autoLoad
      >
        {({node: product, index}) => (
          <ProductItem
            key={product.id}
            product={product}
            loading={index < 8 ? 'eager' : undefined}
          />
        )}
      </PaginatedResourceSection>
      <CollectionViewedTracker
        data={{
          collection: {
            id: collection.id,
            handle: collection.handle,
          },
        }}
      />
    </div>
  );
}

const PRODUCT_ITEM_FRAGMENT = gql(`
  fragment MoneyProductItem on MoneyV2 {
    amount
    currencyCode
  }
  fragment ProductItem on Product {
    id
    handle
    title
    updatedAt
    featuredImage {
      id
      altText
      url
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...MoneyProductItem
      }
      maxVariantPrice {
        ...MoneyProductItem
      }
    }
  }
`);

// NOTE: https://shopify.dev/docs/api/storefront/2022-04/objects/collection
const COLLECTION_QUERY = gql(
  `
  query Collection(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      products(
        first: $first,
        last: $last,
        before: $startCursor,
        after: $endCursor
      ) {
        nodes {
          ...ProductItem
        }
        pageInfo {
          hasPreviousPage
          hasNextPage
          endCursor
          startCursor
        }
      }
    }
  }
`,
  [PRODUCT_ITEM_FRAGMENT],
);

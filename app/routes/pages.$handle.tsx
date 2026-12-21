import {pageMeta, toDescription} from '~/lib/seo';
import {gql} from '@shopify/hydrogen';
import {useLoaderData} from 'react-router';
import type {Route} from './+types/pages.$handle';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {CacheDefault} from '~/lib/shop';
import {classicResult, storefrontClientContext} from '~/lib/storefront';
import {notFound} from '~/lib/notFound';

export const meta: Route.MetaFunction = ({data}) => {
  if (!data) return [];
  const {page} = data;
  return pageMeta({
    title: page.title,
    description:
      page.seo?.description ||
      toDescription(page.body) ||
      `${page.title} at John Nguyen Codes.`,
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
async function loadCriticalData({context, request, params}: Route.LoaderArgs) {
  if (!params.handle) {
    throw new Error('Missing page handle');
  }

  const [{page}] = await Promise.all([
    context
      .get(storefrontClientContext)
      .graphql(PAGE_QUERY, {
        variables: {
          handle: params.handle,
        },
        cache: CacheDefault(),
      })
      .then(classicResult),
    // Add other queries here, so that they are loaded in parallel
  ]);

  if (!page) {
    throw await notFound(context, 'Not Found');
  }

  redirectIfHandleIsLocalized(request, {handle: params.handle, data: page});

  return {
    page,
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

export default function Page() {
  const {page} = useLoaderData<typeof loader>();

  return (
    <div className="page">
      <header>
        <h1>{page.title}</h1>
      </header>
      <main dangerouslySetInnerHTML={{__html: page.body}} />
    </div>
  );
}

const PAGE_QUERY = gql(`
  query Page(
    $language: LanguageCode,
    $country: CountryCode,
    $handle: String!
  )
  @inContext(language: $language, country: $country) {
    page(handle: $handle) {
      handle
      id
      title
      body
      seo {
        description
        title
      }
    }
  }
`);

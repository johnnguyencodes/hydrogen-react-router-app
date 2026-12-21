import {withPageTitle} from '~/lib/seo';
import {gql, type StorefrontApi} from '@shopify/hydrogen';
import {
  Await,
  useLoaderData,
  type MetaFunction,
  type LoaderFunctionArgs,
} from 'react-router';
import type {Route} from './+types/plants._index';
import {Suspense} from 'react';
import HeroCarousel from '../components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {heroPreloadLink} from '~/lib/heroImage';
import {PlantCard} from '~/components/PlantCard';
import {PlantFeaturedCollections} from '~/components/PlantFeaturedCollections';
import {PlantLastUpdated} from '~/components/PlantLastUpdated';
import {BlogPostSection} from '~/components/PlantBlogPostSection';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {PlantsFavorites} from '~/components/PlantFavorites';
import {CacheDefault} from '~/lib/shop';
import {listPosts, postToCard} from '~/lib/posts';
import {classicResult, storefrontClientContext} from '~/lib/storefront';

export async function loader(args: LoaderFunctionArgs) {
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
async function loadCriticalData({context}: LoaderFunctionArgs) {
  const [{collections}, posts] = await Promise.all([
    context
      .get(storefrontClientContext)
      .graphql(FEATURED_COLLECTION_QUERY, {cache: CacheDefault()})
      .then(classicResult),
    // A failing post list must not take the plants page down.
    listPosts(context.get(storefrontClientContext), 'plants').catch((error) => {
      console.error(error);
      return [];
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  const pageSeoData = {
    title: 'Plants',
    description:
      'John Nguyen’s plant collection: favorite plants, recent updates and care notes.',
    url: 'https://www.johnnguyen.codes/plants',
    relativeUrlPath: '/plants',
    pageType: 'plants',
    updatedAt: '2025-11-26T12:53:28-08:00',
    publishedAt: '2020-05-05T03:20:10-07:00',
    media: [
      {
        url: 'https://cdn.shopify.com/s/files/1/0934/9293/6987/files/750x600.jpg?v=1763844438',
        width: 750,
        height: 600,
        altText: 'This is the plant home page featured image',
      },
    ],
  };

  return {
    featuredCollections: collections.nodes,
    posts: posts.map((post) => postToCard(post, '/plants/blog')),
    seo: pageSeoData,
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: LoaderFunctionArgs) {
  const featuredProducts = context
    .get(storefrontClientContext)
    .graphql(FEATURED_PRODUCTS_QUERY, {cache: CacheDefault()})
    .then(classicResult)
    .catch((error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });

  const favoriteCollection = context
    .get(storefrontClientContext)
    .graphql(PRODUCTS_BY_COLLECTION_QUERY, {
      variables: {handle: 'favorites'},
      cache: CacheDefault(),
    })
    .then(classicResult)
    .catch((error) => {
      console.error(error);
      return null;
    });

  return {
    featuredProducts,
    favoriteCollection,
  };
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  const pageSeo = data?.seo;

  return getSeoMeta(rootSeo, withPageTitle(pageSeo));
};

const HERO_PHOTO =
  'https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--001--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-1000--f8--1-250s.webp';

export function links() {
  return [heroPreloadLink(HERO_PHOTO)];
}

const carouselItems = [
  <HeroSlide
    key="1"
    className="h-96 items-center justify-center"
    photo={HERO_PHOTO} priority
  >
    <div className="text-center">
      <h1 className="text-5xl font-bold mb-2">The Plant Shelf</h1>
      <p className="text-lg">Welcome to my page all about my plants</p>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="2"
    className="h-96 items-center justify-center"
    photo="https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--002--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-64--f56--1-3s.webp"
  >
    <div className="text-center">
      <h2 className="text-5xl font-bold mb-2">Slide 2</h2>
      <p className="text-lg">Navigate with arrows or dots</p>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="3"
    className="h-96 items-center justify-center"
    photo="https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--013--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-200--f56--1-3s.webp"
  >
    <div className="text-center">
      <h2 className="text-5xl font-bold mb-2">Slide 3</h2>
      <p className="text-lg">Smooth transitions included</p>
    </div>
  </HeroSlide>,
];

export default function Plantpage() {
  const data = useLoaderData<typeof loader>();
  return (
    <div className="plants-page xxs:mx-5 2xl:mx-0 mt-5">
      <HeroCarousel
        items={carouselItems}
        autoPlay={true}
        autoPlayInterval={15000}
      />
      <PlantFeaturedCollections collections={data.featuredCollections} />
      <PlantsFavorites collection={data.favoriteCollection} />
      <PlantLastUpdated products={data.featuredProducts} />
      <BlogPostSection posts={data.posts} />
    </div>
  );
}

const FEATURED_COLLECTION_QUERY = gql(`
  fragment FeaturedCollections on Collection {
    id
    title
    image {
      id
      url
      altText
      width
      height
    }
    handle
  }
  query FeaturedCollections($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collections(first: 10, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...FeaturedCollections
      }
    }
  }
`);

const FEATURED_PRODUCTS_QUERY = gql(`
  fragment FeaturedProduct on Product {
    id
    title
    handle
    updatedAt
    images(first: 1) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
    productType
  }
  query FeaturedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 8, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...FeaturedProduct
      }
    }
  }
`);

const PRODUCTS_BY_COLLECTION_QUERY = gql(`
  fragment favoriteProduct on Product {
    id
    title
    handle
    updatedAt
    images(first: 1) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
  }

  query ProductsByCollection(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      title
      handle
      products(first: 50) {
        nodes {
          ...favoriteProduct
        }
      }
    }
  }
`);

export type FeaturedProductsQuery = StorefrontApi.ResultOf<
  typeof FEATURED_PRODUCTS_QUERY
>;
export type ProductsByCollectionQuery = StorefrontApi.ResultOf<
  typeof PRODUCTS_BY_COLLECTION_QUERY
>;
export type FeaturedCollectionFragment = StorefrontApi.ResultOf<
  typeof FEATURED_COLLECTION_QUERY
>['collections']['nodes'][number];

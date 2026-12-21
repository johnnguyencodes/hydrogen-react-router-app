import {pageMeta} from '~/lib/seo';
import {
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import HeroCarousel from '../components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {heroPreloadLink} from '~/lib/heroImage';
import {Button} from '../components/ui/button';
import {ImageIcon} from 'lucide-react';
import {HomepageFeed} from '~/components/HomepageFeed';
import {pageFeed} from '~/lib/homepageFeed';
import {loadHomepageFeed} from '~/lib/homepageFeedLoader';
import {storefrontClientContext} from '~/lib/storefront';

/**
 * The first page of the homepage feed, or with `?after=<cursor>` the page
 * after that cursor. The "Load more" fetcher calls this loader with `?index`.
 */
export async function loader({context, request}: LoaderFunctionArgs) {
  const after = new URL(request.url).searchParams.get('after');
  const all = await loadHomepageFeed(context.get(storefrontClientContext));
  return {feed: pageFeed(all, after), after};
}

export const meta: MetaFunction = () => {
  return pageMeta({
    description: 'John Nguyen’s photography and plant journal.',
  });
};

const HERO_PHOTO =
  'https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-10-04--001--full-frame--nikon-f2--nikkor-35mm-105mm-f35-f45-ais--kodak-gold--200--unknown--unknown.webp';

const carouselItems = [
  <HeroSlide key="1" className="h-[600px]" photo={HERO_PHOTO} priority shade={false}>
    {null}
  </HeroSlide>,
];

export function links() {
  return [heroPreloadLink(HERO_PHOTO)];
}

const sectionCards = [
  {
    title: 'Photography',
    href: '/photography',
    description:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat.',
  },
  {
    title: 'Plants',
    href: '/plants',
    description:
      'Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae. Praesent commodo cursus magna, vel scelerisque nisl consectetur et. Cras mattis consectetur purus sit amet fermentum. Aenean lacinia bibendum nulla sed consectetur.',
  },
];

export default function Homepage() {
  const {feed, after} = useLoaderData<typeof loader>();
  return (
    <div className="home-page xxs:mx-5 2xl:mx-0 mt-4">
      <HeroCarousel items={carouselItems} />
      <header className="hero rounded-md text-base lg:top-4">
        <h1 className="hero-title text-pretty mt-6 text-5xl sm:text-7xl font-medium text-[var(--color-fg-blue)] max-w-[30ch] mb-5">
          John Nguyen
        </h1>
        <div className="prose max-w-prose prose-p:text-small space-y-2">
          <p className="hero-paragraph font-medium leading-tight max-w-prose text-pretty text-[var(--color-fg-text)]">
            Web developer, plant dad, and{' '}
            <span className="bg-[var(--color-bg-4)]">
              <i>
                <u>obsessed</u>
              </i>{' '}
            </span>
            beginner photographer.
          </p>
        </div>
      </header>
      <div>
        <Link to="/about">
          <Button
            className="my-2 rounded-full border-2 border-[var(--color-fg-yellow)] hover:bg-transparent hover:text-[var(--color-fg-yellow)]"
            variant="default"
          >
            About Me
          </Button>
        </Link>
      </div>
      <div>
        {/* TEMP: card styling/copy to be revisited in a future pass */}
        <section className="mt-10 2xl:mt-16 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sectionCards.map((card) => (
            <Link to={card.href} key={card.href} className="block">
              <article className="flex flex-col rounded-md overflow-hidden">
                <div className="px-4 py-2 bg-[var(--color-bg-2)]">
                  <h2 className="text-xl font-semibold text-[var(--color-fg-blue)]">
                    {card.title}
                  </h2>
                </div>
                <div
                  className="w-full aspect-[2/1] flex items-center justify-center border-2 border-dashed border-[var(--color-fg-gray-1)] bg-[var(--color-bg-2)] text-[var(--color-fg-gray-1)]"
                  aria-hidden="true"
                >
                  <ImageIcon className="size-10" />
                </div>
                <div className="px-4 pt-2 pb-3">
                  <p className="text-[var(--color-fg-text)]">
                    {card.description}
                  </p>
                </div>
              </article>
            </Link>
          ))}
        </section>
        <section className="mt-10 2xl:mt-16 mb-10 2xl:mb-16">
          <div className="mb-1">
            <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
              Latest
            </h2>
            <p className="text-[var(--color-fg-text)] py-1">
              Recent photography and plant journal updates
            </p>
          </div>
          <div className="photography-homepage-journal-container flex-shrink-0 lg:inline lg:max-w-[350px] xl:max-w-[650px]">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide">
              <HomepageFeed key={after ?? ''} initial={feed} />
            </div>
          </div>
        </section>
        {/*
        <section>
          <h3>Trails</h3>
        </section>
        <section>
          <h3>Blog</h3>
        </section>
        <section>
          <h3>Notes</h3>
        </section>
        <section>
          <h3>Gadgets</h3>
        </section>
        <section>
          <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
            Projects
          </h2>
        </section>
        */}
      </div>
    </div>
  );
}

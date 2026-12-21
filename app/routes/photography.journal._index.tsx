import {withPageTitle} from '~/lib/seo';
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import {listPosts, postToCard} from '~/lib/posts';
import {storefrontClientContext} from '~/lib/storefront';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {PhotographyArticleSection} from '~/components/PhotographyArticleSection';
import HeroCarousel from '~/components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {heroPreloadLink} from '~/lib/heroImage';
import {photography as pageSeoData} from '~/lib/photographyLandingPageSeoData';

export async function loader(args: LoaderFunctionArgs) {
  const criticalData = await loadCriticalData(args);

  return {...criticalData};
}

async function loadCriticalData({context}: LoaderFunctionArgs) {
  const posts = await listPosts(
    context.get(storefrontClientContext),
    'photography',
  );
  return {
    posts: posts.map((post) => postToCard(post, '/photography/journal')),
    seo: pageSeoData,
  };
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  const pageSeo = data?.seo;

  return getSeoMeta(
    rootSeo,
    withPageTitle(
      pageSeo && {
        ...pageSeo,
        metaTitle: 'Photography Journal',
        metaDescription:
          'Journal entries about John Nguyen’s photography and film shooting.',
      },
    ),
  );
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
      <h1 className="text-5xl font-bold mb-2">The Photography Shelf</h1>
      <p className="text-lg">Welcome to my page all about my photography</p>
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

export default function Photography() {
  const {posts} = useLoaderData<typeof loader>();
  const journalProps: PhotographyArticleSectionProps = {
    pageSeoDataArray: posts,
    sectionTitle: 'My journal',
    sectionDescription: 'Notes and photos from each roll and shoot.',
    emptyState: {
      message: 'No journal entries yet',
      to: '/photography',
      linkLabel: 'Back to photography',
    },
  };
  return (
    <div className="photography xxs:mx-5 2xl:mx-0">
      <HeroCarousel
        items={carouselItems}
        autoPlay={true}
        autoPlayInterval={15000}
      />
      <PhotographyArticleSection
        photographyArticleSectionProps={journalProps}
        showTags
      />
    </div>
  );
}

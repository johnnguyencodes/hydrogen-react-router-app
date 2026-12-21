import {withPageTitle} from '~/lib/seo';
import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {PhotographyArticleSection} from '~/components/PhotographyArticleSection';
import HeroCarousel from '~/components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {heroPreloadLink} from '~/lib/heroImage';
import {fetchAllGearOfType, gearToCard} from '~/lib/gear';
import {filterVisibleGear} from '~/lib/gearVisibility';
import {fetchAllPhotos} from '~/lib/photographyPageUtils';
import {storefrontClientContext} from '~/lib/storefront';
import {photographyFilmAndGear as pageSeoData} from '~/lib/photographyLandingPageSeoData';

export async function loader({context}: LoaderFunctionArgs) {
  const storefront = context.get(storefrontClientContext);
  const [photos, ...lists] = await Promise.all([
    fetchAllPhotos(storefront),
    ...(['camerabody', 'lens', 'filmstock', 'filmformat'] as const).map(
      (type) => fetchAllGearOfType(storefront, type),
    ),
  ]);
  // Gear with no main_photo and no photo using it has no page; leave it out.
  const [camerabody, lens, filmstock, filmformat] = lists.map((list) =>
    filterVisibleGear(list, photos),
  );
  return {
    seo: pageSeoData,
    gear: {
      lens: lens.map(gearToCard),
      filmstock: filmstock.map(gearToCard),
      filmformat: filmformat.map(gearToCard),
      camerabody: camerabody.map(gearToCard),
    },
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

const gearEmpty = (message: string) => ({
  message,
  to: '/photography',
  linkLabel: 'Back to photography',
});

export default function Photography() {
  const {gear} = useLoaderData<typeof loader>();
  const sections: PhotographyArticleSectionProps[] = [
    {
      pageSeoDataArray: gear.lens,
      sectionTitle: 'Lens',
      sectionDescription: 'Check out my cool lens checkout',
      emptyState: gearEmpty('No lenses yet'),
    },
    {
      pageSeoDataArray: gear.filmstock,
      sectionTitle: 'Film',
      sectionDescription: 'Check out my film stocks',
      emptyState: gearEmpty('No film stocks yet'),
    },
    {
      pageSeoDataArray: gear.filmformat,
      sectionTitle: 'Film Formats',
      sectionDescription: 'Check out my film formats',
      emptyState: gearEmpty('No film formats yet'),
    },
    {
      pageSeoDataArray: gear.camerabody,
      sectionTitle: 'Cameras',
      sectionDescription: 'Check out my cool cameras',
      emptyState: gearEmpty('No cameras yet'),
    },
  ];
  return (
    <div className="photography xxs:mx-5 2xl:mx-0">
      <HeroCarousel
        items={carouselItems}
        autoPlay={true}
        autoPlayInterval={15000}
      />
      {sections.map((props) => (
        <PhotographyArticleSection
          key={props.sectionTitle}
          photographyArticleSectionProps={props}
        />
      ))}
    </div>
  );
}

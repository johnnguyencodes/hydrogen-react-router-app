import {withPageTitle} from '~/lib/seo';
import {
  Link,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {PhotographyArticleSection} from '~/components/PhotographyArticleSection';
import {photography as pageSeoData} from '~/lib/photographyLandingPageSeoData';
import {listPosts, postToCard} from '~/lib/posts';
// import {photographyLensSeoData} from '~/lib/photographyLensSeoData';
// import {photographyFilmStockSeoData} from '~/lib/photographyFilmStockSeoData';
// import {photographyFilmFormatSeoData} from '~/lib/photographyFilmFormatSeoData';
// import {photographyCameraBodySeoData} from '~/lib/photographyCameraBodySeoData';
import {fetchAllPhotos} from '~/lib/photographyPageUtils';

import HeroCarousel from '~/components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {heroPreloadLink} from '~/lib/heroImage';
import PhotographyPage from '~/components/PhotographyPage';
import {Button} from '~/components/ui/button';
import {ArrowRight} from 'lucide-react';
import {storefrontClientContext} from '~/lib/storefront';

export async function loader(args: LoaderFunctionArgs) {
  const criticalData = await loadCriticalData(args);

  return criticalData;
}

async function loadCriticalData(args: LoaderFunctionArgs) {
  const {context} = args;

  const storefront = context.get(storefrontClientContext);
  const [images, posts] = await Promise.all([
    fetchAllPhotos(storefront),
    listPosts(storefront, 'photography'),
  ]);

  return {
    criticalData: {
      images,
      posts: posts.map((post) => postToCard(post, '/photography/journal')),
      seo: pageSeoData,
    },
  };
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  const pageSeo = data?.criticalData.seo;

  return getSeoMeta(rootSeo, withPageTitle(pageSeo));
};

const HERO_PHOTO =
  'https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-10-04--001--full-frame--nikon-f2--nikkor-35mm-105mm-f35-f45-ais--kodak-gold--200--unknown--unknown.webp';

export function links() {
  return [heroPreloadLink(HERO_PHOTO)];
}

const carouselItems = [
  <HeroSlide
    key="1"
    className="h-[600px] items-end-safe justify-end"
    photo={HERO_PHOTO} priority
  >
    <div className="z-10 mb-20 px-5 md:px-20 text-end">
      <h1 className="text-4xl md:text-5xl font-bold mb-2">
        The Photography Shelf
      </h1>
      <p className="text-lg">Welcome to my page all about my photography</p>
      <Link to="/photography/20251004">
        <Button variant="banner">Read more</Button>
      </Link>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="2"
    className="h-[600px] items-end-safe justify-start"
    photo="https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-10-25--008--full-frame--nikon-d850--sigma-105mm-f28-os-hsm-macro--45mp--iso-64--f8--1-400s.webp" photoClassName="object-[center_85%]"
  >
    <div className="z-10 mb-20 px-5 md:px-20">
      <h2 className="text-4xl md:text-5xl font-bold mb-2">
        The Photography Shelf
      </h2>
      <p className="text-lg">Welcome to my page all about my photography</p>
      <Link to="/photography/20251025">
        <Button variant="banner">Read more</Button>
      </Link>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="3"
    className="h-[600px] items-end-safe justify-start"
    photo="https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-08-22--038--half-frame--pentax-17--pentax-25mm-f35-hd-hf--fujifilm--400--unknown--unknown.webp" photoClassName="object-[center_81%]"
  >
    <div className="z-10 mb-20 px-5 md:px-20">
      <h2 className="text-4xl md:text-5xl font-bold mb-2">
        The Photography Shelf
      </h2>
      <p className="text-lg">Welcome to my page all about my photography</p>
      <Link to="/photography/20250822">
        <Button variant="banner">Read more</Button>
      </Link>
    </div>
  </HeroSlide>,
];

// update seodata to include titleTag for titles used on the website

// Gear and Film
// 	Lenses
// 		F-Mount lenses
// 			AIS 28 f2.8
// 			AIS 50 f1.8
// 			AIS 105 f2.5
// 			AIS 35-105mm f3.5-4.5
// 			AIS 80mm-200mm f4
// 			Sigma 105mm lens
// 			AF-S 16-35mm
// 			AF-S 28-300mm
// 			AF-S 200-500mm
// 		V-Series
// 			50mm
// 			80mm
// 			150mm
// 		Misc
// 		  Pentax 17 lens
// 		  Polaroid 120 lens
// 	Film
// 		Gold 200
// 		Fuji 400
// 		Tmax 400
// 		Kodak Double-X 5222
// 		P3200
// 		Vision 3 200T
// 		Vision 3 500T
// 		Vision 3 50D
// 	Camera bodies
// 		Nikon F2
// 		Nikon D850
// 		Nikon F6
// 		Pentax 17
// 		Hasselblad 501c/m
// 		Polaroid 120
// 	Equipment
// 		Veo Active 53
// 		Veo Vanguard Tripod
// 		Sekonic L-758DR light meter
// 	Development kits and Scanning
// 	  C41
// 	  ECN-2
// 	  Xtol
// 		Valoi 365
// 		Copy Stand
// 		D850 Sigma 105mm lens
// 	Photos
// 	Magazine

export default function Photography() {
  const {criticalData} = useLoaderData<typeof loader>();

  const articleProps: PhotographyArticleSectionProps = {
    pageSeoDataArray: criticalData.posts,
    sectionTitle: 'Read the journal',
    sectionDescription:
      'Follow my journey into photography through my articles below',
    emptyState: {
      message: 'No journal entries yet',
      to: '/',
      linkLabel: 'Back to home',
    },
  };

  const parsedImages = [...criticalData.images];

  function sortImages(
    a: PhotographyImageWithMetadata,
    b: PhotographyImageWithMetadata,
  ): number {
    const {date: aDate, index: aIndex} = a.meta;
    const {date: bDate, index: bIndex} = b.meta;

    // sort by date (most recent first)
    const aDateObj = new Date(aDate);
    const bDateObj = new Date(bDate);

    if (bDateObj.getTime() !== aDateObj.getTime()) {
      return bDateObj.getTime() - aDateObj.getTime();
    }

    // Then, sort by index from highest to lowest (highest index is most recent)
    return Number(bIndex) - Number(aIndex);
  }

  parsedImages.sort(sortImages);

  const displayedImages = parsedImages.slice(0, 24);

  return (
    <div className="photography xxs:mx-5 2xl:mx-0">
      <HeroCarousel
        items={carouselItems}
        autoPlay={true}
        autoPlayInterval={15000}
      />

      <div className="mb-10 2xl:mb-16">
        <div className="flex flex-row mt-6 mb-5 justify-between items-center">
          <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
            Recent images
          </h2>
          <Button asChild variant="pill">
            <Link to="/photography/photos">
              See all photos
              <ArrowRight />
            </Link>
          </Button>
        </div>
        <PhotographyPage
          images={displayedImages}
          maxRows={2}
          emptyState={{
            message: 'No photos yet',
            to: '/',
            linkLabel: 'Back to home',
          }}
        />
      </div>
      <PhotographyArticleSection
        photographyArticleSectionProps={articleProps}
      />
      <div className="w-full xl:mt-10"></div>
    </div>
  );
}

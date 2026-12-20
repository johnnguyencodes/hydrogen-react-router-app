import {withPageTitle} from '~/lib/seo';
import {Link, type LoaderFunctionArgs, type MetaFunction} from 'react-router';
import type {Route} from './+types/photography._index';
import {photographyJournalSeoData} from '~/lib/photographyJournalSeoData';
import {formatTimeStampToMDY} from '~/lib/plantPageUtils';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {PhotographyArticleSection} from '~/components/PhotographyArticleSection';
import HeroCarousel from '~/components/HeroCarousel';
import {HeroSlide} from '~/components/HeroSlide';
import {photographyLensSeoData} from '~/lib/photographyLensSeoData';
import {photographyFilmStockSeoData} from '~/lib/photographyFilmStockSeoData';
import {photographyFilmFormatSeoData} from '~/lib/photographyFilmFormatSeoData';
import {photographyCameraBodySeoData} from '~/lib/photographyCameraBodySeoData';
import {photographyFilmAndGear as pageSeoData} from '~/lib/photographyLandingPageSeoData';

export function loader() {
  return {
    seo: pageSeoData,
  };
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  const pageSeo = data?.seo;

  return getSeoMeta(rootSeo, withPageTitle(pageSeo));
};

const carouselItems = [
  <HeroSlide
    key="1"
    className="h-96 items-center justify-center bg-[url('https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--001--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-1000--f8--1-250s.webp')] bg-center"
  >
    <div className="text-center">
      <h1 className="text-5xl font-bold mb-2">The Photography Shelf</h1>
      <p className="text-lg">Welcome to my page all about my photography</p>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="2"
    className="h-96 items-center justify-center bg-[url('https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--002--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-64--f56--1-3s.webp')] bg-center"
  >
    <div className="text-center">
      <h2 className="text-5xl font-bold mb-2">Slide 2</h2>
      <p className="text-lg">Navigate with arrows or dots</p>
    </div>
  </HeroSlide>,
  <HeroSlide
    key="3"
    className="h-96 items-center justify-center bg-[url('https://cdn.shopify.com/s/files/1/0934/9293/6987/files/photography--2025-11-13--013--full-frame--nikon-d850--nikkor-35mm-105mm-f35-f45-ais--45mp--iso-200--f56--1-3s.webp')] bg-center"
  >
    <div className="text-center">
      <h2 className="text-5xl font-bold mb-2">Slide 3</h2>
      <p className="text-lg">Smooth transitions included</p>
    </div>
  </HeroSlide>,
];

const lensArticleProps: PhotographyArticleSectionProps = {
  pageSeoDataArray: photographyLensSeoData,
  sectionTitle: 'Lens',
  sectionDescription: 'Check out my cool lens checkout',
};

const filmStockArticleProps: PhotographyArticleSectionProps = {
  pageSeoDataArray: photographyFilmStockSeoData,
  sectionTitle: 'Film',
  sectionDescription: 'Check out my film stocks',
};

const filmFormatArticleProps: PhotographyArticleSectionProps = {
  pageSeoDataArray: photographyFilmFormatSeoData,
  sectionTitle: 'Film Formats',
  sectionDescription: 'Check out my film formats',
};

const cameraArticleProps: PhotographyArticleSectionProps = {
  pageSeoDataArray: photographyCameraBodySeoData,
  sectionTitle: 'Cameras',
  sectionDescription: 'Check out my cool cameras',
};

export default function Photography() {
  return (
    <div className="photography xxs:mx-5 2xl:mx-0">
      <HeroCarousel
        items={carouselItems}
        autoPlay={true}
        autoPlayInterval={15000}
      />
      <PhotographyArticleSection
        photographyArticleSectionProps={lensArticleProps}
      />
      <PhotographyArticleSection
        photographyArticleSectionProps={filmStockArticleProps}
      />
      <PhotographyArticleSection
        photographyArticleSectionProps={filmFormatArticleProps}
      />
      <PhotographyArticleSection
        photographyArticleSectionProps={cameraArticleProps}
      />
    </div>
  );
}

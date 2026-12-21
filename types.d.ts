import type {
  Image as StorefrontImage,
  Maybe,
} from '@shopify/hydrogen/storefront-api-types';
import type {FeaturedCollectionFragment} from '~/routes/plants._index';

export {};

declare global {
  interface Window {
    analytics?: {
      track: (event: string, payload?: Record<string, unknown>) => void;
    };
  }

  export interface FilesResponse {
    files: {
      edges: Array<{
        node: {
          alt: string;
          url?: string;
          image?: {
            url: string;
            width: number;
            height: number;
          };
          duration?: number;
          preview?: {
            status: string;
            image: {
              url: string;
              width: number;
              height: number;
            };
          };
          originalSource?: {
            url: string;
            width: number;
            height: number;
            format: string;
            mimeType: string;
          };
          sources?: Array<{
            url: string;
            width?: number;
            height?: number;
            format: string;
            mimeType: string;
          }>;
        };
      }>;
    };
  }

  export type AdminFile = FilesResponse['files']['edges'][number]['node'];

  type ShopifyFilesResponse = {
    data: {
      files: {
        edges: Array<{
          node: {
            id: string;
            url: string;
            alt: string;
            createdAt: string;
          };
        }>;
      };
    };
  };

  type AdminResponse = any | null;

  type AdminAPIResponse = {
    errors: Error[] | null;
    data: object | null;
  };

  type AdminClient = (
    query: string | null,
    options: {variables: object | null},
  ) => Promise<AdminResponse>;

  type AdminImageWithMetadata = Omit<AdminFile, 'image'> & {
    image: NonNullable<AdminFile['image']>;
    meta: {
      category: string;
      date: string;
      index: number;
      ext: string;
    };
  };

  type PhotographyPageProps = {
    images: PhotographyImageWithMetadata[];
    HeroContent?: ReactNode;
    /** Render only the first N complete rows the layout computes. */
    maxRows?: number;
    /** Shown instead of the gallery when there are no images. */
    emptyState?: {message: string; to: string; linkLabel: string};
  };

  export type PhotographyImage = {
    alt: string;
    image: {
      url: string;
      width: number;
      height: number;
    };
  };

  export type PhotographyImageWithMetadata = PhotographyImage & {
    meta: {
      date: string;
      index: string;
      filmFormat: string;
      filmFormatDisplayName?: string;
      cameraBody: string;
      cameraBodyDisplayName?: string;
      lens: string;
      lensDisplayName?: string;
      filmStockBrand: string;
      filmStockDisplayName?: string;
      isoNumber: string;
      aperture: string;
      shutterspeed: string;
    };
  };

  export type MasonryGalleryImage = PhotographyImageWithMetadata & {
    className: string;
  };

  export type MasonryGalleryImageProps = {
    image: PhotographyImageWithMetadata;
    id: string;
    className: string;
    dataFancyboxName: string;
    height: number;
    width: number;
  };

  // Matches the flat merge buildLayout.ts's ImageExtended<T> actually
  // produces at runtime (T's own fields spread alongside scaledWidth/
  // scaledHeight, not nested under a separate `image` key).
  export type GalleryThumbnail<T> = T & {
    scaledWidth: number;
    scaledHeight: number;
  };

  export type RawMasterPhotographyImages = {
    [category: string]: {
      [subCategory: string]: PhotographyImageWithMetadata[];
    };
  };

  export type PlantCollection = {
    title: FeaturedCollectionFragment['title'];
    image: FeaturedCollectionFragment['image'] | null;
    handle: FeaturedCollectionFragment['handle'];
  };

  export type PlantCollectionArray = PlantCollection[];

  type ProductImageProps = {
    // Same shape the generated ProductVariantFragment['image'] type had.
    image?: Maybe<
      {__typename: 'Image'} & Pick<
        StorefrontImage,
        'id' | 'url' | 'altText' | 'width' | 'height'
      >
    >;
    key?: string | number;
    alt?: string;
    id?: string;
    className?: string;
    width?: number;
    height?: number;
    sizes?: string;
  };

  type PhotographyImageProps = {
    image: GalleryThumbnail<T>;
    alt?: string;
    id?: string;
    className?: string;
    width: number;
    height: number;
    sizes?: string;
    /** The likely LCP image: eager and high fetch priority. */
    priority?: boolean;
    loaderOptions?: ImageProps['loaderOptions'];
  };

  type AcquisitionData = {
    method: string;
    pText: string;
    aHref: string;
    aText: string;
    date: string;
  };

  type MeasurementData = {
    height: string;
    width: string;
    pot: string;
    date: string;
  };

  type MeasurementDataArray = MeasurementData[];

  type PlantPageSpecsProps = {
    productTitle: string;
    llifleDatabaseLink: string;
    parsedAcquisition: AcquisitionData | null;
    datePlantAcquired: string;
    parsedMeasurement: MeasurementDataArray;
    dateMeasurementTaken: string;
    wateringFrequency: string;
  };

  type JournalEntry = {
    date: string;
    title: string;
    content: string;
    journalType: string;
  };

  type ImageGalleryItem = {
    original: string;
    gallery: string;
    thumbnail: string;
  };

  type ImageGalleryArray = ImageGalleryItem[];

  type PlantPageTitleProps = {
    productTitle: string;
    hasCarousel: boolean;
  };

  type PlantPageDescriptionProps = {
    modifiedProductDescription: string;
    hasCarousel: boolean;
  };

  type CarouselImagesProps = {
    images: import('~/lib/plantPhotos').PlantPhoto[];
    productTitle: string;
    width: number;
    height: number;
  };

  type PlantPageJournalComponentProps = {
    journalPromise: Promise<{
      product?: {
        journalEntries?: {
          references?: {
            nodes?: import('~/lib/plantPhotos').JournalEntryNode[] | null;
          } | null;
        } | null;
      } | null;
    }>;
    productTitle: string;
  };

  type JournalEntryComponentProps = {
    entry: import('~/lib/plantPhotos').PlantJournalEntry;
    productTitle: string;
    backgroundColor: number;
    /** The first entry on the page: its first photo loads eagerly. */
    priority?: boolean;
    width?: number;
    height?: number;
  };

  type PlantCriticalMetafield = {
    namespace: string;
    key: string;
    value: string;
    type: string;
  };

  type PlantCardProps = Pick<Product, 'id' | 'handle' | 'title'> & {
    images: {
      nodes: Array<Pick<Image, 'id' | 'url' | 'altText' | 'width' | 'height'>>;
    };
    updatedAt?: string;
  };

  type PageSeoData = {
    /** <title> page name, when the visible title is not a good one. */
    metaTitle?: string;
    /** Meta description, when the visible description should stay. */
    metaDescription?: string;
    status?: string;
    title: string;
    description: string;
    url: string;
    relativeUrlPath: string;
    metaobjectType?: string;
    tags?: string;
    pageType: string;
    publishedAt: string;
    updatedAt: string;
    media: MediaSeoData[];
  };

  type PhotographyArticleSectionProps = {
    pageSeoDataArray: PageSeoDataArray;
    sectionTitle: string;
    sectionDescription: string;
    /** Shown instead of the cards when there are no posts. */
    emptyState?: {message: string; to: string; linkLabel: string};
  };

  type PageSeoDataArray = PageSeoData[];

  type MediaSeoData = {
    url: string;
    width: number;
    height: number;
    altText: string;
  };
}

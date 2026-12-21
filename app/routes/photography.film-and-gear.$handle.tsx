import {
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router';
import PhotographyPage from '~/components/PhotographyPage';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {fetchGearByHandle, photosForGear} from '~/lib/gear';
import {isBlankGear} from '~/lib/gearVisibility';
import {heroSrcSet, shopifyWidthUrl} from '~/lib/heroImage';
import {fetchAllPhotos} from '~/lib/photographyPageUtils';
import {notFound} from '~/lib/notFound';
import {withPageTitle} from '~/lib/seo';
import {storefrontClientContext} from '~/lib/storefront';
import {photoAlt} from '~/lib/photoAlt';

// The photo shows at most 768px wide (max-w-3xl).
const GEAR_PHOTO_WIDTHS = [400, 600, 800, 1200, 1600];

export async function loader({params, context}: LoaderFunctionArgs) {
  const handle = params.handle ?? '';
  const storefront = context.get(storefrontClientContext);

  const [gear, allPhotos] = await Promise.all([
    fetchGearByHandle(storefront, handle),
    fetchAllPhotos(storefront),
  ]);

  if (!gear) {
    throw await notFound(context, `${handle} not found`);
  }

  // Blank gear (no main_photo, no photo using it) 404s like a draft post.
  if (isBlankGear(gear, allPhotos)) {
    throw await notFound(context, `${handle} not found`);
  }

  const images = photosForGear(allPhotos, gear.type, gear.handle);

  return {
    gear,
    images,
    seo: {
      title: gear.displayName,
      metaTitle: gear.displayName,
      description: gear.summary,
      media: gear.mainPhoto
        ? [{...gear.mainPhoto, altText: gear.displayName}]
        : [],
    },
  };
}

export const meta: MetaFunction<typeof loader> = ({data, matches}) => {
  const rootSeo = (matches as any)[1].data?.seo;
  return getSeoMeta(rootSeo, withPageTitle(data?.seo));
};

export default function Route() {
  const {gear, images: loadedImages} = useLoaderData<typeof loader>();
  // A photo with no alt text of its own is described by the gear it shows.
  const images = loadedImages.map((image) => ({
    ...image,
    alt: photoAlt(image.alt, image.meta, gear.displayName),
  }));

  const Hero = () => (
    <div>
      <h1 className="text-3xl mt-4 font-medium leading-tight max-w-[30ch] text-balance text-[var(--color-fg-blue)]">
        {gear.displayName}
      </h1>
      {gear.mainPhoto && (
        <img
          src={shopifyWidthUrl(gear.mainPhoto.url, 800)}
          srcSet={heroSrcSet(gear.mainPhoto.url, GEAR_PHOTO_WIDTHS)}
          sizes="(min-width: 808px) 768px, calc(100vw - 40px)"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          width={gear.mainPhoto.width || undefined}
          height={gear.mainPhoto.height || undefined}
          alt={gear.displayName}
          className="my-4 block h-auto w-full max-w-3xl rounded-md"
        />
      )}
      {gear.summary && (
        <p className="my-3 max-w-[65ch] text-[var(--color-fg-text)]">
          {gear.summary}
        </p>
      )}
      {gear.bodyHtml && (
        <div
          className="my-3 max-w-[65ch] space-y-3 text-[var(--color-fg-text)] [&_a]:underline"
          dangerouslySetInnerHTML={{__html: gear.bodyHtml}}
        />
      )}
    </div>
  );

  return (
    <div className="xxs:mx-5 2xl:mx-0">
      <PhotographyPage
        images={images}
        HeroContent={Hero}
        emptyState={{
          message: 'No photos of this yet',
          to: '/photography/film-and-gear',
          linkLabel: 'Back to all gear',
        }}
      />
    </div>
  );
}

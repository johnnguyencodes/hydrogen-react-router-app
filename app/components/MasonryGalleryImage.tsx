import {photoAlt} from '~/lib/photoAlt';
import {Image} from '~/lib/hydrogen-classic/Image';
import {clsx} from 'clsx';
import {buildPhotoMetaDataAttributes} from '~/lib/photoMetaDataAttributes';

export function MasonryGalleryImage({
  image,
  className,
  dataFancyboxName,
  priority = false,
}: {
  image: MasonryGalleryImage;
  className: string;
  dataFancyboxName: string;
  /** The likely LCP image: eager and high fetch priority. */
  priority?: boolean;
}) {
  if (!image) return null;

  // Helper to extract span from classes like "lg:col-span-3" or "col-span-12"
  const getSpan = (breakpoint?: string) => {
    // Define the order of breakpoints
    const order = ['2xl', 'xl', 'lg', 'md', 'sm', 'base'];
    const currentIndex = breakpoint ? order.indexOf(breakpoint) : 5;

    // Check the requested breakpoint and then work backwards to find the nearest defined span
    for (let i = currentIndex; i < order.length; i++) {
      const bp = order[i];
      const regex =
        bp === 'base' ? /col-span-(\d+)/ : new RegExp(`${bp}:col-span-(\\d+)`);

      const match = image.className?.match(regex);
      if (match) return parseInt(match[1]);
    }

    return 12; // Final fallback
  };

  // Calculate pixel widths based on your fixed container widths
  // Formula: (ContainerWidth / 12) * Span
  const w2xl = Math.round((1400 / 12) * getSpan('2xl'));
  const wxl = Math.round((1280 / 12) * getSpan('xl'));
  const wlg = Math.round((1024 / 12) * getSpan('lg'));
  const wmd = Math.round((768 / 12) * getSpan('md'));
  const wsm = Math.round((640 / 12) * getSpan('sm'));
  const wxs = Math.round((375 / 12) * getSpan());

  // Build the stepped sizes string
  // Browser reads this from left to right and stops at the first match
  const sizesString = [
    `(min-width: 1400px) ${w2xl}px`,
    `(min-width: 1280px) ${wxl}px`,
    `(min-width: 1024px) ${wlg}px`,
    `(min-width: 768px) ${wmd}px`,
    `(min-width: 640px) ${wsm}px`,
    `${wxs}px`,
  ].join(', ');

  return (
    <div className="product-image h-full w-full">
      <a
        data-fancybox={dataFancyboxName}
        href={image.image.url}
        {...buildPhotoMetaDataAttributes(image.meta)}
      >
        <Image
          data={image.image}
          alt={photoAlt(image.alt, image.meta)}
          className={className}
          sizes={sizesString}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
        />
      </a>
    </div>
  );
}

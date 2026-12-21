import {Image} from '~/lib/hydrogen-classic/Image';
import {clsx} from 'clsx';
import {photoAlt} from '~/lib/photoAlt';
import {buildPhotoMetaDataAttributes} from '~/lib/photoMetaDataAttributes';

export function PhotographyGridImage({
  image,
  id,
  className,
  height,
  width,
  priority = false,
}: PhotographyImageProps) {
  if (!image) {
    return <div className="product-image"></div>;
  }

  return (
    <div className="product-image cursor-zoom-in">
      <a
        data-fancybox="gallery"
        href={image.image.url}
        data-lazy-src={image.image.url}
        {...buildPhotoMetaDataAttributes(image.meta)}
      >
        <Image
          id={id}
          alt={photoAlt(image.alt, image.meta)}
          aspectRatio={`${width} / ${height}`}
          data={image.image}
          className={(clsx('w-full h-full object-cover'), className)}
          sizes={`${width}px`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
        ></Image>
      </a>
    </div>
  );
}

import {Image} from '~/lib/hydrogen-classic/Image';
import {clsx} from 'clsx';

export function ProductImage({
  image,
  alt,
  id,
  className,
  sizes,
}: ProductImageProps) {
  if (!image) {
    return <div className="product-image"></div>;
  }

  return (
    <div className="product-image cursor-zoom-in">
      <a
        data-fancybox="gallery"
        href={image.url}
        data-lazy-src={image.url}
      >
        <div className="overflow-hidden rounded-md transform-gpu">
          <Image
            id={id}
            alt={alt || 'Product Image'}
            aspectRatio="1/1"
            data={image}
            className={clsx(className)}
            sizes={sizes}
            loading="lazy"
          ></Image>
        </div>
      </a>
    </div>
  );
}

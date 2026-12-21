import {Link} from 'react-router';
import type {ProductItemFragment} from '~/routes/plants.collections.$handle';
import type {CollectionItemFragment} from '~/routes/collections.all';
import {Image} from '~/lib/hydrogen-classic/Image';
import {formatTimeStampToMDY, isRecentlyUpdated} from '~/lib/plantPageUtils';
import {Badge} from '~/components/ui/badge';

export function ProductItem({
  product,
  loading,
}: {
  product: CollectionItemFragment | ProductItemFragment;
  loading?: 'eager' | 'lazy';
}) {
  const image = product.featuredImage;
  const updatedAt = 'updatedAt' in product ? product.updatedAt : undefined;

  return (
    <Link
      className="product-item group relative block w-full"
      key={product.id}
      prefetch="intent"
      to={`/plants/${product.handle}`}
    >
      {image && (
        <div className="overflow-hidden rounded-md transform-gpu">
          <Image
            alt={image.altText || product.title}
            aspectRatio="1/1"
            data={image}
            loading={loading}
            sizes="(min-width: 1536px) 335px, (min-width: 1280px) calc((100vw - 100px) / 4), (min-width: 1024px) calc((100vw - 80px) / 3), (min-width: 640px) calc((100vw - 60px) / 2), calc((100vw - 52px) / 2)"
            className="group-hover:brightness-90"
          />
        </div>
      )}
      {isRecentlyUpdated(updatedAt) && (
        <Badge variant="new" className="absolute top-2 left-2">
          New
        </Badge>
      )}
      <div className="pt-2">
        <h4 className="text-sm sm:text-xl break-words font-medium text-[var(--color-fg-blue)]">
          {product.title}
        </h4>
        {updatedAt ? (
          <div className="pt-1">
            <p className="text-[var(--color-fg-text)]">
              {formatTimeStampToMDY(updatedAt)}
            </p>
          </div>
        ) : null}
      </div>
    </Link>
  );
}

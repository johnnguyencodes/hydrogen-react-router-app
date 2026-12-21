import {Suspense} from 'react';
import type {FeaturedProductsQuery} from '~/routes/plants._index';
import {Await, Link} from 'react-router';
import {ArrowRight} from 'lucide-react';
import {PlantCard} from './PlantCard';
import {EmptyState} from '~/components/EmptyState';
import {Button} from '~/components/ui/button';

export function PlantLastUpdated({
  products,
}: {
  products: Promise<FeaturedProductsQuery | null>;
}) {
  return (
    <div className="featured-products mb-10 2xl:mb-16">
      <div className="flex flex-row mb-5 justify-between items-center">
        <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
          Featured Plants
        </h2>
        <Button asChild variant="pill">
          <Link to="/plants/collections/all-plants">
            See all plants
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <Suspense fallback={<div>Loading...</div>}>
        <Await resolve={products}>
          {(response) => {
            const products = response?.products.nodes ?? [];
            if (products.length === 0) {
              return (
                <EmptyState
                  message="No plants yet"
                  to="/"
                  linkLabel="Back to home"
                />
              );
            }
            return (
              <div className="featured-products-container flex-shrink-0 lg:inline lg:max-w-[350px] xl:max-w-[650px]">
                <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                  {products.map((product) => (
                    <PlantCard {...product} key={product.id} />
                  ))}
                </div>
              </div>
            );
          }}
        </Await>
      </Suspense>
    </div>
  );
}

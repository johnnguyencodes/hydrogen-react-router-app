import {Heart, Share} from 'lucide-react';
import {Button} from './ui/button';

export function PlantPageTitle({
  productTitle,
  hasCarousel,
}: PlantPageTitleProps) {
  return (
    <div
      className={
        hasCarousel ? 'lg:col-start-2 lg:row-start-1' : 'lg:row-start-1'
      }
    >
      <div className="hidden justify-end">
        <Button size="sm" className="mr-3">
          <Heart />
        </Button>
        <Button size="sm">
          <Share />
        </Button>
      </div>
      <h1 className="text-3xl mt-4 font-medium leading-tight max-w-[30ch] text-balance text-[var(--color-fg-blue)]">
        {productTitle}
      </h1>
    </div>
  );
}

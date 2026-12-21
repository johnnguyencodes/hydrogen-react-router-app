import type React from 'react';
import {HERO_SIZES, heroSrcSet, shopifyWidthUrl} from '~/lib/heroImage';

/**
 * A hero slide with text on a photo. Pass the photo URL, and the height and
 * layout in `className`. The photo is a real `<img>` (object-fit cover, so it
 * crops like the old background) with a Shopify srcset. `priority` marks the
 * first, visible slide: eager and high fetch priority. Other slides are lazy.
 * `photoClassName` sets the crop, for example `object-[center_85%]`.
 * The `before:` layer shades the photo, more at the bottom, so white text
 * stays readable; `isolate` and the negative z-indexes keep photo and shade
 * under the text.
 */
export function HeroSlide({
  className,
  photo,
  photoClassName = 'object-center',
  priority = false,
  shade = true,
  children,
}: {
  className: string;
  photo: string;
  photoClassName?: string;
  priority?: boolean;
  /** Set false for a photo with no gradient over it. */
  shade?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative isolate flex text-white ${shade ? 'before:absolute before:inset-0 before:-z-10 before:bg-linear-to-t before:from-black/55 before:to-black/25' : ''} ${className}`}
    >
      <img
        src={shopifyWidthUrl(photo, 1280)}
        srcSet={heroSrcSet(photo)}
        sizes={HERO_SIZES}
        alt=""
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={`absolute inset-0 -z-20 h-full w-full object-cover ${photoClassName}`}
      />
      {children}
    </div>
  );
}

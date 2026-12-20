import type React from 'react';
import {useEffect, useState} from 'react';
import {cn} from '~/lib/utils';

interface CarouselProps {
  items: React.ReactNode[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
}

export default function HeroCarousel({
  items,
  autoPlay,
  autoPlayInterval,
}: CarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  useEffect(() => {
    if (!autoPlay) return; // Only run if autoplay is enabled

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, autoPlayInterval);

    return () => clearInterval(interval); // Cleanup on unmount
  }, [autoPlay, autoPlayInterval, items.length]);

  return (
    // The side margins undo the page wrapper's 20px gutter and, past the 1400px
    // page column, grow to the window edge (2xl: at most 80px past the column).
    // 50cqw is half the window without the scrollbar; see the container in root.tsx.
    <div className="relative xxs:-mx-5 xxs:rounded-none xl:mx-[calc(-20px-max(0px,50cqw-700px))] overflow-hidden 2xl:mx-[calc(-1*clamp(0px,50cqw-700px,80px))] 2xl:mb-16 first:2xl:mt-10 2xl:rounded-t-lg 2xl:rounded-b-lg">
      {/* Carousel Content */}
      <div className="overflow-hidden rounded-lg xl:rounded-none 2xl:rounded-lg">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{transform: `translateX(-${currentIndex * 100}%)`}}
        >
          {items.map((item, index) => (
            <div key={index} className="min-w-full">
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Dot Navigation */}
      {items.length > 1 && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex">
          {items.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className="group flex size-11 items-center justify-center hover:cursor-pointer"
              aria-label={`Go to slide ${index + 1}`}
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-all duration-300',
                  currentIndex === index
                    ? 'w-8 bg-[var(--color-bg-dim)]'
                    : 'w-2 bg-[var(--color-bg-dim)]/30 group-hover:bg-[var(--color-bg-dim)]/50',
                )}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

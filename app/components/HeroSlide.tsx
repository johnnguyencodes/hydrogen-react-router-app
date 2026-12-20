import type React from 'react';

/**
 * A hero slide with text on a photo. Pass the photo, height and layout in
 * `className`. The `before:` layer shades the photo, more at the bottom, so
 * white text stays readable; `isolate` and `-z-10` keep it under the text.
 */
export function HeroSlide({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative isolate flex bg-cover text-white before:absolute before:inset-0 before:-z-10 before:bg-linear-to-t before:from-black/55 before:to-black/25 ${className}`}
    >
      {children}
    </div>
  );
}

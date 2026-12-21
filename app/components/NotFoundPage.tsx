import {Link} from 'react-router';
import {Image} from '~/lib/hydrogen-classic/Image';
import type {NotFoundPhoto} from '~/lib/notFound';

export const NOT_FOUND_LINKS = [
  {to: '/plants', label: 'Plants'},
  {to: '/photography/journal', label: 'Blog'},
  {to: '/photography/film-and-gear', label: 'Gear'},
  {to: '/', label: 'Home'},
] as const;

/** The site's 404 page, shown inside the normal header and footer. */
export function NotFoundPage({photo}: {photo: NotFoundPhoto | null}) {
  return (
    <div className="not-found xxs:mx-5 2xl:mx-0 pb-10">
      <h1 className="text-3xl mt-4 font-medium leading-tight max-w-[30ch] text-balance text-[var(--color-fg-blue)]">
        This page wandered off
      </h1>
      <p className="mt-2 max-w-[65ch] text-[var(--color-fg-text)]">
        Nothing lives at this address. Maybe one of these will help.
      </p>
      <nav aria-label="Pages" className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {NOT_FOUND_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="text-lg text-[var(--color-fg-blue)] underline underline-offset-2"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      {photo ? (
        <div className="mt-6 max-w-md overflow-hidden rounded-md">
          <Image
            data={{
              url: photo.url,
              altText: photo.alt,
              width: photo.width,
              height: photo.height,
            }}
            alt={photo.alt}
            aspectRatio="1/1"
            sizes="(min-width: 45em) 28rem, 100vw"
            className="block w-full h-auto object-cover"
          />
        </div>
      ) : null}
    </div>
  );
}

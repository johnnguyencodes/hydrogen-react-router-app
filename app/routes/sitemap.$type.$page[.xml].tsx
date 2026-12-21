import type {Route} from './+types/sitemap.$type.$page[.xml]';
import {getSitemap} from '~/lib/sitemap';
import {GEAR_TYPES, fetchAllGearOfType} from '~/lib/gear';
import {isBlankGear} from '~/lib/gearVisibility';
import {fetchAllPhotos} from '~/lib/photographyPageUtils';
import {storefrontClientContext} from '~/lib/storefront';

export async function loader({request, params, context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontClientContext);
  const response = await getSitemap({
    storefront,
    request,
    params,
    locales: ['EN-US', 'EN-CA', 'FR-CA'],
    // Gear with no main_photo and no photo using it has no page (404), so it
    // stays out of the metaobject sitemap.
    filterItems: async (type, items) => {
      if (type !== 'metaObjects') return items;
      const [photos, ...lists] = await Promise.all([
        fetchAllPhotos(storefront),
        ...GEAR_TYPES.map((t) => fetchAllGearOfType(storefront, t)),
      ]);
      const blank = new Set(
        lists
          .flat()
          .filter((entry) => isBlankGear(entry, photos))
          .map((entry) => `${entry.type}:${entry.handle}`),
      );
      return items.filter((item) => !blank.has(`${item.type}:${item.handle}`));
    },
    getLink: ({type, baseUrl, handle, locale}) => {
      const path = type === 'collections' ? `plants/collections` : type;
      if (!locale) return `${baseUrl}/${path}/${handle}`;
      return `${baseUrl}/${locale}/${path}/${handle}`;
    },
  });

  response.headers.set('Cache-Control', `max-age=${60 * 60 * 24}`);

  return response;
}

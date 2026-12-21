import type {Route} from './+types/[rss.xml]';
import {buildRssXml} from '~/lib/rss';
import {
  FEED_DESCRIPTION,
  FEED_PATH,
  FEED_TITLE,
  SITE_URL,
  loadRssItems,
} from '~/lib/rssFeed';
import {storefrontClientContext} from '~/lib/storefront';

export async function loader({context}: Route.LoaderArgs) {
  const items = await loadRssItems(context.get(storefrontClientContext));
  const xml = buildRssXml(
    {
      title: FEED_TITLE,
      link: SITE_URL,
      description: FEED_DESCRIPTION,
      language: 'en-us',
      selfUrl: `${SITE_URL}${FEED_PATH}`,
      lastBuildDate: new Date(),
    },
    items,
  );
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': `max-age=${60 * 60 * 24}`,
    },
  });
}

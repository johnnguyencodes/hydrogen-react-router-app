import {useEffect, useMemo, useState} from 'react';
import {Link, useFetcher} from 'react-router';
import {Image} from '~/lib/hydrogen-classic/Image';
import {buttonVariants} from '~/components/ui/button';
import {cn} from '~/lib/utils';
import {formatLongDate} from '~/lib/plantPageUtils';
import {useLoadMoreOnScroll} from '~/lib/useLoadMoreOnScroll';
import {
  FEED_COLUMN_WIDTH,
  FEED_LABELS,
  appendFeedPage,
  placeInColumns,
  type FeedItem,
  type FeedPage,
} from '~/lib/homepageFeed';

export function HomepageFeedCard({
  item,
  order,
}: {
  item: FeedItem;
  /** Reading position; orders the cards when the stacks collapse to one column. */
  order?: number;
}) {
  const {image} = item;
  return (
    <Link to={item.href} className="block" style={{order}}>
      <article className="flex flex-col rounded-md bg-[var(--color-bg-2)] mb-3">
        <div className="px-4 py-2 flex flex-col flex-1">
          <h3 className="text-xl font-semibold text-[var(--color-fg-blue)]">
            {item.title}
          </h3>
          <p className="mt-1 text-xs tracking-wide uppercase text-[color-mix(in_oklab,var(--color-fg-text)_70%,transparent)]">
            {FEED_LABELS[item.kind]} · {formatLongDate(item.date)}
          </p>
        </div>
        {image ? (
          <div className="w-full">
            <Image
              data={image}
              aspectRatio={
                image.width > 0 && image.height > 0
                  ? `${image.width}/${image.height}`
                  : undefined
              }
              sizes="(min-width: 45em) 20vw, 50vw"
              className="block w-full h-auto object-contain"
            />
          </div>
        ) : null}
        {item.excerpt ? (
          <div className="px-4 pt-2 pb-3 flex flex-col flex-1">
            <p className="text-[var(--color-fg-text)]">{item.excerpt}</p>
          </div>
        ) : null}
      </article>
    </Link>
  );
}

/**
 * The homepage feed: the first page comes from the loader, later pages load
 * from `/?index&after=<cursor>` as the "Load more" link scrolls into view.
 * Without JavaScript the link is a plain link to the next page.
 */
export function HomepageFeed({initial}: {initial: FeedPage}) {
  const fetcher = useFetcher<{feed: FeedPage}>();
  const [items, setItems] = useState(initial.items);
  const [nextCursor, setNextCursor] = useState(initial.nextCursor);

  useEffect(() => {
    const page = fetcher.data?.feed;
    if (!page) return;
    setItems((shown) => appendFeedPage(shown, page.items));
    setNextCursor(page.nextCursor);
  }, [fetcher.data]);

  // Shortest-column placement from estimated heights: deterministic, so the
  // server and client agree, and appended pages never move earlier cards.
  const {twoColumns, threeColumns, position} = useMemo(
    () => ({
      twoColumns: placeInColumns(items, 2, FEED_COLUMN_WIDTH[2]),
      threeColumns: placeInColumns(items, 3, FEED_COLUMN_WIDTH[3]),
      position: new Map(items.map((item, index) => [item.key, index])),
    }),
    [items],
  );

  const loading = fetcher.state !== 'idle';
  const loadMoreRef = useLoadMoreOnScroll(!loading, nextCursor);
  const nextHref = nextCursor
    ? `/?${new URLSearchParams({after: nextCursor}).toString()}`
    : null;

  return (
    <div className="article-posts w-full min-w-0">
      {/* Below md: one column in reading order (the stacks are display:
          contents, cards sorted by `order`). md: the two stacks. */}
      <div className="flex flex-col md:flex-row md:items-start gap-x-3 lg:hidden">
        {twoColumns.map((stack, column) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={column}
            className="contents md:flex md:flex-col md:flex-1 md:min-w-0"
          >
            {stack.map((item) => (
              <HomepageFeedCard
                key={item.key}
                item={item}
                order={position.get(item.key)}
              />
            ))}
          </div>
        ))}
      </div>
      {/* lg and up: the three stacks. */}
      <div className="hidden lg:flex lg:items-start gap-x-3">
        {threeColumns.map((stack, column) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={column} className="flex flex-col flex-1 min-w-0">
            {stack.map((item) => (
              <HomepageFeedCard key={item.key} item={item} />
            ))}
          </div>
        ))}
      </div>
      {nextHref && nextCursor ? (
        <div ref={loadMoreRef} className="flex justify-center mt-5 mb-4">
          <Link
            to={nextHref}
            preventScrollReset
            className={cn(buttonVariants({variant: 'pill'}))}
            onClick={(event) => {
              event.preventDefault();
              if (loading) return;
              void fetcher.load(
                `/?${new URLSearchParams({index: '', after: nextCursor}).toString()}`,
              );
            }}
          >
            {loading ? 'Loading...' : 'Load more ↓'}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

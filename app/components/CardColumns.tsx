import {useMemo, type ReactNode} from 'react';
import {
  FEED_COLUMN_WIDTH,
  placeInColumns,
  type FeedItem,
} from '~/lib/homepageFeed';

type Card = Pick<FeedItem, 'key' | 'title' | 'excerpt' | 'image'>;

/**
 * Cards in 1, 2 or 3 columns (below md, md, lg and up), newest first across
 * the row and then each next card to the shortest column. Placement comes from
 * estimated heights, so the server and client agree and nothing moves after
 * hydration. Used by the homepage feed and every post card list.
 */
export function CardColumns<T extends Card>({
  items,
  renderCard,
}: {
  items: T[];
  /** `order` is set below md, where the stacks collapse to one column. */
  renderCard: (item: T, order?: number) => ReactNode;
}) {
  const {twoColumns, threeColumns, position} = useMemo(
    () => ({
      twoColumns: placeInColumns(items, 2, FEED_COLUMN_WIDTH[2]),
      threeColumns: placeInColumns(items, 3, FEED_COLUMN_WIDTH[3]),
      position: new Map(items.map((item, index) => [item.key, index])),
    }),
    [items],
  );

  return (
    <>
      {/* Below md: one column in reading order (the stacks are display:
          contents, cards sorted by `order`). md: the two stacks. */}
      <div className="flex flex-col md:flex-row md:items-start gap-x-3 lg:hidden">
        {twoColumns.map((stack, column) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={column}
            className="contents md:flex md:flex-col md:flex-1 md:min-w-0"
          >
            {stack.map((item) => renderCard(item, position.get(item.key)))}
          </div>
        ))}
      </div>
      {/* lg and up: the three stacks. */}
      <div className="hidden lg:flex lg:items-start gap-x-3">
        {threeColumns.map((stack, column) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={column} className="flex flex-col flex-1 min-w-0">
            {stack.map((item) => renderCard(item))}
          </div>
        ))}
      </div>
    </>
  );
}

import {
  AnalyticsEvent,
  type AnalyticsEventMap,
  type AnalyticsEventName,
} from '@shopify/hydrogen';
import {useCartAnalytics} from '@shopify/hydrogen/react';
import {useEffect} from 'react';
import {useLocation} from 'react-router';

/**
 * Publishes `page_viewed` on every navigation. Classic Hydrogen's
 * `<Analytics.Provider>` did this automatically.
 */
export function PageViewedTracker() {
  const location = useLocation();
  const pageKey = `${location.pathname}${location.search}`;

  useEffect(() => {
    window.Shopify?.analytics?.publish(AnalyticsEvent.PAGE_VIEWED);
  }, [pageKey]);

  return null;
}

/** Publishes the cart events (`product_added_to_cart`, ...) from the cart store. */
export function CartAnalyticsTracker() {
  useCartAnalytics();
  return null;
}

type ViewPayload<E extends AnalyticsEventName> = AnalyticsEventMap[E];

/**
 * Publishes a view event on mount and whenever its data changes, like classic
 * Hydrogen's `<Analytics.ProductView>`, `<Analytics.CollectionView>` and
 * `<Analytics.SearchView>`.
 */
function useViewedEvent<
  E extends
    | typeof AnalyticsEvent.PRODUCT_VIEWED
    | typeof AnalyticsEvent.COLLECTION_VIEWED
    | typeof AnalyticsEvent.SEARCH_VIEWED,
>(event: E, data: ViewPayload<E>) {
  const dataKey = JSON.stringify(data);

  useEffect(() => {
    window.Shopify?.analytics?.publish(
      event,
      JSON.parse(dataKey) as ViewPayload<E>,
    );
  }, [event, dataKey]);
}

export function ProductViewedTracker({
  data,
}: {
  data: ViewPayload<typeof AnalyticsEvent.PRODUCT_VIEWED>;
}) {
  useViewedEvent(AnalyticsEvent.PRODUCT_VIEWED, data);
  return null;
}

export function CollectionViewedTracker({
  data,
}: {
  data: ViewPayload<typeof AnalyticsEvent.COLLECTION_VIEWED>;
}) {
  useViewedEvent(AnalyticsEvent.COLLECTION_VIEWED, data);
  return null;
}

export function SearchViewedTracker({
  data,
}: {
  data: ViewPayload<typeof AnalyticsEvent.SEARCH_VIEWED>;
}) {
  useViewedEvent(AnalyticsEvent.SEARCH_VIEWED, data);
  return null;
}

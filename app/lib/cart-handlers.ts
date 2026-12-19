import {createCartServerHandlers} from '@shopify/hydrogen';

/**
 * Owns `GET`/`POST /api/cart`, cart and buy permalinks, and `/discount/:code`.
 * Registered in the root middleware through `handleShopifyRoutes`.
 */
export const cartHandlers = createCartServerHandlers({
  rateLimitHandling: 'response',
});

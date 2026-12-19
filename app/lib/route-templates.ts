import {defineShopifyRouteTemplates} from '@shopify/hydrogen';

/**
 * Maps Shopify resources to this app's URLs. Used by `handleShopifyRoutes`,
 * `handleShopifyRedirects`, and `<ShopifyScripts>`.
 */
export const routeTemplates = defineShopifyRouteTemplates({
  productInCollection: '/products/:productHandle',
});

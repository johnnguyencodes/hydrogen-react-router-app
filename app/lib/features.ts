// Master flag for the shop. When false, commerce URLs are redirected away by
// getCommerceRedirect() in the root middleware before any Shopify client is
// created. No commerce code is deleted while this is false.
export const COMMERCE_ENABLED = false;

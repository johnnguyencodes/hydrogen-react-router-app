// Master flag for the shop. When false, commerce URLs are redirected away by
// getCommerceRedirect() in the root middleware before any Shopify client is
// created. No commerce code is deleted while this is false.
export const COMMERCE_ENABLED = false;

// Sections with no content yet: their URLs redirect to the homepage and their
// header links are hidden. Removing an entry from this list brings the section
// back (menu link and URL).
export const HIDDEN_SECTIONS: readonly string[] = [
  'trails',
  'web-dev',
  'curios',
];

/**
 * Vendored from classic Hydrogen (packages/hydrogen/src/seo/escape.ts, @shopify/hydrogen 2026.4.9,
 * MIT License, Copyright 2023-present Shopify Inc.).
 *
 * Hydrogen 2026.10 no longer ships this helper. It is kept here unchanged
 * except for imports so the site renders exactly as it did before the
 * migration.
 */
// This is taken from remix: https://github.com/remix-run/remix/blob/main/packages/remix-server-runtime/markup.ts

const ESCAPE_LOOKUP: {[match: string]: string} = {
  '&': '\\u0026',
  '>': '\\u003e',
  '<': '\\u003c',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

const ESCAPE_REGEX = /[&><\u2028\u2029]/g;

export function escapeHtml(html: string) {
  return html.replace(ESCAPE_REGEX, (match) => ESCAPE_LOOKUP[match]);
}

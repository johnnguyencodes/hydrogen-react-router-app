export const SITE_NAME = 'John Nguyen Codes';

/**
 * Builds the document title for a page: "<Page> · John Nguyen Codes" for any
 * page about one thing, and just "John Nguyen Codes" for the homepage.
 */
export function pageTitle(page?: string): string {
  if (!page) return SITE_NAME;
  return `${page} · ${SITE_NAME}`;
}

/**
 * Minimal meta array for routes without a Shopify seo object: one <title> and,
 * when there is one, a meta description.
 */
export function pageMeta({
  title,
  description,
}: {
  title?: string;
  description?: string;
}): Array<Record<string, string>> {
  const meta: Array<Record<string, string>> = [{title: pageTitle(title)}];
  if (description) {
    meta.push({name: 'description', content: description});
  }
  return meta;
}
export const NOT_FOUND_TITLE = 'Page not found';

/**
 * Prepares a page's seo object for getSeoMeta: formats the title, preferring
 * metaTitle/metaDescription over the text shown on the page. No seo object
 * means the loader threw, so the page is titled "Page not found".
 */
export function withPageTitle<
  T extends {
    title?: string | null;
    description?: string | null;
    metaTitle?: string;
    metaDescription?: string;
  },
>(seo: T | null | undefined) {
  if (!seo) return {title: pageTitle(NOT_FOUND_TITLE)};
  return {
    ...seo,
    title: pageTitle(seo.metaTitle ?? seo.title ?? undefined),
    description: seo.metaDescription ?? seo.description ?? undefined,
  };
}

/** Plain-text meta description cut from an HTML body. */
export function toDescription(html: string | null | undefined): string {
  const text = (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= 155) return text;
  return `${text.slice(0, 154).replace(/\s+\S*$/, '')}…`;
}

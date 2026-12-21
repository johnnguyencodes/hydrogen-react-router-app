/**
 * The old date-based journal URLs, and where each one lives now. Taken from the
 * posts' `redirect_from` in the metafield editor content.
 *
 * `javascript-for-beginners` (2025-08-22) is a hidden draft, so its slug 404s;
 * its old URL goes to the journal index instead.
 */
export const LEGACY_REDIRECTS: Record<string, string> = {
  '/photography/20250822': '/photography/journal',
  '/photography/20251004': '/photography/journal/first-two-rolls',
  '/photography/20251025': '/photography/journal/first-d850-pictures',
  '/photography/20251113': '/photography/journal/first-landscapes',
};

/** A 301 for an old URL (trailing slash tolerated, query string kept), else null. */
export function getLegacyRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const path =
    url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  const target = Object.hasOwn(LEGACY_REDIRECTS, path)
    ? LEGACY_REDIRECTS[path]
    : undefined;
  if (!target) return null;
  return new Response(null, {
    status: 301,
    headers: {Location: `${target}${url.search}`},
  });
}

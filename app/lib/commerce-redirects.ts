import {COMMERCE_ENABLED} from './features';

function redirectHome(): Response {
  return new Response(null, {status: 302, headers: {Location: '/'}});
}

export function getCommerceRedirect(
  request: Request,
  commerceEnabled: boolean = COMMERCE_ENABLED,
): Response | null {
  if (commerceEnabled) return null;

  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter((part) => part !== '');
  const segments = parts.map((part) => part.toLowerCase());
  const [first, second] = segments;

  if (first === 'products' && segments.length === 2) {
    return new Response(null, {
      status: 301,
      headers: {Location: `/plants/${parts[1]}${url.search}`},
    });
  }

  if (
    first === 'cart' ||
    first === 'account' ||
    first === 'account_' ||
    (first === 'search' && segments.length === 1) ||
    (first === 'collections' && second === 'all' && segments.length === 2) ||
    (first === 'discount' && segments.length === 2)
  ) {
    return redirectHome();
  }

  return null;
}

import {
  type CacheInstance,
  createShopifyRequestContext,
  createStorefrontClient,
  type CachingStrategy,
  type PublicStorefrontClient,
  type RequestScopedPrivateStorefrontClient,
} from '@shopify/hydrogen';
import {createContext} from 'react-router';

import type {Env} from '~/lib/env';
import {getBuyerIp, getStoreDomain, i18n, shouldUseMockShop} from '~/lib/shop';

// The bare client types default `Extra` to `{}`, which drops the per-call
// `cache` option from `graphql()`. Carry it through the alias instead.
type CacheOptions = {cache?: CachingStrategy};

export type RequestStorefrontClient =
  | RequestScopedPrivateStorefrontClient<CacheOptions>
  | PublicStorefrontClient<CacheOptions>;

/** The request-scoped Storefront API client, set by the root middleware. */
export const storefrontClientContext = createContext<RequestStorefrontClient>();

/**
 * Creates the Storefront API client for one request:
 * - mock.shop (tokenless public client) when `MOCK_SHOP=1` or no store domain,
 * - the private client when a private token is set (what Oxygen injects),
 * - otherwise the public client against the real store.
 */
export function createRequestStorefrontClient(
  request: Request,
  env: Env,
  cache: CacheInstance,
  waitUntil: ExecutionContext['waitUntil'],
): RequestStorefrontClient {
  if (shouldUseMockShop(env)) {
    return createStorefrontClient({
      type: 'public',
      requestContext: createShopifyRequestContext({request, i18n}),
      config: {storeDomain: getStoreDomain(env), cache, waitUntil},
    });
  }

  if (env.PRIVATE_STOREFRONT_API_TOKEN) {
    return createStorefrontClient({
      type: 'private',
      requestContext: createShopifyRequestContext({
        request,
        i18n,
        buyerIp: getBuyerIp(request.headers),
      }),
      config: {
        storeDomain: getStoreDomain(env),
        privateStorefrontToken: env.PRIVATE_STOREFRONT_API_TOKEN,
        storefrontId: env.PUBLIC_STOREFRONT_ID,
        cache,
        waitUntil,
      },
    });
  }

  return createStorefrontClient({
    type: 'public',
    requestContext: createShopifyRequestContext({request, i18n}),
    config: {
      storeDomain: getStoreDomain(env),
      publicStorefrontToken: env.PUBLIC_STOREFRONT_API_TOKEN,
      storefrontId: env.PUBLIC_STOREFRONT_ID,
      cache,
      waitUntil,
    },
  });
}

/**
 * Converts a `graphql()` result into the shape classic Hydrogen's
 * `storefront.query()` returned: the query data with any GraphQL `errors`
 * merged in. GraphQL errors don't throw (transport errors still do) and are
 * logged in development, as classic Hydrogen did. Existing loaders keep their
 * destructuring and null checks unchanged.
 */
export function classicResult<
  Result extends {data: unknown; errors?: readonly unknown[] | undefined},
>(result: Result): NonNullable<Result['data']> & {errors?: Result['errors']} {
  if (result.errors && process.env.NODE_ENV !== 'production') {
    console.error(result.errors);
  }
  return {
    ...(result.data as NonNullable<Result['data']>),
    ...(result.errors && {errors: result.errors}),
  };
}

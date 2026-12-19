import {
  Cache,
  defineShopifyI18n,
  type ShopAnalytics,
  type ShopifyScriptsShop,
} from '@shopify/hydrogen';

import type {Env} from '~/lib/env';

/**
 * Single-locale storefront: every request resolves to US / English, the same
 * locale the classic Hydrogen context used.
 */
export const i18n = defineShopifyI18n({
  defaultLocale: {country: 'US', language: 'EN'},
});

/**
 * Classic Hydrogen cached every `storefront.query()` that didn't pass a
 * `cache` option with this strategy (`CacheDefault`). The 2026.10 client
 * caches nothing unless asked, so queries that relied on the default pass this
 * to keep the same caching.
 */
export const CacheDefault = () =>
  Cache({maxAge: 1, staleWhileRevalidate: 86399});

export const MOCK_SHOP_DOMAIN = 'mock.shop';

/**
 * The tokenless mock.shop demo is used only when `MOCK_SHOP=1` or no store
 * domain is configured (for example local dev without a `.env`). A real store
 * without a private token uses the public client against that store.
 */
export function shouldUseMockShop(
  env: Pick<Env, 'MOCK_SHOP' | 'PUBLIC_STORE_DOMAIN'>,
): boolean {
  return env.MOCK_SHOP === '1' || !env.PUBLIC_STORE_DOMAIN;
}

/** The Storefront API domain this request talks to. */
export function getStoreDomain(
  env: Pick<Env, 'MOCK_SHOP' | 'PUBLIC_STORE_DOMAIN'>,
): string {
  return shouldUseMockShop(env)
    ? MOCK_SHOP_DOMAIN
    : (env.PUBLIC_STORE_DOMAIN as string);
}

/**
 * Shop identity for `<ShopifyScripts>` and analytics. Shopify analytics only
 * load for a real store with a storefront ID (`hydrogen` channel); otherwise
 * events stay local (`headless`).
 */
export type ShopIdentity = {
  scriptShop: ShopifyScriptsShop;
  analyticsShop: ShopAnalytics;
  shopifyAnalytics: boolean;
};

export function resolveShopIdentity(env: Env, shopId: string): ShopIdentity {
  const myshopifyDomain = getStoreDomain(env);
  const storefrontId = shouldUseMockShop(env)
    ? ''
    : (env.PUBLIC_STOREFRONT_ID ?? '');

  return {
    scriptShop: {shopId, storefrontId, myshopifyDomain},
    analyticsShop: storefrontId
      ? {shopId, channel: 'hydrogen', storefrontId}
      : {shopId, channel: 'headless'},
    shopifyAnalytics: storefrontId !== '',
  };
}

/**
 * The classic root loader set `withPrivacyBanner: false`, so the storefront
 * keeps using Shopify's Customer Privacy API without showing a banner.
 */
export const analyticsConsent = {mode: 'no-banner'} as const;

/**
 * Buyer IP for private Storefront clients (Shopify uses it for bot and abuse
 * signals). Falls back to localhost in development and throws in production
 * when no trusted header is present.
 */
const BUYER_IP_HEADERS = [
  'oxygen-buyer-ip',
  'cf-connecting-ip',
  'x-forwarded-for',
] as const;

export function getBuyerIp(headers: Pick<Headers, 'get'>): string {
  for (const header of BUYER_IP_HEADERS) {
    const ip = headers.get(header)?.split(',')[0]?.trim();
    if (ip) return ip;
  }
  if (process.env.NODE_ENV !== 'production') return '127.0.0.1';
  throw new Error(
    `${BUYER_IP_HEADERS.join(', ')} is required for private Storefront API clients`,
  );
}

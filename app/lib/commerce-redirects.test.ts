import {describe, expect, it} from 'vitest';

import {getCommerceRedirect} from './commerce-redirects';
import {COMMERCE_ENABLED} from './features';

function makeRequest(path: string): Request {
  return new Request(`https://example.com${path}`);
}

describe('getCommerceRedirect', () => {
  it('returns null for everything when commerce is enabled', () => {
    expect(getCommerceRedirect(makeRequest('/cart'), true)).toBeNull();
    expect(getCommerceRedirect(makeRequest('/products/fern'), true)).toBeNull();
    expect(getCommerceRedirect(makeRequest('/search'), true)).toBeNull();
  });

  it('defaults to the COMMERCE_ENABLED flag', () => {
    expect(COMMERCE_ENABLED).toBe(false);
    expect(getCommerceRedirect(makeRequest('/cart'))).not.toBeNull();
  });

  describe('products', () => {
    it.each([
      ['/products/big-fern', '/plants/big-fern'],
      ['/products/Big-Fern', '/plants/Big-Fern'],
      ['/PRODUCTS/Big-Fern', '/plants/Big-Fern'],
      ['/products/big-fern/', '/plants/big-fern'],
      ['/products/big-fern?ref=1', '/plants/big-fern?ref=1'],
      ['/products/big-fern?a=1&b=2', '/plants/big-fern?a=1&b=2'],
    ])('301 %s -> %s', (path, location) => {
      const response = getCommerceRedirect(makeRequest(path));
      expect(response?.status).toBe(301);
      expect(response?.headers.get('Location')).toBe(location);
    });

    it.each(['/products', '/products/', '/products/a/b'])(
      'does not redirect %s',
      (path) => {
        expect(getCommerceRedirect(makeRequest(path))).toBeNull();
      },
    );
  });

  describe('redirects to /', () => {
    it.each([
      '/cart',
      '/cart/',
      '/CART',
      '/cart/12345',
      '/cart/12345:1',
      '/account',
      '/account/',
      '/account/login',
      '/account/authorize',
      '/account_',
      '/account_/',
      '/account_/anything',
      '/search',
      '/SEARCH',
      '/search?q=ferns',
      '/collections/all',
      '/collections/all/',
      '/COLLECTIONS/ALL',
      '/discount/save10',
      '/DISCOUNT/SAVE10',
    ])('302 %s -> /', (path) => {
      const response = getCommerceRedirect(makeRequest(path));
      expect(response?.status).toBe(302);
      expect(response?.headers.get('Location')).toBe('/');
    });
  });

  describe('does not redirect', () => {
    it.each([
      '/',
      '/plants/x',
      '/policies/privacy-policy',
      '/robots.txt',
      '/api/cart',
      '/collections',
      '/collections/new',
      '/cartoon',
      '/accounting',
      '/products',
      '/products/',
      '/discount',
      '/discount/a/b',
      '/search/foo',
      '/collections/all/extra',
    ])('%s', (path) => {
      expect(getCommerceRedirect(makeRequest(path))).toBeNull();
    });
  });
});

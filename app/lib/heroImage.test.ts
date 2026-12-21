import {describe, expect, it} from 'vitest';
import {heroPreloadLink, heroSrcSet, shopifyWidthUrl} from './heroImage';

const URL_ = 'https://cdn.shopify.com/s/files/1/x/files/a.webp';

describe('heroImage', () => {
  it('adds a width to a Shopify URL', () => {
    expect(shopifyWidthUrl(URL_, 800)).toBe(`${URL_}?width=800`);
  });
  it('builds a srcset with w descriptors', () => {
    expect(heroSrcSet(URL_, [640, 1280])).toBe(
      `${URL_}?width=640 640w, ${URL_}?width=1280 1280w`,
    );
  });
  it('builds a high priority preload link', () => {
    const link = heroPreloadLink(URL_);
    expect(link.as).toBe('image');
    expect(link.fetchPriority).toBe('high');
    expect(link.imageSrcSet).toContain('2560w');
  });
});

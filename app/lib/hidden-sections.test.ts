import {describe, expect, it} from 'vitest';

import {getHiddenSectionRedirect, isHiddenSection} from './hidden-sections';
import {HIDDEN_SECTIONS} from './features';

function makeRequest(path: string): Request {
  return new Request(`https://example.com${path}`);
}

describe('isHiddenSection', () => {
  it('defaults to the HIDDEN_SECTIONS list', () => {
    expect(HIDDEN_SECTIONS).toEqual(['trails', 'web-dev', 'curios']);
    expect(isHiddenSection('/trails')).toBe(true);
  });

  describe('hides', () => {
    it.each([
      '/trails',
      '/trails/',
      '/TRAILS',
      '/Trails',
      '/trails/some-trail',
      '/trails//',
      '/web-dev',
      '/WEB-DEV',
      '/web-dev/',
      '/web-dev/post-1',
      '/curios',
      '/CURIOS',
      '/curios/',
      '/curios/thing',
    ])('%s', (path) => {
      expect(isHiddenSection(path)).toBe(true);
    });
  });

  describe('does not hide', () => {
    it.each([
      '/',
      '/trailsx',
      '/TRAILSX',
      '/trails-and-more',
      '/plants/trails',
      '/plants',
      '/photography',
      '/photography/film-and-gear',
      '/about',
      '/cartoon',
      '/accounting',
    ])('%s', (path) => {
      expect(isHiddenSection(path)).toBe(false);
    });
  });

  it('matches case-insensitively against a custom list', () => {
    expect(isHiddenSection('/TRAILS', ['trails'])).toBe(true);
    expect(isHiddenSection('/trails', ['TRAILS'])).toBe(true);
  });

  it('accepts a custom hidden list', () => {
    expect(isHiddenSection('/trails', ['web-dev'])).toBe(false);
    expect(isHiddenSection('/web-dev', ['trails', 'web-dev'])).toBe(true);
    expect(isHiddenSection('/trails', [])).toBe(false);
  });
});

describe('getHiddenSectionRedirect', () => {
  it.each([
    '/trails',
    '/trails/',
    '/TRAILS',
    '/trails/some-trail',
    '/web-dev',
    '/web-dev/',
    '/curios',
    '/curios/',
    '/trails?ref=1',
  ])('302 %s -> /', (path) => {
    const response = getHiddenSectionRedirect(makeRequest(path));
    expect(response?.status).toBe(302);
    expect(response?.headers.get('Location')).toBe('/');
  });

  it.each([
    '/',
    '/trailsx',
    '/plants/trails',
    '/photography',
    '/about',
    '/cart',
  ])('returns null for %s', (path) => {
    expect(getHiddenSectionRedirect(makeRequest(path))).toBeNull();
  });

  it('defaults to the HIDDEN_SECTIONS list', () => {
    expect(getHiddenSectionRedirect(makeRequest('/trails'))).not.toBeNull();
  });

  it('respects a custom hidden list', () => {
    expect(
      getHiddenSectionRedirect(makeRequest('/trails'), ['trails'])?.status,
    ).toBe(302);
    expect(
      getHiddenSectionRedirect(makeRequest('/trails'), ['web-dev']),
    ).toBeNull();
  });
});

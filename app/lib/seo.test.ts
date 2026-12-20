import {describe, expect, it} from 'vitest';

import {pageTitle, pageMeta, toDescription, withPageTitle} from './seo';

describe('pageTitle', () => {
  it('returns the site name when called with no argument', () => {
    expect(pageTitle()).toBe('John Nguyen Codes');
  });

  it('returns the site name when called with an empty string', () => {
    expect(pageTitle('')).toBe('John Nguyen Codes');
  });

  it('formats a page title as "<Page> · John Nguyen Codes"', () => {
    expect(pageTitle('Soil')).toBe('Soil · John Nguyen Codes');
  });
});

describe('pageMeta', () => {
  it('returns a title tag and a description tag', () => {
    expect(pageMeta({title: 'About', description: 'About me'})).toEqual([
      {title: 'About · John Nguyen Codes'},
      {name: 'description', content: 'About me'},
    ]);
  });

  it('falls back to the site name title without a description', () => {
    expect(pageMeta({})).toEqual([{title: 'John Nguyen Codes'}]);
  });
});
describe('withPageTitle', () => {
  it('formats the title and keeps the rest', () => {
    expect(withPageTitle({title: 'Soil', description: 'Mix'})).toEqual({
      title: 'Soil · John Nguyen Codes',
      description: 'Mix',
    });
  });

  it('prefers metaTitle and metaDescription', () => {
    const seo = withPageTitle({
      title: 'Photography - Nikon F2',
      metaTitle: 'Nikon F2',
      description: 'Card text',
      metaDescription: 'Meta text',
    });
    expect(seo.title).toBe('Nikon F2 · John Nguyen Codes');
    expect(seo).toHaveProperty('description', 'Meta text');
  });

  it('titles a missing page as not found', () => {
    expect(withPageTitle(undefined).title).toBe(
      'Page not found · John Nguyen Codes',
    );
  });
});

describe('toDescription', () => {
  it('strips tags and collapses whitespace', () => {
    expect(toDescription('<p>Hello&nbsp;<b>you</b></p>\n<p>there</p>')).toBe(
      'Hello you there',
    );
  });

  it('cuts long text at a word boundary', () => {
    const text = toDescription('word '.repeat(60));
    expect(text.length).toBeLessThanOrEqual(155);
    expect(text.endsWith('word…')).toBe(true);
  });
});

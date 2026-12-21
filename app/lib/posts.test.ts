import {describe, expect, it} from 'vitest';
import {
  parseBlocks,
  parseTags,
  selectPosts,
  sortPostsNewestFirst,
  type PostSummary,
} from './posts';

function post(overrides: Partial<PostSummary> & {slug: string}): PostSummary {
  return {
    title: overrides.slug,
    section: 'photography',
    date: '2025-01-01',
    excerpt: '',
    tags: [],
    sortKey: '',
    heroPhoto: null,
    ...overrides,
  };
}

describe('sortPostsNewestFirst', () => {
  it('sorts by sort_key, newest first', () => {
    const sorted = sortPostsNewestFirst([
      post({slug: 'a', sortKey: '2025-08-22'}),
      post({slug: 'b', sortKey: '2025-11-13'}),
      post({slug: 'c', sortKey: '2025-10-04'}),
    ]);
    expect(sorted.map((p) => p.slug)).toEqual(['b', 'c', 'a']);
  });

  it('breaks sort_key ties by date, then slug', () => {
    const sorted = sortPostsNewestFirst([
      post({slug: 'z', sortKey: 'k', date: '2025-01-01'}),
      post({slug: 'b', sortKey: 'k', date: '2025-02-01'}),
      post({slug: 'a', sortKey: 'k', date: '2025-01-01'}),
    ]);
    expect(sorted.map((p) => p.slug)).toEqual(['b', 'a', 'z']);
  });

  it('does not mutate its input', () => {
    const input = [
      post({slug: 'a', sortKey: '1'}),
      post({slug: 'b', sortKey: '2'}),
    ];
    sortPostsNewestFirst(input);
    expect(input.map((p) => p.slug)).toEqual(['a', 'b']);
  });
});

describe('selectPosts', () => {
  const posts = [
    post({slug: 'p1', section: 'plants', sortKey: '1'}),
    post({slug: 'ph1', section: 'photography', sortKey: '2'}),
    post({slug: 'p2', section: 'plants', sortKey: '3'}),
    post({slug: 'none', section: null, sortKey: '9'}),
  ];

  it('keeps only the requested section, newest first', () => {
    expect(selectPosts(posts, 'plants').map((p) => p.slug)).toEqual([
      'p2',
      'p1',
    ]);
    expect(selectPosts(posts, 'photography').map((p) => p.slug)).toEqual([
      'ph1',
    ]);
  });
});

describe('parseTags / parseBlocks', () => {
  it('parses a JSON list of tags and drops junk', () => {
    expect(parseTags('["nikon","",3]')).toEqual(['nikon']);
    expect(parseTags('not json')).toEqual([]);
    expect(parseTags(undefined)).toEqual([]);
  });

  it('parses blocks and falls back to an empty list', () => {
    expect(parseBlocks('[{"type":"text","html":"<p>x</p>"}]')).toHaveLength(1);
    expect(parseBlocks('{"a":1}')).toEqual([]);
    expect(parseBlocks('')).toEqual([]);
  });
});

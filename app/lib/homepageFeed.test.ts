import {describe, it, expect} from 'vitest';
import {
  appendFeedPage,
  compareFeedItems,
  decodeFeedCursor,
  encodeFeedCursor,
  gearToFeedItem,
  journalEntryToFeedItem,
  estimateCardHeight,
  mergeFeed,
  newestPhotoByGear,
  pageFeed,
  placeInColumns,
  postToFeedItem,
  truncateExcerpt,
  type FeedItem,
  type FeedKind,
} from '~/lib/homepageFeed';

function item(
  key: string,
  date: string,
  kind: FeedKind = 'plant-journal',
  sortKey = '',
): FeedItem {
  return {
    key,
    kind,
    title: key,
    date,
    sortKey,
    rank: 0,
    excerpt: '',
    href: `/${key}`,
    image: {url: `https://x/${key}.jpg`, width: 4, height: 3, altText: key},
  };
}

/** 60 items over 20 days, three per day of different kinds, shuffled. */
function sampleFeed(): FeedItem[] {
  const kinds: FeedKind[] = ['plant-journal', 'photography-post', 'lens'];
  const items: FeedItem[] = [];
  for (let day = 1; day <= 20; day++) {
    for (const kind of kinds) {
      const date = `2025-01-${String(day).padStart(2, '0')}`;
      items.push(item(`${kind}:${day}`, date, kind));
    }
  }
  // deterministic shuffle
  return items
    .map((value, index) => ({value, order: (index * 37) % 61}))
    .sort((a, b) => a.order - b.order)
    .map(({value}) => value);
}

describe('compareFeedItems / mergeFeed', () => {
  it('sorts newest date first and interleaves kinds within a date', () => {
    const merged = mergeFeed(
      [item('a', '2025-01-01'), item('b', '2025-03-01')],
      [
        item('lens-1', '2025-02-01', 'lens', 'y'),
        item('lens-2', '2025-02-01', 'lens', 'z'),
        item('lens-3', '2025-02-01', 'lens', 'x'),
        item('stock-1', '2025-02-01', 'filmstock', 'b'),
        item('stock-2', '2025-02-01', 'filmstock', 'a'),
        item('camera', '2025-02-01', 'camerabody'),
      ],
    );
    expect(merged.map((i) => i.key)).toEqual([
      'b',
      // rank 0 of each kind, then rank 1, then rank 2 (sort_key descending)
      'camera',
      'stock-1',
      'lens-2',
      'stock-2',
      'lens-1',
      'lens-3',
      'a',
    ]);
    expect(merged.map((i) => i.rank)).toEqual([0, 0, 0, 0, 1, 1, 2, 0]);
  });

  it('hides cards without a photo before paging, so pages stay full', () => {
    const noPhoto = (key: string, date: string) => ({
      ...item(key, date, 'camerabody'),
      image: null,
    });
    const merged = mergeFeed([
      noPhoto('f6', '2025-12-01'),
      item('a', '2025-11-01'),
      noPhoto('x', '2025-10-01'),
      item('b', '2025-09-01'),
      item('c', '2025-08-01'),
    ]);
    expect(merged.map((i) => i.key)).toEqual(['a', 'b', 'c']);
    const first = pageFeed(merged, null, 2);
    expect(first.items.map((i) => i.key)).toEqual(['a', 'b']);
    expect(
      pageFeed(merged, first.nextCursor, 2).items.map((i) => i.key),
    ).toEqual(['c']);
  });

  it('keeps the newest item per key and drops items without a date', () => {
    const merged = mergeFeed(
      [item('a', '2025-01-01'), item('no-date', ''), item('a', '2025-05-05')],
      [item('a', '2025-03-03'), item('b', '2025-04-04')],
    );
    expect(merged.map((i) => [i.key, i.date])).toEqual([
      ['a', '2025-05-05'],
      ['b', '2025-04-04'],
    ]);
  });

  it('keeps one card per plant, at its latest journal entry', () => {
    const entry = (handle: string, date: string, body: string) =>
      journalEntryToFeedItem({
        handle: `${handle}-${date}`,
        date: {value: date},
        bodyHtml: {value: body},
        plant: {
          reference: {
            handle,
            title: handle,
            featuredImage: {url: 'https://x/p.jpg', width: 1, height: 1},
          },
        },
      });
    const merged = mergeFeed(
      [
        entry('p1', '2025-01-01', 'old'),
        entry('p1', '2025-03-01', 'new'),
        entry('p2', '2025-02-01', 'only'),
      ].filter((i): i is FeedItem => i !== null),
    );
    expect(merged.map((i) => [i.key, i.excerpt])).toEqual([
      ['plant:p1', 'new'],
      ['plant:p2', 'only'],
    ]);
  });

  it('is a total order', () => {
    const a = item('x', '2025-01-01');
    expect(compareFeedItems(a, {...a})).toBe(0);
    expect(compareFeedItems(a, {...a, key: 'y'})).toBeLessThan(0);
  });
});

describe('cursor', () => {
  it('round-trips', () => {
    const a = {...item('plant-journal:x', '2025-01-01'), rank: 2};
    expect(decodeFeedCursor(encodeFeedCursor(a))).toEqual({
      date: a.date,
      rank: 2,
      kind: a.kind,
      key: a.key,
    });
  });

  it('rejects garbage', () => {
    expect(decodeFeedCursor('nope')).toBeNull();
    expect(decodeFeedCursor('[1,2,3,4]')).toBeNull();
    expect(decodeFeedCursor('["2025-01-01","0","lens","k"]')).toBeNull();
    expect(decodeFeedCursor(null)).toBeNull();
  });
});

describe('pageFeed', () => {
  it('walks the whole list newest first with no duplicates or gaps', () => {
    const sorted = mergeFeed(sampleFeed());
    const seen: string[] = [];
    let cursor: string | null = null;
    let loads = 0;
    do {
      const page = pageFeed(sorted, cursor, 24);
      seen.push(...page.items.map((i) => i.key));
      cursor = page.nextCursor;
      loads++;
    } while (cursor && loads < 10);
    expect(loads).toBe(3);
    expect(seen).toEqual(sorted.map((i) => i.key));
    expect(new Set(seen).size).toBe(60);
    expect(seen.slice(0, 3)).toEqual([
      'lens:20',
      'photography-post:20',
      'plant-journal:20',
    ]);
    expect(seen[seen.length - 1]).toBe('plant-journal:1');
  });

  it('has no next cursor when the list fits on one page', () => {
    const sorted = mergeFeed([
      item('a', '2025-01-01'),
      item('b', '2025-01-02'),
    ]);
    expect(pageFeed(sorted, null, 24)).toEqual({
      items: sorted,
      nextCursor: null,
    });
    expect(pageFeed(sorted, null, 2).nextCursor).toBeNull();
  });

  it('neither repeats nor skips items when content changes between loads', () => {
    const before = mergeFeed(sampleFeed());
    const first = pageFeed(before, null, 24);
    // A new item is published and an already-shown one is deleted.
    const after = mergeFeed(
      before.filter((i) => i.key !== first.items[3].key),
      [item('new', '2026-01-01')],
    );
    const second = pageFeed(after, first.nextCursor, 24);
    const lastShown = first.items[first.items.length - 1];
    const expected = after.filter((i) => compareFeedItems(i, lastShown) > 0);
    expect(second.items).toEqual(expected.slice(0, 24));
    expect(second.items.map((i) => i.key)).not.toContain('new');
    expect(second.items[0].key).toBe(before[24].key);
  });

  it('still pages when the cursor item itself was deleted', () => {
    const before = mergeFeed(sampleFeed());
    const first = pageFeed(before, null, 24);
    const lastKey = first.items[23].key;
    const after = before.filter((i) => i.key !== lastKey);
    expect(pageFeed(after, first.nextCursor, 24).items[0].key).toBe(
      before[24].key,
    );
  });

  it('returns an empty last page past the end', () => {
    const sorted = mergeFeed([item('a', '2025-01-01')]);
    expect(pageFeed(sorted, encodeFeedCursor(sorted[0]))).toEqual({
      items: [],
      nextCursor: null,
    });
  });

  it('starts from the top for an invalid cursor', () => {
    const sorted = mergeFeed(sampleFeed());
    expect(pageFeed(sorted, 'bad', 5).items).toEqual(sorted.slice(0, 5));
  });
});

describe('appendFeedPage', () => {
  it('appends only keys not already shown', () => {
    const shown = [item('a', '2025-01-03'), item('b', '2025-01-02')];
    const next = appendFeedPage(shown, [
      item('b', '2025-01-02'),
      item('c', '2025-01-01'),
    ]);
    expect(next.map((i) => i.key)).toEqual(['a', 'b', 'c']);
    expect(appendFeedPage(shown, [shown[0]])).toBe(shown);
  });
});

describe('truncateExcerpt', () => {
  it('keeps short text and cuts long text at a word', () => {
    expect(truncateExcerpt('  short  text ')).toBe('short text');
    const long = 'word '.repeat(100);
    const cut = truncateExcerpt(long, 50);
    expect(cut.length).toBeLessThanOrEqual(51);
    expect(cut.endsWith('word…')).toBe(true);
  });
});

describe('adapters', () => {
  it('maps a journal entry to a plant card, preferring its first photo', () => {
    const card = journalEntryToFeedItem({
      handle: 'adenium-socotranum-2025-01-24',
      date: {value: '2025-01-24'},
      title: {value: 'Entry title'},
      bodyHtml: {value: '<p>Some <i>body</i></p>'},
      sortKey: {value: '2025-01-24-a'},
      plant: {
        reference: {
          handle: 'adenium-socotranum',
          title: 'Adenium socotranum',
          featuredImage: {url: 'https://x/product.jpg', width: 1, height: 1},
        },
      },
      photos: {
        references: {
          nodes: [
            {
              alt: {value: ''},
              image: {
                reference: {
                  image: {url: 'https://x/entry.jpg', width: 300, height: 200},
                },
              },
            },
          ],
        },
      },
    });
    expect(card).toEqual({
      key: 'plant:adenium-socotranum',
      kind: 'plant-journal',
      title: 'Adenium socotranum',
      date: '2025-01-24',
      sortKey: '2025-01-24-a',
      rank: 0,
      excerpt: 'Some body',
      href: '/plants/adenium-socotranum',
      image: {
        url: 'https://x/entry.jpg',
        width: 300,
        height: 200,
        altText: 'Adenium socotranum journal image',
      },
    });
  });

  it('falls back to the product image and the entry title', () => {
    const card = journalEntryToFeedItem({
      handle: 'h',
      date: {value: '2025-01-24'},
      title: {value: 'Only a title'},
      bodyHtml: {value: ''},
      plant: {
        reference: {
          handle: 'p',
          title: 'Plant',
          featuredImage: {url: 'https://x/product.jpg', width: 10, height: 20},
        },
      },
      photos: {references: {nodes: []}},
    });
    expect(card?.image?.url).toBe('https://x/product.jpg');
    expect(card?.excerpt).toBe('Only a title');
  });

  it('drops a journal entry whose plant is not on the storefront', () => {
    expect(
      journalEntryToFeedItem({
        handle: 'h',
        date: {value: '2025-01-24'},
        plant: {reference: null},
      }),
    ).toBeNull();
  });

  it('maps posts by section', () => {
    const base = {
      slug: 's',
      title: 'T',
      date: '2025-11-13',
      excerpt: 'E',
      tags: [],
      sortKey: 'k',
      heroPhoto: {
        handle: 'p',
        alt: '',
        image: {url: 'https://x/h.jpg', width: 4, height: 3},
      },
    };
    expect(postToFeedItem({...base, section: 'photography'})).toMatchObject({
      key: 'post:s',
      kind: 'photography-post',
      href: '/photography/journal/s',
      image: {altText: 'T'},
    });
    expect(postToFeedItem({...base, section: 'plants'})).toMatchObject({
      kind: 'plant-post',
      href: '/plants/blog/s',
    });
    expect(postToFeedItem({...base, section: null})).toBeNull();
  });

  it('maps gear', () => {
    expect(
      gearToFeedItem({
        type: 'lens',
        handle: 'nikkor',
        displayName: 'Nikkor',
        summary: 'S',
        bodyHtml: '',
        sortOrder: null,
        date: '2025-11-26',
        mainPhoto: null,
      }),
    ).toEqual({
      key: 'lens:nikkor',
      kind: 'lens',
      title: 'Nikkor',
      date: '2025-11-26',
      sortKey: '',
      rank: 0,
      excerpt: 'S',
      href: '/photography/film-and-gear/nikkor',
      image: null,
    });
  });

  const photo = (
    url: string,
    date: string,
    index: string,
    meta: Partial<PhotographyImageWithMetadata['meta']>,
  ): PhotographyImageWithMetadata => ({
    alt: `alt ${url}`,
    image: {url, width: 3, height: 2},
    meta: {
      fileType: '',
      date,
      index,
      filmFormat: '',
      cameraBody: '',
      lens: '',
      filmStockBrand: '',
      isoNumber: '',
      aperture: '',
      shutterspeed: '',
      ...meta,
    } as PhotographyImageWithMetadata['meta'],
  });

  const gear = (type: 'camerabody' | 'lens', handle: string, main = false) => ({
    type,
    handle,
    displayName: handle,
    summary: '',
    bodyHtml: '',
    sortOrder: null,
    date: '2025-11-26',
    mainPhoto: main ? {url: 'https://x/main.jpg', width: 1, height: 1} : null,
  });

  it('finds the newest photo per gear by date, then index', () => {
    const newest = newestPhotoByGear([
      photo('a', '2025-10-04', '001', {cameraBody: 'f2', lens: 'nikkor'}),
      photo('b', '2025-11-13', '001', {cameraBody: 'd850', lens: 'nikkor'}),
      photo('c', '2025-11-13', '003', {cameraBody: 'd850'}),
      photo('d', '2025-11-13', '002', {cameraBody: 'd850'}),
      photo('', '2026-01-01', '001', {cameraBody: 'd850'}),
    ]);
    expect(newest.get('camerabody:d850')?.image.url).toBe('c');
    expect(newest.get('camerabody:f2')?.image.url).toBe('a');
    expect(newest.get('lens:nikkor')?.image.url).toBe('b');
    expect(newest.has('lens:d850')).toBe(false);
  });

  it('uses the fallback photo only when there is no main_photo', () => {
    const fallback = photo('https://x/fallback.jpg', '2025-11-13', '001', {
      lens: 'l',
    });
    expect(gearToFeedItem(gear('lens', 'l'), fallback).image).toEqual({
      url: 'https://x/fallback.jpg',
      width: 3,
      height: 2,
      altText: 'alt https://x/fallback.jpg',
    });
    expect(gearToFeedItem(gear('lens', 'l', true), fallback).image?.url).toBe(
      'https://x/main.jpg',
    );
    expect(gearToFeedItem(gear('camerabody', 'f6')).image).toBeNull();
  });
});

describe('placeInColumns', () => {
  const sized = (key: string, height: number) => ({
    ...item(key, '2025-01-01'),
    image: {url: 'u', width: 100, height, altText: ''},
  });

  it('reads across first, then fills the shortest column', () => {
    const cards = [
      sized('1', 100),
      sized('2', 50),
      sized('3', 100),
      sized('4', 100),
      sized('5', 100),
    ];
    const stacks = placeInColumns(cards, 3, 100);
    expect(stacks.map((s) => s.map((i) => i.key))).toEqual([
      ['1', '5'],
      ['2', '4'],
      ['3'],
    ]);
  });

  it('is one column in order for N = 1', () => {
    const cards = [sized('1', 10), sized('2', 99), sized('3', 1)];
    expect(placeInColumns(cards, 1, 300)).toEqual([cards]);
  });

  it('never moves earlier cards when a page is appended', () => {
    const cards = Array.from({length: 60}, (_, i) =>
      sized(String(i), 40 + ((i * 53) % 170)),
    );
    for (const n of [2, 3]) {
      const before = placeInColumns(cards.slice(0, 24), n, 400);
      const after = placeInColumns(cards, n, 400);
      before.forEach((stack, c) =>
        expect(after[c].slice(0, stack.length)).toEqual(stack),
      );
      expect(after.flat()).toHaveLength(60);
    }
  });

  it('estimates taller cards for taller images and longer text', () => {
    const base = sized('a', 100);
    expect(estimateCardHeight(sized('b', 200), 300)).toBeGreaterThan(
      estimateCardHeight(base, 300),
    );
    expect(
      estimateCardHeight({...base, excerpt: 'word '.repeat(40)}, 300),
    ).toBeGreaterThan(estimateCardHeight(base, 300));
  });
});

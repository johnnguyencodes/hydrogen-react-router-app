import {describe, expect, it} from 'vitest';
import {
  dayToDate,
  entriesToItems,
  imageMimeType,
  journalNodeToEntry,
  journalSummary,
  sizedImageUrl,
  type FeedEntry,
} from '~/lib/rssFeed';

const entry = (over: Partial<FeedEntry> = {}): FeedEntry => ({
  title: 'T',
  path: '/plants/blog/t',
  date: '2025-03-04',
  sortKey: '',
  summary: 'Hello & <b>world</b>',
  image: null,
  ...over,
});

describe('dayToDate', () => {
  it('keeps the calendar day at noon UTC', () => {
    expect(dayToDate('2025-03-04')?.toISOString()).toBe(
      '2025-03-04T12:00:00.000Z',
    );
    expect(dayToDate('2025-03-04T23:30:00Z')?.toISOString()).toBe(
      '2025-03-04T12:00:00.000Z',
    );
  });
  it('rejects bad input', () => {
    expect(dayToDate('')).toBeNull();
    expect(dayToDate('soon')).toBeNull();
  });
});

describe('image helpers', () => {
  it('sizes the CDN url', () => {
    expect(sizedImageUrl('https://cdn.shopify.com/a/b.webp?v=1')).toBe(
      'https://cdn.shopify.com/a/b.webp?v=1&width=1200',
    );
  });
  it('maps extensions to mime types', () => {
    expect(imageMimeType('https://x.com/a.webp?v=1')).toBe('image/webp');
    expect(imageMimeType('https://x.com/a.PNG')).toBe('image/png');
    expect(imageMimeType('https://x.com/a.jpg')).toBe('image/jpeg');
  });
});

describe('journalSummary', () => {
  it('uses the body text', () => {
    expect(
      journalSummary('<p>Repotted today.</p>', 'Adenium', '2025-03-04'),
    ).toBe('Repotted today.');
  });
  it('falls back to "<plant> journal, Mon D, YYYY"', () => {
    expect(journalSummary('', 'Adenium', '2025-03-04')).toBe(
      'Adenium journal, Mar 4, 2025',
    );
    expect(journalSummary('<p> </p>', 'Adenium', '2025-09-30')).toBe(
      'Adenium journal, Sep 30, 2025',
    );
  });
});

describe('entriesToItems', () => {
  it('sorts newest first and caps', () => {
    const items = entriesToItems(
      [
        entry({path: '/a', date: '2025-01-01'}),
        entry({path: '/b', date: '2025-03-01'}),
        entry({path: '/c', date: '2025-02-01'}),
      ],
      2,
    );
    expect(items.map((i) => i.link)).toEqual([
      'https://www.johnnguyen.codes/b',
      'https://www.johnnguyen.codes/c',
    ]);
  });
  it('drops entries without a valid date', () => {
    expect(entriesToItems([entry({date: ''})])).toEqual([]);
  });
  it('adds a fragment to the guid only when asked', () => {
    const [a, b] = entriesToItems([
      entry({path: '/p', guidFragment: 'journal-x', date: '2025-01-02'}),
      entry({path: '/q'}),
    ]);
    expect(a.link).toBe('https://www.johnnguyen.codes/q');
    expect(b.guid).toBe('https://www.johnnguyen.codes/p#journal-x');
    expect(b.link).toBe('https://www.johnnguyen.codes/p');
  });
  it('puts the sized, escaped hero image first in the description', () => {
    const [item] = entriesToItems([
      entry({
        image: {
          url: 'https://cdn.shopify.com/a.jpg',
          width: 2400,
          height: 1600,
          alt: 'A "plant"',
        },
      }),
    ]);
    expect(item.descriptionHtml).toBe(
      '<p><img src="https://cdn.shopify.com/a.jpg?width=1200" alt="A &quot;plant&quot;" width="1200" height="800" /></p><p>Hello &amp; &lt;b&gt;world&lt;/b&gt;</p>',
    );
    expect(item.image).toMatchObject({
      type: 'image/jpeg',
      width: 1200,
      height: 800,
    });
  });
});

describe('journalNodeToEntry', () => {
  it('drops entries whose plant is missing', () => {
    expect(
      journalNodeToEntry({handle: 'e', date: {value: '2025-01-01'}}),
    ).toBeNull();
  });
  it('builds a plant entry with a unique guid fragment', () => {
    const e = journalNodeToEntry({
      handle: 'e1',
      date: {value: '2025-01-01'},
      title: {value: 'New leaf'},
      plant: {reference: {handle: 'adenium', title: 'Adenium'}},
    });
    expect(e).toMatchObject({
      title: 'Adenium: New leaf',
      path: '/plants/adenium',
      guidFragment: 'journal-e1',
      summary: 'Adenium journal, Jan 1, 2025',
    });
  });
});

describe('journalNodeToEntry image fallback', () => {
  it('uses the plant image when the entry has no photo', () => {
    const e = journalNodeToEntry({
      handle: 'e1',
      date: {value: '2025-01-01'},
      plant: {
        reference: {
          handle: 'adenium',
          title: 'Adenium',
          featuredImage: {
            url: 'https://cdn.shopify.com/p.jpg',
            width: 10,
            height: 5,
          },
        },
      },
    });
    expect(e?.image).toEqual({
      url: 'https://cdn.shopify.com/p.jpg',
      width: 10,
      height: 5,
      alt: 'Adenium',
    });
  });
});

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {
  RECENTLY_UPDATED_WINDOW_DAYS,
  extractMetafieldValues,
  formatTimeStampToMDY,
  getEntryImage,
  getLatestJournalEntry,
  isRecentlyUpdated,
  parseJsonOr,
  preparePlantData,
  returnFormattedDate,
  formatLongDate,
  stripHtml,
} from './plantPageUtils';

function makeImage(
  meta: Partial<AdminImageWithMetadata['meta']> = {},
): AdminImageWithMetadata {
  return {
    id: 'gid://shopify/MediaImage/1',
    url: 'https://example.com/image.jpg',
    alt: 'alt text',
    createdAt: '2024-01-01T00:00:00Z',
    image: {url: 'https://example.com/image.jpg', width: 100, height: 100},
    meta: {
      category: 'carousel',
      date: '2024-01-01',
      index: 0,
      ext: 'jpg',
      ...meta,
    },
  } as unknown as AdminImageWithMetadata;
}

function makeJournalEntry(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    date: '2024-01-01',
    title: 'Entry',
    content: 'Content',
    journalType: 'note',
    ...overrides,
  };
}

describe('extractMetafieldValues', () => {
  it('camelCases keys and keeps values', () => {
    const metafields = [
      {
        namespace: 'plant',
        key: 'watering-frequency',
        value: 'weekly',
        type: 'json',
      },
      {
        namespace: 'plant',
        key: 'llifle-database-link',
        value: 'https://example.com',
        type: 'single_line_text_field',
      },
    ] as unknown as PlantCriticalMetafield[];
    expect(extractMetafieldValues(metafields)).toEqual({
      wateringFrequency: 'weekly',
      llifleDatabaseLink: 'https://example.com',
    });
  });

  it('returns an empty object for empty input', () => {
    expect(extractMetafieldValues([])).toEqual({});
  });

  it('skips metafields with a null value or missing key', () => {
    const metafields = [
      {namespace: 'plant', key: 'good-key', value: 'kept', type: 'json'},
      {namespace: 'plant', key: 'null-value', value: null, type: 'json'},
      {namespace: 'plant', key: '', value: 'no-key', type: 'json'},
    ] as unknown as PlantCriticalMetafield[];
    expect(extractMetafieldValues(metafields)).toEqual({goodKey: 'kept'});
  });
});

describe('formatLongDate', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati'])(
    'formats the same day when the local time zone is %s',
    (timeZone) => {
      vi.stubEnv('TZ', timeZone);
      expect(formatLongDate('2024-06-15')).toBe('June 15, 2024');
      expect(formatLongDate('2020-05-05T03:20:10-07:00')).toBe('May 5, 2020');
    },
  );
});

describe('returnFormattedDate', () => {
  it('formats a YYYY-MM-DD string as "Month D, YYYY"', () => {
    expect(returnFormattedDate('2024-03-15')).toBe('March 15, 2024');
  });

  it('formats single-digit month and day', () => {
    expect(returnFormattedDate('2024-01-05')).toBe('January 5, 2024');
  });

  it('returns "Invalid Date" for an invalid date string', () => {
    expect(returnFormattedDate('not-a-date')).toBe('Invalid Date');
  });
});

describe('formatTimeStampToMDY', () => {
  it('formats a UTC ISO timestamp as MM-DD-YYYY', () => {
    expect(formatTimeStampToMDY('2024-03-15T23:30:00Z')).toBe('03-15-2024');
  });

  it('pads single-digit month and day', () => {
    expect(formatTimeStampToMDY('2024-01-05T00:00:00Z')).toBe('01-05-2024');
  });

  it('returns NaN parts for an invalid timestamp', () => {
    expect(formatTimeStampToMDY('nope')).toBe('NaN-NaN-NaN');
  });
});

describe('getLatestJournalEntry', () => {
  it('returns null for an empty journal', () => {
    expect(getLatestJournalEntry([])).toBeNull();
  });

  it('returns the entry with the max date for unsorted input', () => {
    const early = makeJournalEntry({date: '2024-01-01'});
    const late = makeJournalEntry({date: '2024-06-01'});
    const middle = makeJournalEntry({date: '2024-03-01'});
    expect(getLatestJournalEntry([early, late, middle])).toBe(late);
  });

  it('returns the single entry for a one-element journal', () => {
    const only = makeJournalEntry({date: '2024-02-02'});
    expect(getLatestJournalEntry([only])).toBe(only);
  });
});

describe('getEntryImage', () => {
  it('picks the image with the lowest index for the entry date', () => {
    const first = makeImage({date: '2024-03-15', index: 0});
    const second = makeImage({date: '2024-03-15', index: 1});
    const third = makeImage({date: '2024-03-15', index: 2});
    expect(getEntryImage([third, first, second], '2024-03-15')).toBe(first);
  });

  it('returns null when no image matches the entry date', () => {
    expect(
      getEntryImage([makeImage({date: '2024-01-01'})], '2024-02-02'),
    ).toBeNull();
  });

  it('returns null for an empty images array', () => {
    expect(getEntryImage([], '2024-03-15')).toBeNull();
  });
});

describe('stripHtml', () => {
  it('removes tags and collapses whitespace', () => {
    expect(stripHtml('<p>Hello   <b>world</b></p>')).toBe('Hello world');
  });

  it('trims leading and trailing whitespace', () => {
    expect(stripHtml('  text  ')).toBe('text');
  });

  it('returns an empty string for empty input', () => {
    expect(stripHtml('')).toBe('');
  });

  it('returns plain text unchanged (apart from trimming)', () => {
    expect(stripHtml('no tags here')).toBe('no tags here');
  });
});

describe('isRecentlyUpdated', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns false for undefined or null', () => {
    expect(isRecentlyUpdated(undefined)).toBe(false);
    expect(isRecentlyUpdated(null)).toBe(false);
  });

  it('returns false for an invalid date string', () => {
    expect(isRecentlyUpdated('not-a-date')).toBe(false);
  });

  it('returns true for a date within the default window', () => {
    expect(isRecentlyUpdated('2024-06-10T12:00:00.000Z')).toBe(true);
  });

  it('returns true exactly at the window boundary', () => {
    const boundary = new Date(
      Date.now() - RECENTLY_UPDATED_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();
    expect(isRecentlyUpdated(boundary)).toBe(true);
  });

  it('returns false just outside the window', () => {
    const outside = new Date(
      Date.now() - RECENTLY_UPDATED_WINDOW_DAYS * 24 * 60 * 60 * 1000 - 1,
    ).toISOString();
    expect(isRecentlyUpdated(outside)).toBe(false);
  });

  it('respects a custom windowDays', () => {
    expect(isRecentlyUpdated('2024-06-10T12:00:00.000Z', 10)).toBe(true);
    expect(isRecentlyUpdated('2024-06-06T12:00:00.000Z', 10)).toBe(true);
    expect(isRecentlyUpdated('2024-06-01T12:00:00.000Z', 10)).toBe(false);
  });

  it('returns false for a future date', () => {
    expect(isRecentlyUpdated('2024-07-01T12:00:00.000Z')).toBe(false);
  });
});
describe('parseJsonOr', () => {
  it('returns the fallback for null, undefined, or an empty string', () => {
    expect(parseJsonOr(null, 'fallback')).toBe('fallback');
    expect(parseJsonOr(undefined, 'fallback')).toBe('fallback');
    expect(parseJsonOr('', 'fallback')).toBe('fallback');
  });

  it('returns the fallback for invalid JSON', () => {
    expect(parseJsonOr('{not json', 'fallback')).toBe('fallback');
  });

  it('returns the fallback when the JSON parses to null', () => {
    expect(parseJsonOr('null', 'fallback')).toBe('fallback');
  });

  it('parses valid JSON objects and arrays', () => {
    expect(parseJsonOr('{"a": 1}', {fallback: true})).toEqual({a: 1});
    expect(parseJsonOr('[1, 2, 3]', [])).toEqual([1, 2, 3]);
  });

  it('parses valid JSON scalars, including falsy values', () => {
    expect(parseJsonOr('0', 1)).toBe(0);
    expect(parseJsonOr('false', true)).toBe(false);
    expect(parseJsonOr('"hello"', 'fallback')).toBe('hello');
  });
});

describe('preparePlantData', () => {
  it('returns safe defaults when every metafield is missing', () => {
    expect(
      preparePlantData({
        acquisition: undefined,
        measurement: undefined,
      }),
    ).toEqual({
      parsedAcquisition: null,
      parsedMeasurement: [],
    });
  });

  it('returns safe defaults when every metafield is null', () => {
    expect(preparePlantData({acquisition: null, measurement: null})).toEqual({
      parsedAcquisition: null,
      parsedMeasurement: [],
    });
  });

  it('parses valid metafield JSON', () => {
    expect(
      preparePlantData({
        acquisition: '{"method": "cutting", "pText": "from a friend"}',
        measurement: '[{"height": "30cm"}]',
      }),
    ).toEqual({
      parsedAcquisition: {method: 'cutting', pText: 'from a friend'},
      parsedMeasurement: [{height: '30cm'}],
    });
  });

  it('falls back to an empty array when measurement is not an array', () => {
    expect(
      preparePlantData({
        acquisition: null,
        measurement: '{"not": "an array"}',
      }).parsedMeasurement,
    ).toEqual([]);
  });

  it('falls back to null when acquisition is an array', () => {
    expect(
      preparePlantData({
        acquisition: '[1, 2]',
        measurement: null,
      }).parsedAcquisition,
    ).toBeNull();
  });

  it('falls back to null when acquisition is a scalar', () => {
    expect(
      preparePlantData({
        acquisition: '"just a string"',
        measurement: null,
      }).parsedAcquisition,
    ).toBeNull();
  });

  it('falls back when acquisition is invalid JSON', () => {
    expect(
      preparePlantData({
        acquisition: 'not json',
        measurement: null,
      }).parsedAcquisition,
    ).toBeNull();
  });
});
describe('preparePlantData with malformed entries', () => {
  it('drops measurement entries that are not objects', () => {
    expect(
      preparePlantData({measurement: '[null, 3]'}).parsedMeasurement,
    ).toEqual([]);
  });
});

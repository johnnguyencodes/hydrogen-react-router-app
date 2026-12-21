import {describe, it, expect} from 'vitest';

import {
  toPlantPhoto,
  toPlantPhotos,
  toPlantJournalEntries,
  latestDatePhotos,
  latestPhotoDate,
} from './plantPhotos';
import type {PlantPhotoNode, JournalEntryNode} from './plantPhotos';

describe('toPlantPhoto', () => {
  it('prefers the MediaImage url over the legacy image fields', () => {
    const node: PlantPhotoNode = {
      imageUrl: {value: 'https://cdn.example.com/legacy.jpg'},
      imageWidth: {value: '100'},
      imageHeight: {value: '50'},
      image: {
        reference: {
          image: {
            url: 'https://cdn.example.com/media.jpg',
            width: 800,
            height: 600,
            altText: 'media alt',
          },
        },
      },
    };

    expect(toPlantPhoto(node)).toEqual({
      url: 'https://cdn.example.com/media.jpg',
      width: 800,
      height: 600,
      alt: 'media alt',
      date: '',
    });
  });

  it('falls back to the legacy image fields when there is no MediaImage', () => {
    const node: PlantPhotoNode = {
      imageUrl: {value: 'https://cdn.example.com/legacy.jpg'},
      imageWidth: {value: '640'},
      imageHeight: {value: '480'},
      alt: {value: 'legacy alt'},
      date: {value: '2025-01-02'},
    };

    expect(toPlantPhoto(node)).toEqual({
      url: 'https://cdn.example.com/legacy.jpg',
      width: 640,
      height: 480,
      alt: 'legacy alt',
      date: '2025-01-02',
    });
  });

  it('returns null for null nodes and nodes without a url', () => {
    expect(toPlantPhoto(null)).toBeNull();
    expect(toPlantPhoto(undefined)).toBeNull();
    expect(toPlantPhoto({date: {value: '2025-01-02'}})).toBeNull();
    expect(toPlantPhoto({imageUrl: {value: null}})).toBeNull();
  });

  it('nulls out missing or non-numeric dimensions', () => {
    expect(
      toPlantPhoto({imageUrl: {value: 'https://cdn.example.com/a.jpg'}}),
    ).toEqual({
      url: 'https://cdn.example.com/a.jpg',
      width: null,
      height: null,
      alt: '',
      date: '',
    });
    expect(
      toPlantPhoto({
        imageUrl: {value: 'https://cdn.example.com/a.jpg'},
        imageWidth: {value: 'not-a-number'},
        imageHeight: {value: ''},
      })?.width,
    ).toBeNull();
  });

  it('truncates datetime dates to the date part', () => {
    const node: PlantPhotoNode = {
      imageUrl: {value: 'https://cdn.example.com/a.jpg'},
      date: {value: '2025-01-02T00:00:00Z'},
    };

    expect(toPlantPhoto(node)?.date).toBe('2025-01-02');
  });

  it('falls back alt to the MediaImage altText, then to an empty string', () => {
    expect(
      toPlantPhoto({
        imageUrl: {value: 'https://cdn.example.com/a.jpg'},
        image: {
          reference: {
            image: {url: 'https://cdn.example.com/a.jpg', altText: 'media alt'},
          },
        },
      })?.alt,
    ).toBe('media alt');
    expect(
      toPlantPhoto({
        imageUrl: {value: 'https://cdn.example.com/a.jpg'},
        alt: {value: 'field alt'},
        image: {
          reference: {
            image: {url: 'https://cdn.example.com/a.jpg', altText: 'media alt'},
          },
        },
      })?.alt,
    ).toBe('field alt');
  });
});

describe('toPlantPhotos', () => {
  it('returns an empty array for null or undefined input', () => {
    expect(toPlantPhotos(null)).toEqual([]);
    expect(toPlantPhotos(undefined)).toEqual([]);
    expect(toPlantPhotos([])).toEqual([]);
  });

  it('drops null and url-less nodes while keeping the input order', () => {
    const nodes: PlantPhotoNode[] = [
      null,
      {imageUrl: {value: 'https://cdn.example.com/first.jpg'}},
      undefined,
      {imageUrl: {value: null}},
      {imageUrl: {value: 'https://cdn.example.com/second.jpg'}},
    ];

    expect(toPlantPhotos(nodes).map((photo) => photo.url)).toEqual([
      'https://cdn.example.com/first.jpg',
      'https://cdn.example.com/second.jpg',
    ]);
  });
});

describe('toPlantJournalEntries', () => {
  it('returns an empty array for null or undefined input', () => {
    expect(toPlantJournalEntries(null)).toEqual([]);
    expect(toPlantJournalEntries(undefined)).toEqual([]);
  });

  it('drops null nodes and nodes without a date value', () => {
    const nodes: JournalEntryNode[] = [
      null,
      {title: {value: 'No date'}},
      {date: {value: null}},
      {date: {value: '2025-01-02'}},
    ];

    expect(toPlantJournalEntries(nodes)).toHaveLength(1);
    expect(toPlantJournalEntries(nodes)[0].date).toBe('2025-01-02');
  });

  it('defaults missing fields and derives the id from the date', () => {
    const nodes: JournalEntryNode[] = [
      {date: {value: '2025-01-02'}},
      {
        id: 'entry-id',
        date: {value: '2025-02-03'},
        title: {value: 'Title'},
        bodyHtml: {value: '<p>Body</p>'},
        sortKey: {value: 'sort'},
      },
    ];

    expect(toPlantJournalEntries(nodes)).toEqual([
      {
        id: '2025-01-02',
        date: '2025-01-02',
        title: '',
        bodyHtml: '',
        sortKey: '',
        photos: [],
      },
      {
        id: 'entry-id',
        date: '2025-02-03',
        title: 'Title',
        bodyHtml: '<p>Body</p>',
        sortKey: 'sort',
        photos: [],
      },
    ]);
  });

  it('converts nested photos and keeps the input order without sorting', () => {
    const nodes: JournalEntryNode[] = [
      {
        date: {value: '2025-03-01'},
        photos: {
          references: {
            nodes: [
              null,
              {
                imageUrl: {value: 'https://cdn.example.com/a.jpg'},
                date: {value: '2025-03-01T00:00:00Z'},
              },
              {imageUrl: {value: 'https://cdn.example.com/b.jpg'}},
            ],
          },
        },
      },
      {date: {value: '2025-01-01'}},
    ];

    const entries = toPlantJournalEntries(nodes);
    expect(entries.map((entry) => entry.date)).toEqual([
      '2025-03-01',
      '2025-01-01',
    ]);
    expect(entries[0].photos.map((photo) => photo.url)).toEqual([
      'https://cdn.example.com/a.jpg',
      'https://cdn.example.com/b.jpg',
    ]);
    expect(entries[0].photos[0].date).toBe('2025-03-01');
  });
});

describe('latestPhotoDate', () => {
  it('returns the greatest non-empty date', () => {
    const photos = [
      {url: 'a', width: null, height: null, alt: '', date: '2025-01-02'},
      {url: 'b', width: null, height: null, alt: '', date: '2025-06-15'},
      {url: 'c', width: null, height: null, alt: '', date: '2025-03-01'},
    ];

    expect(latestPhotoDate(photos)).toBe('2025-06-15');
  });

  it('ignores empty dates and returns an empty string when there are none', () => {
    const photos = [
      {url: 'a', width: null, height: null, alt: '', date: ''},
      {url: 'b', width: null, height: null, alt: '', date: ''},
    ];

    expect(latestPhotoDate(photos)).toBe('');
    expect(latestPhotoDate([])).toBe('');
  });
});

describe('latestDatePhotos', () => {
  const photo = (url: string, date: string) => ({
    url,
    width: null,
    height: null,
    alt: '',
    date,
  });

  it('keeps only the photos from the latest date, in order', () => {
    const photos = [
      photo('a', '2025-01-12'),
      photo('b', '2025-05-25'),
      photo('c', '2025-01-12'),
      photo('d', '2025-05-25'),
    ];
    expect(latestDatePhotos(photos).map((p) => p.url)).toEqual(['b', 'd']);
  });

  it('returns an empty array when no photo has a date', () => {
    expect(latestDatePhotos([photo('a', '')])).toEqual([]);
    expect(latestDatePhotos([])).toEqual([]);
  });
});

import {describe, expect, it} from 'vitest';

import {
  buildPhotoLookup,
  resolveMasonryImages,
} from './photographyPageUtils';

function makePhoto(
  meta: Partial<PhotographyImageWithMetadata['meta']> = {},
): PhotographyImageWithMetadata {
  return {
    alt: 'alt text',
    image: {url: 'https://example.com/photo.jpg', width: 100, height: 100},
    meta: {
      fileType: 'jpg',
      date: '2024-01-01',
      index: '1',
      filmFormat: '35mm',
      cameraBody: 'nikon-f6',
      lens: '50mm',
      filmStockBrand: 'portra-400',
      isoNumber: '400',
      aperture: 'f/2',
      shutterspeed: '1/250',
      ...meta,
    },
  } as unknown as PhotographyImageWithMetadata;
}

function makeEntry(
  overrides: Partial<MasonryLayoutEntry> = {},
): MasonryLayoutEntry {
  return {
    date: '2024-01-01',
    index: '1',
    className: 'col-span-2',
    ...overrides,
  };
}

describe('buildPhotoLookup', () => {
  it('keys each photo by `${date}-${index}`', () => {
    const photo = makePhoto({date: '2024-05-04', index: '7'});
    const lookup = buildPhotoLookup([photo]);

    expect([...lookup.keys()]).toEqual(['2024-05-04-7']);
    expect(lookup.get('2024-05-04-7')).toBe(photo);
  });

  it('returns an empty map for empty input', () => {
    expect(buildPhotoLookup([]).size).toBe(0);
  });

  it('keeps the last photo when two share the same key', () => {
    const first = makePhoto({date: '2024-01-01', index: '1'});
    const second = makePhoto({date: '2024-01-01', index: '1'});
    const lookup = buildPhotoLookup([first, second]);

    expect(lookup.size).toBe(1);
    expect(lookup.get('2024-01-01-1')).toBe(second);
  });

  it('treats the same date with different indices as separate entries', () => {
    const a = makePhoto({date: '2024-01-01', index: '1'});
    const b = makePhoto({date: '2024-01-01', index: '2'});
    const lookup = buildPhotoLookup([a, b]);

    expect(lookup.size).toBe(2);
    expect(lookup.get('2024-01-01-1')).toBe(a);
    expect(lookup.get('2024-01-01-2')).toBe(b);
  });
});

describe('resolveMasonryImages', () => {
  it('preserves layout order, not photo order', () => {
    const a = makePhoto({date: '2024-01-01', index: '1'});
    const b = makePhoto({date: '2024-01-02', index: '1'});
    const c = makePhoto({date: '2024-01-03', index: '1'});
    const lookup = buildPhotoLookup([a, b, c]);

    const resolved = resolveMasonryImages(
      [
        makeEntry({date: '2024-01-03', index: '1'}),
        makeEntry({date: '2024-01-01', index: '1'}),
        makeEntry({date: '2024-01-02', index: '1'}),
      ],
      lookup,
    );

    expect(resolved.map((p) => p.meta)).toEqual([c.meta, a.meta, b.meta]);
  });

  it('skips layout entries whose photo is missing from the lookup', () => {
    const a = makePhoto({date: '2024-01-01', index: '1'});
    const lookup = buildPhotoLookup([a]);

    const resolved = resolveMasonryImages(
      [
        makeEntry({date: '2024-01-01', index: '1'}),
        makeEntry({date: '2024-02-02', index: '9'}),
        makeEntry({date: '2024-01-01', index: '2'}),
      ],
      lookup,
    );

    expect(resolved).toHaveLength(1);
    expect(resolved[0].meta).toEqual(a.meta);
  });

  it('attaches the entry className without mutating the source photo', () => {
    const photo = makePhoto({date: '2024-01-01', index: '1'});
    const lookup = buildPhotoLookup([photo]);

    const resolved = resolveMasonryImages(
      [makeEntry({className: 'col-span-2'})],
      lookup,
    );

    expect(resolved[0].className).toBe('col-span-2');
    expect(photo).not.toHaveProperty('className');
  });

  it('returns an empty array for an empty layout', () => {
    expect(resolveMasonryImages([], buildPhotoLookup([]))).toEqual([]);
  });
});
import {describe, expect, it} from 'vitest';

import {
  buildPhotoLookup,
  filterPhotographyNodes,
  resolveMasonryImages,
  resolvePhotoImage,
  sortNodesBySortKeyDesc,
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

describe('filterPhotographyNodes', () => {
  const photography = {kind: {value: 'photography'}};
  const plant = {kind: {value: 'plant'}};
  const missingKind = {};

  it('keeps only nodes whose kind value is photography', () => {
    const result = filterPhotographyNodes([photography, plant, missingKind]);

    expect(result).toEqual([photography]);
  });

  it('drops nodes with a plant kind and nodes missing kind entirely', () => {
    expect(filterPhotographyNodes([plant, missingKind])).toEqual([]);
  });

  it('returns an empty array for empty input', () => {
    expect(filterPhotographyNodes([])).toEqual([]);
  });
});

describe('sortNodesBySortKeyDesc', () => {
  const node = (sortKey?: string) => ({
    sortKey: sortKey === undefined ? undefined : {value: sortKey},
  });

  it('sorts newest first by string comparison', () => {
    const a = node('2024-06-01-001');
    const b = node('2025-11-13-001');
    const c = node('2025-11-13-002');

    expect(sortNodesBySortKeyDesc([a, b, c])).toEqual([c, b, a]);
  });

  it('does not mutate the input array', () => {
    const a = node('2024-06-01-001');
    const b = node('2025-11-13-001');
    const input = [a, b];

    const result = sortNodesBySortKeyDesc(input);

    expect(result).not.toBe(input);
    expect(input).toEqual([a, b]);
  });

  it('puts nodes with a missing sortKey last', () => {
    const dated = node('2024-06-01-001');
    const missing = node(undefined);
    const alsoMissing = node(undefined);

    const result = sortNodesBySortKeyDesc([missing, dated, alsoMissing]);

    expect(result[0]).toBe(dated);
    expect(result.slice(1)).toEqual([missing, alsoMissing]);
  });

  it('returns an empty array for empty input', () => {
    expect(sortNodesBySortKeyDesc([])).toEqual([]);
  });
});

describe('resolvePhotoImage', () => {
  it('uses the MediaImage image when the reference has one with a url', () => {
    const node = {
      image: {
        reference: {
          image: {
            url: 'https://cdn.example.com/new.jpg',
            width: 2048,
            height: 1024,
            altText: 'new alt',
          },
        },
      },
      imageUrl: {value: 'https://cdn.example.com/old.jpg'},
      imageWidth: {value: '100'},
      imageHeight: {value: '50'},
    };

    expect(resolvePhotoImage(node)).toEqual({
      url: 'https://cdn.example.com/new.jpg',
      width: 2048,
      height: 1024,
    });
  });

  it('falls back to the legacy fields when the image reference is null', () => {
    const node = {
      image: {reference: null},
      imageUrl: {value: 'https://cdn.example.com/old.jpg'},
      imageWidth: {value: '100'},
      imageHeight: {value: '50'},
    };

    expect(resolvePhotoImage(node)).toEqual({
      url: 'https://cdn.example.com/old.jpg',
      width: 100,
      height: 50,
    });
  });

  it('falls back to the legacy fields when the MediaImage url is empty', () => {
    const node = {
      image: {reference: {image: {url: '', width: 2048, height: 1024}}},
      imageUrl: {value: 'https://cdn.example.com/old.jpg'},
      imageWidth: {value: '100'},
      imageHeight: {value: '50'},
    };

    expect(resolvePhotoImage(node)).toEqual({
      url: 'https://cdn.example.com/old.jpg',
      width: 100,
      height: 50,
    });
  });

  it('falls back when the node has no image field at all', () => {
    const node = {
      imageUrl: {value: ''},
      imageWidth: {value: null},
      imageHeight: {value: null},
    };

    expect(resolvePhotoImage(node)).toEqual({url: '', width: 0, height: 0});
  });
});
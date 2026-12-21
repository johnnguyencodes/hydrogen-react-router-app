import {describe, expect, it} from 'vitest';

import {
  filterPhotographyNodes,
  resolvePhotoImage,
  sortNodesBySortKeyDesc,
} from './photographyPageUtils';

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
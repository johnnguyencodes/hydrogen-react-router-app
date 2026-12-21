import {describe, it, expect} from 'vitest';
import type {GearType} from './gear';
import {filterVisibleGear, isBlankGear} from './gearVisibility';

const MAIN_PHOTO = {
  url: 'https://example.com/main.jpg',
  width: 100,
  height: 100,
};

function entry(
  type: GearType,
  handle: string,
  mainPhoto: {url: string; width: number; height: number} | null = null,
) {
  return {type, handle, mainPhoto} as const;
}

function photo(meta: Record<string, string>): PhotographyImageWithMetadata {
  return {meta} as any;
}

describe('isBlankGear', () => {
  it('is false when the entry has a main photo', () => {
    expect(
      isBlankGear(entry('camerabody', 'camera-x', MAIN_PHOTO) as any, []),
    ).toBe(false);
  });

  it.each([
    ['camerabody', 'cameraBody'],
    ['lens', 'lens'],
    ['filmstock', 'filmStockBrand'],
    ['filmformat', 'filmFormat'],
  ] as const)(
    'is false when a photo references the handle via %s',
    (type, field) => {
      const photos = [photo({[field]: 'gear-x'})];
      expect(isBlankGear(entry(type, 'gear-x') as any, photos)).toBe(false);
    },
  );

  it('is true when there is no main photo and no photo references the handle', () => {
    expect(
      isBlankGear(entry('lens', 'lens-x') as any, [photo({lens: 'other'})]),
    ).toBe(true);
    expect(isBlankGear(entry('lens', 'lens-x') as any, [])).toBe(true);
  });

  it('is true when the same handle appears on a different type field', () => {
    const photos = [photo({cameraBody: 'shared-handle'})];
    expect(isBlankGear(entry('lens', 'shared-handle') as any, photos)).toBe(
      true,
    );
  });
});

describe('filterVisibleGear', () => {
  it('drops blank entries and preserves order', () => {
    const entries = [
      entry('camerabody', 'camera-x'),
      entry('lens', 'lens-x'),
      entry('filmstock', 'stock-x', MAIN_PHOTO),
      entry('filmformat', 'format-x'),
      entry('lens', 'lens-y'),
    ];
    const photos = [
      photo({cameraBody: 'camera-x'}),
      photo({filmFormat: 'format-x'}),
      photo({lens: 'lens-y'}),
    ];
    expect(filterVisibleGear(entries as any, photos)).toEqual([
      entries[0],
      entries[2],
      entries[3],
      entries[4],
    ]);
  });

  it('keeps the main-photo-only entry when photos are empty', () => {
    const entries = [
      entry('lens', 'lens-x'),
      entry('lens', 'lens-y', MAIN_PHOTO),
    ];
    expect(filterVisibleGear(entries as any, [])).toEqual([entries[1]]);
  });
});

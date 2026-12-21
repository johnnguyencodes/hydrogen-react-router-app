import {describe, expect, it} from 'vitest';
import {
  getMasonryPresetClass,
  isMasonryPreset,
  MASONRY_PRESETS,
} from './masonryPresets';

describe('masonry presets', () => {
  it('maps each of the 8 names to its literal class string', () => {
    expect(MASONRY_PRESETS).toEqual({
      full: 'col-span-12',
      half: 'col-span-12 sm:col-span-6',
      third: 'col-span-12 md:col-span-4',
      'two-thirds': 'col-span-12 md:col-span-8',
      'center-half': 'col-span-12 lg:col-span-6 lg:col-start-4',
      'center-two-thirds': 'col-span-12 md:col-span-8 md:col-start-3',
      'small-third': 'col-span-6 md:col-span-4',
      'small-quarter': 'col-span-6 md:col-span-3',
    });
  });

  it('returns the mapped class for every known preset', () => {
    for (const [name, className] of Object.entries(MASONRY_PRESETS)) {
      expect(isMasonryPreset(name)).toBe(true);
      expect(getMasonryPresetClass(name)).toBe(className);
    }
  });

  it('falls back to full for unknown or non-string presets', () => {
    expect(getMasonryPresetClass('nope')).toBe('col-span-12');
    expect(getMasonryPresetClass('toString')).toBe('col-span-12');
    expect(getMasonryPresetClass(undefined)).toBe('col-span-12');
  });
});

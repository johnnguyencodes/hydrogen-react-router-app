import {describe, expect, it} from 'vitest';

import {formatPhotoMetaRows} from './fancyboxOptions';

function caption(dataset: Record<string, string>) {
  const rows = formatPhotoMetaRows(dataset as DOMStringMap);
  return Object.fromEntries(rows.map((r) => [r.label, r.value]));
}

describe('lightbox caption shutter', () => {
  it.each([
    ['1-640s', '1/640s'],
    ['1/640', '1/640s'],
    ['1-2s', '1/2s'],
    ['1/2', '1/2s'],
    ['30s', '30s'],
    ['1s', '1s'],
  ])('%s -> %s', (raw, expected) => {
    expect(caption({photoShutterspeed: raw}).Shutter).toBe(expected);
  });

  it('hides empty shutter', () => {
    expect(caption({photoShutterspeed: ''}).Shutter).toBeUndefined();
  });
});

describe('lightbox caption aperture and ISO', () => {
  it.each([
    ['f8', 'f/8'],
    ['f/8', 'f/8'],
    ['f56', 'f/5.6'],
    ['f/5.6', 'f/5.6'],
  ])('aperture %s -> %s', (raw, expected) => {
    expect(caption({photoAperture: raw}).Aperture).toBe(expected);
  });

  it.each([
    ['iso-64', '64'],
    ['64', '64'],
  ])('iso %s -> %s', (raw, expected) => {
    expect(caption({photoIso: raw}).ISO).toBe(expected);
  });
});

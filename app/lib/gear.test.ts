import {describe, expect, it} from 'vitest';
import {
  fetchGearByHandle,
  firstGearHit,
  gearToCard,
  photosForGear,
  sortGear,
  type GearEntry,
} from './gear';

function node(type: string, handle: string) {
  return {
    type,
    handle,
    displayName: {value: `Name ${handle}`},
    summary: {value: 'sum'},
    bodyHtml: {value: '<p>b</p>'},
    sortOrder: null,
    date: {value: '2025-01-01'},
    mainPhoto: null,
  };
}

// Fake storefront: `hits` maps a type to the node it returns for the handle.
function fakeStorefront(hits: Record<string, ReturnType<typeof node>>) {
  return {
    graphql: async (_q: unknown, {variables}: any) => ({
      data: {metaobject: hits[variables.type] ?? null},
      errors: undefined,
    }),
  } as any;
}

function photo(meta: Partial<PhotographyImageWithMetadata['meta']>) {
  return {
    alt: '',
    image: {url: 'u', width: 1, height: 1},
    meta: {
      cameraBody: '',
      lens: '',
      filmStockBrand: '',
      filmFormat: '',
      ...meta,
    },
  } as unknown as PhotographyImageWithMetadata;
}

describe('gear lookup', () => {
  it('firstGearHit returns the first non-null result', () => {
    expect(firstGearHit([null, 'a', 'b'])).toBe('a');
    expect(firstGearHit([null, undefined])).toBeNull();
  });

  it('first hit wins, in type order', async () => {
    const gear = await fetchGearByHandle(
      fakeStorefront({
        lens: node('lens', 'x'),
        filmstock: node('filmstock', 'x'),
      }),
      'x',
    );
    expect(gear?.type).toBe('lens');
  });

  it('returns null when no type has the handle', async () => {
    expect(await fetchGearByHandle(fakeStorefront({}), 'nope')).toBeNull();
  });

  it('ignores metaobjects of an unexpected type', async () => {
    const gear = await fetchGearByHandle(
      fakeStorefront({lens: node('other', 'x')}),
      'x',
    );
    expect(gear).toBeNull();
  });
});

describe('photosForGear', () => {
  const photos = [
    photo({cameraBody: 'nikon-f6', lens: 'a'}),
    photo({cameraBody: 'nikon-f2', lens: 'nikon-f6'}),
    photo({filmFormat: '6x45'}),
  ];
  it('matches only the reference field for the gear type', () => {
    expect(photosForGear(photos, 'camerabody', 'nikon-f6')).toEqual([
      photos[0],
    ]);
    expect(photosForGear(photos, 'lens', 'nikon-f6')).toEqual([photos[1]]);
    expect(photosForGear(photos, 'filmformat', '6x45')).toEqual([photos[2]]);
  });
  it('returns an empty list when nothing matches', () => {
    expect(photosForGear(photos, 'filmstock', 'nope')).toEqual([]);
  });
});

describe('sortGear / gearToCard', () => {
  const e = (displayName: string, sortOrder: number | null) =>
    ({displayName, sortOrder}) as GearEntry;
  it('sorts by sort_order, unsorted last, then name', () => {
    const sorted = sortGear([e('B', null), e('C', 1), e('A', null), e('D', 0)]);
    expect(sorted.map((x) => x.displayName)).toEqual(['D', 'C', 'A', 'B']);
  });
  it('links cards to the gear page', () => {
    const card = gearToCard({
      ...e('Nikon F6', null),
      handle: 'nikon-f6',
      summary: 's',
      date: '',
      mainPhoto: null,
    } as GearEntry);
    expect(card.relativeUrlPath).toBe('/photography/film-and-gear/nikon-f6');
    expect(card.media).toEqual([]);
  });
});

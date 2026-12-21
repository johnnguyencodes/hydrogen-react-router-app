import {describe, expect, it} from 'vitest';
import {
  buildRowsGroups,
  fallbackPhoneRows,
  parseMobile,
  rowMaxWidth,
} from './postRows';

const L = (id: string) => ({id, image: {width: 3000, height: 2000}});
const P = (id: string) => ({id, image: {width: 2000, height: 3000}});
const S = (id: string) => ({id, image: {width: 2000, height: 2000}});
const ids = (rows: {id: string}[][]) => rows.map((r) => r.map((p) => p.id));

describe('fallbackPhoneRows', () => {
  it('gives landscape photos their own row', () => {
    expect(ids(fallbackPhoneRows([L('a'), L('b')]))).toEqual([['a'], ['b']]);
  });
  it('pairs portraits and squares in order', () => {
    expect(ids(fallbackPhoneRows([P('a'), S('b'), P('c'), P('d')]))).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
  it('puts a leftover portrait alone, keeping order around landscapes', () => {
    expect(
      ids(fallbackPhoneRows([P('a'), L('b'), P('c'), P('d'), P('e')])),
    ).toEqual([['a'], ['b'], ['c', 'd'], ['e']]);
  });
  it('returns nothing for no photos', () => {
    expect(fallbackPhoneRows([])).toEqual([]);
  });
});

describe('parseMobile', () => {
  it('accepts positive integers summing to the count', () => {
    expect(parseMobile([1, 2], 3)).toEqual([1, 2]);
  });
  it.each([
    [undefined],
    ['1,2'],
    [[]],
    [[1, 1]],
    [[0, 3]],
    [[1.5, 1.5]],
    [[-1, 4]],
    [['1', '2']],
  ])('rejects %j', (value) => {
    expect(parseMobile(value, 3)).toBeNull();
  });
});

describe('buildRowsGroups', () => {
  const all = new Map(
    [L('l1'), L('l2'), P('p1'), P('p2'), P('p3')].map((p) => [p.id, p]),
  );
  const find = (h: string) => all.get(h);

  it('returns no groups for non-arrays', () => {
    expect(buildRowsGroups(undefined, find)).toEqual([]);
    expect(buildRowsGroups('x', find)).toEqual([]);
  });
  it('uses mobile when valid', () => {
    const [g] = buildRowsGroups(
      [{photos: ['l1', 'p1', 'p2'], mobile: [1, 2]}],
      find,
    );
    expect(g.photos).toHaveLength(3);
    expect(ids(g.phoneRows)).toEqual([['l1'], ['p1', 'p2']]);
  });
  it('ignores a bad mobile and falls back', () => {
    const [g] = buildRowsGroups(
      [{photos: ['p1', 'p2', 'l1'], mobile: [5]}],
      find,
    );
    expect(ids(g.phoneRows)).toEqual([['p1', 'p2'], ['l1']]);
  });
  it('skips missing handles without shifting a mobile split', () => {
    const [g] = buildRowsGroups(
      [{photos: ['l1', 'nope', 'p2'], mobile: [2, 1]}],
      find,
    );
    expect(ids([g.photos])).toEqual([['l1', 'p2']]);
    expect(ids(g.phoneRows)).toEqual([['l1'], ['p2']]);
  });
  it('drops groups with no resolvable photos and malformed rows', () => {
    expect(
      buildRowsGroups(
        [{photos: ['nope']}, null, {photos: 'x'}, {photos: [1]}],
        find,
      ),
    ).toEqual([]);
  });
});

describe('rowMaxWidth', () => {
  it('caps by the smallest natural height', () => {
    // ratios 1.5 + 1.5, min height 2000, one 4px gap
    expect(rowMaxWidth([L('a'), L('b')], 4)).toBe(6004);
  });
});

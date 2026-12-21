import {describe, expect, it} from 'vitest';
import {parseNotFoundData, pickRandom, toNotFoundPhoto} from './notFound';

describe('pickRandom', () => {
  it('returns null for an empty list', () => {
    expect(pickRandom([])).toBeNull();
  });
  it('picks by the random value', () => {
    expect(pickRandom(['a', 'b', 'c'], () => 0)).toBe('a');
    expect(pickRandom(['a', 'b', 'c'], () => 0.5)).toBe('b');
    expect(pickRandom(['a', 'b', 'c'], () => 0.999)).toBe('c');
  });
  it('never runs past the end', () => {
    expect(pickRandom(['a', 'b'], () => 1)).toBe('b');
  });
});

describe('toNotFoundPhoto', () => {
  it('is null without a url', () => {
    expect(toNotFoundPhoto(null)).toBeNull();
    expect(toNotFoundPhoto({url: ''})).toBeNull();
  });
  it('uses the alt text, then the fallback', () => {
    expect(toNotFoundPhoto({url: 'u', altText: 'Alt'}, 'Title')?.alt).toBe(
      'Alt',
    );
    expect(toNotFoundPhoto({url: 'u', altText: null}, 'Title')?.alt).toBe(
      'Title',
    );
  });
});

describe('parseNotFoundData', () => {
  it('reads a notFound payload', () => {
    const photo = {url: 'u', alt: 'a', width: 1, height: 2};
    expect(parseNotFoundData({message: 'x', photo})).toEqual({
      message: 'x',
      photo,
    });
  });
  it('treats a plain Response body as a message with no photo', () => {
    expect(parseNotFoundData('/nope not found')).toEqual({
      message: '/nope not found',
      photo: null,
    });
    expect(parseNotFoundData(undefined)).toEqual({message: '', photo: null});
  });
  it('drops a photo with no url', () => {
    expect(parseNotFoundData({message: 'x', photo: {}}).photo).toBeNull();
  });
});

import {describe, expect, it} from 'vitest';

import {SWIPE_THRESHOLD, swipeDirection} from './swipeDirection';

describe('swipeDirection', () => {
  it('returns "left" for a dominant leftward movement', () => {
    expect(swipeDirection(200, 50, 100, 50)).toBe('left');
  });

  it('returns "right" for a dominant rightward movement', () => {
    expect(swipeDirection(100, 50, 200, 50)).toBe('right');
  });

  it('swipes when the horizontal distance is exactly the threshold', () => {
    expect(swipeDirection(0, 0, SWIPE_THRESHOLD, 0)).toBe('right');
    expect(swipeDirection(SWIPE_THRESHOLD, 0, 0, 0)).toBe('left');
  });

  it('returns null when the horizontal distance is one pixel below the threshold', () => {
    expect(swipeDirection(0, 0, SWIPE_THRESHOLD - 1, 0)).toBeNull();
    expect(swipeDirection(SWIPE_THRESHOLD - 1, 0, 0, 0)).toBeNull();
  });

  it('returns null for a tap (no movement)', () => {
    expect(swipeDirection(100, 100, 100, 100)).toBeNull();
  });

  it('returns null when the gesture is mostly vertical', () => {
    expect(swipeDirection(100, 200, 145, 100)).toBeNull();
  });

  it('returns null for a diagonal where |dx| is exactly 1.5 * |dy|', () => {
    expect(swipeDirection(0, 0, 60, 40)).toBeNull();
    expect(swipeDirection(60, 40, 0, 0)).toBeNull();
  });

  it('swipes for a diagonal where |dx| is one pixel above 1.5 * |dy|', () => {
    expect(swipeDirection(0, 0, 61, 40)).toBe('right');
    expect(swipeDirection(61, 40, 0, 0)).toBe('left');
  });

  it('handles upward vertical movement with a negative dy', () => {
    expect(swipeDirection(200, 100, 0, 0)).toBe('left');
    expect(swipeDirection(0, 100, 200, 0)).toBe('right');
    expect(swipeDirection(100, 200, 200, 100)).toBeNull();
  });
});

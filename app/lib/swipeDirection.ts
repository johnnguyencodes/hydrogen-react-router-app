export const SWIPE_THRESHOLD = 40;

export type SwipeDirection = 'left' | 'right' | null;

/** Returns the dominant swipe direction from touch coordinates, or null when the gesture isn't a clear horizontal swipe. */
export function swipeDirection(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SwipeDirection {
  const dx = endX - startX;
  const dy = endY - startY;
  if (Math.abs(dx) < SWIPE_THRESHOLD) return null;
  if (Math.abs(dx) <= 1.5 * Math.abs(dy)) return null;
  return dx < 0 ? 'left' : 'right';
}

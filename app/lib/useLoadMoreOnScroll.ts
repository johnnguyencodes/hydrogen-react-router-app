import {useCallback} from 'react';

/** Clicks the link inside `container` the first time it scrolls near view. */
export function clickWhenVisible(
  container: HTMLElement,
  Observer: typeof IntersectionObserver = globalThis.IntersectionObserver,
): () => void {
  if (!Observer) return () => {};

  let clicked = false;
  const observer = new Observer(
    (entries) => {
      if (clicked) return;
      if (entries.some((entry) => entry.isIntersecting)) {
        clicked = true;
        observer.disconnect();
        container.querySelector('a')?.click();
      }
    },
    {rootMargin: '200px'},
  );
  observer.observe(container);

  return () => observer.disconnect();
}

/**
 * Ref for the element wrapping the "Load more" link. Put it on a plain DOM
 * element, not on a react-router `Link`: `Link` drops the ref cleanup.
 * `pageKey` changes with each loaded page, so a link that is still in view
 * after loading is clicked again.
 */
export function useLoadMoreOnScroll(enabled: boolean, pageKey?: string | null) {
  return useCallback(
    (container: HTMLElement | null) => {
      if (container && enabled && pageKey) return clickWhenVisible(container);
      return undefined;
    },
    [enabled, pageKey],
  );
}

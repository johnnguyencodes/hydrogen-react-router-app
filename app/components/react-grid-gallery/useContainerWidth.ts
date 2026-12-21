import {useRef, useCallback, useState} from 'react';

export function useContainerWidth(defaultContainerWidth: number) {
  const ref = useRef<HTMLElement | null>(null);
  const observerRef = useRef<ResizeObserver | undefined>(undefined);

  const [containerWidth, setContainerWidth] = useState(defaultContainerWidth);
  // False on the server and during hydration; true once the real width is read.
  const [isMeasured, setIsMeasured] = useState(false);

  const containerRef = useCallback((node: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = undefined;

    ref.current = node;

    const updateWidth = () => {
      if (!ref.current) {
        return;
      }
      let width = ref.current.clientWidth;
      try {
        width = ref.current.getBoundingClientRect().width;
      } catch (err) {
        // Keep clientWidth as the fallback if getBoundingClientRect fails
      }
      setContainerWidth(Math.floor(width));
      setIsMeasured(true);
    };

    updateWidth();

    if (node && typeof ResizeObserver !== 'undefined') {
      observerRef.current = new ResizeObserver(updateWidth);
      observerRef.current.observe(node);
    }
  }, []);

  return {containerRef, containerWidth, isMeasured};
}

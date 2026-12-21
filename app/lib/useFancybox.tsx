import {useState, useEffect} from 'react';

import type {FancyboxOptions} from '@fancyapps/ui/dist/fancybox/';

const GALLERY_SELECTOR = '[data-fancybox="gallery"]';

/**
 * Binds Fancybox to the gallery links inside the returned ref's element.
 *
 * The library is about 115 KB (39 KB gzipped) and nothing needs it until
 * someone opens a photo, so it is loaded on the first hover, touch or focus
 * of a gallery link. If a click lands before it has loaded, the click is held
 * back, the library loads, and the same link is clicked again.
 */
export default function useFancybox(options: Partial<FancyboxOptions> = {}) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!root) return;
    const element = root;
    let cancelled = false;
    let bound = false;
    let loading: Promise<void> | undefined;

    function load() {
      loading ??= import('@fancyapps/ui/dist/fancybox/').then(({Fancybox}) => {
        if (cancelled) return;
        Fancybox.bind(element, GALLERY_SELECTOR, options);
        bound = true;
      });
      return loading;
    }

    function galleryLink(event: Event) {
      return event.target instanceof Element
        ? event.target.closest<HTMLElement>(GALLERY_SELECTOR)
        : null;
    }

    function warm(event: Event) {
      if (galleryLink(event)) void load();
    }

    function onClick(event: MouseEvent) {
      if (bound || event.defaultPrevented) return;
      // Same clicks Fancybox itself ignores (new tab, new window, etc).
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      const link = galleryLink(event);
      if (!link) return;
      event.preventDefault();
      void load().then(() => {
        if (!cancelled) link.click();
      });
    }

    element.addEventListener('pointerover', warm, {passive: true});
    element.addEventListener('touchstart', warm, {passive: true});
    element.addEventListener('focusin', warm);
    element.addEventListener('click', onClick, true);

    return () => {
      cancelled = true;
      element.removeEventListener('pointerover', warm);
      element.removeEventListener('touchstart', warm);
      element.removeEventListener('focusin', warm);
      element.removeEventListener('click', onClick, true);
      if (bound) {
        void import('@fancyapps/ui/dist/fancybox/').then(({Fancybox}) =>
          Fancybox.unbind(element, GALLERY_SELECTOR),
        );
      }
    };
  }, [root, options]);

  return [setRoot];
}

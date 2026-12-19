import {useState, useEffect} from 'react';

import {type FancyboxOptions, Fancybox} from '@fancyapps/ui/dist/fancybox/';

const GALLERY_SELECTOR = '[data-fancybox="gallery"]';

export default function useFancybox(options: Partial<FancyboxOptions> = {}) {
  const [root, setRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (root) {
      Fancybox.bind(root, GALLERY_SELECTOR, options);
      return () => Fancybox.unbind(root, GALLERY_SELECTOR);
    }
  }, [root, options]);

  return [setRoot];
}

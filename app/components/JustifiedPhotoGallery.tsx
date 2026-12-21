import {useEffect, useState} from 'react';
import {Gallery} from './react-grid-gallery';

/**
 * The justified, equal-height row gallery used by /photography/photos, without
 * the Fancybox binding. Pages that already bind Fancybox higher up can render
 * this directly; PhotographyPage wraps it with its own binding.
 */
export function JustifiedPhotoGallery({
  images,
  maxRows,
  priorityFirst,
}: {
  images: PhotographyImageWithMetadata[];
  maxRows?: number;
  priorityFirst?: boolean;
}) {
  // Shorter rows on phones so two landscape photos can share a row.
  const [rowHeight, setRowHeight] = useState(180);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const update = () => setRowHeight(query.matches ? 120 : 180);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return (
    <Gallery
      images={images}
      rowHeight={rowHeight}
      maxRows={maxRows}
      priorityFirst={priorityFirst}
    />
  );
}

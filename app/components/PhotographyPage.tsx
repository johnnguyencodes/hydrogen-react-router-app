import {useEffect, useState} from 'react';
import {Gallery} from './react-grid-gallery';
import {fancyboxOptions} from '~/lib/fancyboxOptions';
import useFancybox from '~/lib/useFancybox';

export default function PhotographyPage({
  images,
  HeroContent,
  stretchLastRow,
}: PhotographyPageProps) {
  const [fancyboxRef] = useFancybox(fancyboxOptions);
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
    <div ref={fancyboxRef}>
      <div className="photography mx-auto">
        {HeroContent && <HeroContent />}
        <Gallery
          images={images}
          rowHeight={rowHeight}
          stretchLastRow={stretchLastRow}
        />
      </div>
    </div>
  );
}

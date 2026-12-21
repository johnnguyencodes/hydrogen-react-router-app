import {JustifiedPhotoGallery} from './JustifiedPhotoGallery';
import {EmptyState} from '~/components/EmptyState';
import {fancyboxOptions} from '~/lib/fancyboxOptions';
import useFancybox from '~/lib/useFancybox';

export default function PhotographyPage({
  images,
  HeroContent,
  maxRows,
  emptyState,
}: PhotographyPageProps) {
  const [fancyboxRef] = useFancybox(fancyboxOptions);

  return (
    <div ref={fancyboxRef}>
      <div className="photography mx-auto">
        {HeroContent && <HeroContent />}
        {images.length === 0 && emptyState ? (
          <EmptyState {...emptyState} />
        ) : (
          <JustifiedPhotoGallery images={images} maxRows={maxRows} />
        )}
      </div>
    </div>
  );
}

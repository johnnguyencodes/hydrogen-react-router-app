import {JustifiedPhotoGallery} from './JustifiedPhotoGallery';
import {fancyboxOptions} from '~/lib/fancyboxOptions';
import useFancybox from '~/lib/useFancybox';

export default function PhotographyPage({
  images,
  HeroContent,
  maxRows,
}: PhotographyPageProps) {
  const [fancyboxRef] = useFancybox(fancyboxOptions);

  return (
    <div ref={fancyboxRef}>
      <div className="photography mx-auto">
        {HeroContent && <HeroContent />}
        <JustifiedPhotoGallery images={images} maxRows={maxRows} />
      </div>
    </div>
  );
}

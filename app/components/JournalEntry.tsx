import {JustifiedPhotoGallery} from './JustifiedPhotoGallery';
import type {PlantPhoto} from '~/lib/plantPhotos';
import {returnFormattedDate} from '~/lib/plantPageUtils';

// Photos without stored dimensions get a 3:2 placeholder so the row layout
// still works (object-cover crops the image to it).
const FALLBACK_WIDTH = 1500;
const FALLBACK_HEIGHT = 1000;

function toGalleryImage(
  photo: PlantPhoto,
  fallbackAlt: string,
): PhotographyImageWithMetadata {
  const hasSize = !!photo.width && !!photo.height;
  return {
    alt: photo.alt || fallbackAlt,
    image: {
      url: photo.url,
      width: hasSize ? (photo.width as number) : FALLBACK_WIDTH,
      height: hasSize ? (photo.height as number) : FALLBACK_HEIGHT,
    },
    meta: {
      date: photo.date,
      index: '',
      filmFormat: '',
      cameraBody: '',
      lens: '',
      filmStockBrand: '',
      isoNumber: '',
      aperture: '',
      shutterspeed: '',
    },
  };
}

export function JournalEntry({
  entry,
  productTitle,
  backgroundColor,
  priority = false,
}: JournalEntryComponentProps) {
  const bgColor = `bg-[var(--color-bg-${backgroundColor})]`;

  const formattedEntryDate = returnFormattedDate(entry.date);
  // Photos with no journal text get an entry titled with its date; show the
  // date once and leave no gap for the empty body.
  const title = entry.title.trim();
  const hasTitle =
    title !== '' && title !== entry.date && title !== formattedEntryDate;
  const hasBody = entry.bodyHtml.trim() !== '';

  const galleryImages = entry.photos.map((photo, idx) =>
    toGalleryImage(photo, `${productTitle} journal image ${idx + 1}`),
  );

  // At xl the background undoes the page wrapper's 20px gutter and, past the
  // 1400px page column, grows to the window edge (2xl: at most 100px past the
  // column). The equal padding keeps the content on the wrapper. 50cqw is half
  // the window without the scrollbar; see the container in root.tsx.
  return (
    <div
      className={`journal-entry ${bgColor} xxs:-mx-5 xxs:px-5 xxs:rounded-none xl:[--bleed:calc(20px+max(0px,50cqw-700px))] 2xl:[--bleed:clamp(0px,50cqw-700px,100px)] xl:-mx-(--bleed) xl:px-(--bleed) pb-15 pt-10 2xl:rounded-md`}
      key={entry.date}
    >
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[440px_1fr] lg:items-start lg:gap-x-10">
        <div className="flex-1">
          <div className="mb-3 flex justify-between items-center">
            <div className="flex flex-col">
              {hasTitle ? (
                <span className="text-xl font-medium text-[var(--color-fg-blue)]">
                  {title}
                </span>
              ) : null}
              <span
                className={`font-medium text-[var(--color-fg-blue)] ${hasTitle ? 'text-lg' : 'text-xl'} ${hasBody ? 'mb-2' : ''}`}
              >
                {formattedEntryDate}
              </span>
              {hasBody ? (
                <div
                  className="prose prose-p:text-[var(--color-fg-text)] prose-p:text-sm text-base prose-strong:text-[var(--color-fg-blue)] max-w-[440px] mx-auto lg:mx-0"
                  dangerouslySetInnerHTML={{__html: entry.bodyHtml}}
                ></div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="journal-image-desktop-container">
          <JustifiedPhotoGallery
            images={galleryImages}
            priorityFirst={priority}
          />
        </div>
      </div>
    </div>
  );
}

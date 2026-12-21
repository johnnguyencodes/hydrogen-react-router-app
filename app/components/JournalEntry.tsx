import {ProductImage} from './ProductImage';
import {returnFormattedDate} from '~/lib/plantPageUtils';
import useFancybox from '~/lib/useFancybox';

export function JournalEntry({
  entry,
  productTitle,
  width,
  height,
  backgroundColor,
}: JournalEntryComponentProps) {
  const bgColor = `bg-[var(--color-bg-${backgroundColor})]`;

  const formattedEntryDate = returnFormattedDate(entry.date);
  const isSinglePhoto = entry.photos.length === 1;
  // Photos with no journal text get an entry titled with its date; show the
  // date once and leave no gap for the empty body.
  const title = entry.title.trim();
  const hasTitle =
    title !== '' && title !== entry.date && title !== formattedEntryDate;
  const hasBody = entry.bodyHtml.trim() !== '';

  // use these npm packages
  // lightbox: https://yet-another-react-lightbox.com/plugins/thumbnails
  // justified gallery: https://benhowell.github.io/react-grid-gallery/examples/with-yet-another-react-lightbox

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
          <div className="grid grid-cols-12 gap-1">
            {entry.photos.map((photo, idx) => {
              const isLarge = idx <= 2;
              return (
                <div
                  className={
                    isSinglePhoto
                      ? 'gap-1 col-span-12 lg:col-span-4'
                      : isLarge
                        ? 'gap-1 col-span-6 lg:col-span-4'
                        : 'gap-1 col-span-4 lg:col-span-2'
                  }
                  key={photo.url}
                >
                  <ProductImage
                    image={{
                      __typename: 'Image',
                      url: photo.url,
                    }}
                    alt={
                      photo.alt || `${productTitle} journal image ${idx + 1}`
                    }
                    id={photo.url}
                    className="object-cover w-full h-full hover:brightness-90"
                    width={width}
                    height={height}
                    sizes={
                      isSinglePhoto
                        ? '(min-width: 64em) 400px, 100vw'
                        : isLarge
                          ? '(max-width: 350px) 100px, (max-width: 650px) 200px, (max-width: 950px) 300px, (max-width: 1246px) 400px, 500px'
                          : '(max-width: 660px) 100px, (max-width: 1260px) 200px, 300px'
                    }
                    data-fancybox="gallery"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

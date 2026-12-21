import {useContainerWidth} from './useContainerWidth';
import {buildLayout, buildLayoutFlat} from './buildLayout';
import type {Image as ImageInterface, GalleryProps} from './types';
import * as styles from './styles';
import {PhotographyGridImage} from '../PhotographyGridImage';

export const Gallery = <T extends ImageInterface>({
  images,
  id = 'ReactGridGallery',
  rowHeight = 180,
  maxItems = 9999999,
  margin = 2,
  defaultContainerWidth = 1400,
  maxRows,
  priorityFirst = false,
}: GalleryProps<T>): React.JSX.Element => {
  const {containerRef, containerWidth, isMeasured} = useContainerWidth(
    defaultContainerWidth,
  );

  const preparedImages = images.map((image) => ({
    ...image,
    width: image.image.width,
    height: image.image.height,
  }));

  const thumbnails: GalleryThumbnail<PhotographyImageWithMetadata>[] =
    buildLayoutFlat(preparedImages, {
      containerWidth,
      maxItems,
      rowHeight,
      margin,
    });

  // Identify last row indices
  const lastRowIndices: number[] = [];
  let currentRowWidth = 0;
  for (let i = 0; i < thumbnails.length; i++) {
    const thumb = thumbnails[i];
    const thumbWidthWithMargin = thumb.scaledWidth + margin * 2;
    if (currentRowWidth + thumbWidthWithMargin > containerWidth + 1) {
      lastRowIndices.length = 0;
      currentRowWidth = thumbWidthWithMargin;
    } else {
      currentRowWidth += thumbWidthWithMargin;
    }
    lastRowIndices.push(i);
  }

  // maxRows renders each computed row as its own non-wrapping flex row. The
  // flat flex-wrap layout below can wrap a different number of photos per row
  // than buildLayout computed (it pushes the overflowing photo to the next
  // row), which would leave a short row at the end.
  const rowLayout =
    maxRows !== undefined
      ? buildLayout(preparedImages, {
          containerWidth,
          maxItems: maxRows,
          rowHeight,
          margin,
        })
      : null;

  if (rowLayout) {
    // Inner width is containerWidth + 2 * margin (negative margin below), and
    // each photo spends 2 * margin on its own margins.
    const rowWidth = containerWidth + margin * 2;
    return (
      <div
        id={id}
        ref={containerRef}
        // The server and hydration render only guess the width, which would
        // show the wrong number of photos. Render no photos until the real
        // width is measured; keep roughly maxRows rows of space meanwhile.
        style={
          !isMeasured
            ? {height: maxRows! * (rowHeight + margin * 2)}
            : undefined
        }
      >
        {isMeasured && (
          <div style={{margin: -margin}}>
            {rowLayout.map((row) => {
              const ratios = row.map((item) => item.width / item.height);
              const ratioSum = ratios.reduce((sum, r) => sum + r, 0);
              const usedWidth = row.reduce(
                (sum, item) => sum + item.scaledWidth + margin * 2,
                0,
              );
              // A row that cannot fill the width (not enough photos) keeps the
              // normal row height instead of stretching.
              const isFull = usedWidth >= containerWidth;
              const justifiedHeight =
                (rowWidth - margin * 2 * row.length) / ratioSum;

              const isFirstRow = row === rowLayout[0];

              return (
                <div key={row[0].image.url} style={{display: 'flex'}}>
                  {row.map((thumbnail, index) => (
                    <div
                      key={thumbnail.image.url}
                      style={{
                        margin,
                        position: 'relative',
                        overflow: 'hidden',
                        minWidth: 0,
                        flex: isFull ? `${ratios[index]} 1 0px` : '0 0 auto',
                        height: isFull ? justifiedHeight : rowHeight,
                        width: isFull ? undefined : rowHeight * ratios[index],
                      }}
                    >
                      <PhotographyGridImage
                        image={thumbnail}
                        alt=""
                        className="hover:brightness-90 block w-full h-full object-cover"
                        data-fancybox="gallery"
                        priority={priorityFirst && isFirstRow && index === 0}
                        width={Math.round(
                          isFull
                            ? justifiedHeight * ratios[index]
                            : rowHeight * ratios[index],
                        )}
                        height={Math.round(
                          isFull ? justifiedHeight : rowHeight,
                        )}
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div id={id} ref={containerRef}>
      <div
        style={{
          ...styles.gallery,
          margin: -margin,
          display: 'flex',
          flexWrap: 'wrap',
          // Force all items in a row to have the same height
          alignItems: 'stretch',
        }}
      >
        {thumbnails.map((thumbnail, index) => {
          const isLastRow = lastRowIndices.includes(index);
          const ratio = thumbnail.image.width / thumbnail.image.height;

          const calcWidth = isLastRow
            ? rowHeight * ratio
            : thumbnail.scaledWidth;
          const calcHeight = isLastRow ? rowHeight : thumbnail.scaledHeight;

          return (
            <div
              key={thumbnail.image.url}
              style={{
                margin,
                position: 'relative',
                overflow: 'hidden',
                // flexGrow handles the "justification" stretching
                flexGrow: isLastRow ? 0 : ratio * 100,
                // flexBasis gives flexbox a starting point based on the image's proportions
                flexBasis: isLastRow
                  ? rowHeight * ratio
                  : thumbnail.scaledWidth,
                // We lock the height for the last row,
                // but let the others find a common height that fits the width
                height: isLastRow ? rowHeight : 'auto',
                minHeight: isLastRow ? 'none' : rowHeight,
              }}
            >
              <PhotographyGridImage
                image={thumbnail}
                alt=""
                className="hover:brightness-90 block w-full h-full object-cover"
                data-fancybox="gallery"
                priority={priorityFirst && index === 0}
                width={Math.round(calcWidth)}
                height={Math.round(calcHeight)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

Gallery.displayName = 'Gallery';

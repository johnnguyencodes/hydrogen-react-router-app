import {photoAlt} from '~/lib/photoAlt';
import MasonryGallery from '~/components/MasonryGallery';
import {Image} from '~/lib/hydrogen-classic/Image';
import {getMasonryPresetClass} from '~/lib/masonryPresets';
import {buildPhotoMetaDataAttributes} from '~/lib/photoMetaDataAttributes';
import {
  aspectRatio,
  buildRowsGroups,
  rowMaxWidth,
  type RowsBlockRow,
} from '~/lib/postRows';

// The `post` metaobject's `blocks` JSON. Mirrors `Block` in the metafield
// editor (src/content/posts.ts). Photos are referenced by photo handle.
export type PostBlock =
  | {type: 'text'; html: string}
  | {type: 'photo'; photo: string}
  | {type: 'two_up'; photos: [string, string]}
  | {type: 'masonry'; items: {photo: string; preset: string}[]}
  | {type: 'rows'; rows: RowsBlockRow[]};

/** A resolved photo from the post's `photos` list, keyed by metaobject handle. */
export type PostPhoto = PhotographyImageWithMetadata & {handle: string};

// Same width steps as MasonryGallery's outer container, so text blocks, the
// title and tags start at the photos' left edge at every width.
export const POST_CONTAINER_CLASS =
  'mx-auto xxs:max-w-[320px] xs:max-w-[375px] sm:max-w-[640px] md:max-w-[768px] lg:max-w-[1024px] xl:max-w-[1280px] 2xl:max-w-[1400px]';

// Literal strings so Tailwind generates them.
const PHOTO_CLASS = 'col-span-12';
const TWO_UP_CLASS = 'col-span-6';

function gallery(
  entries: {photo: string; className: string}[],
  photosByHandle: Map<string, PostPhoto>,
): MasonryGalleryImage[] {
  return entries.flatMap(({photo, className}) => {
    const found = photosByHandle.get(photo);
    return found ? [{...found, className}] : [];
  });
}

// Same gap as the masonry gallery (`gap-1`).
const ROW_GAP_PX = 4;

// Container widths at each breakpoint (see POST_CONTAINER_CLASS) minus the
// `px-6`/`lg:px-8` page padding, for the `sizes` hint.
const SIZE_STEPS: [number, number][] = [
  [1400, 1400 - 64],
  [1280, 1280 - 64],
  [1024, 1024 - 64],
  [768, 768 - 48],
  [640, 640 - 48],
];

function rowSizes(share: number, phoneShare: number) {
  return [
    ...SIZE_STEPS.map(
      ([min, width]) => `(min-width: ${min}px) ${Math.round(width * share)}px`,
    ),
    `calc((100vw - 48px) * ${phoneShare.toFixed(4)})`,
  ].join(', ');
}

function share(ratio: number, ratios: number[]) {
  return ratio / ratios.reduce((total, r) => total + r, 0);
}

/**
 * One hand-grouped row. The DOM is the phone rows; at sm and up the phone-row
 * wrappers become `display: contents` so all photos sit in one flex row. Each
 * photo has `flex: <aspect ratio> 1 0` and its own aspect-ratio, so widths
 * follow the ratios, heights match, and the row fills exactly with no JS.
 */
function RowsGroupView({
  group,
  priority = false,
}: {
  group: {photos: PostPhoto[]; phoneRows: PostPhoto[][]};
  /** The first photo of the post: eager and high fetch priority. */
  priority?: boolean;
}) {
  const groupRatios = group.photos.map(aspectRatio);
  return (
    <div
      className="mx-auto flex w-full flex-col gap-1 sm:max-w-[var(--row-max)] sm:flex-row"
      style={
        {
          '--row-max': `${rowMaxWidth(group.photos, ROW_GAP_PX)}px`,
        } as React.CSSProperties
      }
    >
      {group.phoneRows.map((phoneRow, rowIndex) => {
        const phoneRatios = phoneRow.map(aspectRatio);
        return (
          <div
            key={phoneRow.map((photo) => photo.handle).join('|')}
            className="mx-auto flex w-full max-w-[var(--phone-max)] gap-1 sm:contents"
            style={
              {
                '--phone-max': `${rowMaxWidth(phoneRow, ROW_GAP_PX)}px`,
              } as React.CSSProperties
            }
          >
            {phoneRow.map((photo, photoIndex) => {
              const ratio = aspectRatio(photo);
              return (
                <div
                  key={photo.handle}
                  className="relative min-w-0 overflow-hidden"
                  // flex-grow sums below 1 leave free space unfilled, so scale it up.
                  style={{
                    flex: `${Math.round(ratio * 1000)} 1 0%`,
                    aspectRatio: ratio,
                  }}
                >
                  <a
                    data-fancybox="gallery"
                    href={photo.image.url}
                    {...buildPhotoMetaDataAttributes(photo.meta)}
                  >
                    <Image
                      data={photo.image}
                      alt={photoAlt(photo.alt, photo.meta)}
                      className="block h-full w-full object-cover hover:brightness-90"
                      sizes={rowSizes(
                        share(ratio, groupRatios),
                        share(ratio, phoneRatios),
                      )}
                      loading={
                        priority && rowIndex === 0 && photoIndex === 0
                          ? 'eager'
                          : 'lazy'
                      }
                      fetchPriority={
                        priority && rowIndex === 0 && photoIndex === 0
                          ? 'high'
                          : undefined
                      }
                    />
                  </a>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function BlockView({
  block,
  photosByHandle,
  priority,
}: {
  block: PostBlock;
  photosByHandle: Map<string, PostPhoto>;
  /** This is the first block with photos: its first photo is the likely LCP image. */
  priority: boolean;
}) {
  switch (block.type) {
    case 'text':
      if (typeof block.html !== 'string' || block.html === '') return null;
      return (
        <div className={POST_CONTAINER_CLASS}>
          <div
            className="my-6 max-w-[704px] text-base/7 text-[var(--color-fg-text)] break-words [&_h2]:mt-12 [&_h2]:text-3xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-[var(--color-fg-blue)] [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_img]:max-w-full [&_p]:mt-6 [&_pre]:overflow-x-auto [&_ul]:mt-6 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mt-6 [&_ol]:list-decimal [&_ol]:pl-6"
            dangerouslySetInnerHTML={{__html: block.html}}
          />
        </div>
      );
    case 'photo': {
      const images = gallery(
        [{photo: block.photo, className: PHOTO_CLASS}],
        photosByHandle,
      );
      return images.length ? (
        <div className="my-6">
          <MasonryGallery images={images} priorityFirst={priority} />
        </div>
      ) : null;
    }
    case 'two_up': {
      const handles = Array.isArray(block.photos) ? block.photos : [];
      const images = gallery(
        handles.map((photo) => ({photo, className: TWO_UP_CLASS})),
        photosByHandle,
      );
      return images.length ? (
        <div className="my-6">
          <MasonryGallery images={images} priorityFirst={priority} />
        </div>
      ) : null;
    }
    case 'masonry': {
      const items = Array.isArray(block.items) ? block.items : [];
      const images = gallery(
        items.map((item) => ({
          photo: item?.photo,
          className: getMasonryPresetClass(item?.preset),
        })),
        photosByHandle,
      );
      return images.length ? (
        <div className="my-6">
          <MasonryGallery images={images} priorityFirst={priority} />
        </div>
      ) : null;
    }
    case 'rows': {
      const groups = buildRowsGroups(block.rows, (handle) =>
        photosByHandle.get(handle),
      );
      return groups.length ? (
        <div className="my-6">
          <div className={`${POST_CONTAINER_CLASS} flex flex-col gap-1`}>
            {groups.map((group, groupIndex) => (
              <RowsGroupView
                key={group.photos.map((photo) => photo.handle).join('|')}
                group={group}
                priority={priority && groupIndex === 0}
              />
            ))}
          </div>
        </div>
      ) : null;
    }
    default:
      return null;
  }
}

export function PostBlocks({
  blocks,
  photos,
}: {
  blocks: PostBlock[];
  photos: PostPhoto[];
}) {
  const photosByHandle = new Map(photos.map((photo) => [photo.handle, photo]));
  const blockList = Array.isArray(blocks) ? blocks : [];
  // Only the first block with photos gets the eager, high priority photo.
  const firstPhotoBlock = blockList.findIndex((block) =>
    ['photo', 'two_up', 'masonry', 'rows'].includes(block?.type),
  );
  return (
    <div className="px-6 lg:px-8">
      {blockList.map((block, index) => (
        <BlockView
          // Blocks have no id; the list is static per render, so index is stable.
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          block={block}
          photosByHandle={photosByHandle}
          priority={index === firstPhotoBlock}
        />
      ))}
    </div>
  );
}

export default PostBlocks;

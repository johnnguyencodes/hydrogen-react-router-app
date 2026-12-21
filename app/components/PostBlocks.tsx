import MasonryGallery from '~/components/MasonryGallery';
import {getMasonryPresetClass} from '~/lib/masonryPresets';

// The `post` metaobject's `blocks` JSON. Mirrors `Block` in the metafield
// editor (src/content/posts.ts). Photos are referenced by photo handle.
export type PostBlock =
  | {type: 'text'; html: string}
  | {type: 'photo'; photo: string}
  | {type: 'two_up'; photos: [string, string]}
  | {type: 'masonry'; items: {photo: string; preset: string}[]};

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

function BlockView({
  block,
  photosByHandle,
}: {
  block: PostBlock;
  photosByHandle: Map<string, PostPhoto>;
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
          <MasonryGallery images={images} />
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
          <MasonryGallery images={images} />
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
          <MasonryGallery images={images} />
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
  return (
    <div className="px-6 lg:px-8">
      {(Array.isArray(blocks) ? blocks : []).map((block, index) => (
        <BlockView
          // Blocks have no id; the list is static per render, so index is stable.
          // eslint-disable-next-line react/no-array-index-key
          key={index}
          block={block}
          photosByHandle={photosByHandle}
        />
      ))}
    </div>
  );
}

export default PostBlocks;

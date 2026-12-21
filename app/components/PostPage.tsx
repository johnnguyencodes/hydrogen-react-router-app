import MasonryGallery from '~/components/MasonryGallery';
import {PostBlocks, POST_CONTAINER_CLASS} from '~/components/PostBlocks';
import {fancyboxOptions} from '~/lib/fancyboxOptions';
import {formatLongDate} from '~/lib/plantPageUtils';
import type {Post} from '~/lib/posts';
import useFancybox from '~/lib/useFancybox';
import {photoAlt} from '~/lib/photoAlt';

/**
 * A post's page body, shared by the photography journal and plants blog
 * routes. One gutter only: PostBlocks pads its own content with `px-6 lg:px-8`,
 * so the title and hero use the same padding and nothing adds a margin on top.
 */
export function PostPage({post}: {post: Post}) {
  const [fancyboxRef] = useFancybox(fancyboxOptions);
  // A photo with no alt text of its own is described by the post's title.
  const photos = post.photos.map((p) => ({
    ...p,
    alt: photoAlt(p.alt, p.meta, post.title),
  }));
  const hero = photos.find((p) => p.handle === post.heroPhoto?.handle);

  return (
    <article ref={fancyboxRef} className="mt-4 text-[var(--color-fg-text)]">
      <header className="px-6 lg:px-8">
        <div className={POST_CONTAINER_CLASS}>
          <h1 className="text-3xl font-medium leading-tight text-balance text-[var(--color-fg-blue)]">
            {post.title}
          </h1>
          {post.date ? (
            <time
              dateTime={post.date}
              className="mt-2 block text-sm text-[var(--color-fg-text)]"
            >
              {formatLongDate(post.date)}
            </time>
          ) : null}
        </div>
      </header>
      {hero ? (
        <div className="my-6 px-6 lg:px-8">
          <MasonryGallery images={[{...hero, className: 'col-span-12'}]} />
        </div>
      ) : null}
      <PostBlocks blocks={post.blocks} photos={photos} />
      {post.tags.length > 0 ? (
        <div className="px-6 lg:px-8">
          <ul
            aria-label="Tags"
            className={`${POST_CONTAINER_CLASS} my-8 flex flex-wrap gap-2`}
          >
            {post.tags.map((tag) => (
              <li key={tag} className="text-sm text-[var(--color-fg-yellow)]">
                #{tag.toUpperCase()}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

import {Image} from '~/lib/hydrogen-classic/Image';
import {Link} from 'react-router';
import {formatLongDate} from '~/lib/plantPageUtils';
import {CardColumns} from '~/components/CardColumns';
import {EmptyState} from '~/components/EmptyState';

/** A post card; also used by the plants page's blog section. */
export function PostCard({
  post,
  showTags = false,
  order,
}: {
  post: PageSeoData;
  showTags?: boolean;
  /** Reading position; orders the cards when the stacks collapse to one column. */
  order?: number;
}) {
  const formattedDate = post.publishedAt
    ? formatLongDate(post.publishedAt)
    : '';
  const tags =
    showTags && post.tags
      ? post.tags
          .split(',')
          .map((tag: string) => tag.trim())
          .filter((tag: string) => tag !== '')
      : [];
  const image = post.media[0];

  return (
    <Link to={post.relativeUrlPath} className="block" style={{order}}>
      <article className="flex flex-col rounded-md bg-[var(--color-bg-2)] mb-3">
        <div className="px-4 py-2 flex flex-col flex-1">
          <h3 className="text-xl font-semibold text-[var(--color-fg-blue)]">
            {post.title}
          </h3>
          <p className="mt-1 text-xs tracking-wide uppercase text-[color-mix(in_oklab,var(--color-fg-text)_70%,transparent)]">
            {formattedDate}
            {tags.length > 0
              ? ' ' + tags.map((tag) => `#${tag.toUpperCase()}`).join(' ')
              : null}
          </p>
        </div>
        {image && (
          <div className="w-full">
            <Image
              data={image}
              aspectRatio={`${image.width.toString()}/${image.height.toString()}`}
              sizes="(min-width: 45em) 20vw, 50vw"
              className="block w-full h-auto object-contain"
            />
          </div>
        )}
        <div className="px-4 pt-2 pb-3 flex flex-col flex-1">
          <p className="text-[var(--color-fg-text)]">{post.description}</p>
        </div>
      </article>
    </Link>
  );
}

/** Post cards in the homepage feed's 1/2/3 column placement. */
export function PostCardList({
  posts,
  showTags,
  emptyState,
}: {
  posts: PageSeoData[];
  showTags?: boolean;
  emptyState?: PhotographyArticleSectionProps['emptyState'];
}) {
  const items = posts
    .filter((post) => post.status === 'active')
    .map((post) => ({
      key: post.relativeUrlPath,
      title: post.title,
      excerpt: post.description,
      image: post.media[0] ?? null,
      post,
    }));
  if (items.length === 0 && emptyState) return <EmptyState {...emptyState} />;
  return (
    <CardColumns
      items={items}
      renderCard={(item, order) => (
        <PostCard
          key={item.key}
          post={item.post}
          showTags={showTags}
          order={order}
        />
      )}
    />
  );
}

export function PhotographyArticleSection({
  photographyArticleSectionProps,
  showTags = false,
}: {
  photographyArticleSectionProps: PhotographyArticleSectionProps;
  /** Show each post's tags after its date (the journal page). */
  showTags?: boolean;
}) {
  return (
    <div className="article-posts my-5">
      <div className="mb-1">
        <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
          {photographyArticleSectionProps.sectionTitle}
        </h2>
        <p className="text-[var(--color-fg-text)] py-1">
          {photographyArticleSectionProps.sectionDescription}
        </p>
      </div>
      <PostCardList
        posts={photographyArticleSectionProps.pageSeoDataArray}
        showTags={showTags}
        emptyState={photographyArticleSectionProps.emptyState}
      />
    </div>
  );
}

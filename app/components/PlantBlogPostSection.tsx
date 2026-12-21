import {Image} from '~/lib/hydrogen-classic/Image';
import {Link} from 'react-router';
import {formatTimeStampToMDY} from '~/lib/plantPageUtils';
import {EmptyState} from '~/components/EmptyState';
import {Badge} from '~/components/ui/badge';

/** How many posts follow the featured one. */
export const PLANT_BLOG_SMALL_CARD_COUNT = 4;

function BlogPostTags({tags}: {tags?: string}) {
  if (!tags) return null;
  const parsed = tags
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag !== '');
  if (parsed.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 pb-1">
      {parsed.map((tag) => (
        <Badge key={tag} variant="category">
          {tag}
        </Badge>
      ))}
    </div>
  );
}

/**
 * The plants page's blog section: the newest post (posts arrive newest first)
 * is the featured card, the next four are the small cards. With no posts the
 * section shows an empty-state line.
 */
export function BlogPostSection({posts}: {posts: PageSeoData[]}) {
  const published = posts.filter((post) => post.status === 'active');
  if (published.length === 0) {
    return (
      <div className="plant-blog-posts mb-10 2xl:mb-16">
        <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
          Plant Knowledge Center
        </h2>
        <EmptyState message="No posts yet" to="/" linkLabel="Back to home" />
      </div>
    );
  }
  const [featured, ...rest] = published;
  const smallPosts = rest.slice(0, PLANT_BLOG_SMALL_CARD_COUNT);
  const featuredImage = featured.media[0];

  return (
    <div className="plant-blog-posts mb-10 2xl:mb-16">
      <div className="mb-5">
        <h2 className="text-3xl font-medium leading-tight text-[var(--color-fg-blue)]">
          Plant Knowledge Center
        </h2>
        <p className="text-[var(--color-fg-text)] text-lg py-1">
          Here&apos;s what I learned from taking care of my plants:
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
        <div className="col-span-1 sm:sticky sm:top-20">
          <div className="rounded-md bg-[var(--color-bg-2)] overflow-hidden flex-shrink-0 w-full p-2">
            <Link
              className="featured-product group"
              to={featured.relativeUrlPath}
            >
              <div className="p-2">
                {featuredImage ? (
                  <Image
                    data={featuredImage}
                    aspectRatio="1/1"
                    sizes="(min-width: 45em) 20vw, 50vw"
                    className="group-hover:brightness-90 object-cover"
                  />
                ) : null}
                <div className="pt-2">
                  <BlogPostTags tags={featured.tags} />
                  <h3 className="text-xl font-medium text-[var(--color-fg-blue)]">
                    {featured.title}
                  </h3>
                  <div className="text-[var(--color-fg-text)] text-lg">
                    <p>{featured.description}</p>
                    <p>{formatTimeStampToMDY(featured.publishedAt)}</p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
        {smallPosts.length > 0 ? (
          <div className="col-span-1">
            {smallPosts.map((blogPost) => {
              const image = blogPost.media[0];
              return (
                <div key={blogPost.relativeUrlPath}>
                  <div className="rounded-md bg-[var(--color-bg-2)] overflow-hidden flex-shrink-0 w-full mb-5 p-2">
                    <Link
                      className="featured-product group"
                      to={blogPost.relativeUrlPath}
                    >
                      <div className="flex">
                        {image ? (
                          <div className="w-28 shrink-0 p-2 sm:w-[200px]">
                            <Image
                              data={image}
                              aspectRatio="1/1"
                              width={200}
                              height={200}
                              className="group-hover:brightness-90 object-cover"
                            />
                          </div>
                        ) : null}
                        <div className="min-w-0 flex-1 p-2">
                          <BlogPostTags tags={blogPost.tags} />
                          <h3 className="text-xl font-medium text-[var(--color-fg-blue)]">
                            {blogPost.title}
                          </h3>
                          <div className="text-[var(--color-fg-text)] text-lg">
                            <p>{formatTimeStampToMDY(blogPost.publishedAt)}</p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

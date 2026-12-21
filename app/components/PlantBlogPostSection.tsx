import {PostCardList} from '~/components/PhotographyArticleSection';

export function BlogPostSection({posts}: {posts: PageSeoData[]}) {
  if (posts.length === 0) return null;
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
      <PostCardList posts={posts} showTags />
    </div>
  );
}

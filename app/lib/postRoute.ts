import type {LoaderFunctionArgs} from 'react-router';
import {getSeoMeta} from '~/lib/hydrogen-classic/getSeoMeta';
import {getPost, type Post, type PostSection} from '~/lib/posts';
import {withPageTitle} from '~/lib/seo';
import {notFound} from '~/lib/notFound';
import {storefrontClientContext} from '~/lib/storefront';

/**
 * Loads a post for `/<section>/.../<slug>`. A missing post, a draft, or a post
 * of the other section is a 404, handled by the site's usual error boundary.
 */
export async function loadPostForSection(
  {context, params}: LoaderFunctionArgs,
  section: PostSection,
) {
  const slug = params.slug;
  if (!slug) throw await notFound(context, 'Not found');
  const post = await getPost(context.get(storefrontClientContext), slug);
  if (!post || post.section !== section) {
    throw await notFound(context, 'Not found');
  }
  return {post};
}

/** Page seo for a post, in the shape `getSeoMeta`/`withPageTitle` expect. */
export function postSeo(post: Post, basePath: string) {
  const relativeUrlPath = `${basePath}/${post.slug}`;
  const image = post.heroPhoto?.image;
  return {
    title: post.title,
    description: post.seoDescription || post.excerpt,
    url: `https://www.johnnguyen.codes${relativeUrlPath}`,
    relativeUrlPath,
    pageType: 'article',
    tags: post.tags.join(','),
    updatedAt: post.date,
    publishedAt: post.date,
    media: image?.url
      ? [
          {
            url: image.url,
            width: image.width,
            height: image.height,
            altText: post.heroPhoto?.alt || post.title,
          },
        ]
      : [],
  };
}

export function postMeta(
  matches: unknown,
  data: {post: Post} | undefined,
  basePath: string,
) {
  const rootSeo = (matches as any)?.[1]?.data?.seo;
  return getSeoMeta(
    rootSeo,
    withPageTitle(data?.post && postSeo(data.post, basePath)),
  );
}

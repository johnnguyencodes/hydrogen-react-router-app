import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router';
import {describe, expect, it} from 'vitest';
import {BlogPostSection} from '~/components/PlantBlogPostSection';

function makePosts(count: number): PageSeoData[] {
  return Array.from({length: count}, (_, i) => ({
    status: 'active',
    title: `Post ${i}`,
    description: `Excerpt ${i}`,
    url: `/plants/blog/post-${i}`,
    relativeUrlPath: `/plants/blog/post-${i}`,
    pageType: 'article',
    tags: 'soil, care',
    publishedAt: `2026-0${(i % 9) + 1}-15`,
    updatedAt: `2026-0${(i % 9) + 1}-15`,
    media: [
      {
        url: `https://cdn.example.com/p${i}.jpg`,
        width: 1600,
        height: 1000,
        altText: `Alt ${i}`,
      },
    ],
  })) as PageSeoData[];
}

const render = (n: number) =>
  renderToStaticMarkup(
    createElement(
      MemoryRouter,
      null,
      createElement(BlogPostSection, {posts: makePosts(n)}),
    ),
  );
const links = (html: string) =>
  html.match(/href="\/plants\/blog\/[^"]+"/g) ?? [];

describe('BlogPostSection', () => {
  it('shows the empty state with 0 posts', () => {
    const html = render(0);
    expect(html).toContain('No posts yet');
    expect(html).toContain('Back to home');
    expect(html).not.toContain('<img');
  });
  it('shows only the featured card for 1 post', () => {
    const html = render(1);
    expect(links(html)).toHaveLength(1);
    expect(html).toContain('Excerpt 0');
    expect(html).not.toContain('w-28');
  });
  it('shows featured plus small cards for 3 posts', () => {
    const html = render(3);
    expect(links(html)).toEqual([
      'href="/plants/blog/post-0"',
      'href="/plants/blog/post-1"',
      'href="/plants/blog/post-2"',
    ]);
    expect(html.match(/w-28/g)).toHaveLength(2);
    expect(html).not.toContain('Excerpt 1');
  });
  it('caps at 1 featured + 4 small for 5+ posts', () => {
    const html = render(8);
    expect(links(html)).toHaveLength(5);
    expect(html.match(/w-28/g)).toHaveLength(4);
    expect(html).not.toContain('post-5');
  });
});

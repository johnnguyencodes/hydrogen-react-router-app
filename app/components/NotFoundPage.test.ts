import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router';
import {describe, expect, it} from 'vitest';
import {EmptyState} from './EmptyState';
import {NotFoundPage} from './NotFoundPage';

const wrap = (el: React.ReactElement) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, el));

describe('NotFoundPage', () => {
  it('links to plants, blog, gear and home', () => {
    const html = wrap(createElement(NotFoundPage, {photo: null}));
    expect(html).toContain('This page wandered off');
    for (const href of [
      '/plants',
      '/photography/journal',
      '/photography/film-and-gear',
      '/',
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
  });
  it('shows no image without a photo', () => {
    expect(wrap(createElement(NotFoundPage, {photo: null}))).not.toContain(
      '<img',
    );
  });
  it('renders the photo with its alt text', () => {
    const html = wrap(
      createElement(NotFoundPage, {
        photo: {
          url: 'https://cdn.shopify.com/s/files/a.jpg',
          alt: 'A fern',
          width: 800,
          height: 600,
        },
      }),
    );
    expect(html).toContain('alt="A fern"');
    expect(html).toContain('cdn.shopify.com/s/files/a.jpg');
  });
});

describe('EmptyState', () => {
  it('is one line with a link back', () => {
    const html = wrap(
      createElement(EmptyState, {
        message: 'No journal entries yet',
        to: '/plants/collections/all-plants',
        linkLabel: 'Back to all plants',
      }),
    );
    expect(html).toContain('No journal entries yet');
    expect(html).toContain('href="/plants/collections/all-plants"');
    expect(html).toContain('Back to all plants');
    expect(html).not.toContain('<img');
  });
});

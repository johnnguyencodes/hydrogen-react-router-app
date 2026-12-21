import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {PostBlocks, type PostBlock, type PostPhoto} from './PostBlocks';

function photo(handle: string): PostPhoto {
  return {
    handle,
    alt: `alt ${handle}`,
    image: {
      url: `https://files.johnnguyen.codes/${handle}.jpg`,
      width: 3000,
      height: 2000,
    },
    meta: {
      fileType: 'jpg',
      date: '2025-11-13',
      index: '001',
      filmFormat: '',
      cameraBody: 'nikon-d850',
      lens: '',
      filmStockBrand: '',
      isoNumber: '',
      aperture: '',
      shutterspeed: '',
    },
  };
}

const photos = ['a', 'b', 'c'].map(photo);

function render(blocks: PostBlock[]) {
  return renderToStaticMarkup(createElement(PostBlocks, {blocks, photos}));
}

describe('PostBlocks', () => {
  it('renders text html', () => {
    const html = render([{type: 'text', html: '<p>Hello <em>world</em></p>'}]);
    expect(html).toContain('<p>Hello <em>world</em></p>');
  });

  it('renders a photo block with srcset', () => {
    const html = render([{type: 'photo', photo: 'a'}]);
    expect(html).toContain('alt a');
    expect(html).toContain('srcSet="');
    expect(html).toContain('col-span-12');
  });

  it('renders two_up as two half-width photos', () => {
    const html = render([{type: 'two_up', photos: ['a', 'b']}]);
    expect(html).toContain('alt a');
    expect(html).toContain('alt b');
    expect(html.match(/col-span-6/g)).toHaveLength(2);
  });

  it('renders masonry items with their preset classes, unknown as full', () => {
    const html = render([
      {
        type: 'masonry',
        items: [
          {photo: 'a', preset: 'third'},
          {photo: 'b', preset: 'center-half'},
          {photo: 'c', preset: 'bogus'},
        ],
      },
    ]);
    expect(html).toContain('col-span-12 md:col-span-4');
    expect(html).toContain('lg:col-span-6 lg:col-start-4');
    expect(html).toContain('alt c');
  });

  it('skips missing handles without crashing', () => {
    const html = render([
      {type: 'photo', photo: 'missing'},
      {type: 'two_up', photos: ['a', 'missing']},
      {type: 'masonry', items: [{photo: 'missing', preset: 'full'}]},
      {type: 'text', html: '<p>kept</p>'},
    ]);
    expect(html).toContain('alt a');
    expect(html).not.toContain('missing');
    expect(html).toContain('<p>kept</p>');
  });

  it('ignores unknown block types', () => {
    const html = render([
      {type: 'video'} as unknown as PostBlock,
      {type: 'text', html: '<p>ok</p>'},
    ]);
    expect(html).toContain('<p>ok</p>');
  });
});

describe('PostBlocks rows', () => {
  it('renders each group as one row with phone rows inside', () => {
    const html = render([
      {type: 'rows', rows: [{photos: ['a', 'b', 'c'], mobile: [1, 2]}]},
    ]);
    expect(html.match(/data-fancybox="gallery"/g)).toHaveLength(3);
    expect(html.match(/sm:contents/g)).toHaveLength(2);
    expect(html).toContain('srcSet="');
  });

  it('skips unknown handles and renders nothing when none resolve', () => {
    expect(render([{type: 'rows', rows: [{photos: ['nope']}]}])).not.toContain(
      'data-fancybox',
    );
    const html = render([{type: 'rows', rows: [{photos: ['a', 'nope']}]}]);
    expect(html.match(/data-fancybox="gallery"/g)).toHaveLength(1);
  });
});

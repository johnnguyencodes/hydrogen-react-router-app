import {describe, expect, it} from 'vitest';
import type {RssChannel, RssItem} from '~/lib/rss';
import {buildRssXml, escapeXml, toRfc822} from '~/lib/rss';

const CHANNEL: RssChannel = {
  title: 'Plants & Photos',
  link: 'https://www.johnnguyen.codes',
  description: "John's journal",
  language: 'en',
  selfUrl: 'https://www.johnnguyen.codes/rss.xml',
  lastBuildDate: new Date('2024-06-15T12:00:00Z'),
};

function item(overrides: Partial<RssItem> = {}): RssItem {
  return {
    title: 'Monstera',
    link: 'https://www.johnnguyen.codes/plants/monstera',
    guid: 'monstera-1',
    pubDate: new Date('2024-06-15T12:00:00Z'),
    descriptionHtml: '<p>Hello</p>',
    ...overrides,
  };
}

describe('escapeXml', () => {
  it('escapes &, <, >, " and apostrophe', () => {
    expect(escapeXml(`&<>"'`)).toBe(
      '&amp;&lt;&gt;&quot;&apos;',
    );
  });

  it('leaves plain text alone', () => {
    expect(escapeXml('hello world')).toBe('hello world');
  });
});

describe('toRfc822', () => {
  it('formats a known UTC date with English abbreviations', () => {
    expect(toRfc822(new Date('2024-06-15T12:00:00Z'))).toBe(
      'Sat, 15 Jun 2024 12:00:00 GMT',
    );
  });

  it('zero pads single-digit days, hours, minutes and seconds', () => {
    expect(toRfc822(new Date('2024-01-02T03:04:05Z'))).toBe(
      'Tue, 02 Jan 2024 03:04:05 GMT',
    );
  });
});

describe('buildRssXml', () => {
  it('includes the channel fields and the atom:link', () => {
    const xml = buildRssXml(CHANNEL, []);
    expect(xml).toContain('<title>Plants &amp; Photos</title>');
    expect(xml).toContain('<link>https://www.johnnguyen.codes</link>');
    expect(xml).toContain('<description>John&apos;s journal</description>');
    expect(xml).toContain('<language>en</language>');
    expect(xml).toContain('<lastBuildDate>Sat, 15 Jun 2024 12:00:00 GMT</lastBuildDate>');
    expect(xml).toContain(
      '<atom:link href="https://www.johnnguyen.codes/rss.xml" rel="self" type="application/rss+xml"/>',
    );
  });

  it('preserves item order', () => {
    const xml = buildRssXml(CHANNEL, [
      item({title: 'First'}),
      item({title: 'Second'}),
      item({title: 'Third'}),
    ]);
    expect(xml.indexOf('First')).toBeLessThan(xml.indexOf('Second'));
    expect(xml.indexOf('Second')).toBeLessThan(xml.indexOf('Third'));
  });

  it('escapes the item title', () => {
    const xml = buildRssXml(CHANNEL, [item({title: 'Fiddle Leaf <Fig> & "Friend"'})]);
    expect(xml).toContain('<title>Fiddle Leaf &lt;Fig&gt; &amp; &quot;Friend&quot;</title>');
  });

  it('wraps the description in CDATA and splits an embedded ]]> safely', () => {
    const xml = buildRssXml(CHANNEL, [
      item({descriptionHtml: '<p>a]]>b</p>'}),
    ]);
    expect(xml).toContain('<description><![CDATA[<p>a]]]]><![CDATA[>b</p>]]></description>');
  });

  it('includes media:content when the item has an image', () => {
    const xml = buildRssXml(CHANNEL, [
      item({
        image: {
          url: 'https://files.example.com/monstera.jpg',
          type: 'image/jpeg',
          width: 800,
          height: 600,
        },
      }),
    ]);
    expect(xml).toContain(
      '<media:content url="https://files.example.com/monstera.jpg" type="image/jpeg" medium="image" width="800" height="600"/>',
    );
  });

  it('omits media:content when the item has no image', () => {
    const xml = buildRssXml(CHANNEL, [item()]);
    expect(xml).not.toContain('<media:content');
  });

  it('omits width and height when they are 0', () => {
    const xml = buildRssXml(CHANNEL, [
      item({image: {url: 'https://files.example.com/x.jpg', type: 'image/jpeg', width: 0, height: 0}}),
    ]);
    expect(xml).toContain('<media:content url="https://files.example.com/x.jpg" type="image/jpeg" medium="image"/>');
    expect(xml).not.toContain('width=');
    expect(xml).not.toContain('height=');
  });
});
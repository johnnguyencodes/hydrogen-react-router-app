export type RssItem = {
  title: string;
  link: string;
  guid: string;
  pubDate: Date;
  descriptionHtml: string;
  image?: {
    url: string;
    type: string;
    width?: number;
    height?: number;
    alt?: string;
  };
};

export type RssChannel = {
  title: string;
  link: string;
  description: string;
  language: string;
  selfUrl: string;
  lastBuildDate: Date;
};

const DAYS = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function escapeXml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function toRfc822(d: Date): string {
  const day = DAYS[d.getUTCDay()];
  const month = MONTHS[d.getUTCMonth()];
  const date = pad(d.getUTCDate());
  const year = d.getUTCFullYear();
  const hours = pad(d.getUTCHours());
  const minutes = pad(d.getUTCMinutes());
  const seconds = pad(d.getUTCSeconds());
  return `${day}, ${date} ${month} ${year} ${hours}:${minutes}:${seconds} GMT`;
}

function cdata(html: string): string {
  return `<![CDATA[${html.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
}

function mediaContent(image: NonNullable<RssItem['image']>): string {
  const attrs = [
    `url="${escapeXml(image.url)}"`,
    `type="${escapeXml(image.type)}"`,
    'medium="image"',
  ];
  if (image.width) attrs.push(`width="${image.width}"`);
  if (image.height) attrs.push(`height="${image.height}"`);
  return `<media:content ${attrs.join(' ')}/>`;
}

export function buildRssXml(channel: RssChannel, items: RssItem[]): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.link)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${escapeXml(channel.language)}</language>`,
    `    <lastBuildDate>${toRfc822(channel.lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(channel.selfUrl)}" rel="self" type="application/rss+xml"/>`,
  ];

  for (const item of items) {
    lines.push('    <item>');
    lines.push(`      <title>${escapeXml(item.title)}</title>`);
    lines.push(`      <link>${escapeXml(item.link)}</link>`);
    lines.push(
      `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>`,
    );
    lines.push(`      <pubDate>${toRfc822(item.pubDate)}</pubDate>`);
    lines.push(`      <description>${cdata(item.descriptionHtml)}</description>`);
    if (item.image) lines.push(`      ${mediaContent(item.image)}`);
    lines.push('    </item>');
  }

  lines.push('  </channel>');
  lines.push('</rss>');
  return lines.join('\n') + '\n';
}
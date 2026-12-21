const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

export function summarize(text: string, maxChars = 200): string {
  let out = text
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('::'))
    .join('\n');

  out = out.replace(/<[^>]*>/g, ' ');
  out = out.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m] ?? m);
  out = out.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  out = out.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  out = out.replace(/^#+\s*/gm, '');
  out = out.replace(/[*_`]/g, '');
  out = out.replace(/\s+/g, ' ').trim();

  if (out.length <= maxChars) return out;

  let cut = out.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace !== -1) cut = cut.slice(0, lastSpace);
  cut = cut.replace(/[.,;:!?\-\s]+$/, '');
  return `${cut}…`;
}
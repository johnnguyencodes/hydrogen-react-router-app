import {describe, expect, it} from 'vitest';
import {summarize} from '~/lib/summarize';

describe('summarize', () => {
  it('strips HTML tags and decodes entities', () => {
    const input =
      '<p>Hello &amp; welcome &lt;world&gt; &quot;quoted&quot; &#39;apostrophe&#39; here&nbsp;now</p>';
    expect(summarize(input)).toBe(
      `Hello & welcome <world> "quoted" 'apostrophe' here now`,
    );
  });

  it('strips markdown syntax', () => {
    const input = [
      '# Title',
      '**bold** and _italic_ with `code`',
      '![photo](https://example.com/img.png) and [link](https://example.com)',
    ].join('\n');
    expect(summarize(input)).toBe('Title bold and italic with code and link');
  });

  it('drops whole lines that start with ::', () => {
    const input = '::rows\n::\nHello world\n::end\nMore text';
    expect(summarize(input)).toBe('Hello world More text');
  });

  it('returns short text unchanged', () => {
    const input = 'Just a short sentence.';
    expect(summarize(input)).toBe(input);
  });

  it('cuts at a word boundary with an ellipsis', () => {
    const result = summarize('hello there wonderful world', 10);
    expect(result).toBe('hello…');
    expect(result.length).toBeLessThanOrEqual(11);
  });

  it('hard cuts when there is no space', () => {
    const result = summarize('abcdefghij', 5);
    expect(result).toBe('abcde…');
  });

  it('returns an empty string for empty input', () => {
    expect(summarize('')).toBe('');
  });
});
import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {contrastRatio} from '~/lib/contrast';

const css = readFileSync(new URL('./tailwind.css', import.meta.url), 'utf8');

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`token --color-${name} not found`);
  return match[1];
}

const AA_TEXT = 4.5; // normal text
const AA_UI = 3; // large text, borders, focus rings

// Surfaces that text is drawn on (page, cards, chrome).
const surfaces = ['bg-dim', 'bg-0', 'bg-2'] as const;

describe('light theme tokens meet WCAG AA', () => {
  const textOnSurface: [string, readonly string[]][] = [
    ['fg-text', [...surfaces, 'bg-3', 'bg-5', 'bg-green']],
    ['fg-text-hover', [...surfaces, 'bg-3', 'bg-5']],
    ['fg-text-muted', surfaces],
    ['fg-blue', [...surfaces, 'bg-3', 'bg-4']],
    ['fg-yellow', ['bg-dim', 'bg-0']],
    ['fg-green', ['bg-dim', 'bg-0']],
    ['fg-statusline-2', ['bg-5']],
  ];
  for (const [fg, bgs] of textOnSurface) {
    for (const bg of bgs) {
      it(`${fg} text on ${bg} is at least ${AA_TEXT}:1`, () => {
        expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(
          AA_TEXT,
        );
      });
    }
  }

  it('dim text on the yellow button/badge fill is at least 4.5:1', () => {
    expect(
      contrastRatio(token('bg-dim'), token('fg-yellow')),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('dim text on the button hover fill (fg-text) is at least 4.5:1', () => {
    expect(
      contrastRatio(token('bg-dim'), token('fg-text')),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('dim text on the blue pill fill is at least 4.5:1', () => {
    expect(
      contrastRatio(token('bg-dim'), token('fg-blue')),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('the focus ring (fg-blue) is at least 3:1 on every surface', () => {
    for (const bg of [...surfaces, 'bg-3', 'bg-4', 'bg-5']) {
      expect(contrastRatio(token('fg-blue'), token(bg))).toBeGreaterThanOrEqual(
        AA_UI,
      );
    }
  });

  it('keeps the page in the light scheme', () => {
    expect(css).toMatch(/color-scheme:\s*light/);
    expect(css).not.toMatch(/prefers-color-scheme:\s*dark/);
    expect(css).not.toMatch(/@custom-variant dark/);
  });
});

import {describe, expect, it} from 'vitest';
import {photoAlt, usesAltFallback} from './photoAlt';

describe('photoAlt', () => {
  it('keeps a real alt text', () => {
    expect(photoAlt('  A heron at dawn ', {}, 'Post')).toBe('A heron at dawn');
  });

  it('falls back to the context title', () => {
    expect(photoAlt('', {}, 'Nikon D850')).toBe('Nikon D850 photo');
    expect(photoAlt(undefined, {}, '  ')).toBe('Photograph');
  });

  it('describes the photo by camera and date without a context', () => {
    expect(
      photoAlt('', {cameraBody: 'nikon-d850', date: '2025-10-25'}),
    ).toBe('Photo taken with Nikon D850 on 2025-10-25');
    expect(
      photoAlt('', {cameraBody: 'x', cameraBodyDisplayName: 'Pentax 17'}),
    ).toBe('Photo taken with Pentax 17');
    expect(photoAlt('', {date: '2025-10-25'})).toBe(
      'Photo taken on 2025-10-25',
    );
  });

  it('is never empty', () => {
    expect(photoAlt('', {cameraBody: 'unknown', date: 'unknown'})).toBe(
      'Photograph',
    );
  });

  it('reports when the fallback is used', () => {
    expect(usesAltFallback('')).toBe(true);
    expect(usesAltFallback('x')).toBe(false);
  });
});

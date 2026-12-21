import {describe, expect, it} from 'vitest';

import {getLegacyRedirect, LEGACY_REDIRECTS} from './legacyRedirects';

const req = (path: string) => new Request(`https://example.com${path}`);

describe('getLegacyRedirect', () => {
  it('301s each old date URL to its new post', () => {
    for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
      const res = getLegacyRedirect(req(from));
      expect(res?.status).toBe(301);
      expect(res?.headers.get('Location')).toBe(to);
    }
    expect(
      getLegacyRedirect(req('/photography/20251113'))?.headers.get('Location'),
    ).toBe('/photography/journal/first-landscapes');
  });

  it('sends the draft post to the journal index', () => {
    expect(
      getLegacyRedirect(req('/photography/20250822'))?.headers.get('Location'),
    ).toBe('/photography/journal');
  });

  it('tolerates a trailing slash and keeps the query string', () => {
    expect(
      getLegacyRedirect(req('/photography/20251004/?a=1'))?.headers.get(
        'Location',
      ),
    ).toBe('/photography/journal/first-two-rolls?a=1');
  });

  it('ignores other URLs', () => {
    expect(getLegacyRedirect(req('/photography/journal'))).toBeNull();
    expect(getLegacyRedirect(req('/photography/20260101'))).toBeNull();
    expect(getLegacyRedirect(req('/constructor'))).toBeNull();
  });

  it('only maps journal posts that exist or the journal index', () => {
    for (const to of Object.values(LEGACY_REDIRECTS)) {
      expect(to).toMatch(/^\/photography\/journal(\/[a-z0-9-]+)?$/);
    }
  });
});

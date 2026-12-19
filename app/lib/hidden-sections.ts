import {HIDDEN_SECTIONS} from './features';

export function isHiddenSection(
  pathname: string,
  hidden: readonly string[] = HIDDEN_SECTIONS,
): boolean {
  const first = pathname.split('/').filter((part) => part !== '')[0];
  if (!first) return false;
  const lower = first.toLowerCase();
  return hidden.some((section) => section.toLowerCase() === lower);
}

export function getHiddenSectionRedirect(
  request: Request,
  hidden: readonly string[] = HIDDEN_SECTIONS,
): Response | null {
  if (!isHiddenSection(new URL(request.url).pathname, hidden)) return null;
  return new Response(null, {status: 302, headers: {Location: '/'}});
}

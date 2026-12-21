import type {FancyboxOptions} from '@fancyapps/ui/dist/fancybox/';

import {humanizeHandle} from './photoMetaDataAttributes';

// The trigger anchors always point at the raw, untransformed Shopify CDN
// image (no `?width=` param), so Fancybox's modal `<img>` would otherwise
// always load the full original regardless of viewport/DPR. Build a real
// srcset from Shopify's `width` transform param so the lightbox picks an
// appropriately sized image, same as the on-page thumbnails do.
const RESPONSIVE_IMAGE_WIDTHS = [640, 960, 1280, 1600, 1920, 2400, 3000];

function buildResponsiveImageUrl(src: string, width: number): string {
  const url = new URL(src);
  url.searchParams.set('width', String(width));
  return url.href;
}

function buildResponsiveSrcSet(src: string): string {
  return RESPONSIVE_IMAGE_WIDTHS.map(
    (width) => `${buildResponsiveImageUrl(src, width)} ${width}w`,
  ).join(', ');
}

function pickWidthForViewport(): number {
  const needed = Math.round(
    window.innerWidth * (window.devicePixelRatio || 1),
  );
  return (
    RESPONSIVE_IMAGE_WIDTHS.find((width) => width >= needed) ??
    RESPONSIVE_IMAGE_WIDTHS[RESPONSIVE_IMAGE_WIDTHS.length - 1]
  );
}

// Warms the browser's HTTP cache with a slide's uncapped original, so
// by the time (if ever) someone zooms in far enough to need it, it's
// likely already cached rather than triggering a live, multi-hundred-KB
// fetch right at the moment they click (see advanceZoomPhase's
// swap-and-probe steps). `priority` should match how likely this
// specific slide is to be the one that gets zoomed into next - 'high'
// for the current slide (competing on equal footing with its own capped
// image, since it's the single most likely thing to get zoomed), 'low'
// for neighbors (worth warming in case of a swipe-then-zoom, but much
// less urgent than the slide actually being looked at).
function prefetchTrueOriginal(
  src: string,
  priority: 'high' | 'auto' | 'low',
): void {
  const img = new Image();
  // @ts-ignore – new attribute in modern browsers
  img.fetchPriority = priority;
  img.src = src;
}

// If "cover" (filling the viewport) is at least this fraction of true
// 100% scale, the two stops are close enough to look identical - skip
// the intermediate "cover" stop rather than making the user tap through
// a step that visibly does nothing.
const COVER_SKIP_THRESHOLD = 0.8;

// The carousel wraps (`infinite: true`), so "previous"/"next" wrap
// around the ends of the array too.
function getNeighborIndexes(total: number, index: number): number[] {
  if (total <= 1) return [];
  return [(index - 1 + total) % total, (index + 1) % total];
}

// Per-phase content for the zoom toggle button - what each phase's *next*
// click will do. `label` shows the target zoom level below the icon, on
// hover only; the 3rd phase only zooms back out, so it gets no label.
const ZOOM_BUTTON_CONTENT = {
  base: {label: 'Full', direction: 'in'},
  cover: {label: '100%', direction: 'in'},
  full: {label: '', direction: 'out'},
} as const;

type ZoomPhase = keyof typeof ZOOM_BUTTON_CONTENT;

// `.f-button` is a fixed-size square icon button with `overflow:hidden` -
// this positions the label as a floating pill below it (not affecting the
// button's own box or the icon's centering) and fades it in only on
// hover. Also adds a small right margin so the button doesn't sit flush
// against the adjacent close button in the toolbar's right-hand group.
// Needs a real stylesheet rather than inline styles since inline styles
// can't express `:hover`; injected once, client-side only (this module's
// top-level code also runs during SSR, where `document` doesn't exist),
// and only from a callback that's guaranteed to run in the browser once
// the lightbox has actually opened.
function ensureZoomToggleStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('zoom-toggle-label-style')) return;
  const style = document.createElement('style');
  style.id = 'zoom-toggle-label-style';
  style.textContent = `
    [data-fb-zoom-toggle] { overflow: visible; margin-right: 8px; }
    [data-fb-zoom-toggle] .zoom-toggle-label {
      position: absolute;
      top: 100%;
      left: 50%;
      margin-top: 4px;
      box-sizing: border-box;
      width: var(--f-button-width, 46px);
      padding: 2px 0;
      border-radius: var(--f-button-border-radius, 0);
      background: var(--f-button-bg, rgba(54, 54, 54, 0.75));
      color: var(--f-button-color, #ddd);
      font-size: 11px;
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: 0.02em;
      text-align: center;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transform: translateX(-50%) translateY(-4px);
      transition: opacity 0.15s ease, transform 0.15s ease;
    }
    [data-fb-zoom-toggle]:hover .zoom-toggle-label {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  `;
  document.head.appendChild(style);
}

function zoomButtonInnerHtml(phase: ZoomPhase): string {
  const {label, direction} = ZOOM_BUTTON_CONTENT[phase];
  const plus =
    direction === 'in' ? '<line x1="11" y1="8" x2="11" y2="14"/>' : '';
  const labelSpan = label
    ? `<span class="zoom-toggle-label">${label}</span>`
    : '';
  return `<svg>${plus}<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.35-4.35M8 11h6"/></svg>${labelSpan}`;
}

function zoomButtonTpl(phase: ZoomPhase): string {
  return `<button data-fb-zoom-toggle class="f-button">${zoomButtonInnerHtml(phase)}</button>`;
}

function updateZoomButton(button: HTMLElement, phase: ZoomPhase): void {
  button.innerHTML = zoomButtonInnerHtml(phase);
}

// Photo metadata popover — shows a photography image's camera/lens/film/date
// info while it's open in the lightbox. The data itself rides in as
// data-photo-* attributes on the slide's trigger element (see
// ~/lib/photoMetaDataAttributes.ts), which PhotographyGridImage.tsx and
// MasonryGalleryImage.tsx already set — plant images have no such
// attributes, so the button just hides itself for those.
//
// Styled and wired the same way as the zoom toggle above: one persistent
// toolbar button (not per-slide DOM), CSS handles the hover reveal for
// desktop, and a delegated click listener (bound once per container, same
// guard pattern as the zoom click handler) toggles it open/closed for touch.
function ensureInfoPopoverStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('photo-info-popover-style')) return;
  const style = document.createElement('style');
  style.id = 'photo-info-popover-style';
  style.textContent = `
    [data-fb-info-toggle] { overflow: visible; margin-right: 8px; position: relative; }
    .photo-info-popover {
      position: absolute;
      top: 100%;
      right: 0;
      margin-top: 8px;
      min-width: 200px;
      max-width: 280px;
      box-sizing: border-box;
      padding: 12px 14px;
      border-radius: 6px;
      background: var(--f-button-bg, rgba(54, 54, 54, 0.9));
      color: var(--f-button-color, #ddd);
      font-size: 12px;
      line-height: 1.5;
      text-align: left;
      opacity: 0;
      pointer-events: none;
      transform: translateY(-4px);
      transition: opacity 0.15s ease, transform 0.15s ease;
      z-index: 1;
    }
    [data-fb-info-toggle]:hover .photo-info-popover,
    .photo-info-popover[data-open="true"] {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }
    .photo-info-row { display: flex; justify-content: space-between; gap: 12px; }
    .photo-info-row + .photo-info-row { margin-top: 4px; }
    .photo-info-label { opacity: 0.65; white-space: nowrap; }
    .photo-info-value { text-align: right; }
  `;
  document.head.appendChild(style);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// "nikon-d850" -> "Nikon D850". Good enough for camera/lens/film handles
// (which are just kebab-cased model names/numbers) without attempting
// anything fancier like aperture/shutter-speed fraction parsing below.
// Old encoding "1-250s" and new encoding "1/250" both -> "1/250s" (a
// fraction-of-a-second exposure); "1s"/"30s" (whole seconds) are left as-is.
// Unlike aperture below,
// this encoding is unambiguous — the hyphen always separates numerator from
// denominator, never a decimal — so it's safe to reformat with confidence.
function formatShutterSpeed(raw: string): string {
  const match = raw.match(/^(\d+)[-/](\d+)s?$/);
  return match ? `${match[1]}/${match[2]}s` : raw;
}

// Older filenames encode aperture as "f" + digits with the decimal point
// removed (e.g. "f56" -> f/5.6, "f8" -> f/8), which collides for a handful
// of codes between a decimal value under f/10 and a whole value at or
// above it (e.g. "f16" could mean f/1.6 or f/16). For those, every code is
// resolved to its whole-number reading - the decimal alternatives (f/1.1,
// f/1.4, f/1.6, f/1.8, f/2.2, f/2.5, f/3.2) aren't realistic max apertures
// for any lens in this collection, so on the assumption that all existing
// photos used the larger (smaller-opening) aperture, the whole-number
// reading is correct for all of them.
//
// Newer filenames avoid the ambiguity altogether by using the same
// dash-as-decimal-point convention as shutter speed below: "f1-1" for
// f/1.1, vs. plain "f11" for f/11 - see formatAperture's dash branch.
const APERTURE_DISPLAY: Record<string, string> = {
  '1': '1',
  '2': '2',
  '4': '4',
  '5': '5',
  '8': '8',
  '9': '9',
  '10': '10',
  '11': '11',
  '12': '1.2',
  '13': '13',
  '14': '14',
  '16': '16',
  '18': '18',
  '20': '20',
  '22': '22',
  '25': '25',
  '28': '2.8',
  '29': '29',
  '32': '32',
  '35': '3.5',
  '45': '4.5',
  '56': '5.6',
  '63': '6.3',
  '71': '7.1',
};

function formatAperture(raw: string): string {
  // New, unambiguous convention: "f1-1" -> f/1.1 (a dash always means a
  // decimal point here, exactly like formatShutterSpeed's fraction dash).
  const dashed = raw.match(/^f(\d+)-(\d+)$/);
  if (dashed) return `f/${dashed[1]}.${dashed[2]}`;

  // Older convention: plain digit run, resolved via the table above.
  const digits = raw.match(/^f(\d+)$/)?.[1];
  const formatted = digits ? APERTURE_DISPLAY[digits] : undefined;
  return formatted ? `f/${formatted}` : raw;
}

export function formatPhotoMetaRows(
  dataset: DOMStringMap,
): {label: string; value: string}[] {
  const rows: {label: string; value: string}[] = [];

  if (dataset.photoDate) {
    const date = new Date(`${dataset.photoDate}T00:00:00`);
    rows.push({
      label: 'Date',
      value: date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    });
  }
  if (dataset.photoCameraBody) {
    rows.push({
      label: 'Camera',
      value: dataset.photoCameraBodyName || humanizeHandle(dataset.photoCameraBody),
    });
  }
  if (dataset.photoLens) {
    rows.push({
      label: 'Lens',
      value: dataset.photoLensName || humanizeHandle(dataset.photoLens),
    });
  }
  if (dataset.photoFilmStock) {
    rows.push({
      label: 'Film',
      value:
        dataset.photoFilmStockName ||
        (dataset.photoFilmStock === '45mp'
          ? 'Digital'
          : humanizeHandle(dataset.photoFilmStock)),
    });
  }
  if (dataset.photoFilmFormat) {
    rows.push({
      label: 'Format',
      value: dataset.photoFilmFormatName || humanizeHandle(dataset.photoFilmFormat),
    });
  }
  if (dataset.photoIso) {
    rows.push({label: 'ISO', value: dataset.photoIso.replace(/^iso-/, '')});
  }
  if (dataset.photoAperture) {
    rows.push({label: 'Aperture', value: formatAperture(dataset.photoAperture)});
  }
  if (dataset.photoShutterspeed) {
    rows.push({
      label: 'Shutter',
      value: formatShutterSpeed(dataset.photoShutterspeed),
    });
  }

  return rows;
}

function infoPopoverContentHtml(dataset: DOMStringMap): string {
  return formatPhotoMetaRows(dataset)
    .map(
      ({label, value}) =>
        `<div class="photo-info-row"><span class="photo-info-label">${escapeHtml(label)}</span><span class="photo-info-value">${escapeHtml(value)}</span></div>`,
    )
    .join('');
}

function infoButtonTpl(): string {
  return `<button data-fb-info-toggle class="f-button" aria-label="Photo details">
    <svg><circle cx="11" cy="11" r="7.5"/><line x1="11" y1="10" x2="11" y2="15"/><circle cx="11" cy="7" r="0.9" fill="currentColor" stroke="none"/></svg>
    <div class="photo-info-popover"></div>
  </button>`;
}

// Called on every active-slide change (and once for the initial slide) so
// the popover always describes whichever image is currently showing.
function updateInfoButton(
  container: HTMLElement | null | undefined,
  activeSlide: any,
): void {
  const button = container?.querySelector(
    '[data-fb-info-toggle]',
  ) as HTMLElement | null;
  if (!button) return;
  const popover = button.querySelector(
    '.photo-info-popover',
  ) as HTMLElement | null;
  if (!popover) return;

  const dataset = activeSlide?.triggerEl?.dataset ?? {};
  const html = infoPopoverContentHtml(dataset);

  button.style.display = html ? '' : 'none';
  popover.innerHTML = html;
  if (!html) popover.removeAttribute('data-open');
}

// Shared by both the "back to fit" click branch and the slide-change
// handler below: restores the capped srcset and clears the true-original
// width/height attributes, so a slide left zoomed-in doesn't keep holding
// the full-resolution original in memory once it's no longer showing it.
function resetSlideZoom(slide: any): void {
  const img = slide?.panzoomRef?.getContent();
  if (!img) return;
  if (slide.srcset) {
    img.srcset = slide.srcset;
    img.sizes = slide.sizes || '';
  }
  img.removeAttribute('width');
  img.removeAttribute('height');
  slide.zoomPhase = 'base';
}

// The single 3-stop zoom cycle (fit -> full/"cover" -> 100% -> back to
// fit), shared by the toolbar button and by clicking the image directly -
// both should behave identically, so both just call this. `center`
// (client coordinates) anchors the zoom-in around wherever the user
// actually clicked on the image, rather than always the middle - passed
// through untouched to Panzoom's own `zoomTo` action, which already
// supports this. Not used for the final "back to fit" step, where
// recentering the whole image is what you'd actually want.
function advanceZoomPhase(
  carousel: any,
  center?: {x: number; y: number},
): void {
  const slide = carousel.getPage?.()?.slides?.[0];
  const panzoom = slide?.panzoomRef;
  const img = panzoom?.getContent();
  if (!panzoom || !slide || !img) return;

  // Panzoom only finishes creating its zoom/pan tween once the image has
  // actually finished loading - execute() is a silent no-op before that.
  //
  // Separately, and this is the one that actually matters here: Fancybox
  // plays its own "reveal" effect on open - animating the image from the
  // clicked thumbnail's on-screen position/size into its fit position -
  // using this *same* shared tween (zoomEffect option, on by default).
  // That only ever runs once, on the initial slide, right as the gallery
  // opens. If the very first tap/click lands while that reveal animation
  // is still playing, our own execute('zoomTo', ...) call fights over the
  // same tween mid-flight: the resulting target position/scale is
  // computed from wherever that in-progress animation happens to be at
  // that instant, not from the settled fit position, producing exactly
  // the "zooms in, then bounces back to fit" glitch on that first
  // interaction only - every later tap happens after the reveal has long
  // since settled, so it behaves correctly.
  //
  // Ignoring taps while *any* animation on this slide's tween is still
  // running (not just while the tween doesn't exist yet) covers both
  // cases: the image-still-loading window and the opening reveal effect.
  const tween = panzoom.getTween();
  if (!tween || tween.isRunning()) return;

  const button = carousel
    .getContainer?.()
    ?.querySelector('[data-fb-zoom-toggle]');
  const phase: ZoomPhase = slide.zoomPhase || 'base';

  if (phase === 'base') {
    // "full" here is Panzoom's own internal zoom ceiling (native
    // resolution of whatever's currently loaded, given our maxScale: 1
    // option below) - capping "cover" at that ceiling avoids fighting
    // Panzoom's own bounds-safety, which would otherwise silently snap
    // an over-target back down once the animation settles (visible as
    // the zoom bouncing back to fit).
    //
    // But that ceiling is only meaningful for the currently-loaded
    // srcset candidate, which our own srcset/sizes deliberately size for
    // the image's *base* footprint (sizes="100vw" at fit scale) - not
    // for "cover", which can need a visibly larger footprint than base
    // (e.g. a portrait photo in a landscape viewport). So a capped
    // candidate can legitimately be too small for "cover" even when the
    // real source photo has plenty of resolution to spare, and clamping
    // against that undersized candidate's own ceiling would wrongly cap
    // "cover" back down to (or below) fit - looking like the first tap
    // does nothing at all.
    //
    // Only pay for a swap-and-probe (same approach as the cover -> full
    // step below) when the currently-loaded candidate actually can't
    // cover, so the common case (a candidate already big enough) stays
    // a single, immediate zoomTo with no extra network fetch.
    if (panzoom.getScale('cover') <= panzoom.getScale('full')) {
      slide.zoomPhase = 'cover';
      if (button) updateZoomButton(button, 'cover');
      panzoom.execute('zoomTo', {scale: panzoom.getScale('cover'), center});
      return;
    }

    const probe = new Image();
    const finishBaseStep = (trueWidth: number, trueHeight: number) => {
      if (trueWidth && trueHeight) {
        img.setAttribute('width', String(trueWidth));
        img.setAttribute('height', String(trueHeight));
      }
      const coverScale = panzoom.getScale('cover');
      const fullScale = panzoom.getScale('full');

      // "cover" and true 100% are close enough (or "cover" would even
      // need to exceed 100%) that stopping at "cover" first and 100%
      // second would be two taps that look the same - skip straight to
      // the 'full' phase instead of a redundant intermediate stop.
      if (coverScale >= fullScale * COVER_SKIP_THRESHOLD) {
        slide.zoomPhase = 'full';
        if (button) updateZoomButton(button, 'full');
        panzoom.execute('zoomTo', {scale: fullScale, center});
        return;
      }

      slide.zoomPhase = 'cover';
      if (button) updateZoomButton(button, 'cover');
      panzoom.execute('zoomTo', {scale: coverScale, center});
    };
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.src = slide.src;
    probe.onload = () =>
      finishBaseStep(probe.naturalWidth, probe.naturalHeight);
    probe.onerror = () => finishBaseStep(0, 0);
    probe.src = slide.src;
    return;
  }

  if (phase === 'cover') {
    slide.zoomPhase = 'full';
    if (button) updateZoomButton(button, 'full');

    // Our srcset caps out at RESPONSIVE_IMAGE_WIDTHS' largest tier
    // (3000px), which is still short of most source photos' true
    // resolution. Swap in the uncapped original (slide.src, never
    // touched by the srcset-building above) and derive the target scale
    // from values we already know: the viewport's currently-rendered
    // pixel width is always (current scale) * (fit-width in CSS px), so
    // fit-width = renderedPx / current. The scale that shows the
    // swapped-in image's true native width in that same fit-width box is
    // trueNaturalWidth * current / renderedPx.
    const current = panzoom.getTransform(true).scale;
    const viewport = panzoom.getViewport();
    const renderedPx = parseFloat(viewport.style.width) || 0;

    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.src = slide.src;

    // This element previously had srcset/sizes for responsive selection,
    // and even after clearing those attributes its own naturalWidth
    // keeps reporting a density-adjusted size instead of the true file
    // dimensions - so probe the real size with a brand new, stateless
    // Image (resolves instantly, already in the HTTP cache from the swap
    // above).
    //
    // Just computing our own correct scale from that isn't enough on its
    // own, though: Panzoom's *internal* zoom ceiling (maxScale=1, i.e.
    // its own idea of "full") is computed from this same element's
    // contaminated naturalWidth too, via width/height attributes it
    // checks before falling back to naturalWidth. Left cleared, our
    // correct (larger) target scale exceeds Panzoom's own (wrongly
    // small) ceiling and its bounds-safety logic snaps it back down.
    // Setting the attributes to the *true* probed dimensions makes
    // Panzoom's internal ceiling agree with our target instead of
    // fighting it.
    const probe = new Image();
    const zoomToTrueFull = (trueWidth: number, trueHeight: number) => {
      if (trueWidth && trueHeight) {
        img.setAttribute('width', String(trueWidth));
        img.setAttribute('height', String(trueHeight));
      }
      const trueScale =
        renderedPx && trueWidth
          ? (trueWidth * current) / renderedPx
          : panzoom.getScale('full');
      panzoom.execute('zoomTo', {scale: trueScale, center});
    };
    probe.onload = () =>
      zoomToTrueFull(probe.naturalWidth, probe.naturalHeight);
    probe.onerror = () => zoomToTrueFull(0, 0);
    probe.src = slide.src;
    return;
  }

  // phase === 'full' -> back to fit. Restore the capped srcset so we're
  // not holding a multi-megabyte original in memory while zoomed out,
  // and clear the true-original width/height attributes set above - left
  // in place, they'd make the next visit to this slide's getScale
  // ('cover') think the true original is still loaded.
  resetSlideZoom(slide);
  if (button) updateZoomButton(button, 'base');
  panzoom.execute('zoomTo', {scale: panzoom.getScale('base')});
}

export const fancyboxOptions: Partial<FancyboxOptions> = {
  on: {
    // Fires before Carousel builds each slide's <img>, so mutating the
    // slide objects here (rather than the DOM later) is race-free: the
    // Zoomable plugin reads `srcset`/`sizes` straight off the slide when
    // it constructs the modal image the first and only time.
    //
    // This also warms the browser's HTTP cache for every image as soon as
    // the gallery opens (Fancybox itself only builds/lazy-loads slides near
    // the current index) so swiping is served from cache instead of
    // waiting on a fresh request — using the same viewport-appropriate
    // size the modal <img> will actually request, not the raw original.
    //
    // All of these prefetches fire before the Carousel below has built the
    // visible slide's real <img> (which is what sets fetchPriority "high"
    // in the `render` handler), so without help here every other slide's
    // fetch — issued at default priority in plain array order — can end up
    // competing with, or effectively winning over, the one image the user
    // is actually waiting to see. Explicitly prioritize the opened slide's
    // request first, then its immediate neighbors (fetched right away at
    // normal priority, since swiping to either is the most likely next
    // action), and defer/deprioritize everything else so the visible image
    // always wins the race.
    initSlides: (_fb, slides) => {
      const width = pickWidthForViewport();
      const startIndex = _fb.getOptions().startIndex || 0;
      const total = slides.length;

      for (const slide of slides) {
        if (!slide.src) continue;
        slide.srcset = buildResponsiveSrcSet(slide.src);
        slide.sizes = '100vw';
      }

      const prefetch = (src: string, priority: 'high' | 'auto' | 'low') => {
        const img = new Image();
        // @ts-ignore – new attribute in modern browsers
        img.fetchPriority = priority;
        img.src = buildResponsiveImageUrl(src, width);
      };

      const neighborIndexes = new Set(getNeighborIndexes(total, startIndex));
      const priorityIndexes = new Set([startIndex, ...neighborIndexes]);

      const currentSrc = slides[startIndex]?.src;
      if (currentSrc) {
        prefetch(currentSrc, 'high');
        prefetchTrueOriginal(currentSrc, 'high');
      }

      for (const index of neighborIndexes) {
        const src = slides[index]?.src;
        if (src) {
          prefetch(src, 'auto');
          prefetchTrueOriginal(src, 'low');
        }
      }

      for (const [index, slide] of slides.entries()) {
        if (priorityIndexes.has(index) || !slide.src) continue;
        const src = slide.src;
        const deferredPrefetch = () => prefetch(src, 'low');

        if (typeof requestIdleCallback === 'function') {
          requestIdleCallback(deferredPrefetch);
        } else {
          setTimeout(deferredPrefetch, 0);
        }
      }
    },
  },
  placeFocusBack: false,
  // Fancybox's own template is a native <dialog> (opened with showModal) whose
  // inner container div carries the label "You can close this modal content
  // with the ESC key". A label on a plain div isn't exposed as a name, so the
  // dialog itself gets the explicit role, aria-modal and a real name. The slide
  // <img> already carries the photo's alt, copied from the thumbnail.
  mainTpl: `<dialog class="fancybox__dialog" role="dialog" aria-modal="true" aria-label="Photo viewer">
    <div class="fancybox__container" tabindex="0">
      <div class="fancybox__backdrop"></div>
      <div class="fancybox__carousel"></div>
    </div>
  </dialog>`,
  Carousel: {
    on: {
      // Fires whenever slides are (re)rendered/positioned. Only used for
      // loading hints here — the responsive srcset/sizes are already set
      // on the slide objects above.
      render: (_carousel, slides) => {
        ensureZoomToggleStyles();
        ensureInfoPopoverStyles();
        for (const slide of slides) {
          const img = slide.el?.querySelector(
            'img, picture img',
          ) as HTMLImageElement | null;
          if (!img) continue;

          img.loading = 'eager'; // don’t lazy the modal image
          // @ts-ignore – new attribute in modern browsers
          img.fetchPriority = 'high'; // promote in Chromium
          img.decoding = 'sync'; // decode sooner
        }

        // Clicking the image itself should cycle through the same 3
        // stops as the toolbar button - Panzoom's own default click
        // behavior is disabled below (clickAction: false) specifically so
        // this is the only thing that runs on click, rather than both
        // firing and fighting over the scale.
        //
        // Delegated on the carousel's own (stable, never recreated)
        // container rather than bound directly to each slide's content
        // element: Panzoom can recreate that element between renders,
        // which would silently defeat a per-element "already bound" flag
        // and end up attaching a second listener - causing one real click
        // to fire the cycle twice. Guarded on the container itself so this
        // still only gets attached once per gallery session.
        const container = _carousel.getContainer?.();
        if (container && !container.dataset.zoomClickBound) {
          container.dataset.zoomClickBound = 'true';
          container.addEventListener('click', (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            if (!target) return;
            if (target.closest('[data-fb-zoom-toggle]')) return; // toolbar button handles its own click
            if (!target.closest('.f-panzoom__viewport')) return; // only clicks on the actual image
            advanceZoomPhase(_carousel, {x: event.clientX, y: event.clientY});
          });
        }

        // Tapping the info button toggles its popover open/closed - CSS
        // alone handles the hover reveal on desktop, but touch devices have
        // no hover, so this is what actually shows/hides it on mobile.
        // Tapping anywhere else in the lightbox (including the image, or
        // just swiping) closes it again. Bound once per container, same
        // guard pattern as the zoom click listener above.
        if (container && !container.dataset.infoClickBound) {
          container.dataset.infoClickBound = 'true';
          container.addEventListener('click', (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            if (!target) return;
            const popover = container.querySelector(
              '.photo-info-popover',
            ) as HTMLElement | null;
            if (!popover) return;
            if (target.closest('.photo-info-popover')) return; // reading the popover's own text shouldn't close it
            if (target.closest('[data-fb-info-toggle]')) {
              const isOpen = popover.getAttribute('data-open') === 'true';
              popover.setAttribute('data-open', isOpen ? 'false' : 'true');
              return;
            }
            popover.removeAttribute('data-open');
          });
        }

        // `change` (below) doesn't fire for the very first slide when a
        // gallery first opens - only on subsequent navigation - so the info
        // popover needs its initial content set here too, once the toolbar
        // button actually exists in the DOM. Harmless to also run again on
        // later renders; it's just re-setting the same content.
        updateInfoButton(container, _carousel.getPage?.()?.slides?.[0]);
      },
      // Fires when the active slide changes. Panzoom already resets a
      // slide's *visual* zoom back to fit once it's no longer active, but
      // doesn't know about our own zoomPhase tracking or the srcset/
      // width/height swaps the zoom button makes - without this, swiping
      // away from a zoomed-in slide and back would leave it still holding
      // the full-resolution original in memory, and the toggle button
      // would keep describing whatever phase that slide was left in
      // rather than the newly-active slide's actual state.
      change: (carousel: any) => {
        const activeSlide = carousel.getPage?.()?.slides?.[0];
        for (const slide of carousel.getSlides?.() ?? []) {
          if (slide !== activeSlide) resetSlideZoom(slide);
        }
        const container = carousel.getContainer?.();
        const button = container?.querySelector('[data-fb-zoom-toggle]');
        if (button) {
          updateZoomButton(button, activeSlide?.zoomPhase || 'base');
        }
        updateInfoButton(container, activeSlide);
        // Swiping to a slide is as likely a "might zoom in next" signal
        // as opening the gallery on it in the first place - keep warming
        // the cache for whichever slide is now active, and its
        // neighbors, the same way the initial open does above.
        if (activeSlide?.src) {
          prefetchTrueOriginal(activeSlide.src, 'high');
        }
        const allSlides = carousel.getSlides?.() ?? [];
        const activeIndex = carousel.getPageIndex?.() ?? -1;
        if (activeIndex >= 0) {
          for (const index of getNeighborIndexes(
            allSlides.length,
            activeIndex,
          )) {
            const src = allSlides[index]?.src;
            if (src) prefetchTrueOriginal(src, 'low');
          }
        }
      },
    },
    Lazyload: {
      preload: 2,
    },
    infinite: true,
    Thumbs: {
      type: 'classic',
    },
    Toolbar: {
      items: {
        // Replaces the built-in `iterateZoom` action with an explicit
        // 3-stop cycle: fit -> full (fills the viewport by whichever of
        // width/height needs it, cropping the other - Panzoom calls this
        // "cover") -> 100% (one image pixel per screen pixel) -> back to
        // fit. The phase is tracked explicitly per-slide (slide.zoomPhase)
        // rather than inferred from the current scale value: Panzoom's own
        // "full" (1:1 with whatever capped srcset candidate is currently
        // loaded) is computed from an image deliberately sized close to
        // the viewport already (sizes="100vw"), so it very often nearly
        // coincides with "cover" - comparing scale numbers to decide the
        // next stop would silently collapse those into one step. Explicit
        // phase tracking always advances through exactly 3 real stops
        // regardless of what the scale values happen to be.
        zoomToggle: {
          tpl: zoomButtonTpl('base'),
          click: (carousel: any) => advanceZoomPhase(carousel),
        },
        // Shows a popover with the current photo's metadata (camera, lens,
        // film, date) on hover/tap - see updateInfoButton/ensureInfoPopoverStyles
        // above. Hidden entirely for slides with no photo metadata (e.g. a
        // plant image, since this same fancyboxOptions config is shared
        // across photography and plant pages).
        infoToggle: {
          tpl: infoButtonTpl(),
        },
      },
      display: {
        left: ['counter'],
        right: ['infoToggle', 'zoomToggle', 'close'],
      },
    },
    Zoomable: {
      Panzoom: {
        mouseMoveFactor: 1.0,
        // 100% (one image pixel per screen pixel) is the ceiling for every
        // zoom path - click cycle, wheel, and pinch - not just this button.
        // Default maxScale (4) lets pinch-zoom go up to 4x past 100%, which
        // just blurs/upscales since we only load enough resolution to fill
        // the viewport (see buildResponsiveSrcSet above).
        maxScale: 1,
        // Disables Panzoom's own default click-to-zoom (toggle between fit
        // and its own idea of "full") - our click listener on the image
        // (see the `render` handler above) replaces it with the same
        // 3-stop cycle as the toolbar button. Without this, both would
        // fire on every click and fight over the scale.
        clickAction: false,
      },
    },
  },
};

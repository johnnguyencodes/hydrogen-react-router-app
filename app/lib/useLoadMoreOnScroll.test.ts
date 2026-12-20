import {beforeEach, describe, expect, it, vi} from 'vitest';
import {clickWhenVisible} from './useLoadMoreOnScroll';

type ObserverCallback = (
  entries: IntersectionObserverEntry[],
  observer: IntersectionObserver,
) => void;

let lastCallback: ObserverCallback | undefined;
let lastOptions: IntersectionObserverInit | undefined;
let observedElements: HTMLElement[] = [];
let disconnectCount = 0;

class FakeObserver {
  constructor(callback: ObserverCallback, options?: IntersectionObserverInit) {
    lastCallback = callback;
    lastOptions = options;
    observedElements = [];
    disconnectCount = 0;
  }

  observe(element: HTMLElement) {
    observedElements.push(element);
  }

  disconnect() {
    disconnectCount += 1;
  }
}

const FakeObserverCtor = FakeObserver as unknown as typeof IntersectionObserver;

type FakeContainer = HTMLElement & {link: {click: () => void}};

function makeElement(): FakeContainer {
  const link = {click: vi.fn()};
  return {link, querySelector: () => link} as unknown as FakeContainer;
}

function entry(isIntersecting: boolean): IntersectionObserverEntry {
  return {isIntersecting} as IntersectionObserverEntry;
}

function fire(entries: IntersectionObserverEntry[]) {
  lastCallback?.(entries, undefined as unknown as IntersectionObserver);
}

beforeEach(() => {
  lastCallback = undefined;
  lastOptions = undefined;
  observedElements = [];
  disconnectCount = 0;
});

describe('clickWhenVisible', () => {
  it('clicks once when intersecting, even if the callback fires twice', () => {
    const element = makeElement();
    clickWhenVisible(element, FakeObserverCtor);

    fire([entry(true)]);
    fire([entry(true)]);

    expect(element.link.click).toHaveBeenCalledTimes(1);
  });

  it('does not click when not intersecting', () => {
    const element = makeElement();
    clickWhenVisible(element, FakeObserverCtor);

    fire([entry(false)]);

    expect(element.link.click).not.toHaveBeenCalled();
  });

  it('observes the element with a 200px root margin', () => {
    const element = makeElement();
    clickWhenVisible(element, FakeObserverCtor);

    expect(observedElements).toEqual([element]);
    expect(lastOptions).toEqual({rootMargin: '200px'});
  });

  it('cleanup disconnects the observer', () => {
    const element = makeElement();
    const cleanup = clickWhenVisible(element, FakeObserverCtor);

    cleanup();

    expect(disconnectCount).toBe(1);
  });

  it('is a no-op when Observer is undefined', () => {
    const element = makeElement();
    const cleanup = clickWhenVisible(element, undefined);

    cleanup();

    expect(element.link.click).not.toHaveBeenCalled();
    expect(observedElements).toHaveLength(0);
  });
});

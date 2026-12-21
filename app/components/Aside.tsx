import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

type AsideType = 'search' | 'cart' | 'mobile' | 'closed';
/** The id of a panel, so its toggle button can point at it with aria-controls. */
export function asideId(type: AsideType) {
  return `aside-${type}`;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type AsideContextValue = {
  type: AsideType;
  open: (mode: AsideType) => void;
  close: () => void;
};

/**
 * A side bar component with Overlay
 * @example
 * ```jsx
 * <Aside type="search" heading="SEARCH">
 *  <input type="search" />
 *  ...
 * </Aside>
 * ```
 */
export function Aside({
  children,
  heading,
  label,
  type,
}: {
  children?: React.ReactNode;
  type: AsideType;
  heading: React.ReactNode;
  /** Accessible name used (as a visually hidden heading) when `heading` is empty. */
  label?: string;
}) {
  const {type: activeType, close} = useAside();
  const expanded = type === activeType;
  const id = asideId(type);
  const headingId = `${id}-heading`;
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    if (!expanded || !overlay || !panel) return;

    const opener = document.activeElement as HTMLElement | null;

    // Everything else on the page is inert while the panel is open.
    const inerted: Element[] = [];
    for (const el of Array.from(overlay.parentElement?.children ?? [])) {
      if (el !== overlay && !el.hasAttribute('inert')) {
        el.setAttribute('inert', '');
        inerted.push(el);
      }
    }

    closeRef.current?.focus();

    const abortController = new AbortController();
    document.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          close();
          return;
        }
        if (event.key !== 'Tab') return;
        const focusable = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE),
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !panel.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (active === last || !panel.contains(active))
        ) {
          event.preventDefault();
          first.focus();
        }
      },
      {signal: abortController.signal},
    );

    return () => {
      abortController.abort();
      for (const el of inerted) el.removeAttribute('inert');
      // Only after the page is no longer inert can the opener take focus.
      if (opener && opener.isConnected) opener.focus();
    };
  }, [close, expanded]);

  return (
    <div
      ref={overlayRef}
      id={id}
      aria-modal="true"
      aria-labelledby={headingId}
      className={`overlay ${expanded ? 'expanded' : ''}`}
      role="dialog"
    >
      <button
        className="close-outside"
        onClick={close}
        tabIndex={-1}
        aria-hidden="true"
      />
      <aside ref={panelRef} className="bg-[var(--color-bg-5)]">
        <div className="aside-header bg-[var(--color-bg-5)]">
          {heading ? (
            <h2 id={headingId} className="m-0 text-[length:inherit]">
              {heading}
            </h2>
          ) : (
            <span id={headingId} className="sr-only">
              {label}
            </span>
          )}
          <button
            ref={closeRef}
            className="close reset ml-auto flex !size-11 -mr-3 items-center justify-center text-[var(--color-fg-text)] text-3xl hover:!opacity-100"
            onClick={close}
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <div className="aside-body bg-[var(--color-bg-5)]">{children}</div>
      </aside>
    </div>
  );
}

const AsideContext = createContext<AsideContextValue | null>(null);

Aside.Provider = function AsideProvider({children}: {children: ReactNode}) {
  const [type, setType] = useState<AsideType>('closed');

  return (
    <AsideContext.Provider
      value={{
        type,
        open: setType,
        close: () => setType('closed'),
      }}
    >
      {children}
    </AsideContext.Provider>
  );
};

export function useAside() {
  const aside = useContext(AsideContext);
  if (!aside) {
    throw new Error('useAside must be used within an AsideProvider');
  }
  return aside;
}

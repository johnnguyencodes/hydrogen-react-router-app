import {Link, NavLink} from 'react-router';
import type {HeaderQuery} from '~/lib/fragments';
import {useCart} from '~/lib/cart';
import {COMMERCE_ENABLED} from '~/lib/features';
import {isHiddenSection} from '~/lib/hidden-sections';
import {asideId, useAside} from '~/components/Aside';
import {AlignJustify} from 'lucide-react';

interface HeaderProps {
  header: HeaderQuery;
  publicStoreDomain: string;
}

type Viewport = 'desktop' | 'mobile';

export function Header({header, publicStoreDomain}: HeaderProps) {
  const {shop, menu} = header;
  return (
    <div className="sticky top-0 z-50">
      <header className="header top-0 z-50 bg-[var(--color-bg-5)] text-[var(--color-fg-text)] before:content-[''] before:absolute before:inset-0 before:-mx-[calc((100vw-100%)/2)] before:w-screen before:bg-[var(--color-bg-5)] flex items-center h-16 text-base w-full">
        <NavLink
          prefetch="intent"
          to="/"
          style={activeLinkStyle}
          className="z-10 ml-5 2xl:ml-0 py-2 font-semibold"
          end
        >
          John Nguyen
        </NavLink>
        <div className="relative z-10 flex-1">
          <div className="hidden md:block">
            <HeaderMenu
              menu={menu}
              viewport="desktop"
              primaryDomainUrl={header.shop.primaryDomain.url}
              publicStoreDomain={publicStoreDomain}
            />
          </div>
        </div>
        <div
          className={`z-50 m-0 p-0 mr-5 ${COMMERCE_ENABLED ? 'flex items-center gap-3' : 'md:hidden'}`}
        >
          {COMMERCE_ENABLED && (
            <>
              <SearchToggle />
              <CartToggle />
            </>
          )}
          <div className="md:hidden">
            <HeaderMenuMobileToggle />
          </div>
        </div>
      </header>
    </div>
  );
}

export function HeaderMenu({
  menu,
  primaryDomainUrl,
  viewport,
  publicStoreDomain,
}: {
  menu: HeaderProps['header']['menu'];
  primaryDomainUrl: HeaderProps['header']['shop']['primaryDomain']['url'];
  viewport: Viewport;
  publicStoreDomain: HeaderProps['publicStoreDomain'];
}) {
  const headerMenuClassName = `header-menu-${viewport} flex items-center w-full`;
  const {close} = useAside();

  return (
    <nav className={headerMenuClassName} role="navigation">
      <div
        className={`flex ${viewport === 'mobile' ? 'flex-col gap-4 items-end ml-auto' : 'items-center ml-auto mr-4'} `}
      >
        {HEADER_MENU.map((item) => {
          if (!item.url || isHiddenSection(item.url)) return null;

          // if the url is internal, we strip the domain
          const url =
            item.url.includes('myshopify.com') ||
            item.url.includes(publicStoreDomain) ||
            item.url.includes(primaryDomainUrl)
              ? new URL(item.url).pathname
              : item.url;
          return (
            <NavLink
              className={`header-menu-item text-[var(--color-fg-text)] mx-2 ${viewport === 'mobile' ? 'py-3' : ''}`}
              end={false}
              key={item.id}
              onClick={close}
              prefetch="intent"
              style={({isActive}) => ({
                fontWeight: isActive ? 'bold' : undefined,
              })}
              to={url}
            >
              {item.title}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

function HeaderMenuMobileToggle() {
  const {open, type} = useAside();
  return (
    <nav role="navigation">
      <button
        type="button"
        aria-expanded={type === 'mobile'}
        aria-controls={asideId('mobile')}
        className="hover:cursor-pointer flex size-11 -mr-2.5 items-center justify-center"
        onClick={() => open('mobile')}
        aria-label="Open menu"
      >
        <AlignJustify />
      </button>
    </nav>
  );
}

function SearchToggle() {
  const {open, type} = useAside();
  return (
    <button
      type="button"
      className="reset"
      aria-expanded={type === 'search'}
      aria-controls={asideId('search')}
      onClick={() => open('search')}
    >
      Search
    </button>
  );
}

function CartToggle() {
  const {open, type} = useAside();
  const count = useCart((s) => s.data?.totalQuantity ?? 0);
  return (
    <Link
      to="/cart"
      aria-haspopup="dialog"
      aria-expanded={type === 'cart'}
      aria-controls={asideId('cart')}
      onClick={(event) => {
        event.preventDefault();
        open('cart');
      }}
    >
      Cart ({count})
    </Link>
  );
}

const HEADER_MENU = [
  {
    id: 'header-menu-photography',
    title: 'Photography',
    url: '/photography',
  },
  {
    id: 'header-menu-plants',
    title: 'Plants',
    url: '/plants',
  },
  {
    id: 'header-menu-trails',
    title: 'Trails',
    url: '/trails',
  },
  {
    id: 'header-menu-web-dev',
    title: 'Web Dev',
    url: '/web-dev',
  },
  {
    id: 'header-menu-curios',
    title: 'Curios',
    url: '/curios',
  },
  {
    id: 'header-menu-about',
    title: 'About',
    url: '/about',
  },
];

function activeLinkStyle({
  isActive,
  isPending,
}: {
  isActive: boolean;
  isPending: boolean;
}) {
  return {
    fontWeight: isActive ? 'bold' : undefined,
    color: isPending ? 'var(--color-fg-text)' : 'var(--color-fg-text)',
  };
}

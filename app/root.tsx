import {
  Cache,
  handleShopifyRedirects,
  handleShopifyRoutes,
  withStorefrontRateLimit,
} from '@shopify/hydrogen';
import {ShopifyScripts} from '@shopify/hydrogen/react';
import {pageMeta} from '~/lib/seo';
import {
  type MetaFunction,
  Outlet,
  useRouteError,
  isRouteErrorResponse,
  type ShouldRevalidateFunction,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
  useNavigate,
  useRouteLoaderData,
} from 'react-router';
import type {Route} from './+types/root';
import type {loader as cartLoader} from './routes/cart';
import favicon from '~/assets/favicon.svg';
import {
  CartAnalyticsTracker,
  PageViewedTracker,
} from '~/components/AnalyticsTrackers';
import {CartProvider} from '~/lib/cart';
import {cartHandlers} from '~/lib/cart-handlers';
import {getCommerceRedirect} from '~/lib/commerce-redirects';
import {useNonce} from '~/lib/csp';
import {getLegacyRedirect} from '~/lib/legacyRedirects';
import {
  createRequestCustomerAccount,
  customerAccountContext,
} from '~/lib/customer-account';
import {envContext} from '~/lib/env';
import {FOOTER_QUERY, HEADER_QUERY} from '~/lib/fragments';
import {getHiddenSectionRedirect} from '~/lib/hidden-sections';
import {routeTemplates} from '~/lib/route-templates';
import {toRoutedRequest} from '~/lib/routed-request';
import {createEphemeralSessionManager} from '~/lib/session';
import {
  analyticsConsent,
  getStoreDomain,
  resolveShopIdentity,
} from '~/lib/shop';
import {
  createRequestStorefrontClient,
  storefrontClientContext,
} from '~/lib/storefront';
import {cacheContext, waitUntilContext} from '~/lib/worker-context';
import resetStyles from '~/styles/reset.css?url';
import appStyles from '~/styles/app.css?url';
import tailwindCss from './styles/tailwind.css?url';
import '@fancyapps/ui/dist/fancybox/fancybox.css';
import {PageLayout} from './components/PageLayout';
import {NotFoundPage} from '~/components/NotFoundPage';
import {parseNotFoundData} from '~/lib/notFound';

export type RootLoader = typeof loader;

/**
 * The request lifecycle that classic Hydrogen's `createRequestHandler` and
 * `server.ts` used to own:
 * 1. create the request-scoped Storefront client (and Customer Account client
 *    when configured),
 * 2. let Hydrogen's handlers answer the URLs they own (`/api/cart`, the
 *    Storefront API proxy, cart/discount permalinks, `/account/login` and
 *    friends) before any route runs,
 * 3. commit session cookies, run Shopify URL redirects on a 404, and apply the
 *    Storefront API response headers.
 */
export const middleware: Route.MiddlewareFunction[] = [
  async ({context, request: rawRequest, url}, next) => {
    const request = toRoutedRequest(rawRequest, url);

    const commerceRedirect = getCommerceRedirect(request);
    if (commerceRedirect) return commerceRedirect;

    // Before routing: the old photography/<date> route files still match first,
    // so the `$` catch-all would never see these URLs.
    const legacyRedirect = getLegacyRedirect(request);
    if (legacyRedirect) return legacyRedirect;

    const hiddenSectionRedirect = getHiddenSectionRedirect(request);
    if (hiddenSectionRedirect) return hiddenSectionRedirect;

    const env = context.get(envContext);
    const storefrontClient = createRequestStorefrontClient(
      request,
      env,
      context.get(cacheContext),
      context.get(waitUntilContext),
    );
    const requestContext = storefrontClient.requestContext;
    const customerAccount = await createRequestCustomerAccount(
      request,
      env,
      requestContext,
    );
    const sessionManager =
      customerAccount?.customerAccount.sessionManager ??
      createEphemeralSessionManager(request);

    const shopifyRoute = handleShopifyRoutes({
      request,
      requestContext,
      sessionManager,
      storefrontClient,
      routeTemplates,
      rateLimitHandling: 'response',
      handlers: customerAccount
        ? [cartHandlers, customerAccount.handlers]
        : [cartHandlers],
    });
    if (shopifyRoute) return shopifyRoute;

    context.set(storefrontClientContext, storefrontClient);
    context.set(
      customerAccountContext,
      customerAccount?.customerAccount ?? null,
    );

    const response = await next();
    const sessionHeaders = new Headers(
      (await sessionManager.commit?.()) ?? undefined,
    );
    for (const [name, value] of sessionHeaders) {
      response.headers.append(name, value);
    }

    if (response.status === 404) {
      // Check for Shopify URL redirects only when the app returns a 404.
      const redirect = await handleShopifyRedirects({
        request,
        storefrontClient,
        routeTemplates,
      });
      if (redirect) return redirect;
    }

    requestContext.applyResponseHeaders(response.headers, response.status);
    return response;
  },
];

/**
 * This is important to avoid re-fetching root queries on sub-navigations
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formMethod,
  currentUrl,
  nextUrl,
}) => {
  // revalidate when a mutation is performed e.g add to cart, login...
  if (formMethod && formMethod !== 'GET') return true;

  // revalidate when manually revalidating via useRevalidator
  if (currentUrl.toString() === nextUrl.toString()) return true;

  // Defaulting to no revalidation for root loader data to improve performance.
  // When using this feature, you risk your UI getting out of sync with your server.
  // Use with caution. If you are uncomfortable with this optimization, update the
  // line below to `return defaultShouldRevalidate` instead.
  // For more details see: https://remix.run/docs/en/main/route/should-revalidate
  return false;
};

/**
 * The main and reset stylesheets are added in the Layout component
 * to prevent a bug in development HMR updates.
 *
 * This avoids the "failed to execute 'insertBefore' on 'Node'" error
 * that occurs after editing and navigating to another page.
 *
 * It's a temporary fix until the issue is resolved.
 * https://github.com/remix-run/remix/issues/9242
 */
export function links() {
  return [
    {
      rel: 'preconnect',
      href: 'https://cdn.shopify.com',
    },
    {
      rel: 'preconnect',
      href: 'https://shop.app',
    },
    {rel: 'icon', type: 'image/svg+xml', href: favicon},
    {
      rel: 'alternate',
      type: 'application/rss+xml',
      title: 'John Nguyen Codes',
      href: '/rss.xml',
    },
  ];
}

export const loader = withStorefrontRateLimit(
  async (args: Route.LoaderArgs) => {
    // Start fetching non-critical data without blocking time to first byte
    const deferredData = loadDeferredData(args);

    // Await the critical data required to render initial state of the page
    const criticalData = await loadCriticalData(args);

    const env = args.context.get(envContext);

    return {
      ...deferredData,
      ...criticalData,
      publicStoreDomain: getStoreDomain(env),
      shopIdentity: resolveShopIdentity(env, criticalData.header.shop.id),
      locale: args.context.get(storefrontClientContext).locale,
    };
  },
);

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontClientContext);

  const [headerResult] = await Promise.all([
    storefront.graphql(HEADER_QUERY, {
      cache: Cache.long(),
      variables: {
        headerMenuHandle: 'main-menu', // Adjust to your header menu handle
      },
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  if (headerResult.errors) {
    console.error(headerResult.errors);
  }
  if (!headerResult.data) throw new Error('Header data is unavailable.');

  return {header: headerResult.data};
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontClientContext);

  // defer the footer query (below the fold)
  const footer = storefront
    .graphql(FOOTER_QUERY, {
      cache: Cache.long(),
      variables: {
        footerMenuHandle: 'footer', // Adjust to your footer menu handle
      },
    })
    .then(({data, errors}) => {
      if (errors) console.error(errors);
      return data ?? null;
    })
    .catch((error: Error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });
  return {footer};
}

export function Layout({children}: {children?: React.ReactNode}) {
  const nonce = useNonce();
  const navigate = useNavigate();
  // Absent when the root loader failed (error page only).
  const rootData = useRouteLoaderData<RootLoader>('root');

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <link rel="stylesheet" href={tailwindCss}></link>
        <link rel="stylesheet" href={resetStyles}></link>
        <link rel="stylesheet" href={appStyles}></link>
        {rootData ? (
          <ShopifyScripts
            nonce={nonce}
            i18n={rootData.locale}
            shop={rootData.shopIdentity.scriptShop}
            analytics={{channel: rootData.shopIdentity.analyticsShop.channel}}
            shopifyAnalytics={rootData.shopIdentity.shopifyAnalytics}
            consent={analyticsConsent}
            navigate={navigate}
            routes={routeTemplates}
          />
        ) : null}
        <Meta />
        <Links />
      </head>
      {/* overflow-x-clip: the header/footer backgrounds are 100vw wide, which
          is a scrollbar's width too wide when scrollbars always show. */}
      <body
        className={`${process.env.NODE_ENV === 'development' ? 'debug-screens' : ''} bg-[var(--color-bg-0)] overflow-x-clip`}
      >
        {/* Lets HeroCarousel measure the window in cqw. xl only: older browsers
            anchor position:fixed (the mobile menu) to a container. */}
        <div className="xl:@container">
          <div className="max-w-[1400px] mx-auto flex flex-col min-h-screen w-full">
            {children}
            <ScrollRestoration nonce={nonce} />
            <Scripts nonce={nonce} />
          </div>
        </div>
      </body>
    </html>
  );
}

function Shell({
  data,
  children,
}: {
  data: NonNullable<ReturnType<typeof useRouteLoaderData<RootLoader>>>;
  children: React.ReactNode;
}) {
  // Only /cart reads the cart on the server, so other routes don't mark their
  // responses as personalized. Everywhere else the provider loads the cart in
  // the browser.
  const cartRoute = useRouteLoaderData<typeof cartLoader>('routes/cart');

  return (
    <CartProvider initialData={cartRoute?.cartData}>
      <PageViewedTracker />
      <CartAnalyticsTracker />
      <PageLayout {...data}>{children}</PageLayout>
    </CartProvider>
  );
}

export default function App() {
  const data = useRouteLoaderData<RootLoader>('root');

  if (!data) {
    return <Outlet />;
  }

  return (
    <Shell data={data}>
      <Outlet />
    </Shell>
  );
}

// React Router only runs the root's meta when the root ErrorBoundary renders.
export const meta: MetaFunction = ({error}) => {
  if (!error) return [];
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return pageMeta({title: notFound ? 'Page not found' : 'Error'});
};

export function ErrorBoundary() {
  const error = useRouteError();
  const data = useRouteLoaderData<RootLoader>('root');

  // 404s get the normal site layout; without root data (the root loader itself
  // failed) there is no header to draw, so they fall through to the plain page.
  if (isRouteErrorResponse(error) && error.status === 404 && data) {
    return (
      <Shell data={data}>
        <NotFoundPage photo={parseNotFoundData(error.data).photo} />
      </Shell>
    );
  }

  let errorMessage = 'Unknown error';
  let errorStatus = 500;

  if (isRouteErrorResponse(error)) {
    errorMessage = error?.data?.message ?? error.data;
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  return (
    <div className="route-error">
      <h1>Oops</h1>
      <h2>{errorStatus}</h2>
      {errorMessage && (
        <fieldset>
          <pre>{errorMessage}</pre>
        </fieldset>
      )}
    </div>
  );
}

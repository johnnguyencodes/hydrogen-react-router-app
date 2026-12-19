import type {ShopifyRequestContext} from '@shopify/hydrogen';
import {
  CUSTOMER_ACCOUNT_LOGIN_PATH,
  createCustomerAccountClient,
  createCustomerAccountServerHandlers,
  createCustomerSession,
  type CustomerAccountClient,
  type CustomerSession,
  type WritableCustomerSessionManager,
} from '@shopify/hydrogen/customer-account';
import {createContext, redirect} from 'react-router';

import type {Env} from '~/lib/env';
import {createRequestSessionManager} from '~/lib/session';
import {shouldUseMockShop} from '~/lib/shop';

export type CustomerAccount = {
  client: CustomerAccountClient;
  session: CustomerSession;
  sessionManager: WritableCustomerSessionManager;
  requestContext: ShopifyRequestContext;
};

/** `null` when Customer Accounts are unavailable (see `createRequestCustomerAccount`). */
export const customerAccountContext = createContext<CustomerAccount | null>(
  null,
);

// Reused across requests so concurrent token refreshes for the same customer
// share one request to Shopify.
let cached:
  | {
      key: string;
      session: ReturnType<typeof createCustomerSession>;
      handlers: ReturnType<typeof createCustomerAccountServerHandlers>;
    }
  | undefined;

/**
 * Customer Accounts need a real store, `SHOP_ID`,
 * `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID`, `SESSION_SECRET`, and HTTPS (the
 * OAuth callback must be an HTTPS origin). The returned handlers own
 * `/account/login`, `/account/authorize`, `/account/refresh` and
 * `/account/logout`.
 */
export async function createRequestCustomerAccount(
  request: Request,
  env: Env,
  requestContext: ShopifyRequestContext,
) {
  const {
    SHOP_ID: shopId,
    PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: customerAccountApiClientId,
    SESSION_SECRET: sessionSecret,
  } = env;
  if (
    shouldUseMockShop(env) ||
    !shopId ||
    !customerAccountApiClientId ||
    !sessionSecret
  ) {
    return;
  }
  if (new URL(request.url).protocol !== 'https:') return;

  const key = `${shopId}:${customerAccountApiClientId}`;
  if (cached?.key !== key) {
    const session = createCustomerSession({shopId, customerAccountApiClientId});
    const handlers = createCustomerAccountServerHandlers({
      customerSession: session,
      defaultPostLoginRedirectPathname: '/account',
    });
    cached = {key, session, handlers};
  }

  return {
    handlers: cached.handlers,
    customerAccount: {
      client: createCustomerAccountClient({shopId, requestContext}),
      session: cached.session,
      sessionManager: await createRequestSessionManager(request, sessionSecret),
      requestContext,
    } satisfies CustomerAccount,
  };
}

type ContextReader = {
  get: <T>(context: import('react-router').RouterContext<T>) => T;
};

/**
 * Returns the Customer Account client and a usable access token, refreshing
 * it when needed, or `null` when the customer isn't signed in (or Customer
 * Accounts are unavailable). Like classic Hydrogen's
 * `customerAccount.isLoggedIn()`, it never redirects.
 */
export async function getCustomerAccount(context: ContextReader) {
  const customerAccount = context.get(customerAccountContext);
  if (!customerAccount) return null;

  const {client, session, sessionManager, requestContext} = customerAccount;
  const accessToken = await session.getOrRefreshAccessToken(
    sessionManager,
    requestContext,
  );
  if (!accessToken) return null;

  return {client, accessToken};
}

/**
 * Like `getCustomerAccount`, but redirects to the login handler (with
 * `return_to`) when the customer isn't signed in, like classic Hydrogen's
 * `customerAccount.handleAuthStatus()`. Reading the token marks the response
 * as personalized, so it is never cached.
 */
export async function requireCustomerAccount(
  context: ContextReader,
  request: Request,
) {
  const customerAccount = await getCustomerAccount(context);
  if (customerAccount) return customerAccount;

  const url = new URL(request.url);
  throw redirect(
    `${CUSTOMER_ACCOUNT_LOGIN_PATH}?${new URLSearchParams({
      return_to: `${url.pathname}${url.search}`,
    })}`,
  );
}

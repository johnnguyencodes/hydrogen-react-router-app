import {createContext} from 'react-router';

/**
 * Worker environment bindings. Oxygen injects these for a linked storefront;
 * locally they come from `.env` (see `.env.example`).
 */
export type Env = {
  /** Set to `1` to force the tokenless mock.shop demo store. */
  MOCK_SHOP?: string;
  PUBLIC_STORE_DOMAIN?: string;
  PUBLIC_STOREFRONT_ID?: string;
  PUBLIC_STOREFRONT_API_TOKEN?: string;
  PRIVATE_STOREFRONT_API_TOKEN?: string;
  PUBLIC_CHECKOUT_DOMAIN?: string;
  /** Customer Accounts: the numeric shop ID, the API client ID, and the session cookie secret. */
  SHOP_ID?: string;
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID?: string;
  SESSION_SECRET?: string;
};

export const envContext = createContext<Env>();

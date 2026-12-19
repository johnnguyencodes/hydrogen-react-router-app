import {createContext, useContext} from 'react';

/**
 * Carries the per-request Content-Security-Policy nonce from
 * `entry.server.tsx` (and, after hydration, from the server-rendered script
 * tags in `entry.client.tsx`) to components that render inline scripts.
 */
const NonceContext = createContext<string | undefined>(undefined);
export const NonceProvider = NonceContext.Provider;
export const useNonce = () => useContext(NonceContext);

import type {CacheInstance} from '@shopify/hydrogen';
import {createContext} from 'react-router';

/** Oxygen's Cache API instance, used by the Storefront client's sub-request cache. */
export const cacheContext = createContext<CacheInstance>();
/** The Worker's `waitUntil`, so stale-while-revalidate refreshes can finish after the response. */
export const waitUntilContext = createContext<ExecutionContext['waitUntil']>();

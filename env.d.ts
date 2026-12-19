/// <reference types="vite/client" />
/// <reference types="react-router" />
/// <reference types="@shopify/oxygen-workers-types" />

// Enhance TypeScript's built-in typings.
import '@total-typescript/ts-reset';

import type {Env as AppEnv} from './app/lib/env';

declare global {
  interface Env extends AppEnv {}
}

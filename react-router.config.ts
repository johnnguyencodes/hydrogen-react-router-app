import type {Config} from '@react-router/dev/config';

/**
 * React Router configuration for Hydrogen 2026.10 on Oxygen.
 *
 * - `buildDirectory: 'dist'` matches the `--assets-dir dist/client` and
 *   `--worker-dir dist/server` flags that `npm run deploy` (and the Oxygen
 *   GitHub workflow) pass to `shopify hydrogen deploy`.
 * - `v8_middleware` turns on route middleware, which the root route uses to
 *   create the Storefront client and run Hydrogen's request handlers.
 * - `unstable_optimizeDeps` lets React Router honor Vite's
 *   `ssr.optimizeDeps.include` list under MiniOxygen.
 */
export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  ssr: true,
  future: {
    v8_middleware: true,
    unstable_optimizeDeps: true,
  },
} satisfies Config;

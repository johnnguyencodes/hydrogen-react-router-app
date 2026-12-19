import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {localHttps} from '@shopify/hydrogen/vite';
import {oxygen} from '@shopify/mini-oxygen/vite';
import {reactRouter} from '@react-router/dev/vite';
import tailwindcss from '@tailwindcss/vite';

// `npm run dev:https` serves the app over trusted local HTTPS, which Customer
// Account login needs. Both dev scripts run the same command; this flag tells
// them apart.
const enabled = process.env.npm_lifecycle_event === 'dev:https';

export default defineConfig({
  plugins: [localHttps({enabled}), tailwindcss(), ...oxygen(), reactRouter()],
  resolve: {
    alias: {
      // Vite's native tsconfig path resolver does not cover JavaScript
      // projects that use jsconfig.json, so define Hydrogen's app alias here.
      '~': fileURLToPath(new URL('./app', import.meta.url)),
    },
    tsconfigPaths: true,
  },
  build: {
    // Allow a strict Content-Security-Policy
    // withtout inlining assets as base64:
    assetsInlineLimit: 0,
  },
  environments: {
    ssr: {
      build: {
        // Build the Oxygen Worker entry, which wraps React Router's server
        // build, instead of React Router's default server build module.
        rolldownOptions: {input: './server.ts'},
      },
    },
  },
  ssr: {
    optimizeDeps: {
      /**
       * Include dependencies here if they throw CJS<>ESM errors.
       * For example, for the following error:
       *
       * > ReferenceError: module is not defined
       * >   at /Users/.../node_modules/example-dep/index.js:1:1
       *
       * Include 'example-dep' in the array below.
       * @see https://vitejs.dev/config/dep-optimization-options
       */
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/server',
        // CJS dependencies of flowbite-react that workerd can't load as ESM
        // (added by MiniOxygen during dev on Vite 8). flowbite-react's own
        // debounce is nested under it now that the codegen packages, which
        // hoisted debounce@1 to the root, are gone.
        'flowbite-react > debounce',
        'classnames',
        'react-router > set-cookie-parser',
        'react-router > cookie',
        'react-router',
      ],
    },
  },
  server: {
    allowedHosts: ['.tryhydrogen.dev'],
  },
});

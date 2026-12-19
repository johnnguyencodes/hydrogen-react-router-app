// Virtual entry point for the app
import {createRequestHandler, RouterContextProvider} from 'react-router';
import * as serverBuild from 'virtual:react-router/server-build';

import {envContext} from '~/lib/env';
import {cacheContext, waitUntilContext} from '~/lib/worker-context';

/**
 * Export a fetch handler in module format for Oxygen and MiniOxygen.
 *
 * This only threads the Oxygen bindings (env, cache, waitUntil) into React
 * Router's context. The Storefront client, Hydrogen's request handlers
 * (cart, Storefront API proxy, customer account routes), Shopify redirects
 * and session cookies are handled by the root route's middleware in
 * `app/root.tsx`.
 */
export default {
  async fetch(
    rawRequest: Request,
    env: Env,
    executionContext: ExecutionContext,
  ): Promise<Response> {
    try {
      const request = toPublicRequest(rawRequest);
      const method = request.method;
      if ((method === 'GET' || method === 'HEAD') && request.body) {
        return new Response(`${method} requests cannot have a body`, {
          status: 400,
        });
      }

      const url = new URL(request.url);
      if (url.pathname.includes('//')) {
        return new Response(null, {
          status: 301,
          headers: {location: url.pathname.replace(/[/]+/g, '/')},
        });
      }

      const routerContext = new RouterContextProvider();
      routerContext.set(envContext, env);
      routerContext.set(cacheContext, await caches.open('hydrogen'));
      routerContext.set(
        waitUntilContext,
        executionContext.waitUntil.bind(executionContext),
      );

      const handleRequest = createRequestHandler(
        serverBuild,
        process.env.NODE_ENV,
      );
      return await handleRequest(request, routerContext);
    } catch (error) {
      console.error(error);
      return new Response('An unexpected error occurred', {status: 500});
    }
  },
};

// Behind a proxy that terminates TLS, such as a tunnel, the worker sees `http:`
// with `x-forwarded-proto: https`. Customer Account OAuth needs the public
// `https:` origin.
function toPublicRequest(request: Request): Request {
  const url = new URL(request.url);
  if (
    url.protocol !== 'http:' ||
    request.headers.get('x-forwarded-proto') !== 'https'
  ) {
    return request;
  }
  url.protocol = 'https:';
  return new Request(url, request);
}

import {ServerRouter} from 'react-router';
import {isbot} from 'isbot';
import {renderToReadableStream} from 'react-dom/server';
import {createContentSecurityPolicy} from '@shopify/hydrogen';
import type {EntryContext, RouterContextProvider} from 'react-router';
import {NonceProvider} from '~/lib/csp';
import {envContext} from '~/lib/env';
import {getStoreDomain} from '~/lib/shop';

export default async function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  reactRouterContext: EntryContext,
  context: RouterContextProvider,
) {
  const env = context.get(envContext);

  const csp = createContentSecurityPolicy({
    shop: {
      checkoutDomain: env.PUBLIC_CHECKOUT_DOMAIN,
      storeDomain: getStoreDomain(env),
    },
    directives: {
      imgSrc: [
        "'self'",
        'data:',
        'https://cdn.shopify.com',
        'https://shopify.com',
        'https://files.johnnguyen.codes',
      ],
      mediaSrc: ["'self'", 'https://files.johnnguyen.codes'],
      connectSrc: [
        "'self'",
        'https://cdn.shopify.com',
        'https://files.johnnguyen.codes',
      ],
    },
  });

  const body = await renderToReadableStream(
    <NonceProvider value={csp.nonce}>
      <ServerRouter
        context={reactRouterContext}
        url={request.url}
        nonce={csp.nonce}
      />
    </NonceProvider>,
    {
      nonce: csp.nonce,
      signal: request.signal,
      onError(error) {
        console.error(error);
        responseStatusCode = 500;
      },
    },
  );

  if (isbot(request.headers.get('user-agent'))) {
    await body.allReady;
  }

  responseHeaders.set('Content-Type', 'text/html');
  csp.applyResponseHeaders(responseHeaders);

  return new Response(body, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}

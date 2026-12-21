# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

A Shopify Hydrogen storefront ("Plants") built on React Router 7 and Hydrogen 2026.10 (the framework-agnostic server-handler library, not classic Hydrogen), deployed to Shopify Oxygen. It's a personal photography/plant journal site (www.johnnguyen.codes): a homepage feed, plant pages (`plants.*`), photography (`photography.photos`, `photography.film-and-gear.*`, `photography.journal.*`), plant blog posts (`plants.blog.$slug`) and `about`. Product/collection/cart/account routes from the Hydrogen template are still in the repo but parked (see "Content source and site switches" below). `README.md` has the route map and the content flow.

The shop is switched off (`COMMERCE_ENABLED = false`): the product, cart, account and search routes are not being worked on and are not in the header menu.

## Commands

```bash
npm run dev         # local dev server on http://localhost:5173 (vite dev, MiniOxygen via the oxygen() Vite plugin)
npm run dev:https   # same, over local HTTPS (needed to test Customer Account login)
npm run build       # production build (react-router build -> dist/client + dist/server)
npm run preview     # build, then preview the production build (vite preview)
npm run lint        # eslint .
npm test            # vitest run
npm run typecheck   # react-router typegen && tsc --noEmit && hydrogen gql check --fail-on-warn
```

Unit tests use Vitest (`npm test`, which runs `vitest run`; config in `vitest.config.ts`). Tests sit next to the code as `app/**/*.test.ts` and import `describe`/`it`/`expect` explicitly from `vitest`. They cover only pure helpers (posts, gear and gear visibility, photos, plant photos, the homepage feed, the commerce/hidden-section/legacy redirects, SEO, and the testable parts of a few components such as `PostBlocks` and `PlantPageSpecs`); there are no component render or route tests. CI runs them after lint and typecheck, and the deploy job needs all three to pass.

There is no codegen step any more. GraphQL types come from gql.tada at type-check time (see the GraphQL section below). Run `npm run typecheck` after route, loader or query changes: React Router generates per-route types under `.react-router/` (`./+types/<route>`), and `hydrogen gql check` validates every `gql()` document against the API schema. `tsc` does not catch fields that don't exist in the schema, so don't skip the gql check. `npm run typecheck` currently passes end to end (CI runs it), so keep it that way.

Deploys go through the GitHub Action (`.github/workflows/oxygen-deployment-*.yml`), which runs `shopify hydrogen deploy --assets-dir dist/client --worker-dir dist/server`. Don't deploy by hand.

## Architecture

**Routing**: File-based routing via `@react-router/fs-routes` (`app/routes.ts` → `flatRoutes()`). (Classic Hydrogen's `hydrogenRoutes()` wrapper is gone.) Routes live in `app/routes/` using flat-file naming (e.g. `photography.film-and-gear.nikon-f6.tsx` → `/photography/film-and-gear/nikon-f6`). `$` segments are splat/catch-all routes (e.g. `account.$.tsx`, `$.tsx` as the 404 catch-all). Bracketed filenames like `[robots.txt].tsx` and `[sitemap.xml].tsx` produce literal static paths.

**Request lifecycle**: `server.ts` is the Oxygen worker entry. It only puts the Oxygen bindings into a React Router `RouterContextProvider` (`envContext` from `app/lib/env.ts`; `cacheContext`/`waitUntilContext` from `app/lib/worker-context.ts`) and calls React Router's request handler. Everything Shopify-specific happens in the root route `middleware` in `app/root.tsx` (enabled by `future.v8_middleware` in `react-router.config.ts`):
1. creates the request's Storefront client (`createRequestStorefrontClient` in `app/lib/storefront.ts`; mock.shop when `MOCK_SHOP=1` or there is no `PUBLIC_STORE_DOMAIN`) and, when configured, the Customer Account client (`app/lib/customer-account.ts`);
2. lets `handleShopifyRoutes` answer the URLs Hydrogen's handlers own, before any route runs: `/api/cart` (cart reads/changes), the Storefront API proxy, cart permalinks `/cart/<variant>:<qty>`, `/discount/<code>`, and `/account/login|authorize|refresh|logout`. There are no route files for these URLs, so don't add any;
3. after the route renders, commits session cookies, calls `handleShopifyRedirects` on a 404 (Shopify admin URL redirects), and applies the Storefront API response headers.

The shop is currently off: while `COMMERCE_ENABLED` (`app/lib/features.ts`) is `false`, `getCommerceRedirect` (`app/lib/commerce-redirects.ts`) redirects the commerce URLs at the very top of this middleware, before any of the steps above.

Middleware only runs when some route matches, which is one reason the `$.tsx` catch-all must stay. Loaders read clients with `context.get(storefrontClientContext)` (and `requireCustomerAccount(context, request)` / `getCustomerAccount(context)` for accounts), not `context.storefront`. For a new backend integration, create a `createContext()` key, set it in the root middleware, and read it with `context.get()`.

**Root layout** (`app/root.tsx`): loads header/footer menu data (`HEADER_QUERY`/`FOOTER_QUERY` from `app/lib/fragments.ts`, `Cache.long()`), renders `<ShopifyScripts>` (from `@shopify/hydrogen/react`; Shopify analytics and consent, `{mode: 'no-banner'}` in `app/lib/shop.ts`) in `<head>`, wraps the app in `CartProvider` plus the trackers in `app/components/AnalyticsTrackers.tsx`, and renders `PageLayout`. `shouldRevalidate` is customized to skip root-loader revalidation on GET sub-navigations for performance — be aware this can cause stale header/footer/cart data if you don't account for it. Stylesheets (`tailwind.css`, `reset.css`, `app.css`) are linked directly in the `Layout` component rather than via route `links()`, intentionally, to avoid an HMR `insertBefore` bug.

**GraphQL**: queries are written with `gql()`. Use `gql` from `@shopify/hydrogen` for the Storefront API (anywhere under `app/`), and `gql` from `@shopify/hydrogen/customer-account` for the Customer Account API (`app/graphql/customer-account/*`). Pass fragments as the second argument (`gql(source, [FRAGMENT])`) or define them inline in the same document, and never interpolate with `${}`, which loses the types. Result types are inferred by gql.tada (through the `@shopify/hydrogen/ts-plugin` in `tsconfig.json`, whose generated `*-graphql-env.d.ts` files are gitignored). No `*.generated.d.ts` files and no `.graphqlrc.ts` exist. To name a type, derive it from the query: `StorefrontApi.ResultOf<typeof MY_QUERY>['product']` (`StorefrontApi` from `@shopify/hydrogen`; use `ResultOf` from `gql.tada` for Customer Account documents). `ResultOf` on a fragment-only document gives `never`, so index into the query result instead. Union fields (for example a metafield `reference` or search results) come back typed as the full union and need narrowing. `$country`/`$language` are filled in automatically.

Run queries with `storefront.graphql(QUERY, {variables, cache})`, which returns `{data, errors, headers}` and does not throw on GraphQL errors. Two things differ from classic Hydrogen:
- The new client caches nothing unless you pass `cache`. Pass `CacheDefault()` (from `app/lib/shop.ts`, classic's default: maxAge 1s, SWR 1 day), `Cache.long()` or `Cache.short()`, matching what the page needs.
- Existing loaders wrap the result in `classicResult()` (`app/lib/storefront.ts`), which returns classic's `{...data, errors}` shape and logs errors in development. New code can use `{data, errors}` directly.

**Classic Hydrogen helpers**: 2026.10 removed `Image`, `Money`, `Pagination`/`getPaginationVariables`, `getSeoMeta`, the sitemap helpers, `CartForm`/`useOptimisticCart`, `Analytics.*` and the product-option helpers. To keep rendering identical, copies live in `app/lib/hydrogen-classic/` (vendored from 2026.4.9, MIT; ignored by ESLint, don't refactor them), plus `app/components/Money.tsx` (built on `formatMoney`) and `app/lib/sitemap.ts`. Import these from there, not from `@shopify/hydrogen`.

**CSP**: built in `app/entry.server.tsx` with `createContentSecurityPolicy` from `@shopify/hydrogen`. Add a new external image/media/script origin to its `directives` (`files.johnnguyen.codes` is already allowed for images, media and connect). The nonce is shared through `app/lib/csp.ts` (`NonceProvider`/`useNonce`).

**React Router, not Remix**: this project migrated from Remix to React Router v7. Always import router hooks/components (`useLoaderData`, `Link`, `Form`, `useNavigation`, `useSubmit`, etc.) from `react-router`, never from `@remix-run/react` or `react-router-dom`. See `.cursor/rules/hydrogen-react-router.mdc` for the full Remix→React Router package mapping if porting old examples.

**UI/styling**: Tailwind CSS v4 (`app/styles/tailwind.css`, config-free/CSS-based). shadcn/ui is configured (`components.json`, style "new-york", base color neutral) with generated primitives in `app/components/ui/` (e.g. `button.tsx`) built on `class-variance-authority` + `tailwind-merge` (see `app/lib/utils.ts` for the `cn()` helper). Feature components (product, cart, plant pages, photography pages) live flat in `app/components/`, not under `ui/`.

**Photography section**: image galleries use `@fancyapps/ui` (Fancybox) via `app/lib/useFancybox.tsx` / `app/lib/fancyboxOptions.ts`, plus a masonry grid (`MasonryGallery`/`MasonryGalleryImage`) and `react-grid-gallery` (vendored under `app/components/react-grid-gallery/`). `JustifiedPhotoGallery` wraps the vendored grid gallery. Landing-page SEO text lives in `app/lib/photographyLandingPageSeoData.ts`; gear pages and posts build their SEO from the metaobject (`displayName`/`summary`, `seo_description`/`excerpt`).

**Plants section**: each plant is modeled as a Shopify product (`plants.$handle.tsx`), with plant-specific data stored in `plant.*` metafields rather than product options/variants: `carousel` (a list of `photo` metaobjects), `journal_entries` (a list of `plant_journal_entry` metaobjects, deferred-loaded and rendered via `PlantPageJournalComponent`/`JournalEntry`), `acquisition`, `measurement`, `watering-frequency`, `llifle-database-link`, plus `seo.meta-description`. `app/lib/plantPageUtils.ts` and `app/lib/plantPhotos.ts` have the helpers for parsing these. Plant care/how-to content is `post` metaobjects with `section: plants`, served by `plants.blog.$slug.tsx`; photography posts are the same type with `section: photography`, served by `photography.journal.$slug.tsx` (both through `app/lib/postRoute.ts`).

**Content source and site switches**: all content is written by the editor repo, [hydrogen-app-metafield-editor](https://github.com/johnnguyencodes/hydrogen-app-metafield-editor) (Markdown files under `content/`, pushed with `npm run push -- --apply`). It writes metaobjects (`post`, `photo`, `plant_journal_entry`, and the gear types `camerabody`, `lens`, `filmstock`, `filmformat`), product metafields, and uploads images to Shopify Files. This repo only reads them through the Storefront API, so content changes need no deploy. Change a metaobject or field shape in the editor's definitions first, then the queries here. Storefront can't sort metaobjects by a field, so lists load everything (250 per page) and sort in code. Rules that follow from the content:
- A post with `draft: true` is pushed with DRAFT status and 404s (`posts.ts` also checks the field); a post under the other section's URL 404s too.
- Gear with no `main_photo` and no photo referencing it is "blank": left out of the gear list, homepage feed and sitemap, and its page 404s (`app/lib/gearVisibility.ts`).
- Old `/photography/<yyyymmdd>` URLs 301 to journal slugs (`app/lib/legacyRedirects.ts`).

`app/lib/features.ts` holds two switches, both applied at the top of the root middleware before any Shopify client is created: `COMMERCE_ENABLED` (currently `false`; `/products/<handle>` 301s to `/plants/<handle>`, and `/cart`, `/account*`, `/search`, `/collections/all` and `/discount/<code>` 302 to `/`; the header hides cart and search) and `HIDDEN_SECTIONS` (`trails`, `web-dev`, `curios`: URLs 302 to `/`, header links hidden). Don't delete commerce code; it may come back for selling photo prints.

**robots.txt**: `public/robots.txt` (`Disallow: /`) is what production serves, on purpose, while the site is under construction. The `[robots.txt].tsx` route (Shopify's standard rules) exists but is not what is served. Don't change this without being asked.

**Sessions/cart**: sessions are `@remix-run/session` cookie sessions (`__Host-session`, signed with `SESSION_SECRET`) created in `app/lib/session.ts`; they are only needed for Customer Accounts. The cart uses Hydrogen's cart handlers (`app/lib/cart-handlers.ts`, `/api/cart`) and the React cart store (`CartProvider`/`useCart`/`useCartForm` from `app/lib/cart.ts`). Cart forms post with `formProps()` + `register(...)` instead of classic's `CartForm`. Classic's gift-card form has no equivalent in the 2026.10 cart form, so it was removed. The cart and account routes are not being actively developed. E-commerce is turned off with `COMMERCE_ENABLED`, and may be turned back on if John wants to sell photography prints through the site.

## Opening a branch preview

Oxygen previews are private. Every push deploys its branch, and the "Show preview URL and bypass token" step prints the preview URL and a bypass token to the public Actions log. No Shopify login is needed.

```bash
run=$(gh run list --branch <branch> --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$run" --exit-status
log=$(gh run view "$run" --log)
url=$(echo "$log" | grep -oE 'Preview URL: https://[^ ]+' | awk '{print $3}')
token=$(echo "$log" | grep -oE 'Bypass token \(base64\): [A-Za-z0-9+/=]+' | awk '{print $4}' | base64 -d)
curl -sI -H "oxygen-auth-bypass-token: $token" "$url/"
```

Send the `oxygen-auth-bypass-token: <token>` header on every request; without it Oxygen answers 302 to the Shopify login. The log holds the token base64 encoded because the runner masks the raw value as `***`, so decode it first. The token expires 12 hours after the deploy. For a new one, push again or rerun the workflow (`gh run rerun <run-id>`), then read the URL and token from the new log, since each deploy has its own URL.

## Environment

Local env vars live in `.env` (MiniOxygen-injected, gitignored); `.env.example` lists every variable the app reads, with comments and no values. Keep it in step with the `Env` type in `app/lib/env.ts`, which is the source of truth for the variable names (the `FILES_ADMIN_API_*` entries in `types.d.ts` are not read anywhere). With no `.env` at all, the app falls back to mock.shop; Customer Accounts need a real store, `SHOP_ID`, `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID`, `SESSION_SECRET`, and HTTPS (`npm run dev:https`). Use `h2 link` or `h2 env pull` (Shopify CLI) to sync real storefront env vars locally; don't hand-edit secrets into `.env` beyond what's already templated.

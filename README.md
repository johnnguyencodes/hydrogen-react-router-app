# johnnguyen.codes storefront

The code for [www.johnnguyen.codes](https://www.johnnguyen.codes): a personal plant journal and photography site. It is a Shopify Hydrogen storefront (Hydrogen 2026.10 on React Router 7) that runs on Shopify Oxygen.

The site has no content of its own. Every plant, photo, piece of gear and post is a Shopify product, metaobject or metafield, written by the editor repo, [hydrogen-app-metafield-editor](https://github.com/johnnguyencodes/hydrogen-app-metafield-editor). This repo only reads that content through the Storefront API and renders it.

## Contents

- [What is on the site](#what-is-on-the-site)
- [Local setup](#local-setup)
- [Scripts](#scripts)
- [CI and deploys](#ci-and-deploys)
- [Opening a private branch preview](#opening-a-private-branch-preview)
- [Where the content comes from](#where-the-content-comes-from)
- [Route map](#route-map)
- [Site switches](#site-switches)
- [Project layout](#project-layout)
- [Conventions](#conventions)

## What is on the site

- **Homepage** (`/`): one feed, newest first, that mixes plant journal entries, photography posts, plant blog posts and gear (cameras, lenses, film stocks, film formats). It loads more as you scroll.
- **Plants** (`/plants`): each plant is a Shopify product. A plant page shows its photo carousel, specs (acquisition, measurement, watering frequency, LLIFLE link) and its dated journal entries. Plants are grouped into collections, and the plants landing page shows a "favorites" collection and recent plant blog posts.
- **Photography** (`/photography`): the photo gallery (`/photography/photos`), the film and gear pages (`/photography/film-and-gear`), and the photo journal (`/photography/journal`), which is the photography section's posts.
- **Plant blog** (`/plants/blog/<slug>`): the plants section's posts (care notes, setup and so on). Posts in both sections use the same `post` metaobject type and the same page component.
- **About** (`/about`): a static page.

The shop (products, cart, checkout, accounts, search) is built but switched off; see [Site switches](#site-switches).

## Local setup

Requirements: Node `>=22.12.0` (from `engines` in `package.json`; there is no `.nvmrc`). CI uses the current Node LTS.

```bash
npm ci
npm run dev
```

The dev server is Vite with Shopify's MiniOxygen plugin, so the app runs in the same worker runtime as Oxygen. It listens on **http://localhost:5173** (the Vite default; the port is not set in `vite.config.ts`). Before Vite starts, `npm run dev` runs `hydrogen skills check --mode=warn`, which only prints a warning when the Hydrogen agent skills are out of date.

### Environment variables

MiniOxygen reads `.env` in the repo root. It is gitignored. `.env.example` lists every variable with a comment and no values; copy it to `.env` (`cp .env.example .env`) as a starting point. Get the real values with the Shopify CLI (`npx shopify hydrogen link` once, then `npx shopify hydrogen env pull`) instead of typing them in. The variable names, from `app/lib/env.ts`:

| Variable | Used for |
| --- | --- |
| `PUBLIC_STORE_DOMAIN` | The store. Without it the app uses mock.shop. |
| `PUBLIC_STOREFRONT_ID` | Storefront ID for the Storefront API client. |
| `PUBLIC_STOREFRONT_API_TOKEN` | Public Storefront API token. |
| `PRIVATE_STOREFRONT_API_TOKEN` | Private Storefront API token (server side). |
| `PUBLIC_CHECKOUT_DOMAIN` | Checkout domain (shop only). |
| `MOCK_SHOP` | Set to `1` to force mock.shop even when a store is configured. |
| `SHOP_ID` | Customer Accounts: numeric shop ID. |
| `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID` | Customer Accounts: API client ID. |
| `SESSION_SECRET` | Signs the session cookie (only needed for Customer Accounts). |

### mock.shop or real data

With no `.env` (or `MOCK_SHOP=1`) the app talks to mock.shop, Shopify's demo store. Every page loads, but mock.shop has none of this site's metaobjects or plant metafields, so the plants, photography, posts and homepage feed are empty. To see real content, pull the real env vars as above.

Customer Account login needs a real store, the three Customer Account variables, and HTTPS: run `npm run dev:https`. Accounts are behind the commerce switch, so this only matters if the shop is turned back on.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 5173 (Vite + MiniOxygen). |
| `npm run dev:https` | Same, over trusted local HTTPS (for Customer Account login). |
| `npm run build` | Production build (`react-router build` into `dist/client` and `dist/server`). |
| `npm run preview` | Build, then serve the production build with `vite preview`. |
| `npm run lint` | ESLint over the repo. |
| `npm test` | Unit tests with Vitest (`vitest run`). |
| `npm run typecheck` | `react-router typegen`, then `tsc --noEmit`, then `hydrogen gql check --fail-on-warn`. |
| `npm run deploy` | `shopify hydrogen deploy`. Don't run it by hand; CI deploys. |

There is no GraphQL codegen step. Query result types come from gql.tada while type checking, and `hydrogen gql check` validates every `gql()` document against the API schema (`tsc` alone does not catch fields that don't exist). Run `npm run typecheck` after changing a route, loader or query.

Tests are `app/**/*.test.ts` files next to the code they test (config in `vitest.config.ts`). They cover pure helpers: post, gear and photo parsing, the homepage feed, gear visibility, the commerce, hidden-section and legacy redirects, SEO helpers and so on. There are no component or route tests.

## CI and deploys

One workflow, `.github/workflows/oxygen-deployment-1000060975.yml`, runs on every push to every branch:

1. **check** (shown as "Lint and typecheck"): `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`.
2. **deploy** (needs check): `npx shopify hydrogen deploy --assets-dir dist/client --worker-dir dist/server` with an auth bypass token valid for 12 hours, then prints the preview URL and the token (base64) to the log.

So a failing lint, typecheck or test blocks the deploy. A push to `main` deploys production; a push to any other branch makes a private Oxygen preview of that branch.

## Opening a private branch preview

Oxygen previews are private: without a bypass token Oxygen answers 302 to the Shopify login. The deploy job prints the preview URL and a bypass token into the Actions log. The token is base64 encoded there, because the runner masks the raw value as `***`.

```bash
run=$(gh run list --branch <branch> --limit 1 --json databaseId --jq '.[0].databaseId')
gh run watch "$run" --exit-status
log=$(gh run view "$run" --log)
url=$(echo "$log" | grep -oE 'Preview URL: https://[^ ]+' | awk '{print $3}')
token=$(echo "$log" | grep -oE 'Bypass token \(base64\): [A-Za-z0-9+/=]+' | awk '{print $4}' | base64 -d)
curl -sI -H "oxygen-auth-bypass-token: $token" "$url/"
```

Send the `oxygen-auth-bypass-token` header on every request (in a browser, use a header extension). The token expires 12 hours after the deploy. For a new one, push again or rerun the workflow (`gh run rerun <run-id>`) and read the new log: each deploy has its own URL.

## Where the content comes from

Content lives as Markdown files in the editor repo and is pushed to the Shopify store as metaobjects and metafields. Photos go to Shopify Files. The storefront reads them at request time through the Storefront API, so publishing content does not need a storefront deploy; deploys are only for code changes.

```mermaid
flowchart TD
  A["Photo files<br/>(editor: media/inbox)"] -->|"npm run prepare-images<br/>converts to .webp"| B["media/ready/*.webp"]
  B -->|"npm run uploader<br/>localhost:4321: assign photos"| C["Markdown in content/<br/>(photos, plants, gear, posts)"]
  C -->|"edit Markdown,<br/>or gallery edit mode"| C
  C -->|"npm run push<br/>(or Preview in the gallery)"| D["Preview: lists changes,<br/>writes nothing"]
  D -->|"npm run push -- --apply<br/>(or Apply in the gallery)"| E["Shopify store<br/>.webp uploaded to Shopify Files,<br/>metaobjects + product metafields written"]
  E -->|"Storefront API,<br/>at request time"| F["This storefront<br/>(running on Oxygen)"]
  G["Code change pushed to GitHub"] -->|"CI: lint, typecheck, test,<br/>then shopify hydrogen deploy"| F
```

Notes on the diagram, checked against the editor's code:

- The uploader does not upload anything to Shopify. `prepare-images` turns the files in `media/inbox` into `.webp` in `media/ready`; the uploader assigns those to content and writes the Markdown. The `.webp` file goes to Shopify Files during `push --apply`.
- Push is a preview unless you pass `--apply`. The gallery's push buttons call the same preview/apply code.
- See the editor's README for its commands, content format and metaobject definitions.

What the storefront reads:

| Shopify data | Where it is read |
| --- | --- |
| `post` metaobjects (`title`, `section`, `date`, `excerpt`, `tags`, `sort_key`, `draft`, `hero_photo`, blocks) | `app/lib/posts.ts`: photo journal, plant blog, landing pages, homepage feed |
| `photo` metaobjects (image file, alt, date, exposure, gear references) | `app/lib/photographyPageUtils.ts`: photo gallery, gear pages, plant carousels, posts |
| Gear metaobjects: `camerabody`, `lens`, `filmstock`, `filmformat` | `app/lib/gear.ts`: film and gear pages, homepage feed |
| `plant_journal_entry` metaobjects | plant pages (through the product's `plant.journal_entries`), homepage feed |
| Products, with `plant.*` metafields (`carousel`, `journal_entries`, `acquisition`, `measurement`, `watering-frequency`, `llifle-database-link`) and `seo.meta-description` | `app/routes/plants.$handle.tsx` |
| Collections (including the `favorites` collection) | `/plants`, `/plants/collections` |
| Menus | header and footer (`HEADER_QUERY`/`FOOTER_QUERY` in `app/lib/fragments.ts`) |

Storefront can't sort metaobjects by a field, so the post, photo and gear lists load every item (250 per page) and sort in code.

## Route map

Routes are flat files in `app/routes/` (`@react-router/fs-routes`).

| URL | File | Reads |
| --- | --- | --- |
| `/` | `_index.tsx` | Homepage feed: posts, plant journal entries, gear |
| `/plants` | `plants._index.tsx` | Collections, the `favorites` collection, plant posts |
| `/plants/<handle>` | `plants.$handle.tsx` | A product + `plant.*` metafields; journal entries are deferred |
| `/plants/collections`, `/plants/collections/<handle>` | `plants.collections.*` | Collections and their products |
| `/plants/blog/<slug>` | `plants.blog.$slug.tsx` | A `post` with `section: plants` |
| `/photography` | `photography._index.tsx` | Photos and photography posts |
| `/photography/photos` | `photography.photos._index.tsx` | All `photo` metaobjects, with a filter bar |
| `/photography/film-and-gear` | `photography.film-and-gear._index.tsx` | All gear, blank gear left out |
| `/photography/film-and-gear/<handle>` | `photography.film-and-gear.$handle.tsx` | One gear entry and its photos |
| `/photography/journal` | `photography.journal._index.tsx` | Photography posts |
| `/photography/journal/<slug>` | `photography.journal.$slug.tsx` | A `post` with `section: photography` |
| `/about` | `about.tsx` | Static |
| `/robots.txt` | `public/robots.txt` (see below) | |
| `/sitemap.xml`, `/sitemap/<type>/<page>.xml` | `[sitemap.xml].tsx`, `sitemap.$type.$page[.xml].tsx` | Shopify's sitemap index |
| anything else | `$.tsx` | 404. Keep this file: middleware only runs when some route matches. |

Behaviors worth remembering:

- **Drafts 404.** A post with `draft: true` is pushed with DRAFT status, so the Storefront API never returns it; `posts.ts` also checks the `draft` field. A post requested under the other section's URL also 404s (`app/lib/postRoute.ts`).
- **Blank gear is hidden.** Gear with no `main_photo` and no photo that references it is left out of the gear list, the homepage feed and the sitemap, and its page 404s (`app/lib/gearVisibility.ts`).
- **Old journal URLs redirect.** `/photography/<yyyymmdd>` URLs 301 to the new journal slugs (`app/lib/legacyRedirects.ts`).
- **Shop routes are parked.** The `products`, `cart`, `account`, `search` and `collections/all` route files still exist, but the commerce redirect catches their URLs first while commerce is off. Classic Hydrogen's `policies/*`, `blogs/*` and `pages/<handle>` routes are still reachable but not linked from the menu.
- `/api/cart`, the Storefront API proxy, cart permalinks, `/discount/<code>` and `/account/login|authorize|refresh|logout` have no route files: Hydrogen's `handleShopifyRoutes` answers them in the root middleware.

### robots.txt blocks crawlers on purpose

`public/robots.txt` is `User-agent: *` / `Disallow: /` while the site is under construction. That static file is what the live site serves. There is also a generated `[robots.txt].tsx` route with Shopify's standard rules and a sitemap link; it is not what production serves today. When the site is ready to be indexed, decide which one should stay: removing `public/robots.txt` should let the route answer, but check on a branch preview first.

## Site switches

Both live in `app/lib/features.ts` and act in the root middleware (`app/root.tsx`) before any Shopify client is created.

- **`COMMERCE_ENABLED = false`**: the shop is off. `getCommerceRedirect` (`app/lib/commerce-redirects.ts`) sends `/products/<handle>` to `/plants/<handle>` with a 301, and `/cart`, `/account*`, `/search`, `/collections/all` and `/discount/<code>` to `/` with a 302. The header hides the cart and search. No commerce code was deleted, so it may come back to sell photo prints: set the flag to `true`.
- **`HIDDEN_SECTIONS = ['trails', 'web-dev', 'curios']`**: sections with no content yet. Their URLs 302 to `/` and their header links are hidden. Remove an entry to bring the section back.

Order in the middleware: commerce redirect, legacy journal redirect, hidden-section redirect, then the Shopify clients and `handleShopifyRoutes`.

## Project layout

```
server.ts                  Oxygen worker entry: puts the Oxygen bindings in the router context
app/root.tsx               Root layout, loader (menus) and the middleware described above
app/entry.server.tsx       SSR and the Content-Security-Policy
app/routes/                Flat-file routes
app/components/            Feature components (plants, photography, posts, feed, header, footer)
app/components/ui/         shadcn/ui primitives
app/components/react-grid-gallery/   Vendored react-grid-gallery
app/lib/                   Data loading and pure helpers (posts, gear, photos, feed, redirects, SEO)
app/lib/hydrogen-classic/  Helpers removed in Hydrogen 2026.10, vendored from 2026.4.9 (don't refactor)
app/graphql/customer-account/   Customer Account API documents
app/styles/                Tailwind v4 CSS (tailwind.css, reset.css, app.css)
public/                    Static files (robots.txt)
.github/workflows/         The CI and Oxygen deploy workflow
```

## Conventions

The full notes are in [CLAUDE.md](CLAUDE.md). The ones that bite most often:

- Import router hooks and components from `react-router`, never `@remix-run/react` or `react-router-dom`.
- Loaders get the Storefront client with `context.get(storefrontClientContext)`, not `context.storefront`.
- Write queries with `gql()` from `@shopify/hydrogen` and pass fragments as the second argument; never interpolate with `${}`. Name result types with `StorefrontApi.ResultOf<typeof QUERY>`.
- The Storefront client caches nothing unless you pass `cache` (`CacheDefault()`, `Cache.long()` or `Cache.short()`).
- `Image`, `Money`, `getSeoMeta`, pagination and sitemap helpers come from `app/lib/hydrogen-classic/`, `app/components/Money.tsx` and `app/lib/sitemap.ts`, not from `@shopify/hydrogen`.
- A new image, media or script origin has to be added to the CSP in `app/entry.server.tsx`.
- The root loader skips revalidation on GET navigations (`shouldRevalidate`), so header, footer and cart data can be stale.
- Stylesheets are linked in the root `Layout`, not through `links()`, to avoid an HMR bug.

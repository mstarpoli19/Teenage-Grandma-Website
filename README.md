# Teenage Grandma Storefront

Single-page storefront with path routing, product catalog JSON, cart persistence, and mock checkout.

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start dev server:
   ```bash
   npm start
   ```
3. Open:
   `http://localhost:3000`

## Build / validation

```bash
npm run build
```

## Product + image workflow

1. Drop product photos into folders like:
   - `/public/products/<slug>/01.jpg`
   - `/public/products/<slug>/02.png`
2. Run:
   ```bash
   npm run gen:products
   ```
3. Edit product metadata in:
   - `src/data/products.json`
4. Done.

The generator will:
- Add stub entries for new product folders.
- Update each product `images[]` from files found in that folder (sorted order).

## One-folder drop workflow (recommended)

Use `content-drop/` if you want to only drop files and let scripts arrange them:

- `content-drop/theme/`: hero/lookbook vibe images
- `content-drop/backgrounds/`: optional site background photos
- `content-drop/products/<slug>/`: product images per item

Then run:

```bash
npm run sync:drop
```

This command copies images into `public/`, updates `src/data/auto-assets.json`, and runs `npm run gen:products`.

Text still lives in:
- `src/data/store-config.js` for brand/page copy
- `src/data/products.json` for product names, prices, descriptions, sizes, colors

## Routes

- `/`
- `/shop`
- `/product/:slug`
- `/cart`
- `/checkout`
- `/checkout/confirm`
- `/about`
- `/lookbook`
- `/size-guide`
- `/shipping-returns`
- `/contact`
- `/policies/privacy`
- `/policies/terms`
- Custom 404 view for unknown routes

## Data + scripts

- `src/data/products.json`: catalog source of truth
- `src/data/store-config.js`: brand text and page media references
- `scripts/generate-products.mjs`: product image sync helper
- `scripts/build-check.mjs`: build-time sanity checks

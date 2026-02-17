# Drop Zone

Put files here, then run:

```bash
npm run sync:drop
```

Folders:
- `content-drop/theme/`: hero + lookbook vibe photos
- `content-drop/backgrounds/`: optional site background photos
- `content-drop/products/<slug>/`: product images per product slug

The sync command will:
- Copy `theme` photos to `public/brand/theme/`
- Copy `backgrounds` photos to `public/brand/backgrounds/`
- Copy product photos into `public/products/<slug>/`
- Auto-generate `src/data/auto-assets.json`
- Run `npm run gen:products` to refresh product `images[]`

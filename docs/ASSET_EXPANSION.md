# First-person asset expansion

This pass adds 43 source images to the original 16: 59 PNG files and 60 manifest entries (concrete serves both walls and floors). Loose items use ten shared category silhouettes, as requested; no 64-item unique sprite batch was made.

## Added art

| Group | PNG names in assets/first-person |
|---|---|
| Furniture (11) | cabinet, dresser, filing_cabinet, table, chair, couch, sink, counter, stove, toilet, shower |
| Materials (12) | steel, shutter, carpet, grating, dirt, mud, sand, grass, water, planks, lane_paint, hazard |
| Terrain (8) | brush, tree, fence, barricade, rubble, pipework, window, stairs |
| Doors (2) | security, reinforced |
| Shared loot (10) | item_scrap, item_medical, item_food, item_drink, item_clothing, item_tool, item_weapon, item_container, item_fuel, item_key_item |

All existing source art is retained. Exact item names, statistics, interactions, ASCII glyphs, and legacy atlas behavior remain independent of the shared first-person silhouettes.

## Format and integration

Source PNGs retain their generated resolution and alpha, typically 1024–1536 pixels, with some taller doors. The loader alpha-trims cutouts and creates aspect-preserving working canvases with a 256-pixel maximum dimension (384 for the existing humans). Dimensions and bottom-center anchors are in cell units. Shared loot uses contain fitting so a wide knife and tall bottle retain their proportions. Sources, prompts, and provenance are recorded in asset-production-queue.json.

FirstPersonAssets.js merges FirstPersonExpansion.js into separate walls, floors, doors, props, characters, decals, and items categories. All current furniture types and visible ZoneTiles have art mappings; all current catalog items resolve to a shared loot category. Missing art still falls back to glyphs. Fences and windows use world-aligned planes; other terrain and furniture use billboards. The loader limits concurrent decoding to four images and reports progress during startup.

## Review

Run python scripts/serve.py, then open http://127.0.0.1:8001/?visual-slice. The Furniture to review selector covers the new furniture in the generated Corner Store Block. Place review loot puts one real catalog item in the clear cell ahead; changing categories replaces the previous review item. Downstairs bunks followed by Review terrain finds the fence. Closer/Farther and Day/night are available for scale and lighting inspection.

Open http://127.0.0.1:8001/tests/asset-gallery.html for the entire catalog over a checkerboard with category and lighting controls. The regression page is http://127.0.0.1:8001/tests/first-person-assets.html.

## Changed files

- assets/first-person/: the 43 PNGs listed above.
- src/content/FirstPersonAssets.js and new FirstPersonExpansion.js: metadata and shared item classification.
- src/core/FirstPersonAssetManager.js, FirstPersonRenderer.js, Game.js: bounded loading, progress, loot fitting, terrain planes, door variants.
- src/world/gen/ZoneTiles.js and ZoneCanvas.js: presentation mappings and door material IDs.
- src/dev/VisualSlice.js: expanded generated furniture dressing and review controls.
- tests/first-person-assets.js: catalog coverage and existing projection/alpha regression checks.
- tests/asset-gallery.html and asset-gallery.js: lighting/transparency gallery.
- index.html and sw.js: version 71 and new asset/module cache entries.
- README.md, ARCHITECTURE.md, VISUAL_SLICE.md, and docs/: expansion documentation, prompts, and review captures.

## Before larger production

Create optimized shipping derivatives while retaining these full-resolution sources: startup still downloads the source PNGs. Author separate fence corner/end pieces to remove doubled posts at repeated joins. Agree on directional variants for large furniture and stairs, damaged-state art, and a small decal set before expanding those families. The shared knife, can, and clothing silhouettes intentionally identify categories rather than exact items. Their existing text labels supply the precise identity.

## Validation

All 11 browser regression checks passed with 60/60 manifest entries loaded. JavaScript syntax checks passed for all 11 changed/new modules. The generated storefront contains 16 rooms with zero reported leaks. Reviewed furniture cameras, shared loot floor contact, fence transparency, day/night lighting, and both ASCII and legacy atlas fallback views. The final game launch reported zero asset failures and no console warnings/errors.

The full source catalog is 112.7 MiB; optimized shipping derivatives remain the main deployment improvement before further expansion.

![Interior and shared loot](asset-expansion/interior-loot.png)
![Downstairs fence](asset-expansion/fence.png)
![Shared loot gallery](asset-expansion/shared-loot.png)

# First visual slice: Downstairs / Supply Exchange

This is an art-direction review slice, not a complete game asset set. The direction
is illustrated pixel art: muted cement and dirty cream, institutional green paint,
oxide red brick and rust, heavy silhouettes, old wood and failing equipment. Small
CRT/glass accents carry the cyberpunk color. The material treatment deliberately
avoids glossy metal, saturated neon everywhere, or clean futuristic architecture.

## Run and review

From the repository root, run `python scripts/serve.py`. Open
`http://localhost:8001/?visual-slice`. The server binds to loopback and disables HTTP
caching. Open `http://localhost:8001/` for the normal game without review controls.

The review route uses seed **73021**, the real Downstairs hub, and the existing
`corner_block` generator. Only in this route, the corner-store profile is dressed
as Supply Exchange rooms using the six new props and reliable room lights. These
are real world objects with their existing actions. Generated rooms pass their
room-boundary audit: 16 rooms, zero leaks on the tested block.

1. **Downstairs bunks**, **Workshop**, and **Food cage** inspect the hub materials.
2. **Street / storefront** places the camera outside a generated glass shop door.
3. **Enter storefront** opens that door using the normal door action and places
   the camera inside, looking back toward the street. Turn with A/D to explore.
4. **Terminal** and **Review [prop]** find clear approaches to generated furniture.
5. **metal door**, **wood door**, and **Door open / close** inspect door states.
6. **Closer / Farther** move the review camera without an AI turn. Use these to
   compare silhouettes at multiple distances. **Hostile / Civilian** spawn the
   existing placeholder NPC types two clear cells ahead; they keep their normal AI.
7. **Day / night**, **Art / glyphs**, **Map / first person**, and **ASCII / atlas**
   compare lighting and fallback presentation. **Hide review tools** collapses the
   panel for screenshots; it can be reopened.

Review buttons teleport, unlock selected doors, or reset the clock as labeled. Use
a normal launch to judge actual travel costs and encounter pacing. Normal movement,
combat, survival, crafting, interaction, FoV, and zone persistence are unchanged.

## Asset contract

Each source is a separate PNG in `assets/first-person/`. AI-generated source art was
created with OpenAI's image generation tool for this slice. Sources remain larger
than the requested working sizes so the direction can be retouched without rebuilding
from a 32px atlas. There are **16 files / 17 metadata entries**: concrete is reused
as a floor and ceiling material in addition to a wall.

| Files | Source pixels | Working image | Treatment |
| --- | --- | --- | --- |
| `concrete.png`, `brick.png`, `interior.png` | 1254×1254 each | 256×256 | Opaque wall materials |
| `asphalt.png`, `tile.png` | 1254×1254 each | 256×256 | Opaque floors; tile has four grout intervals per cell |
| `metal.png`, `wood.png`, `glass.png` | 887×1774 each | Long edge 256 | Trimmed architectural door panels |
| `shelf.png` | 1235×1274 | Long edge 256 | RGBA prop |
| `locker.png`, `terminal.png` | 1024×1536 each | Long edge 256 | RGBA props |
| `crate.png` | 1254×1254 | Long edge 256 | RGBA prop |
| `workbench.png`, `bed.png` | 1536×1024 each | Long edge 256 | RGBA props |
| `hostile.png`, `civilian.png` | 1024×1536 each | Long edge 384 | RGBA human billboards |

`src/content/FirstPersonAssets.js` is the authoritative manifest. Categories are
`walls`, `floors`, `props`, `characters`, `doors`, and `decals` (reserved, empty).
`src` points to the source; `resolution` sets the maximum working edge. Cutouts
use `trim: true`: alpha values of at least 32 determine the bounding rectangle,
then the image is resized proportionally. Alpha inside that rectangle is retained.
Lighting composites on an isolated canvas with `source-atop`, preserving alpha.

`height` and `width` are independent world-cell dimensions, measured after trim.
One cell is floor-to-ceiling height; the camera eye is at 0.5. `anchor: [0.5, 1]`
is the bottom-center ground contact. These calibrated display rectangles allow
wide props and tall humans without square-atlas padding or stretched source canvases.

| Asset | Height × width in cells |
| --- | --- |
| All three doors | 0.94 × 0.52 |
| Shelf | 0.78 × 0.64 |
| Locker | 0.82 × 0.30 |
| Crate | 0.34 × 0.36 |
| Workbench | 0.44 × 0.72 |
| Terminal | 0.68 × 0.30 |
| Bed | 0.32 × 0.48 |
| Hostile | 0.80 × 0.39 |
| Civilian | 0.78 × 0.28 |

Walls use perspective-correct vertical strips; floors and ceilings use inverse
projection per scanline. Floor UVs remain aligned to world axes when turning and
mirror across alternate cells to avoid hard source-edge joins. Shared corner light
samples soften per-cell brightness bands. The display uses a 0.65 light response
exponent and a small minimum brightness; simulation light values remain unchanged.
The lit-image cache is bounded to 192 entries. No normal maps or emissive pass exist.

Door panels sit in concrete jambs at the center of their grid cell and swing into
an open plane. Their size comes from the manifest. Closed glass remains visually
opaque because its existing gameplay definition blocks sight. Damaged/barricaded
objects and content outside the slice retain the existing fallback presentation.

## Verified

Open `http://localhost:8001/tests/first-person-assets.html`: **9/9 checks pass**.
The page tests real browser canvases and source assets: load completeness, resolution
budgets, non-square humans, unchanged cutout alpha under colored lighting, missing
asset fallback, floor anchoring at 1/2/5 cells, shared corner lighting, near-clipped
wall projection, four door orientations in both states, and bounded caching.

Manual browser checks covered all three door materials, opened glass portals,
near/far locker scale, shelf, crate, workbench, terminal, bed, both human sprites,
day/night street lighting, first-person glyph fallback, top-down ASCII and atlas
modes. An opened shop door remained open after entering Downstairs and returning.
The final review browser reported no errors or warnings. All changed JavaScript
passed module syntax checks; `git diff --check` passed.

## Before producing the rest of the art

- Approve the palette, silhouette scale, and amount of visible pixel clustering.
  Brick/asphalt are somewhat more detailed than the quieter plaster/concrete.
- Make two or three low-contrast wall variants before expanding location themes.
  Repeated plaster damage is recognizable; mirrored floor repeats can form symmetry.
  Author genuinely tileable production textures and a small decal layer for unique
  stains/signage once this direction is approved.
- Establish front/side/back views for people and bulky props. The current bed and
  workbench are camera-facing billboards; their silhouette cannot describe every
  approach angle. Door open direction is presentation-only and has no swing collision.
- Decide whether the small CRT should get a separate emission mask. It currently
  receives the same light as the housing, so it does not glow independently at night.
  Colored-light boundaries still inherit the world's per-cell tint choice.
- Export optimized runtime files after art approval. Original PNGs total about
  **32 MB** and are currently downloaded before play, then reduced in memory.
  Keep these masters, but ship compact 256/384px derivatives with explicit mip levels
  and measure loading/memory on mobile. No mobile performance claim is made here.
- The existing hub's large rooms read as sparse warehouses at this scale. Review
  denser environmental dressing and room proportions separately; this slice has
  not changed gameplay layouts. Loose loot, fences, stairs, and unmade furniture
  intentionally still use glyphs. Do not order a full game set from this slice alone.

## File inventory

Created:

- `assets/first-person/`: the 16 PNG files listed above.
- `src/content/FirstPersonAssets.js`: material and billboard manifest.
- `src/core/FirstPersonAssetManager.js`: loading, trimming, lighting, surface shading.
- `src/dev/VisualSlice.js`: opt-in seed, generated room dressing, camera/review tools.
- `scripts/serve.py`: cache-free loopback development server.
- `tests/first-person-assets.html`, `tests/first-person-assets.js`: browser regression page.
- `VISUAL_SLICE.md`: specification and review notes.
- `docs/visual-slice/{street,interior,terminal,hostile,fallback}.png`: browser captures.

Changed:

- `src/core/FirstPersonRenderer.js`: textures, floor/ceiling projection, door planes,
  alpha billboards, floor light interpolation, material selection, art fallback toggle.
- `src/core/Game.js`: loads independent art and permits the opt-in review seed.
- `src/main.js`: conditionally imports the review tools from the URL flag.
- `src/world/gen/ZoneTiles.js`: presentation-only wall/floor material tags.
- `src/world/gen/ZoneCanvas.js`: retains presentation floor/environment on objects.
- `index.html`, `sw.js`: entry/cache version and first-person asset precache.
- `README.md`, `ARCHITECTURE.md`, `CLAUDE.md`: entry point, pipeline, verification docs.

The legacy `SpriteManager`, furniture actions, normal `SiteCatalog` and
`StorefrontCatalog` definitions were read but not modified.

## Captured review views

![Street and glass door](docs/visual-slice/street.png)
![Locker and crate interior](docs/visual-slice/interior.png)
![Hostile silhouette](docs/visual-slice/hostile.png)
![Terminal](docs/visual-slice/terminal.png)
![Same terminal camera with art disabled](docs/visual-slice/fallback.png)

## Asset expansion

The follow-up pass adds 43 assets, including ten shared loot categories. See [the expansion record](docs/ASSET_EXPANSION.md) for its inventory, implementation, and review controls.

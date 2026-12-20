# Fractured City: Night Run

A browser-based turn-based survival roguelike set in a fractured cyberpunk world that is still running on fumes. The current design pivot is toward **occupation-driven starts**, dense isolated-but-connected zones, readable pixel art, and objectives that come from backgrounds, factions, and local situations.

The target mix is:
- **Caves of Qud**: deep character building, strange abilities, rich world texture
- **Cataclysm: DDA**: grounded survival, item depth, crafting, anatomy, and tactical consequence
- **Streets of Rogue**: compact local situations, NPC roles, faction hooks, and background-specific motives

Zones are not rigid stages. The player can travel freely between zones and use the overworld, but each zone should feel like a real place: a hideout, market corner, clinic, mall, school, gas station, alley network, construction site, or faction-controlled facility.

## Current Direction

Night Run uses an animated top-down map. The current focus is exploration,
crafting and combat, followed by world generation. The existing district
and Downstairs remain available. Older roadmap documents are historical.

Where things stand:

- The old quest chain, delivery errands, Known Places, and NPC roster were
  removed; combat, anatomy, crafting, inventory, survival, lighting, and zone
  generation remain. Two placeholder NPC types exist for testing (`F9` spawns
  a hostile, `Shift+F9` a bystander).
- Some overworld zones are **sites**: multi-floor building interiors you drop
  into and explore, joined by a stairwell and left through the
  entrance.
- **Places persist.** Every zone you visit stays as you left it: looted
  cabinets stay empty, opened doors stay open, dropped items stay put.
- **Downstairs is home.** You can always go back. It has a Crew Stash for
  banking your haul and bunks you can rest or sleep on to pass time.
- **You travel on a district map.** `Tab` shows the places you can reach from
  where you stand, what each route costs in time, hunger, thirst, and risk,
  and takes you there. Night makes every route worse. Two routes start locked.
- **Streets are places.** A block is a street under the sky with storefronts
  you walk into, each with its own interior, and alleys with back doors. The
  two streets out of Downstairs are walked end to end; other routes drop you
  into a short stretch of street only when a trip goes wrong.
- **Daylight comes in.** Shop interiors are lit from the street by day and
  dark by night. Rooms have things on the floor, not just in cupboards.

## Implemented Systems

- Turn-based gameplay with action costs and NPC energy processing
- Anatomy-based combat with blood, wounds, organs, pain, shock, and no real HP bar
- Movement modes: walk, run, crouch, prone
- Sound propagation and NPC detection
- Field of view, explored tiles, lighting, day/night cycle
- Hunger, thirst, food spoilage, liquid spillage, contamination
- Deep inventory with weight, volume, nested containers, pockets, equipment, carried items
- Item actions, opening containers, consumption, tool usage
- Crafting and disassembly with component properties, quality, intermediates, and tier gates
- Character creation with backgrounds, traits, stats, talents, stances, and abilities
- Overworld zone grid
- Zone-mode generation through templates/fragments
- Interior sites: multi-floor buildings with corridors, rooms, doors, stairwells,
  and baked emergency lighting
- Street blocks from the same generator: streets under the sky, storefront rooms
  with their own interiors, alleys, exits at both ends
- Route slices: a screen of street between places, walked end to end on the
  streets near the hub or when a trip goes loud
- Daylight through doors, floor loot per room, a facade per block
- Zone persistence: visited zones keep their state for the whole run
- District travel graph with timed, risky routes and a travel screen
- Hub with a player-owned stash and bunks (rest an hour, or sleep until dawn or
  dusk with the cost shown up front)
- Auto-explore (`O`) toward unexplored ground
- Generated pixel art with directional movement, idle poses and combat effects

## Controls

- `WASD` / Arrow Keys: move
- `Space`: wait
- `G`: pick up item
- `E`: interact with nearby object/NPC (use a direction or Space for your tile). On a bunk this offers Rest and Sleep; on the Crew Stash, Search moves items in and out.
- `M`: cycle movement mode
- `T`: cycle combat stance
- `Q`: talent and ability panel
- `O`: auto-explore
- `F9` / `Shift+F9`: debug spawn a hostile / bystander ahead
- `B`: combat detail overlay
- `Tab`: travel screen (routes from where you are; also opens when you walk off a block's edge or step out of a building)
- `F8`: region tile map (debug)
- `I`: inventory
- `C`: character sheet
- `V`: workshop
- `X`: inspect mode (starts on your tile)
- `F`: debug explore mode, freezes hunger/thirst
- `<` / `>`: stairs/manholes/ladders
- `?`: help
- `Esc`: close modal/cancel mode/cancel auto-explore

## Local Development

Open `index.html` directly, or run a local server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

For cache problems during local testing, use `dev-reset.html` or hard-refresh. The service worker is disabled for localhost.

## Architecture Map

### Core
- `src/core/Game.js` - main game state, turn processing, zone transitions and the zone cache, hub entry, bulk time passing, auto-explore
- `src/core/InputHandler.js` - keyboard mapping
- `src/core/Renderer.js` - canvas tile renderer
- `src/core/PixelArt.js` - cached procedural artwork and motion

### World
- `src/world/World.js` - chunk manager, entities/items/objects, zone mode
- `src/world/OverworldMap.js` - overworld zone grid
- `src/world/gen/ZoneGenerator.js` - current zone generation entrypoint
- `src/world/gen/InteriorGenerator.js` - multi-floor interior sites, street blocks, route slices
- `src/world/gen/ZoneCanvas.js` - zone drawing helper (tiles, doors, furniture, NPC spawns)
- `src/world/Chunk.js` - older procedural chunk generation, still present but no longer the main design direction

### Systems
- `src/systems/CharacterCreationSystem.js` - backgrounds/traits/stat setup
- `src/content/TalentCatalog.js` - talent trees, nodes, effects
- `src/content/NpcCatalog.js` - NPC templates (placeholders until the new roster)
- `src/content/SiteCatalog.js` - interior site profiles (floors, layouts, lighting)
- `src/content/DistrictCatalog.js` - the travel graph: places, routes, locks
- `src/content/StorefrontCatalog.js` - storefront room presets for street blocks
- `src/systems/AbilitySystem.js` - talent-gated abilities and effects
- `src/systems/CombatSystem.js` - anatomy combat resolution
- `src/systems/CraftingSystem.js` - crafting/disassembly
- `src/systems/FoVSystem.js` - visible/explored tiles
- `src/systems/SoundSystem.js` - sound events and detection
- `src/systems/TimeSystem.js` / `LightingSystem.js` - time and light

### UI
- `src/ui/UIManager.js` - panels, modals, chargen
- `src/ui/CraftingUI.js` - workshop
- `src/ui/DisassembleModal.js` - disassembly
- `src/ui/WorldObjectModal.js` - world object/furniture interactions
- `src/ui/MobileControls.js` - touch controls

## Current Design Rules

- Build zones as dense scenario containers, not endless noise.
- Alive zones should feel inhabited; abandoned zones should feel abandoned.
- Backgrounds are evolving into occupations with motives, starting situations, social hooks, and skill bias.
- Skills/abilities should unlock new actions, not just small stat bumps.
- Extend the generated artwork in `src/core/PixelArt.js` for new visual categories.

## Next steps

Improve mobile interaction, then refine exploration, crafting and combat before revisiting world generation. Hub expansion and quests are deferred.

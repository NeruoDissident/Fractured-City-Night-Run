import { NPC } from '../entities/NPC.js';
import { SITE_PROFILES } from '../content/SiteCatalog.js';
import { FIRST_PERSON_ASSETS, FIRST_PERSON_ASSET_COUNT, firstPersonItemId } from '../content/FirstPersonAssets.js';

/** Opt-in review fixture. Uses real generated worlds and normal object interactions.
 * Only loaded by ?visual-slice; camera stops and time controls are explicitly debug tools.
 */
export function installVisualSlice(game) {
    game.visualSliceSeed = 73021;
    // Review-only dressing through the existing block generator, not a new layout.
    const original = SITE_PROFILES.urban_corner_store;
    SITE_PROFILES.urban_corner_store = { ...original, levels: original.levels.map(level => ({ ...level,
        lockChance: 0, roomLightChance: 1, lightIntensity: 0.85,
        roomTypes: [
            { type: 'commercial_store', label: 'Supply Exchange', floor: 'storeFloor', doorType: 'glass', weight: 1,
                furniture: ['shelf', 'locker', 'crate', 'terminal', 'workbench', 'bed', 'cabinet', 'dresser',
                    'filing_cabinet', 'table', 'chair', 'couch', 'sink', 'counter', 'stove', 'toilet', 'shower'], lightColor: '#d8cfad' }
        ]
    })) };
    const panel = document.createElement('div');
    panel.id = 'visual-slice';
    panel.style.cssText = 'position:fixed;left:8px;top:40px;z-index:10000;max-width:760px;padding:8px;background:#171915ed;border:1px solid #77715f;color:#d9d2bd;font:12px monospace;display:flex;flex-wrap:wrap;gap:5px';
    const title = document.createElement('span');
    title.textContent = 'VISUAL SLICE / seed 73021'; title.style.cssText = 'width:100%;letter-spacing:2px'; panel.append(title);
    const status = document.createElement('output'); status.id = 'slice-status'; status.style.width = '100%';
    let selectedDoor = null;
    const refresh = () => {
        game.updateFoV(); game.render();
        status.textContent = `${game.world.siteName || 'Downstairs'} · ${game.player.x},${game.player.y} ${game.player.facing} · assets ${game.fpRenderer.assets.assets.size}/${FIRST_PERSON_ASSET_COUNT} · failures ${game.fpRenderer.assets.failures.length} · room leaks ${JSON.stringify(game.world.siteAudit || [])}`;
    };
    const start = () => {
        if (!game.player) document.getElementById('cg-play-now').click();
    };
    const camera = (x, y, facing) => {
        game.viewMode = 'first_person';
        Object.assign(game.player, { x, y, z: 0, facing }); refresh();
    };
    const button = (label, action) => {
        const b = document.createElement('button'); b.textContent = label;
        b.style.cssText = 'background:#292d27;color:#e4ddc8;border:1px solid #77715f;padding:5px 7px;cursor:pointer';
        b.onclick = () => { try { start(); action(); b.blur(); } catch (error) { status.textContent = error.stack; console.error(error); } };
        panel.append(b);
    };
    const lookAt = (object, distance = 2, exterior = null) => {
        for (const [dx, dy, facing] of [[0, 1, 'north'], [0, -1, 'south'], [1, 0, 'west'], [-1, 0, 'east']]) {
            let clear = true;
            for (let i = 1; i <= distance; i++) if (game.world.getTile(object.x + dx * i, object.y + dy * i, 0).blocked) clear = false;
            const tile = game.world.getTile(object.x + dx * distance, object.y + dy * distance, 0);
            if (clear && (exterior === null || tile.isExterior === exterior)) { camera(object.x + dx * distance, object.y + dy * distance, facing); return true; }
        }
        return false;
    };
    button('Downstairs bunks', () => { game.enterNode('hub'); selectedDoor = null; camera(57, 19, 'north'); });
    button('Workshop', () => { game.enterNode('hub'); selectedDoor = null; camera(62, 59, 'north'); });
    button('Food cage', () => { game.enterNode('hub'); selectedDoor = null; camera(25, 57, 'east'); });
    button('Street / storefront', () => {
        game.enterNode('corner_block');
        const doors = game.world.worldObjects.filter(o => o.type === 'door' && o.material === 'glass');
        for (const door of doors) if (lookAt(door, 2, true)) { selectedDoor = door; return; }
        throw new Error('No street-facing glass door found');
    });
    button('Enter storefront', () => {
        if (!selectedDoor) throw new Error('Choose Street / storefront first');
        selectedDoor.state.locked = false;
        game.worldObjectSystem.openDoor(selectedDoor, game.player);
        if (!lookAt(selectedDoor, 2, false)) lookAt(selectedDoor, 1, false);
    });
    button('Door open / close', () => {
        const door = selectedDoor || game.world.worldObjects.find(o => o.type === 'door' && lookAt(o, 2));
        if (!door) return;
        selectedDoor = door; door.state.locked = false;
        game.worldObjectSystem[door.state.open ? 'closeDoor' : 'openDoor'](door, game.player); refresh();
    });
    button('Interior wall', () => { game.enterNode('marrow'); selectedDoor = null; const door = game.world.worldObjects.find(o => o.type === 'door' && lookAt(o, 2)); selectedDoor = door; refresh(); });
    button('Terminal', () => { game.enterNode('corner_block'); const terminal = game.world.worldObjects.find(o => o.furnitureType === 'terminal' && (lookAt(o, 2) || lookAt(o, 1))); if (!terminal) throw new Error('No terminal camera found'); selectedDoor = null; });
    const furnitureSelect = document.createElement('select'); furnitureSelect.setAttribute('aria-label', 'Furniture to review');
    for (const type of ['cabinet', 'dresser', 'filing_cabinet', 'table', 'chair', 'couch', 'sink', 'counter', 'stove', 'toilet', 'shower', 'locker', 'crate', 'shelf', 'workbench', 'bed']) {
        const option = document.createElement('option'); option.value = type; option.textContent = type.replaceAll('_', ' '); furnitureSelect.append(option);
    }
    panel.append(furnitureSelect);
    button('Review furniture', () => {
        const type = furnitureSelect.value;
        game.enterNode('corner_block'); selectedDoor = null;
        if (!game.world.worldObjects.find(o => o.furnitureType === type && (lookAt(o, 2) || lookAt(o, 1)))) throw new Error(`No ${type} camera found`);
    });
    const lootSelect = document.createElement('select'); lootSelect.setAttribute('aria-label', 'Loot to review');
    for (const type of Object.keys(FIRST_PERSON_ASSETS.items)) {
        const option = document.createElement('option'); option.value = option.textContent = type; lootSelect.append(option);
    }
    panel.append(lootSelect);
    button('Place review loot', () => {
        const p = game.fpRenderer.cellToWorld(1, 0);
        if (game.world.getTile(p.x, p.y, 0).blocked) { status.textContent = 'Choose a clear cell ahead.'; return; }
        const item = Object.values({ ...game.content.components, ...game.content.itemFamilies }).find(item => firstPersonItemId(item) === lootSelect.value);
        if (!item) throw new Error('No matching catalog item');
        game.world.items = game.world.items.filter(item => !item.visualReview);
        game.world.addItem({ ...item, id: `review-${lootSelect.value}`, x: p.x, y: p.y, z: 0, visualReview: true }); refresh();
    });
    button('Review terrain', () => {
        for (let y = 0; y < game.world.zoneHeight; y++) for (let x = 0; x < game.world.zoneWidth; x++) {
            const tile = game.world.getTile(x, y, 0);
            if (tile.fpProp && (lookAt({ x, y }, 2) || lookAt({ x, y }, 1))) return;
        }
        status.textContent = 'No accessible terrain camera in this zone.';
    });
    const galleryLink = document.createElement('a'); galleryLink.href = 'tests/asset-gallery.html'; galleryLink.target = '_blank';
    galleryLink.textContent = 'Full asset gallery'; galleryLink.style.color = '#b7d7b5'; panel.append(galleryLink);
    for (const material of ['metal', 'wood']) button(`${material} door`, () => {
        game.enterNode('hub'); selectedDoor = null;
        selectedDoor = game.world.worldObjects.find(o => o.type === 'door' && o.material === material && lookAt(o, 2, false));
        if (!selectedDoor) throw new Error(`No ${material} door camera found`);
    });
    for (const [label, step] of [['Closer', 1], ['Farther', -1]]) button(label, () => {
        const p = game.fpRenderer.cellToWorld(step, 0);
        if (!game.world.getTile(p.x, p.y, game.player.z).blocked && !game.world.getEntityAt(p.x, p.y, game.player.z)) camera(p.x, p.y, game.player.facing);
    });
    for (const [label, type] of [['Hostile', 'debug_hostile'], ['Civilian', 'debug_neutral']]) button(label, () => {
        const p = game.fpRenderer.cellToWorld(2, 0);
        if (game.world.getTile(p.x, p.y, game.player.z).blocked || game.world.getEntityAt(p.x, p.y, game.player.z)) { status.textContent = 'Step back to leave two clear cells ahead.'; return; }
        const npc = new NPC(game, type, p.x, p.y); npc.z = game.player.z; game.world.addEntity(npc); refresh();
    });
    button('Day / night', () => { game.timeSystem.startHour = game.timeSystem.getHour() < 20 ? 22 : 8; game.timeSystem.totalTurns = 0; refresh(); });
    button('Art / glyphs', () => { game.fpRenderer.artEnabled = !game.fpRenderer.artEnabled; refresh(); });
    button('Map / first person', () => { game.viewMode = game.viewMode === 'first_person' ? 'top_down' : 'first_person'; refresh(); });
    button('ASCII / atlas', () => { game.graphicsMode = game.graphicsMode === 'ascii' ? 'sprites' : 'ascii'; game.renderer.setGraphicsMode(game.graphicsMode); refresh(); });
    const hide = document.createElement('button'); hide.textContent = 'Hide review tools';
    hide.style.cssText = 'background:#292d27;color:#e4ddc8;border:1px solid #77715f;padding:5px 7px;cursor:pointer';
    hide.onclick = () => {
        const collapsed = hide.textContent === 'Hide review tools';
        for (const child of panel.children) if (child !== hide) child.hidden = collapsed;
        hide.textContent = collapsed ? 'Show review tools' : 'Hide review tools';
        hide.blur();
    };
    panel.append(hide);
    panel.append(status); document.body.append(panel);
}

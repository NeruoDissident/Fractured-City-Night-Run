/** First-person presentation only. Dimensions are cell units, independent of the 32px atlas.
 * Sources remain full resolution; the loader builds small mip-ready working canvases.
 * anchor is the ground contact point within the alpha-trimmed image.
 */
import { FIRST_PERSON_EXPANSION } from './FirstPersonExpansion.js';
const texture = id => ({ src: `assets/first-person/${id}.png`, resolution: 256 });
const billboard = (id, height, width) => ({ ...texture(id), height, width, anchor: [0.5, 1], trim: true });
export const FIRST_PERSON_ASSETS = {
    walls: { concrete: texture('concrete'), brick: texture('brick'), interior: texture('interior') },
    floors: { asphalt: texture('asphalt'), tile: texture('tile'), concrete: texture('concrete') },
    doors: { metal: billboard('metal', 0.94, 0.52), wood: billboard('wood', 0.94, 0.52), glass: billboard('glass', 0.94, 0.52) },
    props: {
        cabinet: billboard('cabinet', 0.65, 0.5),
        dresser: billboard('dresser', 0.42, 0.55),
        filing_cabinet: billboard('filing_cabinet', 0.72, 0.3),
        table: billboard('table', 0.36, 0.68),
        chair: billboard('chair', 0.46, 0.28),
        couch: billboard('couch', 0.43, 0.82),
        sink: billboard('sink', 0.43, 0.43),
        counter: billboard('counter', 0.46, 0.76),
        stove: billboard('stove', 0.43, 0.42),
        toilet: billboard('toilet', 0.39, 0.3),
        shower: billboard('shower', 0.91, 0.49),
        shelf: billboard('shelf', 0.78, 0.64), locker: billboard('locker', 0.82, 0.30),
        crate: billboard('crate', 0.34, 0.36), workbench: billboard('workbench', 0.44, 0.72),
        terminal: billboard('terminal', 0.68, 0.30), bed: billboard('bed', 0.32, 0.48)
    },
    characters: {
        debug_hostile: { ...billboard('hostile', 0.80, 0.39), resolution: 384 },
        debug_neutral: { ...billboard('civilian', 0.78, 0.28), resolution: 384 }
    },
    decals: {}
};
for (const [category, entries] of Object.entries(FIRST_PERSON_EXPANSION)) {
    FIRST_PERSON_ASSETS[category] = { ...FIRST_PERSON_ASSETS[category], ...entries };
}
export const FIRST_PERSON_ASSET_COUNT = Object.values(FIRST_PERSON_ASSETS).reduce((n, entries) => n + Object.keys(entries).length, 0);

/** Shared ground-loot silhouettes; exact identities remain in existing item labels. */
export function firstPersonItemId(item) {
    const name = (item.name || '').toLowerCase();
    if (item.medicalEffect || /bandage|antiseptic|painkiller|medkit|electrolyte/.test(name)) return 'medical';
    if (item.type === 'key_item') return 'key_item';
    if (item.type === 'food' || /sealed can|beans|soup|meat/.test(name)) return 'food';
    if (item.type === 'drink' || /sealed bottle|water|soda|juice|canteen/.test(name)) return 'drink';
    if (item.type === 'fuel') return 'fuel';
    if (item.type === 'weapon') return 'weapon';
    if (item.type === 'armor') return 'clothing';
    if (item.type === 'tool') return 'tool';
    if (item.isContainer || item.type === 'container') return 'container';
    return 'scrap';
}

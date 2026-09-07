/** First-person presentation only. Dimensions are cell units, independent of the 32px atlas.
 * Sources remain full resolution; the loader builds small mip-ready working canvases.
 * anchor is the ground contact point within the alpha-trimmed image.
 */
const texture = id => ({ src: `assets/first-person/${id}.png`, resolution: 256 });
const billboard = (id, height, width) => ({ ...texture(id), height, width, anchor: [0.5, 1], trim: true });
export const FIRST_PERSON_ASSETS = {
    walls: { concrete: texture('concrete'), brick: texture('brick'), interior: texture('interior') },
    floors: { asphalt: texture('asphalt'), tile: texture('tile'), concrete: texture('concrete') },
    doors: { metal: billboard('metal', 0.94, 0.52), wood: billboard('wood', 0.94, 0.52), glass: billboard('glass', 0.94, 0.52) },
    props: {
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

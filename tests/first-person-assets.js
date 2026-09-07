import { FirstPersonAssetManager } from '../src/core/FirstPersonAssetManager.js';
import { FirstPersonRenderer } from '../src/core/FirstPersonRenderer.js';

const assets = new FirstPersonAssetManager();
let failures = 0, count = 0;
function check(label, fn) {
    const row = document.createElement('li');
    try { fn(); row.textContent = `PASS — ${label}`; }
    catch (error) { failures++; row.className = 'fail'; row.textContent = `FAIL — ${label}: ${error.message}`; }
    count++; document.querySelector('#checks').append(row);
}
function assert(value, message) { if (!value) throw new Error(message); }
function pixels(canvas) { return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; }
await assets.load();
check('All 17 material entries load from 16 source files', () => {
    assert(assets.assets.size === 17 && assets.failures.length === 0, 'Incomplete asset set');
    assert(new Set([...assets.assets.values()].map(a => a.src)).size === 16, 'Unexpected source count');
});
check('Working images respect resolution budgets and retain non-square silhouettes', () => {
    for (const [id, asset] of assets.assets) assert(Math.max(asset.canvas.width, asset.canvas.height) === asset.resolution, id);
    const human = assets.get('characters', 'debug_hostile').canvas;
    assert(human.height > human.width * 1.5, 'Human forced into square');
});
check('Lighting and colored tint preserve every cutout alpha value', () => {
    for (const [key, asset] of assets.assets) {
        if (!asset.trim) continue;
        const [category, id] = key.split('/'), before = pixels(asset.canvas);
        const after = pixels(assets.lit(category, id, 0.15, '#c7db9c'));
        let transparent = 0, opaque = 0;
        for (let i = 3; i < before.length; i += 4) {
            assert(before[i] === after[i], `${key}: alpha changed`);
            if (before[i] === 0) transparent++;
            if (before[i] > 200) opaque++;
        }
        // Doors fill an architectural rectangle; props and people require cutout space.
        assert(opaque > 0 && (category === 'doors' || transparent > 0), `${key}: missing silhouette or transparency`);
    }
});
check('Unknown assets return a fallback without throwing', () => {
    assert(!assets.get('props', 'missing') && !assets.lit('props', 'missing', 1), 'Missing asset not handled');
});
const canvas = document.createElement('canvas'); canvas.width = 980; canvas.height = 650;
const game = { player: { x: 20, y: 20, z: 0, facing: 'north' }, world: { getTile: () => ({}) } };
const fp = new FirstPersonRenderer(game, { canvas, ctx: canvas.getContext('2d') });
fp.assets = assets; fp._frame = { cx: 490, cy: 325, focal: 490, maxDepth: 8, visionRange: 8 };
check('Billboard feet stay on the floor at one, two and five cells', () => {
    for (const d of [1, 2, 5]) {
        const rect = fp.billboardRect(d, 0, 0.8, 0.39, 0.5);
        assert(Math.abs(rect.y + rect.h - fp.project(0, d + 0.5, -0.5).sy) < 0.001, `Floating at ${d}`);
    }
});
check('Adjacent floor tiles share light values on both axes', () => {
    fp._cellLight = (x, y) => (x + y) / 100; fp._fog = () => 1;
    const a = fp.floorLightCorners(2, 0), right = fp.floorLightCorners(2, 1), far = fp.floorLightCorners(3, 0);
    assert(a[1] === right[0] && a[3] === right[2] && a[2] === far[0] && a[3] === far[1], 'Light discontinuity');
});
check('Near-clipped wall strips have finite, positive destination sizes', () => {
    const calls = [];
    fp.renderer.ctx = { save() {}, restore() {}, drawImage(...args) { calls.push(args); } };
    const image = assets.get('walls', 'concrete').canvas;
    fp.drawTexturedWall(image, -0.5, -0.2, 0.5, 1, 0.5, -0.5);
    assert(calls.length > 0, 'Clipped wall disappeared');
    for (const args of calls) assert(args.slice(1).every(Number.isFinite) && args.at(-1) > 0 && args.at(-2) > 0, 'Invalid strip');
    fp.renderer.ctx = canvas.getContext('2d');
});
check('Closed and open doors render in all four orientations', () => {
    for (const facing of ['north', 'east', 'south', 'west']) for (const open of [false, true]) {
        game.player.facing = facing;
        assert(fp.drawDoor({ x: 20, y: 18, z: 0, material: 'glass', state: { open } }, 2, 0, 0.7, null, 0.5), 'Door missing');
    }
});
check('Lighting cache stays bounded', () => {
    for (let i = 0; i < 220; i++) assets.surface('floors', 'tile', [0.1, 0.5, 0.7, 0.9], `rgb(${i},90,70)`, i % 16);
    assert(assets.cache.size <= 192, 'Unbounded cache');
});
document.querySelector('#result').textContent = `${count - failures}/${count} checks passed; ${failures} failures.`;

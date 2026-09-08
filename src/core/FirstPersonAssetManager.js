import { FIRST_PERSON_ASSETS } from '../content/FirstPersonAssets.js';

/** Independent image loading and alpha-safe lighting. Never touches SpriteManager. */
export class FirstPersonAssetManager {
    constructor() { this.assets = new Map(); this.cache = new Map(); this.failures = []; }

    async load(onProgress = () => {}) {
        const entries = Object.entries(FIRST_PERSON_ASSETS).flatMap(([category, specs]) =>
            Object.entries(specs).map(([id, spec]) => [category, id, spec]));
        let next = 0, finished = 0;
        const loadEntry = ([category, id, spec]) => new Promise(resolve => {
                const image = new Image();
                image.onload = () => {
                    try {
                        const source = document.createElement('canvas');
                        source.width = image.width; source.height = image.height;
                        const ctx = source.getContext('2d', { willReadFrequently: true });
                        ctx.drawImage(image, 0, 0);
                        let x0 = 0, y0 = 0, x1 = image.width, y1 = image.height;
                        if (spec.trim) {
                            const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
                            x0 = image.width; y0 = image.height; x1 = 0; y1 = 0;
                            for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
                                if (pixels[(y * image.width + x) * 4 + 3] < 32) continue;
                                x0 = Math.min(x0, x); y0 = Math.min(y0, y);
                                x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
                            }
                            if (x1 <= x0 || y1 <= y0) throw new Error('Empty alpha bounds');
                        }
                        const canvas = document.createElement('canvas');
                        const scale = spec.resolution / Math.max(x1 - x0, y1 - y0);
                        canvas.width = Math.max(1, Math.round((x1 - x0) * scale));
                        canvas.height = Math.max(1, Math.round((y1 - y0) * scale));
                        canvas.getContext('2d').drawImage(source, x0, y0, x1 - x0, y1 - y0, 0, 0, canvas.width, canvas.height);
                        this.assets.set(`${category}/${id}`, { ...spec, canvas });
                    } catch (error) { this.failures.push(spec.src); console.warn('First-person asset:', spec.src, error); }
                    resolve();
                };
                image.onerror = () => { this.failures.push(spec.src); console.warn('First-person fallback:', spec.src); resolve(); };
                image.src = spec.src;
            });
        // Bound full-resolution decodes and temporary canvases as the catalog grows.
        await Promise.all(Array.from({ length: 4 }, async () => {
            while (next < entries.length) {
                await loadEntry(entries[next++]);
                onProgress(++finished, entries.length);
            }
        }));
    }

    get(category, id) { return this.assets.get(`${category}/${id}`); }

    /** Bilinear light over a material tile prevents a checkerboard of cell lighting. */
    surface(category, id, corners, tint, quarterTurns = 0) {
        const base = this.lit(category, id, 1, tint, quarterTurns);
        if (!base) return null;
        const levels = corners.map(light => Math.round(Math.max(0.06, Math.pow(Math.min(1, Math.max(0, light)), 0.65)) * 48) / 48);
        const key = `surface/${category}/${id}/${levels.join(',')}/${tint || ''}/${quarterTurns}`;
        if (this.cache.has(key)) return this.cache.get(key);
        const canvas = document.createElement('canvas');
        canvas.width = base.width; canvas.height = base.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(base, 0, 0);
        const shade = document.createElement('canvas'); shade.width = shade.height = 32;
        const sc = shade.getContext('2d'), pixels = sc.createImageData(32, 32);
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
            const u = x / 31, v = y / 31;
            const near = levels[0] * (1 - u) + levels[1] * u;
            const far = levels[2] * (1 - u) + levels[3] * u;
            pixels.data[(y * 32 + x) * 4 + 3] = Math.round(255 * (1 - near * (1 - v) - far * v));
        }
        sc.putImageData(pixels, 0, 0);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.drawImage(shade, 0, 0, canvas.width, canvas.height);
        if (this.cache.size >= 192) this.cache.delete(this.cache.keys().next().value);
        this.cache.set(key, canvas);
        return canvas;
    }

    lit(category, id, light, tint, quarterTurns = 0) {
        const asset = this.get(category, id);
        if (!asset) return null;
        // Display response only: the world's light, visibility and detection remain untouched.
        const level = Math.round(Math.max(0.06, Math.pow(Math.min(1, Math.max(0, light)), 0.65)) * 24) / 24;
        const key = `${category}/${id}/${level}/${tint || ''}/${quarterTurns}`;
        if (this.cache.has(key)) return this.cache.get(key);
        const canvas = document.createElement('canvas');
        canvas.width = asset.canvas.width; canvas.height = asset.canvas.height;
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        // Low two bits rotate with the camera; upper bits mirror alternate world tiles.
        ctx.rotate((quarterTurns & 3) * Math.PI / 2);
        ctx.scale(quarterTurns & 4 ? -1 : 1, quarterTurns & 8 ? -1 : 1);
        ctx.drawImage(asset.canvas, -canvas.width / 2, -canvas.height / 2);
        ctx.restore();
        // Composite on an isolated surface, then restore alpha. No rectangular overlays.
        ctx.globalCompositeOperation = 'source-atop';
        if (tint) { ctx.globalAlpha = Math.min(0.20, level * 0.25); ctx.fillStyle = tint; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.globalAlpha = 1 - level; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        if (this.cache.size >= 192) this.cache.delete(this.cache.keys().next().value);
        this.cache.set(key, canvas);
        return canvas;
    }
}

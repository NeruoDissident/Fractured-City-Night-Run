import { Chunk } from './Chunk.js';
import { ZoneGenerator } from './gen/ZoneGenerator.js';


export class World {
    constructor(game) {
        this.game = game;
        this.chunks = new Map();
        this.chunkSize = 128;
        this.entities = [];
        this.items = [];
        this.worldObjects = []; // Doors, furniture, etc.
        this.extractionPoint = null;
        this.spawnPoint = null;
        this.activeRadius = 2;
        this.worldSeed = Date.now() & 0x7FFFFFFF; // Seeded RNG for deterministic generation

        // ── Zone mode ────────────────────────────────────────────────────────
        // When true, generation is bounded to a single zone (no infinite expansion)
        this.zoneMode    = false;
        this.forcedBiome = null;  // zone palette/renderer biome
        this.zoneBounds  = null;  // { minCx, maxCx, minCy, maxCy }
        this.zoneWidth   = 128;   // tile width  of this zone
        this.zoneHeight  = 128;   // tile height of this zone
        this.zoneTemplate = null; // { faction, purpose, npcSignature, keyFeature } from OverworldMap
        this._voidChunk  = null;  // lazy-built solid-wall chunk for out-of-bounds

        // ── Interior sites (see gen/InteriorGenerator.js) ────────────────────
        this.isInterior   = false; // true for multi-floor building interiors
        this.siteName     = null;  // display name of the site
        this.siteExit     = null;  // { x, y, z } tile that leads back to the overworld
        this.spawnFacing  = null;  // facing to apply on drop-in, if the site sets one
        this.staticLights = [];    // baked light sources, read by LightingSystem
    }
    
    init() {
        if (this.zoneMode) {
            this.generateInitialChunks();
            ZoneGenerator.generate(this);
            return;
        }

        this.generateInitialChunks();
    }
    
    generateInitialChunks() {
        if (this.zoneMode && this.zoneBounds) {
            // Zone mode: generate only the bounded chunk region
            const { minCx, maxCx, minCy, maxCy } = this.zoneBounds;
            for (let cy = minCy; cy <= maxCy; cy++) {
                for (let cx = minCx; cx <= maxCx; cx++) {
                    this.getOrCreateChunk(cx, cy);
                }
            }
        } else {
            for (let cy = -1; cy <= 1; cy++) {
                for (let cx = -1; cx <= 1; cx++) {
                    this.getOrCreateChunk(cx, cy);
                }
            }
        }
    }
    
    clearAllChunks() {
        console.log('Clearing all cached chunks for regeneration...');
        this.chunks.clear();
        this.generateInitialChunks();
        console.log('Chunks regenerated with current generation code');
    }
    
    getOrCreateChunk(cx, cy) {
        // In zone mode, return a solid-wall void chunk for out-of-bounds requests
        if (this.zoneMode && this.zoneBounds) {
            const { minCx, maxCx, minCy, maxCy } = this.zoneBounds;
            if (cx < minCx || cx > maxCx || cy < minCy || cy > maxCy) {
                return this._getVoidChunk();
            }
        }

        const key = `${cx},${cy}`;
        if (!this.chunks.has(key)) {
            const chunk = new Chunk(this, cx, cy);
            if (this.zoneMode) {
                chunk.biome = this.forcedBiome || 'urban_core';
                chunk.district = 'zone';
                chunk.tiles[0] = [];
                for (let y = 0; y < this.chunkSize; y++) {
                    chunk.tiles[0][y] = [];
                    for (let x = 0; x < this.chunkSize; x++) {
                        chunk.tiles[0][y][x] = this._getVoidTile();
                    }
                }
            } else {
                chunk.generate();
            }
            this.chunks.set(key, chunk);
        }
        return this.chunks.get(key);
    }

    // Returns a single wall tile for out-of-zone coordinates
    _getVoidTile() {
        return {
            glyph: '#', fgColor: '#444444', bgColor: '#111111',
            blocked: true, blocksLight: true, isWall: true,
            isExterior: true
        };
    }

    // Returns a pre-built chunk filled entirely with solid walls (used as zone boundary)
    _getVoidChunk() {
        if (!this._voidChunk) {
            const c = new Chunk(this, -9999, -9999);
            const S = this.chunkSize;
            c.tiles = { 0: [] };
            for (let y = 0; y < S; y++) {
                c.tiles[0][y] = [];
                for (let x = 0; x < S; x++) {
                    c.tiles[0][y][x] = {
                        glyph: '#', fgColor: '#444444', bgColor: '#111111',
                        blocked: true, blocksLight: true, isWall: true,
                        isExterior: true
                    };
                }
            }
            this._voidChunk = c;
        }
        return this._voidChunk;
    }
    
    getBiomeAt(x, y) {
        const cx = Math.floor(x / this.chunkSize);
        const cy = Math.floor(y / this.chunkSize);
        const chunk = this.getOrCreateChunk(cx, cy);
        return chunk.biome || 'unknown';
    }
    
    getTile(x, y, z = 0) {
        // In zone mode, anything outside the declared zone bounds is solid wall
        if (this.zoneMode) {
            if (x < 0 || x >= this.zoneWidth || y < 0 || y >= this.zoneHeight) {
                return this._getVoidTile();
            }
        }
        const cx = Math.floor(x / this.chunkSize);
        const cy = Math.floor(y / this.chunkSize);
        const chunk = this.getOrCreateChunk(cx, cy);

        const localX = x - cx * this.chunkSize;
        const localY = y - cy * this.chunkSize;

        return chunk.getTile(localX, localY, z);
    }
    
    setTile(x, y, tile, z = 0) {
        const cx = Math.floor(x / this.chunkSize);
        const cy = Math.floor(y / this.chunkSize);
        const chunk = this.getOrCreateChunk(cx, cy);
        
        const localX = x - cx * this.chunkSize;
        const localY = y - cy * this.chunkSize;
        
        chunk.setTile(localX, localY, tile, z);
    }
    
    isBlocked(x, y, z = 0) {
        const tile = this.getTile(x, y, z);
        if (!tile || tile.blocked) return true;

        return this.entities.some(e => e.x === x && e.y === y && e.z === z && e.blocksMovement);
    }
    
    getEntityAt(x, y, z = 0) {
        return this.entities.find(e => e.x === x && e.y === y && e.z === z);
    }
    
    getItemsAt(x, y, z = 0) {
        return this.items.filter(item => item.x === x && item.y === y && (item.z === z || item.z === undefined));
    }
    
    addEntity(entity) {
        this.entities.push(entity);
    }
    
    getAllEntities() {
        return this.entities;
    }
    
    removeEntity(entity) {
        const index = this.entities.indexOf(entity);
        if (index > -1) {
            this.entities.splice(index, 1);
        }
    }
    
    addItem(item) {
        this.items.push(item);
    }
    
    removeItem(item) {
        const index = this.items.indexOf(item);
        if (index > -1) {
            this.items.splice(index, 1);
        }
    }
    
    getSpawnPosition() {
        if (this.spawnPoint) return { ...this.spawnPoint };
        return { x: 5, y: 5 };
    }
    
    /**
     * Process world turn. actionCost is the player's action cost in energy units.
     * NPCs gain energy proportional to actionCost (100 = 1 full turn).
     * @param {number} actionCost - Player's action cost (default 100)
     */
    processTurn(actionCost = 100) {
        const player = this.game.player;
        
        // Process food spoilage and liquid spillage
        this.processFoodSpoilage(player);
        this.processLiquidSpillage(player);
        
        // Copy array — entities may die (and be removed) during their turn
        const activeEntities = [...this.entities];
        for (const entity of activeEntities) {
            if (entity === player) continue;
            if (!entity.takeTurn) continue;
            // Skip entities that died earlier this turn
            if (entity.anatomy && entity.anatomy.isDead()) continue;
            
            // Only process nearby entities (performance)
            const dist = Math.abs(entity.x - player.x) + Math.abs(entity.y - player.y);
            if (dist < 30) {
                entity.takeTurn(actionCost);
            }
        }
    }
    
    processFoodSpoilage(player) {
        const SPOILAGE_RATES = {
            'protein': 0.03,   // Slower spoilage for meat, beans
            'liquid': 0.05,    // Faster spoilage for soup
            'default': 0.04    // Default for other foods
        };
        
        // Collect all opened containers from player's possession
        const containers = [
            ...player.inventory.filter(i => i.isContainer && i.state?.opened),
            ...Object.values(player.equipment).filter(i => i?.isContainer && i?.state?.opened),
            ...(player.carrying.leftHand?.isContainer && player.carrying.leftHand?.state?.opened ? [player.carrying.leftHand] : []),
            ...(player.carrying.rightHand?.isContainer && player.carrying.rightHand?.state?.opened ? [player.carrying.rightHand] : [])
        ];
        
        for (const container of containers) {
            if (!container.contents) continue;
            
            for (const item of container.contents) {
                if (item.type !== 'food') continue; // Only food spoils this way
                
                // Initialize contamination level if needed
                if (!item.state) item.state = {};
                if (item.state.contaminationLevel === undefined) {
                    item.state.contaminationLevel = 0;
                }
                
                // Determine spoilage rate based on tags
                let spoilageRate = SPOILAGE_RATES.default;
                if (item.tags && item.tags.includes('protein')) spoilageRate = SPOILAGE_RATES.protein;
                if (item.tags && item.tags.includes('liquid')) spoilageRate = SPOILAGE_RATES.liquid;
                
                // Increase contamination
                item.state.contaminationLevel += spoilageRate;
                
                // Mark as contaminated when threshold reached
                if (item.state.contaminationLevel >= 0.3 && !item.state.contaminated) {
                    item.state.contaminated = true;
                }
            }
        }
    }
    
    processLiquidSpillage(player) {
        const SPILLAGE_RATE = 7; // ml per turn for unsealed liquids
        
        // Collect all opened, unsealed containers from player's possession
        const containers = [
            ...player.inventory.filter(i => i.isContainer && i.state?.opened && !i.state?.sealed),
            ...Object.values(player.equipment).filter(i => i?.isContainer && i?.state?.opened && !i?.state?.sealed),
            ...(player.carrying.leftHand?.isContainer && player.carrying.leftHand?.state?.opened && !player.carrying.leftHand?.state?.sealed ? [player.carrying.leftHand] : []),
            ...(player.carrying.rightHand?.isContainer && player.carrying.rightHand?.state?.opened && !player.carrying.rightHand?.state?.sealed ? [player.carrying.rightHand] : [])
        ];
        
        for (const container of containers) {
            if (!container.contents) continue;
            
            for (let i = container.contents.length - 1; i >= 0; i--) {
                const item = container.contents[i];
                
                // Only drinks spill (liquids)
                if (item.type !== 'drink') continue;
                if (!item.quantity || item.quantityUnit !== 'ml') continue;
                
                // Reduce quantity by spillage rate
                const spillAmount = Math.min(SPILLAGE_RATE, item.quantity);
                item.quantity -= spillAmount;
                
                // Update weight and volume proportionally
                const ratio = item.quantity / (item.quantity + spillAmount);
                item.weight = Math.floor(item.weight * ratio);
                item.volume = Math.floor(item.volume * ratio);
                
                // Remove if empty
                if (item.quantity <= 0) {
                    container.contents.splice(i, 1);
                }
            }
        }
    }
    
    /**
     * Calculate 4-bit bitmask for wall autotiling.
     * Checks N/E/S/W neighbors for wall tiles.
     * Bits 1, 2, 4, 8 represent north, west, south, east.
     */
    getWallBitmask(x, y, z) {
        const n = this.getTile(x, y - 1, z);
        const e = this.getTile(x + 1, y, z);
        const s = this.getTile(x, y + 1, z);
        const w = this.getTile(x - 1, y, z);
        
        let mask = 0;
        if (n && n.isWall) mask |= 1;
        if (w && w.isWall) mask |= 2;
        if (s && s.isWall) mask |= 4;
        if (e && e.isWall) mask |= 8;
        return mask;
    }
    
    render(renderer, cameraX, cameraY, width, height, fov, z, lighting) {
        renderer.art.scene(renderer.ctx, this, cameraX, cameraY, width, height, fov, z, lighting);
    }

    // World Object Management
    addWorldObject(worldObject) {
        this.worldObjects.push(worldObject);
        // Note: Tile update is handled by the chunk during generation
        // We don't call updateTileAt here to avoid circular dependency
    }
    
    getWorldObjectAt(x, y, z = 0) {
        return this.worldObjects.find(obj => obj.x === x && obj.y === y && obj.z === z);
    }
    
    removeWorldObject(worldObject) {
        const index = this.worldObjects.indexOf(worldObject);
        if (index !== -1) {
            this.worldObjects.splice(index, 1);
        }
    }
    
    updateTileAt(x, y, z, tileData) {
        const cx = Math.floor(x / this.chunkSize);
        const cy = Math.floor(y / this.chunkSize);
        const chunk = this.getOrCreateChunk(cx, cy);
        
        const localX = x - cx * this.chunkSize;
        const localY = y - cy * this.chunkSize;
        
        chunk.setTile(localX, localY, tileData, z);
    }
    
    getTileAt(x, y, z = 0) {
        return this.getTile(x, y, z);
    }
}

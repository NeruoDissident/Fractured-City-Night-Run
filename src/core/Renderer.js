import { PixelArt } from './PixelArt.js';
export class Renderer {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.tileSize = 32; // Keep at 32 for sprite compatibility
        this.tilesX = 30;
        this.tilesY = 20;
        this.art = new PixelArt();
    }
    
    init() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.calculateDimensions();
        
        this.ctx.imageSmoothingEnabled = false;
        
        // Add resize handler
        window.addEventListener('resize', () => this.handleResize());
    }
    
    calculateDimensions() {
        const mainView = document.getElementById('main-view');
        const availableWidth = mainView.clientWidth;
        const availableHeight = mainView.clientHeight;
        
        const size = availableWidth < 650 ? 34 : 44;
        this.tilesX = Math.max(7, Math.ceil(availableWidth / size));
        this.tilesY = Math.max(5, Math.ceil(availableHeight / size));
        this.canvas.width = this.tileSize * this.tilesX;
        this.canvas.height = this.tileSize * this.tilesY;
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.ctx.imageSmoothingEnabled = false;
    }

    handleResize() {
        this.calculateDimensions();
        // Trigger re-render if game exists
        if (window.game && window.game.renderer) {
            window.game.render();
        }
    }
    
    clear() {
        this.ctx.fillStyle = '#080e18';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    animate(game) {
        let last = 0;
        const frame = now => {
            if (game.isRunning && game.gameState === 'playing' && !document.hidden &&
                now - last >= (now < this.art.busyUntil || game.combatEffects?.hasActiveEffects() ? 16 : 400)) {
                last = now;
                game.render(true);
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    drawRect(x, y, width, height, color) {
        const screenX = x * this.tileSize;
        const screenY = y * this.tileSize;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(screenX, screenY, width * this.tileSize, height * this.tileSize);
    }
    
    drawBorder(x, y, color) {
        const screenX = x * this.tileSize;
        const screenY = y * this.tileSize;
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(screenX + 1, screenY + 1, this.tileSize - 2, this.tileSize - 2);
    }
    
    drawInspectCursor(x, y) {
        const screenX = x * this.tileSize;
        const screenY = y * this.tileSize;
        this.ctx.strokeStyle = '#ffff00';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(screenX + 2, screenY + 2, this.tileSize - 4, this.tileSize - 4);
    }
    
    drawInteractHighlight(x, y) {
        const screenX = x * this.tileSize;
        const screenY = y * this.tileSize;
        this.ctx.fillStyle = 'rgba(0, 255, 128, 0.2)';
        this.ctx.fillRect(screenX, screenY, this.tileSize, this.tileSize);
        this.ctx.strokeStyle = '#00ff80';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(screenX + 1, screenY + 1, this.tileSize - 2, this.tileSize - 2);
    }
}

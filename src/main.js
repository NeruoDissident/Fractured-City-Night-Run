import { Game } from './core/Game.js';

const game = new Game();
window.game = game; // Make accessible for resize handler
game.init().then(async () => {
    if (new URLSearchParams(location.search).has('visual-slice')) {
        const { installVisualSlice } = await import('./dev/VisualSlice.js');
        installVisualSlice(game);
    }
});

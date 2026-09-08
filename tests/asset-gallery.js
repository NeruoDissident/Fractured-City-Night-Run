import { FirstPersonAssetManager } from '../src/core/FirstPersonAssetManager.js';
import { FIRST_PERSON_ASSETS, FIRST_PERSON_ASSET_COUNT } from '../src/content/FirstPersonAssets.js';
const assets = new FirstPersonAssetManager(); await assets.load();
const gallery = document.querySelector('#gallery'), category = document.querySelector('#category');
for (const name of Object.keys(FIRST_PERSON_ASSETS)) {
    const option = document.createElement('option'); option.value = option.textContent = name; category.append(option);
}
function render() {
    gallery.replaceChildren();
    for (const [key, asset] of assets.assets) {
        const [group, id] = key.split('/');
        if (category.value !== 'all' && group !== category.value) continue;
        const card = document.createElement('article'), heading = document.createElement('h2'); heading.textContent = key;
        const canvas = document.createElement('canvas'); canvas.width = asset.canvas.width; canvas.height = asset.canvas.height;
        canvas.getContext('2d').drawImage(assets.lit(group, id, Number(document.querySelector('#light').value) / 100), 0, 0);
        const caption = document.createElement('small'); caption.textContent = `${canvas.width} × ${canvas.height} working pixels${asset.height ? ` · ${asset.height} cells tall` : ''}`;
        card.append(heading, canvas, caption); gallery.append(card);
    }
    document.querySelector('#status').textContent = `${assets.assets.size}/${FIRST_PERSON_ASSET_COUNT} entries loaded · ${assets.failures.length} failures · checkerboard indicates transparency`;
}
category.onchange = render; document.querySelector('#light').oninput = render; render();

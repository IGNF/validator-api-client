/**
 * Nom du modèle et dépôt (ou site) d'où il provient, à partir de son URL :
 * - https://ignf.github.io/validator-config-gpu/config/cnig_PLU_2017/files.json
 *   -> { name: 'cnig_PLU_2017', repository: 'validator-config-gpu' }
 * - https://example.org/standard/cnig_PLU_2017.json
 *   -> { name: 'cnig_PLU_2017', repository: 'example.org' }
 *
 * @param {string} url
 * @returns {{name: string, repository: string|null}}
 */
export function modelSource(url) {
    let parsed;
    try {
        parsed = new URL(url);
    } catch (e) {
        return { name: url, repository: null };
    }
    const segments = parsed.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const file = segments.pop() || '';
    // a model directory contains files.json (or document.json), named after the model
    const name = /^(files|document)\.json$/i.test(file) && segments.length > 0
        ? segments[segments.length - 1]
        : file.replace(/\.json$/i, '');
    // GitHub Pages : https://<owner>.github.io/<repository>/...
    const repository = parsed.hostname.endsWith('.github.io') && segments.length > 0
        ? segments[0]
        : parsed.hostname;
    return { name: name || url, repository };
}

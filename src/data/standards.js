/*
 * Standards proposed for a validation : every model published by the configuration repositories,
 * except the hidden ones. Each repository publishes the list of its models on GitHub Pages
 * (api/models.json, written by `vce site` of validator-config-editor >= 0.3.4) and the models themselves
 * (config/<dir>/files.json). The options of a standard (plugins, encoding, thresholds...) are those of its
 * model (`defaultOptions` of the files.json, see modelDefaults.js).
 */

const PAGES = 'https://ignf.github.io';

/*
 * Models not proposed (folder names), whatever their repository.
 */
export const HIDDEN = ['cnig_PPR_2023', 'covadis_di_2018', 'GPU_MEC_2025'];

/*
 * Categories of the drop-down, in display order. A source takes every model of its repository, or only
 * `models` : a model listed by a source is not proposed by the other sources of its repository.
 * - titles : title displayed instead of the one of the model, by folder name ;
 * - defaultArguments : arguments of the API which are not options of the validator ;
 * - gpu : one category per GPU document type (see gpuCategory).
 */
export const SOURCES = [
    { label: 'PPR - Plans de prévention des risques', repository: 'validator-config-ppr' },
    {
        label: 'Canalisations',
        repository: 'validator-config-dgpr',
        models: ['DREAL_canalTMD_2025'],
        titles: { DREAL_canalTMD_2025: 'Données transporteur' },
        defaultArguments: { 'delete-data': true }
    },
    { label: 'DGPR - Directive inondation', repository: 'validator-config-dgpr' },
    { label: 'PCRS - Plan corps de rue simplifié', repository: 'validator-config-pcrs' },
    { label: 'Naviforest', repository: 'validator-config-naviforest', titles: { cnig_SNDD_2019: 'NAVIFOREST' } },
    { label: 'GPU', repository: 'validator-config-gpu', gpu: true }
];

/*
 * GPU document types (from the folder name, e.g. "cnig_PLUi_2017"), in display order.
 */
const gpuDocumentTypes = [
    { type: 'PLU', label: 'Plan local d\'urbanisme' },
    { type: 'PLUi', label: 'Plan local d\'urbanisme intercommunal' },
    { type: 'POS', label: 'Plan d\'occupation des sols' },
    { type: 'CC', label: 'Carte communale' },
    { type: 'PSMV', label: 'Plan de sauvegarde et de mise en valeur' },
    { type: 'SCoT', label: 'Schéma de cohérence territoriale' },
    { type: 'MEC', label: 'Mise en compatibilité' },
    { type: 'SUP', label: 'Servitudes d\'utilité publique' }
];

/**
 * URL of the files.json of a model.
 *
 * @param {string} repository
 * @param {string} dir folder of the model
 * @returns {string}
 */
export function modelUrl(repository, dir) {
    return `${PAGES}/${repository}/config/${encodeURIComponent(dir)}/files.json`;
}

/**
 * Category of a GPU model : its document type, one per servitude family for the SUP
 * (e.g. "cnig_SUP_AC4bis_2016" -> "GPU - SUP_AC - ..."). Unknown type : "GPU - Autres".
 */
function gpuCategory(dir) {
    const parts = dir.split('_');
    const documentType = gpuDocumentTypes.find(({ type }) => type === parts[1]);
    if (!documentType) {
        return 'GPU - Autres';
    }
    if (documentType.type === 'SUP') {
        const family = (parts[2] || '').match(/^[A-Z]+/i);
        return `GPU - SUP_${family ? family[0] : ''} - ${documentType.label}`;
    }
    return `GPU - ${documentType.type} - ${documentType.label}`;
}

const byNaturalDir = (a, b) => a.dir.localeCompare(b.dir, undefined, { numeric: true });

/**
 * Display order of the GPU categories : document types, SUP families sorted, then the unknown types.
 */
function gpuCategoryRank(category) {
    const index = gpuDocumentTypes.findIndex(({ type }) => category.startsWith(`GPU - ${type} - `) || category.startsWith(`GPU - ${type}_`));
    return index === -1 ? gpuDocumentTypes.length : index;
}

/**
 * Standards from the lists of models of the repositories.
 *
 * @param {Object<string, Array<{dir: string, name: string, title?: string}>|null>} indexes models by
 *     repository (api/models.json), null if the repository can't be read
 * @returns {{standards: Array<Object>, unavailable: string[]}} standards in display order (dir, name, title,
 *     url, category, defaultArguments) ; labels of the categories whose repository can't be read
 */
export function buildStandards(indexes) {
    const claimed = new Set(SOURCES.flatMap((source) => (source.models || []).map((dir) => `${source.repository}/${dir}`)));
    const standards = [];
    const unavailable = [];

    SOURCES.forEach((source) => {
        const models = indexes[source.repository];
        if (!Array.isArray(models)) {
            unavailable.push(source.label);
            return;
        }
        const selected = models
            .filter((model) => model && typeof model.dir === 'string' && !HIDDEN.includes(model.dir))
            .filter((model) => source.models
                ? source.models.includes(model.dir)
                : !claimed.has(`${source.repository}/${model.dir}`))
            .map((model) => {
                const standard = {
                    dir: model.dir,
                    name: model.name || model.dir,
                    title: (source.titles && source.titles[model.dir]) || model.title || model.name || model.dir,
                    url: modelUrl(source.repository, model.dir),
                    category: source.gpu ? gpuCategory(model.dir) : source.label
                };
                if (source.defaultArguments) {
                    standard.defaultArguments = source.defaultArguments;
                }
                return standard;
            });

        if (source.gpu) {
            selected.sort((a, b) => gpuCategoryRank(a.category) - gpuCategoryRank(b.category)
                || a.category.localeCompare(b.category)
                || byNaturalDir(a, b));
        }
        standards.push(...selected);
    });

    return { standards, unavailable };
}

let cache = null;

/**
 * Models of a repository (api/models.json), null if it can't be read.
 */
function fetchModels(repository) {
    return Promise.resolve()
        .then(() => fetch(`${PAGES}/${repository}/api/models.json`))
        .then((response) => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json();
        })
        .then((index) => (index && Array.isArray(index.models) ? index.models : null))
        .catch(() => null);
}

/**
 * Standards proposed, read from the repositories (each one once). A complete list is kept ; after a
 * failure, the next call reads the repositories again.
 *
 * @returns {Promise<{standards: Array<Object>, unavailable: string[]}>}
 */
export function loadStandards() {
    if (!cache) {
        const repositories = [...new Set(SOURCES.map((source) => source.repository))];
        cache = Promise.all(repositories.map(fetchModels)).then((lists) => {
            const result = buildStandards(Object.fromEntries(repositories.map((repository, i) => [repository, lists[i]])));
            if (result.unavailable.length > 0) {
                cache = null;
            }
            return result;
        });
    }
    return cache;
}

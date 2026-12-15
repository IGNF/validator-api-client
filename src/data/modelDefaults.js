/*
 * Default options of a model : the `defaultOptions` property of its files.json (validator-cli.jar >= 4.7.5),
 * written as on the command line, e.g. { "complexity-tolerance": "[[...], [...]]", "plugins": "CNIG" }.
 * They are read from the published model, so that the validation arguments shown to the user are those
 * the validator applies.
 */

/*
 * Options of the model sent to the API, with the type the API expects (see validator-arguments.json).
 * The others (string-all...) are applied by the validator from the model, not sent.
 */
const CONVERTERS = {
    'plugins': (value) => value,
    'encoding': (value) => value,
    'complexity-tolerance': (value) => value,
    'min-size-tolerance': (value) => value,
    'dgpr-tolerance': (value) => Number(value),
    'dgpr-simplify': (value) => Number(value),
    'dgpr-skip-inclusion': (value) => value === 'true',
    'dgpr-skip-graph-topology': (value) => value === 'true'
};

/**
 * Arguments of the API from the default options of a model.
 *
 * @param {Object} defaultOptions `defaultOptions` of the model
 * @returns {Object}
 */
export function argumentsFromDefaultOptions(defaultOptions) {
    const args = {};
    Object.keys(defaultOptions || {}).forEach((name) => {
        const value = defaultOptions[name];
        // NONE is only valid on the command line : the model declares nothing to have no plugin
        if (CONVERTERS[name] && typeof value === 'string' && !(name === 'plugins' && /none/i.test(value))) {
            args[name] = CONVERTERS[name](value);
        }
    });
    return args;
}

const cache = new Map();

/**
 * Default options of the model, as arguments of the API. Resolved once per model.
 * The promise is rejected if the model can't be read (the validation is still possible,
 * the validator reads the model itself).
 *
 * @param {string} url URL of the files.json of the model
 * @returns {Promise<Object>}
 */
export function fetchModelArguments(url) {
    if (!cache.has(url)) {
        const request = fetch(url)
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return response.json();
            })
            .then((model) => argumentsFromDefaultOptions(model.defaultOptions));
        // a failure is not cached : the user can try again
        request.catch(() => cache.delete(url));
        cache.set(url, request);
    }
    return cache.get(url);
}

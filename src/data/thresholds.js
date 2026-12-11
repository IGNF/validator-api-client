/*
 * Options made of a warning group and an error group of thresholds ("[[a, b, c], [a, b, c]]") :
 * --complexity-tolerance (5 thresholds) and --min-size-tolerance (3 thresholds), see
 * validator doc/cli/document_validator.md. A negative threshold is not checked (-1).
 * The format (comma + space between the groups) is the one expected by the API.
 */
export const THRESHOLD_OPTIONS = {
    'complexity-tolerance': {
        // maximum values : the warning threshold is expected to be lower than the error one
        direction: 'max',
        thresholds: [
            { label: 'Sommets maximum', integer: true, disabledBelow: 0 },
            { label: 'Parties maximum', integer: true, disabledBelow: 0 },
            { label: 'Anneaux intérieurs maximum', integer: true, disabledBelow: 0 },
            { label: 'Densité maximale (sommets par mètre)' },
            // not a level of tolerance : no order between the warning and the error thresholds
            { label: 'Densité contrôlée dès (sommets par ligne ou anneau)', integer: true, unordered: true }
        ]
    },
    'min-size-tolerance': {
        // minimum values : the warning threshold is expected to be higher than the error one
        direction: 'min',
        thresholds: [
            { label: 'Périmètre minimal d\'un polygone (m)', disabledBelow: 0 },
            { label: 'Longueur minimale d\'un linéaire (m)', disabledBelow: 0 },
            { label: 'Aire minimale d\'un polygone (m²)', disabledBelow: 0 }
        ]
    }
};

/**
 * Warning and error levels of an option, null if the value can't be read.
 *
 * @param {string} name option name (key of THRESHOLD_OPTIONS)
 * @param {string} value value as sent to the API
 * @returns {number[][]|null}
 */
export function parseThresholds(name, value) {
    let levels;
    try {
        levels = JSON.parse(value);
    } catch (e) {
        return null;
    }
    const count = THRESHOLD_OPTIONS[name].thresholds.length;
    const isLevel = (level) => Array.isArray(level)
        && level.length === count
        && level.every((threshold) => typeof threshold === 'number' && Number.isFinite(threshold));
    return Array.isArray(levels) && levels.length === 2 && levels.every(isLevel) ? levels : null;
}

/**
 * Value of the option as sent to the API.
 *
 * @param {number[][]} levels warning and error levels
 * @returns {string}
 */
export function formatThresholds(levels) {
    return `[${levels.map((level) => `[${level.join(', ')}]`).join(', ')}]`;
}

/**
 * Levels from the text typed by the user : an error message if a value is not accepted by the validator
 * (finite number, whole number for the counts).
 *
 * @param {string} name option name
 * @param {string[][]} texts typed values of the warning and error levels
 * @returns {{levels: number[][]}|{error: string}}
 */
export function readThresholds(name, texts) {
    const { thresholds } = THRESHOLD_OPTIONS[name];
    const levels = [];
    for (const level of texts) {
        const values = [];
        for (let i = 0; i < thresholds.length; i++) {
            const text = String(level[i]).trim().replace(',', '.');
            // plain decimal only (no exponent) : the format accepted by the API
            const value = /^-?\d{1,15}(\.\d{1,15})?$/.test(text) ? Number(text) : NaN;
            if (!Number.isFinite(value)) {
                return { error: `« ${thresholds[i].label} » : saisir un nombre` };
            }
            if (thresholds[i].integer && (!Number.isInteger(value) || Math.abs(value) > 2147483647)) {
                return { error: `« ${thresholds[i].label} » : saisir un nombre entier` };
            }
            values.push(value);
        }
        levels.push(values);
    }
    return { levels };
}

/**
 * Doubtful (but accepted) thresholds : nothing checked, or a warning threshold that can never be reached
 * before the error one.
 *
 * @param {string} name option name
 * @param {number[][]} levels warning and error levels
 * @returns {string[]} messages, empty if the thresholds are consistent
 */
export function checkThresholds(name, levels) {
    const { thresholds, direction } = THRESHOLD_OPTIONS[name];
    const [warning, error] = levels;
    const messages = [];
    const checked = (value, { disabledBelow }) => disabledBelow === undefined || value >= disabledBelow;
    const active = thresholds
        .map((threshold, i) => ({ threshold, i }))
        .filter(({ threshold, i }) => checked(warning[i], threshold) || checked(error[i], threshold));
    if (active.length === 0) {
        messages.push('Aucun seuil n\'est renseigné : rien ne sera contrôlé.');
    }
    thresholds.forEach((threshold, i) => {
        if (threshold.unordered || !checked(warning[i], threshold) || !checked(error[i], threshold)) {
            return;
        }
        const inverted = direction === 'max' ? warning[i] > error[i] : warning[i] < error[i];
        if (inverted) {
            messages.push(`« ${threshold.label} » : le seuil d'avertissement ${direction === 'max' ? 'dépasse' : 'est inférieur à'} le seuil d'erreur, il ne sera jamais atteint seul.`);
        }
    });
    return messages;
}

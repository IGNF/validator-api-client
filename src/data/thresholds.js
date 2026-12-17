/*
 * Options made of a warning group and an error group of thresholds ("[[a, b, c], [a, b, c]]") :
 * --complexity-tolerance (5 thresholds) and --min-size-tolerance (3 thresholds), see
 * validator doc/cli/document_validator.md. A negative threshold is not checked (-1).
 */
export const THRESHOLD_OPTIONS = {
    'complexity-tolerance': {
        thresholds: [
            { label: 'Sommets maximum', disabledBelow: 0 },
            { label: 'Parties maximum', disabledBelow: 0 },
            { label: 'Anneaux intérieurs maximum', disabledBelow: 0 },
            { label: 'Densité maximale (sommets par mètre)' },
            { label: 'Densité contrôlée dès (sommets par ligne ou anneau)' }
        ]
    },
    'min-size-tolerance': {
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

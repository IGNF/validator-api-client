/*
 * Validation arguments displayed to the users : group, label, description (tooltip) and value format.
 * Descriptions from the schema of validator-api (docs/specs/schema/validator-arguments.json)
 * and the validator-cli.jar options (validator doc/cli/document_validator.md).
 */

const PROJECTION_UNIT = 'unités de la projection';

const yesNo = (value) => (value ? 'oui' : 'non');
// "skip" options : the check is disabled when true
const skipped = (value) => (value ? 'désactivé' : 'activé');

/**
 * Groups, in display order (unknown arguments in "other").
 */
export const ARGUMENT_GROUPS = [
    { id: 'general', label: 'Général' },
    { id: 'dgpr', label: 'Plugin DGPR' },
    { id: 'complexity', label: 'Complexité et taille des géométries' },
    { id: 'other', label: 'Autres paramètres' }
];

/**
 * Known arguments, in display order within their group.
 */
const ARGUMENTS = {
    'model': {
        group: 'general',
        label: 'Modèle',
        description: 'Modèle de données (configuration files.json) auquel les données doivent être conformes.'
    },
    'srs': {
        group: 'general',
        label: 'Projection',
        description: 'Système de projection des données.'
    },
    'plugins': {
        group: 'general',
        label: 'Plugins',
        description: 'Plugins du validateur chargés pour les contrôles propres au standard. « Aucun plugin » ne charge que les contrôles du cœur, même si le modèle déclare un plugin par défaut (validator-cli.jar >= 4.7.5).',
        format: (value) => (value === 'NONE' ? 'Aucun plugin' : value),
        editor: { type: 'select', options: ['CNIG', 'DGPR', 'PCRS', { value: 'NONE', label: 'Aucun plugin' }] }
    },
    'encoding': {
        group: 'general',
        label: 'Encodage',
        description: 'Encodage des caractères des données, remplacé par celui de la fiche de métadonnées si elle en déclare un.',
        editor: { type: 'select', options: ['UTF-8', 'LATIN1'] }
    },
    'normalize': {
        group: 'general',
        label: 'Normalisation',
        description: 'Normalisation des données pendant la validation.',
        format: yesNo,
        editor: { type: 'boolean' }
    },
    'max-errors': {
        group: 'general',
        label: 'Erreurs reportées par code',
        description: 'Nombre maximum d\'erreurs reportées pour chaque code d\'erreur.',
        editor: { type: 'number', min: 1, max: 10000 }
    },
    'delete-data': {
        group: 'general',
        label: 'Suppression des fichiers',
        description: 'Suppression des fichiers dès la fin de la validation (les résultats restent consultables).',
        format: (value) => (value ? 'dès la fin de la validation' : 'non'),
        editor: { type: 'boolean' }
    },
    'dgpr-tolerance': {
        group: 'dgpr',
        label: 'Tolérance de comparaison',
        description: 'Tolérance de comparaison des géométries, dans l\'unité de la projection (mètre en EPSG:2154).',
        unit: PROJECTION_UNIT,
        editor: { type: 'number', min: 0, max: 1000 }
    },
    'dgpr-simplify': {
        group: 'dgpr',
        label: 'Distance de simplification',
        description: 'Distance de simplification des géométries avant leur comparaison, dans l\'unité de la projection.',
        unit: PROJECTION_UNIT,
        editor: { type: 'number', min: 0, max: 1000 }
    },
    'dgpr-skip-inclusion': {
        group: 'dgpr',
        label: 'Contrôle d\'inclusion entre scénarios',
        description: 'Contrôle d\'inclusion des surfaces inondables entre scénarios (DGPR_INOND_INCLUSION_*).',
        format: skipped,
        editor: { type: 'boolean' }
    },
    'dgpr-skip-graph-topology': {
        group: 'dgpr',
        label: 'Contrôle de topologie du graphe',
        description: 'Contrôle de topologie du graphe des surfaces inondables (DGPR_ISO_HT_*).',
        format: skipped,
        editor: { type: 'boolean' }
    },
    // no longer sent (deprecated, no effect), kept for the former validations
    'dgpr-safe-simplify': {
        group: 'dgpr',
        label: 'Simplification préservant la topologie',
        description: 'Déprécié, sans effet : la simplification préserve toujours la topologie.',
        format: yesNo,
        note: 'déprécié, sans effet'
    },
    'complexity-tolerance': {
        group: 'complexity',
        label: 'Seuils de complexité',
        description: 'Seuils de complexité des géométries : un avertissement, puis une erreur, au-delà des seuils.',
        editor: { type: 'thresholds' }
    },
    'min-size-tolerance': {
        group: 'complexity',
        label: 'Seuils de taille minimale',
        description: 'Seuils de taille minimale des géométries (micro-géométries) : un avertissement, puis une erreur, en dessous des seuils. Périmètre et longueur en mètres, aire en mètres carrés.',
        editor: { type: 'thresholds' }
    }
};

/**
 * Arguments that can be set for any standard, even if the standard does not define them by default.
 */
export const OPTIONAL_ARGUMENTS = ['complexity-tolerance', 'min-size-tolerance'];

/**
 * Value of an argument as sent to the API (booleans and numbers included).
 *
 * @param {*} value
 * @returns {string}
 */
export function rawValue(value) {
    return typeof value === 'string' ? value : JSON.stringify(value);
}

function defaultFormat(value) {
    if (typeof value === 'boolean') {
        return yesNo(value);
    }
    if (typeof value === 'number') {
        return value.toLocaleString('fr-FR');
    }
    return rawValue(value);
}

/**
 * Display of an argument (unknown arguments : their name as label, in the "other" group).
 *
 * @param {string} name
 * @returns {{group: string, label: string, description: string|undefined, order: number,
 *            format: function, unit: string|undefined, note: string|undefined}}
 */
export function describeArgument(name) {
    const names = Object.keys(ARGUMENTS);
    const known = ARGUMENTS[name];
    if (!known) {
        return { group: 'other', label: name, order: names.length, format: defaultFormat };
    }
    return { format: defaultFormat, ...known, order: names.indexOf(name) };
}

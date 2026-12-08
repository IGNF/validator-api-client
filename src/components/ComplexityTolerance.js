import React from 'react';

/*
 * The 5 thresholds of a level of --complexity-tolerance (see validator doc/cli/document_validator.md
 * and GeometryComplexityValidator) ; a maximum count at -1 is not checked.
 */
const THRESHOLDS = [
    { label: 'Sommets maximum', disabledBy: -1 },
    { label: 'Parties maximum', disabledBy: -1 },
    { label: 'Anneaux intérieurs maximum', disabledBy: -1 },
    { label: 'Densité maximale (sommets par mètre)' },
    { label: 'Densité contrôlée dès (sommets par ligne ou anneau)' }
];

/**
 * Warning and error levels ([[a,b,c,d,e], [a,b,c,d,e]]), null if the value can't be read.
 *
 * @param {string} value
 * @returns {number[][]|null}
 */
export function parseComplexityTolerance(value) {
    let levels;
    try {
        levels = JSON.parse(value);
    } catch (e) {
        return null;
    }
    const isLevel = (level) => Array.isArray(level)
        && level.length === THRESHOLDS.length
        && level.every((threshold) => typeof threshold === 'number');
    return Array.isArray(levels) && levels.length === 2 && levels.every(isLevel) ? levels : null;
}

function Threshold({ value, disabledBy }) {
    if (value === disabledBy) {
        return <span className="text-muted">non contrôlé</span>;
    }
    return value.toLocaleString('fr-FR');
}

/**
 * Seuils de complexité géométrique (option complexity-tolerance) : avertissement et erreur par critère.
 * Rien si la valeur ne peut pas être lue (elle est affichée telle quelle à côté du nom du paramètre).
 *
 * @param {object} props
 * @param {string} props.value valeur de l'option, telle qu'envoyée à l'API
 */
function ComplexityTolerance({ value }) {
    const levels = parseComplexityTolerance(value);
    if (!levels) {
        return null;
    }
    const [warning, error] = levels;
    return (
        <table className="complexity-tolerance">
            {/* same label column as the other arguments, then a filler column */}
            <colgroup>
                <col className="complexity-tolerance__label" />
                <col className="complexity-tolerance__level" />
                <col className="complexity-tolerance__level" />
                <col />
            </colgroup>
            <thead>
                <tr>
                    <th scope="col">Seuil</th>
                    <th scope="col">Avertissement</th>
                    <th scope="col">Erreur</th>
                    <td aria-hidden="true"></td>
                </tr>
            </thead>
            <tbody>
                {THRESHOLDS.map(({ label, disabledBy }, index) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        <td><Threshold value={warning[index]} disabledBy={disabledBy} /></td>
                        <td><Threshold value={error[index]} disabledBy={disabledBy} /></td>
                        <td aria-hidden="true"></td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default ComplexityTolerance;

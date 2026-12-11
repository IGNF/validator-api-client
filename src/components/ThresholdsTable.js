import React from 'react';

import { THRESHOLD_OPTIONS, parseThresholds } from '../data/thresholds';

function Threshold({ value, disabledBelow }) {
    if (disabledBelow !== undefined && value < disabledBelow) {
        return <span className="text-muted">non contrôlé</span>;
    }
    return value.toLocaleString('fr-FR');
}

/**
 * Seuils d'une option à deux niveaux (complexity-tolerance, min-size-tolerance) : avertissement et erreur par critère.
 * Rien si la valeur ne peut pas être lue (elle est affichée telle quelle à côté du nom du paramètre).
 *
 * @param {object} props
 * @param {string} props.name nom de l'option
 * @param {string} props.value valeur de l'option, telle qu'envoyée à l'API
 */
function ThresholdsTable({ name, value }) {
    const levels = parseThresholds(name, value);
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
                {THRESHOLD_OPTIONS[name].thresholds.map(({ label, disabledBelow }, index) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        <td><Threshold value={warning[index]} disabledBelow={disabledBelow} /></td>
                        <td><Threshold value={error[index]} disabledBelow={disabledBelow} /></td>
                        <td aria-hidden="true"></td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default ThresholdsTable;

import React from 'react';

import { ARGUMENT_GROUPS, describeArgument, rawValue } from '../data/validationArguments';
import ComplexityTolerance, { parseComplexityTolerance } from './ComplexityTolerance';
import ModelLink from './ModelLink';

import './ValidationArguments.css';

/**
 * Technical name of the argument, with its value as sent to the API in the tooltip.
 */
function TechnicalName({ name, value }) {
    return <code className="validation-arguments__name" title={`${name} = ${rawValue(value)}`}>{name}</code>;
}

function ArgumentValue({ name, value, argument }) {
    if (name === 'model' && typeof value === 'string') {
        return <ModelLink url={value} />;
    }
    return (
        <>
            {argument.format(value)}
            {argument.unit && <span className="text-muted"> {argument.unit}</span>}
            {argument.note && <span className="text-muted"> ({argument.note})</span>}
        </>
    );
}

function ArgumentRow({ name, value, argument }) {
    return (
        <tr>
            <th scope="row">
                <span className={argument.description ? 'validation-arguments__label' : undefined} title={argument.description}>
                    {argument.label}
                </span>
            </th>
            <td><ArgumentValue name={name} value={value} argument={argument} /></td>
            <td className="validation-arguments__technical"><TechnicalName name={name} value={value} /></td>
        </tr>
    );
}

/**
 * Group of arguments : a heading, then the arguments (the complexity thresholds detailed in a table).
 */
function ArgumentGroup({ group, entries }) {
    const [complexity] = entries.filter(([name, value]) => name === 'complexity-tolerance'
        && typeof value === 'string'
        && parseComplexityTolerance(value) !== null);
    const rows = entries.filter((entry) => entry !== complexity);
    return (
        <section className="validation-arguments__group">
            <h3 className="validation-arguments__heading">
                <span title={complexity ? describeArgument(complexity[0]).description : undefined}>{group.label}</span>
                {complexity && <TechnicalName name={complexity[0]} value={complexity[1]} />}
            </h3>
            {complexity && <ComplexityTolerance value={complexity[1]} />}
            {rows.length > 0 && (
                <table className="validation-arguments__table">
                    <tbody>
                        {rows.map(([name, value, argument]) => (
                            <ArgumentRow key={name} name={name} value={value} argument={argument} />
                        ))}
                    </tbody>
                </table>
            )}
        </section>
    );
}

/**
 * Paramètres d'une validation, regroupés par thème : libellé, valeur lisible et nom technique
 * (description et valeur envoyée à l'API en info-bulle), seuils de complexité détaillés.
 *
 * @param {Object} args paramètres, les valeurs undefined sont ignorées (non envoyées)
 */
function ValidationArguments({ args }) {
    const entries = Object.entries(args)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => [name, value, describeArgument(name)])
        .sort(([, , a], [, , b]) => a.order - b.order);
    const groups = ARGUMENT_GROUPS
        .map((group) => ({ group, entries: entries.filter(([, , argument]) => argument.group === group.id) }))
        .filter(({ entries }) => entries.length > 0);
    if (groups.length === 0) {
        return null;
    }
    return (
        <div className="validation-arguments">
            {groups.map(({ group, entries }) => (
                <ArgumentGroup key={group.id} group={group} entries={entries} />
            ))}
        </div>
    );
}

export default ValidationArguments;

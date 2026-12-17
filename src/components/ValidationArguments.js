import React from 'react';

import { ARGUMENT_GROUPS, describeArgument, rawValue } from '../data/validationArguments';
import { THRESHOLD_OPTIONS, parseThresholds } from '../data/thresholds';
import ThresholdsTable from './ThresholdsTable';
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
 * Thresholds of an option with two levels (complexity-tolerance, min-size-tolerance) : detailed in a table
 * if the value can be read.
 */
function ThresholdsBlock({ name, value, argument }) {
    return (
        <div className="validation-arguments__thresholds">
            <div className="validation-arguments__thresholds-title">
                <span className="validation-arguments__label" title={argument.description}>{argument.label}</span>
                <TechnicalName name={name} value={value} />
            </div>
            <ThresholdsTable name={name} value={value} />
        </div>
    );
}

const isReadableThresholds = (name, value) => name in THRESHOLD_OPTIONS
    && typeof value === 'string' && parseThresholds(name, value) !== null;

/**
 * Group of arguments : a heading, then the arguments (the thresholds detailed in tables).
 */
function ArgumentGroup({ group, entries }) {
    const thresholds = entries.filter(([name, value]) => isReadableThresholds(name, value));
    const rows = entries.filter((entry) => !thresholds.includes(entry));
    return (
        <section className="validation-arguments__group">
            <h3 className="validation-arguments__heading">
                <span>{group.label}</span>
            </h3>
            {thresholds.map(([name, value, argument]) => (
                <ThresholdsBlock key={name} name={name} value={value} argument={argument} />
            ))}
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
 * (description et valeur envoyée à l'API en info-bulle), seuils détaillés dans des tableaux.
 *
 * @param {Object} args paramètres, les valeurs undefined sont ignorées (non envoyées)
 */
function ValidationArguments({ args }) {
    const entries = Object.keys(args)
        .filter((name) => args[name] !== undefined)
        .map((name) => [name, args[name], describeArgument(name)])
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

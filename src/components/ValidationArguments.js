import React, { useState } from 'react';

import { ARGUMENT_GROUPS, describeArgument, rawValue } from '../data/validationArguments';
import { THRESHOLD_OPTIONS, parseThresholds } from '../data/thresholds';
import ArgumentEditor from './ArgumentEditor';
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

/**
 * Button opening the editor of an argument (only if the arguments can be edited).
 */
function EditButton({ label, modified, open, onClick }) {
    return (
        <button type="button" className="btn btn--sm validation-arguments__edit" aria-label={`Paramétrer ${label}`}
            aria-expanded={open} onClick={onClick}>
            Paramétrer{modified && <span className="validation-arguments__modified"> (modifié)</span>}
        </button>
    );
}

function Editor({ name, value, argument, edit }) {
    return (
        <ArgumentEditor
            name={name}
            value={value}
            argument={argument}
            modified={edit.isModified(name)}
            onApply={(next) => edit.apply(name, next)}
            onReset={() => edit.reset(name)}
            onCancel={edit.close}
        />
    );
}

function ArgumentRow({ name, value, argument, edit }) {
    const editable = edit && argument.editor;
    const open = editable && edit.opened === name;
    return (
        <>
            <tr>
                <th scope="row">
                    <span className={argument.description ? 'validation-arguments__label' : undefined} title={argument.description}>
                        {argument.label}
                    </span>
                </th>
                <td>
                    {value === undefined
                        ? <span className="text-muted">non défini</span>
                        : <ArgumentValue name={name} value={value} argument={argument} />}
                </td>
                <td className="validation-arguments__technical">
                    {editable && (
                        <EditButton label={argument.label} modified={edit.isModified(name)} open={open}
                            onClick={() => edit.toggle(name)} />
                    )}
                    {value !== undefined && <TechnicalName name={name} value={value} />}
                </td>
            </tr>
            {open && (
                <tr>
                    <td colSpan="3"><Editor name={name} value={value} argument={argument} edit={edit} /></td>
                </tr>
            )}
        </>
    );
}

/**
 * Thresholds of an option with two levels (complexity-tolerance, min-size-tolerance) : detailed in a table
 * if the value can be read.
 */
function ThresholdsBlock({ name, value, argument, edit }) {
    const editable = edit && argument.editor;
    const open = editable && edit.opened === name;
    return (
        <div className="validation-arguments__thresholds">
            <div className="validation-arguments__thresholds-title">
                <span className="validation-arguments__label" title={argument.description}>{argument.label}</span>
                <span>
                    {editable && (
                        <EditButton label={argument.label} modified={edit.isModified(name)} open={open}
                            onClick={() => edit.toggle(name)} />
                    )}
                    {value !== undefined && <TechnicalName name={name} value={value} />}
                </span>
            </div>
            {value === undefined && <p className="text-muted validation-arguments__undefined">non défini : aucun contrôle</p>}
            {value !== undefined && <ThresholdsTable name={name} value={value} />}
            {open && <Editor name={name} value={value} argument={argument} edit={edit} />}
        </div>
    );
}

const isReadableThresholds = (name, value) => name in THRESHOLD_OPTIONS
    && (value === undefined || (typeof value === 'string' && parseThresholds(name, value) !== null));

/**
 * Group of arguments : a heading, then the arguments (the thresholds detailed in tables).
 */
function ArgumentGroup({ group, entries, edit }) {
    const thresholds = entries.filter(([name, value]) => isReadableThresholds(name, value));
    const rows = entries.filter((entry) => !thresholds.includes(entry));
    return (
        <section className="validation-arguments__group">
            <h3 className="validation-arguments__heading">
                <span>{group.label}</span>
            </h3>
            {thresholds.map(([name, value, argument]) => (
                <ThresholdsBlock key={name} name={name} value={value} argument={argument} edit={edit} />
            ))}
            {rows.length > 0 && (
                <table className="validation-arguments__table">
                    <tbody>
                        {rows.map(([name, value, argument]) => (
                            <ArgumentRow key={name} name={name} value={value} argument={argument} edit={edit} />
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
 * Avec `onChange`, un bouton « Paramétrer » permet de modifier chaque paramètre modifiable.
 *
 * @param {Object} args paramètres, les valeurs undefined sont ignorées (non envoyées)
 * @param {function} [onChange] appelée avec le nom du paramètre et sa nouvelle valeur
 * @param {function} [onReset] appelée avec le nom du paramètre pour rétablir sa valeur par défaut
 * @param {string[]} [modified] noms des paramètres dont la valeur diffère de la valeur par défaut
 * @param {string[]} [optional] noms des paramètres modifiables affichés même sans valeur (non envoyés)
 */
function ValidationArguments({ args, onChange, onReset, modified = [], optional = [] }) {
    const [opened, setOpened] = useState(null);
    const editable = typeof onChange === 'function';
    const edit = editable ? {
        opened,
        isModified: (name) => modified.includes(name),
        toggle: (name) => setOpened(opened === name ? null : name),
        close: () => setOpened(null),
        apply: (name, value) => {
            onChange(name, value);
            setOpened(null);
        },
        reset: (name) => {
            onReset(name);
            setOpened(null);
        }
    } : null;

    const names = [...new Set([...Object.keys(args), ...(editable ? optional : [])])];
    const entries = names
        .filter((name) => args[name] !== undefined || (editable && optional.includes(name)))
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
                <ArgumentGroup key={group.id} group={group} entries={entries} edit={edit} />
            ))}
        </div>
    );
}

export default ValidationArguments;

import React, { useState } from 'react';

import { THRESHOLD_OPTIONS, checkThresholds, formatThresholds, parseThresholds, readThresholds } from '../data/thresholds';

/*
 * Empty levels of a threshold option : nothing is checked (-1).
 */
const unchecked = (name) => [0, 1].map(() => THRESHOLD_OPTIONS[name].thresholds.map(() => '-1'));

// A select option is a value, or { value, label } when the label differs from the value
const selectOption = (option) => (typeof option === 'string' ? { value: option, label: option } : option);

function ThresholdsEditor({ name, value, onDraft }) {
    const { thresholds } = THRESHOLD_OPTIONS[name];
    const [texts, setTexts] = useState(() => (parseThresholds(name, value) || unchecked(name))
        .map((level) => level.map(String)));

    const change = (levelIndex, index, text) => {
        const next = texts.map((level) => [...level]);
        next[levelIndex][index] = text;
        setTexts(next);
        onDraft(() => {
            const result = readThresholds(name, next);
            return result.error
                ? result
                : { value: formatThresholds(result.levels), warnings: checkThresholds(name, result.levels) };
        });
    };

    return (
        <table className="argument-editor__thresholds">
            <thead>
                <tr>
                    <th scope="col">Seuil</th>
                    <th scope="col">Avertissement</th>
                    <th scope="col">Erreur</th>
                </tr>
            </thead>
            <tbody>
                {thresholds.map(({ label }, index) => (
                    <tr key={label}>
                        <th scope="row">{label}</th>
                        {[0, 1].map((levelIndex) => (
                            <td key={levelIndex}>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    className="form-control"
                                    aria-label={`${label} - ${levelIndex === 0 ? 'avertissement' : 'erreur'}`}
                                    value={texts[levelIndex][index]}
                                    onChange={(event) => change(levelIndex, index, event.target.value)}
                                />
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/**
 * Initial draft of the editor : a function reading the typed value ({value} or {error}).
 */
function initialDraft(name, value, argument) {
    const { editor } = argument;
    if (editor.type === 'thresholds') {
        const levels = parseThresholds(name, value) || unchecked(name).map((level) => level.map(Number));
        return () => ({ value: formatThresholds(levels), warnings: checkThresholds(name, levels) });
    }
    return () => ({ value });
}

/**
 * Editor of the value of an argument, with a "Valider" button (the value is checked before being applied),
 * "Annuler" and, if the value was changed, "Rétablir la valeur par défaut".
 *
 * @param {object} props
 * @param {string} props.name argument name
 * @param {*} props.value current value (undefined if not set)
 * @param {object} props.argument description (see describeArgument)
 * @param {boolean} props.modified true if the value differs from the default one of the standard
 * @param {function} props.onApply called with the new value
 * @param {function} props.onReset called to restore the default value
 * @param {function} props.onCancel called to close the editor
 */
function ArgumentEditor({ name, value, argument, modified, onApply, onReset, onCancel }) {
    const { editor } = argument;
    const [current, setCurrent] = useState(value);
    const [draft, setDraft] = useState(() => initialDraft(name, value, argument));
    const [error, setError] = useState(null);
    // doubtful values are accepted, but pointed out
    const warnings = draft().warnings || [];

    const setValue = (next) => {
        setCurrent(next);
        setDraft(() => () => ({ value: next }));
    };

    const apply = () => {
        const result = draft();
        if (result.error) {
            setError(result.error);
            return;
        }
        setError(null);
        onApply(result.value);
    };

    let input = null;
    if (editor.type === 'thresholds') {
        input = <ThresholdsEditor name={name} value={value} onDraft={(read) => setDraft(() => read)} />;
    } else if (editor.type === 'boolean') {
        input = (
            <select className="form-control" aria-label={argument.label} value={String(current === true)}
                onChange={(event) => setValue(event.target.value === 'true')}>
                <option value="true">{argument.format(true)}</option>
                <option value="false">{argument.format(false)}</option>
            </select>
        );
    } else if (editor.type === 'select') {
        input = (
            <select className="form-control" aria-label={argument.label} value={current === undefined ? selectOption(editor.options[0]).value : current}
                onChange={(event) => setValue(event.target.value)}>
                {editor.options.map(selectOption).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
        );
    } else if (editor.type === 'number') {
        input = (
            <input type="number" className="form-control" aria-label={argument.label} min={editor.min} max={editor.max} step="1"
                value={current === undefined || Number.isNaN(current) ? '' : current}
                onChange={(event) => {
                    const text = event.target.value;
                    setCurrent(text === '' ? NaN : Number(text));
                    setDraft(() => () => {
                        const number = text === '' ? NaN : Number(text);
                        if (!Number.isInteger(number) || number < editor.min || number > editor.max) {
                            return { error: `« ${argument.label} » : saisir un nombre entier entre ${editor.min} et ${editor.max}` };
                        }
                        return { value: number };
                    });
                }} />
        );
    }

    return (
        <div className="argument-editor">
            {input}
            {warnings.map((warning) => (
                <div key={warning} className="alert alert-warning argument-editor__error" role="status">{warning}</div>
            ))}
            {error && <div className="alert alert-danger argument-editor__error" role="alert">{error}</div>}
            <div className="argument-editor__actions">
                <button type="button" className="btn btn--plain btn--primary btn--sm" onClick={apply}>Valider</button>
                <button type="button" className="btn btn--sm" onClick={onCancel}>Annuler</button>
                {modified && (
                    <button type="button" className="btn btn--sm" onClick={onReset}>Rétablir la valeur par défaut</button>
                )}
            </div>
        </div>
    );
}

export default ArgumentEditor;

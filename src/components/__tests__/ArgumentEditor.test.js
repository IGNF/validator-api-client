import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ValidationArguments from '../ValidationArguments';

const PPR_MIN_SIZE = '[[-1, -1, -1], [1, 1, 25]]';

function renderArguments(args, extra = {}) {
    const onChange = jest.fn();
    const onReset = jest.fn();
    render(<ValidationArguments args={args} onChange={onChange} onReset={onReset}
        optional={['complexity-tolerance', 'min-size-tolerance']} {...extra} />);
    return { onChange, onReset };
}

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('ArgumentEditor (via the "Paramétrer" buttons)', () => {
    it('has no button when the arguments are read only', () => {
        render(<ValidationArguments args={{ 'min-size-tolerance': PPR_MIN_SIZE }} />);

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('shows the options that are not defined, to set them', () => {
        renderArguments({ plugins: 'CNIG' });

        expect(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Paramétrer Seuils de complexité' })).toBeInTheDocument();
        expect(screen.getAllByText('non défini : aucun contrôle')).toHaveLength(2);
        // no button for the arguments that can not be changed
        expect(screen.queryByRole('button', { name: /Modèle/ })).not.toBeInTheDocument();
    });

    it('sets "no plugin" to override the default plugin of the model', () => {
        const { onChange } = renderArguments({ plugins: 'CNIG' });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Plugins' }));
        expect(screen.getByRole('option', { name: 'Aucun plugin' })).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText('Plugins'), { target: { value: 'NONE' } });
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

        expect(onChange).toHaveBeenCalledWith('plugins', 'NONE');
    });

    it('edits the minimal size thresholds', () => {
        const { onChange } = renderArguments({ 'min-size-tolerance': PPR_MIN_SIZE });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        type('Aire minimale d\'un polygone (m²) - avertissement', '100');
        type('Longueur minimale d\'un linéaire (m) - avertissement', '5');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

        expect(onChange).toHaveBeenCalledWith('min-size-tolerance', '[[-1, 5, 100], [1, 1, 25]]');
    });

    it('starts from "not checked" for an option that is not defined', () => {
        const { onChange } = renderArguments({});

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        type('Aire minimale d\'un polygone (m²) - erreur', '25');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

        expect(onChange).toHaveBeenCalledWith('min-size-tolerance', '[[-1, -1, -1], [-1, -1, 25]]');
    });

    it('does not apply a value that the validator would reject', () => {
        const { onChange } = renderArguments({ 'min-size-tolerance': PPR_MIN_SIZE });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        type('Aire minimale d\'un polygone (m²) - erreur', 'NaN');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

        expect(screen.getByRole('alert')).toHaveTextContent('saisir un nombre');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('edits the complexity thresholds, counts being whole numbers', () => {
        const { onChange } = renderArguments({ 'complexity-tolerance': '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]' });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de complexité' }));
        type('Parties maximum - erreur', '1000.5');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(screen.getByRole('alert')).toHaveTextContent('entier');

        type('Parties maximum - erreur', '2000');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenCalledWith('complexity-tolerance', '[[-1, 500, 500, 0.1, 50000], [200000, 2000, 1000, 10, 50000]]');
    });

    it('closes the editor without applying on cancel', () => {
        const { onChange } = renderArguments({ 'min-size-tolerance': PPR_MIN_SIZE });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

        expect(screen.queryByRole('button', { name: 'Valider' })).not.toBeInTheDocument();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('restores the default value of a modified argument', () => {
        const { onReset } = renderArguments({ 'min-size-tolerance': PPR_MIN_SIZE }, { modified: ['min-size-tolerance'] });

        expect(screen.getByText('(modifié)')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.click(screen.getByRole('button', { name: 'Rétablir la valeur par défaut' }));

        expect(onReset).toHaveBeenCalledWith('min-size-tolerance');
    });

    it('edits a boolean, a whole number and an encoding', () => {
        const { onChange } = renderArguments({ 'dgpr-skip-inclusion': true, 'dgpr-tolerance': 10, encoding: 'UTF-8' });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Contrôle d\'inclusion entre scénarios' }));
        type('Contrôle d\'inclusion entre scénarios', 'false');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenLastCalledWith('dgpr-skip-inclusion', false);

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Tolérance de comparaison' }));
        type('Tolérance de comparaison', '1.5');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(screen.getByRole('alert')).toHaveTextContent('nombre entier');
        type('Tolérance de comparaison', '5');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenLastCalledWith('dgpr-tolerance', 5);

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Encodage' }));
        type('Encodage', 'LATIN1');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenLastCalledWith('encoding', 'LATIN1');
    });

    it('points out inconsistent thresholds but still applies them', () => {
        const { onChange } = renderArguments({ 'min-size-tolerance': PPR_MIN_SIZE });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        type('Aire minimale d\'un polygone (m²) - avertissement', '10');
        expect(screen.getByRole('status')).toHaveTextContent(/Aire minimale.*inférieur/);

        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenCalledWith('min-size-tolerance', '[[-1, -1, 10], [1, 1, 25]]');
    });

    it('bounds the whole numbers like the API', () => {
        const { onChange } = renderArguments({ 'max-errors': 30 });

        fireEvent.click(screen.getByRole('button', { name: 'Paramétrer Erreurs reportées par code' }));
        type('Erreurs reportées par code', '100000');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(screen.getByRole('alert')).toHaveTextContent('entre 1 et 10000');
        type('Erreurs reportées par code', '0');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).not.toHaveBeenCalled();

        type('Erreurs reportées par code', '500');
        fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
        expect(onChange).toHaveBeenCalledWith('max-errors', 500);
    });
});

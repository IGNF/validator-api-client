import React from 'react';
import { render, screen, within } from '@testing-library/react';

import ValidationArguments from '../ValidationArguments';

const DGPR_COMPLEXITY = '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]';

const row = (label) => screen.getByText(label).closest('tr');
const headings = () => screen.getAllByRole('heading').map((heading) => heading.firstChild.textContent);

describe('ValidationArguments', () => {
    it('groups the arguments, with their label, readable value and technical name', () => {
        render(<ValidationArguments args={{
            'dgpr-tolerance': 10,
            'dgpr-skip-inclusion': true,
            'dgpr-safe-simplify': true,
            'complexity-tolerance': DGPR_COMPLEXITY,
            encoding: 'LATIN1',
            plugins: 'DGPR',
        }} />);

        expect(headings()).toEqual(['Général', 'Plugin DGPR', 'Complexité et taille des géométries']);
        expect(row('Plugins')).toHaveTextContent(/^PluginsDGPRplugins$/);
        expect(row('Encodage')).toHaveTextContent(/^EncodageLATIN1encoding$/);
        expect(row('Tolérance de comparaison')).toHaveTextContent('10 unités de la projection');
        expect(row('Contrôle d\'inclusion entre scénarios')).toHaveTextContent('désactivé');
        expect(row('Simplification préservant la topologie')).toHaveTextContent('oui (déprécié, sans effet)');
    });

    it('describes the argument and gives its value as sent to the API in tooltips', () => {
        render(<ValidationArguments args={{ 'dgpr-skip-inclusion': true }} />);

        expect(screen.getByText('Contrôle d\'inclusion entre scénarios')).toHaveAttribute('title', expect.stringMatching(/DGPR_INOND_INCLUSION/));
        expect(screen.getByText('dgpr-skip-inclusion')).toHaveAttribute('title', 'dgpr-skip-inclusion = true');
    });

    it('renders the model as a link with its repository and name', () => {
        const url = 'https://ignf.github.io/validator-config-ppr/config/cnig_PPR_v1.0_geopackage/files.json';
        render(<ValidationArguments args={{ model: url }} />);

        expect(row('Modèle')).toHaveTextContent('validator-config-ppr › cnig_PPR_v1.0_geopackage');
        expect(screen.getByText('cnig_PPR_v1.0_geopackage').closest('a')).toHaveAttribute('href', url);
    });

    it('details the complexity thresholds in their group', () => {
        render(<ValidationArguments args={{ 'complexity-tolerance': DGPR_COMPLEXITY }} />);

        const group = screen.getByRole('heading').closest('section');
        expect(within(group).getByText('complexity-tolerance')).toHaveAttribute('title', `complexity-tolerance = ${DGPR_COMPLEXITY}`);
        expect(within(group).getByText('Sommets maximum')).toBeInTheDocument();
    });

    it('renders an unreadable complexity value as is', () => {
        render(<ValidationArguments args={{ 'complexity-tolerance': 'not json' }} />);

        expect(row('Seuils de complexité')).toHaveTextContent('not json');
        expect(screen.queryByText('Sommets maximum')).not.toBeInTheDocument();
    });

    it('renders the unknown arguments with their name, in a last group', () => {
        render(<ValidationArguments args={{ 'new-option': 3, plugins: 'CNIG' }} />);

        expect(headings()).toEqual(['Général', 'Autres paramètres']);
        expect(screen.getAllByText('new-option')[0].closest('tr')).toHaveTextContent(/^new-option3new-option$/);
    });

    it('ignores the undefined arguments, which are not sent', () => {
        render(<ValidationArguments args={{ srs: 'EPSG:2154', plugins: undefined }} />);

        expect(screen.getByText('Projection')).toBeInTheDocument();
        expect(screen.queryByText('Plugins')).not.toBeInTheDocument();
    });

    it('renders nothing without arguments', () => {
        const { container } = render(<ValidationArguments args={{ plugins: undefined }} />);

        expect(container).toBeEmptyDOMElement();
    });
});

import React from 'react';
import { render, screen, within } from '@testing-library/react';

import ComplexityTolerance, { parseComplexityTolerance } from '../ComplexityTolerance';

const GPU = '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]';

const cells = (label) => within(screen.getByText(label).closest('tr'))
    .getAllByRole('cell')
    .filter((cell) => !cell.hasAttribute('aria-hidden'))
    .map((cell) => cell.textContent.replace(/\s/g, ' '));

describe('ComplexityTolerance', () => {
    it('details the warning and error thresholds of each criterion', () => {
        render(<ComplexityTolerance value={GPU} />);

        expect(cells('Sommets maximum')).toEqual(['non contrôlé', '200 000']);
        expect(cells('Parties maximum')).toEqual(['500', '1 000']);
        expect(cells('Anneaux intérieurs maximum')).toEqual(['500', '1 000']);
        expect(cells('Densité maximale (sommets par mètre)')).toEqual(['0,1', '10']);
        expect(cells('Densité contrôlée dès (sommets par ligne ou anneau)')).toEqual(['50 000', '50 000']);
    });

    it.each([
        'not json',
        '[[1, 2, 3, 4, 5]]',
        '[[1, 2, 3, 4], [1, 2, 3, 4]]',
        '[[1, 2, 3, 4, "5"], [1, 2, 3, 4, 5]]',
    ])('renders nothing if the value can not be read : %s', (value) => {
        expect(parseComplexityTolerance(value)).toBeNull();
        const { container } = render(<ComplexityTolerance value={value} />);

        expect(container).toBeEmptyDOMElement();
    });
});

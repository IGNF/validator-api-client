import { checkThresholds, formatThresholds, parseThresholds, readThresholds } from '../thresholds';

describe('thresholds', () => {
    it('reads and formats the value sent to the API', () => {
        const value = '[[-1, -1, -1], [1, 1, 25]]';
        const levels = parseThresholds('min-size-tolerance', value);

        expect(levels).toEqual([[-1, -1, -1], [1, 1, 25]]);
        expect(formatThresholds(levels)).toBe(value);
    });

    it.each([
        ['min-size-tolerance', 'not json'],
        ['min-size-tolerance', '[[1, 2], [1, 2]]'],
        ['min-size-tolerance', '[[1, 2, 3, 4, 5], [1, 2, 3, 4, 5]]'],
        ['complexity-tolerance', '[[1, 2, 3], [1, 2, 3]]'],
        ['min-size-tolerance', '[[1, 2, "3"], [1, 2, 3]]'],
    ])('does not read %s : %s', (name, value) => {
        expect(parseThresholds(name, value)).toBeNull();
    });

    it('accepts numbers with a decimal comma', () => {
        expect(readThresholds('min-size-tolerance', [['-1', '0,5', '100'], ['-1', '1', '25']]))
            .toEqual({ levels: [[-1, 0.5, 100], [-1, 1, 25]] });
    });

    it.each([
        [['', '1', '1']],
        [['abc', '1', '1']],
        [['NaN', '1', '1']],
        [['Infinity', '1', '1']],
    ])('rejects %j (min-size-tolerance)', (warning) => {
        expect(readThresholds('min-size-tolerance', [warning, ['1', '1', '1']])).toEqual({ error: expect.stringMatching(/saisir un nombre/) });
    });

    it('rejects a count that is not a whole number or out of range (complexity-tolerance)', () => {
        const ok = ['1', '1', '1', '0.1', '1'];
        expect(readThresholds('complexity-tolerance', [['1.5', '1', '1', '0.1', '1'], ok]).error).toMatch(/entier/);
        expect(readThresholds('complexity-tolerance', [ok, ['1', '1', '1', '0.1', '3000000000']]).error).toMatch(/entier/);
        expect(readThresholds('complexity-tolerance', [ok, ok])).toEqual({ levels: [[1, 1, 1, 0.1, 1], [1, 1, 1, 0.1, 1]] });
    });

    it.each(['1e5', '0x10', '1_000', '.5', '5.', '+5', '1234567890123456'])('rejects %s : not a plain decimal', (text) => {
        expect(readThresholds('min-size-tolerance', [[text, '1', '1'], ['1', '1', '1']]).error).toMatch(/nombre/);
    });

    it('points out doubtful thresholds without rejecting them', () => {
        expect(checkThresholds('min-size-tolerance', [[-1, -1, -1], [1, 1, 25]])).toEqual([]);
        expect(checkThresholds('min-size-tolerance', [[-1, 5, 100], [-1, 1, 25]])).toEqual([]);
        expect(checkThresholds('min-size-tolerance', [[-1, -1, -1], [-1, -1, -1]])).toEqual([expect.stringMatching(/rien ne sera contrôlé/)]);
        expect(checkThresholds('min-size-tolerance', [[-1, 1, 25], [-1, 5, 100]])).toEqual([
            expect.stringMatching(/Longueur minimale.*inférieur/),
            expect.stringMatching(/Aire minimale.*inférieur/),
        ]);
        expect(checkThresholds('complexity-tolerance', [[300000, 500, 500, 0.1, 50000], [200000, 1000, 1000, 1, 50000]]))
            .toEqual([expect.stringMatching(/Sommets maximum.*dépasse/)]);
        expect(checkThresholds('complexity-tolerance', [[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 60000]])).toEqual([]);
    });
});

import { parseThresholds } from '../thresholds';

describe('thresholds', () => {
    it('reads the value sent to the API', () => {
        expect(parseThresholds('min-size-tolerance', '[[-1, -1, -1], [1, 1, 25]]')).toEqual([[-1, -1, -1], [1, 1, 25]]);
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
});

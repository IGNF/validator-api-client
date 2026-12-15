import { describeArgument } from '../validationArguments';
import { buildStandards } from '../standards';
import INDEXES from './model-indexes.json';
import { standardArguments } from '../../components/ValidationForm';

const { standards } = buildStandards(INDEXES);

describe('validationArguments', () => {
    test('every argument sent with a standard has a label and a description', () => {
        const names = new Set(standards.flatMap((standard) => Object.keys(standardArguments(standard))));
        names.add('srs');
        names.forEach((name) => {
            const argument = describeArgument(name);
            expect([name, argument.group]).not.toEqual([name, 'other']);
            expect([name, argument.description]).toEqual([name, expect.any(String)]);
        });
    });

    test.each([
        ['dgpr-skip-graph-topology', true, 'désactivé'],
        ['dgpr-skip-graph-topology', false, 'activé'],
        ['normalize', true, 'oui'],
        ['max-errors', 1000, '1 000'],
        ['unknown', false, 'non'],
        ['unknown', 'value', 'value'],
    ])('formats %s = %p', (name, value, expected) => {
        expect(describeArgument(name).format(value).replace(/\s/g, ' ')).toBe(expected);
    });
});

import { argumentsFromDefaultOptions, fetchModelArguments } from '../modelDefaults';

describe('argumentsFromDefaultOptions', () => {
    it('converts the options of a model to the arguments of the API', () => {
        expect(argumentsFromDefaultOptions({
            'complexity-tolerance': '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]',
            'plugins': 'DGPR',
            'encoding': 'LATIN1',
            'dgpr-tolerance': '10',
            'dgpr-simplify': '2',
            'dgpr-skip-inclusion': 'true',
            'dgpr-skip-graph-topology': 'false'
        })).toEqual({
            'complexity-tolerance': '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]',
            'plugins': 'DGPR',
            'encoding': 'LATIN1',
            'dgpr-tolerance': 10,
            'dgpr-simplify': 2,
            'dgpr-skip-inclusion': true,
            'dgpr-skip-graph-topology': false
        });
    });

    it('does not send what the API does not accept or what the validator applies itself', () => {
        expect(argumentsFromDefaultOptions({ 'string-all': 'LATIN1', 'future-option': 'x', 'plugins': 'NONE' })).toEqual({});
    });

    it('accepts a model without default options', () => {
        expect(argumentsFromDefaultOptions(undefined)).toEqual({});
    });
});

describe('fetchModelArguments', () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    it('reads the default options of the model once', async () => {
        global.fetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ name: 'm', defaultOptions: { encoding: 'UTF-8' } }) });

        expect(await fetchModelArguments('https://example.org/a/files.json')).toEqual({ encoding: 'UTF-8' });
        expect(await fetchModelArguments('https://example.org/a/files.json')).toEqual({ encoding: 'UTF-8' });
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('does not keep a failure', async () => {
        global.fetch.mockResolvedValueOnce({ ok: false, status: 404 });
        await expect(fetchModelArguments('https://example.org/b/files.json')).rejects.toThrow('HTTP 404');

        global.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) });
        expect(await fetchModelArguments('https://example.org/b/files.json')).toEqual({});
    });
});

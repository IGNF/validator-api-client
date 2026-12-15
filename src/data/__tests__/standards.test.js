import { buildStandards, HIDDEN, loadStandards, modelUrl, SOURCES } from '../standards';
// api/models.json of the configuration repositories, as published (validator-config-editor >= 0.3.4)
import INDEXES from './model-indexes.json';

const { standards } = buildStandards(INDEXES);
const byDir = (dir) => standards.find((standard) => standard.dir === dir);

describe('buildStandards', () => {
    test('every standard has a category, a title and the url of its files.json', () => {
        standards.forEach((standard) => {
            expect(standard.category).toBeTruthy();
            expect(standard.title).toBeTruthy();
            expect(standard.url).toMatch(/^https:\/\/ignf\.github\.io\/validator-config-[a-z]+\/config\/[^/]+\/files\.json$/);
        });
    });

    test('the url of a model is the one used so far (validations already made)', () => {
        expect(byDir('cnig_PLU_2017').url).toBe('https://ignf.github.io/validator-config-gpu/config/cnig_PLU_2017/files.json');
        expect(byDir('cnig_PPR_v1.0_geopackage').url).toBe('https://ignf.github.io/validator-config-ppr/config/cnig_PPR_v1.0_geopackage/files.json');
        expect(modelUrl('validator-config-dgpr', 'Données')).toBe('https://ignf.github.io/validator-config-dgpr/config/Donn%C3%A9es/files.json');
    });

    test('every published model is proposed, except the hidden ones', () => {
        const published = Object.values(INDEXES).flat().map((model) => model.dir);
        expect(standards.map((standard) => standard.dir).sort()).toEqual(published.filter((dir) => !HIDDEN.includes(dir)).sort());
        HIDDEN.forEach((dir) => expect(byDir(dir)).toBeUndefined());
    });

    test('a model is proposed once, in the source which lists it explicitly', () => {
        expect(standards.filter((standard) => standard.dir === 'DREAL_canalTMD_2025')).toHaveLength(1);
        expect(byDir('DREAL_canalTMD_2025').category).toBe('Canalisations');
        expect(byDir('directive_inondation_2019').category).toBe('DGPR - Directive inondation');
    });

    test('title : the one of the source, else the one of the model, else its name', () => {
        expect(byDir('DREAL_canalTMD_2025').title).toBe('Données transporteur');
        expect(byDir('cnig_SNDD_2019').title).toBe('NAVIFOREST');
        expect(byDir('directive_inondation_2019').title).toBe('Directive inondation 2019');
        const { standards: untitled } = buildStandards({ 'validator-config-pcrs': [{ dir: 'X', name: 'x' }] });
        expect(untitled[0].title).toBe('x');
    });

    test('canalisations delete the data (not an option of the validator), the others set no argument', () => {
        expect(byDir('DREAL_canalTMD_2025').defaultArguments).toEqual({ 'delete-data': true });
        standards.filter((standard) => standard.category !== 'Canalisations').forEach((standard) => {
            expect(standard.defaultArguments).toBeUndefined();
        });
    });

    test('GPU standards are grouped by document type, SUP by servitude family', () => {
        expect(byDir('cnig_PLUi_2017').category).toBe('GPU - PLUi - Plan local d\'urbanisme intercommunal');
        expect(byDir('cnig_SUP_A1_2016').category).toMatch(/^GPU - SUP_A - /);
        expect(byDir('cnig_SUP_AC4bis_2016').category).toMatch(/^GPU - SUP_AC - /);
        expect(byDir('cnig_SUP_EL10_2016').category).toMatch(/^GPU - SUP_EL - /);
        expect(standards.filter((standard) => standard.category.startsWith('GPU - Autres'))).toEqual([]);
    });

    test('a GPU model of an unknown type is still proposed', () => {
        const { standards: gpu } = buildStandards({ 'validator-config-gpu': [{ dir: 'cnig_XYZ_2030', name: 'cnig_XYZ_2030' }] });
        expect(gpu.map((standard) => standard.category)).toEqual(['GPU - Autres']);
    });

    test('GPU standards are naturally sorted within their category', () => {
        const names = standards.filter((standard) => standard.category.startsWith('GPU - SUP_A - ')).map((standard) => standard.dir);
        expect(names.indexOf('cnig_SUP_A2_2016')).toBeLessThan(names.indexOf('cnig_SUP_A10_2016'));
    });

    test('categories in the order of the sources', () => {
        const categories = [...new Set(standards.map((standard) => standard.category))];
        expect(categories.slice(0, 5)).toEqual(SOURCES.slice(0, 5).map((source) => source.label));
        expect(categories.slice(5).every((category) => category.startsWith('GPU - '))).toBe(true);
    });

    test('an unreachable repository : its categories are unavailable, the others are proposed', () => {
        const { standards: partial, unavailable } = buildStandards({ ...INDEXES, 'validator-config-dgpr': null });
        expect(unavailable).toEqual(['Canalisations', 'DGPR - Directive inondation']);
        expect(partial.some((standard) => standard.dir === 'directive_inondation_2019')).toBe(false);
        expect(partial.some((standard) => standard.dir === 'cnig_PLU_2017')).toBe(true);
    });
});

describe('loadStandards', () => {
    const repositories = [...new Set(SOURCES.map((source) => source.repository))];
    const response = (body) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

    beforeEach(() => {
        global.fetch = jest.fn((url) => {
            const repository = url.split('/')[3];
            if (repository === 'validator-config-pcrs') {
                return Promise.resolve({ ok: false, status: 404 });
            }
            return response({ version: '0.3.4', models: INDEXES[repository] });
        });
    });

    test('reads api/models.json once per repository, and reports the unreachable ones', async () => {
        const result = await loadStandards();

        const urls = global.fetch.mock.calls.map(([url]) => url).sort();
        expect(urls).toEqual(repositories.sort().map((repository) => `https://ignf.github.io/${repository}/api/models.json`));
        expect(result.unavailable).toEqual(['PCRS - Plan corps de rue simplifié']);
        expect(result.standards.some((standard) => standard.dir === 'cnig_PLU_2017')).toBe(true);
    });

    test('keeps a complete list, reads again after a failure', async () => {
        await loadStandards();
        await loadStandards();
        const calls = global.fetch.mock.calls.length;
        global.fetch.mockImplementation((url) => response({ models: INDEXES[url.split('/')[3]] }));

        expect((await loadStandards()).unavailable).toEqual([]);
        await loadStandards();
        expect(global.fetch.mock.calls.length).toBe(calls + repositories.length);
    });
});

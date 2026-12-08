import { modelSource } from '../modelSource';

describe('modelSource', () => {
    it.each([
        ['https://ignf.github.io/validator-config-gpu/config/cnig_PLU_2017/files.json', 'cnig_PLU_2017', 'validator-config-gpu'],
        ['https://ignf.github.io/validator/validator-core/src/test/resources/config-json/CNIG_PCRS_v2.0/document.json', 'CNIG_PCRS_v2.0', 'validator'],
        ['https://example.org/standard/cnig_PLU_2017.json', 'cnig_PLU_2017', 'example.org'],
        ['https://ignf.github.io/validator-config-dgpr/config/Donn%C3%A9es/files.json', 'Données', 'validator-config-dgpr'],
    ])('reads the name and the repository of %s', (url, name, repository) => {
        expect(modelSource(url)).toEqual({ name, repository });
    });

    it('keeps a value which is not an url', () => {
        expect(modelSource('cnig_PLU_2017')).toEqual({ name: 'cnig_PLU_2017', repository: null });
    });
});

import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import AuthContext from '../AuthContext';
import ValidationForm from '../ValidationForm';
import standards from '../../data/standards';
import uploadDataset from '../../api/uploadDataset';

jest.mock('../../api/uploadDataset');

function selectFile(name, size) {
    const file = new File(['PK'], name, { type: 'application/zip' });
    if (size !== undefined) {
        Object.defineProperty(file, 'size', { value: size });
    }
    fireEvent.change(document.getElementById('fileInput'), { target: { files: [file] } });
}

function renderForm() {
    return render(
        <MemoryRouter>
            <ValidationForm />
        </MemoryRouter>
    );
}

describe('ValidationForm', () => {
    beforeEach(() => {
        global.fetch = jest.fn();
        uploadDataset.mockReset();
    });

    it('warns as soon as a file with an invalid name is selected', () => {
        renderForm();

        selectFile('mon jeu de données.zip');

        expect(screen.getByText(/^Nom de fichier invalide/)).toBeInTheDocument();
    });

    it('does not upload a file with an invalid name', () => {
        renderForm();
        selectFile('..zip');

        fireEvent.submit(document.querySelector('form'));

        expect(uploadDataset).not.toHaveBeenCalled();
        expect(screen.getByText(/^Nom de fichier invalide/)).toBeInTheDocument();
    });

    it('does not upload a file larger than the maximum size', () => {
        renderForm();

        const label = document.querySelector('label[for="fileInput"]');
        expect(label).toHaveTextContent('Choisissez une archive sur votre ordinateur...Archive .zip de 300 Mo maximum.');

        selectFile('PLU_2026.zip', 512 * 1024 * 1024);
        // the label displays the selected file
        expect(label).toHaveTextContent(/^PLU_2026\.zip$/);
        expect(screen.getByText(/^Fichier trop volumineux \(512 Mo\)/)).toBeInTheDocument();

        fireEvent.submit(document.querySelector('form'));
        expect(uploadDataset).not.toHaveBeenCalled();
    });

    it('displays the error returned by the API and does not send the parameters', async () => {
        uploadDataset.mockResolvedValue({
            ok: false,
            status: 400,
            json: () => Promise.resolve({ message: 'Dataset must be in a compressed [.zip] file' }),
        });
        renderForm();
        selectFile('PLU_2026.zip');

        fireEvent.submit(document.querySelector('form'));

        expect(await screen.findByText(
            "Problème dans l'envoi du fichier : Dataset must be in a compressed [.zip] file"
        )).toBeInTheDocument();
        expect(uploadDataset).toHaveBeenCalledTimes(1);
        expect(global.fetch).not.toHaveBeenCalled();
        // no progress after an error
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('sends the default arguments of the standard without modifying them', async () => {
        const index = standards.findIndex((standard) => standard.plugins === 'DGPR');
        const defaultArguments = { ...standards[index].defaultArguments };
        uploadDataset.mockResolvedValue({ ok: true, status: 201, json: () => Promise.resolve({ uid: 'abc' }) });
        global.fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ uid: 'abc' }) });
        renderForm();
        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(index) } });
        selectFile('dgpr.zip');

        fireEvent.submit(document.querySelector('form'));

        await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain('/validations/abc');
        expect(JSON.parse(options.body)).toEqual({
            ...defaultArguments,
            srs: 'EPSG:2154',
            model: standards[index].url,
            plugins: 'DGPR',
        });
        expect(standards[index].defaultArguments).toEqual(defaultArguments);
    });

    it('sends the arguments set with the "Paramétrer" buttons, and forgets them when the standard changes', async () => {
        const index = standards.findIndex((standard) => standard.category.startsWith('PPR - '));
        uploadDataset.mockResolvedValue({ ok: true, status: 201, json: () => Promise.resolve({ uid: 'abc' }) });
        global.fetch.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ uid: 'abc' }) });
        renderForm();
        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(index) } });

        // default value of the PPR standard, then the Carto DI values
        const details = screen.getByText('Paramètres du modèle').closest('details');
        fireEvent.click(within(details).getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.change(within(details).getByLabelText('Longueur minimale d\'un linéaire (m) - avertissement'), { target: { value: '5' } });
        fireEvent.change(within(details).getByLabelText('Aire minimale d\'un polygone (m²) - avertissement'), { target: { value: '100' } });
        fireEvent.click(within(details).getByRole('button', { name: 'Valider' }));
        expect(within(details).getByText('(modifié)')).toBeInTheDocument();

        selectFile('ppr.zip');
        fireEvent.submit(document.querySelector('form'));

        await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
        expect(JSON.parse(global.fetch.mock.calls[0][1].body)['min-size-tolerance']).toBe('[[-1, 5, 100], [1, 1, 25]]');
        // the standard itself is unchanged
        expect(standards[index].defaultArguments['min-size-tolerance']).toBe('[[-1, -1, -1], [1, 1, 25]]');
    });

    it('forgets the arguments set by the user when the standard changes', () => {
        const index = standards.findIndex((standard) => standard.category.startsWith('PPR - '));
        const other = standards.findIndex((standard) => standard.plugins === 'DGPR');
        renderForm();
        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(index) } });
        const details = screen.getByText('Paramètres du modèle').closest('details');
        fireEvent.click(within(details).getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.change(within(details).getByLabelText('Aire minimale d\'un polygone (m²) - erreur'), { target: { value: '50' } });
        fireEvent.click(within(details).getByRole('button', { name: 'Valider' }));
        expect(within(details).getByText('(modifié)')).toBeInTheDocument();

        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(other) } });

        expect(within(details).queryByText('(modifié)')).not.toBeInTheDocument();
        expect(within(details).getByText('non défini : aucun contrôle')).toBeInTheDocument();
    });

    it('restores the default value of the standard', () => {
        const index = standards.findIndex((standard) => standard.category.startsWith('PPR - '));
        renderForm();
        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(index) } });
        const details = screen.getByText('Paramètres du modèle').closest('details');

        fireEvent.click(within(details).getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.change(within(details).getByLabelText('Aire minimale d\'un polygone (m²) - erreur'), { target: { value: '50' } });
        fireEvent.click(within(details).getByRole('button', { name: 'Valider' }));
        expect(within(details).getByText('(modifié)')).toBeInTheDocument();

        fireEvent.click(within(details).getByRole('button', { name: 'Paramétrer Seuils de taille minimale' }));
        fireEvent.click(within(details).getByRole('button', { name: 'Rétablir la valeur par défaut' }));

        expect(within(details).queryByText('(modifié)')).not.toBeInTheDocument();
    });

    it('displays the model and the arguments of the selected standard', () => {
        const index = standards.findIndex((standard) => standard.plugins === 'DGPR');
        renderForm();

        fireEvent.change(document.getElementById('standardSelect'), { target: { value: String(index) } });

        const details = screen.getByText('Paramètres du modèle').closest('details');
        const value = (label) => within(details).getByText(label).closest('tr').querySelectorAll('td')[0];
        expect(value('Modèle')).toHaveTextContent('validator-config-dgpr › directive_inondation_2019');
        expect(value('Modèle').querySelector('a')).toHaveAttribute('href', standards[index].url);
        expect(value('Plugins')).toHaveTextContent('DGPR');
        expect(value('Tolérance de comparaison')).toHaveTextContent('10 unités de la projection');
        expect(value('Contrôle d\'inclusion entre scénarios')).toHaveTextContent('désactivé');
        expect(within(details).getByText('Sommets maximum')).toBeInTheDocument();
        expect(within(details).queryByText('Projection')).not.toBeInTheDocument();
    });

    it('asks the anonymous users to log in when the authentication is enabled', () => {
        render(
            <MemoryRouter>
                <AuthContext.Provider value={{ loading: false, enabled: true, authenticated: false, user: null, loginUrl: '/login', logoutUrl: '/logout' }}>
                    <ValidationForm />
                </AuthContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByText('Connexion requise')).toBeInTheDocument();
        expect(screen.getByText('Se connecter')).toHaveAttribute('href', expect.stringMatching(/^\/login\?_target_path=/));
        expect(document.querySelector('form')).toBeNull();
    });

    it('waits for the current user before displaying the form', () => {
        render(
            <MemoryRouter>
                <AuthContext.Provider value={{ loading: true, enabled: false, authenticated: false, user: null }}>
                    <ValidationForm />
                </AuthContext.Provider>
            </MemoryRouter>
        );

        expect(screen.getByText('Chargement...')).toBeInTheDocument();
        expect(document.querySelector('form')).toBeNull();
    });

    it('displays the upload progress, then waits for the server', async () => {
        let onProgress;
        let resolveUpload;
        uploadDataset.mockImplementation((file, callback) => {
            onProgress = callback;
            return new Promise((resolve) => { resolveUpload = resolve; });
        });
        let resolvePatch;
        global.fetch.mockReturnValue(new Promise((resolve) => { resolvePatch = resolve; }));
        renderForm();
        selectFile('PLU_2026.zip');

        fireEvent.submit(document.querySelector('form'));

        expect(await screen.findByText("Téléversement de l'archive...")).toBeInTheDocument();
        expect(screen.getByText('0 %')).toBeInTheDocument();

        act(() => onProgress(42));
        expect(screen.getByText('42 %')).toBeInTheDocument();
        expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42');

        act(() => onProgress(100));
        expect(screen.getByText("Réception de l'archive par le serveur...")).toBeInTheDocument();

        await act(async () => resolveUpload({ ok: true, status: 201, json: () => Promise.resolve({ uid: 'abc' }) }));
        expect(screen.getByText('Envoi des paramètres de la validation...')).toBeInTheDocument();

        await act(async () => resolvePatch({ ok: true, status: 200, json: () => Promise.resolve({ uid: 'abc' }) }));
    });
});

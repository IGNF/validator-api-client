import React from 'react';

import config from '../config';
import AccessRequired from './AccessRequired';
import AuthContext from './AuthContext';
import Loading from './Loading';
import UploadProgress from './UploadProgress';
import ValidationArguments from './ValidationArguments';
import readJsonResponse from '../api/readJsonResponse';
import uploadDataset from '../api/uploadDataset';
import { formatSize, getFileSizeError, getFilenameError } from '../data/datasetName';
import { fetchModelArguments } from '../data/modelDefaults';
import { loadStandards } from '../data/standards';
import { OPTIONAL_ARGUMENTS } from '../data/validationArguments';

import projections from '../data/projection.json';

import { Navigate } from "react-router-dom";

import "./ValidationForm.css";

/*
 * Standards grouped by category, keeping their index in `standards` as option value.
 */
function groupStandards(standards) {
    return standards.reduce(function (groups, standard, index) {
        let group = groups.find((g) => g.label === standard.category);
        if (!group) {
            group = { label: standard.category, options: [] };
            groups.push(group);
        }
        group.options.push({ standard, index });
        return groups;
    }, []);
}

/**
 * Arguments sent to the API for a standard (except the projection chosen by the user) :
 * those of the standard, then the default options of its model (plugins, encoding, thresholds...).
 * Returns a new object : defaultArguments is shared by all the validations of the standard.
 *
 * @param {Object} standard
 * @param {Object} [modelArguments] default options of the model, as arguments (see modelDefaults.js)
 * @returns {Object}
 */
export function standardArguments(standard, modelArguments = {}) {
    return Object.assign({}, standard.defaultArguments, modelArguments, {
        model: standard.url
    });
}

/**
 * Arguments sent to the API : those of the standard, overridden by the values set by the user
 * (see the "Paramétrer" buttons).
 *
 * @param {Object} standard
 * @param {Object} overrides values set by the user, by argument name
 * @param {Object} [modelArguments] default options of the model
 * @returns {Object}
 */
export function validationArguments(standard, overrides, modelArguments = {}) {
    return Object.assign(standardArguments(standard, modelArguments), overrides);
}

/**
 * Error message if the file can't be accepted by the API (name or size), null otherwise.
 *
 * @param {File} file
 * @returns {string|null}
 */
function getFileError(file) {
    return getFilenameError(file.name) || getFileSizeError(file.size, config.maxUploadSize);
}

/**
 * Formulaire de création d'une nouvelle validation.
 */
class ValidationForm extends React.Component {
    static contextType = AuthContext;

    constructor(props) {
        super(props);

        this.state = {
            file: null,
            srs: "EPSG:2154",
            // standards read from the configuration repositories (null while loading, see standards.js)
            standards: null,
            // categories whose repository can't be read
            unavailable: [],
            standardIndex: 0,
            // arguments set by the user for the selected standard, by name
            overrides: {},
            // default options of the model of the selected standard : 'loading', 'ready' or 'unavailable'
            modelStatus: 'loading',
            modelArguments: {},
            uid: null,
            error: null,
            patience: false,
            // progress of the request (see renderProgress) : 'upload', 'arguments' or null
            step: null,
            uploadPercent: 0
        };

        this.handleSubmit = this.handleSubmit.bind(this);
        this.postFile = this.postFile.bind(this);
        this.onChangeFile = this.onChangeFile.bind(this);
        this.onChangeStandard = this.onChangeStandard.bind(this);
        this.onChangeSrs = this.onChangeSrs.bind(this);
        this.onChangeArgument = this.onChangeArgument.bind(this);
        this.onResetArgument = this.onResetArgument.bind(this);
    }

    componentDidMount() {
        loadStandards().then(({ standards, unavailable }) => {
            this.setState({ standards, unavailable });
            if (standards.length > 0) {
                this.loadModelArguments(this.state.standardIndex, standards);
            }
        });
    }

    /**
     * Selected standard, undefined while the standards are being read or if none can be read.
     */
    selectedStandard() {
        return this.state.standards ? this.state.standards[this.state.standardIndex] : undefined;
    }

    /**
     * Read the default options of the model of a standard. A late answer for a standard that is no longer
     * selected is ignored.
     */
    loadModelArguments(index, standards = this.state.standards) {
        this.setState({ modelStatus: 'loading', modelArguments: {} });
        fetchModelArguments(standards[index].url).then(
            (modelArguments) => {
                if (Number(this.state.standardIndex) === Number(index)) {
                    this.setState({ modelStatus: 'ready', modelArguments });
                }
            },
            () => {
                if (Number(this.state.standardIndex) === Number(index)) {
                    this.setState({ modelStatus: 'unavailable', modelArguments: {} });
                }
            }
        );
    }


    async handleSubmit(event) {
        event.preventDefault();

        if (!this.selectedStandard()) {
            this.setState({
                error: 'Aucun modèle de données sélectionné'
            });
            return;
        }

        if (this.state.file == null) {
            this.setState({
                error: 'Fichier non sélectionné'
            });
            return;
        }

        const fileError = getFileError(this.state.file);
        if (fileError) {
            this.setState({
                error: fileError
            });
            return;
        }

        let uid = null;
        this.setState({
            patience: true,
            error: null,
            step: 'upload',
            uploadPercent: 0
        });
        try {
            const validation = await readJsonResponse(await this.postFile());
            uid = validation.uid;
        } catch (e) {
            this.setState({
                error: `Problème dans l'envoi du fichier : ${e.message}`,
                patience: false,
                step: null
            });
            return;
        }

        this.setState({ step: 'arguments' });
        try {
            await readJsonResponse(await this.patchValidation(uid));
            this.setState({
                uid: uid,
                error: null
            });
        } catch (e) {
            this.setState({
                error: `Problème dans l'envoi des paramètres : ${e.message}`,
                patience: false,
                step: null
            });
            return;
        }
    }

    onChangeStandard(event) {
        // the values set by the user are those of the previous standard
        this.setState({
            standardIndex: event.target.value,
            overrides: {}
        });
        this.loadModelArguments(event.target.value);
    }

    onChangeArgument(name, value) {
        this.setState((state) => {
            const { [name]: removed, ...overrides } = state.overrides;
            // a value equal to the default one of the standard is not an override
            if (value === standardArguments(state.standards[state.standardIndex], state.modelArguments)[name]) {
                return { overrides };
            }
            return { overrides: { ...overrides, [name]: value } };
        });
    }

    onResetArgument(name) {
        this.setState((state) => {
            const { [name]: removed, ...overrides } = state.overrides;
            return { overrides };
        });
    }

    onChangeSrs(event) {
        this.setState({
            srs: event.target.value
        });
    }


    onChangeFile(event) {
        const file = event.target.files[0];
        // warn as soon as the file is selected if it will be rejected by the API
        this.setState({
            file: file,
            error: file ? getFileError(file) : null
        });
    }

    /**
     * Create the validation sending the file (with the upload progress).
     * @returns {Promise<{ok: boolean, status: number, json: function}>}
     */
    postFile() {
        return uploadDataset(this.state.file, (uploadPercent) => {
            this.setState({ uploadPercent });
        });
    }

    /**
     * Progress of the request : upload of the file, then waiting for the server.
     */
    renderProgress() {
        const { step, uploadPercent } = this.state;
        if (step === 'upload' && uploadPercent < 100) {
            return <UploadProgress label="Téléversement de l'archive..." percent={uploadPercent} />;
        }
        if (step === 'upload') {
            return <UploadProgress label="Réception de l'archive par le serveur..." />;
        }
        if (step === 'arguments') {
            return <UploadProgress label="Envoi des paramètres de la validation..." />;
        }
        return null;
    }

    /**
     * Send validation parameters.
     *
     * @param {string} uid
     *
     * @returns {Promise<Response>}
     */
    patchValidation(uid) {
        const url = `${config.validatorApiUrl}/validations/${uid}`;

        const standard = this.selectedStandard();
        const args = Object.assign(validationArguments(standard, this.state.overrides, this.state.modelArguments), {
            srs: this.state.srs
        });

        return fetch(url, {
            method: 'PATCH',
            body: JSON.stringify(args),
            headers: {
                'Content-Type': 'application/json'
            }
        });
    }

    /**
     * Arguments sent with the selected standard (the projection is chosen below).
     */
    renderStandard() {
        const standard = this.selectedStandard();
        if (!standard) {
            return null;
        }
        return (
            <details>
                <summary>Paramètres du modèle</summary>
                {this.state.modelStatus === 'loading' && <p className="text-muted">Lecture des options du modèle...</p>}
                {this.state.modelStatus === 'unavailable' && (
                    <p className="text-muted">
                        Options par défaut du modèle indisponibles : le validateur les appliquera lui-même, sauf celles que vous modifiez ici.
                    </p>
                )}
                <ValidationArguments
                    args={validationArguments(standard, this.state.overrides, this.state.modelArguments)}
                    onChange={this.onChangeArgument}
                    onReset={this.onResetArgument}
                    modified={Object.keys(this.state.overrides)}
                    optional={OPTIONAL_ARGUMENTS}
                />
            </details>
        );
    }

    render() {
        if (this.state.uid !== null) {
            return (
                <Navigate to={`/validation/${this.state.uid}`} />
            );
        }

        /*
         * authentication required to create a validation
         */
        const auth = this.context;
        if (auth.loading) {
            return <Loading />;
        }
        if (auth.enabled && !auth.authenticated) {
            return <AccessRequired title="Connexion requise" />;
        }

        /*
         * display form error.
         */
        let error = <span />
        if (this.state.error) {
            error = <div className="alert alert-danger">{this.state.error}</div>;
        } else if (this.state.standards && this.state.standards.length === 0) {
            error = <div className="alert alert-danger">Liste des modèles de données indisponible : réessayez plus tard.</div>;
        }
        const standards = this.state.standards || [];

        return (
            <div className="container-fluid">
                {error}

                <form onSubmit={this.handleSubmit}>
                    <div className="form-group row">
                        <label htmlFor="standardSelect" className="col-sm-4 col-form-label">Sélectionnez un modèle de données</label>
                        <div className="col-sm-8">
                            <select className="form-control" name="model" id="standardSelect" onChange={this.onChangeStandard} disabled={this.state.patience || standards.length === 0}>
                                {this.state.standards === null && <option>Chargement des modèles...</option>}
                                {groupStandards(standards).map((group) => (
                                    <optgroup key={group.label} label={group.label}>
                                        {group.options.map(({ standard, index }) => (
                                            <option key={index} value={index}>
                                                {standard.title || standard.name}
                                            </option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                            {this.state.unavailable.length > 0 && (
                                <small className="form-text text-muted">
                                    Modèles momentanément indisponibles : {this.state.unavailable.join(', ')}.
                                </small>
                            )}
                        </div>
                    </div>
                    {/* whole width : the arguments table is hard to read in the column of the select */}
                    <div className="form-group">
                        {this.renderStandard()}
                    </div>
                    <div className="form-group row">
                        <label htmlFor="srsSelect" className="col-sm-4 col-form-label">Sélectionnez la projection de vos données</label>
                        <div className="col-sm-8">
                            <select className="form-control" name="srs" id="srsSelect" onChange={this.onChangeSrs} disabled={this.state.patience}>
                                {projections.map((projection, index) => (
                                    <option key={index} value={projection.code}>{projection.code} - {projection.title}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="input-group form-group">
                        <input type="file" className="custom-file-input" id="fileInput" accept="application/zip" onChange={this.onChangeFile} disabled={this.state.patience} />
                        <label className="custom-file-label" htmlFor="fileInput" placeholder="Ouvrir...">
                            {this.state.file ? this.state.file.name : (
                                <>
                                    Choisissez une archive sur votre ordinateur...
                                    {config.maxUploadSize && (
                                        <span className="text-muted ml-2">Archive .zip de {formatSize(config.maxUploadSize)} maximum.</span>
                                    )}
                                </>
                            )}
                        </label>
                    </div>

                    <div className="form-group text-center">
                        <button type="submit" name="archive" className="btn btn--plain btn--primary btn-width--lg" disabled={this.state.patience || !this.selectedStandard() || this.state.modelStatus === 'loading'}>
                            {this.state.patience ? 'Téléversement en cours...' : 'Valider'}
                        </button>
                        {this.renderProgress()}
                    </div>
                </form>
            </div>
        )
    }
}

export default ValidationForm;

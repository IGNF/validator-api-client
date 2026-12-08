import React from 'react';

import { modelSource } from '../data/modelSource';

/**
 * Modèle sous la forme « dépôt › nom », le nom étant un lien vers sa configuration (files.json).
 *
 * @param {object} props
 * @param {string} props.url URL du modèle (files.json)
 * @param {string} [props.name] nom du modèle lu par le validateur (sinon celui de l'URL)
 */
function ModelLink({ url, name }) {
    const source = modelSource(url);
    return (
        <span className="model-link">
            {source.repository && (
                <span className="text-muted">{source.repository} › </span>
            )}
            <a className="external-link"
                target="_blank"
                rel="noopener noreferrer"
                href={url}
                title={url}>
                {name || source.name}
                <span className="icon-external-link" aria-hidden="true"></span>
            </a>
        </span>
    );
}

export default ModelLink;

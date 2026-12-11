import React from 'react';

import { parseThresholds } from '../data/thresholds';
import ThresholdsTable from './ThresholdsTable';

/**
 * Warning and error levels ([[a,b,c,d,e], [a,b,c,d,e]]), null if the value can't be read.
 *
 * @param {string} value
 * @returns {number[][]|null}
 */
export function parseComplexityTolerance(value) {
    return parseThresholds('complexity-tolerance', value);
}

/**
 * Seuils de complexité géométrique (option complexity-tolerance).
 */
function ComplexityTolerance({ value }) {
    return <ThresholdsTable name="complexity-tolerance" value={value} />;
}

export default ComplexityTolerance;

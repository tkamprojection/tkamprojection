/**
 * @file scripts/data/moon-objects/moon-phase-model.js
 * @description Derives the illuminated fraction and a debug phase label from Miriade phase angles.
 *
 * PURPOSE AND RESPONSIBILITIES:
 * - Convert the geocentric phase angle into an illuminated fraction.
 * - Classify each sample as new/full, quarter, crescent, or gibbous and determine waxing/waning.
 *
 * EXCLUSIONS:
 * - Does not fetch ephemerides, mutate its input, render UI, or provide astrological interpretation.
 *
 * DEPENDENCIES AND ARCHITECTURAL ROLE:
 * - Pure data-layer transformation used by the Moon debug presentation.
 *
 * CONSTRAINTS:
 * - Input phase angles are degrees in the inclusive range 0–180 from IMCCE Miriade.
 * - Quarter and new/full labels use small illumination thresholds for display, not event timing.
 */

import { getMoonMansionForLongitude } from './moon-mansions.js';

const PHASE_LABELS = Object.freeze({
    new: 'New Moon',
    full: 'Full Moon',
    firstQuarter: 'First quarter',
    lastQuarter: 'Last quarter',
    waxingCrescent: 'Waxing crescent',
    waxingGibbous: 'Waxing gibbous',
    waningCrescent: 'Waning crescent',
    waningGibbous: 'Waning gibbous'
});

/**
 * Derives display phase properties from ordered Miriade samples.
 *
 * Illuminated fraction follows (1 + cos(phase angle)) / 2. Waxing/waning
 * comes from the adjacent sample trend because the unsigned angle alone
 * cannot distinguish the two halves of the cycle.
 *
 * @param {Array<{timestamp: string, phaseAngleDegrees: number}>} records Ordered Moon samples.
 * @returns {Array<Object>} New records with illumination, direction, label, and glyph fields.
 * @throws {TypeError|RangeError} If records or phase angles are invalid.
 * @sideeffects None; input records are not modified.
 */
export function deriveMoonPhaseRecords(records) {
    if (!Array.isArray(records) || records.length === 0) {
        throw new TypeError('Moon phase modeling requires a non-empty records array.');
    }

    const illuminatedFractions = records.map((record, index) => {
        const angle = record?.phaseAngleDegrees;
        if (typeof angle !== 'number' || !Number.isFinite(angle) || angle < 0 || angle > 180) {
            throw new RangeError(`Moon phase angle at index ${index} must be a finite value from 0 to 180 degrees.`);
        }
        return clamp((1 + Math.cos(angle * Math.PI / 180)) / 2, 0, 1);
    });

    return records.map((record, index) => {
        const before = illuminatedFractions[Math.max(0, index - 1)];
        const after = illuminatedFractions[Math.min(records.length - 1, index + 1)];
        const waxing = records.length === 1 || after >= before;
        const illuminatedFraction = illuminatedFractions[index];
        const phaseKey = classifyPhase(illuminatedFraction, waxing);
        const mansion = typeof record?.longitude === 'number' && Number.isFinite(record.longitude)
            ? getMoonMansionForLongitude(record.longitude)
            : null;

        return {
            ...record,
            illuminatedFraction,
            waxing,
            phaseLabel: PHASE_LABELS[phaseKey],
            phaseGlyph: phaseGlyph(phaseKey),
            ...(mansion ? { mansion } : {})
        };
    });
}

function classifyPhase(fraction, waxing) {
    if (fraction <= 0.02) return 'new';
    if (fraction >= 0.98) return 'full';
    if (Math.abs(fraction - 0.5) <= 0.025) return waxing ? 'firstQuarter' : 'lastQuarter';
    if (fraction < 0.5) return waxing ? 'waxingCrescent' : 'waningCrescent';
    return waxing ? 'waxingGibbous' : 'waningGibbous';
}

function phaseGlyph(key) {
    return {
        new: '🌑',
        waxingCrescent: '🌒',
        firstQuarter: '🌓',
        waxingGibbous: '🌔',
        full: '🌕',
        waningGibbous: '🌖',
        lastQuarter: '🌗',
        waningCrescent: '🌘'
    }[key];
}

function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
}

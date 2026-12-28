/**
 * @file scripts/data/mercury-objects/mercury-ephemeris.js
 * @description TKAM.PROJECTION / Kokhav Tzevaot - Merkuriuksen IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Mercury (planet)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Merkuriukselle ominaiset kentät: kaikki numeeriset Miriade-havainnot (Dobs, VMag, Phase, Elong., muLoncosLat, muLat, RV)
 *   sekä apparent reference_frame -tarkistus ja liikesuunnan arviointi.
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class MercuryEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Mercury",
            ssoName: "Mercury",
            ssoType: "planet",
            fromIdentifier: "TKAMPROJECTION",
            displayNameFi: "Merkuriuksen",
            hebrewName: "Kokhav Tzevaot",
            defaultFilename: "tkam-mercury-ephemeris.json",
            requireApparentReferenceType: true,
            requireInpopTheory: true,
            includeResponseSourceMetadata: true,
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "Phase", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const mercuryEphemerisProvider = new MercuryEphemerisProvider();

export const loadEphemerisData = () => mercuryEphemerisProvider.loadData();
export const initializeEphemerisData = (dataset) => mercuryEphemerisProvider.initializeData(dataset);
export const getEphemerisRecords = () => mercuryEphemerisProvider.getRecords();
export const getEphemerisMetadata = () => mercuryEphemerisProvider.getMetadata();
export const saveEphemerisJsonToDevice = (filename) => mercuryEphemerisProvider.saveJsonToDevice(filename);

/**
 * Arvioi kahden havaintopisteen välisen näennäisen pituusasteen muutoksen suunnan,
 * huomioiden 0°/360° pyörähdysrajan.
 *
 * @param {number} prevLon - Edellinen pituusaste [0, 360)
 * @param {number} currLon - Nykyinen pituusaste [0, 360)
 * @returns {"DIRECT"|"RETROGRADE"|"STATIONARY_OR_ZERO"}
 */
export function evaluateMotionDirection(prevLon, currLon) {
    if (typeof prevLon !== "number" || !Number.isFinite(prevLon) || prevLon < 0 || prevLon >= 360) {
        throw new Error("TKAM.PROJECTION: Virheellinen prevLon-syöte evaluateMotionDirection-funktiolle.");
    }
    if (typeof currLon !== "number" || !Number.isFinite(currLon) || currLon < 0 || currLon >= 360) {
        throw new Error("TKAM.PROJECTION: Virheellinen currLon-syöte evaluateMotionDirection-funktiolle.");
    }

    let delta = currLon - prevLon;
    if (delta > 180) {
        delta -= 360;
    } else if (delta < -180) {
        delta += 360;
    }

    if (delta > 0) return "DIRECT";
    if (delta < 0) return "RETROGRADE";
    return "STATIONARY_OR_ZERO";
}

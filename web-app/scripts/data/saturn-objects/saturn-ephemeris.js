/**
 * @file scripts/data/saturn-objects/saturn-ephemeris.js
 * @description TKAM.PROJECTION / Shabtai Tzevaot - Saturnuksen IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Saturn (planet)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Saturnukselle ominaiset kentät: ulkoplaneetan pieni vaihekulma (Phase ≤ ~7°), aurinkoetäisyys (Elong. 0–180°),
 *   suuri etäisyys (~8–11 AU) sekä kaldealaisten planeettojen hitain ekliptinen liike (muLoncosLat, muLat, RV).
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class SaturnEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Saturn",
            ssoName: "Saturn",
            ssoType: "planet",
            fromIdentifier: "SHABTAITZEVAOT",
            displayNameFi: "Saturnuksen",
            hebrewName: "Shabtai Tzevaot",
            defaultFilename: "shabtai-tzevaot-saturn-ephemeris.json",
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "Phase", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const saturnEphemerisProvider = new SaturnEphemerisProvider();

export const loadSaturnEphemerisData = () => saturnEphemerisProvider.loadData();
export const initializeSaturnEphemerisData = (dataset) => saturnEphemerisProvider.initializeData(dataset);
export const getSaturnEphemerisRecords = () => saturnEphemerisProvider.getRecords();
export const getSaturnEphemerisMetadata = () => saturnEphemerisProvider.getMetadata();
export const saveSaturnJsonToDevice = (filename) => saturnEphemerisProvider.saveJsonToDevice(filename);

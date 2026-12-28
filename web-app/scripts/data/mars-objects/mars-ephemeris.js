/**
 * @file scripts/data/mars-objects/mars-ephemeris.js
 * @description TKAM.PROJECTION / Ma'adim Tzevaot - Marsin IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Mars (planet)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Marsille ominaiset kentät: ulkoplaneetan vaihekulma (Phase ≤ ~48°), täysi aurinkoetäisyys (Elong. 0–180°),
 *   ekliptinen pituus- ja leveysaste sekä liikenopeus (muLoncosLat, muLat, RV).
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class MarsEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Mars",
            ssoName: "Mars",
            ssoType: "planet",
            fromIdentifier: "MAADIMTZEVAOT",
            displayNameFi: "Marsin",
            hebrewName: "Ma'adim Tzevaot",
            defaultFilename: "maadim-tzevaot-mars-ephemeris.json",
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "Phase", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const marsEphemerisProvider = new MarsEphemerisProvider();

export const loadMarsEphemerisData = () => marsEphemerisProvider.loadData();
export const initializeMarsEphemerisData = (dataset) => marsEphemerisProvider.initializeData(dataset);
export const getMarsEphemerisRecords = () => marsEphemerisProvider.getRecords();
export const getMarsEphemerisMetadata = () => marsEphemerisProvider.getMetadata();
export const saveMarsJsonToDevice = (filename) => marsEphemerisProvider.saveJsonToDevice(filename);

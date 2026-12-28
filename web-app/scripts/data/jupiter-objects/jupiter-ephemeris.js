/**
 * @file scripts/data/jupiter-objects/jupiter-ephemeris.js
 * @description TKAM.PROJECTION / Tzedek Tzevaot - Jupiterin IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Jupiter (planet)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Jupiterille ominaiset kentät: ulkoplaneetan pieni vaihekulma (Phase ≤ ~12°), aurinkoetäisyys (Elong. 0–180°),
 *   etäisyys (~4–6.5 AU) sekä hidas ekliptinen liike (muLoncosLat, muLat, RV).
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class JupiterEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Jupiter",
            ssoName: "Jupiter",
            ssoType: "planet",
            fromIdentifier: "TZEDEKTZEVAOT",
            displayNameFi: "Jupiterin",
            hebrewName: "Tzedek Tzevaot",
            defaultFilename: "tzedek-tzevaot-jupiter-ephemeris.json",
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "Phase", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const jupiterEphemerisProvider = new JupiterEphemerisProvider();

export const loadJupiterEphemerisData = () => jupiterEphemerisProvider.loadData();
export const initializeJupiterEphemerisData = (dataset) => jupiterEphemerisProvider.initializeData(dataset);
export const getJupiterEphemerisRecords = () => jupiterEphemerisProvider.getRecords();
export const getJupiterEphemerisMetadata = () => jupiterEphemerisProvider.getMetadata();
export const saveJupiterJsonToDevice = (filename) => jupiterEphemerisProvider.saveJsonToDevice(filename);

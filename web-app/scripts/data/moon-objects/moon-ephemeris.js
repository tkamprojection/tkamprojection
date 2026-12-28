/**
 * @file scripts/data/moon-objects/moon-ephemeris.js
 * @description TKAM.PROJECTION / Levanah Tzevaot - Kuun IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Moon (satellite)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Kuulle ominaiset kentät: Phase (0–180°), Elong., pieni etäisyys (Dobs ~0.0025 AU), nopea ekliptinen liike.
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class MoonEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Moon",
            ssoName: "Moon",
            ssoType: "satellite",
            fromIdentifier: "LEVANAHTZEVAOT",
            displayNameFi: "Kuun",
            hebrewName: "Levanah Tzevaot",
            defaultFilename: "levanah-tzevaot-moon-ephemeris.json",
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude"],
            requiredNumericFields: ["Phase"],
            optionalNumericFields: ["Dobs", "VMag", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const moonEphemerisProvider = new MoonEphemerisProvider();

export const loadMoonEphemerisData = () => moonEphemerisProvider.loadData();
export const initializeMoonEphemerisData = (dataset) => moonEphemerisProvider.initializeData(dataset);
export const getMoonEphemerisRecords = () => moonEphemerisProvider.getRecords();
export const getMoonEphemerisMetadata = () => moonEphemerisProvider.getMetadata();
export const saveMoonJsonToDevice = (filename) => moonEphemerisProvider.saveJsonToDevice(filename);

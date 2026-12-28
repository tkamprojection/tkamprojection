/**
 * @file scripts/data/sun-objects/sun-ephemeris.js
 * @description TKAM.PROJECTION / Chamah Tzevaot - Auringon IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Sun (Miriade luokittelee tyypiksi 'planet', num: '11')
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Auringolle ominaiset kentät: Miriade ei palauta Auringolle Phase- eikä Elong.-kenttiä,
 *   joten validoija tarkistaa vain Auringon omat kentät (Longitude, Latitude, Dobs, VMag, muLoncosLat, muLat, RV).
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class SunEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Sun",
            ssoName: "Sun",
            ssoType: "planet",
            fromIdentifier: "CHAMAHTZEVAOT",
            displayNameFi: "Auringon",
            hebrewName: "Chamah Tzevaot",
            defaultFilename: "chamah-tzevaot-sun-ephemeris.json",
            hasPhaseAngle: false,
            hasElongation: false,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const sunEphemerisProvider = new SunEphemerisProvider();

export const loadSunEphemerisData = () => sunEphemerisProvider.loadData();
export const initializeSunEphemerisData = (dataset) => sunEphemerisProvider.initializeData(dataset);
export const getSunEphemerisRecords = () => sunEphemerisProvider.getRecords();
export const getSunEphemerisMetadata = () => sunEphemerisProvider.getMetadata();
export const saveSunJsonToDevice = (filename) => sunEphemerisProvider.saveJsonToDevice(filename);

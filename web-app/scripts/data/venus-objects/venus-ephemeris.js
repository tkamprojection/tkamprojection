/**
 * @file scripts/data/venus-objects/venus-ephemeris.js
 * @description TKAM.PROJECTION / Nogah Tzevaot - Venuksen IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 *
 * Koordinaatti- ja aikakonventiot:
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Venus (planet)
 * - Havaitsija (-observer): 500 (Geocenter), Teoria: INPOP, Viitetaso: Ecliptic, Aikajärjestelmä: UTC
 * - Venukselle ominaiset kentät: sisäplaneetan vaihekulma (Phase 0–180°), aurinkoetäisyys (Elong. ≤ ~48°),
 *   ekliptinen pituus- ja leveysaste sekä kirkkaus (VMag).
 */

import { MiriadeEphemerisProvider } from "../miriade-ephemeris-provider.js";

export class VenusEphemerisProvider extends MiriadeEphemerisProvider {
    constructor(overrides = {}) {
        super({
            targetName: "p:Venus",
            ssoName: "Venus",
            ssoType: "planet",
            fromIdentifier: "NOGAHTZEVAOT",
            displayNameFi: "Venuksen",
            hebrewName: "Nogah Tzevaot",
            defaultFilename: "nogah-tzevaot-venus-ephemeris.json",
            hasPhaseAngle: true,
            hasElongation: true,
            requiredStringFields: ["Longitude", "Latitude"],
            requiredNumericFields: ["Dobs", "VMag", "Phase", "Elong.", "muLoncosLat", "muLat", "RV"],
            ...overrides
        });
    }
}

export const venusEphemerisProvider = new VenusEphemerisProvider();

export const loadVenusEphemerisData = () => venusEphemerisProvider.loadData();
export const initializeVenusEphemerisData = (dataset) => venusEphemerisProvider.initializeData(dataset);
export const getVenusEphemerisRecords = () => venusEphemerisProvider.getRecords();
export const getVenusEphemerisMetadata = () => venusEphemerisProvider.getMetadata();
export const saveVenusJsonToDevice = (filename) => venusEphemerisProvider.saveJsonToDevice(filename);

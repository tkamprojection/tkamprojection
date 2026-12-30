/**
 * @file scripts/data/miriade-ephemeris-provider.js
 * @description TKAM.PROJECTION - Yhteinen oliopohjainen IMCCE Miriade -ephemerididatan perusluokka (Data Layer)
 *
 * ============================================================================
 * ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 *
 * 1. Luokan tarkoitus ja vastuut
 * - Tarjoaa yhteisen perusluokan (`MiriadeEphemerisProvider`) kaikille kaldealaisten
 *   taivaankappaleiden (Kuu, Merkurius, Venus, Aurinko, Mars, Jupiter, Saturnus)
 *   ephemerididatan tarjoajille.
 * - Poistaa toiston Miriade-kyselyiden muodostamisesta, JSON-rakenteen validoinnista,
 *   aikaleimojen ja DMS-koordinaattien muunnoksista, välimuistin atomisesta hallinnasta
 *   sekä JSON-viennistä.
 * - Jokainen alaluokka määrittää oman kohteensa (`targetName`, `ssoName`, `ssoType`),
 *   heprealaisen nimityksen (`fromIdentifier`), oletustiedostonimen sekä mahdolliset
 *   kohdekohtaiset kentät ja validoinnit (esim. Auringolla ei ole Phase/Elong.-kenttiä).
 */

import { formatISODate, parseISODate } from "../core/dates.js";
import { getISOWeekInfo } from "../core/iso-week.js";

export const DEFAULT_SCOPE_WEEKS_BEFORE = 4;
export const DEFAULT_SCOPE_WEEKS_AFTER = 4;
export const DEFAULT_SAMPLING_HOURS = 6;
export const MIRIADE_API_URL = "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php";

/**
 * Muodostaa rullaavan kalenterin kanssa yhteensopivan, resurssitehokkaan
 * Miriade-hakuvälin (oletuksena ±4 ISO-viikkoa nykyisen viikon ympärillä = 9 viikkoa = 252 näytettä / kohde).
 *
 * @param {Object} [options]
 * @param {Date} [options.anchorDate=new Date()]
 * @param {number} [options.weeksBefore=4]
 * @param {number} [options.weeksAfter=4]
 * @param {number} [options.samplingIntervalHours=6]
 * @returns {{anchorDate: string, startDate: string, endDate: string, coverageStart: string, coverageEnd: string, weeksBefore: number, weeksAfter: number, totalWeeks: number, totalDays: number, samplingIntervalHours: number, expectedRecordCount: number}}
 */
export function createEphemerisScope({
    anchorDate = new Date(),
    weeksBefore = DEFAULT_SCOPE_WEEKS_BEFORE,
    weeksAfter = DEFAULT_SCOPE_WEEKS_AFTER,
    samplingIntervalHours = DEFAULT_SAMPLING_HOURS
} = {}) {
    if (!Number.isInteger(weeksBefore) || weeksBefore < 0 || !Number.isInteger(weeksAfter) || weeksAfter < 0) {
        throw new RangeError("TKAM.PROJECTION: weeksBefore ja weeksAfter on oltava ei-negatiivisia kokonaislukuja.");
    }
    if (!Number.isInteger(samplingIntervalHours) || samplingIntervalHours <= 0 || 24 % samplingIntervalHours !== 0) {
        throw new RangeError("TKAM.PROJECTION: samplingIntervalHours on oltava 24:n jakaja.");
    }

    const anchorWeek = getISOWeekInfo(anchorDate);
    const startDateObj = parseISODate(anchorWeek.startDate);
    startDateObj.setUTCDate(startDateObj.getUTCDate() - weeksBefore * 7);

    const endDateObj = parseISODate(anchorWeek.endDate);
    endDateObj.setUTCDate(endDateObj.getUTCDate() + weeksAfter * 7);

    const startDate = formatISODate(startDateObj);
    const endDate = formatISODate(endDateObj);
    const totalWeeks = weeksBefore + 1 + weeksAfter;
    const totalDays = totalWeeks * 7;
    const samplesPerDay = 24 / samplingIntervalHours;
    const expectedRecordCount = totalDays * samplesPerDay;
    const lastHour = String(24 - samplingIntervalHours).padStart(2, "0");

    return Object.freeze({
        anchorDate: formatISODate(anchorDate),
        startDate,
        endDate,
        coverageStart: `${startDate}T00:00:00.000`,
        coverageEnd: `${endDate}T${lastHour}:00:00.000`,
        weeksBefore,
        weeksAfter,
        totalWeeks,
        totalDays,
        samplingIntervalHours,
        expectedRecordCount
    });
}

export const DEFAULT_EPHEMERIS_SCOPE = createEphemerisScope();
export const DEFAULT_COVERAGE_START = DEFAULT_EPHEMERIS_SCOPE.coverageStart;
export const DEFAULT_COVERAGE_END = DEFAULT_EPHEMERIS_SCOPE.coverageEnd;
export const DEFAULT_RECORD_COUNT = DEFAULT_EPHEMERIS_SCOPE.expectedRecordCount;

export class MiriadeEphemerisProvider {
    #cachedDataset = null;

    /**
     * @param {Object} config Kohdekohtainen Miriade-konfiguraatio
     */
    constructor(config) {
        if (!config || typeof config !== "object") {
            throw new TypeError("TKAM.PROJECTION: MiriadeEphemerisProvider vaatii konfiguraatio-olion.");
        }
        this.config = Object.freeze({
            targetName: config.targetName,
            ssoName: config.ssoName,
            ssoType: config.ssoType,
            fromIdentifier: config.fromIdentifier,
            displayNameFi: config.displayNameFi ?? config.ssoName,
            hebrewName: config.hebrewName ?? config.fromIdentifier,
            defaultFilename: config.defaultFilename ?? `${config.ssoName.toLowerCase()}-ephemeris.json`,
            coverageStart: config.coverageStart ?? DEFAULT_COVERAGE_START,
            coverageEnd: config.coverageEnd ?? DEFAULT_COVERAGE_END,
            expectedRecordCount: config.expectedRecordCount ?? DEFAULT_RECORD_COUNT,
            samplingIntervalHours: config.samplingIntervalHours ?? DEFAULT_SAMPLING_HOURS,
            requireApparentReferenceType: Boolean(config.requireApparentReferenceType),
            requireInpopTheory: Boolean(config.requireInpopTheory),
            includeResponseSourceMetadata: Boolean(config.includeResponseSourceMetadata),
            hasPhaseAngle: config.hasPhaseAngle ?? true,
            hasElongation: config.hasElongation ?? true,
            requiredStringFields: Object.freeze([...(config.requiredStringFields ?? ["Longitude"])]),
            requiredNumericFields: Object.freeze([...(config.requiredNumericFields ?? [])]),
            optionalNumericFields: Object.freeze([...(config.optionalNumericFields ?? [])])
        });
    }

    /**
     * Muodostaa Miriade-rajapinnan kyselyparametrit.
     * @returns {Object}
     */
    buildQueryParams() {
        return {
            "-name": this.config.targetName,
            "-ep": this.config.coverageStart.slice(0, 19),
            "-nbd": String(this.config.expectedRecordCount),
            "-step": `${this.config.samplingIntervalHours}h`,
            "-tscale": "UTC",
            "-observer": "500",
            "-theory": "INPOP",
            "-teph": "2",
            "-tcoor": "1",
            "-rplane": "2",
            "-mime": "json",
            "-output": "--iso",
            "-from": this.config.fromIdentifier
        };
    }

    /**
     * Hakee ephemeridiaineiston IMCCE Miriade -rajapinnasta, validoi ja tallentaa välimuistiin.
     * @returns {Promise<{metadata: Object, records: Array<Object>}>}
     */
    async loadData() {
        const searchParams = new URLSearchParams(this.buildQueryParams());
        const requestUrl = `${MIRIADE_API_URL}?${searchParams.toString()}`;

        const response = await fetch(requestUrl);
        if (!response.ok) {
            throw new Error(
                `${this.config.fromIdentifier}: ${this.config.displayNameFi} Miriade HTTP-virhe: ${response.status} ${response.statusText}`
            );
        }

        const rawJson = await response.json();
        this.initializeData(rawJson);

        return {
            metadata: this.getMetadata(),
            records: this.getRecords()
        };
    }

    /**
     * Validoi raakadatavastauksen ja alustaa sisäisen välimuistin atomisesti.
     * @param {Object} dataset
     */
    initializeData(dataset) {
        this.validateDatasetStructure(dataset);
        this.validateDatasetRecords(dataset.data);

        const normalizedRecords = dataset.data.map((record) => this.normalizeRecord(record));

        const metadata = {
            sso: deepCopyObject(dataset.sso),
            coosys: deepCopyObject(dataset.coosys),
            ephemeris: deepCopyObject(dataset.ephemeris),
            datacol: deepCopyObject(dataset.datacol),
            unit: deepCopyObject(dataset.unit),
            projectQuery: {
                targetName: this.config.targetName,
                observer: "500",
                coverageStart: this.config.coverageStart,
                coverageEnd: this.config.coverageEnd,
                samplingIntervalHours: this.config.samplingIntervalHours,
                recordCount: this.config.expectedRecordCount,
                timeScale: "UTC",
                theory: "INPOP",
                teph: "2",
                coordinateType: "1",
                referencePlane: "2",
                outputFormat: "json",
                output: "--iso",
                sourceIdentifier: this.config.fromIdentifier
            }
        };

        if (this.config.includeResponseSourceMetadata) {
            metadata.source = copyResponseMetadata(dataset);
        }

        this.#cachedDataset = {
            metadata,
            records: normalizedRecords
        };
    }

    /**
     * Normalisoi yhden Miriade-tietueen. Alaluokat voivat laajentaa tätä tarvittaessa.
     * @param {Object} record
     * @returns {Object}
     */
    normalizeRecord(record) {
        const decimalLon = convertDmsToDecimal(record.Longitude, this.config.fromIdentifier);
        const normalizedLon = normalizeLongitude(decimalLon, this.config.fromIdentifier);
        const normalizedTimestamp = record.Date.endsWith("Z") ? record.Date : `${record.Date}Z`;

        const normalized = {
            timestamp: normalizedTimestamp,
            longitude: normalizedLon
        };

        if (typeof record.Latitude === "string") {
            normalized.latitude = convertDmsToDecimal(record.Latitude, this.config.fromIdentifier);
        }
        if (record.Dobs !== undefined) {
            normalized.distanceAu = toFiniteNumber(record.Dobs, "Dobs", this.config.fromIdentifier);
        }
        if (record.VMag !== undefined) {
            normalized.apparentMagnitude = toFiniteNumber(record.VMag, "VMag", this.config.fromIdentifier);
        }
        if (this.config.hasPhaseAngle && record.Phase !== undefined) {
            normalized.phaseAngleDegrees = toFiniteNumber(record.Phase, "Phase", this.config.fromIdentifier);
        }
        if (this.config.hasElongation && record["Elong."] !== undefined) {
            normalized.solarElongationDegrees = toFiniteNumber(record["Elong."], "Elong.", this.config.fromIdentifier);
        }
        if (record.muLoncosLat !== undefined) {
            normalized.longitudeMotionArcsecPerMinute = toFiniteNumber(record.muLoncosLat, "muLoncosLat", this.config.fromIdentifier);
        }
        if (record.muLat !== undefined) {
            normalized.latitudeMotionArcsecPerMinute = toFiniteNumber(record.muLat, "muLat", this.config.fromIdentifier);
        }
        if (record.RV !== undefined) {
            normalized.radialVelocityKmPerSecond = toFiniteNumber(record.RV, "RV", this.config.fromIdentifier);
        }

        normalized.sourceRecord = deepCopyObject(record);
        return normalized;
    }

    /**
     * Palauttaa syväkopion välimuistissa olevista tietueista.
     * @returns {Array<Object>}
     */
    getRecords() {
        if (!this.#cachedDataset) {
            throw new Error(`${this.config.fromIdentifier}: ${this.config.displayNameFi} ephemerididataa ei ole alustettu.`);
        }
        return deepCopyRecords(this.#cachedDataset.records);
    }

    /**
     * Palauttaa syväkopion välimuistissa olevista metatiedoista.
     * @returns {Object}
     */
    getMetadata() {
        if (!this.#cachedDataset) {
            throw new Error(`${this.config.fromIdentifier}: ${this.config.displayNameFi} ephemerididataa ei ole alustettu.`);
        }
        return deepCopyObject(this.#cachedDataset.metadata);
    }

    /**
     * Tallentaa haetun datan JSON-tiedostona käyttäjän laitteelle.
     * @param {string} [filename]
     */
    saveJsonToDevice(filename = this.config.defaultFilename) {
        if (!this.#cachedDataset) {
            throw new Error(`${this.config.fromIdentifier}: Ei tallennettavaa dataa. Hae ephemerididata ensin.`);
        }
        const dataToSave = {
            metadata: this.getMetadata(),
            records: this.getRecords()
        };
        const jsonString = JSON.stringify(dataToSave, null, 2);
        const blob = new Blob([jsonString], { type: "application/json;charset=utf-8;" });
        const downloadUrl = URL.createObjectURL(blob);

        const downloadLink = document.createElement("a");
        downloadLink.href = downloadUrl;
        downloadLink.download = filename;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        URL.revokeObjectURL(downloadUrl);
    }

    /**
     * Validoi Miriade-vastauksen ylätason rakenteen.
     * @param {Object} dataset
     */
    validateDatasetStructure(dataset) {
        const prefix = this.config.fromIdentifier;
        if (!dataset || typeof dataset !== "object" || Array.isArray(dataset)) {
            throw new Error(`${prefix}: Miriade-vastaus kohteelle ${this.config.ssoName} ei ole kelvollinen olio.`);
        }

        const requiredObjectFields = ["sso", "coosys", "ephemeris", "datacol", "unit"];
        for (const field of requiredObjectFields) {
            if (!dataset[field] || typeof dataset[field] !== "object" || Array.isArray(dataset[field])) {
                throw new Error(`${prefix}: Pakollinen ylätason kenttä puuttuu tai ei ole olio: ${field}`);
            }
        }

        if (!dataset.data || !Array.isArray(dataset.data)) {
            throw new Error(`${prefix}: Pakollinen ylätason kenttä 'data' puuttuu tai ei ole taulukko.`);
        }

        if (dataset.sso.name !== this.config.ssoName || dataset.sso.type !== this.config.ssoType) {
            throw new Error(
                `${prefix}: Kohteen on oltava ${this.config.ssoName} ja tyypiltään ${this.config.ssoType}.`
            );
        }

        if (dataset.coosys.system !== "ec_ICRF") {
            throw new Error(`${prefix}: Koordinaatiston system-arvon on oltava 'ec_ICRF'.`);
        }

        const eph = dataset.ephemeris;
        if (typeof eph.coordinates !== "string" || eph.coordinates !== "spherical") {
            throw new Error(`${prefix}: Ephemeris coordinates -arvon on oltava 'spherical'.`);
        }
        if (!eph.reference_frame || typeof eph.reference_frame !== "object" || Array.isArray(eph.reference_frame)) {
            throw new Error(`${prefix}: Ephemeris reference_frame puuttuu tai on virheellinen.`);
        }
        if (eph.reference_frame.center !== "geocenter") {
            throw new Error(`${prefix}: Havaitsijan on oltava geocenter.`);
        }
        if (eph.reference_frame.plane !== "ecliptic") {
            throw new Error(`${prefix}: Viitetason on oltava ecliptic.`);
        }
        if (
            this.config.requireApparentReferenceType &&
            eph.reference_frame.type !== "apparent (true equator; equinoxe of the date)"
        ) {
            throw new Error(`${prefix}: Ephemeris reference_frame.type ei vastaa odotettua arvoa.`);
        }
        if (eph.time_scale !== "UTC") {
            throw new Error(`${prefix}: Aikajärjestelmän on oltava UTC.`);
        }
        if (
            this.config.requireInpopTheory &&
            (typeof eph.planetary_theory !== "string" || !eph.planetary_theory.startsWith("INPOP"))
        ) {
            throw new Error(`${prefix}: Planeettateorian on oltava merkkijono ja INPOP-perhettä.`);
        }
    }

    /**
     * Validoi tietuetaulukon määrän, aikavälin, aikaleimojen järjestyksen ja kentät.
     * @param {Array<Object>} dataRecords
     */
    validateDatasetRecords(dataRecords) {
        const prefix = this.config.fromIdentifier;
        if (dataRecords.length !== this.config.expectedRecordCount) {
            throw new Error(
                `${prefix}: Tietueiden määrä (${dataRecords.length}) ei vastaa odotettua määrää (${this.config.expectedRecordCount}).`
            );
        }

        let previousTime = -1;
        const expectedIntervalMs = this.config.samplingIntervalHours * 60 * 60 * 1000;
        const expectedStartTime = validateUTCTimestamp(this.config.coverageStart, prefix);
        const expectedEndTime = validateUTCTimestamp(this.config.coverageEnd, prefix);

        const firstRecord = dataRecords[0];
        this.validateRecordObject(firstRecord);
        const firstTime = validateUTCTimestamp(firstRecord.Date, prefix);
        if (firstTime !== expectedStartTime) {
            throw new Error(
                `${prefix}: Ensimmäinen aikaleima (${firstRecord.Date}) ei vastaa odotettua alkua (${this.config.coverageStart}).`
            );
        }

        const lastRecord = dataRecords[dataRecords.length - 1];
        this.validateRecordObject(lastRecord);
        const lastTime = validateUTCTimestamp(lastRecord.Date, prefix);
        if (lastTime !== expectedEndTime) {
            throw new Error(
                `${prefix}: Viimeinen aikaleima (${lastRecord.Date}) ei vastaa odotettua loppua (${this.config.coverageEnd}).`
            );
        }

        for (const record of dataRecords) {
            this.validateRecordObject(record);

            const currentTime = validateUTCTimestamp(record.Date, prefix);
            if (previousTime !== -1) {
                if (currentTime <= previousTime) {
                    throw new Error(
                        `${prefix}: Aikaleimat eivät ole nousevassa järjestyksessä tai sisältävät duplikaatteja: ${record.Date}`
                    );
                }
                const interval = currentTime - previousTime;
                if (interval !== expectedIntervalMs) {
                    throw new Error(`${prefix}: Poikkeava näytteenottoväli kohdassa ${record.Date}.`);
                }
            }
            previousTime = currentTime;

            for (const dmsField of this.config.requiredStringFields) {
                validateDmsStringFormat(record[dmsField], prefix);
            }
            for (const numField of this.config.requiredNumericFields) {
                toFiniteNumber(record[numField], numField, prefix);
            }
            for (const optField of this.config.optionalNumericFields) {
                if (record[optField] !== undefined && record[optField] !== null && record[optField] !== "") {
                    toFiniteNumber(record[optField], optField, prefix);
                }
            }
        }
    }

    /**
     * Validoi yksittäisen tietueen pakolliset kentät ja kohdekohtaiset rajat.
     * @param {Object} record
     */
    validateRecordObject(record) {
        const prefix = this.config.fromIdentifier;
        if (!record || typeof record !== "object" || Array.isArray(record)) {
            throw new Error(`${prefix}: Datapiste ei ole kelvollinen olio.`);
        }
        if (typeof record.Date !== "string") {
            throw new Error(`${prefix}: Tietueen 'Date' puuttuu tai ei ole merkkijono.`);
        }
        for (const field of this.config.requiredStringFields) {
            if (typeof record[field] !== "string") {
                throw new Error(`${prefix}: Tietueen '${field}' puuttuu tai ei ole merkkijono.`);
            }
        }
        for (const field of this.config.requiredNumericFields) {
            if (record[field] === undefined || record[field] === null || record[field] === "") {
                throw new Error(`${prefix}: Tietueen '${field}' puuttuu.`);
            }
        }
        if (this.config.hasPhaseAngle && record.Phase !== undefined) {
            const phaseAngle = toFiniteNumber(record.Phase, "Phase", prefix);
            if (phaseAngle < 0 || phaseAngle > 180) {
                throw new Error(`${prefix}: Vaihekulman on oltava välillä 0–180 astetta: ${phaseAngle}`);
            }
        }
    }
}

export function validateUTCTimestamp(timestampStr, prefix = "TKAM.PROJECTION") {
    if (typeof timestampStr !== "string") {
        throw new Error(`${prefix}: Aikaleiman on oltava merkkijono.`);
    }

    const regex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z?$/;
    const match = timestampStr.match(regex);
    if (!match) {
        throw new Error(`${prefix}: Virheellinen Miriade-aikaleimamuoto: ${timestampStr}`);
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = parseInt(match[6], 10);
    const ms = match[7] ? parseInt(match[7].padEnd(3, "0"), 10) : 0;

    const dateObj = new Date(0);
    dateObj.setUTCFullYear(year, month - 1, day);
    dateObj.setUTCHours(hour, minute, second, ms);

    if (
        dateObj.getUTCFullYear() !== year ||
        dateObj.getUTCMonth() + 1 !== month ||
        dateObj.getUTCDate() !== day ||
        dateObj.getUTCHours() !== hour ||
        dateObj.getUTCMinutes() !== minute ||
        dateObj.getUTCSeconds() !== second ||
        dateObj.getUTCMilliseconds() !== ms
    ) {
        throw new Error(`${prefix}: Mahdoton kalenteriaika: ${timestampStr}`);
    }

    return dateObj.getTime();
}

export function validateDmsStringFormat(dmsStr, prefix = "TKAM.PROJECTION") {
    if (typeof dmsStr !== "string") {
        throw new Error(`${prefix}: DMS-koordinaatin on oltava merkkijono.`);
    }

    const dmsRegex = /^([+-])(\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/;
    const match = dmsStr.match(dmsRegex);
    if (!match) {
        throw new Error(`${prefix}: Virheellinen DMS-koordinaattimuoto: ${dmsStr}`);
    }

    const degrees = parseInt(match[2], 10);
    const minutes = parseInt(match[3], 10);
    const seconds = parseFloat(match[4]);

    if (minutes < 0 || minutes > 59) {
        throw new Error(`${prefix}: Virheelliset minuutit DMS-arvossa: ${minutes}`);
    }
    if (seconds < 0 || seconds >= 60) {
        throw new Error(`${prefix}: Virheelliset sekunnit DMS-arvossa: ${seconds}`);
    }
    if (degrees === 360 && (minutes > 0 || seconds > 0)) {
        throw new Error(`${prefix}: Arvo 360 astetta sallitaan vain nollaminuuteilla ja -sekunneilla.`);
    }
    if (degrees > 360) {
        throw new Error(`${prefix}: Asteet ylittävät sallitun rajan: ${degrees}`);
    }
}

export function convertDmsToDecimal(dmsStr, prefix = "TKAM.PROJECTION") {
    validateDmsStringFormat(dmsStr, prefix);

    const dmsRegex = /^([+-])(\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/;
    const match = dmsStr.match(dmsRegex);

    const sign = match[1] === "-" ? -1 : 1;
    const degrees = parseFloat(match[2]);
    const minutes = parseFloat(match[3]);
    const seconds = parseFloat(match[4]);

    const decimal = sign * (degrees + minutes / 60.0 + seconds / 3600.0);
    if (!Number.isFinite(decimal)) {
        throw new Error(`${prefix}: DMS-muunnos tuotti epäkelvon arvon: ${dmsStr}`);
    }

    return decimal;
}

export function normalizeLongitude(degrees, prefix = "TKAM.PROJECTION") {
    if (typeof degrees !== "number" || !Number.isFinite(degrees)) {
        throw new Error(`${prefix}: Normalisoitavan kulman on oltava äärellinen numero.`);
    }
    let norm = degrees % 360;
    if (norm < 0) {
        norm += 360;
    }
    return norm;
}

export function toFiniteNumber(value, fieldName, prefix = "TKAM.PROJECTION") {
    const number = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(number)) {
        throw new Error(`${prefix}: Miriade-kenttä '${fieldName}' ei ole äärellinen numero.`);
    }
    return number;
}

export function copyResponseMetadata(dataset) {
    const metadata = {};
    for (const [key, value] of Object.entries(dataset)) {
        if (key !== "data") {
            metadata[key] = deepCopyObject(value);
        }
    }
    return metadata;
}

export function deepCopyRecords(records) {
    return records.map((record) => deepCopyObject(record));
}

export function deepCopyObject(obj) {
    if (!obj || typeof obj !== "object") {
        return obj;
    }
    const copy = Array.isArray(obj) ? [] : {};
    for (const key of Object.keys(obj)) {
        const val = obj[key];
        copy[key] = val && typeof val === "object" ? deepCopyObject(val) : val;
    }
    return copy;
}

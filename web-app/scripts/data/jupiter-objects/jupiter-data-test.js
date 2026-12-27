/**
 * @file scripts/data/jupiter-objects/jupiter-data-test.js
 * @description TKAM.PROJECTION / Tzedek Tzevaot - Jupiterin IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 * 
 * ============================================================================
 * ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli tarjoaa TKAM.PROJECTION-järjestelmän Tzedek Tzevaot -kokonaisuudelle
 *   Jupiterin geosentrisen, näennäisen ekliptisen pituusasteen ja Miriaden vaihekulman aineiston kiinteälle 
 *   testijaksolle (2026-11-29T00:00:00.000 – 2027-11-28T18:00:00.000) hyödyntäen 
 *   IMCCE Miriade (ephemcc) -verkkopalvelua.
 * - Moduuli vastaa Miriade-kyselyn muodostamisesta, vastauksen JSON-rakenteen validoinnista, 
 *   DMS-merkkijonojen muuntamisesta desimaaliasteiksi, UTC-aikaleimojen turvallisesta tarkistuksesta, 
 *   6 tunnin näytteenottovälistä (tasan 1460 datapistettä) sekä sisäisestä välimuistista.
 * - Moduuli EI SISÄLLÄ DOM-manipulaatiota, käyttöliittymärenderöintiä tai valaistun osuuden
 *   laskentaa. Vaihekulma säilytetään lähteen arvona erillistä mallia varten.
 * 
 * 2. Koordinaatti- ja aikakonventiot
 * - Datalähde: IMCCE Miriade (ephemcc.php)
 * - Kohde (-name): p:Jupiter (satellite)
 * - Havaitsija (-observer): 500 (Geocenter)
 * - Teoria (-theory): INPOP
 * - Ephemeridin versio (-teph): 2
 * - Koordinaatistotyyppi (-tcoor): 1 (Spherical celestial coordinates / ecliptic)
 * - Viitetaso (-rplane): 2 (Ecliptic)
 * - Aikajärjestelmä (-tscale): UTC
 * 
 * 3. Kapselointi ja tietojen muuttumattomuus
 * - Sisäinen välimuisti (`cachedJupiterDataset`) alustetaan atomisesti vasta täydellisen validoinnin jälkeen.
 * - Palautettavat tietueet ja metatiedot suojataan ulkoisilta muutoksilta syväkopioilla.
 */

let cachedJupiterDataset = null;

const JUPITER_COVERAGE_START = "2026-11-29T00:00:00.000";
const JUPITER_COVERAGE_END = "2027-11-28T18:00:00.000";
const EXPECTED_JUPITER_RECORD_COUNT = 1460;
const MIRIADE_API_URL = "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php";

/**
 * Muodostaa ja lähettää asynkronisen HTTP-kyselyn IMCCE Miriade -rajapintaan Jupiterille,
 * validoi vastauksen, alustaa sisäisen datasetin ja palauttaa turvallisen kopion.
 * 
 * @returns {Promise<Object>} Kopio alustetusta Jupiterin datasetistä (metadata ja records)
 * @throws {Error} Jos HTTP-pyyntö epäonnistuu tai validointi kaatuu
 */
export async function loadJupiterEphemerisData() {
    const queryParams = {
        "-name": "p:Jupiter",
        "-ep": "2026-11-29T00:00:00",
        "-nbd": "1460",
        "-step": "6h",
        "-tscale": "UTC",
        "-observer": "500",
        "-theory": "INPOP",
        "-teph": "2",
        "-tcoor": "1",
        "-rplane": "2",
        "-mime": "json",
        "-output": "--iso",
        "-from": "TZEDEKTZEVAOT"
    };

    const searchParams = new URLSearchParams(queryParams);
    const requestUrl = `${MIRIADE_API_URL}?${searchParams.toString()}`;

    const response = await fetch(requestUrl);
    if (!response.ok) {
        throw new Error(`TZEDEKTZEVAOT: Jupiterin Miriade HTTP-virhe: ${response.status} ${response.statusText}`);
    }

    const rawJson = await response.json();

    // Alustetaan vain onnistuneen validoinnin jälkeen (atomisuus säilyy)
    initializeJupiterEphemerisData(rawJson);
    
    return {
        metadata: getJupiterEphemerisMetadata(),
        records: getJupiterEphemerisRecords()
    };
}

/**
 * Validoi annetun Miriade-raakadatavastauksen Jupiterille ja alustaa moduulin sisäisen datasetin.
 * 
 * @param {Object} dataset - Miriade API:n palauttama raaka JSON-olio
 * @throws {Error} Jos validointi epäonnistuu
 */
export function initializeJupiterEphemerisData(dataset) {
    validateJupiterDatasetStructure(dataset);
    validateJupiterDatasetRecords(dataset.data);
    
    const normalizedRecords = [];
    for (const record of dataset.data) {
        const decimalLon = convertDmsToDecimal(record.Longitude);
        const normalizedLon = normalizeLongitude(decimalLon);
        const normalizedTimestamp = record.Date.endsWith("Z") ? record.Date : record.Date + "Z";
        normalizedRecords.push({
            timestamp: normalizedTimestamp,
            longitude: normalizedLon,
            phaseAngleDegrees: toFiniteNumber(record.Phase, 'Phase'),
            sourceRecord: deepCopyObject(record)
        });
    }

    // Atominen tallennus välimuistiin
    cachedJupiterDataset = {
        metadata: {
            sso: deepCopyObject(dataset.sso),
            coosys: deepCopyObject(dataset.coosys),
            ephemeris: deepCopyObject(dataset.ephemeris),
            datacol: deepCopyObject(dataset.datacol),
            unit: deepCopyObject(dataset.unit),
            projectQuery: {
                targetName: "p:Jupiter",
                observer: "500",
                coverageStart: JUPITER_COVERAGE_START,
                coverageEnd: JUPITER_COVERAGE_END,
                samplingIntervalHours: 6,
                recordCount: EXPECTED_JUPITER_RECORD_COUNT,
                timeScale: "UTC",
                theory: "INPOP",
                teph: "2",
                coordinateType: "1",
                referencePlane: "2",
                outputFormat: "json",
                output: "--iso",
                sourceIdentifier: "TZEDEKTZEVAOT"
            }
        },
        records: normalizedRecords
    };
}

/**
 * Palauttaa syväkopion Jupiterin sisäisistä datapisteistä.
 * 
 * @returns {Array<Object>} Kopio Jupiterin datapisteistä
 * @throws {Error} Jos datasettia ei ole alustettu
 */
export function getJupiterEphemerisRecords() {
    if (!cachedJupiterDataset) {
        throw new Error("TZEDEKTZEVAOT: Jupiterin ephemerididataa ei ole alustettu.");
    }
    return deepCopyRecords(cachedJupiterDataset.records);
}

/**
 * Palauttaa syväkopion Jupiterin aineiston metatiedoista.
 * 
 * @returns {Object} Kopio metatiedoista
 * @throws {Error} Jos datasettia ei ole alustettu
 */
export function getJupiterEphemerisMetadata() {
    if (!cachedJupiterDataset) {
        throw new Error("TZEDEKTZEVAOT: Jupiterin ephemerididataa ei ole alustettu.");
    }
    return {
        sso: deepCopyObject(cachedJupiterDataset.metadata.sso),
        coosys: deepCopyObject(cachedJupiterDataset.metadata.coosys),
        ephemeris: deepCopyObject(cachedJupiterDataset.metadata.ephemeris),
        datacol: deepCopyObject(cachedJupiterDataset.metadata.datacol),
        unit: deepCopyObject(cachedJupiterDataset.metadata.unit),
        projectQuery: deepCopyObject(cachedJupiterDataset.metadata.projectQuery)
    };
}

/**
 * Tallentaa haetun jupiterin datan JSON-tiedostona käyttäjän laitteelle.
 * 
 * @param {string} filename - Tiedoston nimi (oletus: 'tzedek-tzevaot-jupiter-ephemeris.json')
 */
export function saveJupiterJsonToDevice(filename = 'tzedek-tzevaot-jupiter-ephemeris.json') {
    if (!cachedJupiterDataset) {
        throw new Error("TZEDEKTZEVAOT: Ei tallennettavaa dataa. Hae ephemerididata ensin.");
    }
    const dataToSave = {
        metadata: getJupiterEphemerisMetadata(),
        records: getJupiterEphemerisRecords()
    };
    const jsonString = JSON.stringify(dataToSave, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    
    const downloadLink = document.createElement('a');
    downloadLink.href = downloadUrl;
    downloadLink.download = filename;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(downloadUrl);
}

/**
 * Validoi Miriade-vastauksen ylätason rakenteen ja metatiedot Jupiterille.
 * 
 * @param {Object} dataset - Validoitava datasetti
 * @throws {Error} Jos rakenne tai metatiedot ovat virheelliset
 */
function validateJupiterDatasetStructure(dataset) {
    if (!dataset || typeof dataset !== 'object' || Array.isArray(dataset)) {
        throw new Error("TZEDEKTZEVAOT: Miriade-vastaus Jupiterille ei ole kelvollinen olio.");
    }

    const requiredObjectFields = ["sso", "coosys", "ephemeris", "datacol", "unit"];
    for (const field of requiredObjectFields) {
        if (!dataset[field] || typeof dataset[field] !== 'object' || Array.isArray(dataset[field])) {
            throw new Error(`TZEDEKTZEVAOT: Pakollinen ylätason kenttä puuttuu tai ei ole olio: ${field}`);
        }
    }

    if (!dataset.data || !Array.isArray(dataset.data)) {
        throw new Error("TZEDEKTZEVAOT: Pakollinen ylätason kenttä 'data' puuttuu tai ei ole taulukko.");
    }

    if (dataset.sso.name !== "Jupiter" || dataset.sso.type !== "planet") {
        throw new Error("TZEDEKTZEVAOT: Kohteen on oltava Jupiter ja tyypiltään planet.");
    }

    if (dataset.coosys.system !== "ec_ICRF") {
        throw new Error("TZEDEKTZEVAOT: Koordinaatiston system-arvon on oltava 'ec_ICRF'.");
    }

    const eph = dataset.ephemeris;
    if (typeof eph.coordinates !== 'string' || eph.coordinates !== "spherical") {
        throw new Error("TZEDEKTZEVAOT: Ephemeris coordinates -arvon on oltava 'spherical'.");
    }
    if (!eph.reference_frame || typeof eph.reference_frame !== 'object' || Array.isArray(eph.reference_frame)) {
        throw new Error("TZEDEKTZEVAOT: Ephemeris reference_frame puuttuu tai on virheellinen.");
    }
    if (eph.reference_frame.center !== "geocenter") {
        throw new Error("TZEDEKTZEVAOT: Havaitsijan on oltava geocenter.");
    }
    if (eph.reference_frame.plane !== "ecliptic") {
        throw new Error("TZEDEKTZEVAOT: Viitetason on oltava ecliptic.");
    }
    if (eph.time_scale !== "UTC") {
        throw new Error("TZEDEKTZEVAOT: Aikajärjestelmän on oltava UTC.");
    }
}

/**
 * Validoi tarkasti Jupiterin datapisteiden määrän, alku- ja loppuajat, 
 * näytteenottovälin, aikajärjestyksen ja DMS-pituusasteet.
 * 
 * @param {Array<Object>} dataRecords - Datapisteet
 * @throws {Error} Jos havainnoissa on poikkeamia
 */
function validateJupiterDatasetRecords(dataRecords) {
    if (dataRecords.length !== EXPECTED_JUPITER_RECORD_COUNT) {
        throw new Error(`TZEDEKTZEVAOT: Tietueiden määrä (${dataRecords.length}) ei vastaa odotettua määrää (${EXPECTED_JUPITER_RECORD_COUNT}).`);
    }

    let previousTime = -1;
    const expectedIntervalMs = 6 * 60 * 60 * 1000;
    const expectedStartTime = validateUTCTimestamp(JUPITER_COVERAGE_START);
    const expectedEndTime = validateUTCTimestamp(JUPITER_COVERAGE_END);

    const firstRecord = dataRecords[0];
    validateRecordObject(firstRecord);
    const firstTime = validateUTCTimestamp(firstRecord.Date);
    if (firstTime !== expectedStartTime) {
        throw new Error(`TZEDEKTZEVAOT: Ensimmäinen aikaleima (${firstRecord.Date}) ei vastaa odotettua alkua (${JUPITER_COVERAGE_START}).`);
    }

    const lastRecord = dataRecords[dataRecords.length - 1];
    validateRecordObject(lastRecord);
    const lastTime = validateUTCTimestamp(lastRecord.Date);
    if (lastTime !== expectedEndTime) {
        throw new Error(`TZEDEKTZEVAOT: Viimeinen aikaleima (${lastRecord.Date}) ei vastaa odotettua loppua (${JUPITER_COVERAGE_END}).`);
    }

    for (const record of dataRecords) {
        validateRecordObject(record);

        const currentTime = validateUTCTimestamp(record.Date);

        if (previousTime !== -1) {
            if (currentTime <= previousTime) {
                throw new Error(`TZEDEKTZEVAOT: Aikaleimat eivät ole nousevassa järjestyksessä tai sisältävät duplikaatteja: ${record.Date}`);
            }

            const interval = currentTime - previousTime;
            if (interval !== expectedIntervalMs) {
                throw new Error(`TZEDEKTZEVAOT: Poikkeava näytteenottoväli kohdassa ${record.Date}.`);
            }
        }
        previousTime = currentTime;

        validateDmsStringFormat(record.Longitude);
    }
}

/**
 * Validoi yksittäisen tietueen rakenteen.
 * 
 * @param {Object} record - Yksittäinen tietue
 * @throws {Error} Jos tietue tai sen pakolliset kentät puuttuvat
 */
function validateRecordObject(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error("TZEDEKTZEVAOT: Datapiste ei ole kelvollinen olio.");
    }
    if (typeof record.Date !== 'string') {
        throw new Error("TZEDEKTZEVAOT: Tietueen 'Date' puuttuu tai ei ole merkkijono.");
    }
    if (typeof record.Longitude !== 'string') {
        throw new Error("TZEDEKTZEVAOT: Tietueen 'Longitude' puuttuu tai ei ole merkkijono.");
    }
    const phaseAngle = toFiniteNumber(record.Phase, 'Phase');
    if (phaseAngle < 0 || phaseAngle > 180) {
        throw new Error(`TZEDEKTZEVAOT: Vaihekulman on oltava välillä 0–180 astetta: ${phaseAngle}`);
    }
}

/**
 * Validoi Miriade-aikaleiman turvallisesti.
 * 
 * @param {string} timestampStr - Aikaleimamerkkijono
 * @returns {number} UTC-aikaleima millisekunteina
 * @throws {Error} Jos aikaleima on virheellinen
 */
function validateUTCTimestamp(timestampStr) {
    if (typeof timestampStr !== 'string') {
        throw new Error("TZEDEKTZEVAOT: Aikaleiman on oltava merkkijono.");
    }

    const regex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z?$/;
    const match = timestampStr.match(regex);
    if (!match) {
        throw new Error(`TZEDEKTZEVAOT: Virheellinen Miriade-aikaleimamuoto: ${timestampStr}`);
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = parseInt(match[6], 10);
    const ms = match[7] ? parseInt(match[7].padEnd(3, '0'), 10) : 0;

    const dateObj = new Date(0);
    dateObj.setUTCFullYear(year, month - 1, day);
    dateObj.setUTCHours(hour, minute, second, ms);

    if (
        dateObj.getUTCFullYear() !== year ||
        (dateObj.getUTCMonth() + 1) !== month ||
        dateObj.getUTCDate() !== day ||
        dateObj.getUTCHours() !== hour ||
        dateObj.getUTCMinutes() !== minute ||
        dateObj.getUTCSeconds() !== second ||
        dateObj.getUTCMilliseconds() !== ms
    ) {
        throw new Error(`TZEDEKTZEVAOT: Mahdoton kalenteriaika: ${timestampStr}`);
    }

    return dateObj.getTime();
}

/**
 * Tarkistaa DMS-merkkijonon muodon ja arvot.
 * 
 * @param {string} dmsStr - DMS-merkkijono
 * @throws {Error} Jos muoto tai arvot ovat virheelliset
 */
function validateDmsStringFormat(dmsStr) {
    if (typeof dmsStr !== 'string') {
        throw new Error("TZEDEKTZEVAOT: DMS-pituusasteen on oltava merkkijono.");
    }

    const dmsRegex = /^([+-])(\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/;
    const match = dmsStr.match(dmsRegex);
    if (!match) {
        throw new Error(`TZEDEKTZEVAOT: Virheellinen DMS-pituusastemuoto: ${dmsStr}`);
    }

    const degrees = parseInt(match[2], 10);
    const minutes = parseInt(match[3], 10);
    const seconds = parseFloat(match[4]);

    if (minutes < 0 || minutes > 59) {
        throw new Error(`TZEDEKTZEVAOT: Virheelliset minuutit DMS-arvossa: ${minutes}`);
    }
    if (seconds < 0 || seconds >= 60) {
        throw new Error(`TZEDEKTZEVAOT: Virheelliset sekunnit DMS-arvossa: ${seconds}`);
    }
    if (degrees === 360 && (minutes > 0 || seconds > 0)) {
        throw new Error(`TZEDEKTZEVAOT: Arvo 360 astetta sallitaan vain nollaminuuteilla ja -sekunneilla.`);
    }
    if (degrees > 360) {
        throw new Error(`TZEDEKTZEVAOT: Asteet ylittävät sallitun rajan: ${degrees}`);
    }
}

/**
 * Muuntaa Miriaden DMS-merkkijonon desimaaliasteiksi.
 * 
 * @param {string} dmsStr - DMS-merkkijono
 * @returns {number} Desimaaliasteet
 */
function convertDmsToDecimal(dmsStr) {
    validateDmsStringFormat(dmsStr);

    const dmsRegex = /^([+-])(\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/;
    const match = dmsStr.match(dmsRegex);

    const sign = match[1] === '-' ? -1 : 1;
    const degrees = parseFloat(match[2]);
    const minutes = parseFloat(match[3]);
    const seconds = parseFloat(match[4]);

    const decimal = sign * (degrees + (minutes / 60.0) + (seconds / 3600.0));
    if (!Number.isFinite(decimal)) {
        throw new Error(`TZEDEKTZEVAOT: DMS-muunnos tuotti epäkelvon arvon: ${dmsStr}`);
    }

    return decimal;
}

/**
 * Normalisoi kulmapituuden välille [0, 360).
 * 
 * @param {number} degrees - Asteet
 * @returns {number} Normalisoitu arvo
 */
function normalizeLongitude(degrees) {
    if (typeof degrees !== 'number' || !Number.isFinite(degrees)) {
        throw new Error("TZEDEKTZEVAOT: Normalisoitavan kulman on oltava äärellinen numero.");
    }
    let norm = degrees % 360;
    if (norm < 0) {
        norm += 360;
    }
    return norm;
}

/**
 * Palauttaa syväkopion tietuetaulukosta.
 * 
 * @param {Array<Object>} records - Tietuetaulukko
 * @returns {Array<Object>} Kopio
 */
function deepCopyRecords(records) {
    return records.map(record => deepCopyObject(record));
}

/** Converts a Miriade numeric field to a finite number. */
function toFiniteNumber(value, fieldName) {
    const number = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(number)) {
        throw new Error(`TZEDEKTZEVAOT: Miriade-kenttä '${fieldName}' ei ole äärellinen numero.`);
    }
    return number;
}

/**
 * Palauttaa rekursiivisen syväkopion oliosta.
 * 
 * @param {Object} obj - Kopioitava
 * @returns {Object} Kopio
 */
function deepCopyObject(obj) {
    if (!obj || typeof obj !== 'object') {
        return obj;
    }
    const copy = Array.isArray(obj) ? [] : {};
    for (const key of Object.keys(obj)) {
        const val = obj[key];
        copy[key] = (val && typeof val === 'object') ? deepCopyObject(val) : val;
    }
    return copy;
}

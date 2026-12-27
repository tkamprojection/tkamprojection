/**
 * @file scripts/data/mercury-objects/mercury-ephemeris.js
 * @description TKAM.PROJECTION - IMCCE Miriade -ephemerididatan tarjoaja ja validoija (Data Layer)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTUURINEN DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli tarjoaa TKAM.PROJECTION-järjestelmälle Merkuriuksen geosentrisen,
 *   näennäisen ekliptisen pituusasteen havaintoaineiston liukuvalle 12 kuukauden jaksolle 
 *   (2026-11-29 – 2027-11-28) hyödyntäen IMCCE Miriade (ephemcc) -palvelua.
 * - Moduuli vastaa Miriade-kyselyn muodostamisesta, vastauksen JSON-rakenteen validoinnista, 
 *   DMS-merkkijonojen muuntamisesta desimaaliasteiksi, UTC-aikaleimoista ilman Z-päätettä 
 *   käyttäen turvallista `setUTCFullYear`-menetelmää (välttäen kaksinumeroisten vuosien 1900-tulkintaa), 
 *   6 tunnin näytteenottovälistä (1460 datapistettä), kaikkien palautuvien numeeristen havaintojen normalisoinnista,
 *   alkuperäisten rivien ja vastausmetatietojen säilyttämisestä sekä muistinhallinnasta ja kapseloinnista.
 * - Lähteen aikaleimat validoidaan UTC-aikoina ilman "Z"-päätettä Miriade-rajapinnan palauttaman 
 *   muodon mukaisesti, mutta moduulin ulospäin tarjoamat tietueet normalisoidaan eksplisiittisiksi 
 *   ISO 8601 UTC -aikaleimoiksi "Z"-päätteellä (esim. "2026-11-29T00:00:00.000Z"), jotta ne 
 *   vastaavat vaihemallin vaatimuksia.
 * - Moduuli ei sisällä DOM-manipulaatiota, grafiikan renderöintiä eikä astronomista laskentaa. JSON-vienti on erillinen käyttöliittymälle tarkoitettu apufunktio.
 * 
 * 2. Kapselointi ja tietojen muuttumattomuus
 * - Sisäinen välimuisti (`cachedEphemerisDataset`) alustetaan atomisesti vasta validoinnin jälkeen.
 * - `loadEphemerisData()`, `getEphemerisRecords()` ja `getEphemerisMetadata()` palauttavat 
 *   aina turvalliset kopiot, jotta ulkoiset moduulit eivät voi vaarantaa moduulin sisäistä tilaa.
 * 
 * 3. Avoimet tekniset rajoitukset
 * - Miriade-rajapinnan suora selaimesta tehtävä fetch-pyyntö edellyttää palvelimen CORS-tukea.
 * - Tätä ei ole vielä varmennettu varsinaisessa sovelluksessa (esim. GitHub Pages -ympäristössä).
 * - Jos selain estää pyynnön CORS-käytännön vuoksi, lataus ei toimi nykyisellä suoralla yhteydellä.
 * - Vaihtoehtoista välityspalvelua ei suunnitella tai lisätä tässä vaiheessa.
 */

let cachedEphemerisDataset = null;

const PROJECT_COVERAGE_START = "2026-11-29T00:00:00.000";
const PROJECT_COVERAGE_END = "2027-11-28T18:00:00.000";
const EXPECTED_RECORD_COUNT = 1460;
const MIRIADE_API_URL = "https://ssp.imcce.fr/webservices/miriade/api/ephemcc.php";

/**
 * Muodostaa ja lähettää asynkronisen HTTP-kyselyn IMCCE Miriade -rajapintaan,
 * validoi vastauksen, alustaa sisäisen datasetin ja palauttaa turvallisen kopion.
 * 
 * @returns {Promise<Object>} Kopio alustetusta datasetistä
 * @throws {Error} Jos HTTP-pyyntö epäonnistuu tai validointi kaatuu
 * @sideeffects Suorittaa verkkopyynnön fetch-rajapinnalla ja päivittää moduulin sisäisen välimuistin.
 */
export async function loadEphemerisData() {
    const queryParams = {
        "-name": "p:Mercury",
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
        "-from": "TKAMPROJECTION"
    };

    const searchParams = new URLSearchParams(queryParams);
    const requestUrl = `${MIRIADE_API_URL}?${searchParams.toString()}`;

    const response = await fetch(requestUrl);
    if (!response.ok) {
        throw new Error(`TKAM.PROJECTION: Miriade HTTP-virhe: ${response.status} ${response.statusText}`);
    }

    const rawJson = await response.json();

    initializeEphemerisData(rawJson);
    
    return {
        metadata: getEphemerisMetadata(),
        records: getEphemerisRecords()
    };
}

/**
 * Validoi annetun Miriade-raakadatavastauksen ja alustaa moduulin sisäisen datasetin.
 * 
 * @param {Object} dataset - Miriade API:n palauttama raaka JSON-olio
 * @throws {Error} Jos validointi epäonnistuu
 * @sideeffects Päivittää cachedEphemerisDataset-tilan atomisesti.
 */
export function initializeEphemerisData(dataset) {
    validateDatasetStructure(dataset);
    validateDatasetRecords(dataset.data);
    
    const normalizedRecords = [];
    for (const record of dataset.data) {
        const decimalLon = convertDmsToDecimal(record.Longitude);
        const normalizedLon = normalizeLongitude(decimalLon);
        const normalizedTimestamp = record.Date.endsWith("Z") ? record.Date : record.Date + "Z";
        normalizedRecords.push({
            timestamp: normalizedTimestamp,
            longitude: normalizedLon,
            latitude: convertDmsToDecimal(record.Latitude),
            distanceAu: toFiniteNumber(record.Dobs, 'Dobs'),
            apparentMagnitude: toFiniteNumber(record.VMag, 'VMag'),
            phaseAngleDegrees: toFiniteNumber(record.Phase, 'Phase'),
            solarElongationDegrees: toFiniteNumber(record['Elong.'], 'Elong.'),
            longitudeMotionArcsecPerMinute: toFiniteNumber(record.muLoncosLat, 'muLoncosLat'),
            latitudeMotionArcsecPerMinute: toFiniteNumber(record.muLat, 'muLat'),
            radialVelocityKmPerSecond: toFiniteNumber(record.RV, 'RV'),
            sourceRecord: deepCopyObject(record)
        });
    }

    cachedEphemerisDataset = {
        metadata: {
            sso: deepCopyObject(dataset.sso),
            coosys: deepCopyObject(dataset.coosys),
            ephemeris: deepCopyObject(dataset.ephemeris),
            datacol: deepCopyObject(dataset.datacol),
            unit: deepCopyObject(dataset.unit),
            source: copyResponseMetadata(dataset),
            projectQuery: {
                targetName: "p:Mercury",
                observer: "500",
                coverageStart: "2026-11-29T00:00:00",
                coverageEnd: "2027-11-28T18:00:00",
                samplingIntervalHours: 6,
                recordCount: EXPECTED_RECORD_COUNT,
                timeScale: "UTC",
                theory: "INPOP",
                teph: "2",
                coordinateType: "1",
                referencePlane: "2",
                outputFormat: "json",
                output: "--iso",
                sourceIdentifier: "TKAMPROJECTION"
            }
        },
        records: normalizedRecords
    };
}

/**
 * Palauttaa syväkopion sisäisistä datapisteistä.
 * 
 * @returns {Array<Object>} Kopio datapisteistä
 * @throws {Error} Jos datasettia ei ole alustettu
 */
export function getEphemerisRecords() {
    if (!cachedEphemerisDataset) {
        throw new Error("TKAM.PROJECTION: Ephemerididataa ei ole alustettu.");
    }
    return deepCopyRecords(cachedEphemerisDataset.records);
}

/**
 * Palauttaa syväkopion aineiston metatiedoista.
 * 
 * @returns {Object} Kopio metatiedoista
 * @throws {Error} Jos datasettia ei ole alustettu
 */
export function getEphemerisMetadata() {
    if (!cachedEphemerisDataset) {
        throw new Error("TKAM.PROJECTION: Ephemerididataa ei ole alustettu.");
    }
    return {
        sso: deepCopyObject(cachedEphemerisDataset.metadata.sso),
        coosys: deepCopyObject(cachedEphemerisDataset.metadata.coosys),
        ephemeris: deepCopyObject(cachedEphemerisDataset.metadata.ephemeris),
        datacol: deepCopyObject(cachedEphemerisDataset.metadata.datacol),
        unit: deepCopyObject(cachedEphemerisDataset.metadata.unit),
        source: deepCopyObject(cachedEphemerisDataset.metadata.source),
        projectQuery: deepCopyObject(cachedEphemerisDataset.metadata.projectQuery)
    };
}

/**
 * Validoi Miriade-vastauksen ylätason rakenteen, sisäkkäiset kentät ja metatiedot turvallisesti.
 * 
 * @param {Object} dataset - Validoitava datasetti
 * @throws {Error} Jos rakenne tai metatiedot ovat virheelliset
 */
function validateDatasetStructure(dataset) {
    if (!dataset || typeof dataset !== 'object' || Array.isArray(dataset)) {
        throw new Error("TKAM.PROJECTION: Miriade-vastaus ei ole kelvollinen olio.");
    }

    const requiredObjectFields = ["sso", "coosys", "ephemeris", "datacol", "unit"];
    for (const field of requiredObjectFields) {
        if (!dataset[field] || typeof dataset[field] !== 'object' || Array.isArray(dataset[field])) {
            throw new Error(`TKAM.PROJECTION: Pakollinen ylätason kenttä puuttuu tai ei ole olio: ${field}`);
        }
    }

    if (!dataset.data || !Array.isArray(dataset.data)) {
        throw new Error("TKAM.PROJECTION: Pakollinen ylätason kenttä 'data' puuttuu tai ei ole taulukko.");
    }

    if (dataset.sso.name !== "Mercury" || dataset.sso.type !== "planet") {
        throw new Error("TKAM.PROJECTION: Kohteen on oltava Mercury ja tyypiltään planet.");
    }

    if (dataset.coosys.system !== "ec_ICRF") {
        throw new Error("TKAM.PROJECTION: Koordinaatiston system-arvon on oltava 'ec_ICRF'.");
    }

    const eph = dataset.ephemeris;
    if (typeof eph.coordinates !== 'string' || eph.coordinates !== "spherical") {
        throw new Error("TKAM.PROJECTION: Ephemeris coordinates -arvon on oltava 'spherical'.");
    }
    if (!eph.reference_frame || typeof eph.reference_frame !== 'object') {
        throw new Error("TKAM.PROJECTION: Ephemeris reference_frame puuttuu.");
    }
    if (eph.reference_frame.center !== "geocenter") {
        throw new Error("TKAM.PROJECTION: Havaitsijan on oltava geocenter.");
    }
    if (eph.reference_frame.plane !== "ecliptic") {
        throw new Error("TKAM.PROJECTION: Viitetason on oltava ecliptic.");
    }
    if (eph.reference_frame.type !== "apparent (true equator; equinoxe of the date)") {
        throw new Error("TKAM.PROJECTION: Ephemeris reference_frame.type ei vastaa odotettua arvoa.");
    }
    if (eph.time_scale !== "UTC") {
        throw new Error("TKAM.PROJECTION: Aikajärjestelmän on oltava UTC.");
    }
    if (typeof eph.planetary_theory !== 'string' || !eph.planetary_theory.startsWith("INPOP")) {
        throw new Error("TKAM.PROJECTION: Planeettateorian on oltava merkkijono ja INPOP-perhettä.");
    }
}

/**
 * Validoi tarkasti datapisteiden määrän, täsmälliset alku- ja loppuajat, 
 * näytteenottovälin, aikajärjestyksen ja DMS-pituusasteet.
 * 
 * @param {Array<Object>} dataRecords - Datapisteet
 * @throws {Error} Jos havainnoissa on poikkeamia
 */
function validateDatasetRecords(dataRecords) {
    if (dataRecords.length !== EXPECTED_RECORD_COUNT) {
        throw new Error(`TKAM.PROJECTION: Tietueiden määrä (${dataRecords.length}) ei vastaa odotettua määrää (${EXPECTED_RECORD_COUNT}).`);
    }

    let previousTime = -1;
    const expectedIntervalMs = 6 * 60 * 60 * 1000;
    const expectedStartTime = validateUTCTimestamp(PROJECT_COVERAGE_START);
    const expectedEndTime = validateUTCTimestamp(PROJECT_COVERAGE_END);

    const firstRecord = dataRecords[0];
    validateRecordObject(firstRecord);
    const firstTime = validateUTCTimestamp(firstRecord.Date);
    if (firstTime !== expectedStartTime) {
        throw new Error(`TKAM.PROJECTION: Ensimmäinen aikaleima (${firstRecord.Date}) ei vastaa odotettua alkua (${PROJECT_COVERAGE_START}).`);
    }

    const lastRecord = dataRecords[dataRecords.length - 1];
    validateRecordObject(lastRecord);
    const lastTime = validateUTCTimestamp(lastRecord.Date);
    if (lastTime !== expectedEndTime) {
        throw new Error(`TKAM.PROJECTION: Viimeinen aikaleima (${lastRecord.Date}) ei vastaa odotettua loppua (${PROJECT_COVERAGE_END}).`);
    }

    for (const record of dataRecords) {
        validateRecordObject(record);

        const currentTime = validateUTCTimestamp(record.Date);

        if (previousTime !== -1) {
            if (currentTime <= previousTime) {
                throw new Error(`TKAM.PROJECTION: Aikaleimat eivät ole nousevassa järjestyksessä tai sisältävät duplikaatteja: ${record.Date}`);
            }

            const interval = currentTime - previousTime;
            if (interval !== expectedIntervalMs) {
                throw new Error(`TKAM.PROJECTION: Poikkeava näytteenottoväli kohdassa ${record.Date}.`);
            }
        }
        previousTime = currentTime;

        validateDmsStringFormat(record.Longitude);
        validateDmsStringFormat(record.Latitude);
        for (const field of ['Dobs', 'VMag', 'Phase', 'Elong.', 'muLoncosLat', 'muLat', 'RV']) {
            toFiniteNumber(record[field], field);
        }
    }
}

/**
 * Validoi yksittäisen tietueen rakenteen.
 * 
 * @param {Object} record - Yksittäinen tietue
 * @throws {Error} Jos tietue puuttuu tai sen pakolliset kentät puuttuvat
 */
function validateRecordObject(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error("TKAM.PROJECTION: Datapistue ei ole kelvollinen olio.");
    }
    if (typeof record.Date !== 'string') {
        throw new Error("TKAM.PROJECTION: Tietueen 'Date' puuttuu tai ei ole merkkijono.");
    }
    for (const field of ['Longitude', 'Latitude']) {
        if (typeof record[field] !== 'string') throw new Error("TKAM.PROJECTION: Tietueen '" + field + "' puuttuu tai ei ole merkkijono.");
    }
    for (const field of ['Dobs', 'VMag', 'Phase', 'Elong.', 'muLoncosLat', 'muLat', 'RV']) {
        if (record[field] === undefined || record[field] === null || record[field] === '') throw new Error("TKAM.PROJECTION: Tietueen '" + field + "' puuttuu.");
    }
}

/**
 * Validoi Miriade-aikaleiman (ISO 8601 UTC ilman Z-päätettä, tukien millisekunteja).
 * Käyttää Date(0) ja setUTCFullYear-metodia välttääkseen vuosilukujen 0-99 virheellisen 1900-tulkinnan.
 * 
 * @param {string} timestampStr - Aikaleimamerkkijono
 * @returns {number} UTC-aikaleima millisekunteina
 * @throws {Error} Jos aikaleima on virheellinen
 */
function validateUTCTimestamp(timestampStr) {
    if (typeof timestampStr !== 'string') {
        throw new Error("TKAM.PROJECTION: Aikaleiman on oltava merkkijono.");
    }

    const regex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?$/;
    const match = timestampStr.match(regex);
    if (!match) {
        throw new Error(`TKAM.PROJECTION: Virheellinen Miriade-aikaleimamuoto: ${timestampStr}`);
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const day = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = parseInt(match[6], 10);
    let ms = match[7] ? parseInt(match[7].padEnd(3, '0'), 10) : 0;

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
        throw new Error(`TKAM.PROJECTION: Mahdoton kalenteriaika: ${timestampStr}`);
    }

    return dateObj.getTime();
}

/**
 * Tarkistaa ensin, että syöte on merkkijono.
 * Tarkistaa DMS-merkkijonon muodon ja varmistaa asteiden, minuuttien (0-59) ja sekuntien (0-alle 60) kelvollisuuden.
 * Varmistaa, että 360 astetta sallitaan vain nollaminuuteilla ja -sekunneilla.
 * 
 * @param {string} dmsStr - DMS-merkkijono
 * @throws {Error} Jos syöte ei ole merkkijono, muoto tai arvot ovat virheelliset
 */
function validateDmsStringFormat(dmsStr) {
    if (typeof dmsStr !== 'string') {
        throw new Error("TKAM.PROJECTION: DMS-pituusasteen on oltava merkkijono.");
    }

    const dmsRegex = /^([+-])(\d+):([0-5]?\d):([0-5]?\d(?:\.\d+)?)$/;
    const match = dmsStr.match(dmsRegex);
    if (!match) {
        throw new Error(`TKAM.PROJECTION: Virheellinen DMS-pituusastemuoto: ${dmsStr}`);
    }

    const degrees = parseInt(match[2], 10);
    const minutes = parseInt(match[3], 10);
    const seconds = parseFloat(match[4]);

    if (minutes < 0 || minutes > 59) {
        throw new Error(`TKAM.PROJECTION: Virheelliset minuutit DMS-arvossa: ${minutes}`);
    }
    if (seconds < 0 || seconds >= 60) {
        throw new Error(`TKAM.PROJECTION: Virheelliset sekunnit DMS-arvossa: ${seconds}`);
    }
    if (degrees === 360 && (minutes > 0 || seconds > 0)) {
        throw new Error(`TKAM.PROJECTION: Arvo 360 astetta sallitaan vain nollaminuuteilla ja -sekunneilla.`);
    }
    if (degrees > 360) {
        throw new Error(`TKAM.PROJECTION: Asteet ylittävät sallitun rajan: ${degrees}`);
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
        throw new Error(`TKAM.PROJECTION: DMS-muunnos tuotti epäkelvon arvon: ${dmsStr}`);
    }

    return decimal;
}

/**
 * Normalisoi kulmapituuden välille [0, 360).
 * 
 * @param {number} degrees - Asteet
 * @returns {number} Normalisoitu arvo välillä [0, 360)
 */
function normalizeLongitude(degrees) {
    if (typeof degrees !== 'number' || !Number.isFinite(degrees)) {
        throw new Error("TKAM.PROJECTION: Normalisoitavan kulman on oltava äärellinen numero.");
    }
    let norm = degrees % 360;
    if (norm < 0) {
        norm += 360;
    }
    return norm;
}

/**
 * Arvioi kahden havaintopisteen välisen näennäisen pituusasteen muutoksen suunnan,
 * huomioiden 0°/360° pyörähdysrajan.
 * Validoi syötteet: arvojen on oltava äärellisiä numeroita välillä [0, 360).
 * 
 * @param {number} prevLon - Edellinen pituusaste [0, 360)
 * @param {number} currLon - Nykyinen pituusaste [0, 360)
 * @returns {string} "DIRECT", "RETROGRADE" tai "STATIONARY_OR_ZERO"
 * @throws {Error} Jos syötteet ovat virheellisiä
 */
export function evaluateMotionDirection(prevLon, currLon) {
    if (typeof prevLon !== 'number' || !Number.isFinite(prevLon) || prevLon < 0 || prevLon >= 360) {
        throw new Error("TKAM.PROJECTION: Virheellinen prevLon-syöte evaluateMotionDirection-funktiolle.");
    }
    if (typeof currLon !== 'number' || !Number.isFinite(currLon) || currLon < 0 || currLon >= 360) {
        throw new Error("TKAM.PROJECTION: Virheellinen currLon-syöte evaluateMotionDirection-funktiolle.");
    }

    let delta = currLon - prevLon;

    if (delta > 180) {
        delta = delta - 360;
    } else if (delta < -180) {
        delta = delta + 360;
    }

    if (delta > 0) {
        return "DIRECT";
    } else if (delta < 0) {
        return "RETROGRADE";
    } else {
        return "STATIONARY_OR_ZERO";
    }
}

/**
 * Palauttaa syväkopion tietueiden taulukosta.
 * 
 * @param {Array<Object>} records - Tietuetaulukko
 * @returns {Array<Object>} Kopio tietuetaulukosta
 */
function deepCopyRecords(records) {
    return records.map((record) => deepCopyObject(record));
}

function toFiniteNumber(value, fieldName) {
    const number = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(number)) throw new Error("TKAM.PROJECTION: Miriade-kenttä '" + fieldName + "' ei ole äärellinen numero.");
    return number;
}

function copyResponseMetadata(dataset) {
    const metadata = {};
    for (const [key, value] of Object.entries(dataset)) {
        if (key !== 'data') metadata[key] = deepCopyObject(value);
    }
    return metadata;
}

/** Download the complete normalized dataset and original Miriade rows as JSON. */
export function saveEphemerisJsonToDevice(filename = 'tkam-mercury-ephemeris.json') {
    if (!cachedEphemerisDataset) throw new Error('TKAM.PROJECTION: Ephemerididataa ei ole alustettu.');
    const blob = new Blob([JSON.stringify({ metadata: getEphemerisMetadata(), records: getEphemerisRecords() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

/**
 * Palauttaa syväkopion annetusta oliosta (rekursiivinen kopio rakenteelle).
 * 
 * @param {Object} obj - Kopioitava olio tai arvo
 * @returns {Object} Kopio oliosta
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
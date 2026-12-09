/**
 * @file iso-week.js
 * @module ISOWeekModule
 * @description
 * ISO 8601 -viikkolaskentamoduuli tuottaa tarkat ja standardinmukaiset tiedot ISO-viikkonumeroista, 
 * ISO-vuosista, viikon tunnisteista (`weekId`), sekä viikon alku- ja loppupäivistä. 
 * Moduuli noudattaa tiukasti ISO 8601 -standardia, jossa viikko alkaa maanantaista ja vuoden 
 * ensimmäinen viikko (viikko 1) on se, johon vuoden ensimmäinen torstai tai vaihtoehtoisesti 
 * tammikuun 4. päivä osuu.
 * 
 * Arkkitehtuuri perustuu keskitettyyn laskentamoottoriin (`calculateISOWeekData`), joka muodostaa 
 * kaikki tarvittavat viikkatiedot kertaheitolla. Kaikki päivämäärälaskenta toteutetaan UTC-ajassa 
 * aikavyöhykevirheiden välttämiseksi, ja alkuperäisiä Date-olioita suojataan kloonauksella 
 * (ei mutatoida missään tilanteessa). 
 * 
 * Kellonajasta riippumaton laskenta:
 * Jotta syötteen kellonaika ei vääristäisi päivien välistä laskentaa, torstaiankkurit (`targetThursday` 
 * ja `jan4Thursday`) normalisoidaan aina UTC-keskiyöhön (klo 00:00:00.000) ennen aikaeron laskemista. 
 * Tämä varmistaa, että saman UTC-kalenteripäivän viikkotulos on aina identtinen riippumatta siitä, 
 * mihin vuorokauden aikaan syötepäivämäärä sijoittuu.
 * 
 * Oletus Date.UTC-vuosikäsittelystä:
 * Moduulissa muodostettavien ja käsiteltävien sisäisten vuosien tulee pysyä tiukasti sallitulla 
 * laajennetulla välillä 999–10000. Laajennettujen vuosilukujen muotoilussa käytetään erillistä 
 * apufunktiota (`formatISOYear`), joka huomioi standardin mukaiset etunollat ja plusmerkit 
 * (esim. vuosi 999 -> "0999", vuosi 10000 -> "+010000").
 * 
 * Vastuut:
 * - Julkisen syötteen tarkistus erillään sisäisestä validoinnista (julkiset rajat 1000–9999).
 * - Sisäisten Date-olioiden validointi jokaisen päivämäärää muuttavan operaation jälkeen (rajat 999–10000).
 * - Puhdas funktioarkkitehtuuri ja virheidenhallinta poikkeuksilla (TypeError, RangeError).
 * - Standardinmukaisten päivämäärämerkkijonojen (`YYYY-MM-DD`) ja laajennettujen tunnisteiden muodostaminen.
 */

// ==========================================
// SISÄISET APUFUNKTIOT JA VALIDOINTI
// ==========================================

/**
 * Varmistaa, että julkinen syöte on kelvollinen Date-olio ja sen vuosi on 
 * sallitulla tiukalla välillä 1000–9999. Alkuperäinen olio säilyy muuttumattomana.
 * @param {Date} date - Tarkistettava syötepäivämäärä.
 * @returns {boolean} Palauttaa true, jos syöte on validi.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on "Invalid Date" tai vuosi ei kuulu alueelle 1000–9999.
 */
function isValidPublicDate(date) {
    if (!(date instanceof Date)) {
        throw new TypeError("Syötteen on oltava Date-olio.");
    }

    if (isNaN(date.getTime())) {
        throw new RangeError("Päivämäärä on virheellinen (Invalid Date).");
    }

    const year = date.getUTCFullYear();
    if (year < 1000 || year > 9999) {
        throw new RangeError("Julkisen syötteen vuoden on oltava välillä 1000–9999.");
    }

    return true;
}

/**
 * Varmistaa sisäisen Date-olion kelvollisuuden jokaisen laskentavaiheen jälkeen. 
 * Sallii laajennetun vuidealueen 999–10000.
 * @param {Date} date - Tarkistettava sisäinen Date-olio.
 * @returns {boolean} Palauttaa true, jos päivämäärä on validi.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on "Invalid Date" tai vuosi on alle 999 tai yli 10000.
 */
function isValidInternalDate(date) {
    if (!(date instanceof Date)) {
        throw new TypeError("Sisäisen syötteen on oltava Date-olio.");
    }

    if (isNaN(date.getTime())) {
        throw new RangeError("Sisäinen päivämäärä on virheellinen (Invalid Date).");
    }

    const year = date.getUTCFullYear();
    if (year < 999 || year > 10000) {
        throw new RangeError("Sisäisen laskennan vuoden on oltava sallitulla laajennetulla välillä 999–10000.");
    }

    return true;
}

/**
 * - Funktio luo uuden Date-olion alkuperäisen aikaleiman perusteella.
 * - Alkuperäinen Date-olio säilyy muuttumattomana.
 * - UTC-käsittely toteutetaan myöhemmin käyttämällä UTC-metodeja.
 * - Älä kuvaa palautettua oliota UTC-aikaiseksi olioksi.
 * @param {Date} date - Alkuperäinen Date-olio.
 * @returns {Date} Uusi Date-olio luotuna alkuperäisen aikaleiman perusteella.
 */
function cloneToUTC(date) {
    const cloned = new Date(date.getTime());
    isValidInternalDate(cloned);
    return cloned;
}

/**
 * Muotoilee ISO-vuosiluvun standardin mukaisesti:
 * - Vuodet 1000–9999 nelinumeroisina.
 * - Vuosi 999 muodossa "0999".
 * - Vuosi 10000 muodossa "+010000".
 * @param {number} year - Vuosiluku.
 * @returns {string} Muotoiltu vuosilukumerkkijono.
 */
function formatISOYear(year) {
    if (year === 999) {
        return "0999";
    } else if (year === 10000) {
        return "+010000";
    } else if (year >= 1000 && year <= 9999) {
        return String(year).padStart(4, '0');
    } else if (year >= 0 && year < 1000) {
        return String(year).padStart(4, '0');
    } else if (year > 9999) {
        return "+" + String(year).padStart(6, '0');
    } else {
        return String(year);
    }
}

/**
 * Muotoilee annetun Date-olion merkkijonoksi muodossa YYYY-MM-DD 
 * hyödyntäen formatISOYear-apufunktiota laajennettujen vuosien osalta.
 * @param {Date} date - Kelvollinen Date-olio.
 * @returns {string} Päivämäärämerkkijono muodossa YYYY-MM-DD.
 */
function formatYYYYMMDD(date) {
    const y = formatISOYear(date.getUTCFullYear());
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}


// ==========================================
// KESKITETTY LASKENTAMOOTTORI (TORSTAIANKKURI & JAN 4)
// ==========================================

/**
 * ISO 8601 -laskennan keskeinen moottori. Normalisoi torstaiankkurit UTC-keskiyöhön 
 * kellonajasta riippumattoman laskennan takaamiseksi. Laskee tammikuun 4. päivän säännön avulla 
 * ISO-viikkonumeron, ISO-vuoden, laajennetun viikon tunnisteen sekä viikon alku- ja loppupäivät.
 * @param {Date} date - Sisäisesti validoitu UTC-normalisoitu Date-olio.
 * @returns {Object} Objekti, joka sisältää kentät: year, week, weekId, startDate, endDate.
 */
function calculateISOWeekData(date) {
    const utcDate = cloneToUTC(date);
    
    // 1. Selvitä kohdepäivän torstai (torstaiankkuri) ja normalisoi UTC-keskiyöhön
    const day = utcDate.getUTCDay() || 7;
    const targetThursday = new Date(utcDate.getTime());
    targetThursday.setUTCDate(targetThursday.getUTCDate() + (4 - day));
    isValidInternalDate(targetThursday);
    targetThursday.setUTCHours(0, 0, 0, 0);
    isValidInternalDate(targetThursday);
    
    // 2. Selvitä ISO-viikkovuosi torstain vuoden perusteella
    const isoWeekYear = targetThursday.getUTCFullYear();
    
    // 3. Muodosta tammikuun 4. päivä turvallisesti UTC-ajassa
    const jan4 = new Date(Date.UTC(isoWeekYear, 0, 4));
    isValidInternalDate(jan4);
    
    // 4. Selvitä tammikuun 4. päivän viikon torstai ja normalisoi UTC-keskiyöhön
    const jan4Day = jan4.getUTCDay() || 7;
    const jan4Thursday = new Date(jan4.getTime());
    jan4Thursday.setUTCDate(jan4Thursday.getUTCDate() + (4 - jan4Day));
    isValidInternalDate(jan4Thursday);
    jan4Thursday.setUTCHours(0, 0, 0, 0);
    isValidInternalDate(jan4Thursday);
    
    // 5. Laske viikkonumero torstaiden välisestä päiväerosta
    const diffMs = targetThursday.getTime() - jan4Thursday.getTime();
    const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));
    const isoWeekNumber = Math.floor(diffDays / 7) + 1;
    
    // 6. Muodosta viikon alku (maanantai) ja loppu (sunnuntai)
    const weekStart = new Date(targetThursday.getTime());
    weekStart.setUTCDate(weekStart.getUTCDate() - 3);
    isValidInternalDate(weekStart);
    weekStart.setUTCHours(0, 0, 0, 0);
    isValidInternalDate(weekStart);
    
    const weekEnd = new Date(targetThursday.getTime());
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 3);
    isValidInternalDate(weekEnd);
    weekEnd.setUTCHours(23, 59, 59, 999);
    isValidInternalDate(weekEnd);
    
    // Muotoile viikon tunniste oikein hyödyntäen formatISOYear-apufunktiota
    const formattedYear = formatISOYear(isoWeekYear);
    const formattedWeek = String(isoWeekNumber).padStart(2, '0');
    const weekId = `${formattedYear}-W${formattedWeek}`;
    
    return {
        year: isoWeekYear,
        week: isoWeekNumber,
        weekId: weekId,
        startDate: formatYYYYMMDD(weekStart),
        endDate: formatYYYYMMDD(weekEnd)
    };
}

/**
 * Laskee annetun vuoden ISO-viikkojen lukumäärän hyödyntäen joulukuun 28. päivän sääntöä 
 * (joulukuun 28. päivä kuuluu aina vuoden viimeiseen ISO-viikkoon). Suorittaa sisäisen laskennan 
 * suoraan kiertämättä julkisen syötteen vuosirajatarkistuksen kautta.
 * @param {number} year - Sisäinen vuosiluku.
 * @returns {number} Viikkojen määrä (52 tai 53).
 */
function getISOWeeksInYearInternal(year) {
    const dec28 = new Date(Date.UTC(year, 11, 28));
    isValidInternalDate(dec28);
    const data = calculateISOWeekData(dec28);
    return data.week;
}


// ==========================================
// JULKISET FUNKTIOT (ES MODULE -VIENNIT)
// ==========================================

/**
 * Palauttaa kattavan objektin, joka sisältää kaikki annettua päivämäärää 
 * vastaavat ISO 8601 -viikkatiedot: ISO-vuoden (`year`), viikkonumeron (`week`), 
 * viikon tunnisteen (`weekId`), sekä viikon alku- ja loppupäivämäärät (`startDate`, `endDate`) 
 * muodossa YYYY-MM-DD. Alkuperäinen Date-olio säilyy muuttumattomana.
 * @param {Date} date - Syötepäivämäärä (hyväksytty alue 1000–9999).
 * @returns {Object} Objekti muotoa `{ year: number, week: number, weekId: string, startDate: string, endDate: string }`.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai vuosi ei ole välillä 1000–9999.
 */
export function getISOWeekInfo(date) {
    isValidPublicDate(date);
    return calculateISOWeekData(date);
}

/**
 * Palauttaa annetun päivämäärän ISO 8601 -viikkonumeron (1–53). 
 * Alkuperäinen Date-olio säilyy muuttumattomana.
 * @param {Date} date - Syötepäivämäärä (hyväksytty alue 1000–9999).
 * @returns {number} Viikkonumero välillä 1–53.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai vuosi ei ole välillä 1000–9999.
 */
export function getISOWeekNumber(date) {
    isValidPublicDate(date);
    const data = calculateISOWeekData(date);
    return data.week;
}

/**
 * Palauttaa ISO 8601 -vuoden, johon annettu päivämäärä kuuluu. 
 * Huom! Vuodenvaihteessa ISO-vuosi saattaa poiketa kalenterivuodesta. 
 * Alkuperäinen Date-olio säilyy muuttumattomana.
 * @param {Date} date - Syötepäivämäärä (hyväksytty alue 1000–9999).
 * @returns {number} ISO-vuosi.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai vuosi ei ole välillä 1000–9999.
 */
export function getISOWeekYear(date) {
    isValidPublicDate(date);
    const data = calculateISOWeekData(date);
    return data.year;
}

/**
 * Palauttaa merkkijonona muodossa YYYY-MM-DD annetun päivämäärän ISO-viikon 
 * alkamispäivän (maanantai). Alkuperäinen Date-olio säilyy muuttumattomana.
 * @param {Date} date - Syötepäivämäärä (hyväksytty alue 1000–9999).
 * @returns {string} Viikon alkupäivämäärä muodossa YYYY-MM-DD.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai vuosi ei ole välillä 1000–9999.
 */
export function getISOWeekStart(date) {
    isValidPublicDate(date);
    const data = calculateISOWeekData(date);
    return data.startDate;
}

/**
 * Palauttaa merkkijonona muodossa YYYY-MM-DD annetun päivämäärän ISO-viikon 
 * päättymispäivän (sunnuntai). Alkuperäinen Date-olio säilyy muuttumattomana.
 * @param {Date} date - Syötepäivämäärä (hyväksytty alue 1000–9999).
 * @returns {string} Viikon loppupäivämäärä muodossa YYYY-MM-DD.
 * @throws {TypeError} Jos syöte ei ole Date-olio.
 * @throws {RangeError} Jos päivämäärä on virheellinen tai vuosi ei ole välillä 1000–9999.
 */
export function getISOWeekEnd(date) {
    isValidPublicDate(date);
    const data = calculateISOWeekData(date);
    return data.endDate;
}

/**
 * Palauttaa annetun kalenterivuoden ISO-viikkojen kokonaismäärän (52 tai 53) 
 * hyödyntäen joulukuun 28. päivän sääntöä.
 * @param {number} year - Kalenterivuosi kokonaislukuna (hyväksytty alue 1000–9999).
 * @returns {number} Viikkojen lukumäärä (52 tai 53).
 * @throws {TypeError} Jos vuosi ei ole numero tai kokonaisluku.
 * @throws {RangeError} Jos vuosi ei kuulu sallitulle alueelle 1000–9999.
 */
export function getISOWeeksInYear(year) {
    if (typeof year !== 'number' || !Number.isInteger(year)) {
        throw new TypeError("Vuoden on oltava kokonaisluku.");
    }

    if (year < 1000 || year > 9999) {
        throw new RangeError("Vuoden on oltava välillä 1000–9999.");
    }

    return getISOWeeksInYearInternal(year);
}
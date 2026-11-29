/**
 * @file scripts/main.js
 * @description TKAM.PROJECTION - Sovelluksen pääsypiste (Entry Point)
 * 
 * 1. MODUULIN TARKOITUS JA VASTUUT
 * - Tämä moduuli toimii sovelluksen käynnistyspisteenä. Sen vastuulla on orkesteroida 
 *   ensimmäinen näkyvä näkymä yhdistämällä core-moduulien laskentalogiikka hyväksytyn 
 *   presentation-kerroksen rajapinnan (renderWeekView) kautta käyttöliittymään.
 * 
 * 2. VASTUIDEN ULKOPUOLELLE RAJATUT ASIAT
 * - Ei sisällä päivämäärä- tai viikkolaskentaa (vastuu: core/dates.js ja core/iso-week.js).
 * - Ei sisällä DOM-elementtien luonti- tai piirtologiikkaa (vastuu: presentation/week-view.js).
 * - Ei sisällä tapahtumankäsittelijöitä, nappeja, muokkaustoimintoja, tallennusta tai muita lisäominaisuuksia.
 * 
 * 3. KÄYTETYT RIIPPUVUUDET JA NIIDEN TARKOITUS
 * - ./core/iso-week.js: Tarjoaa ISO 8601 -standardin mukaisen viikkolaskentatiedon (getISOWeekInfo).
 * - ./presentation/week-view.js: Tarjoaa hyväksytyn renderWeekView(viewData) -rajapinnan viikkonäkymän piirtämiseen.
 * 
 * 4. TOIMINTALOGIIKAN VAIHEET JA PERUSTELUT
 * - Vaihe 1: Odotetaan DOMContentLoaded-tapahtumaa DOM-puun valmiuden varmistamiseksi.
 * - Vaihe 2: Haetaan nykyisen hetken ISO-viikon tiedot getISOWeekInfo-funktiolla.
 * - Vaihe 3: Generoidaan UTC-pohjaisesti tiukasti validoiden tasan seitsemän päivää maanantaista sunnuntaihin.
 * - Vaihe 4: Määritellään erillinen kahdeksas positio SIGNAL-konseptille hyväksytyn skeeman mukaisesti.
 * - Vaihe 5: Kutsutaan presentation-kerroksen renderWeekView(viewData) -funktiota.
 * 
 * 5. SYÖTTEET JA PALAUTUSARVOT
 * - Syötteet: Järjestelmän nykyinen päivämäärä (new Date()).
 * - Palautusarvo: Moduuli ei palauta arvoa (entry point), vaan sen sivuvaikutuksena käyttöliittymä renderöityy.
 * 
 * 6. VIRHETILANTEET JA NIIDEN KÄSITTELY
 * - Koko prosessi on suojattu try...catch-lohkolla.
 * - Epävalidit kalenteripäivät, väärät viikkovälit tai puuttuvat tiedot siepataan 
 *   ja kirjataan hallitusti konsoliin ilman sovelluksen kaatumista.
 * 
 * 7. YHTEYDET MUUHUN JÄRJESTELMÄÄN
 * - Toimii siltana core-logiikan ja hyväksytyn presentation-rajapinnan välillä ES Module -importtien kautta.
 */

import { getISOWeekInfo } from './core/iso-week.js';
import { renderWeekView } from './presentation/week-view.js';

/**
 * Alustaa sovelluksen ensimmäisen näkyvän näkymän.
 * Suoritetaan kun DOM on latautunut.
 */
function initializeApp() {
    try {
        // 1. Määritellään nykyinen ajankohta
        const currentDate = new Date();

        // 2. Haetaan ISO 8601 -viikon tiedot core-moduulista
        const weekInfo = getISOWeekInfo(currentDate);

        if (!weekInfo || typeof weekInfo.year !== 'number' || !weekInfo.startDate || !weekInfo.endDate) {
            throw new Error('ISO-viikkotietojen nouto epäonnistui: puuttuvat tai virheelliset tiedot.');
        }

        // 3. Generoidaan ja varmistetaan tasan seitsemän päivää maanantaista sunnuntaihin UTC-pohjaisesti tiukalla validaatiolla
        const weekDays = generateExactWeekDaysUTC(weekInfo.startDate, weekInfo.endDate);

        // 4. Määritellään erillinen kahdeksas positio SIGNAL-konseptille
        const signalPosition = {
            type: 'SIGNAL',
            identifier: 'signal-slot',
            label: 'SIGNAL'
        };

        // 5. Välitetään data hyväksytyn renderWeekView(viewData) -rajapinnan mukaisesti
        renderWeekView({
            days: weekDays,
            signal: signalPosition,
            meta: {
                year: weekInfo.year,
                week: weekInfo.week,
                weekId: weekInfo.weekId
            }
        });

    } catch (error) {
        // Virheenkäsittely: Kirjataan virhe konsoliin hallitusti ilman sovelluksen kaatumista
        console.error('TKAM.PROJECTION: Virhe sovelluksen alustuksessa:', error);
    }
}

/**
 * Parsii ISO-päivämäärämerkkijonon UTC-aikaleimaksi käyttäen setUTCFullYear-metodia 
 * sekä suorittamalla tarkan muotovarmistuksen ja tiukan kalenteripäivän validaation.
 * Hyväksytyt muodot: YYYY-MM-DD, +YYYYYY-MM-DD, -YYYYYY-MM-DD.
 * 
 * @param {string} dateString - ISO-päivämäärämerkkijono
 * @returns {number} UTC-aikaleima milliseunteina
 */
function parseISODateUTC(dateString) {
    if (typeof dateString !== 'string') {
        throw new Error('Virheellinen päivämäärämerkkijono.');
    }

    // Tiukka säännöllinen lauseke sallituille muodoille:
    // 1. Nelinumeroinen: ^\d{4}-\d{2}-\d{2}$
    // 2. Kuusinumeroinen plusmerkillinen: ^\+\d{6}-\d{2}-\d{2}$
    // 3. Kuusinumeroinen miinusmerkillinen: ^-\d{6}-\d{2}-\d{2}$
    const match = dateString.match(/^(?:(\d{4})|([+-]\d{6}))-(\d{2})-(\d{2})$/);
    if (!match) {
        throw new Error(`Kelvoton ISO-päivämäärämuoto: ${dateString}`);
    }

    const rawYear = match[1] || match[2];
    const targetYear = parseInt(rawYear, 10);
    const targetMonth = parseInt(match[3], 10);
    const targetDay = parseInt(match[4], 10);

    // Luodaan Date-olio ja asetetaan arvot suoraan UTC-metodeilla ilman Date.UTC()-funktiota
    const date = new Date(0);
    date.setUTCFullYear(targetYear);
    date.setUTCMonth(targetMonth - 1, targetDay);
    date.setUTCHours(0, 0, 0, 0);

    // Tiukka kalenteripäivän validointi: varmistetaan, ettei Date-olio ole normalisoinut virheellistä päivää
    if (
        date.getUTCFullYear() !== targetYear ||
        (date.getUTCMonth() + 1) !== targetMonth ||
        date.getUTCDate() !== targetDay
    ) {
        throw new Error(`Virheellinen kalenteripäivä (hylätty normalisointi): ${dateString}`);
    }

    const time = date.getTime();
    if (isNaN(time)) {
        throw new Error(`Päivämäärän parsiminen epäonnistui: ${dateString}`);
    }

    return time;
}

/**
 * Formatoi UTC-Date-olion ISO-päivämäärämerkkijonoksi annettujen sääntöjen mukaisesti:
 * 1. Vuodet 0000–9999 esitetään aina nelinumeroisina.
 * 2. Vuodet yli 9999 esitetään plusmerkillä ja kuudella numerolla (esim. +010000).
 * 3. Negatiiviset vuodet esitetään miinusmerkillä ja kuudella numerolla (esim. -000001).
 * 
 * @param {Date} date - UTC Date -olio
 * @returns {string} Päivämäärämerkkijono
 */
function formatISODateUTC(date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    if (year >= 0 && year <= 9999) {
        const paddedYear = String(year).padStart(4, '0');
        return `${paddedYear}-${month}-${day}`;
    } else if (year > 9999) {
        const paddedYear = String(year).padStart(6, '0');
        return `+${paddedYear}-${month}-${day}`;
    } else {
        // Negatiiviset vuodet
        const absYear = Math.abs(year);
        const paddedYear = String(absYear).padStart(6, '0');
        return `-${paddedYear}-${month}-${day}`;
    }
}

/**
 * Generoi ja tarkistaa tasan seitsemän päivää annetun alku- ja loppupäivän väliltä UTC-pohjaisesti.
 * Varmistaa, että aloituspäivä on maanantai ja loppupäivä täsmää viikon loppuun.
 * 
 * @param {string} startDateStr - Viikon alkupäivä ISO-muodossa
 * @param {string} endDateStr - Viikon loppupäivä ISO-muodossa
 * @returns {Array<Object>} Lista tasan seitsemästä päiväoliosta
 */
function generateExactWeekDaysUTC(startDateStr, endDateStr) {
    const startTime = parseISODateUTC(startDateStr);
    const endTime = parseISODateUTC(endDateStr);

    const start = new Date(startTime);

    // Varmistetaan vaatimuksen mukaisesti, että lähtöpäivä on maanantai (getUTCDay() === 1)
    if (start.getUTCDay() !== 1) {
        throw new Error(`Viikon aloituspäivän on oltava maanantai. Saatu päivä oli viikonpäivänumero: ${start.getUTCDay()}`);
    }

    const days = [];
    let current = new Date(start.getTime());
    const end = new Date(endTime);

    while (current <= end) {
        days.push({
            dateString: formatISODateUTC(current),
            dateObject: new Date(current.getTime())
        });

        // Siirrytään UTC-vuorokausi eteenpäin
        current.setUTCDate(current.getUTCDate() + 1);
    }

    // Ehdoton tarkistus: tuloksen on oltava täsmälleen 7 päivää ja viimeisen päivän täsmättävä loppuun
    if (days.length !== 7 || formatISODateUTC(days[days.length - 1].dateObject) !== endDateStr) {
        throw new Error(`Virheellinen viikkorakenne: generoitu päivien määrä on ${days.length} tai loppupäivä ei täsmää.`);
    }

    return days;
}

// Rekisteröidään käynnistyskuuntelija DOM:n latautumiselle
document.addEventListener('DOMContentLoaded', initializeApp);
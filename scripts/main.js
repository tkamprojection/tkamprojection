/**
 * @file scripts/main.js
 * @description TKAM.PROJECTION - Sovelluksen pääsypiste (Entry Point)
 * 
 * ============================================================================
 * DA-002 ARKKITEHTuurinen DOKUMENTOINTI JA PERUSTELUT
 * ============================================================================
 * 
 * 1. Moduulin tarkoitus ja vastuut
 * - Tämä moduuli toimii TKAM.PROJECTION-sovelluksen käynnistyspisteenä (Entry Point).
 * - Sen vastuulla on orkestroida moniviikkokalenterin (17 ISO-viikkoa, 115 päivää)
 *   käynnistys määritellyllä aikavälillä (2026-11-29 – 2027-03-23) ja välittää 
 *   muodostettu tietorakenne esityskerroksen `renderCalendarView`-funktiolle.
 * 
 * 2. Vastuualueen rajaukset
 * - Ei sisällä kalenteri- tai ISO-viikkolaskentaa (vastuu: core/dates.js ja core/iso-week.js).
 * - Ei sisällä moniviikkokalenterin tietorakenteen muodostuslogiikkaa (vastuu: data/calendar-period.js).
 * - Ei sisällä DOM-elementtien luonti- tai renderöintilogiikkaa (vastuu: presentation/calendar-view.js).
 * - Ei sisällä tapahtumankäsittelijöitä tai muita lisäominaisuuksia.
 * 
 * 3. Käytetyt riippuvuudet ja niiden rooli
 * - ./data/calendar-period.js: Tarjoaa `generateMultiWeekCalendar`-funktion moniviikkokalenterin luontiin.
 * - ./presentation/calendar-view.js: Tarjoaa `renderCalendarView`-funktion koko moniviikkokalenterin renderöintiin.
 * 
 * 4. Toimintalogiikan vaiheet
 * - Vaihe 1: Odotetaan DOMContentLoaded-tapahtumaa.
 * - Vaihe 2: Määritellään vaadittu kalenterijakso (2026-11-29 – 2027-03-23) ja Merkuriuksen alustavat tapahtumat.
 * - Vaihe 3: Kutsutaan `generateMultiWeekCalendar`-funktiota syötteinä aloituspäivä, loppupäivä ja tapahtumat.
 * - Vaihe 4: Validoidaan, että saatu kalenterirakenne on ei-tyhjä taulukko.
 * - Vaihe 5: Kutsutaan esityskerroksen `renderCalendarView`-funktiota saadulla datalla.
 * 
 * 5. Virheenkäsittely
 * - Koko käynnistysprosessi on suojattu try...catch-lohkolla. Mahdolliset virheet syötteissä
 *   tai generoinnissa siepataan ja kirjataan hallitusti konsoliin.
 */

import { generateMultiWeekCalendar } from './data/calendar-period.js';
import { renderCalendarView } from './presentation/calendar-view.js';

/**
 * Alustaa sovelluksen ja käynnistymisen orkestroinnin moniviikkokalenterille.
 * Suoritetaan DOMContentLoaded-tapahtuman yhteydessä.
 */
function initializeApp() {
    try {
        // =====================================================================
        // 1. KALENTERIJAKSON JA TAPAHTUMIEN MÄÄRITTELY
        // =====================================================================
        const startDateStr = '2026-11-29';
        const endDateStr = '2027-03-23';

        // Alustavat tapahtumatiedot (Merkuriuksen vaiheet)
        const mercuryEvents = [
            { date: '2027-01-25', name: 'Pre-shadow alkaa' },
            { date: '2027-02-09', name: 'Näennäinen retrogradinen liike alkaa' },
            { date: '2027-03-03', name: 'Station direct' },
            { date: '2027-03-23', name: 'Post-shadow päättyy' }
        ];

        // =====================================================================
        // 2. MONIVIIKKOKALENTERIN TIETORAKENTEEN GENEROINTI (DATA LAYER)
        // =====================================================================
        const calendarWeeks = generateMultiWeekCalendar(startDateStr, endDateStr, mercuryEvents);

        // =====================================================================
        // 3. TULOKSEN ESITARKISTUS ENNEN RENDERÖINTIÄ
        // =====================================================================
        if (!Array.isArray(calendarWeeks) || calendarWeeks.length === 0) {
            throw new Error('TKAM.PROJECTION: calendar-period.js palautti virheellisen tai tyhjän kalenterirakenteen.');
        }

        // =====================================================================
        // 4. KALENTERIN RENDERÖINNIN ORKESTROINTI (PRESENTATION LAYER)
        // =====================================================================
        renderCalendarView(calendarWeeks);

    } catch (error) {
        // Virheenkäsittely: Kirjataan virhe hallitusti konsoliin ilman sovelluksen kaatumista
        console.error('TKAM.PROJECTION: Virhe moniviikkokalenterin alustuksessa:', error);
    }
}

// Rekisteröidään käynnistyskuuntelija DOM:n latautumiselle
document.addEventListener('DOMContentLoaded', initializeApp);